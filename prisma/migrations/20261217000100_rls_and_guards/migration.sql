-- ============================================================================
-- Step 02: Domain Check Constraints & Supabase-Compatible Row-Level Security
-- ============================================================================

-- 1. Domain integrity & clinical governance check constraints
ALTER TABLE "PainLog"
  ADD CONSTRAINT "PainLog_painRating_range_check"
  CHECK ("painRating" >= 0 AND "painRating" <= 10);

ALTER TABLE "PosePerformanceMetric"
  ADD CONSTRAINT "PosePerformanceMetric_ratios_check"
  CHECK (
    "greenPercent" >= 0 AND "greenPercent" <= 100
    AND "amberPercent" >= 0 AND "amberPercent" <= 100
    AND "redPercent" >= 0 AND "redPercent" <= 100
    AND "lowVisibilityRatio" >= 0 AND "lowVisibilityRatio" <= 1
  );

ALTER TABLE "DefaultPoseConstraint"
  ADD CONSTRAINT "DefaultPoseConstraint_angles_check"
  CHECK (
    "minAngleDeg" >= 0 AND "maxAngleDeg" <= 180
    AND "minAngleDeg" <= "maxAngleDeg"
    AND "minVisibility" >= 0 AND "minVisibility" <= 1
  );

ALTER TABLE "SafetyRuleMetadata"
  ADD CONSTRAINT "SafetyRuleMetadata_unreviewed_cannot_enable_prod"
  CHECK ("reviewStatus" = 'reviewed' OR "enabledInProduction" = false);

-- 2. Supabase-compatible auth.uid() & authenticated role bootstrap (safe no-op on Supabase)
CREATE SCHEMA IF NOT EXISTS auth;

DO $$
BEGIN
  IF to_regprocedure('auth.uid()') IS NULL THEN
    CREATE FUNCTION auth.uid() RETURNS uuid
    LANGUAGE sql
    STABLE
    AS $fn$
      SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $fn$;
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.is_profile_owner(target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."UserProfile" up
    WHERE up.id = target_user_id
      AND up."supabaseAuthId" = auth.uid()
      AND up."deletedAt" IS NULL
  );
$$;

-- 3. Grant schema/table access to authenticated role (RLS governs row visibility)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA auth TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public."UserProfile",
  public."ConsentRecord",
  public."UserConditionSelection",
  public."RedFlagResponse",
  public."SessionPlan",
  public."Session",
  public."SessionPose",
  public."PosePerformanceMetric",
  public."PainLog",
  public."SafetyEvent",
  public."ProgressState",
  public."VoicePreference",
  public."GeneratedReport"
TO authenticated;

GRANT SELECT ON
  public."AuditEvent",
  public."HealthCondition",
  public."Pose",
  public."PoseVariant",
  public."PoseMuscle",
  public."DefaultPoseConstraint",
  public."SafetyRuleMetadata",
  public."ConditionConstraint",
  public."Contraindication",
  public."ContentTranslation"
TO authenticated;

-- 4. Enable RLS on all tables
ALTER TABLE public."UserProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ConsentRecord" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."UserConditionSelection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."RedFlagResponse" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SessionPlan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SessionPose" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PosePerformanceMetric" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PainLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SafetyEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProgressState" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."VoicePreference" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."GeneratedReport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."AuditEvent" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."HealthCondition" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Pose" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PoseVariant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PoseMuscle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."DefaultPoseConstraint" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."SafetyRuleMetadata" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ConditionConstraint" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Contraindication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ContentTranslation" ENABLE ROW LEVEL SECURITY;

-- 5. User-owned RLS policies (strict per-user ownership)
CREATE POLICY "user_profile_owner_all" ON public."UserProfile"
  FOR ALL TO authenticated
  USING ("supabaseAuthId" = auth.uid())
  WITH CHECK ("supabaseAuthId" = auth.uid());

CREATE POLICY "consent_record_owner_all" ON public."ConsentRecord"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "user_condition_owner_all" ON public."UserConditionSelection"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "red_flag_owner_all" ON public."RedFlagResponse"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "session_plan_owner_all" ON public."SessionPlan"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "session_owner_all" ON public."Session"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "session_pose_owner_all" ON public."SessionPose"
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."Session" s
      WHERE s.id = "sessionId" AND public.is_profile_owner(s."userId")
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."Session" s
      WHERE s.id = "sessionId" AND public.is_profile_owner(s."userId")
    )
  );

CREATE POLICY "pose_metric_owner_all" ON public."PosePerformanceMetric"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "pain_log_owner_all" ON public."PainLog"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "safety_event_owner_all" ON public."SafetyEvent"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "progress_state_owner_all" ON public."ProgressState"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "voice_preference_owner_all" ON public."VoicePreference"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "generated_report_owner_all" ON public."GeneratedReport"
  FOR ALL TO authenticated
  USING (public.is_profile_owner("userId"))
  WITH CHECK (public.is_profile_owner("userId"));

CREATE POLICY "audit_event_owner_read" ON public."AuditEvent"
  FOR SELECT TO authenticated
  USING (public.is_profile_owner("userId"));

-- 6. Catalog read-only policies (unreviewed safety rules not marked active clinical)
CREATE POLICY "health_condition_read" ON public."HealthCondition"
  FOR SELECT TO authenticated USING ("isActive" = true);

CREATE POLICY "pose_read" ON public."Pose"
  FOR SELECT TO authenticated USING ("isEnabled" = true);

CREATE POLICY "pose_variant_read" ON public."PoseVariant"
  FOR SELECT TO authenticated USING ("isEnabled" = true);

CREATE POLICY "pose_muscle_read" ON public."PoseMuscle"
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "default_pose_constraint_read" ON public."DefaultPoseConstraint"
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "safety_rule_read_approved_or_demo" ON public."SafetyRuleMetadata"
  FOR SELECT TO authenticated
  USING (("reviewStatus" = 'reviewed' AND "enabledInProduction" = true) OR "isDemoOnly" = true);

CREATE POLICY "condition_constraint_read" ON public."ConditionConstraint"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."SafetyRuleMetadata" r
      WHERE r.id = "safetyRuleId"
        AND ((r."reviewStatus" = 'reviewed' AND r."enabledInProduction" = true) OR r."isDemoOnly" = true)
    )
  );

CREATE POLICY "contraindication_read" ON public."Contraindication"
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."SafetyRuleMetadata" r
      WHERE r.id = "safetyRuleId"
        AND ((r."reviewStatus" = 'reviewed' AND r."enabledInProduction" = true) OR r."isDemoOnly" = true)
    )
  );

CREATE POLICY "content_translation_read" ON public."ContentTranslation"
  FOR SELECT TO authenticated USING (true);
