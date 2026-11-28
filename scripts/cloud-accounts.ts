// Creates the synthetic demo accounts in the hosted database (PTL_PROFILE=cloud). Idempotent; prints no passwords.
// Runs as migration_owner, which may SET ROLE auth_fn_owner; the web roles cannot insert accounts.
import './env';
import { Client } from 'pg';
import { PasswordService } from '../src/server/modules/auth/password';
import { required } from './env';

if (process.env.PTL_PROFILE !== 'cloud') throw new Error('cloud:accounts runs only with PTL_PROFILE=cloud.');
const accounts = [['admin', 'ADMIN'], ['seller.a', 'SELLER'], ['seller.b', 'SELLER'], ['rider.a', 'RIDER'], ['rider.b', 'RIDER']] as const;
const hash = await new PasswordService().hash(required('DEMO_PASSWORD'));
const db = new Client({ connectionString: required('MIGRATION_DATABASE_URL') });
await db.connect();
try {
  await db.query('BEGIN');
  await db.query('SET LOCAL ROLE auth_fn_owner');
  for (const [username, role] of accounts) {
    await db.query('INSERT INTO app.app_user(username,display_name,password_hash,role,is_active,must_change_password) VALUES($1,$1,$2,$3,true,false) ON CONFLICT(username) DO NOTHING', [username, hash, role]);
  }
  await db.query('COMMIT');
  console.log('Synthetic demo accounts present: ' + accounts.map(([name]) => name).join(', ') + '. No passwords printed.');
} catch (error) {
  await db.query('ROLLBACK');
  // Database errors may echo credentials; only the SQLSTATE is reported.
  // eslint-disable-next-line preserve-caught-error
  throw new Error('Demo account creation failed (' + ((error as { code?: string }).code ?? 'unknown') + ').');
} finally { await db.end(); }
