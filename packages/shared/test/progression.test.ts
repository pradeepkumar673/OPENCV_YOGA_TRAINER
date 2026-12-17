import { describe, expect, it } from 'vitest';
import {
  computeDailyStreak,
  evaluateAdaptiveProgression,
  PROGRESSION_RULE_VERSION,
  toLocalDateKey,
} from '../src/index.js';

describe('@yoga/shared Step 10 timezone streak & conservative adaptive progression', () => {
  it('calculates daily streaks accurately across timezones and deduplicates same-day sessions', () => {
    // 2026-12-17T01:00:00Z is Dec 17 06:30 in Asia/Kolkata, vs Dec 16 20:00 in America/New_York
    const utcMorning = new Date('2026-12-17T01:00:00.000Z');
    expect(toLocalDateKey(utcMorning, 'Asia/Kolkata')).toBe('2026-12-17');
    expect(toLocalDateKey(utcMorning, 'America/New_York')).toBe('2026-12-16');

    const sessions = [
      // Two completed sessions on Dec 17 (Kolkata) -> counts as 1 day!
      {
        status: 'completed',
        startedAt: new Date('2026-12-17T02:00:00.000Z'),
        completedAt: new Date('2026-12-17T02:20:00.000Z'),
      },
      {
        status: 'completed',
        startedAt: new Date('2026-12-17T10:00:00.000Z'),
        completedAt: new Date('2026-12-17T10:20:00.000Z'),
      },
      // Dec 16 completed
      {
        status: 'completed',
        startedAt: new Date('2026-12-16T08:00:00.000Z'),
        completedAt: new Date('2026-12-16T08:20:00.000Z'),
      },
      // Abandoned / stopped_safety sessions must NOT count toward streak!
      {
        status: 'abandoned',
        startedAt: new Date('2026-12-15T08:00:00.000Z'),
        completedAt: null,
      },
      // Completed on Dec 14 (gap on Dec 15 breaks streak at 2)
      {
        status: 'completed',
        startedAt: new Date('2026-12-14T08:00:00.000Z'),
        completedAt: new Date('2026-12-14T08:20:00.000Z'),
      },
    ];

    const streak = computeDailyStreak(sessions, {
      timezone: 'Asia/Kolkata',
      referenceDate: new Date('2026-12-17T14:00:00.000Z'),
    });

    expect(streak.currentStreakDays).toBe(2);
    expect(streak.longestStreakDays).toBe(2);
    expect(streak.uniqueCompletedDays).toBe(3);
    expect(streak.totalCompletedSessions).toBe(4);

    // Missed 2+ days -> currentStreak resets cleanly to 0 while longestStreak remains
    const missedStreak = computeDailyStreak(sessions, {
      timezone: 'Asia/Kolkata',
      referenceDate: new Date('2026-12-20T14:00:00.000Z'),
    });
    expect(missedStreak.currentStreakDays).toBe(0);
    expect(missedStreak.longestStreakDays).toBe(2);
  });

  it('blocks difficulty step-up on rising pain, safety events, low coverage, or single session', () => {
    // 1. Single low-pain completed session is insufficient for step-up
    const singleSession = evaluateAdaptiveProgression({
      currentDifficultyTier: 'gentle',
      progressionLockedBySafety: false,
      recentSessions: [
        {
          status: 'completed',
          trackingCoveragePct: 90,
          overallFormScore: 88,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 3,
          postPainRating: 1,
        },
      ],
    });
    expect(singleSession.ruleVersion).toBe(PROGRESSION_RULE_VERSION);
    expect(singleSession.action).toBe('hold_steady');
    expect(singleSession.recommendedDifficultyTier).toBe('gentle');

    // 2. Rising pain (+3 delta) blocks upgrade and eases to restorative
    const risingPain = evaluateAdaptiveProgression({
      currentDifficultyTier: 'moderate',
      progressionLockedBySafety: false,
      recentSessions: [
        {
          status: 'completed',
          trackingCoveragePct: 92,
          overallFormScore: 85,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 2,
          postPainRating: 5,
        },
      ],
    });
    expect(risingPain.action).toBe('hold_or_ease');
    expect(risingPain.progressionLockedBySafety).toBe(true);
    expect(risingPain.recommendedDifficultyTier).toBe('restorative');

    // Mild pain bump (+1 to 5/10) steps moderate -> gentle
    const mildBump = evaluateAdaptiveProgression({
      currentDifficultyTier: 'moderate',
      progressionLockedBySafety: false,
      recentSessions: [
        {
          status: 'completed',
          trackingCoveragePct: 92,
          overallFormScore: 85,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 4,
          postPainRating: 5,
        },
      ],
    });
    expect(mildBump.recommendedDifficultyTier).toBe('gentle');

    // 3. Safety event or worsening symptoms triggers step-down & rest recommendation
    const safetyEvent = evaluateAdaptiveProgression({
      currentDifficultyTier: 'gentle',
      progressionLockedBySafety: false,
      recentSessions: [
        {
          status: 'stopped_safety',
          trackingCoveragePct: 80,
          overallFormScore: 70,
          safetyEventCount: 1,
          postWorseningSymptoms: true,
          prePainRating: 2,
          postPainRating: 4,
        },
      ],
    });
    expect(safetyEvent.action).toBe('step_down_or_rest');
    expect(safetyEvent.recommendedDifficultyTier).toBe('restorative');
    expect(safetyEvent.recommendRestOrReassessment).toBe(true);

    // 4. Low tracking coverage blocks upgrade even across 2 sessions
    const lowCoverage = evaluateAdaptiveProgression({
      currentDifficultyTier: 'gentle',
      progressionLockedBySafety: false,
      recentSessions: [
        {
          status: 'completed',
          trackingCoveragePct: 45,
          overallFormScore: 90,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 2,
          postPainRating: 2,
        },
        {
          status: 'completed',
          trackingCoveragePct: 90,
          overallFormScore: 90,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 2,
          postPainRating: 2,
        },
      ],
    });
    expect(lowCoverage.action).toBe('hold_steady');
    expect(lowCoverage.recommendedDifficultyTier).toBe('gentle');

    // 5. Two repeated stable completed sessions allow gentle step-up
    const qualified = evaluateAdaptiveProgression({
      currentDifficultyTier: 'gentle',
      progressionLockedBySafety: false,
      recentSessions: [
        {
          status: 'completed',
          trackingCoveragePct: 82,
          overallFormScore: 84,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 3,
          postPainRating: 2,
        },
        {
          status: 'completed',
          trackingCoveragePct: 75,
          overallFormScore: 78,
          safetyEventCount: 0,
          postWorseningSymptoms: false,
          prePainRating: 3,
          postPainRating: 3,
        },
      ],
    });
    expect(qualified.action).toBe('gentle_step_up');
    expect(qualified.recommendedDifficultyTier).toBe('moderate');
    expect(qualified.progressionLockedBySafety).toBe(false);
  });
});
