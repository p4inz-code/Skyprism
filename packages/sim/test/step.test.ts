import test from 'node:test';
import assert from 'node:assert/strict';

import { STEP, MAX_FRAME_DELTA, createClock, advance, stepsFor } from '../src/index.ts';

test('one second of frames gives 60 steps', () => {
  const clock = createClock();
  let total = 0;
  for (let i = 0; i < 60; i += 1) {
    total += advance(clock, 1 / 60).steps;
  }
  assert.equal(total, 60);
});

test('a 144 Hz screen still runs 60 steps per second', () => {
  const clock = createClock();
  let total = 0;
  // Ten seconds, because a frame delta is never exact and one step of drift is normal.
  for (let i = 0; i < 1440; i += 1) {
    total += advance(clock, 1 / 144).steps;
  }
  assert.ok(total === 599 || total === 600, `ten seconds gave ${total} steps`);
});

test('the alpha stays inside 0 and 1', () => {
  const clock = createClock();
  for (const delta of [0.001, 0.016, 0.033, 0.1]) {
    const { alpha } = advance(clock, delta);
    assert.ok(alpha >= 0 && alpha < 1, `alpha ${alpha} at ${delta}`);
  }
});

test('a stall is clamped, so a tab away does not burst steps', () => {
  const clock = createClock();
  const { steps } = advance(clock, 5);
  assert.equal(steps, Math.floor(MAX_FRAME_DELTA / STEP));
});

test('a negative delta is ignored', () => {
  const clock = createClock();
  const { steps } = advance(clock, -1);
  assert.equal(steps, 0);
  assert.equal(clock.accumulator, 0);
});

test('the accumulator never holds a full step after advance', () => {
  const clock = createClock();
  for (let i = 0; i < 500; i += 1) {
    advance(clock, 0.0137);
    assert.ok(clock.accumulator < STEP);
  }
});

test('stepsFor rounds up a partial step', () => {
  assert.equal(stepsFor(STEP), 1);
  assert.equal(stepsFor(STEP * 1.2), 2);
  assert.equal(stepsFor(1), 60);
});
