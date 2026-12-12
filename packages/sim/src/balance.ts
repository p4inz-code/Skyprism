/**
 * Fixed numbers for the sprint. Source: docs/GAMEPLAY.md and docs/STATUS.md.
 * Change one only with a row in docs/DECISIONS.md.
 */
export const BALANCE = {
  /** Forward run speed, metres per second. */
  runSpeed: 7.5,
  /** Take-off speed, metres per second, upward. */
  jumpSpeed: 8.0,
  /** Downward acceleration, metres per second squared. */
  gravity: 24,
  /** Time after leaving a ledge when a jump is still allowed, seconds. */
  coyoteTime: 0.1,
  /** Time a jump press is held before landing, seconds. */
  jumpBuffer: 0.12,
  /** Slide length, seconds. */
  slideTime: 0.55,
  /** Forward speed during a dash, metres per second. */
  dashSpeed: 18,
  /** Dash length, seconds. */
  dashTime: 0.18,
  /** Time before a second dash, seconds. */
  dashCooldown: 1.2,
  /** Speed factor for a jump started from a slide. */
  longJumpFactor: 1.15,
  /** Downward speed that ends a run, metres per second. */
  killPlane: -20,
} as const;

/** Ground height of the flat test platform. */
export const GROUND_Y = 0;
