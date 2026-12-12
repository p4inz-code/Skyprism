/**
 * Movement: run, strafe, jump, jump cut, slide and the kill plane.
 * Source: docs/GAMEPLAY.md §2 and §3.
 *
 * The body is kinematic and lives in one fixed step, so play and tests agree.
 * Collision uses flat box tops for now (D-31). No slopes, no moving geometry.
 */
import { BALANCE, GROUND_Y } from './balance.ts';
import { STEP } from './step.ts';

/** Collider radius, metres. */
export const PLAYER_RADIUS = 0.35;
/** Standing collider height, metres. */
export const PLAYER_HEIGHT = 1.8;
/** Slide collider height, metres. */
export const SLIDE_HEIGHT = 0.9;
/** A lip up to this height is climbed without a jump, metres. */
export const STEP_HEIGHT = 0.25;
/** Sideways speed used to line up a jump, metres per second. */
export const STRAFE_SPEED = 3.5;
/** Ground acceleration, metres per second squared. */
export const GROUND_ACCEL = 40;
/** Air acceleration, 60% of ground, metres per second squared. */
export const AIR_ACCEL = 24;
/** Forward speed multiplier while sliding. */
export const SLIDE_SPEED_FACTOR = 1.15;
/** Time after a slide with no jump and no second slide, seconds. */
export const SLIDE_RECOVERY = 0.15;

/** A flat solid. The top face is the only surface the body stands on. */
export type Solid = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
};

/** One step of intent. The client fills this from keys or touch. */
export type MoveInput = {
  /** -1 left, 0 none, 1 right. Values in between are allowed. */
  strafe: number;
  /** True while the jump key is down. Kept for the input log; the jump is fixed height. */
  jumpHeld: boolean;
  /** True on the step a jump key went down. Consumed by the buffer. */
  jumpQueued: boolean;
  /** True on the step a slide key went down. */
  slideQueued: boolean;
  /** True on the step a dash key went down. */
  dashQueued: boolean;
};

export type Player = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  /** Distance along the course, metres. Forward is -z. */
  distance: number;
  grounded: boolean;
  /** Time left in which a jump after a ledge still works, seconds. */
  coyote: number;
  /** Time left on a queued jump, seconds. */
  buffer: number;
  /** Time left in the slide, seconds. 0 means not sliding. */
  slide: number;
  /** Time left before jump and slide are allowed again, seconds. */
  recovery: number;
  /** Time left in the dash, seconds. 0 means not dashing. */
  dash: number;
  /** Time before the dash is ready again, seconds. */
  dashCooldown: number;
  /** Time left of the long-jump speed boost, seconds. */
  boost: number;
  dead: boolean;
};

export type MoveEvents = {
  jumped: boolean;
  landed: boolean;
  slid: boolean;
  dashed: boolean;
  longJumped: boolean;
  died: boolean;
};

export function createPlayer(x = 0, z = 0): Player {
  return {
    x,
    y: GROUND_Y,
    z,
    vx: 0,
    vy: 0,
    distance: 0,
    grounded: true,
    coyote: 0,
    buffer: 0,
    slide: 0,
    recovery: 0,
    dash: 0,
    dashCooldown: 0,
    boost: 0,
    dead: false,
  };
}

/** True while the body is in the slide pose. */
export function isSliding(player: Player): boolean {
  return player.slide > 0;
}

/** Collider height for the current pose, metres. */
export function playerHeight(player: Player): number {
  return isSliding(player) ? SLIDE_HEIGHT : PLAYER_HEIGHT;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

function approach(value: number, target: number, delta: number): number {
  if (value < target) return Math.min(value + delta, target);
  if (value > target) return Math.max(value - delta, target);
  return value;
}

/** True when the body's circle overlaps the solid's footprint on the ground plane. */
function overlaps(solid: Solid, x: number, z: number, radius: number): boolean {
  const nearX = clamp(x, solid.minX, solid.maxX);
  const nearZ = clamp(z, solid.minZ, solid.maxZ);
  const dx = x - nearX;
  const dz = z - nearZ;
  return dx * dx + dz * dz <= radius * radius;
}

/** Highest top no higher than `ceiling` under the body, or null. */
function topUnder(solids: readonly Solid[], x: number, z: number, ceiling: number): number | null {
  let best: number | null = null;
  for (const solid of solids) {
    if (solid.top > ceiling + 1e-9) continue;
    if (!overlaps(solid, x, z, PLAYER_RADIUS)) continue;
    if (best === null || solid.top > best) best = solid.top;
  }
  return best;
}

/**
 * Run one fixed step of movement. The caller runs this at 60 Hz.
 * `solids` may be empty; then the body falls to the kill plane.
 */
export function stepPlayer(
  player: Player,
  input: MoveInput,
  solids: readonly Solid[],
): MoveEvents {
  const events: MoveEvents = {
    jumped: false,
    landed: false,
    slid: false,
    dashed: false,
    longJumped: false,
    died: false,
  };
  if (player.dead) return events;

  // 1. Timers that tick every step.
  player.dashCooldown = Math.max(0, player.dashCooldown - STEP);
  player.boost = Math.max(0, player.boost - STEP);
  player.dash = Math.max(0, player.dash - STEP);

  // 2. The jump buffer. A press is held for 0.12 s, then dropped.
  player.buffer = input.jumpQueued ? BALANCE.jumpBuffer : Math.max(0, player.buffer - STEP);

  // 3. Dash start. Ground or air, then a cooldown.
  if (input.dashQueued && player.dashCooldown <= 0) {
    player.dash = BALANCE.dashTime;
    player.dashCooldown = BALANCE.dashCooldown;
    events.dashed = true;
  }

  // 4. Slide start: grounded, not already sliding, not recovering.
  if (input.slideQueued && player.grounded && player.slide <= 0 && player.recovery <= 0) {
    player.slide = BALANCE.slideTime;
    events.slid = true;
  }

  // 5. Jump. Allowed from the ground, or inside the coyote window. A jump from a slide is a
  // long jump: the slide ends and its speed carries through the air.
  if (player.buffer > 0 && (player.grounded || player.coyote > 0) && player.recovery <= 0) {
    if (player.slide > 0) {
      player.slide = 0;
      player.boost = (2 * BALANCE.jumpSpeed) / BALANCE.gravity;
      events.longJumped = true;
    }
    player.vy = BALANCE.jumpSpeed;
    player.grounded = false;
    player.coyote = 0;
    player.buffer = 0;
    events.jumped = true;
  }

  // 4. Gravity. The jump is fixed height, so a tap and a hold reach the same gap.
  const gravity: number = BALANCE.gravity;

  // 5. Vertical move. This form is exact for constant gravity.
  const previousY = player.y;
  player.vy -= gravity * STEP;
  const nextY = previousY + player.vy * STEP + 0.5 * gravity * STEP * STEP;

  // 6. Horizontal move. Forward is fixed by the course; strafe is the input.
  let forward: number = BALANCE.runSpeed;
  if (player.dash > 0) {
    forward = BALANCE.dashSpeed;
  } else if (player.slide > 0 || player.boost > 0) {
    forward = BALANCE.runSpeed * BALANCE.longJumpFactor;
  }
  player.z -= forward * STEP;
  player.distance += forward * STEP;

  const wantStrafe = player.slide > 0 ? 0 : clamp(input.strafe, -1, 1) * STRAFE_SPEED;
  const accel = player.grounded ? GROUND_ACCEL : AIR_ACCEL;
  player.vx = approach(player.vx, wantStrafe, accel * STEP);
  player.x += player.vx * STEP;

  // 7. Ground: land on a top crossed this step, or stay on the top under the feet.
  // A step-up is only allowed while grounded; in the air it would lift the body over a gap.
  const ceiling = player.grounded ? previousY + STEP_HEIGHT : previousY;
  const top = topUnder(solids, player.x, player.z, ceiling);
  if (top !== null && nextY <= top + 1e-9) {
    if (nextY < top - 1e-9 && !player.grounded) events.landed = true;
    player.y = top;
    player.vy = 0;
    player.grounded = true;
  } else {
    player.y = nextY;
    player.grounded = false;
  }

  // 8. Timers.
  if (player.grounded) {
    player.coyote = BALANCE.coyoteTime;
  } else {
    player.coyote = Math.max(0, player.coyote - STEP);
  }

  if (player.slide > 0) {
    player.slide = Math.max(0, player.slide - STEP);
    if (player.slide === 0) player.recovery = SLIDE_RECOVERY;
  } else if (player.recovery > 0) {
    player.recovery = Math.max(0, player.recovery - STEP);
  }

  // 9. Kill plane.
  if (player.y < BALANCE.killPlane) {
    player.dead = true;
    events.died = true;
  }

  return events;
}
