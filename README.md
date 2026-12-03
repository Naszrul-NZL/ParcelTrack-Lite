<div align="center">

# ParcelTrack Lite

Secure parcel registration, delivery and public tracking for small courier teams.

[![Foundation checks](https://github.com/Naszrul-NZL/ParcelTrack-Lite/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Naszrul-NZL/ParcelTrack-Lite/actions/workflows/ci.yml)
[![Deploy production](https://github.com/Naszrul-NZL/ParcelTrack-Lite/actions/workflows/deploy.yml/badge.svg)](https://github.com/Naszrul-NZL/ParcelTrack-Lite/actions/workflows/deploy.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)
![Node.js 24](https://img.shields.io/badge/Node.js-24-5FA04E?logo=nodedotjs&logoColor=white)

[Live demo](https://parceltrack-lite-mu.vercel.app) · [Project plan](docs/project-plan.md) · [Contributing](CONTRIBUTING.md)

</div>

## About

ParcelTrack Lite is coursework for STTCK3033, based on the RapidExpress case study. Sellers register parcels. Admins assign them to riders. Riders record each delivery step and the delivery proof. Customers follow a parcel with its tracking number and do not need an account.

The application is one Next.js App Router project in TypeScript. It uses PostgreSQL with row-level security (RLS) and private Storage on Supabase. The lecturer approved this stack, as confirmed by the project owner on 13 November 2026.

## Features

| Role | What the role can do |
| --- | --- |
| Public | Look up a parcel by tracking number and see its delivery timeline. |
| Seller | Register an account, create parcels and follow the status of each parcel. |
| Rider | See assigned parcels, update the delivery status and upload delivery proof. |
| Admin | See the dashboard, assign parcels to riders, manage users and read the audit log. |

## Security

- Username and password sign-in with Argon2id hashes and opaque server sessions.
- CSRF checks on every state change, and safe error responses from Route Handlers.
- RLS and separate restricted database roles for the app, tracking, maintenance and operations.
- Delivery proofs in a private Storage bucket. Browser code never receives database or Storage service credentials.
- Rate limits on public tracking lookups.
- Pinned Gitleaks scans of the files and full Git history.

The test cases and their results are in the [security worksheet](docs/security-tests.md).

## Tech stack

| Layer | Technology |
| --- | --- |
| Web | Next.js 16 (App Router), React 19, TypeScript 6 |
| UI | Tailwind CSS 4, shadcn components on Base UI, [Airway design system](DESIGN.md) |
| Data | PostgreSQL with RLS, Supabase Storage, `node-pg-migrate` |
| Validation | Zod schemas shared by the API and the OpenAPI contract |
| Tests | Vitest, Testing Library, Playwright |
| Delivery | GitHub Actions, Vercel, hosted Supabase |

## Project structure

```text
src/app/        Pages and /api/v1 Route Handlers
src/features/   Module UI for auth, parcels and delivery
src/server/     Server modules, sessions, errors and settings
db/migrations/  Database schema, functions and policies
scripts/        Local stack, database, security and operations commands
infra/          Pinned self-hosted Supabase Docker configuration
tests/          Unit, component, integration and end-to-end tests
docs/           Plans, contracts, module guides and runbooks
```

## Quick start

You need Node.js 24, npm 11 and Docker Desktop with Linux containers. Run these commands from the repository root:

```powershell
npm ci
node scripts/prepare-env-template.mjs
npm run local:init
npm run local:up
npm run db:bootstrap
npm run db:migrate
npm run db:verify
npm run storage:init
npm run db:fixtures
npm run dev
```

Open http://localhost:3000. The fixtures add synthetic Admin, Seller and Rider accounts. Their password is in the private `FIXTURE_PASSWORD` setting, which Git ignores. The [local development guide](docs/local-development.md) gives ports, the test stack and troubleshooting steps.

## Common commands

| Command | Purpose |
| --- | --- |
| `npm run check` | Type check, lint, unit and component tests, SQL lint and contract and design drift checks |
| `npm run test:integration` | Integration tests against the isolated test stack |
| `npm run test:e2e` | Playwright browser tests against a production build |
| `npm run security:scan` | Gitleaks scan of the files and Git history |
| `npm run local:status` | Health of the local Supabase services |
| `python tools/check_plan_docs.py` | Check documentation links, identifiers and test indexes |

## Deployment

Each push to `main` runs the Foundation checks. When they pass, the [deploy workflow](.github/workflows/deploy.yml) migrates the hosted Supabase database, then releases the build on Vercel and runs smoke tests. Vercel Git deployments are off, so production changes only through this pipeline. The [deployment handoff](docs/deployment-handoff.md) gives the rollback steps and the open tasks.

## Team

| Member | GitHub | Module |
| --- | --- | --- |
| Naszrul | [Naszrul-NZL](https://github.com/Naszrul-NZL) | [M1 Login and User Management](docs/modules/module-1-auth/README.md) ([test plan](docs/modules/module-1-auth/test-plan.md)) |
| Zikri | [Zikri809](https://github.com/Zikri809) | [M2 Parcel Registration and Public Tracking](docs/modules/module-2-parcels/README.md) ([test plan](docs/modules/module-2-parcels/test-plan.md)) |
| Syauqi | [Qee110](https://github.com/Qee110) | [M3 Delivery Update and Admin Dashboard](docs/modules/module-3-delivery/README.md) ([test plan](docs/modules/module-3-delivery/test-plan.md)) |

Each owner builds the UI, server logic and tests of their module. The team shares the database design, the layout and the integration work.

## Documentation

- [Contribution procedure](CONTRIBUTING.md): branches, reviews and merging
- [Database design and ERD](docs/database-design.md)
- [UI component policy](docs/ui-components.md) and [Airway design guide](DESIGN.md)
- [Architecture and document index](docs/shared/README.md)
- [System contract](docs/shared/system-contract.md): API, data, permissions and transaction rules
- [Frontend foundation](docs/shared/frontend-foundation.md) and [backend foundation](docs/shared/backend-foundation.md)
- [Execution order](docs/shared/execution-sequence.md), [handoffs](docs/shared/dependency-matrix.md) and [phase gates](docs/shared/phase-framework.md)
- [Testing strategy](docs/shared/testing-strategy.md) and [integration scenarios](docs/shared/integration-tests.md)
- [Workflow trace](docs/shared/workflow-trace.md) and [requirement traceability](docs/shared/traceability.md)
- [Deployment and recovery](docs/shared/integration-and-deployment.md)
- [Decisions and external dependencies](docs/shared/decision-register.md)
