import { describe, expect, it } from 'vitest';
import {
  buildDefaultGuidedSlots,
  CORRECTION_DICTIONARY,
  CorrectionQueueController,
  GuidedSessionController,
  lookupCorrectionRule,
} from '../src/index.js';

describe('@yoga/shared Step 08 session player & correction queue', () => {
  it('provides bilingual English and reviewed Tamil text for every rule in CORRECTION_DICTIONARY', () => {
    const keys = Object.keys(CORRECTION_DICTIONARY);
    expect(keys.length).toBeGreaterThanOrEqual(12);

    for (const key of keys) {
      const entry = lookupCorrectionRule(key);
      expect(entry.textEn.length).toBeGreaterThan(5);
      expect(entry.textTa.length).toBeGreaterThan(5);
      // Must contain Tamil Unicode block characters rather than ASCII transliteration
      expect(/[\u0B80-\u0BFF]/.test(entry.textTa)).toBe(true);
      expect(entry.cooldownMs).toBeGreaterThanOrEqual(1500);
      expect(entry.voicePriority).toBeGreaterThanOrEqual(1);
    }
  });

  it('enforces single active speech, per-rule cooldown, priority ordering, and clearAll cancellation', () => {
    const queue = new CorrectionQueueController({ minUtteranceGapMs: 2000 });

    const first = queue.enqueue('shoulder_level_balance', 1000);
    expect(first.dispatched?.ruleId).toBe('shoulder_level_balance');
    expect(first.activeCaption?.ruleId).toBe('shoulder_level_balance');

    // Immediate repeat within cooldown is suppressed
    const repeat = queue.enqueue('shoulder_level_balance', 1500);
    expect(repeat.dispatched).toBeNull();

    // Lower-priority cue while speaking stays queued; higher priority jumps ahead
    const lower = queue.enqueue('shoulder_relaxation', 1600);
    expect(lower.dispatched).toBeNull();
    const higher = queue.enqueue('torso_upright_alignment', 1700);
    expect(higher.dispatched).toBeNull();

    // When active utterance finishes cleanly after gap, highest priority dispatches next
    const next = queue.markSpeechEnded(4000);
    expect(next.dispatched?.ruleId).toBe('torso_upright_alignment');

    // Urgent safety interruption pre-empts & cancels previous speech immediately
    const urgent = queue.enqueue('safety_interruption', 4200);
    expect(urgent.dispatched?.ruleId).toBe('safety_interruption');
    expect(urgent.shouldCancelPrevious).toBe(true);

    // Pose transition clears stale queue cleanly
    const cleared = queue.clearAll();
    expect(cleared.shouldCancelPrevious).toBe(true);
    expect(queue.getPendingCount()).toBe(0);
    expect(queue.getActiveCaption()).toBeNull();
  });

  it('tracks valid hold separately from wall clock, pauses on invalid form, and resets safely on variant switch', () => {
    const slots = buildDefaultGuidedSlots();
    slots[0]!.plannedHoldSeconds = 10;
    slots[0]!.restAfterSeconds = 0;
    slots[1]!.blockedVariantSlugs = ['blocked-fake-variant'];

    const session = new GuidedSessionController({ slots });
    expect(session.getSnapshot().status).toBe('ready');

    session.start();
    // 1000ms valid -> both wallClockMs and validHoldMs increment
    session.tick(1000, true);
    // 1000ms invalid tracking/form -> ONLY wallClockMs increments, validHoldMs stays paused!
    session.tick(1000, false);

    let snap = session.getSnapshot();
    expect(snap.currentSlot.validHoldMs).toBe(1000);
    expect(snap.currentSlot.wallClockMs).toBe(2000);
    expect(snap.poseRemainingSeconds).toBe(9);

    // Pause / Resume preserves elapsed durations
    session.pause();
    session.tick(1000, true);
    expect(session.getSnapshot().currentSlot.validHoldMs).toBe(1000);
    session.resume();

    // Safe variant switch resets validHoldMs to 0
    const varSlug = snap.currentSlot.pose.variants[0]!.slug;
    const sw = session.switchVariant(varSlug);
    expect(sw.switched).toBe(true);
    expect(sw.snapshot.currentSlot.validHoldMs).toBe(0);
    expect(sw.snapshot.currentSlot.selectedVariant?.slug).toBe(varSlug);

    // Next/Skip/Prev & blocked variant rejection
    const nextRes = session.nextPose();
    expect(nextRes.poseChanged).toBe(true);
    expect(session.switchVariant('blocked-fake-variant').switched).toBe(false);
    expect(session.previousPose().poseChanged).toBe(true);

    snap = session.skipPose().snapshot;
    expect(snap.currentIndex).toBe(1);
    expect(snap.slots[0]?.skipped).toBe(true);

    session.stop();
    expect(session.getSnapshot().status).toBe('stopped');
  });
});
