import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import { safeDatabaseError } from '../src/lib/database-errors.mjs';

test('Neon wrapped unique conflict classifies mobile key without leaking query, parameters or cause', () => {
  const cause=Object.assign(new Error('duplicate key; private values must not leak'),{code:'23505',constraint:'ic_records_unique_key_key'});
  const wrapped=new DrizzleQueryError('INSERT INTO ic_records VALUES($1)', ['synthetic-private-mobile'], cause);
  const result=safeDatabaseError(wrapped);
  assert.equal(result.status,409);
  assert.equal(result.conflict,'record-key');
  assert.equal(result.code,'IC_DB_CONFLICT');
  assert.equal(result.cause,undefined);
  assert.doesNotMatch(result.message,/INSERT|synthetic-private|params|private values/);
});
test('Neon duplicate account constraint identified separately, including nested causes',()=>{
  const cause=Object.assign(new Error('sensitive'),{code:'23505',constraint:'ic_profile_owner'});
  const result=safeDatabaseError(new Error('wrapper',{cause:new DrizzleQueryError('INSERT',[],cause)}));
  assert.equal(result.status,409);
  assert.equal(result.conflict,'profile-owner');
});
test('other database errors are safe generic 503 responses without misclassifying query text',()=>{
  const cause=Object.assign(new Error('authentication failed for private user'),{code:'28P01'});
  const wrapped=new DrizzleQueryError('SELECT duplicate key text', ['private-token'], cause);
  const result=safeDatabaseError(wrapped);
  assert.equal(result.status,503);
  assert.equal(result.code,'IC_DB_UNAVAILABLE');
  assert.equal(result.cause,undefined);
  assert.equal(result.message,'Database operation could not be completed.');
  const cyclic=new Error('secret');cyclic.cause=cyclic;
  assert.equal(safeDatabaseError(cyclic).status,503);
});
test('real SQLite duplicate key and profile owner errors map to safe 409; unknown SQL maps to 503',()=>{
  const db=new DatabaseSync(':memory:');
  try {
    db.exec('CREATE TABLE ic_records(unique_key TEXT UNIQUE, owner_id TEXT UNIQUE)');
    db.prepare('INSERT INTO ic_records VALUES(?,?)').run('synthetic-number','synthetic-user');
    for(const [key,owner,conflict] of [['synthetic-number','other','record-key'],['different','synthetic-user','profile-owner']]){
      assert.throws(()=>db.prepare('INSERT INTO ic_records VALUES(?,?)').run(key,owner),e=>{
        const result=safeDatabaseError(e);assert.equal(result.status,409);assert.equal(result.conflict,conflict);return true;
      });
    }
    assert.throws(()=>db.prepare('SELECT * FROM missing_table').all(),e=>safeDatabaseError(e).status===503);
  }finally{db.close();}
});
