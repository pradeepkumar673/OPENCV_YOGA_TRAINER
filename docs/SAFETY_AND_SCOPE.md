# Safety, Clinical Scope & Limitations

## 1. Non-Medical Wellness Prototype Disclosure

AI Yoga Therapy Coach is an **educational and wellness prototype**. It is **not** a medical device, diagnostic system, physiotherapy service, or substitute for personalised evaluation by a qualified physician, physiotherapist, or certified yoga therapist.

The application must never:

- Diagnose any injury, pathology, or medical condition.
- Claim that passing the intake questionnaire means exercise is medically cleared.
- Claim that a webcam or MediaPipe landmark stream can determine whether a posture is medically safe.
- Encourage a user to push through pain, numbness, dizziness, or breathlessness.

---

## 2. Vision & Sensor Limitations

MediaPipe Pose Landmarker estimates 33 approximate 2D/3D body landmarks from a standard RGB camera feed. It **cannot**:

- Detect internal joint inflammation, disc stress, ligament strain, or surgical healing status.
- Measure pain, fatigue, blood pressure, or dizziness.
- Measure real muscle activation (electromyography / EMG).
  - _Rule:_ The human muscle map's opacity/intensity indicator must always be labelled as an **estimated pose-depth indicator** derived from joint geometry, never as measured muscle activation.
  - _Catalog Validation & Depth Guard (Step 09):_ All starter muscle IDs validate cleanly against `MUSCLE_CATALOG` (`packages/shared/src/anatomy.ts`); unknown muscle IDs fail safely in diagnostic notices, and `PoseDepthProxyTracker` refuses to update when landmark tracking is unavailable.
- **Angle Geometry, Smoothing & Coverage Honesty (Step 07):**
  - Pure joint-angle math (`packages/shared/src/biomechanics.ts`) tracks anatomical left/right MediaPipe landmarks (`11/12`, `13/14`, `15/16`, `23/24`, `25/26`, `27/28`), ignores NaN/degenerate/low-visibility landmarks (`unavailable`, coloured muted slate rather than red), clears rolling smoother history after sustained tracking loss, and applies condition-specific angle overrides only when `reviewStatus === 'reviewed'` and `enabledInProduction === true`.
  - Hold timers begin accumulating only after `500 ms` of stable aligned visibility, pause on tracking loss or red alignment drift, and expose visible `coveragePct` alongside descriptive non-clinical consistency (`N/A` at 0% coverage).
  - Safety interruptions (`SafetyInterruptionStateMachine`) pause immediately on manual Pain/Dizziness Stop or sustained unsafe alignment and never auto-resume without explicit user selection.

---

## 3. Red-Flag & Clinician-Clearance Gates

1. **Red-Flag Screening Gate**
   - Examples of red-flag indicators include acute severe/radiating pain, sudden numbness/tingling/weakness, recent unexplained falls or trauma, chest pain, severe dizziness/fainting, or fever/unexplained systemic symptoms.
   - Any positive red-flag response immediately blocks automated session planning on **both** frontend and backend API (`403` / blocked assessment state).
   - The UI displays calm, non-alarmist guidance to stop and consult an appropriate healthcare professional (and contact local emergency services if experiencing urgent or severe symptoms).

2. **Pregnancy & Post-Surgery Gate**
   - Users reporting pregnancy or post-surgery recovery require explicit clinician-clearance confirmation before any personalised routine is generated.
   - Without documented user-confirmed clinician clearance, automated session generation remains blocked with clear next-step guidance.

---

## 4. Condition Rules & Provenance Governance

- Every pose and condition-specific joint-angle constraint carries explicit provenance metadata: `source`, `version`, `effectiveDate`, `reviewerName`, `reviewerRole`, `reviewStatus` (`draft` / `demo_only` / `reviewed`), `severity`, and `rationale`.
- Unreviewed or heuristic condition thresholds **must not** be presented as clinically validated or approved. They remain disabled in production safety enforcement or explicitly labelled as `demo_only` non-clinical rules.
- **Pose Catalog & Seed Workflow:** Starter poses (`STARTER_POSE_CATALOG`) and conditions (`STARTER_CONDITIONS`) are maintained in `@yoga/shared` and idempotently seeded into PostgreSQL via `npm run db:seed` (`prisma/seed.ts`), or managed by verified `admin` / `clinical_reviewer` roles via `POST|PUT /api/admin/poses`. Planner rules never infer disease treatment from pose names; wellness goals (e.g., `stress-relief`) are strictly separated from clearance-required states (`pregnancy`, `post-surgery-recovery`). If eligible poses are insufficient, the planner returns `cannot_build_plan` cleanly rather than padding with unsuitable poses.
- **Database & API Enforcement:** A PostgreSQL check constraint (`SafetyRuleMetadata_unreviewed_cannot_enable_prod`) prevents any row with `reviewStatus <> 'reviewed'` from setting `enabledInProduction = true`, and `GET /api/safety-rules` (`backend/src/services/safetyRules.service.ts`) strictly separates `activeClinicalRules` (`reviewed` + `enabledInProduction = true` + `!isDemoOnly`) from `demoOnlyRules`, never returning `draft` rules.
- Conservative defaults govern every rule: if landmark visibility is low or ambiguous, the angle engine marks feedback as uncertain/paused rather than issuing false confidence.

---

## 5. Stop-Session & Conservative Progression Rules

- During every live session, **Pause** and **Stop Session** controls remain immediately accessible.
- Users are explicitly instructed to stop immediately upon experiencing new or worsening sharp pain, tingling, dizziness, chest discomfort, or breathlessness.
- Post-session `0–10` pain check-ins and worsening-symptom flags are persisted **only** after explicit user confirmation (`postPainCheckConfirmed: true`), never auto-saved on close or background cancel.
- Daily streaks count **completed** sessions only (deduplicated per local calendar day in the user's configured timezone), so `abandoned` or `stopped_safety` sessions never create misleading streak inflation.
- **Deterministic Conservative Adaptive Progression (`PROGRESSION_RULE_VERSION = '1.0.0'`):**
  - Upgrades (`restorative -> gentle -> moderate`) require `>= 2` consecutive clean `completed` sessions with zero safety events, non-worsening pain, `trackingCoveragePct >= 60%`, and `overallFormScore >= 70%`. A lower pain rating alone never triggers an upgrade.
  - Rising pain, new/worsening symptoms, or any safety interruption automatically suppresses upgrades (`progressionLockedBySafety`) and may step down difficulty or recommend rest; users can also lower difficulty or hold steady at any time without inferring medical recovery or diagnosis.
- **Dashboard & Trend Honesty (Step 11):**
  - All dashboard overview metrics, pain trends, and form/coverage charts query persisted caller-scoped data only, expose sample counts and clear definitions (`N/A` when missing), preserve `null` gaps (`connectNulls={false}` in Recharts) rather than connecting missing sessions with synthetic lines, and never claim causal clinical improvement.

---

## 6. AI (Gemini) Safety Isolation

- Gemini is strictly optional and limited to generating plain-language explanations (English/Tamil) of already-approved pose metadata and numeric session summaries.
- Gemini prompts enforce strict Zod input/output schemas with PII redaction.
- Gemini never generates pose plans, modifies condition restrictions, alters angle thresholds, overrides red-flag blocks, or issues medical advice.
- **Guardrails & Offline Templates (Step 12):** Backend output validation (`validateSafeAiExplanation` & `sanitizeFactsForPrompt`) strips PII patterns before outgoing requests, validates Tamil Unicode presence for `ta`, verifies key numeric metrics appear verbatim, rejects diagnostic/clearance phrasing, enforces per-user rate limits + `4500ms` timeout, and seamlessly falls back to reviewed English/Tamil templates (`buildTemplateExplanation`). Generated one-page PDF reports explicitly display **NON-DIAGNOSTIC WELLNESS SUMMARY — NOT A MEDICAL ASSESSMENT**, export UTC timestamp, app version, and store files privately with short-lived signed/scoped downloads.
