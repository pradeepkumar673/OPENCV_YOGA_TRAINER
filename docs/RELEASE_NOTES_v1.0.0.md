# Release Notes — `v1.0.0` (AI Yoga Therapy Coach)

**Classification:** Non-Diagnostic Educational Yoga Wellness Prototype  
**Baseline Release Date:** 2026-12-18

## Highlights

- **Safety-Gated Intake & Deterministic Planner (`@yoga/shared`, `@yoga/api`):**
  - Explicit versioned consents (`camera`, `data_processing`, `clinician_clearance_ack`), red-flag blocking (`403 SAFETY_GATE_BLOCKED`), pregnancy/post-surgery clinician-clearance gate, condition-tagged pose library with easier variants, and deterministic 15–20-minute session planning.
- **On-Device Vision & Posture Intelligence (`@yoga/web`):**
  - Browser-local `@mediapipe/tasks-vision@1.4.0` (33 landmarks) with zero webcam uploads, canvas skeleton alignment overlay, `RollingAngleSmoother`, `CalibrationTracker`, traffic-light alignment feedback (`green` / `amber` / `red` / `unavailable`), 500 ms stability hold gating, and non-auto-resuming safety interruptions.
- **Interactive SVG Muscle Anatomy Map & Tamil/English Voice Coaching:**
  - Custom front/back SVG human anatomy map with 16 bilingual muscle groups, geometric target-proximity depth proxy (explicitly labelled **Not EMG Activation**), accessible Text List fallback, and cooldown-queued single-cue Web Speech coaching in English & Tamil (`ta-IN`).
- **Persistence, Streaks, Recharts Analytics & PDF Handoff:**
  - Confirmation-gated `0–10` post-session pain check-ins, timezone-aware daily streaks, conservative adaptive progression (`v1.0.0`), Recharts pain/form trend charts (`connectNulls={false}`) with tabular alternatives, server-only Gemini explanations with offline EN/TA fallback templates, and private single-page A4 PDF wellness summaries (`pdfkit`).
- **Privacy Center & Security Hardening:**
  - Personal JSON export (`GET /api/privacy/export`), soft-delete + Supabase Storage/Auth cleanup (`DELETE /api/privacy/account`), rate limits, `256kb` JSON payload cap, Helmet + `Permissions-Policy`, and zero source-map/secret-leak bundle check (`npm run security:check`).

## Known Limitations & Boundaries

1. **Clinical Scope:** Not a medical device or clinical diagnostic system; condition-specific rules labelled `demo_only` require formal physiotherapy validation before clinical deployment.
2. **Database & Hosted Verification:** Automated tests pass cleanly locally using in-memory Prisma/fetch mocks (`postgresRls.integration.test.ts` skips without `DATABASE_URL`/`REQUIRE_DB_TESTS=1` and runs under CI Postgres); live Supabase `.env` credentials and Render/Vercel dashboard setup remain operator-supplied.
3. **Browser Speech & Vision Hardware:** Real-time frame rate and native Tamil Web Speech playback vary by client hardware, GPU/WebGL acceleration, lighting, and installed OS voice packs.

## Suggested Future Work

- Multi-reviewer clinical threshold verification workflow (`reviewStatus = 'reviewed'`) with physiotherapy partner sign-off.
- Multilingual onboarding and expanded regional language audio packs beyond English/Tamil.
- Native mobile camera framing helper calibration presets for portrait/landscape orientation.
