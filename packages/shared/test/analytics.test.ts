import { describe, expect, it } from 'vitest';
import { computeDashboardAnalytics } from '../src/analytics.js';

describe('Step 11 Dashboard Analytics & Trends', () => {
  it('returns truthful empty-state metrics with null averages rather than fabricated zeros', () => {
    const res = computeDashboardAnalytics({
      sessions: [],
      painLogs: [],
      range: '30d',
      timezone: 'Asia/Kolkata',
      referenceDate: new Date('2026-12-17T12:00:00.000Z'),
    });

    expect(res.overview.completedSessionsCount).toBe(0);
    expect(res.overview.totalSessionsCount).toBe(0);
    expect(res.overview.averageValidFormScore).toBeNull();
    expect(res.overview.averageTrackingCoveragePct).toBeNull();
    expect(res.overview.weeklyConsistencyPct).toBe(0);
    expect(res.painTrend).toEqual([]);
    expect(res.formTrend).toEqual([]);
  });

  it('handles single-session state, local timezone date grouping, null gaps, and weekly consistency accurately', () => {
    // 2026-12-17T19:30:00Z is 2026-12-18 01:00 AM in Asia/Kolkata!
    const res = computeDashboardAnalytics({
      sessions: [
        {
          id: 's1',
          status: 'completed',
          startedAt: '2026-12-17T19:30:00.000Z',
          endedAt: '2026-12-17T19:45:00.000Z',
          timezone: 'Asia/Kolkata',
          plannedPoseCount: 4,
          completedPoseCount: 4,
          totalWallClockSeconds: 900,
          totalValidHoldSeconds: 680,
          trackingCoveragePct: 86,
          overallFormScore: 84,
          postWorseningSymptoms: false,
          safetyEventCount: 0,
        },
        {
          id: 's2',
          status: 'abandoned',
          startedAt: '2026-12-15T10:00:00.000Z',
          endedAt: null,
          timezone: 'Asia/Kolkata',
          plannedPoseCount: 4,
          completedPoseCount: 1,
          totalWallClockSeconds: 120,
          totalValidHoldSeconds: 0,
          trackingCoveragePct: null,
          overallFormScore: null,
          postWorseningSymptoms: false,
          safetyEventCount: 0,
        },
      ],
      painLogs: [
        {
          id: 'p1',
          sessionId: 's1',
          timing: 'pre_session',
          painRating: 4,
          bodyArea: 'lower_back',
          loggedAt: '2026-12-17T19:30:00.000Z',
        },
        {
          id: 'p2',
          sessionId: 's1',
          timing: 'post_session',
          painRating: 3,
          bodyArea: 'lower_back',
          loggedAt: '2026-12-17T19:45:00.000Z',
        },
      ],
      range: '7d',
      timezone: 'Asia/Kolkata',
      referenceDate: new Date('2026-12-17T20:00:00.000Z'), // 2026-12-18 in IST
    });

    expect(res.timezoneUsed).toBe('Asia/Kolkata');
    expect(res.overview.completedSessionsCount).toBe(1);
    expect(res.overview.totalSessionsCount).toBe(2);
    expect(res.overview.activeDaysLast7).toBe(1);
    expect(res.overview.weeklyConsistencyPct).toBe(14.3);
    // Average ignores null session s2 rather than diluting with 0
    expect(res.overview.averageValidFormScore).toBe(84);
    expect(res.overview.formScoreSampleCount).toBe(1);
    expect(res.overview.averageTrackingCoveragePct).toBe(86);
    expect(res.overview.coverageSampleCount).toBe(1);

    // Date key reflects Asia/Kolkata local calendar day 2026-12-18
    expect(res.painTrend).toHaveLength(1);
    expect(res.painTrend[0]).toMatchObject({
      dateKey: '2026-12-18',
      prePainRating: 4,
      postPainRating: 3,
      checkInPainRating: null,
      preSampleCount: 1,
      postSampleCount: 1,
    });

    // Missing formScore/coverage stays null so Recharts leaves an honest gap
    expect(res.formTrend[0]!.overallFormScore).toBeNull();
    expect(res.formTrend[0]!.trackingCoveragePct).toBeNull();
    expect(res.formTrend[1]!.overallFormScore).toBe(84);
  });
});
