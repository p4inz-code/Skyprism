import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BALANCE,
  STEP,
  createPlayer,
  stepPlayer,
  SLIDE_RECOVERY,
  courseSolids,
  COURSE_SPAWN_Z,
  COURSE_START_Z,
  TEST_COURSE,
  EndlessCourse,
  MAX_GAP,
  LONG_GAP_MIN,
  LONG_GAP_AFTER,
  type MoveInput,
  type Player,
  type Solid,
} from '../src/index.ts';

const NO_INPUT: MoveInput = {
  strafe: 0,
  jumpHeld: false,
  jumpQueued: false,
  slideQueued: false,
  dashQueued: false,
};

/** A platform wide enough that the body never leaves it. */
const FLAT: Solid = { minX: -20, maxX: 20, minZ: -2000, maxZ: 2000, top: 0 };

function run(
  player: Player,
  steps: number,
  input: MoveInput,
  solids: readonly Solid[],
): { jumped: boolean; landed: boolean; slid: boolean; died: boolean } {
  const events = { jumped: false, landed: false, slid: false, died: false };
  for (let i = 0; i < steps; i += 1) {
    const step = stepPlayer(player, input, solids);
    events.jumped = events.jumped || step.jumped;
    events.landed = events.landed || step.landed;
    events.slid = events.slid || step.slid;
    events.died = events.died || step.died;
  }
  return events;
}

test('a held jump on flat ground reaches 5.00 m and 1.33 m', () => {
  const player = createPlayer();
  const held: MoveInput = { ...NO_INPUT, jumpHeld: true, jumpQueued: true };

  const startZ = player.z;
  stepPlayer(player, held, [FLAT]);
  let peak = player.y;
  let airSteps = 1;

  for (let i = 0; i < 200; i += 1) {
    stepPlayer(player, { ...NO_INPUT, jumpHeld: true }, [FLAT]);
    peak = Math.max(peak, player.y);
    airSteps += 1;
    if (player.grounded) break;
  }

  const reach = startZ - player.z;
  assert.ok(Math.abs(reach - 5.0) <= 0.05, `reach was ${reach.toFixed(3)} m`);
  assert.ok(Math.abs(peak - 1.333) <= 0.02, `peak was ${peak.toFixed(3)} m`);
  assert.ok(Math.abs(airSteps * STEP - 0.667) <= 0.02, `air time was ${(airSteps * STEP).toFixed(3)} s`);
  assert.ok(player.z < startZ);
});

test('a tap and a held jump reach the same height', () => {
  const tap = createPlayer();
  stepPlayer(tap, { ...NO_INPUT, jumpQueued: true }, [FLAT]);
  let tapPeak = tap.y;
  for (let i = 0; i < 200; i += 1) {
    stepPlayer(tap, NO_INPUT, [FLAT]);
    tapPeak = Math.max(tapPeak, tap.y);
    if (tap.grounded) break;
  }

  const held = createPlayer();
  stepPlayer(held, { ...NO_INPUT, jumpHeld: true, jumpQueued: true }, [FLAT]);
  let heldPeak = held.y;
  for (let i = 0; i < 200; i += 1) {
    stepPlayer(held, { ...NO_INPUT, jumpHeld: true }, [FLAT]);
    heldPeak = Math.max(heldPeak, held.y);
    if (held.grounded) break;
  }

  assert.ok(
    Math.abs(tapPeak - heldPeak) < 1e-9,
    `tap ${tapPeak.toFixed(3)} m vs held ${heldPeak.toFixed(3)} m`,
  );
  assert.ok(Math.abs(tapPeak - 1.333) <= 0.02, `peak was ${tapPeak.toFixed(3)} m`);
});

test('coyote time allows a jump 0.09 s after a ledge and not 0.2 s after', () => {
  // The platform ends at z = -10. Forward is -z. The body hangs on by its radius.
  const ledge: Solid = { minX: -2, maxX: 2, minZ: -10, maxZ: 2, top: 0 };

  const early = createPlayer(0, -5);
  run(early, 10, NO_INPUT, [ledge]);
  let airborneSteps = 0;
  while (early.grounded && airborneSteps < 100) {
    stepPlayer(early, NO_INPUT, [ledge]);
    airborneSteps += 1;
  }
  assert.equal(early.grounded, false, 'the body must leave the ledge');

  // 0.083 s of fall, inside the 0.10 s window.
  run(early, 5, NO_INPUT, [ledge]);
  const jumpOne = stepPlayer(early, { ...NO_INPUT, jumpHeld: true, jumpQueued: true }, [ledge]);
  assert.equal(jumpOne.jumped, true, 'a jump inside the coyote window must work');

  const late = createPlayer(0, -5);
  run(late, 10, NO_INPUT, [ledge]);
  while (late.grounded) stepPlayer(late, NO_INPUT, [ledge]);
  run(late, 12, NO_INPUT, [ledge]); // 0.2 s
  const jumpTwo = stepPlayer(late, { ...NO_INPUT, jumpHeld: true, jumpQueued: true }, [ledge]);
  assert.equal(jumpTwo.jumped, false, 'a jump after the coyote window must fail');
});

test('the jump buffer fires on landing after an early press and expires after 0.12 s', () => {
  // Drop from 2 m. Flight is about 0.41 s.
  const early = createPlayer(0, 0);
  early.y = 2;
  early.grounded = false;
  early.vy = 0;
  run(early, 20, NO_INPUT, [FLAT]); // 0.33 s of fall
  assert.equal(early.grounded, false);

  // Press at 0.33 s, about 0.08 s before the landing.
  const pressed = stepPlayer(early, { ...NO_INPUT, jumpHeld: true, jumpQueued: true }, [FLAT]);
  assert.equal(pressed.jumped, false, 'a jump in the air must wait');
  let bufferedJump: boolean = pressed.jumped;
  for (let i = 0; i < 30; i += 1) {
    const step = stepPlayer(early, { ...NO_INPUT, jumpHeld: true }, [FLAT]);
    bufferedJump = bufferedJump || step.jumped;
    if (bufferedJump) break;
  }
  assert.equal(bufferedJump, true, 'the buffered jump must fire on landing');

  // Same drop, press 0.25 s early: the buffer is gone by the landing.
  const stale = createPlayer(0, 0);
  stale.y = 2;
  stale.grounded = false;
  stale.vy = 0;
  stepPlayer(stale, { ...NO_INPUT, jumpHeld: true, jumpQueued: true }, [FLAT]);
  run(stale, 30, { ...NO_INPUT, jumpHeld: true }, [FLAT]);
  assert.equal(stale.grounded, true, 'the body must have landed');
  assert.ok(stale.vy <= 0, 'no jump may fire from a stale buffer');
});

test('a slide lasts 0.55 s and recovery blocks the jump', () => {
  const player = createPlayer();
  const start = stepPlayer(player, { ...NO_INPUT, slideQueued: true }, [FLAT]);
  assert.equal(start.slid, true);
  assert.ok(player.slide > 0);

  let slideSteps = 0;
  for (let i = 0; i < 100; i += 1) {
    stepPlayer(player, NO_INPUT, [FLAT]);
    slideSteps += 1;
    if (player.slide === 0) break;
  }
  const slideSeconds = slideSteps * STEP;
  assert.ok(
    Math.abs(slideSeconds - BALANCE.slideTime) <= STEP + 1e-9,
    `slide lasted ${slideSeconds.toFixed(3)} s`,
  );

  // Recovery still blocks the jump.
  let recoverySteps = 0;
  while (player.recovery > 0) {
    const step = stepPlayer(player, { ...NO_INPUT, jumpQueued: true }, [FLAT]);
    assert.equal(step.jumped, false, 'a jump during recovery must fail');
    recoverySteps += 1;
  }
  assert.ok(
    Math.abs(recoverySteps * STEP - SLIDE_RECOVERY) <= STEP + 1e-9,
    `recovery lasted ${(recoverySteps * STEP).toFixed(3)} s`,
  );

  const after = stepPlayer(player, { ...NO_INPUT, jumpQueued: true }, [FLAT]);
  assert.equal(after.jumped, true, 'a jump after recovery must work');
});

test('a jump from a slide is a long jump of 5.75 m', () => {
  const player = createPlayer();
  stepPlayer(player, { ...NO_INPUT, slideQueued: true }, [FLAT]);
  const startZ = player.z;
  const jump = stepPlayer(player, { ...NO_INPUT, jumpQueued: true }, [FLAT]);
  assert.equal(jump.longJumped, true);
  assert.equal(player.slide, 0);

  let peak = player.y;
  for (let i = 0; i < 200; i += 1) {
    stepPlayer(player, NO_INPUT, [FLAT]);
    peak = Math.max(peak, player.y);
    if (player.grounded) break;
  }

  const reach = startZ - player.z;
  assert.ok(Math.abs(reach - 5.75) <= 0.1, `reach was ${reach.toFixed(3)} m`);
  assert.ok(Math.abs(peak - 1.333) <= 0.02, `peak was ${peak.toFixed(3)} m`);
});

test('a dash adds about 3.3 m and waits 1.2 s', () => {
  const player = createPlayer();
  const dash = stepPlayer(player, { ...NO_INPUT, dashQueued: true }, [FLAT]);
  assert.equal(dash.dashed, true);

  const startZ = player.z;
  run(player, 10, NO_INPUT, [FLAT]);
  const dashDistance = startZ - player.z;
  assert.ok(dashDistance > 2.5, `dash moved ${dashDistance.toFixed(2)} m`);

  const second = stepPlayer(player, { ...NO_INPUT, dashQueued: true }, [FLAT]);
  assert.equal(second.dashed, false, 'the cooldown must block a second dash');

  run(player, 72, NO_INPUT, [FLAT]);
  const third = stepPlayer(player, { ...NO_INPUT, dashQueued: true }, [FLAT]);
  assert.equal(third.dashed, true, 'the dash must return after the cooldown');
});

test('the slide moves 15% faster than the run', () => {
  const running = createPlayer(0, 0);
  stepPlayer(running, NO_INPUT, [FLAT]);
  const runMetres = Math.abs(running.z);

  const sliding = createPlayer(0, 0);
  stepPlayer(sliding, { ...NO_INPUT, slideQueued: true }, [FLAT]);
  const slideMetres = Math.abs(sliding.z);
  assert.ok(slideMetres > runMetres);
  assert.ok(Math.abs(slideMetres / runMetres - 1.15) < 1e-9);
});

test('a body off every platform falls to the kill plane and dies', () => {
  const player = createPlayer(0, 0);
  const events = run(player, 200, NO_INPUT, []);
  assert.equal(player.grounded, false);
  assert.equal(events.died, true);
  assert.equal(player.dead, true);
  assert.ok(player.y < BALANCE.killPlane);
});

test('a falling body cannot step up onto a top above its feet', () => {
  const platform: Solid = { minX: -20, maxX: 20, minZ: -2000, maxZ: 2000, top: 0 };
  const player = createPlayer();
  player.y = -0.05;
  player.grounded = false;
  player.vy = -1;
  stepPlayer(player, NO_INPUT, [platform]);
  assert.equal(player.grounded, false, 'a body below the top must keep falling');
  assert.ok(player.y < -0.05);
});

test('the day 2 course is crossed with a jump at the last legal step', () => {
  const solids = courseSolids();
  const player = createPlayer(0, COURSE_SPAWN_Z);
  let jumps = 0;

  for (let i = 0; i < 60 * 20; i += 1) {
    if (player.distance > 100) break;
    const here = solids.find(
      (s) =>
        player.x >= s.minX - 0.35 &&
        player.x <= s.maxX + 0.35 &&
        player.z >= s.minZ - 0.35 &&
        player.z <= s.maxZ + 0.35 &&
        Math.abs(player.y - s.top) < 0.05,
    );
    const atEdge = player.grounded && here !== undefined && player.z - here.minZ <= 0.4;
    // A jump is held until the landing, so the cut does not shorten it.
    const held = atEdge || !player.grounded;
    const step = stepPlayer(player, { ...NO_INPUT, jumpHeld: held, jumpQueued: atEdge }, solids);
    if (step.jumped) jumps += 1;
  }

  assert.equal(player.dead, false, `died at ${player.distance.toFixed(1)} m`);
  assert.ok(player.distance > 100, `only reached ${player.distance.toFixed(1)} m`);
  assert.ok(jumps >= 4, `only ${jumps} jumps`);
});

test('a run with no jump falls at the first gap and dies', () => {
  const solids = courseSolids();
  const player = createPlayer(0, COURSE_SPAWN_Z);
  const events = run(player, 60 * 8, NO_INPUT, solids);
  assert.equal(events.died, true);
  assert.equal(player.dead, true);
  assert.ok(player.z < -16, `stopped at z ${player.z.toFixed(2)}`);
  assert.ok(Math.abs(player.distance - (COURSE_SPAWN_Z - player.z)) < 1e-9);
});

test('the day 2 course pieces fit the reach and never overlap', () => {
  let front = COURSE_START_Z;
  for (const piece of TEST_COURSE) {
    assert.ok(piece.gap <= 4.5 + 1e-9, `gap ${piece.gap} m is over the 4.5 m cap`);
    assert.ok(piece.gap >= 0, `negative gap ${piece.gap}`);
    assert.ok(piece.length > 0, `piece length ${piece.length}`);
    assert.ok(piece.width >= 3, `piece width ${piece.width}`);
    const nextFront = front - piece.gap;
    assert.ok(nextFront < front || piece.gap === 0, 'a gap must move the front back');
    const back = nextFront - piece.length;
    assert.ok(back < nextFront, 'a piece must have length');
    front = back;
  }
  assert.ok(front < -100, `course ends at z ${front.toFixed(1)}`);
});

test('the endless course stays fair and keeps growing', () => {
  const course = new EndlessCourse(7);
  course.ensure(-400);
  assert.ok(course.segments.length > 30, `only ${course.segments.length} segments`);
  assert.equal(course.segments[0].gap, 0);
  assert.equal(course.segments[0].length, 24);

  for (const segment of course.segments) {
    assert.ok(segment.gap <= MAX_GAP + 1e-9, `gap ${segment.gap} m is over the cap`);
    assert.ok(segment.length >= 8, `length ${segment.length}`);
    assert.ok(segment.width >= 4, `width ${segment.width}`);
    if (segment.index <= LONG_GAP_AFTER) {
      assert.ok(segment.gap <= 4.5 + 1e-9, `early gap ${segment.gap} m`);
    }
    if (segment.longGap) {
      assert.ok(segment.gap >= LONG_GAP_MIN - 1e-9, `long gap ${segment.gap} m`);
    }
  }

  assert.equal(course.solids.length, course.segments.length);
  const last = course.segments[course.segments.length - 1];
  assert.ok(last.back < -300, `course ends at ${last.back}`);

  const removed = course.prune(-380);
  assert.ok(removed.length > 0, 'prune must drop old segments');
  assert.equal(course.solids.length, course.segments.length);
});

test('a lip under 0.25 m is climbed and a taller one is not', () => {
  const low: Solid = { minX: -20, maxX: 20, minZ: -2, maxZ: 2000, top: 0 };
  const step: Solid = { minX: -20, maxX: 20, minZ: -2000, maxZ: -2, top: 0.2 };
  const player = createPlayer(0, 0);
  run(player, 20, NO_INPUT, [low, step]);
  assert.ok(Math.abs(player.y - 0.2) < 1e-9, `climbed to ${player.y}`);

  // A taller lip cannot be climbed. Side blocking is day 3 work (D-31).
  const wall: Solid = { minX: -20, maxX: 20, minZ: -2000, maxZ: -2, top: 0.4 };
  const blocked = createPlayer(0, 0);
  run(blocked, 20, NO_INPUT, [low, wall]);
  assert.ok(blocked.y < 0.25, `climbed a 0.4 m lip to ${blocked.y}`);
});
