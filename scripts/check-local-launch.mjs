// A fresh local demo must not accidentally connect to a cloud deployment.
import {existsSync,readFileSync} from 'node:fs';
import {parseEnv} from 'node:util';
const file=existsSync('.env.local')?'.env.local':'.env.example';
const e={...parseEnv(readFileSync(file,'utf8')),...process.env};
const safe=e.IC_MODE==='local'&&e.APP_URL==='http://localhost:3000'&&e.IC_DEPLOYMENT==='combined'&&e.STORAGE_PROVIDER==='local-dev'&&!e.DATABASE_URL&&!e.DATABASE_URL_UNPOOLED&&!e.B2_ACCESS_KEY_ID&&!e.B2_SECRET_ACCESS_KEY&&!e.SMTP_URL&&!e.MALWARE_SCAN_TOKEN;
if(!safe){console.error('STOP: this launcher accepts only the fresh localhost / SQLite / local storage demo. Cloud configuration was not used.');process.exitCode=1;}
else console.log('Local-only launch guard: PASS');
