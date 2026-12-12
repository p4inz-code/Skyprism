/**
 * The fixed step. One clock, one rate, for the client and the bots.
 * Source: docs/ARCHITECTURE.md §3.2.
 */

/** Simulation step, seconds. 60 steps per second. */
export const STEP = 1 / 60;

/** Longest delta a single frame may add, seconds. A tab stall must not tunnel a body. */
export const MAX_FRAME_DELTA = 0.25;

export type Clock = {
  /** Time not yet used by a step, seconds. Always below STEP after advance. */
  accumulator: number;
};

export type Advance = {
  /** Full steps to run now. */
  steps: number;
  /** 0 to 1, where the render sits between the last two states. */
  alpha: number;
};

export function createClock(): Clock {
  return { accumulator: 0 };
}

export function advance(clock: Clock, frameDelta: number): Advance {
  const delta = Math.min(Math.max(frameDelta, 0), MAX_FRAME_DELTA);
  clock.accumulator += delta;

  let steps = 0;
  while (clock.accumulator >= STEP) {
    clock.accumulator -= STEP;
    steps += 1;
  }

  return { steps, alpha: clock.accumulator / STEP };
}

/** Steps needed for a given span of seconds, rounded up. Used by the bots and tests. */
export function stepsFor(seconds: number): number {
  return Math.ceil(seconds / STEP - 1e-9);
}
