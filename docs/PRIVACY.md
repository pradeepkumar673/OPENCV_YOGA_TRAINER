# Privacy, Data Minimization & Security Policy

## 1. Core Privacy Principles

1. **Zero Raw Video Storage or Upload by Default**
   - Webcam streams accessed via `getUserMedia` are processed 100% locally in the user's browser using MediaPipe Tasks Vision.
   - Raw video, camera frames, screenshots, or audio recordings are **never** transmitted to the API, stored in Supabase Storage, or written to disk by default.
   - Only derived numeric posture metrics (joint-angle summaries, visibility flags, hold durations, form state counts) and user-submitted logs are persisted.

2. **Minimum Necessary Health & Wellness Data**
   - Collect only fields directly required for conservative session planning and progress tracking (goal, age range where needed, selected conditions/limitations, red-flag boolean outcome, pain rating, session logs, language/accessibility preferences).
   - Never embed health conditions, pain ratings, or personal notes in URLs, query parameters, browser analytics payloads, or server request logs.

3. **Explicit Versioned Consent**
   - Camera access and wellness data processing require separate, explicit user consent stored with `consentVersion` and `consentedAt` timestamps.
   - Users can review and revoke consent at any time; revoking data-processing consent halts persistence and offers export/deletion.

---

## 2. Authentication, Authorization & Secret Hygiene

- **Identity:** Supabase Auth handles registration, sign-in, session tokens, and password recovery. No custom password hashing or parallel auth store is maintained.
- **Server-Side Ownership:** Every protected Express route verifies the user's Supabase JWT server-side (`apps/api/src/middleware/auth.ts`) and filters all Prisma queries by the authenticated `userId` (`apps/api/src/services/ownership.ts`). We never rely solely on RLS for privileged Prisma connections.
- **RLS Defense-in-Depth:** PostgreSQL Row-Level Security (RLS) policies (`prisma/migrations/20261217000100_rls_and_guards/migration.sql`) are enforced on all user-owned tables and private Supabase Storage bucket (`private-wellness-reports`, accessed only via short-lived server-generated signed URLs).
- **Secret Segregation:**
  - Browser (`VITE_*`): Only `VITE_API_BASE_URL` (and later public `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
  - Server-only: `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`. Never bundled, logged, or returned in API responses.

---

## 3. Data Retention, Export & Deletion

- Users can export their persisted profile, intake history, session records, pain logs, and safety events in structured JSON (plus non-diagnostic PDF summary).
- Account deletion removes or anonymizes user-owned profile, intake, session, pain, and generated report records in PostgreSQL and private Supabase Storage, and revokes the Supabase Auth account.
- `.gitignore` explicitly blocks `.env*` (except `.env.example`), `*.pem`, `*.key`, `*.sql` dumps, `*.webm`/`*.mp4`/`*.wav`, and `data/private/` / `exports/private/`.
