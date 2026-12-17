# Demo & Verification Plan — AI Yoga Therapy Coach

> **Important Disclosure:** All demo personas, pose rules labelled `demo_only`, and sample sessions are **synthetic demonstration fixtures**. They do **not** represent real patient outcomes, clinical validation, or physiotherapy endorsements.

---

## 1. Planned Demo Personas (Seeded in Step 02 / Step 04)

1. **Persona A — Gentle Lower-Back & Desk Stress (Eligible)**
   - Goal: Mobility & stress relief
   - Pain rating: 3/10 (mild stiffness)
   - Red flags: None
   - Expected outcome: Eligible for conservative 15–20-minute gentle mobility session (warm-up, main, cool-down) avoiding deep spinal flexion/load.

2. **Persona B — Knee Discomfort (Eligible with Easier Variants)**
   - Goal: Gentle strength & balance
   - Condition: Knee arthritis / sensitivity
   - Red flags: None
   - Expected outcome: Avoids deep knee-flexion poses; planner substitutes seated or wall-supported variants.

3. **Persona C — Pregnancy or Post-Surgery Without Clearance (Blocked by Clearance Gate)**
   - Condition: Pregnancy (or recent surgery) without confirmed clinician clearance
   - Expected outcome: Session generation blocked; calm clinician-clearance guidance displayed.

4. **Persona D — Red-Flag Positive (Blocked by Safety Gate)**
   - Red flag: Sudden numbness/tingling or severe acute pain
   - Expected outcome: Hard block on both UI and API; calm advice to consult a healthcare professional (or emergency services if urgent).

---

## 2. Camera-Independent Automated Verification

Because CI runners and headless test environments lack physical webcams:

- **Step 06–07** will include deterministic MediaPipe landmark fixture files (`33` landmarks per frame) simulating good alignment, amber drift, low-visibility occlusion, and safety-stop postures.
- **Step 08** will verify Web Speech API voice selection/fallback via mockable speech adapters.
- **Live Camera Rehearsal (Step 15)** will document manual verification on a real webcam device (desktop + mobile viewport) without storing raw video frames.
