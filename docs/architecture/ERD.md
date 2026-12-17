# Entity-Relationship Diagram & Data Governance

## 1. Relational Schema Diagram (Prisma + Supabase PostgreSQL)

```mermaid
erDiagram
  UserProfile ||--o{ ConsentRecord : grants
  UserProfile ||--o{ UserConditionSelection : selects
  UserProfile ||--o{ RedFlagResponse : submits
  UserProfile ||--o{ SessionPlan : owns
  UserProfile ||--o{ Session : performs
  UserProfile ||--o{ PosePerformanceMetric : records
  UserProfile ||--o{ PainLog : logs
  UserProfile ||--o{ SafetyEvent : triggers
  UserProfile ||--o| ProgressState : tracks
  UserProfile ||--o| VoicePreference : configures
  UserProfile ||--o{ GeneratedReport : exports
  UserProfile ||--o{ AuditEvent : audits

  HealthCondition ||--o{ UserConditionSelection : referenced_by
  HealthCondition ||--o{ ConditionConstraint : shapes
  HealthCondition ||--o{ Contraindication : restricts

  Pose ||--o{ PoseVariant : has_easier_variant
  Pose ||--o{ PoseMuscle : targets
  Pose ||--o{ DefaultPoseConstraint : defines
  Pose ||--o{ ConditionConstraint : overridden_by
  Pose ||--o{ Contraindication : restricted_by
  Pose ||--o{ SessionPose : included_in
  Pose ||--o{ SafetyEvent : associated_with

  PoseVariant ||--o{ SessionPose : substituted_in

  SafetyRuleMetadata ||--o{ ConditionConstraint : governs
  SafetyRuleMetadata ||--o{ Contraindication : governs

  SessionPlan ||--o{ Session : instantiates
  Session ||--o{ SessionPose : sequences
  Session ||--o{ PainLog : contextualizes
  Session ||--o{ SafetyEvent : logs
  SessionPose ||--o{ PosePerformanceMetric : measures
```

---

## 2. Tables & Ownership Classification

| Domain                          | Tables                                                                                                                                                                 | Primary Key / Identity                          | Ownership & RLS                                                                                     |
| :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| **User & Intake**               | `UserProfile`, `ConsentRecord`, `UserConditionSelection`, `RedFlagResponse`                                                                                            | UUID (`supabaseAuthId` unique on `UserProfile`) | Strict owner-only RLS + server `userId` filter                                                      |
| **Catalog & Safety Governance** | `HealthCondition`, `Pose`, `PoseVariant`, `PoseMuscle`, `DefaultPoseConstraint`, `SafetyRuleMetadata`, `ConditionConstraint`, `Contraindication`, `ContentTranslation` | UUID + stable unique `slug` / `ruleCode`        | Read-only catalog; unreviewed rules blocked from active clinical status via DB `CHECK` & API filter |
| **Sessions & Progress**         | `SessionPlan`, `Session`, `SessionPose`, `PosePerformanceMetric`, `PainLog`, `SafetyEvent`, `ProgressState`, `VoicePreference`                                         | UUID                                            | Strict owner-only RLS + server `userId` filter                                                      |
| **Reports & Audit**             | `GeneratedReport`, `AuditEvent`                                                                                                                                        | UUID                                            | Owner-only (`GeneratedReport`); owner read-only (`AuditEvent`); private Storage bucket for PDFs     |

---

## 3. Data Retention, Soft-Delete & Deletion Strategy

- **Minimum Necessary Data:** `UserProfile` stores only display name, optional `ageRange`, language/unit/accessibility preferences, and wellness goal—no government IDs, street addresses, or raw camera media.
- **Soft-Delete & Retention:** User-owned records (`UserProfile`, `UserConditionSelection`, `RedFlagResponse`, `SessionPlan`, `Session`, `PainLog`, `SafetyEvent`, `GeneratedReport`) carry `deletedAt` and retention timestamps (`retentionExpiresAt` / `expiresAt`).
- **Cascade on Account Erasure:** Hard deletion of `UserProfile` cascades to all dependent user-owned relational rows (`onDelete: Cascade`), clears `AuditEvent.userId` (`SetNull`, keeping non-PII audit trail), and deletes private objects in Supabase Storage (`private-wellness-reports`).

---

## 4. Dual-Layer Ownership Enforcement (API + RLS)

1. **Privileged Server Role Reality:** Prisma connects using the server-side PostgreSQL `DATABASE_URL`. Because privileged database roles bypass RLS, **every** Express route and repository helper in `apps/api/src/services/ownership.ts` MUST resolve `req.auth.userId` from a verified Supabase Auth JWT and explicitly filter every query/mutation by `userId` + `deletedAt: null`.
2. **PostgreSQL RLS Defense-in-Depth:** Migration `20261217000100_rls_and_guards` enables Row-Level Security on all 23 tables and restricts `authenticated` database sessions via `auth.uid()` and `public.is_profile_owner("userId")`.
