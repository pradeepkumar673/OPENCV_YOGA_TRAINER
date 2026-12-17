# DEVELOPMENT HANDOVER SUMMARY — STEP 02

## Current step

Step 02 of 15 — Supabase PostgreSQL Schema, Prisma Migrations, Seed Data and RLS

## Gate status

**BLOCKED (Local Database & Supabase Credentials Missing)**

- **Passed locally:**
  - `prisma validate` and `prisma generate` (`v6.19.3`) succeeded.
  - Initial DDL migration (`20261217000000_init`) and domain check + Supabase-compatible RLS migration (`20261217000100_rls_and_guards`) created cleanly.
  - Idempotent seed (`prisma/seed.ts`), production-guarded reset (`scripts/db-reset-dev.mjs`), Supabase Auth/Storage helpers, server-side ownership guards, safety-rule governance service/routes, and ERD (`docs/architecture/ERD.md`) implemented.
  - `format:check`, `lint`, `typecheck`, `build`, and all 12 unit/Supertest tests (`@yoga/shared` 5, `@yoga/api` 5, `@yoga/web` 2) passed.
  - `NODE_ENV=production node scripts/db-reset-dev.mjs` exited with code `1` (blocked production reset).
- **Blocked until credentials are supplied locally:**
  - `.env` is absent and `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` are unset (`localhost:5432` local PostgreSQL rejected default `postgres` password).
  - Consequently, `apps/api/test/postgresRls.integration.test.ts` (**3 live PostgreSQL migration/seed/FK/RLS tests**) was skipped locally (`3 skipped`) and `prisma migrate deploy` / `prisma db seed` could not execute against a live DB locally. (GitHub Actions CI in `.github/workflows/ci.yml` executes these against a clean `postgres:16` service container on `push` to `main`.)

## Completed functionality

1. **Normalized Prisma Schema (`prisma/schema.prisma`):** Models all 22 required entities (`UserProfile`, `ConsentRecord`, `HealthCondition`, `UserConditionSelection`, `RedFlagResponse`, `Pose`, `PoseVariant`, `PoseMuscle`, `DefaultPoseConstraint`, `SafetyRuleMetadata`, `ConditionConstraint`, `Contraindication`, `SessionPlan`, `Session`, `SessionPose`, `PosePerformanceMetric`, `PainLog`, `SafetyEvent`, `ProgressState`, `VoicePreference`, `GeneratedReport`, `AuditEvent`, `ContentTranslation`) with UUID keys, enums, FKs, unique constraints, composite indexes, and `deletedAt` / retention fields.
2. **Database Check Constraints & RLS (`prisma/migrations/20261217000100_rls_and_guards/migration.sql`):**
   - Enforces `PainLog.painRating` in `0..10`, angle/ratio bounds, and `SafetyRuleMetadata_unreviewed_cannot_enable_prod` (`reviewStatus = 'reviewed' OR enabledInProduction = false`).
   - Enables PostgreSQL RLS on all 23 tables with strict owner policies (`auth.uid()` / `public.is_profile_owner`) and read-only catalog access excluding unreviewed draft safety rules.
3. **Idempotent Demo Seed (`prisma/seed.ts`):** Upserts 5 health conditions, 4 starter poses with variants/muscles/default constraints, bilingual safety translations, and `demo_only` / `draft` safety rules (with `enabledInProduction = false`).
4. **Supabase Auth, Storage & Server Ownership (`apps/api`):**
   - `lib/supabase.ts`: server-side token verification + private bucket (`private-wellness-reports`) signed-URL helper.
   - `middleware/auth.ts`: JWT verification + `UserProfile` resolution into `req.auth`.
   - `services/ownership.ts`: explicit `userId` + `deletedAt: null` filtering on every query/mutation (never trusting RLS alone for privileged Prisma connections).
   - `services/safetyRules.service.ts` & `routes/safetyRules.routes.ts`: `GET /api/safety-rules` separates `activeClinicalRules` from `demoOnlyRules` and never returns `draft` rules.
   - `routes/me.routes.ts`: authenticated `/api/me/profile` and `/api/me/pain-logs` CRUD endpoints with Zod validation and cross-user isolation.
   - `routes/health.routes.ts`: `/api/health/ready` runs real `SELECT 1` database check when `DATABASE_URL` is configured.

## Files created

- `prisma/schema.prisma`
- `prisma/seed.ts`
- `prisma/migrations/migration_lock.toml`
- `prisma/migrations/20261217000000_init/migration.sql`
- `prisma/migrations/20261217000100_rls_and_guards/migration.sql`
- `scripts/db-reset-dev.mjs`
- `packages/shared/src/safety.ts`
- `packages/shared/test/safety.test.ts`
- `apps/api/src/db/prisma.ts`
- `apps/api/src/lib/supabase.ts`
- `apps/api/src/middleware/auth.ts`
- `apps/api/src/services/ownership.ts`
- `apps/api/src/services/safetyRules.service.ts`
- `apps/api/src/routes/me.routes.ts`
- `apps/api/src/routes/safetyRules.routes.ts`
- `apps/api/test/safetyAndOwnership.test.ts`
- `apps/api/test/postgresRls.integration.test.ts`
- `docs/architecture/ERD.md`
- `docs/handover/STEP-02.md`

## Files modified

- `.env.example` (added `DIRECT_URL`)
- `.github/workflows/ci.yml` (added `postgres:16` service, `db:generate`, `db:migrate:deploy`, `db:status`, double `db:seed`, `REQUIRE_DB_TESTS=1`)
- `package.json`, `package-lock.json`, `apps/api/package.json`, `eslint.config.js`, `README.md`
- `packages/shared/src/index.ts`
- `apps/api/src/config/env.ts`, `apps/api/src/routes/health.routes.ts`, `apps/api/src/app.ts`, `apps/api/src/index.ts`
- `docs/API_CONTRACT.md`, `docs/PRIVACY.md`, `docs/SAFETY_AND_SCOPE.md`, `docs/ROADMAP.md`

## Dependencies installed (include versions)

- `prisma`: `6.19.3` (root devDependency)
- `@prisma/client`: `6.19.3` (`@yoga/api` dependency)
- `@supabase/supabase-js`: `2.120.1` (`@yoga/api` dependency)
- `pg`: `8.23.1` (`@yoga/api` dependency) + `@types/pg` (`@yoga/api` devDependency)

## Database/schema changes

- Added complete 23-table PostgreSQL schema + `20261217000000_init` and `20261217000100_rls_and_guards` migrations in `prisma/migrations/`.

## API endpoints created or changed

- `GET /api/health/ready` — now runs live `SELECT 1` latency check via `checkDatabaseHealth(prisma)`.
- `GET /api/safety-rules` — returns `activeClinicalRules` (`reviewed` + `enabledInProduction: true` + `!isDemoOnly`) and optional `?includeDemo=true` `demoOnlyRules`.
- `GET /api/me/profile` — authenticated caller's `UserProfile`.
- `GET|POST /api/me/pain-logs`, `GET|PATCH|DELETE /api/me/pain-logs/:id` — authenticated, Zod-validated, owner-scoped CRUD.

## Environment variables (names only; never values)

- Frontend: `VITE_API_BASE_URL`
- API / DB: `PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `SENTRY_DSN`, `REQUIRE_DB_TESTS` (test), `ALLOW_REMOTE_DEV_RESET` (guarded dev script only)

## Current folder structure

Top-level separate `frontend/` (`@yoga/web`) and `backend/` (`@yoga/api`) workspaces alongside `packages/shared`, `prisma/{migrations,schema.prisma,seed.ts}`, `scripts/db-reset-dev.mjs`, and `docs/{architecture,handover}`. (Renamed from `apps/web` and `apps/api` at user request.)

## How to run

1. Create `.env` from `.env.example` with a local PostgreSQL or Supabase `DATABASE_URL` and Supabase keys.
2. `npm run db:generate && npm run db:migrate:deploy && npm run db:seed`
3. `npm run dev`

## How to test

- Static & unit/Supertest suite: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`
- Live PostgreSQL + RLS tests (with `DATABASE_URL` configured): `$env:REQUIRE_DB_TESTS='1'; npm.cmd --workspace=backend run test`

## Test results (commands and actual pass/fail counts)

- `npm.cmd run format:check`: exit `0`
- `npm.cmd run lint`: exit `0`
- `npm.cmd run typecheck`: exit `0`
- `npm.cmd run test`: exit `0`
  - `@yoga/shared`: 2 files, **5 passed**
  - `@yoga/api`: 2 files passed (**5 passed**), 1 file skipped (`postgresRls.integration.test.ts`: **3 skipped** due to unset `DATABASE_URL`)
  - `@yoga/web`: 1 file, **2 passed**
- `npm.cmd run build`: exit `0`
- `$env:NODE_ENV='production'; node scripts/db-reset-dev.mjs`: exit `1` (confirmed production reset blocked)

## Manual verification still required

To clear the **BLOCKED** local DB verification gate:

1. Create `.env` (gitignored) with your local PostgreSQL `DATABASE_URL` (or Supabase `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
2. Run:
   ```powershell
   npm.cmd run db:migrate:deploy
   npm.cmd run db:seed
   npm.cmd run db:seed
   $env:REQUIRE_DB_TESTS='1'; npm.cmd --workspace=backend run test
   ```
3. Verify GitHub Actions CI (`postgres:16`) passes on `origin/main` in GitHub.

## Known bugs or limitations

- Live PostgreSQL migration/seed/RLS execution was skipped locally because no database password/Supabase keys exist in `.env`.
- Supabase Storage bucket `private-wellness-reports` policy configuration requires a real Supabase project during deployment setup.

## Pending tasks for later steps

- **Step 03:** PC Specs UI/UX transfer, design system, Sanctuary intro, and responsive application shell.
- **Steps 04–15:** Auth/onboarding/intake/safety gate, pose library & planner, MediaPipe camera & angle engine, session player & Tamil/English voice, SVG muscle map, persistence/analytics, Gemini & PDF report, privacy/a11y/security hardening, deployment, and `v1.0.0` release.

## Git branch

`main`

## Git commit hash

- Step 02 implementation commit: `e5a66c19430bd41869a61dfadf096a81a09f14c7` (`e5a66c1`)
- Step 02 handover commit: committed on `main` immediately following `e5a66c1`.

## Git commit and push status

- `git push origin main` succeeded for `e5a66c1` (`a11f623..e5a66c1 main -> main` to `https://github.com/pradeepkumar673/OPENCV_YOGA_TRAINER.git`).
- Handover commit pushed cleanly to `origin/main`.

## Instructions for the next step

First complete the local DB verification above (or confirm CI passed on `origin/main`) to clear the Step 02 gate, then proceed to **Step 03 of 15 — PC Specs UI/UX Transfer, Design System, Intro and App Shell** only when requested by the user.
