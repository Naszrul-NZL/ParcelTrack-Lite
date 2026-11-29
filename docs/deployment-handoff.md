# Cloud deployment handoff (Supabase Cloud + Vercel)

Status on 29 November 2026: **deployed** at https://parceltrack-lite.vercel.app from a team laptop. Public pages, lookup, rate limit and origin check passed; signed-in flows are not yet recorded. The setup steps below are kept for rebuilding. Tracking issue: [#54](https://github.com/Naszrul-NZL/ParcelTrack-Lite/issues/54). Rubric criterion 1b: local-only loses 5 marks for every member.

This file is for the next working session. Pick up at "Steps left".

## Already done

- **Vercel blocker fixed and merged** ([#56](https://github.com/Naszrul-NZL/ParcelTrack-Lite/pull/56)). On Vercel (`VERCEL=1`), `sourceAddress()` reads the client address from `x-vercel-forwarded-for` / `x-real-ip`, so login, registration and tracking rate limits work without `scripts/server.mjs`.
- **Vercel project created:** `parceltrack-lite` in team "zikri809's projects" (`team_ja6PFBnhuyf66w0WFZA21APg`), project id `prj_ZPrTRcKxFFKgCCPTMaWNYED9TOX2`, framework Next.js, function region `sin1`, Node 24.x. No deployment and no environment variables yet.
  - The project is **not Git-connected**: the Vercel account sees only the `Zikri809` GitHub namespace, not `Naszrul-NZL/ParcelTrack-Lite`. Deploy from a checkout with the Vercel CLI, or ask Naszrul to install the Vercel GitHub app on the repository and link it.
  - Vercel Authentication is on with the default `all_except_custom_domains`. After the first deploy, check that `https://parceltrack-lite.vercel.app` opens without a Vercel login, because public tracking must be public. If it doesn't, the owner decides whether to change Deployment Protection.
- **Cloud profile scripts** (branch `chore/cloud-deploy`, in review):
  - `npm run cloud:config`: reads `.local/cloud/input.env`, generates role passwords, application keys and a demo password into `.local/cloud/credentials.json` (kept across runs), and writes `.local/cloud/operator.env` (CLI only) and `.local/cloud/vercel.env` (web only). Prints no secrets.
  - `PTL_PROFILE=cloud` makes `scripts/env.ts` load only `.local/cloud/operator.env`, never `.env.local`.
  - `npm run cloud:accounts`: creates synthetic demo accounts `admin`, `seller.a`, `seller.b`, `rider.a`, `rider.b` (active, no forced password change, so the demo can sign in directly). The shared password is in `.local/cloud/demo-accounts.txt`.
  - **None of these has been run against a real Supabase project yet.**
- **Input template:** `.local/cloud/input.env` exists (git-ignored) with comments saying where each value comes from. `APP_ORIGIN` is pre-filled as `https://parceltrack-lite.vercel.app`.

## Steps left

### 1. Owner only (credentials)

1. Create a Supabase project in **Singapore (ap-southeast-1)**, and choose the database password.
2. Fill in `.local/cloud/input.env`: `SUPABASE_PROJECT_REF`, `SUPABASE_URL`, `SUPABASE_POOLER_HOST` (Connect → Session pooler host), `SUPABASE_DB_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Sign in to the Vercel CLI in your own terminal: `npx vercel@latest login`.

An assistant must not type, read or paste these values. The scripts read the file directly.

### 2. Database and storage (from a team laptop, never from Vercel)

```powershell
npm run cloud:config
```

```powershell
$env:PTL_PROFILE='cloud'; npm run db:bootstrap; if ($?) { npm run db:migrate }; if ($?) { npm run db:migrate }; if ($?) { npm run db:verify }; if ($?) { npm run storage:init }; if ($?) { npm run cloud:accounts }
```

Expected: roles bootstrapped, migrations 0001–0013 applied (the second run changes nothing), verification passes, a private `delivery-proofs` bucket exists, and the demo accounts are present.

Watch for:
- **`db:bootstrap` on hosted Supabase.** It was written for the non-superuser `postgres` role (it grants itself `migration_owner` with `SET`), but it has only run locally. If a statement needs a true superuser, fix the script, not the permissions.
- **Pooler sign-in for custom roles.** Connections use `<role>.<project-ref>` on the session pooler (port 5432). If the pooler rejects `migration_owner` or `app_runtime`, check Supabase's pooler settings for custom roles before changing the role design.
- **TLS.** URLs use `sslmode=require&uselibpqcompat=true` (encrypted, no CA pinning) for a bare-minimum demo. Pinning Supabase's CA is a later hardening step.
- **`db:verify`** also checks Supabase API-role separation. Read any failure before changing it.

### 3. Vercel

1. Import `.local/cloud/vercel.env` into the project as **Production** environment variables (Vercel dashboard → Project → Settings → Environment Variables → Import .env), as the owner. It holds only the runtime roles' pooler URLs (port 6543), `STORAGE_SERVICE_KEY`, the two application keys, `APP_ENV=production`, `APP_ORIGIN`, `SESSION_COOKIE_NAME=__Host-ptl_session` and `DB_POOL_MAX=1`. It never holds bootstrap or migration credentials.
2. From the repository root on `main` (or `chore/cloud-deploy` once merged): `npx vercel@latest link --project parceltrack-lite`, then `npx vercel@latest deploy --prod`.
3. If the production domain isn't `parceltrack-lite.vercel.app`, set the real one as `APP_ORIGIN` in `input.env`, run `npm run cloud:config` again, update `APP_ORIGIN` in Vercel and redeploy. `APP_ORIGIN` must match exactly, or every unsafe request fails the origin check.

### 4. Smoke test on the live URL (record results in #54)

- [ ] `/api/v1/health` responds, and `/` and `/track` load over HTTPS without a Vercel login.
- [ ] `seller.a` signs in, registers a parcel and finds it with search; the session cookie is `__Host-ptl_session`, `Secure`, `HttpOnly`.
- [ ] `admin` assigns it to `rider.a`; `rider.a` starts delivery and completes it with a photo.
- [ ] An anonymous visitor tracks the parcel on `/track` and sees status and time only.
- [ ] 31 rapid lookups from one device give 429, which shows the Vercel client address is used.
- [ ] Record the URL, date and commit in `docs/implementation-status.md`, and fill in S-02 and S-03 in `docs/security-tests.md`.

## Continuous deployment

The `deploy-production` job in `.github/workflows/ci.yml` runs on every push to `main`, only after all other checks pass. It migrates the cloud database, deploys to Vercel and smoke tests the public pages. Until both secrets exist it deploys nothing and shows a warning.

Setup, by the repository owner:

1. Settings → Environments → `production`: allow deployments from `main` only.
2. Add two **environment** secrets there:
   - `VERCEL_TOKEN`: created in Vercel → Account Settings → Tokens, scoped to the team that owns the project.
   - `MIGRATION_DATABASE_URL`: the value in `.local/cloud/operator.env` on the machine that provisioned the database. Share it through a password manager.

Rules:

- A migration runs before the new code is live, so it must also work with the previous release.
- The pipeline does not run `db:bootstrap`, `db:verify` or `storage:init`. Run them by hand when roles, grants or buckets change.
- Roll back the app with `npx vercel@latest rollback`. This does not undo a migration.
- Pull requests get no preview deployment.

## Known limits that are fine for the demo

- The off-database account journal (D-16) is off in the cloud: `ACCOUNT_JOURNAL_PATH` is unset because Vercel functions have no durable disk.
- Backups, restore drills and cloud monitoring are out of scope for the rubric.
