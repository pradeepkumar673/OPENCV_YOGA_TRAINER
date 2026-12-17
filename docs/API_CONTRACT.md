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

#### Safety-Gated Endpoints: `POST /api/plans/preview`, `POST /api/plans`, `POST /api/sessions`

Enforce `assertSafetyGateEligible` server-side before planning or session start. Any positive red flag, missing clinician clearance for pregnancy/post-surgery, severe pain (`8–10`), missing intake, or revoked data-processing consent returns `403 SAFETY_GATE_BLOCKED` / `403 CONSENT_REQUIRED`.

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

| Step        | Route Group           | Endpoints                                                                                                                                                             |
| :---------- | :-------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Step 04** | Auth & Profile        | `GET /api/me`, `PUT /api/me/onboarding`, `PUT /api/me/consent`, `DELETE /api/me`                                                                                      |
| **Step 04** | Intake & Safety Gate  | `GET /api/intake/current`, `PUT /api/intake/draft`, `POST /api/intake/submit`                                                                                         |
| **Step 05** | Pose Library          | `GET /api/poses`, `GET /api/poses/:slug`, `GET /api/poses/:slug/variants`, `GET /api/conditions`                                                                      |
| **Step 05** | Session Planner       | `POST /api/plans/preview`, `POST /api/plans`, `GET /api/plans/:id`                                                                                                    |
| **Step 10** | Sessions & Logs       | `POST /api/sessions`, `GET /api/sessions`, `GET /api/sessions/:id`, `PATCH /api/sessions/:id/complete`, `POST /api/sessions/:id/safety-events`, `POST /api/pain-logs` |
| **Step 11** | Progress & Analytics  | `GET /api/progress/summary`, `GET /api/progress/trends`                                                                                                               |
| **Step 12** | Explanations & Report | `POST /api/ai/explain`, `POST /api/reports/wellness-pdf`, `GET /api/reports/:id`                                                                                      |
| **Step 13** | Privacy Controls      | `GET /api/privacy/export`, `DELETE /api/privacy/account`                                                                                                              |
