# Cloud deployment handoff (Supabase Cloud + Vercel)

Status on 30 November 2026: production is https://parceltrack-lite-mu.vercel.app. It runs on Naszrul's Vercel project `parceltrack-lite` (team `naszrul`) and Supabase project `okaxrvxzwceecizzipxk` (ap-southeast-1), and deploys only through [`deploy.yml`](../.github/workflows/deploy.yml). The pipeline is described in [Vercel and hosted Supabase pipeline](shared/integration-and-deployment.md#vercel-and-hosted-supabase-pipeline). Tracking issue: [#54](https://github.com/Naszrul-NZL/ParcelTrack-Lite/issues/54). Rubric criterion 1b: local-only loses 5 marks for every member.

## Retired setup

Zikri's laptop deployment at `https://parceltrack-lite.vercel.app` (team "zikri809's projects") is retired, and its `deploy-production` job has been removed from `ci.yml` at Zikri's request. That job shared the `production` environment's secret names, so it would otherwise have migrated the new database and tried to deploy with the wrong token. Zikri may delete that Vercel project and its Supabase project from their own accounts. Nothing in the repository depends on them.

## How production deploys

On every push to `main`, after Foundation checks pass, `deploy.yml`:

1. Uses the Supabase CLI to stop if the project is not `ACTIVE_HEALTHY` (free-tier projects pause when inactive; restore them in the dashboard).
2. Runs `db:bootstrap`, `db:migrate`, `db:verify` and `storage:init` over the session pooler. All four are idempotent.
3. Has Vercel build and release the commit, then smoke-tests `/api/v1/health`, `/` and the database-backed CSRF bootstrap.

It can also be run by hand from the Actions tab. Vercel Git deployments are off in `vercel.json`, so nothing reaches production around the pipeline.

Rules:

- A migration runs before the new code is live, so it must also work with the previous release.
- Roll back the app with `npx vercel@latest rollback`. This does not undo a migration.
- Pull requests get no preview deployment.
- Secrets live in the GitHub `production` environment (12 secrets, 5 variables). The originals are in Naszrul's private `.local/production/secrets.json`. Vercel holds only the web runtime credentials.

## Steps left

- [ ] Create the synthetic demo accounts on the production database. Run `npm run cloud:accounts` with `PTL_PROFILE=cloud`. It reads `MIGRATION_DATABASE_URL` and `DEMO_PASSWORD` from `.local/cloud/operator.env`, so the owner must first generate that file for the production project with `npm run cloud:config`.
- [ ] `seller.a` signs in, registers a parcel and finds it with search; the session cookie is `__Host-ptl_session`, `Secure`, `HttpOnly`.
- [ ] `admin` assigns it to `rider.a`; `rider.a` starts delivery and completes it with a photo.
- [ ] An anonymous visitor tracks the parcel on `/track` and sees status and time only.
- [ ] 31 rapid lookups from one device give 429, which shows the Vercel client address is used.
- [ ] Record the URL, date and commit in `docs/implementation-status.md`, and fill in S-02 and S-03 in `docs/security-tests.md`.

## Known limits that are fine for the demo

- The off-database account journal (D-16) is off in the cloud: `ACCOUNT_JOURNAL_PATH` is unset because Vercel functions have no durable disk.
- Connection strings use TLS without CA pinning. Pinning Supabase's CA is a later hardening step.
- Backups, restore drills and cloud monitoring are out of scope for the rubric.
