# API Contract — AI Yoga Therapy Coach

Base URL (local dev): `http://localhost:5000` (proxied from frontend `/api/*` via Vite).  
All request bodies, query params, and response payloads are validated with **Zod** using shared schemas in `@yoga/shared`.

---

## 1. Standard Response & Error Envelope

### Health Check (Implemented in Step 01)

#### `GET /api/health`

Returns live service status, version, environment, timestamp, uptime, and non-secret environment readiness summary.

**Response `200 OK`:**

```json
{
  "status": "ok",
  "service": "ai-yoga-therapy-api",
  "version": "0.1.0",
  "environment": "development",
  "timestamp": "2026-12-17T10:55:00.000Z",
  "uptimeSeconds": 1.24,
  "env": {
    "ready": false,
    "configured": ["PORT", "NODE_ENV", "CLIENT_ORIGIN"],
    "missing": ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]
  }
}
```

> Note: `env` reports variable **names only**, never values or secrets.

#### `GET /api/health/ready`

Checks service readiness and real PostgreSQL database connectivity (`SELECT 1` with latency measurement). Returns `200` when ready or `503` when degraded/unconfigured.

### Safety Rules & Ownership Foundation (Implemented in Step 02)

#### `GET /api/safety-rules`

Returns `activeClinicalRules` (strictly `reviewStatus = 'reviewed'`, `enabledInProduction = true`, `isDemoOnly = false`) and, only when `?includeDemo=true`, explicitly separated `demoOnlyRules`. Draft/unreviewed rules are never returned as active clinical rules.

#### `GET /api/me/profile` (Authenticated — Bearer Supabase JWT)

Returns the authenticated caller's `UserProfile` scoped strictly by `req.auth.userId`.

#### `GET|POST /api/me/pain-logs`, `GET|PATCH|DELETE /api/me/pain-logs/:id` (Authenticated — Bearer Supabase JWT)

CRUD endpoints for the caller's own `PainLog` records (`0–10` validated scale). All queries and mutations enforce ownership (`userId = req.auth.userId`, `deletedAt: null`) and return `404` for records owned by other users.

### Auth, Onboarding, Intake & Safety Gate (Implemented in Step 04)

#### `POST /api/me/bootstrap` & `GET|PUT /api/me/onboarding` (Authenticated — Bearer Supabase JWT)

Provisions the caller's `UserProfile` on first login and persists minimal onboarding preferences plus versioned `ConsentRecord` entries (`camera`, `data_processing`).

#### `PUT /api/me/consent` & `DELETE /api/me` (Authenticated — Bearer Supabase JWT)

Allows granting or revoking individual consent records (`camera`, `data_processing`, `clinician_clearance_ack`) with timestamps, and soft-deletes user profile/intake/pain records on account deletion request.

#### `GET /api/intake/current`, `PUT /api/intake/draft`, `POST /api/intake/submit` (Authenticated — Bearer Supabase JWT)

Persists intake drafts and submitted health intakes (`primaryGoal`, `selectedConditions`, `currentPainRating`, `movementLimitations`, pregnancy/post-surgery clinician clearance, red-flag screening, and non-medical clearance acknowledgment). Evaluates deterministic safety gate server-side (`eligible_with_precautions`, `blocked_red_flag`, `blocked_clinician_clearance`, `blocked_high_pain`).

#### `GET /api/poses`, `GET /api/poses/:slug`, `GET /api/poses/:slug/variants`, `GET /api/conditions` (Authenticated — Bearer Supabase JWT — Implemented in Step 05)

Returns active pose catalog metadata (with `formChecks`, `stopConditions`, `avoidTags`, `transitionCueEn/Ta`, muscles, joint-angle constraints, condition suitability rules, easier variants, and `isDemoSeed` / `provenanceStatus` labels) and active condition tags. Supports `?q=`, `?category=`, `?difficulty=`, and `?condition=` filters (`400 VALIDATION_ERROR` on invalid filter enum, `404 POSE_NOT_FOUND` on unknown slug).

#### `POST /api/admin/poses`, `PUT /api/admin/poses/:slug` (Admin / Clinical Reviewer Only — Implemented in Step 05)

Requires authenticated session plus `admin` or `clinical_reviewer` role (`403 FORBIDDEN_ADMIN_ONLY` otherwise). Validates payloads with `CreatePoseAdminInputSchema`, upserts pose metadata/muscles/constraints/variants, and appends an `AuditEvent` record.

#### `POST /api/plans/preview`, `POST /api/plans`, `GET /api/plans`, `GET /api/plans/:id` (Authenticated & Safety-Gated — Implemented in Step 05)

- Runs `assertSafetyGateEligible` first (`403 SAFETY_GATE_BLOCKED` / `403 CONSENT_REQUIRED` on positive red flag, unconfirmed pregnancy/post-surgery clearance, missing intake, or revoked consent).
- Deterministically builds a versioned (`plannerVersion = '1.0.0'`) 15–20-minute (`900–1200s`) warm-up -> main -> cool-down routine via `buildDeterministicSessionPlan`, enforcing contraindications (`avoid`), clearance rules (`needs_clinician_review`), `caution_modify` avoid tags, movement limitations, and pain pacing, and supporting validated easier-variant switches and eligible pose replacements.
- Returns `status: 'cannot_build_plan'` (and `422 CANNOT_BUILD_PLAN` on `POST /api/plans`) when eligible catalog content is insufficient rather than padding with unsuitable poses.
- `GET /api/plans` and `GET /api/plans/:id` enforce strict caller ownership (`userId = req.auth.userId`, returning `404 PLAN_NOT_FOUND` for other users' plans).

#### `POST /api/sessions`, `GET /api/sessions`, `GET /api/sessions/:id`, `PATCH /api/sessions/:id`, `POST /api/sessions/:id/complete`, `POST /api/sessions/:id/safety-events`, `DELETE /api/sessions/:id` (Authenticated & Safety-Gated — Implemented in Step 10)

- `POST /api/sessions` enforces `assertSafetyGateEligible` first (`403 SAFETY_GATE_BLOCKED` / `403 CONSENT_REQUIRED`), starts an owned `in_progress` session with ordered `SessionPose` rows (`variantId`, `plannedSeconds`), optional `pre_session` `PainLog`, `timezone`, and `ruleVersion`.
- `PATCH /api/sessions/:id` & `POST /api/sessions/:id/complete` persist terminal/intermediate session lifecycles (`in_progress`, `paused`, `completed`, `stopped_safety`, `abandoned`), `totalWallClockSeconds`, `totalValidHoldSeconds`, `trackingCoveragePct`, `overallFormScore`, `postWorseningSymptoms`, `SessionPose` outcomes, `PosePerformanceMetric`, and `SafetyEvent` rows.
- Post-session `PainLog` rows (`0–10` intake scale) are saved **only** when `postPainCheckConfirmed: true` is explicitly sent.
- Recomputes timezone-aware daily streaks (deduplicating same-day completions and counting only `completed` sessions) and deterministic conservative progression (`PROGRESSION_RULE_VERSION = '1.0.0'`).
- `GET /api/sessions`, `GET /api/sessions/:id`, and `DELETE /api/sessions/:id` enforce strict caller ownership (`404 NOT_FOUND` for other users).

#### `GET|POST /api/pain-logs`, `GET|PATCH|DELETE /api/pain-logs/:id` & `PATCH /api/progress/preference` (Authenticated — Implemented in Step 10)

- Full ownership-checked CRUD for pre/post/standalone `0–10` pain logs (`404 NOT_FOUND` across accounts).
- `PATCH /api/progress/preference` lets the user explicitly choose `keep_current` or `reduce_difficulty` (`moderate -> gentle -> restorative`) at any time.

#### `GET /api/progress/summary`, `GET /api/progress/trends` & Filtered `GET /api/sessions` (Authenticated — Implemented in Step 11)

- `GET /api/progress/summary?range=7d|30d|90d|all&timezone=...`: Computes caller-scoped KPI metrics (completed sessions, weekly consistency, current/best streaks, sample-counted form consistency & tracking coverage, total practice time, safety events, recent sessions), pain/form trend series, metric definitions, and caller intake/plan gate context (`safetyGateStatus`, `blockedReason`).
- `GET /api/progress/trends?range=...&timezone=...`: Validates range (`400 VALIDATION_ERROR` on invalid range) and returns user-entered pre/post/check-in pain trends and session form/coverage trends with `null` gaps preserved (never interpolated).
- `GET /api/sessions?status=...&from=YYYY-MM-DD&to=YYYY-MM-DD&timezone=...`: Filters caller sessions cleanly and attaches owned `sessionPlanTitle`.

#### `POST /api/ai/explain`, `POST /api/ai/feedback`, `GET|POST|DELETE /api/reports/...` (Authenticated — Implemented in Step 12)

- `POST /api/ai/explain`: Accepts strictly bounded approved pose/session/dashboard facts + target locale (`en` | `ta`), redacts PII before prompt construction, enforces a sliding-window per-user rate limit & `4500ms` Gemini HTTPS timeout, rejects unsafe clinical/diagnostic claims or dropped numeric facts, and falls back deterministically to reviewed English/Tamil templates (`source: 'gemini_ai' | 'template_fallback'`).
- `POST /api/ai/feedback`: Logs user flags on explanations to `AuditEvent`.
- `POST /api/reports/wellness-pdf`: Requires `nonDiagnosticDisclaimerAck: true`, computes exact period metrics from PostgreSQL records, renders a single-page A4 PDF (`pdfkit`), uploads privately to Supabase Storage (`private-wellness-reports/{userId}/{reportId}.pdf`) or authorized fallback cache, and returns short-lived signed/scoped download URLs.
- `GET /api/reports`, `GET /api/reports/:id`, `GET /api/reports/:id/download`, `DELETE /api/reports/:id`: Strict caller ownership checks (`404 NOT_FOUND` across accounts) + private storage cleanup on delete.

#### `GET /api/privacy/summary`, `GET /api/privacy/export` & `DELETE /api/privacy/account` (Authenticated — Implemented in Step 13)

- `GET /api/privacy/summary`: Returns caller's versioned `ConsentRecord` entries (`camera`, `data_processing`, `clinician_clearance_ack`), record counts (`sessions`, `painLogs`, `reports`), and documented retention policy metadata.
- `GET /api/privacy/export`: Streams caller-only personal JSON download (`Content-Disposition: attachment; filename="yoga-privacy-export-YYYY-MM-DD.json"`, `Cache-Control: no-store`) including profile, consents, health intakes, session plans, sessions, pain logs, progression state, and report metadata, appending an `AuditEvent`.
- `DELETE /api/privacy/account`: Removes caller PDF objects from `private-wellness-reports`, soft-deletes PostgreSQL user records (`UserProfile`, `HealthIntake`, `SessionPlan`, `Session`, `SafetyEvent`, `PainLog`, `GeneratedReport`), records anonymized audit entry, and invokes `supabaseAdmin.auth.admin.deleteUser`.

### Standard Error Envelope (All Endpoints)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable safe error summary",
    "details": []
  }
}
```

---

## 2. Planned Endpoint Surface (Steps 02–12)

Endpoints below are locked by the product specification and will be implemented in their respective steps:

| Step        | Route Group           | Endpoints                                                                                                                                                                                                                         |
| :---------- | :-------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Step 04** | Auth & Profile        | `GET /api/me`, `PUT /api/me/onboarding`, `PUT /api/me/consent`, `DELETE /api/me`                                                                                                                                                  |
| **Step 04** | Intake & Safety Gate  | `GET /api/intake/current`, `PUT /api/intake/draft`, `POST /api/intake/submit`                                                                                                                                                     |
| **Step 05** | Pose Library          | `GET /api/poses`, `GET /api/poses/:slug`, `GET /api/poses/:slug/variants`, `GET /api/conditions`, `POST/PUT /api/admin/poses` (Implemented)                                                                                       |
| **Step 05** | Session Planner       | `POST /api/plans/preview`, `POST /api/plans`, `GET /api/plans`, `GET /api/plans/:id` (Implemented)                                                                                                                                |
| **Step 10** | Sessions & Logs       | `POST/GET /api/sessions`, `GET/PATCH/DELETE /api/sessions/:id`, `POST /api/sessions/:id/complete`, `POST /api/sessions/:id/safety-events`, `GET/POST/PATCH/DELETE /api/pain-logs`, `PATCH /api/progress/preference` (Implemented) |
| **Step 11** | Progress & Analytics  | `GET /api/progress/summary`, `GET /api/progress/trends`, filtered `GET /api/sessions` (Implemented)                                                                                                                               |
| **Step 12** | Explanations & Report | `POST /api/ai/explain`, `POST /api/ai/feedback`, `GET\|DELETE /api/reports/:id`, `POST /api/reports/wellness-pdf`, `GET /api/reports/:id/download` (Implemented)                                                                  |
| **Step 13** | Privacy Controls      | `GET /api/privacy/summary`, `GET /api/privacy/export`, `DELETE /api/privacy/account` (Implemented)                                                                                                                                |
