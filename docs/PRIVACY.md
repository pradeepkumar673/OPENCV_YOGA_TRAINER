# Privacy, Data Minimization & Security Policy

## 1. Core Privacy Principles

1. **Zero Raw Video Storage or Upload by Default**
   - Webcam streams accessed via `getUserMedia` are processed 100% locally in the user's browser using `@mediapipe/tasks-vision@1.4.0` (Pose Landmarker Lite `float16/1`, Apache-2.0; local WASM synced via `scripts/sync-mediapipe-wasm.mjs`).
   - Raw video, camera frames, screenshots, or raw landmark streams are **never** transmitted to the API, logged to stdout/storage, or written to disk; all media tracks stop immediately when stopping the camera or exiting `/session`.
   - Only derived numeric posture metrics (joint-angle summaries, visibility flags, hold durations, form state counts) and user-submitted logs are persisted in later steps.

2. **Minimum Necessary Health & Wellness Data**
   - Collect only fields directly required for conservative session planning and progress tracking (goal, age range where needed, selected conditions/limitations, red-flag boolean outcome, pain rating, session logs, language/accessibility preferences).
   - Never embed health conditions, pain ratings, or personal notes in URLs, query parameters, browser analytics payloads, or server request logs.

3. **Explicit Versioned Consent**
   - Camera access and wellness data processing require separate, explicit user consent stored with `consentVersion` and `consentedAt` timestamps.
   - Users can review and revoke consent at any time; revoking data-processing consent halts persistence and offers export/deletion.

---

## 2. Authentication, Authorization & Secret Hygiene

- **Identity:** Supabase Auth handles registration, sign-in, session tokens, and password recovery. No custom password hashing or parallel auth store is maintained.
- **Server-Side Ownership:** Every protected Express route verifies the user's Supabase JWT server-side (`backend/src/middleware/auth.ts`) and filters all Prisma queries by the authenticated `userId` (`backend/src/services/ownership.ts`). We never rely solely on RLS for privileged Prisma connections.
- **RLS Defense-in-Depth:** PostgreSQL Row-Level Security (RLS) policies (`prisma/migrations/20261217000100_rls_and_guards/migration.sql`) are enforced on all user-owned tables and private Supabase Storage bucket (`private-wellness-reports`, accessed only via short-lived server-generated signed URLs).
- **Secret Segregation:**
  - Browser (`VITE_*`): Only `VITE_API_BASE_URL` (and later public `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
  - Server-only: `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`. Never bundled, logged, or returned in API responses.

---

## 3. Data Retention, Export & Deletion

- Users can export their persisted profile, intake history, session records, pain logs, and safety events in structured JSON (`GET /api/privacy/export`, downloadable from `/settings` Privacy Center and `/history`), plus generate one-page non-diagnostic PDFs (`/report`).
- Account deletion (`DELETE /api/privacy/account` or `/settings`) removes or soft-deletes user-owned profile, intake, plan, session, safety-event, pain, and generated report records in PostgreSQL and private Supabase Storage (`private-wellness-reports`), and revokes the Supabase Auth account.
- Signing out (`useAuthStore` transition) immediately terminates active browser camera `MediaStreamTrack`s and clears queued Web Speech audio (`frontend/src/hooks/useCameraPoseStream.ts`).
- `.gitignore` explicitly blocks `.env*` (except `.env.example`), `*.pem`, `*.key`, `*.sql` dumps, `*.webm`/`*.mp4`/`*.wav`, and `data/private/` / `exports/private/`.
