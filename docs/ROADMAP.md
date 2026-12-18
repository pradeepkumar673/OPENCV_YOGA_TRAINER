# 15-Step Development Roadmap

| Step   | Phase                    | Title                                                                                       | Status                                                             |
| :----- | :----------------------- | :------------------------------------------------------------------------------------------ | :----------------------------------------------------------------- |
| **01** | Foundation               | Repository foundation, product contract, architecture, UI reference map, health check & CI  | **Completed**                                                      |
| **02** | Data foundation          | Supabase PostgreSQL schema, Prisma migrations, idempotent seed data and RLS                 | **Implemented (Local DB Verification Deferred)**                   |
| **03** | Visual foundation        | PC Specs UI/UX transfer, design system, Sanctuary intro, and responsive application shell   | **Completed**                                                      |
| **04** | User entry & safety      | Authentication, onboarding, health intake, consent and deterministic red-flag safety gate   | **Completed**                                                      |
| **05** | Yoga intelligence        | Pose library, condition metadata, variants and deterministic 15–20-minute session planner   | **Completed**                                                      |
| **06** | Vision foundation        | Live camera permissions, MediaPipe Pose Landmarker (33 landmarks) & skeleton overlay        | **Completed**                                                      |
| **07** | Posture intelligence     | Angle engine, smoothing, calibration, traffic-light feedback and safety interruptions       | **Completed**                                                      |
| **08** | Guided coaching          | Session player, hold timer, controls, easier variants and bilingual Tamil/English voice     | **Completed**                                                      |
| **09** | Anatomy visualization    | Front/back human muscle anatomy SVG map & estimated pose-depth visual indicator             | **Completed**                                                      |
| **10** | Persistence & adaptation | Session persistence, pain logs, streaks and conservative adaptive progression               | **Completed**                                                      |
| **11** | Analytics & insights     | Dashboard, analytics, session history and responsive charts from real persisted data        | **Completed**                                                      |
| **12** | AI & clinical handoff    | Constrained Gemini explanations, Tamil content layer and one-page non-diagnostic PDF report | **Completed**                                                      |
| **13** | Quality & privacy        | End-to-end integration, accessibility, mobile UX and privacy export/deletion controls       | **Completed**                                                      |
| **14** | Production readiness     | Security hardening, full automated test suite, performance & Vercel/Render deployment       | **Completed (Live Deploy Pending Operator Dashboard Credentials)** |
| **15** | Release                  | Final acceptance audit, real-device demo rehearsal, documentation & `v1.0.0` release        | Pending                                                            |
