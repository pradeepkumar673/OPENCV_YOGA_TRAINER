import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runSeed } from '../../../prisma/seed.js';

const hasDatabase = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
const requireDbTests = process.env.REQUIRE_DB_TESTS === '1';

if (requireDbTests && !hasDatabase) {
  throw new Error('REQUIRE_DB_TESTS=1 is set but DATABASE_URL is missing.');
}

describe.skipIf(!hasDatabase)('PostgreSQL schema, seed idempotency, constraints & RLS', () => {
  let prisma: PrismaClient;
  let pgClient: Client;

  beforeAll(async () => {
    prisma = new PrismaClient();
    pgClient = new Client({ connectionString: process.env.DATABASE_URL });
    await pgClient.connect();
  });

  afterAll(async () => {
    await pgClient?.end();
    await prisma?.$disconnect();
  });

  it('runs idempotent seed twice without duplicates and marks sample rules demo_only', async () => {
    await runSeed(prisma);
    const firstPoseCount = await prisma.pose.count();
    const firstRuleCount = await prisma.safetyRuleMetadata.count();

    await runSeed(prisma);
    const secondPoseCount = await prisma.pose.count();
    const secondRuleCount = await prisma.safetyRuleMetadata.count();

    expect(secondPoseCount).toBe(firstPoseCount);
    expect(secondRuleCount).toBe(firstRuleCount);

    const unreviewedProdEnabled = await prisma.safetyRuleMetadata.count({
      where: {
        reviewStatus: { not: 'reviewed' },
        enabledInProduction: true,
      },
    });
    expect(unreviewedProdEnabled).toBe(0);
  });

  it('enforces FK, uniqueness, check constraints, and enum validation at DB level', async () => {
    // 1. Check constraint blocks unreviewed rule from enabling in production
    await expect(
      prisma.safetyRuleMetadata.create({
        data: {
          ruleCode: 'INVALID_PROD_DRAFT_TEST',
          source: 'TEST',
          version: '0.0.1',
          effectiveDate: new Date(),
          reviewStatus: 'draft',
          severity: 'caution',
          rationale: 'Should be blocked by DB check constraint.',
          enabledInProduction: true,
          isDemoOnly: false,
        },
      })
    ).rejects.toThrow();

    // 2. Pain rating check constraint (0-10)
    const testUser = await prisma.userProfile.create({
      data: {
        supabaseAuthId: '99999999-9999-4999-8999-999999999991',
        displayName: 'Constraint Tester',
      },
    });

    try {
      await expect(
        prisma.painLog.create({
          data: {
            userId: testUser.id,
            timing: 'check_in',
            painRating: 11,
          },
        })
      ).rejects.toThrow();

      // 3. FK constraint blocks orphan PainLog
      await expect(
        prisma.painLog.create({
          data: {
            userId: '00000000-0000-4000-8000-000000000000',
            timing: 'check_in',
            painRating: 2,
          },
        })
      ).rejects.toThrow();

      // 4. Invalid enum rejected by Postgres
      await expect(
        pgClient.query(
          `INSERT INTO "PainLog" ("id", "userId", "timing", "painRating", "updatedAt") VALUES (gen_random_uuid(), $1, 'invalid_enum', 2, NOW())`,
          [testUser.id]
        )
      ).rejects.toThrow();
    } finally {
      await prisma.userProfile.delete({ where: { id: testUser.id } });
    }
  });

  it('enforces PostgreSQL RLS isolation between User A and User B under authenticated role', async () => {
    const authA = 'aaaa0001-0000-4000-8000-000000000001';
    const authB = 'bbbb0002-0000-4000-8000-000000000002';

    const userA = await prisma.userProfile.create({
      data: { supabaseAuthId: authA, displayName: 'RLS User A' },
    });
    const userB = await prisma.userProfile.create({
      data: { supabaseAuthId: authB, displayName: 'RLS User B' },
    });

    const logA = await prisma.painLog.create({
      data: { userId: userA.id, timing: 'post_session', painRating: 2, notes: 'User A private' },
    });
    const logB = await prisma.painLog.create({
      data: { userId: userB.id, timing: 'post_session', painRating: 7, notes: 'User B private' },
    });

    try {
      await pgClient.query('BEGIN');
      await pgClient.query(`SET LOCAL ROLE authenticated`);
      await pgClient.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [authA]);

      const visibleLogs = await pgClient.query(`SELECT id, "userId" FROM "PainLog"`);
      expect(visibleLogs.rows.map((r) => r.id)).toContain(logA.id);
      expect(visibleLogs.rows.map((r) => r.id)).not.toContain(logB.id);

      const updateOther = await pgClient.query(
        `UPDATE "PainLog" SET "painRating" = 0 WHERE id = $1 RETURNING id`,
        [logB.id]
      );
      expect(updateOther.rowCount).toBe(0);

      const visibleRules = await pgClient.query(`SELECT "ruleCode" FROM "SafetyRuleMetadata"`);
      expect(visibleRules.rows.map((r) => r.ruleCode)).not.toContain(
        'DRAFT_UNREVIEWED_SPINAL_RULE_V0'
      );

      await pgClient.query('ROLLBACK');
    } finally {
      await prisma.userProfile.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });
    }
  });
});
