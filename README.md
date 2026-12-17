# AI Yoga Therapy Coach

Condition-aware AI yoga wellness coach prototype featuring safety-gated intake, deterministic 15–20-minute session planning, local browser MediaPipe posture feedback, an interactive front/back SVG muscle anatomy map, bilingual Tamil/English spoken coaching, pain tracking, and a non-diagnostic physiotherapist-ready PDF wellness summary.

> **Safety Notice:** This application is an educational and wellness prototype—**not** a medical device, diagnostic system, or substitute for qualified clinical care. Raw webcam video is processed locally in the browser and never uploaded or stored by default.

---

## Monorepo Structure

```text
.
├── frontend/           # React 19 + Vite 6 + Tailwind CSS v4 frontend (@yoga/web)
├── backend/            # Express 5 + TypeScript REST API (@yoga/api)
├── packages/
│   └── shared/         # Shared Zod schemas and TypeScript contracts (@yoga/shared)
├── prisma/             # Database schema & migrations
├── docs/               # Product, architecture, safety, privacy, UI map & step handovers
├── e2e/                # Playwright end-to-end tests
└── scripts/            # Workspace tooling scripts
```

---

## Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0`

---

## Quick Start

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables (optional for Step 01 health baseline):**

   ```bash
   cp .env.example .env
   ```

   See `.env.example` for variable descriptions. Never commit `.env` or secret keys.

3. **Start frontend & API in development mode:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - API Health Check: `http://localhost:5000/api/health`

---

## Workspace Scripts

| Command                     | Description                                                                 |
| :-------------------------- | :-------------------------------------------------------------------------- |
| `npm run dev`               | Builds `@yoga/shared` and starts API (`:5000`) + Web (`:5173`) concurrently |
| `npm run build`             | Builds `@yoga/shared`, `@yoga/api`, and `@yoga/web`                         |
| `npm run lint`              | Runs ESLint across all TypeScript/JS files                                  |
| `npm run typecheck`         | Runs TypeScript type-checking across all workspaces                         |
| `npm run test`              | Runs Vitest unit/integration tests in `shared`, `api`, and `web`            |
| `npm run test:e2e`          | Runs Playwright browser tests in `e2e/`                                     |
| `npm run format`            | Formats repository files with Prettier                                      |
| `npm run format:check`      | Checks formatting without modifying files                                   |
| `npm run db:generate`       | Generates Prisma Client from `prisma/schema.prisma`                         |
| `npm run db:migrate`        | Creates and applies development migrations (`prisma migrate dev`)           |
| `npm run db:migrate:deploy` | Applies committed migrations cleanly (`prisma migrate deploy`)              |
| `npm run db:status`         | Prints Prisma migration status                                              |
| `npm run db:seed`           | Runs idempotent demo seed (`prisma/seed.ts`)                                |
| `npm run db:reset`          | Local development reset only (refuses `NODE_ENV=production` & remote hosts) |
