-- Step 10 additive columns for session timing separation (wall clock vs valid hold), rule version, timezone, and post-session symptom check
ALTER TABLE "Session"
  ADD COLUMN IF NOT EXISTS "ruleVersion" VARCHAR(32) NOT NULL DEFAULT '1.0.0',
  ADD COLUMN IF NOT EXISTS "timezone" VARCHAR(64) NOT NULL DEFAULT 'UTC',
  ADD COLUMN IF NOT EXISTS "totalWallClockSeconds" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "totalValidHoldSeconds" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "trackingCoveragePct" DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "postWorseningSymptoms" BOOLEAN;

ALTER TABLE "SessionPose"
  ADD COLUMN IF NOT EXISTS "validHoldSeconds" INTEGER NOT NULL DEFAULT 0;
