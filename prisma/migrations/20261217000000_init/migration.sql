-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "PreferredLanguage" AS ENUM ('en', 'ta');

-- CreateEnum
CREATE TYPE "MeasurementUnit" AS ENUM ('metric', 'imperial');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('camera', 'data_processing', 'clinician_clearance_ack');

-- CreateEnum
CREATE TYPE "ConditionCategory" AS ENUM ('wellness_goal', 'musculoskeletal', 'pregnancy_post_surgery', 'stress_recovery');

-- CreateEnum
CREATE TYPE "PoseCategory" AS ENUM ('warmup', 'standing', 'seated', 'supine', 'balance', 'cooldown');

-- CreateEnum
CREATE TYPE "DifficultyTier" AS ENUM ('gentle', 'moderate', 'restorative');

-- CreateEnum
CREATE TYPE "CameraView" AS ENUM ('front', 'side', 'either');

-- CreateEnum
CREATE TYPE "MuscleInvolvementRole" AS ENUM ('primary', 'secondary');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('draft', 'demo_only', 'reviewed');

-- CreateEnum
CREATE TYPE "RuleSeverity" AS ENUM ('info', 'caution', 'hard_stop');

-- CreateEnum
CREATE TYPE "ConditionSuitability" AS ENUM ('include', 'caution_modify', 'avoid', 'needs_clinician_review');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('draft', 'confirmed', 'completed', 'blocked', 'archived');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('in_progress', 'paused', 'completed', 'stopped_safety', 'abandoned');

-- CreateEnum
CREATE TYPE "SessionPhase" AS ENUM ('warmup', 'main', 'cooldown');

-- CreateEnum
CREATE TYPE "SessionPoseStatus" AS ENUM ('pending', 'active', 'completed', 'skipped', 'stopped_safety');

-- CreateEnum
CREATE TYPE "PainTiming" AS ENUM ('pre_session', 'post_session', 'check_in');

-- CreateEnum
CREATE TYPE "SafetyEventType" AS ENUM ('red_flag_block', 'clinician_clearance_block', 'user_stopped_pain', 'user_stopped_dizziness', 'form_safety_pause', 'low_visibility_pause');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('physiotherapist_summary_pdf', 'privacy_json_export');

-- CreateEnum
CREATE TYPE "AuditActorRole" AS ENUM ('user', 'system', 'admin_reviewer');

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" UUID NOT NULL,
    "supabaseAuthId" UUID NOT NULL,
    "displayName" VARCHAR(100) NOT NULL,
    "ageRange" VARCHAR(32),
    "preferredLanguage" "PreferredLanguage" NOT NULL DEFAULT 'en',
    "units" "MeasurementUnit" NOT NULL DEFAULT 'metric',
    "reducedMotion" BOOLEAN NOT NULL DEFAULT false,
    "highContrast" BOOLEAN NOT NULL DEFAULT false,
    "primaryGoal" VARCHAR(120),
    "retentionExpiresAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "consentType" "ConsentType" NOT NULL,
    "consentVersion" VARCHAR(32) NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "grantedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthCondition" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(64) NOT NULL,
    "nameEn" VARCHAR(120) NOT NULL,
    "nameTa" VARCHAR(160) NOT NULL,
    "category" "ConditionCategory" NOT NULL,
    "requiresClinicianClearance" BOOLEAN NOT NULL DEFAULT false,
    "descriptionEn" TEXT NOT NULL,
    "descriptionTa" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDemoSeed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealthCondition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserConditionSelection" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "conditionId" UUID NOT NULL,
    "severityNote" VARCHAR(240),
    "clinicianClearanceConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "clearanceConfirmedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserConditionSelection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RedFlagResponse" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "flagCode" VARCHAR(64) NOT NULL,
    "promptKey" VARCHAR(120) NOT NULL,
    "responsePositive" BOOLEAN NOT NULL,
    "blockedSessionPlanning" BOOLEAN NOT NULL DEFAULT false,
    "assessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" VARCHAR(300),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RedFlagResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pose" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "sanskritName" VARCHAR(120) NOT NULL,
    "commonNameEn" VARCHAR(120) NOT NULL,
    "commonNameTa" VARCHAR(160) NOT NULL,
    "category" "PoseCategory" NOT NULL,
    "difficulty" "DifficultyTier" NOT NULL,
    "defaultDurationSeconds" INTEGER NOT NULL,
    "requiredCameraView" "CameraView" NOT NULL DEFAULT 'either',
    "requiredLandmarks" JSONB NOT NULL,
    "instructionsEn" TEXT NOT NULL,
    "instructionsTa" TEXT NOT NULL,
    "breathingCueEn" VARCHAR(240) NOT NULL,
    "breathingCueTa" VARCHAR(280) NOT NULL,
    "provenanceSource" VARCHAR(160) NOT NULL,
    "provenanceStatus" "ReviewStatus" NOT NULL DEFAULT 'demo_only',
    "reviewerName" VARCHAR(120),
    "reviewerRole" VARCHAR(120),
    "reviewedAt" TIMESTAMP(3),
    "isDemoSeed" BOOLEAN NOT NULL DEFAULT false,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PoseVariant" (
    "id" UUID NOT NULL,
    "parentPoseId" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "titleEn" VARCHAR(120) NOT NULL,
    "titleTa" VARCHAR(160) NOT NULL,
    "easierLevel" INTEGER NOT NULL DEFAULT 1,
    "substitutionRationale" TEXT NOT NULL,
    "instructionsEn" TEXT NOT NULL,
    "instructionsTa" TEXT NOT NULL,
    "targetAngleOverrides" JSONB,
    "isDemoSeed" BOOLEAN NOT NULL DEFAULT false,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PoseVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PoseMuscle" (
    "id" UUID NOT NULL,
    "poseId" UUID NOT NULL,
    "muscleRegionId" VARCHAR(64) NOT NULL,
    "muscleNameEn" VARCHAR(100) NOT NULL,
    "muscleNameTa" VARCHAR(140) NOT NULL,
    "involvementRole" "MuscleInvolvementRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PoseMuscle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyRuleMetadata" (
    "id" UUID NOT NULL,
    "ruleCode" VARCHAR(80) NOT NULL,
    "source" VARCHAR(160) NOT NULL,
    "version" VARCHAR(32) NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "reviewerName" VARCHAR(120),
    "reviewerRole" VARCHAR(120),
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'draft',
    "severity" "RuleSeverity" NOT NULL DEFAULT 'caution',
    "rationale" TEXT NOT NULL,
    "enabledInProduction" BOOLEAN NOT NULL DEFAULT false,
    "isDemoOnly" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SafetyRuleMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DefaultPoseConstraint" (
    "id" UUID NOT NULL,
    "poseId" UUID NOT NULL,
    "jointName" VARCHAR(64) NOT NULL,
    "landmarkTriplet" JSONB NOT NULL,
    "minAngleDeg" DOUBLE PRECISION NOT NULL,
    "maxAngleDeg" DOUBLE PRECISION NOT NULL,
    "amberToleranceDeg" DOUBLE PRECISION NOT NULL DEFAULT 12,
    "minVisibility" DOUBLE PRECISION NOT NULL DEFAULT 0.55,
    "cueEn" VARCHAR(240) NOT NULL,
    "cueTa" VARCHAR(280) NOT NULL,
    "provenanceSource" VARCHAR(160) NOT NULL,
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'demo_only',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DefaultPoseConstraint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConditionConstraint" (
    "id" UUID NOT NULL,
    "conditionId" UUID NOT NULL,
    "poseId" UUID NOT NULL,
    "safetyRuleId" UUID NOT NULL,
    "jointName" VARCHAR(64) NOT NULL,
    "overrideMinAngleDeg" DOUBLE PRECISION,
    "overrideMaxAngleDeg" DOUBLE PRECISION,
    "holdLimitSeconds" INTEGER,
    "cautionPromptEn" VARCHAR(260) NOT NULL,
    "cautionPromptTa" VARCHAR(300) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConditionConstraint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contraindication" (
    "id" UUID NOT NULL,
    "poseId" UUID NOT NULL,
    "conditionId" UUID NOT NULL,
    "safetyRuleId" UUID NOT NULL,
    "suitability" "ConditionSuitability" NOT NULL,
    "avoidTag" VARCHAR(80),
    "rationale" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contraindication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionPlan" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "plannerVersion" VARCHAR(32) NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'draft',
    "targetDurationMin" INTEGER NOT NULL,
    "actualDurationMin" INTEGER NOT NULL,
    "blockedReason" VARCHAR(260),
    "isDemoSeed" BOOLEAN NOT NULL DEFAULT false,
    "planPayload" JSONB NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "sessionPlanId" UUID,
    "status" "SessionStatus" NOT NULL DEFAULT 'in_progress',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "completedPoseCount" INTEGER NOT NULL DEFAULT 0,
    "plannedPoseCount" INTEGER NOT NULL DEFAULT 0,
    "overallFormScore" DOUBLE PRECISION,
    "isDemoSeed" BOOLEAN NOT NULL DEFAULT false,
    "notes" VARCHAR(400),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessionPose" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "poseId" UUID NOT NULL,
    "variantId" UUID,
    "sequenceOrder" INTEGER NOT NULL,
    "phase" "SessionPhase" NOT NULL,
    "plannedSeconds" INTEGER NOT NULL,
    "actualSeconds" INTEGER NOT NULL DEFAULT 0,
    "status" "SessionPoseStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SessionPose_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PosePerformanceMetric" (
    "id" UUID NOT NULL,
    "sessionPoseId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "greenPercent" DOUBLE PRECISION NOT NULL,
    "amberPercent" DOUBLE PRECISION NOT NULL,
    "redPercent" DOUBLE PRECISION NOT NULL,
    "avgAngleDeg" DOUBLE PRECISION,
    "estimatedDepthRatio" DOUBLE PRECISION,
    "lowVisibilityRatio" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "calibrationBaseline" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PosePerformanceMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PainLog" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "sessionId" UUID,
    "timing" "PainTiming" NOT NULL,
    "painRating" INTEGER NOT NULL,
    "bodyArea" VARCHAR(80),
    "notes" VARCHAR(300),
    "isDemoSeed" BOOLEAN NOT NULL DEFAULT false,
    "loggedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PainLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SafetyEvent" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "sessionId" UUID,
    "poseId" UUID,
    "eventType" "SafetyEventType" NOT NULL,
    "severity" "RuleSeverity" NOT NULL DEFAULT 'caution',
    "details" VARCHAR(300) NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SafetyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgressState" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "currentStreakDays" INTEGER NOT NULL DEFAULT 0,
    "longestStreakDays" INTEGER NOT NULL DEFAULT 0,
    "totalCompletedSessions" INTEGER NOT NULL DEFAULT 0,
    "lastSessionAt" TIMESTAMP(3),
    "currentDifficultyTier" "DifficultyTier" NOT NULL DEFAULT 'gentle',
    "progressionLockedBySafety" BOOLEAN NOT NULL DEFAULT false,
    "lastAdjustmentReason" VARCHAR(240),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgressState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VoicePreference" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "language" "PreferredLanguage" NOT NULL DEFAULT 'en',
    "isMuted" BOOLEAN NOT NULL DEFAULT false,
    "speechRate" DOUBLE PRECISION NOT NULL DEFAULT 0.95,
    "selectedVoiceName" VARCHAR(120),
    "cueCooldownSeconds" INTEGER NOT NULL DEFAULT 6,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoicePreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedReport" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "storageBucket" VARCHAR(80) NOT NULL,
    "storageObjectPath" VARCHAR(240) NOT NULL,
    "reportType" "ReportType" NOT NULL,
    "nonDiagnosticDisclaimerAck" BOOLEAN NOT NULL DEFAULT true,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GeneratedReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "actorRole" "AuditActorRole" NOT NULL DEFAULT 'user',
    "action" VARCHAR(80) NOT NULL,
    "resourceType" VARCHAR(64) NOT NULL,
    "resourceId" VARCHAR(80),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentTranslation" (
    "id" UUID NOT NULL,
    "namespace" VARCHAR(64) NOT NULL,
    "translationKey" VARCHAR(120) NOT NULL,
    "locale" "PreferredLanguage" NOT NULL,
    "textValue" TEXT NOT NULL,
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'demo_only',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_supabaseAuthId_key" ON "UserProfile"("supabaseAuthId");

-- CreateIndex
CREATE INDEX "UserProfile_deletedAt_idx" ON "UserProfile"("deletedAt");

-- CreateIndex
CREATE INDEX "ConsentRecord_userId_consentType_idx" ON "ConsentRecord"("userId", "consentType");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentRecord_userId_consentType_consentVersion_key" ON "ConsentRecord"("userId", "consentType", "consentVersion");

-- CreateIndex
CREATE UNIQUE INDEX "HealthCondition_slug_key" ON "HealthCondition"("slug");

-- CreateIndex
CREATE INDEX "HealthCondition_category_isActive_idx" ON "HealthCondition"("category", "isActive");

-- CreateIndex
CREATE INDEX "UserConditionSelection_userId_isActive_idx" ON "UserConditionSelection"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "UserConditionSelection_userId_conditionId_key" ON "UserConditionSelection"("userId", "conditionId");

-- CreateIndex
CREATE INDEX "RedFlagResponse_userId_assessedAt_idx" ON "RedFlagResponse"("userId", "assessedAt");

-- CreateIndex
CREATE INDEX "RedFlagResponse_userId_responsePositive_idx" ON "RedFlagResponse"("userId", "responsePositive");

-- CreateIndex
CREATE UNIQUE INDEX "Pose_slug_key" ON "Pose"("slug");

-- CreateIndex
CREATE INDEX "Pose_category_difficulty_isEnabled_idx" ON "Pose"("category", "difficulty", "isEnabled");

-- CreateIndex
CREATE INDEX "Pose_provenanceStatus_idx" ON "Pose"("provenanceStatus");

-- CreateIndex
CREATE INDEX "PoseVariant_parentPoseId_easierLevel_idx" ON "PoseVariant"("parentPoseId", "easierLevel");

-- CreateIndex
CREATE UNIQUE INDEX "PoseVariant_parentPoseId_slug_key" ON "PoseVariant"("parentPoseId", "slug");

-- CreateIndex
CREATE INDEX "PoseMuscle_muscleRegionId_idx" ON "PoseMuscle"("muscleRegionId");

-- CreateIndex
CREATE UNIQUE INDEX "PoseMuscle_poseId_muscleRegionId_key" ON "PoseMuscle"("poseId", "muscleRegionId");

-- CreateIndex
CREATE UNIQUE INDEX "SafetyRuleMetadata_ruleCode_key" ON "SafetyRuleMetadata"("ruleCode");

-- CreateIndex
CREATE INDEX "SafetyRuleMetadata_reviewStatus_enabledInProduction_idx" ON "SafetyRuleMetadata"("reviewStatus", "enabledInProduction");

-- CreateIndex
CREATE UNIQUE INDEX "DefaultPoseConstraint_poseId_jointName_key" ON "DefaultPoseConstraint"("poseId", "jointName");

-- CreateIndex
CREATE INDEX "ConditionConstraint_safetyRuleId_idx" ON "ConditionConstraint"("safetyRuleId");

-- CreateIndex
CREATE UNIQUE INDEX "ConditionConstraint_conditionId_poseId_jointName_key" ON "ConditionConstraint"("conditionId", "poseId", "jointName");

-- CreateIndex
CREATE INDEX "Contraindication_conditionId_suitability_idx" ON "Contraindication"("conditionId", "suitability");

-- CreateIndex
CREATE UNIQUE INDEX "Contraindication_poseId_conditionId_key" ON "Contraindication"("poseId", "conditionId");

-- CreateIndex
CREATE INDEX "SessionPlan_userId_createdAt_idx" ON "SessionPlan"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SessionPlan_userId_status_idx" ON "SessionPlan"("userId", "status");

-- CreateIndex
CREATE INDEX "Session_userId_startedAt_idx" ON "Session"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "Session_userId_status_idx" ON "Session"("userId", "status");

-- CreateIndex
CREATE INDEX "SessionPose_sessionId_status_idx" ON "SessionPose"("sessionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SessionPose_sessionId_sequenceOrder_key" ON "SessionPose"("sessionId", "sequenceOrder");

-- CreateIndex
CREATE INDEX "PosePerformanceMetric_userId_createdAt_idx" ON "PosePerformanceMetric"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "PosePerformanceMetric_sessionPoseId_idx" ON "PosePerformanceMetric"("sessionPoseId");

-- CreateIndex
CREATE INDEX "PainLog_userId_loggedAt_idx" ON "PainLog"("userId", "loggedAt");

-- CreateIndex
CREATE INDEX "SafetyEvent_userId_occurredAt_idx" ON "SafetyEvent"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "SafetyEvent_userId_eventType_idx" ON "SafetyEvent"("userId", "eventType");

-- CreateIndex
CREATE UNIQUE INDEX "ProgressState_userId_key" ON "ProgressState"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VoicePreference_userId_key" ON "VoicePreference"("userId");

-- CreateIndex
CREATE INDEX "GeneratedReport_userId_generatedAt_idx" ON "GeneratedReport"("userId", "generatedAt");

-- CreateIndex
CREATE INDEX "AuditEvent_userId_createdAt_idx" ON "AuditEvent"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditEvent_resourceType_createdAt_idx" ON "AuditEvent"("resourceType", "createdAt");

-- CreateIndex
CREATE INDEX "ContentTranslation_namespace_locale_idx" ON "ContentTranslation"("namespace", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ContentTranslation_namespace_translationKey_locale_key" ON "ContentTranslation"("namespace", "translationKey", "locale");

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConditionSelection" ADD CONSTRAINT "UserConditionSelection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConditionSelection" ADD CONSTRAINT "UserConditionSelection_conditionId_fkey" FOREIGN KEY ("conditionId") REFERENCES "HealthCondition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RedFlagResponse" ADD CONSTRAINT "RedFlagResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PoseVariant" ADD CONSTRAINT "PoseVariant_parentPoseId_fkey" FOREIGN KEY ("parentPoseId") REFERENCES "Pose"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PoseMuscle" ADD CONSTRAINT "PoseMuscle_poseId_fkey" FOREIGN KEY ("poseId") REFERENCES "Pose"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DefaultPoseConstraint" ADD CONSTRAINT "DefaultPoseConstraint_poseId_fkey" FOREIGN KEY ("poseId") REFERENCES "Pose"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConditionConstraint" ADD CONSTRAINT "ConditionConstraint_conditionId_fkey" FOREIGN KEY ("conditionId") REFERENCES "HealthCondition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConditionConstraint" ADD CONSTRAINT "ConditionConstraint_poseId_fkey" FOREIGN KEY ("poseId") REFERENCES "Pose"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConditionConstraint" ADD CONSTRAINT "ConditionConstraint_safetyRuleId_fkey" FOREIGN KEY ("safetyRuleId") REFERENCES "SafetyRuleMetadata"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contraindication" ADD CONSTRAINT "Contraindication_poseId_fkey" FOREIGN KEY ("poseId") REFERENCES "Pose"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contraindication" ADD CONSTRAINT "Contraindication_conditionId_fkey" FOREIGN KEY ("conditionId") REFERENCES "HealthCondition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contraindication" ADD CONSTRAINT "Contraindication_safetyRuleId_fkey" FOREIGN KEY ("safetyRuleId") REFERENCES "SafetyRuleMetadata"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPlan" ADD CONSTRAINT "SessionPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_sessionPlanId_fkey" FOREIGN KEY ("sessionPlanId") REFERENCES "SessionPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPose" ADD CONSTRAINT "SessionPose_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPose" ADD CONSTRAINT "SessionPose_poseId_fkey" FOREIGN KEY ("poseId") REFERENCES "Pose"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessionPose" ADD CONSTRAINT "SessionPose_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "PoseVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PosePerformanceMetric" ADD CONSTRAINT "PosePerformanceMetric_sessionPoseId_fkey" FOREIGN KEY ("sessionPoseId") REFERENCES "SessionPose"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PosePerformanceMetric" ADD CONSTRAINT "PosePerformanceMetric_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PainLog" ADD CONSTRAINT "PainLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PainLog" ADD CONSTRAINT "PainLog_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyEvent" ADD CONSTRAINT "SafetyEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyEvent" ADD CONSTRAINT "SafetyEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SafetyEvent" ADD CONSTRAINT "SafetyEvent_poseId_fkey" FOREIGN KEY ("poseId") REFERENCES "Pose"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressState" ADD CONSTRAINT "ProgressState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VoicePreference" ADD CONSTRAINT "VoicePreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedReport" ADD CONSTRAINT "GeneratedReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

