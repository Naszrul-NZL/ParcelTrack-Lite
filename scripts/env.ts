import nextEnv from '@next/env';
import fs from 'node:fs';
import { parseEnv } from 'node:util';
const cloud=process.env.PTL_PROFILE==='cloud';
if(process.env.PTL_PROFILE==='test')Object.assign(process.env,{NODE_ENV:'test'});
// The hosted profile must never pick up local .env.local values, so it skips Next's loader entirely.
if(!cloud)nextEnv.loadEnvConfig(process.cwd(),process.env.NODE_ENV !== 'production');
const operatorFile=cloud?'.local/cloud/operator.env':process.env.PTL_PROFILE==='test'?'.local/test/operator.env':'.local/development/operator.env';
if(cloud && !fs.existsSync(operatorFile))throw new Error('Run npm run cloud:config first.');
if (fs.existsSync(operatorFile)) {
  // Private CLI configuration. This module is forbidden from the web import graph.
  for (const [key,value] of Object.entries(parseEnv(fs.readFileSync(operatorFile,'utf8')))) process.env[key] ??= value;
}
export function required(name:string) {
  const value=process.env[name];
  if(!value || value.startsWith('change-me'))throw new Error('Missing private configuration: '+name);
  return value;
}
