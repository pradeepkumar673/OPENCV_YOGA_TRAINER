import { z } from 'zod';

export const ReviewStatusSchema = z.enum(['draft', 'demo_only', 'reviewed']);
export const RuleSeveritySchema = z.enum(['info', 'caution', 'hard_stop']);
export const PainTimingSchema = z.enum(['pre_session', 'post_session', 'check_in']);

export const SafetyRuleDtoSchema = z.object({
  id: z.string().uuid(),
  ruleCode: z.string().min(1),
  source: z.string().min(1),
  version: z.string().min(1),
  effectiveDate: z.string().datetime(),
  reviewerName: z.string().nullable(),
  reviewerRole: z.string().nullable(),
  reviewStatus: ReviewStatusSchema,
  severity: RuleSeveritySchema,
  rationale: z.string().min(1),
  enabledInProduction: z.boolean(),
  isDemoOnly: z.boolean(),
});

export const SafetyRulesResponseSchema = z.object({
  activeClinicalRules: z.array(SafetyRuleDtoSchema),
  demoOnlyRules: z.array(SafetyRuleDtoSchema),
  disclosure: z.string().min(1),
});

export const CreatePainLogInputSchema = z.object({
  timing: PainTimingSchema.default('check_in'),
  painRating: z.number().int().min(0).max(10),
  bodyArea: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(300).optional(),
  sessionId: z.string().uuid().optional(),
});

export const UpdatePainLogInputSchema = z.object({
  painRating: z.number().int().min(0).max(10).optional(),
  bodyArea: z.string().trim().max(80).nullable().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
});

export const PainLogDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  sessionId: z.string().uuid().nullable(),
  timing: PainTimingSchema,
  painRating: z.number().int().min(0).max(10),
  bodyArea: z.string().nullable(),
  notes: z.string().nullable(),
  isDemoSeed: z.boolean(),
  loggedAt: z.string().datetime(),
});

export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;
export type RuleSeverity = z.infer<typeof RuleSeveritySchema>;
export type SafetyRuleDto = z.infer<typeof SafetyRuleDtoSchema>;
export type SafetyRulesResponse = z.infer<typeof SafetyRulesResponseSchema>;
export type CreatePainLogInput = z.infer<typeof CreatePainLogInputSchema>;
export type UpdatePainLogInput = z.infer<typeof UpdatePainLogInputSchema>;
export type PainLogDto = z.infer<typeof PainLogDtoSchema>;
