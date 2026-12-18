# Deployment, Security Hardening, Performance & Rollback Guide

## 1. Security Hardening Verification Checklist

- **Authentication & Authorization:**
  - Every private API endpoint verifies Supabase Bearer JWTs server-side (`backend/src/middleware/auth.ts`) and filters Prisma queries by the caller's profile `userId`.
  - PostgreSQL RLS policies (`prisma/migrations/20261217000100_rls_and_guards/migration.sql`) enforce defense-in-depth row ownership and private Storage access (`private-wellness-reports`).
- **Rate Limits, Body Limits & Security Headers (`backend/src/app.ts`):**
  - `helmet()` + `Permissions-Policy: camera=(self), microphone=(), geolocation=()` + `x-powered-by` disabled.
  - Strict JSON payload cap `express.json({ limit: '256kb' })` mitigates memory exhaustion payloads (`413 REQUEST_ERROR`).
  - Sliding-window rate limiting (`backend/src/middleware/rateLimit.ts`): `60 req/min` on auth-sensitive routes (`/api/me`, `/api/intake`, `/api/privacy`, `/api/admin/poses`), and `25 req/min` on AI/Report endpoints (`/api/ai`, `/api/reports`), returning `429 RATE_LIMITED` + `Retry-After`.
- **Safe Logging & Optional Sentry Telemetry (`backend/src/lib/observability.ts`):**
  - HTTP logs strip query parameters and omit headers, cookies, tokens, and health payloads.
  - When `SENTRY_DSN` is set in Render/server secrets, 5xx errors emit sanitized status/error-name envelopes only.
- **Zero Client Bundle Secrets (`scripts/verify-bundle-secrets.mjs`):**
  - `frontend/vite.config.ts` enforces `sourcemap: false` in production builds.
  - `npm run security:check` scans every built file under `frontend/dist/` confirming zero `.map` files and zero `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`, or `DIRECT_URL` leaks.

---

## 2. Production Dependency Audit (`npm audit --omit=dev`)

Observed output: **0 critical**, **5 high** transitive/breaking vulnerabilities across 215 production dependencies:

| Package                                     | Advisory                                                | Severity | Disposition & Mitigation                                                                                                                                                                               |
| :------------------------------------------ | :------------------------------------------------------ | :------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@prisma/config` (`deepmerge-ts`, `effect`) | GHSA-ggr8-5vv4-36mx, GHSA-7589-6fvf-x4pw                | High     | Build/CLI-only Prisma tooling (`prisma@6.19.3`); never executed on untrusted runtime HTTP input. Upgrading to `prisma@7.10.1` is a breaking major change deferred post-v1.                             |
| `zod` (`<4.6.6`, currently `3.24.2`)        | GHSA-mrhx-c7xc-m3w5 (oversized constrained collections) | High     | Mitigated at HTTP ingress via `express.json({ limit: '256kb' })` and explicit array `.max(...)` bounds on all route schemas; `zod@4` major migration deferred to avoid breaking `@hookform/resolvers`. |

---

## 3. Deployment Architecture (Vercel + Render + Supabase)

### A. Supabase (Database, Auth & Private Storage)

1. Create a production Supabase project with HTTPS enabled.
2. Enable Email/Password auth and configure Redirect URLs to your Vercel production domain.
3. Run database migrations & seed idempotently from CI or a secure operator shell:
   ```bash
   npm run db:migrate:deploy
   npm run db:seed
   ```
4. Ensure private Storage bucket **`private-wellness-reports`** is **not public** (only backend signed URLs / `DELETE` calls using `SUPABASE_SERVICE_ROLE_KEY` may access objects).

### B. Backend API on Render (`render.yaml`)

1. Connect GitHub repository (`main` branch) to Render Web Service using [render.yaml](file:///e:/projects/OPENCV_YOGA_TRAINER/render.yaml).
2. Configure **server-only** environment secrets in Render Dashboard (never commit values):
   - `CLIENT_ORIGIN` (comma-separated allowed HTTPS frontend URLs, e.g. `https://<app>.vercel.app`)
   - `DATABASE_URL` (pooled PostgreSQL connection string)
   - `DIRECT_URL` (direct PostgreSQL connection string for Prisma migrations)
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY` (optional; deterministic template fallback runs automatically if omitted)
   - `SENTRY_DSN` (optional error tracking)
3. Readiness health check endpoint: `GET /api/health/ready` (`200 ready` / `503 degraded`).

### C. Frontend on Vercel (`vercel.json`)

1. Import repository on Vercel with [vercel.json](file:///e:/projects/OPENCV_YOGA_TRAINER/vercel.json) (enforces HTTPS + `Permissions-Policy: camera=(self)` required for browser `getUserMedia`).
2. Configure **public browser-safe** env vars ONLY in Vercel:
   - `VITE_API_BASE_URL` = `https://<render-service>.onrender.com`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

---

## 4. Camera Runtime & Device Performance Characteristics

- **Architecture Characteristics (Measured Design Constants):**
  - `@mediapipe/tasks-vision@1.4.0` (`Pose Landmarker Lite float16/1`) executes 100% locally via WASM + WebGL/CPU inside the browser.
  - Frame smoothing & UI React state sync are throttled (`lastUiSyncRef >= 160 ms`) so canvas landmark overlay renders independently of React component re-renders, while hold eligibility requires `500 ms` of stable visibility.
  - Audio coaching dispatches are gated by single-message priority queues and per-rule cooldowns (`6s–9s`).
- **Hardware & Browser Limitations:** Real-time frame rate and battery/thermal draw vary by client GPU/WebGL support, lighting contrast, and mobile thermal throttling; low-visibility frames degrade cleanly to `low_visibility` / `paused` hold timers without fake posture scores. Physical device FPS telemetry on the target laptop/phone should be recorded in [STEP-15.md](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/handover/STEP-15.md) during real-device demo rehearsal.

---

## 5. Backup, Restore & Rollback Steps

- **Backups:** Rely on Supabase daily automated backups / PITR (or operator `pg_dump --format=custom` against `DIRECT_URL`, storing encrypted backups strictly outside Git).
- **Restore:** Restore snapshot into staging Supabase project, verify `npm run db:status`, then update `DATABASE_URL` / `DIRECT_URL` if promoting.
- **Rollback:**
  1. **Frontend (Vercel):** Instant 1-click rollback to previous immutable deployment in Vercel Dashboard.
  2. **Backend (Render):** Redeploy previous verified Git commit SHA / Render deploy revision (`All Step 02–10 migrations are additive; avoid destructive drop migrations in hotfixes`).
