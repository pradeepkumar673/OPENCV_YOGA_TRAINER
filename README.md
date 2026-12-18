# AI Yoga Therapy Coach (`v1.0.0`)

Condition-aware yoga wellness coach prototype featuring safety-gated intake, deterministic 15–20-minute session planning, local browser MediaPipe posture feedback (33 landmarks), an interactive front/back SVG muscle anatomy map, bilingual Tamil/English spoken coaching, pain tracking, conservative adaptive progression, and a non-diagnostic physiotherapist-ready PDF wellness summary.

> **Safety & Privacy Notice:** This application is an educational and wellness prototype—**not** a medical device, diagnostic system, or substitute for qualified clinical care. Raw webcam video frames are processed locally inside browser memory and are **never** uploaded or stored by default.

---

## Monorepo Architecture

```text
.
├── frontend/             # React 19 + Vite 6 + Tailwind CSS v4 (@yoga/web)
├── backend/              # Express 5 + TypeScript + Prisma + PDFKit API (@yoga/api)
├── packages/shared/      # Shared Zod schemas, planner, biomechanics, analytics & i18n (@yoga/shared)
├── prisma/               # PostgreSQL schema, RLS/table migrations & idempotent demo seed
├── docs/                 # Product spec, ERD, API contract, acceptance matrix, deployment & handovers
├── e2e/                  # Playwright Chromium end-to-end tests
├── scripts/              # MediaPipe WASM sync, dev DB reset, and bundle secret-leak checks
├── render.yaml           # Render Web Service deployment blueprint for @yoga/api
└── vercel.json           # Vercel SPA & security-header config for @yoga/web
```

---

## Quick Start

1. **Install dependencies cleanly:**

   ```bash
   npm ci
   ```

2. **Configure environment variables:**

   ```bash
   cp .env.example .env
   ```

   Required server-only variables for full PostgreSQL + Supabase Auth/Storage features:
   - `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_ORIGIN`, `PORT`
   - Optional: `GEMINI_API_KEY` (server-only; falls back cleanly to reviewed English/Tamil templates if omitted), `SENTRY_DSN`
   - Public browser env vars (`VITE_*` only): `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

3. **Run PostgreSQL migrations & idempotent non-production demo seed:**

   ```bash
   npm run db:generate
   npm run db:migrate:deploy
   npm run db:seed
   ```

4. **Start frontend (`:5173`) & backend API (`:5000`) concurrently:**

   ```bash
   npm run dev
   ```

---

## Workspace & QA Scripts

| Command                  | Description                                                                      |
| :----------------------- | :------------------------------------------------------------------------------- |
| `npm run dev`            | Builds `@yoga/shared` and launches API + Vite frontend concurrently              |
| `npm run format:check`   | Verifies Prettier formatting across the workspace                                |
| `npm run lint`           | Runs ESLint across all workspaces                                                |
| `npm run typecheck`      | Runs strict TypeScript checks (`shared`, `backend`, `frontend`)                  |
| `npm run test`           | Runs Vitest suites (`@yoga/shared`, `@yoga/api`, `@yoga/web`)                    |
| `npm run build`          | Builds production artifacts (`packages/shared`, `backend/dist`, `frontend/dist`) |
| `npm run security:check` | Audits `frontend/dist` for 0 source maps and 0 server-only secret leaks          |
| `npm run test:e2e`       | Executes Playwright Chromium end-to-end tests across all routes                  |

---

## Documentation Index

- [Product Specification](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/PRODUCT_SPEC.md) & [15-Step Roadmap](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/ROADMAP.md)
- [System Architecture](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/ARCHITECTURE.md), [ERD](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/architecture/ERD.md) & [API Contract](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/API_CONTRACT.md)
- [Safety & Clinical Scope](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/SAFETY_AND_SCOPE.md) & [Privacy Policy](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/PRIVACY.md)
- [UI Reference Fidelity Map](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/UI_REFERENCE_MAP.md) & [Demo Rehearsal Plan](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/DEMO_PLAN.md)
- [Deployment & Security Runbook](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/DEPLOYMENT_AND_SECURITY.md)
- [Requirement Acceptance Matrix](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/ACCEPTANCE_MATRIX.md) & [Release Notes (`v1.0.0`)](file:///e:/projects/OPENCV_YOGA_TRAINER/docs/RELEASE_NOTES_v1.0.0.md)
