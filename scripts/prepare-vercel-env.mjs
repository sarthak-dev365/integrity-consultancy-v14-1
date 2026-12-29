// Local-only production import preparation. Uses exact existing Neon/B2 target
// guards. No cloud action, no secret logging, and never overwrite prior output.
import {buildNetlifyEnv,serializeEnv} from './prepare-netlify-env.mjs';
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
export function buildVercelEnv(input){
 const files=buildNetlifyEnv(input);
 for(const env of Object.values(files)){delete env.NODE_VERSION;delete env.AWS_LAMBDA_JS_RUNTIME;}
 return files;
}
export function prepareVercelEnv(input,output){
 const out=resolve(output),root=resolve(fileURLToPath(new URL('..',import.meta.url))),rel=relative(root,out);
 if(!rel||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep)))throw Error('Output must be outside the source repository.');
 if(existsSync(out))throw Error('Output already exists; no overwrite.');
 const files=buildVercelEnv(parseEnv(readFileSync(input,'utf8')));
 const serialized=Object.fromEntries(Object.entries(files).map(([key,env])=>[key,serializeEnv(env)]));
 mkdirSync(out,{recursive:false,mode:0o700});
 for(const [name,data] of Object.entries(serialized))writeFileSync(resolve(out,name+'.vercel.env'),data,{flag:'wx',mode:0o600});
 return {public:Object.keys(files.public).length,admin:Object.keys(files.admin).length};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv[2]!=='--commercial-plan-confirmed')throw Error('Commercial hosting approval required.');
  const base=resolve('E:/Tools/Integrity-V13-Vercel-Import');
  const result=prepareVercelEnv(process.argv[3]||resolve(base,'production-input.env.local'),process.argv[4]||resolve(base,'VERCEL-V14-PRIVATE'));
  console.log('Local private import files created:',result.public,'public and',result.admin,'admin variables. No deployment performed.');
 }catch{console.error('Vercel preparation stopped. Check plan approval, target configuration and output path. No secrets printed.');process.exitCode=1;}
}
