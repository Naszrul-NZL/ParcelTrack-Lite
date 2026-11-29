// Prepares private configuration for the hosted deployment (Supabase Cloud + Vercel). Nothing is printed.
//
// Input: .local/cloud/input.env, filled in by a project owner from the Supabase dashboard (never committed):
//   SUPABASE_PROJECT_REF, SUPABASE_URL, SUPABASE_POOLER_HOST, SUPABASE_DB_PASSWORD, SUPABASE_SERVICE_ROLE_KEY, APP_ORIGIN
// Output (all under the git-ignored .local/cloud/):
//   credentials.json  generated runtime-role passwords, application keys and the demo-account password (kept across runs)
//   operator.env      bootstrap/migration/verification URLs for CLI scripts run with PTL_PROFILE=cloud (never on Vercel)
//   vercel.env        the web environment to import into the Vercel project (Production)
//   demo-accounts.txt the synthetic demo usernames and their shared password, for the project owners only
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { parseEnv } from 'node:util';

const dir = path.join(process.cwd(), '.local', 'cloud');
const input = parseEnv(await fs.readFile(path.join(dir, 'input.env'), 'utf8'));
for (const name of ['SUPABASE_PROJECT_REF', 'SUPABASE_URL', 'SUPABASE_POOLER_HOST', 'SUPABASE_DB_PASSWORD', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_ORIGIN']) {
  if (!input[name]) throw new Error('Missing ' + name + ' in .local/cloud/input.env');
}
if (!/^[a-z0-9]{20}$/.test(input.SUPABASE_PROJECT_REF)) throw new Error('SUPABASE_PROJECT_REF should be the 20-character project reference.');
if (!input.APP_ORIGIN.startsWith('https://') || new URL(input.APP_ORIGIN).origin !== input.APP_ORIGIN) throw new Error('APP_ORIGIN must be an https:// origin with no path.');

const secret = (bytes = 32) => randomBytes(bytes).toString('hex');
const file = path.join(dir, 'credentials.json');
let state;
try { state = JSON.parse(await fs.readFile(file, 'utf8')); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  state = { fingerprint: secret(), rateLimit: secret(), demo: randomBytes(15).toString('base64url'), roles: {} };
  for (const role of ['migration_owner', 'app_runtime', 'tracking_runtime', 'maintenance_runtime', 'ops_runtime', 'backup_operator', 'fixture_provisioner']) state.roles[role] = secret(24);
  await fs.writeFile(file, JSON.stringify(state), { mode: 0o600, flag: 'wx' });
}

// Supabase's pooler names the project in the user: `<role>.<project-ref>`. Port 5432 is the session pooler (CLI scripts,
// IPv4), 6543 the transaction pooler (serverless). Encryption is required; libpq semantics avoid needing Supabase's CA.
const ref = input.SUPABASE_PROJECT_REF;
const url = (user, password, port) => 'postgresql://' + user + '.' + ref + ':' + encodeURIComponent(password) + '@' + input.SUPABASE_POOLER_HOST + ':' + port + '/postgres?sslmode=require&uselibpqcompat=true';
const write = (name, values) => fs.writeFile(path.join(dir, name), Object.entries(values).map(([k, v]) => k + '=' + v).join('\n') + '\n', { mode: 0o600 });

await write('operator.env', {
  APP_ENV: 'production',
  BOOTSTRAP_DATABASE_URL: url('postgres', input.SUPABASE_DB_PASSWORD, 5432),
  MIGRATION_DATABASE_URL: url('migration_owner', state.roles.migration_owner, 5432),
  APP_DATABASE_URL: url('app_runtime', state.roles.app_runtime, 5432),
  TRACKING_DATABASE_URL: url('tracking_runtime', state.roles.tracking_runtime, 5432),
  SUPABASE_INTERNAL_URL: input.SUPABASE_URL,
  STORAGE_SERVICE_KEY: input.SUPABASE_SERVICE_ROLE_KEY,
  DEMO_PASSWORD: state.demo,
  ...Object.fromEntries(Object.entries(state.roles).map(([role, password]) => ['DB_PASSWORD_' + role.toUpperCase(), password])),
});
// Web configuration: runtime roles only, never bootstrap/migration credentials.
await write('vercel.env', {
  APP_ENV: 'production',
  APP_ORIGIN: input.APP_ORIGIN,
  APP_DATABASE_URL: url('app_runtime', state.roles.app_runtime, 6543),
  TRACKING_DATABASE_URL: url('tracking_runtime', state.roles.tracking_runtime, 6543),
  SUPABASE_INTERNAL_URL: input.SUPABASE_URL,
  STORAGE_SERVICE_KEY: input.SUPABASE_SERVICE_ROLE_KEY,
  FINGERPRINT_KEY: state.fingerprint,
  RATE_LIMIT_KEY: state.rateLimit,
  SESSION_COOKIE_NAME: '__Host-ptl_session',
  DB_POOL_MAX: 1,
});
await fs.writeFile(path.join(dir, 'demo-accounts.txt'), 'Synthetic demo accounts (Week 14 demo only; no real data).\nUsernames: admin, seller.a, seller.b, rider.a, rider.b\nPassword: ' + state.demo + '\n', { mode: 0o600 });
console.log('Cloud configuration written to .local/cloud/ (operator.env, vercel.env, demo-accounts.txt). No secrets printed.');
