# System Architecture — AI Yoga Therapy Coach

## 1. High-Level Architecture

The repository is structured as a single npm-workspaces TypeScript monorepo:

```text
OPENCV_YOGA_TRAINER/
├── frontend/             # React 19 + Vite + TypeScript + Tailwind CSS v4 frontend (@yoga/web)
├── backend/              # Node.js + Express 5 + TypeScript REST API (@yoga/api)
├── packages/
│   └── shared/           # Shared Zod schemas, domain types, and API DTOs (@yoga/shared)
├── prisma/               # PostgreSQL schema, migrations, and idempotent seed scripts (Step 02)
├── docs/                 # Product spec, safety, privacy, API contract, UI map, handovers
├── e2e/                  # Playwright end-to-end tests
└── scripts/              # Verification & workspace helper scripts
```

---

## 2. Technology Baseline

| Layer                                  | Choice                                                                                                                                                      | Role                                                                                                                                               |
| :------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend (`frontend/`)**             | React 19, Vite 6, TypeScript, Tailwind CSS v4                                                                                                               | Responsive UI, camera overlay, SVG muscle map, session player                                                                                      |
| **State & Routing**                    | React Router, Zustand, TanStack Query, React Hook Form + Zod                                                                                                | Added incrementally in Steps 03–04                                                                                                                 |
| **Motion & Reference UI**              | Custom Sanctuary CSS tokens, Framer Motion (`motion`), `prefers-reduced-motion`                                                                             | Reproduces PC Specs visual/interaction system (Step 03)                                                                                            |
| **Vision (Client-Local)**              | `@mediapipe/tasks-vision@1.4.0` (Pose Landmarker Lite `float16`, Apache-2.0), `getUserMedia`, Canvas 2D, `requestAnimationFrame`                            | Local 33-landmark pose estimation & skeleton overlay (`scripts/sync-mediapipe-wasm.mjs`); zero video upload (Step 06)                              |
| **Biomechanics (`@yoga/shared`)**      | Deterministic joint-angle engine, rolling smoother (5–10 frames), neutral calibration, 500 ms hold eligibility & safety stop controller (`biomechanics.ts`) | Computes traffic-light alignment (`green`/`amber`/`red`/`unavailable`), coverage-honest consistency, and non-auto-resuming interruptions (Step 07) |
| **Voice & Session Player**             | Guided timer (`GuidedSessionController`), single-cue cooldown queue (`CorrectionQueueController`), browser `SpeechSynthesis` + text captions                | Bilingual `ta-IN`/`en-IN` single-message coaching with honest text fallback & valid-hold timing (Step 08)                                          |
| **Anatomy Map (`@yoga/shared` + SVG)** | Typed 16-region muscle catalog (`anatomy.ts`), original MIT/project-licensed front/back SVG map (`AnatomySilhouetteSvg.tsx`), depth proxy                   | Interactive primary/secondary intended-muscle map with target-proximity depth proxy (not EMG) & text fallback (Step 09)                            |
| **Backend (`backend/`)**               | Node.js 20+, Express 5, TypeScript, Helmet, CORS, Zod                                                                                                       | REST API, deterministic planner, server-side safety gates, Gemini proxy                                                                            |
| **Database & Auth**                    | Supabase PostgreSQL, Prisma ORM, Supabase Auth, Supabase Storage                                                                                            | Relational persistence, identity verification, RLS, private PDF storage (Step 02+)                                                                 |
| **AI Explanations**                    | Gemini API (server-side only)                                                                                                                               | Plain-language English/Tamil explanation of approved pose/metric data (Step 12)                                                                    |
| **Testing & CI**                       | Vitest, React Testing Library, Supertest, Playwright, ESLint, Prettier, GitHub Actions                                                                      | Automated unit, integration, contract, UI, and CI verification                                                                                     |

---

## 3. Architectural Boundaries & Invariants

1. **Deterministic Safety & Planning Core**
   - Red-flag screening, pregnancy/post-surgery clearance gates, pose eligibility filtering, 15–20-minute session construction, joint-angle evaluation, and conservative progression live in deterministic TypeScript modules with full unit test coverage.
   - The optional Gemini integration (Step 12) runs strictly downstream of deterministic rules and **cannot** alter safety decisions, thresholds, pose eligibility, or progression.

2. **Local-Only Camera Processing**
   - Webcam streams stay inside the browser tab. Canvas rendering and MediaPipe landmark inference execute client-side.
   - Only derived numeric metrics (e.g., smoothed joint angles, form status counts, hold durations, safety interruption events) are persisted to the backend after explicit user consent.

3. **Shared Contract Layer (`@yoga/shared`)**
   - All request/response schemas (starting with `HealthResponseSchema` in Step 01) are defined once with Zod in `packages/shared` and consumed by both `backend/` and `frontend/`.

4. **Server-Side Ownership Enforcement**
   - Every protected API endpoint validates the caller's Supabase Auth identity server-side and scopes all Prisma queries/mutations by authenticated `userId`, reinforced by PostgreSQL Row-Level Security (RLS) policies for direct client/storage paths.

5. **Deployment Topology (Target Step 14)**
   - **Frontend:** Vercel (`frontend/` static/SPA build)
   - **Backend:** Render (`backend/` Node/Express service)
   - **Data & Auth:** Supabase Managed PostgreSQL + Auth + Storage
