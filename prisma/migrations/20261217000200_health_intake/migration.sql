-- Step 04: HealthIntake table, bounds check & owner-only RLS
CREATE TYPE "IntakeStatus" AS ENUM ('draft', 'submitted');
CREATE TYPE "SafetyGateStatus" AS ENUM (
  'eligible_with_precautions',
  'blocked_red_flag',
  'blocked_clinician_clearance',
  'blocked_high_pain'
);

CREATE TABLE "HealthIntake" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "status" "IntakeStatus" NOT NULL DEFAULT 'draft',
  "primaryGoal" VARCHAR(64) NOT NULL,
  "selectedConditions" JSONB NOT NULL,
  "currentPainRating" INTEGER NOT NULL DEFAULT 0,
  "movementLimitations" JSONB NOT NULL,
  "isPregnant" BOOLEAN NOT NULL DEFAULT false,
  "isPostSurgery" BOOLEAN NOT NULL DEFAULT false,
  "clinicianClearanceConfirmed" BOOLEAN NOT NULL DEFAULT false,
  "limitationNote" VARCHAR(240),
  "redFlags" JSONB NOT NULL,
  "nonMedicalClearanceAcknowledged" BOOLEAN NOT NULL DEFAULT false,
  "safetyGateStatus" "SafetyGateStatus" NOT NULL DEFAULT 'blocked_clinician_clearance',
  "safetyGateReasons" JSONB NOT NULL,
  "submittedAt" TIMESTAMP(3),
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "HealthIntake_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "HealthIntake_painRating_range_check" CHECK ("currentPainRating" >= 0 AND "currentPainRating" <= 10),
  CONSTRAINT "HealthIntake_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "HealthIntake_userId_updatedAt_idx" ON "HealthIntake"("userId", "updatedAt");
CREATE INDEX "HealthIntake_userId_status_idx" ON "HealthIntake"("userId", "status");

GRANT SELECT, INSERT, UPDATE, DELETE ON public."HealthIntake" TO authenticated;
ALTER TABLE public."HealthIntake" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "health_intake_owner_all" ON public."HealthIntake"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));
