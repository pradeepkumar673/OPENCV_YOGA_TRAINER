# Demo & Live Rehearsal Plan — AI Yoga Therapy Coach (`v1.0.0`)

> **Important Disclosure:** All demo personas, `demo_only` condition rules, and the non-production 7-day sample history (`isDemoSeed = true` in `prisma/seed.ts`) are **synthetic demonstration fixtures**. They never mix with real accounts and must never be presented as real patient outcomes or medical clearance.

---

## 1. Seeded Synthetic Demo Personas

1. **Persona A — Gentle Lower-Back & Desk Stress (Eligible + 7-Day Demo History)**
   - Seeded only when `NODE_ENV !== 'production'` (`displayName: "DEMO ONLY — Arjun (Synthetic)"`, `isDemoSeed: true`).
   - Goal: Gentle lower-back mobility, self-reported pain `4/10 -> 3/10`, 0 red flags.
2. **Persona B — Knee Discomfort (Eligible with Chair/Wall Substitutions)**
   - Avoids deep knee flexion poses; planner selects seated/chair variants (`seated-cat-cow`, `chair-supported-mountain`).
3. **Persona C — Pregnancy or Post-Surgery Without Clearance (Blocked by Clearance Gate)**
   - Blocked server-side (`403 SAFETY_GATE_BLOCKED`) until explicit clinician clearance confirmation is recorded.
4. **Persona D — Red-Flag Positive (Hard Safety Block)**
   - Blocked across both UI and API; displays calm guidance to consult a qualified clinician or urgent medical care.

---

## 2. Live Demo Rehearsal Checklist (Pre-Presentation Verification)

- [ ] **Camera Framing & Distance:** Place laptop/phone 2–3 metres back at chest/hip height so head, shoulders, hips, knees, and ankles fit inside the canvas (`Framing Ready` badge green).
- [ ] **Lighting & Background:** Soft front/even lighting; avoid bright backlight behind demonstrator; ensure neutral background without bystanders.
- [ ] **HTTPS & Browser Camera Permissions:** Test `getUserMedia` on localhost (`http://localhost:5173`) or Vercel HTTPS domain; confirm browser `Permissions-Policy: camera=(self)` grants camera cleanly.
- [ ] **Laptop vs. Mobile Responsiveness:**
  - Verify desktop `1440×900` side-by-side Camera + Front/Back Muscle Anatomy Map.
  - Verify phone `390×844` tab strip (`Combined View`, `Camera Only`, `Muscle Anatomy Map`) keeps **Pain / Dizziness Stop** & **Pause** controls visible.
- [ ] **Bilingual Audio & Tamil Fallback:** Open `/settings`, run **Test English Voice** and **Test Tamil (தமிழ்) Voice**. On machines without a native `ta-IN` speech pack, confirm captions appear immediately without silent errors.
- [ ] **Offline / Network Drop Recovery:** Toggle offline or simulate disconnect cleanly—confirm local replay continues safely and `Unsynced Session Draft` recovery banner preserves check-in data cleanly.
- [ ] **Consenting Demonstrator & Backup Recording:** If using a pre-recorded backup clip for live contingencies, ensure explicit written consent from the demonstrator and **never** commit or upload webcam media into Git (`*.mp4`/`*.webm` remain gitignored).
