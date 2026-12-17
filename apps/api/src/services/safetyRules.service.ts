import type { PrismaClient, SafetyRuleMetadata } from '@prisma/client';
import type { SafetyRuleDto, SafetyRulesResponse } from '@yoga/shared';

function toSafetyRuleDto(rule: SafetyRuleMetadata): SafetyRuleDto {
  return {
    id: rule.id,
    ruleCode: rule.ruleCode,
    source: rule.source,
    version: rule.version,
    effectiveDate: rule.effectiveDate.toISOString(),
    reviewerName: rule.reviewerName,
    reviewerRole: rule.reviewerRole,
    reviewStatus: rule.reviewStatus,
    severity: rule.severity,
    rationale: rule.rationale,
    enabledInProduction: rule.enabledInProduction,
    isDemoOnly: rule.isDemoOnly,
  };
}

export function isApprovedActiveClinicalRule(
  rule: Pick<SafetyRuleMetadata, 'reviewStatus' | 'enabledInProduction' | 'isDemoOnly'>
): boolean {
  return rule.reviewStatus === 'reviewed' && rule.enabledInProduction === true && !rule.isDemoOnly;
}

export async function listSafetyRulesForApi(
  prisma: PrismaClient,
  options: { includeDemo?: boolean } = {}
): Promise<SafetyRulesResponse> {
  const reviewedRows = await prisma.safetyRuleMetadata.findMany({
    where: {
      reviewStatus: 'reviewed',
      enabledInProduction: true,
      isDemoOnly: false,
    },
    orderBy: { ruleCode: 'asc' },
  });

  const demoRows = options.includeDemo
    ? await prisma.safetyRuleMetadata.findMany({
        where: {
          reviewStatus: 'demo_only',
          isDemoOnly: true,
          enabledInProduction: false,
        },
        orderBy: { ruleCode: 'asc' },
      })
    : [];

  return {
    activeClinicalRules: reviewedRows.filter(isApprovedActiveClinicalRule).map(toSafetyRuleDto),
    demoOnlyRules: demoRows.map(toSafetyRuleDto),
    disclosure:
      'Unreviewed draft or demo_only rules are never promoted as active clinical rules until qualified professional review.',
  };
}
