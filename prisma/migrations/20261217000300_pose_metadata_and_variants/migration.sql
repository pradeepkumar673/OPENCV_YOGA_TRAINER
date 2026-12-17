-- Step 05: Add structured formChecks, stopConditions, avoidTags, transitions & variant resolution tags
ALTER TABLE "Pose"
  ADD COLUMN "formChecks" JSONB,
  ADD COLUMN "stopConditions" JSONB,
  ADD COLUMN "avoidTags" JSONB,
  ADD COLUMN "transitionCueEn" VARCHAR(240),
  ADD COLUMN "transitionCueTa" VARCHAR(280);

ALTER TABLE "PoseVariant"
  ADD COLUMN "resolvesAvoidTags" JSONB;
