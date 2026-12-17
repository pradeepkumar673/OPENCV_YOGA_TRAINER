# Product Specification — AI Yoga Therapy Coach

> **Scope Status:** Locked (Step 01 Baseline)  
> **Classification:** Condition-aware yoga **wellness prototype** — NOT a medical device, diagnostic tool, or clinical treatment service.

---

## 1. Product Summary

AI Yoga Therapy Coach is a responsive full-stack web application that helps adults practice gentle, condition-aware yoga wellness routines at home. It screens users with an intake and red-flag safety gate, generates personalised 15–20-minute sessions strictly from eligible poses, guides posture locally in the browser using MediaPipe Pose Landmarker (33 landmarks), explains intended muscle involvement on an interactive front/back SVG map, speaks one calm correction at a time in Tamil or English, tracks post-session pain and form trends, adjusts future sessions conservatively, and produces a non-diagnostic physiotherapist-ready activity summary PDF.

---

## 2. Locked Feature Scope

### 2.1 User Entry, Onboarding & Intake

- **Authentication:** Sign-up, sign-in, sign-out, session restoration, protected routes, and account deletion via Supabase Auth.
- **Onboarding:** Display name, age/age range (only where required), language preference (`en` English / `ta` Tamil), units, accessibility preferences (`prefers-reduced-motion`, high contrast, voice settings), explicit camera consent, and data-processing consent with version/timestamp and revocation.
- **Health Intake:** Primary wellness goal, selected conditions (including lower-back pain, knee arthritis, pregnancy, stress, and post-surgery recovery), current pain rating on a clearly described 0–10 numeric scale, relevant movement limitations, clinician clearance context (for pregnancy and post-surgery), and red-flag screening.
- **Save & Resume:** Draft saving, edit/review intake, and explicit disclosure that completing the questionnaire is **not** medical clearance.

### 2.2 Deterministic Safety Gate

- **Red-flag screening:** Any positive red-flag answer blocks automated session generation on both client and API, displaying calm escalation guidance to seek appropriate medical advice (and local emergency services for urgent/severe symptoms).
- **Pregnancy & post-surgery gate:** Requires explicit clinician-clearance confirmation before personalised plan generation; if absent or uncertain, blocks automated session creation and provides safe next-step guidance.
- **Strict isolation:** Neither frontend state nor LLM output can bypass or modify safety gate decisions.

### 2.3 Yoga Pose Library & Variants

- **Structured pose metadata:** Stable ID, Sanskrit & common names, English & Tamil display names, step-by-step instructions, breathing cues, difficulty tier, duration, required camera view, required MediaPipe landmarks, target joint-angle ranges, form check rules, stop conditions, primary/secondary intended muscles, condition suitability (`include` / `avoid` / `needs-clinician-review`), avoid tags, contraindications, modifications/easier variants, transitions, and provenance/reviewer metadata.
- **Variants:** Parent–child relationships with explicit substitution rationale, selectable by both the planner and live session player.

### 2.4 Deterministic 15–20-Minute Session Planner

- Filters poses strictly: hard red-flag gate → clinician-clearance gate → condition contraindications/avoid tags → movement limitations, prior pain response, difficulty, and time budget.
- Builds balanced warm-up / main / cool-down sequences totalling **15–20 minutes** with rest transitions and per-pose selection rationale.
- Returns a safe "cannot build plan" state if eligible poses are insufficient rather than padding with unsuitable poses.
- Deterministic and versioned; supports plan preview, pose replacement, easier-variant swap, and confirmation.

### 2.5 Live Camera, MediaPipe & Angle Engine

- **Local Vision:** MediaPipe Tasks Vision Pose Landmarker runs locally in the browser (`getUserMedia` + Canvas + `requestAnimationFrame`), estimating 33 landmarks. Raw video frames are **never** saved or uploaded by default.
- **Visual Overlay:** Draws an aligned skeleton overlay and traffic-light segment feedback (green / amber / red).
- **Geometry & Smoothing:** Configurable joint-angle calculations, visibility gating (ignores occluded/low-visibility landmarks), temporal smoothing (EMA/filter), and quick user calibration.
- **Condition-Aware Checks & Safety Interruptions:** Combines pose rules with conservative, provenance-labelled condition rules. Unreviewed condition rules remain disabled or explicitly marked demo-only. Includes pause/stop triggers for concerning form or user-reported pain/dizziness/breathlessness.

### 2.6 Session Player & Bilingual Voice

- Guided pose instructions, breathing cues, hold timer, session progress bar, pause/resume/skip/stop controls, calm correction prompts, easier variant switcher, and one spoken correction at a time in **Tamil (`ta`)** or **English (`en`)** via Web Speech API with graceful fallback and mute control.

### 2.7 Human Muscle Anatomy Map

- Interactive front and back SVG anatomy illustration with addressable named muscle regions.
- Highlights intended **primary** and **secondary** muscles for the active pose.
- Opacity modulation indicates **estimated pose-depth indicator** derived from joint angles—explicitly labelled as a geometric depth proxy, **never** measured muscle activation (EMG).

### 2.8 Post-Session Logging, Progress & Adaptive Progression

- **After Session:** Pain rating (0–10), optional notes, completion status, form summaries, safety events, and server-side persistence.
- **Progress & Streaks:** Session history, consistency streaks, pain trend, form trend, and progression history.
- **Conservative Adjustment:** Rising pain or safety interruptions automatically prevent difficulty increases and step down intensity/variants conservatively.

### 2.9 Dashboard, Constrained Gemini Layer & Wellness Report

- **Dashboard:** Consistency, form scores, pain trends, and recent session summaries powered exclusively by persisted user data.
- **Optional Gemini Explanations:** Server-side Gemini API explains already-approved pose metadata and session metrics in plain English or Tamil with strict Zod input/output schemas and PII redaction. Gemini never diagnoses, prescribes, or overrides safety/planner rules.
- **One-Page PDF Report:** Physiotherapist-facing wellness activity summary generated from real persisted data, clearly stamped as **non-diagnostic** and intended to support clinical conversation.

### 2.10 Privacy, Security & Reference UI/UX

- **Per-User Ownership:** Server-side user verification on every protected route + Supabase PostgreSQL RLS policies.
- **Data Rights:** JSON export and account/record deletion endpoints.
- **UI/UX System:** Reproduces the visual and interaction identity of `E:\projects\PC_Spec_project\PC_SPECS_PROJECT` (Dark Forest `#14231B`, Aged Parchment `#F1E8D2`, Antique Gold `#AA8950`, Blossom Pink `#E9A6B7`, Torii/Sanctuary intro sequence, editorial navigation, Sakuga micro-interactions, Tamil/English typography) adapted 100% to yoga wellness with zero gaming copy or logic.
