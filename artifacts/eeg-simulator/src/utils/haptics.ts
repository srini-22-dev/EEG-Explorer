/**
 * A light tick under the finger (owner, 2026-11-29: "haptic ticks"), for the moments a
 * touch lands on something: a caliper point placed, a sensitivity step, a quiz answer.
 * The Vibration API exists on Android browsers; iPhone browsers do not offer it to
 * pages, so there this does nothing. A mouse never gets one: it is a touch response.
 */
export type Haptic = 'tick' | 'success' | 'error';

const PATTERNS: Record<Haptic, number | number[]> = {
  tick: 8,
  success: [10, 40, 14],
  error: [24, 50, 24],
};

export function haptic(kind: Haptic = 'tick') {
  try {
    if (!window.matchMedia?.('(pointer: coarse)').matches) return;
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    /* not supported: nothing to do */
  }
}
