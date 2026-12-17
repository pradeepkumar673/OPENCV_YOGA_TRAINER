import { describe, expect, it } from 'vitest';
import {
  CreatePainLogInputSchema,
  SafetyRuleDtoSchema,
  SafetyRulesResponseSchema,
} from '../src/index.js';

describe('@yoga/shared safety & pain log schemas', () => {
  it('validates pain log inputs within 0-10 integer bounds', () => {
    const valid = CreatePainLogInputSchema.parse({
      timing: 'post_session',
      painRating: 4,
      bodyArea: 'lower_back',
      notes: 'Mild stiffness eased after gentle cat-cow.',
    });
    expect(valid.painRating).toBe(4);

    expect(CreatePainLogInputSchema.safeParse({ painRating: -1 }).success).toBe(false);
    expect(CreatePainLogInputSchema.safeParse({ painRating: 11 }).success).toBe(false);
    expect(CreatePainLogInputSchema.safeParse({ painRating: 3.5 }).success).toBe(false);
  });

  it('validates safety rule provenance metadata', () => {
    const dto = SafetyRuleDtoSchema.parse({
      id: '11111111-1111-4111-8111-111111111111',
      ruleCode: 'DEMO_KNEE_FLEXION_MODERATION_V1',
      source: 'DEMO_NON_CLINICAL_PLACEHOLDER_V1',
      version: '1.0.0-demo',
      effectiveDate: new Date().toISOString(),
      reviewerName: null,
      reviewerRole: null,
      reviewStatus: 'demo_only',
      severity: 'caution',
      rationale: 'Demo rule only.',
      enabledInProduction: false,
      isDemoOnly: true,
    });

    const response = SafetyRulesResponseSchema.parse({
      activeClinicalRules: [],
      demoOnlyRules: [dto],
      disclosure: 'Demo only.',
    });

    expect(response.activeClinicalRules).toHaveLength(0);
    expect(response.demoOnlyRules).toHaveLength(1);
  });
});
