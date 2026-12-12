/**
 * Endless course: a seeded run of flat platforms with gaps.
 * The client streams the segments; the tests walk them.
 *
 * Fairness: a normal jump reaches 5.00 m and a long jump 5.75 m. Gaps stay at or under 5.6 m,
 * and a long gap only appears after the first eight segments.
 */
import type { Solid } from './move.ts';
import { COURSE_START_Z } from './course.ts';

export type CourseSegment = {
  /** 0 is the start pad. */
  index: number;
  /** Gap before this segment, metres. */
  gap: number;
  /** Length along the course, metres. */
  length: number;
  /** Width across the course, metres. */
  width: number;
  /** Height of the top face, metres. */
  top: number;
  /** Near edge, in z. Forward is -z. */
  front: number;
  /** Far edge, in z. */
  back: number;
  /** True when the gap needs a long jump or a dash. */
  longGap: boolean;
};

/** Longest gap the generator may place, metres. */
export const MAX_GAP = 5.6;
/** Shortest long gap, metres. */
export const LONG_GAP_MIN = 5.2;
/** Segments before a long gap may appear. */
export const LONG_GAP_AFTER = 8;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A growing course. `ensure` adds segments ahead of a z position, `prune` drops the ones behind.
 * `solids` is the same array the movement step reads, so the two never drift apart.
 */
export class EndlessCourse {
  readonly segments: CourseSegment[] = [];
  readonly solids: Solid[] = [];
  private rand: () => number;
  private front = COURSE_START_Z;
  private nextIndex = 0;

  constructor(seed = 1) {
    this.rand = mulberry32(seed);
    this.add();
    this.add();
    this.add();
    this.add();
  }

  add(): CourseSegment {
    const index = this.nextIndex;
    const first = index === 0;
    let gap = 0;
    if (!first) {
      const easy = index < 4;
      const longChance = index > LONG_GAP_AFTER ? 0.16 : 0;
      if (!easy && this.rand() < longChance) {
        gap = LONG_GAP_MIN + this.rand() * (MAX_GAP - LONG_GAP_MIN);
      } else {
        gap = 2.0 + this.rand() * (easy ? 1.2 : 2.5);
      }
    }
    const length = first ? 24 : 8 + Math.floor(this.rand() * 7);
    const width = first ? 5 : 4.2;
    const top = 0;
    this.front -= gap;
    const back = this.front - length;
    const segment: CourseSegment = {
      index,
      gap,
      length,
      width,
      top,
      front: this.front,
      back,
      longGap: gap > 4.5,
    };
    this.segments.push(segment);
    this.solids.push({
      minX: -width / 2,
      maxX: width / 2,
      minZ: back,
      maxZ: this.front,
      top,
    });
    this.front = back;
    this.nextIndex += 1;
    return segment;
  }

  /** Add segments until the course reaches 110 m ahead of `z`. */
  ensure(z: number): CourseSegment[] {
    const added: CourseSegment[] = [];
    while (this.front > z - 110) added.push(this.add());
    return added;
  }

  /** Drop segments more than 30 m behind `z`, keeping at least eight. */
  prune(z: number): CourseSegment[] {
    const removed: CourseSegment[] = [];
    while (this.segments.length > 8 && this.segments[0].back > z + 30) {
      removed.push(this.segments.shift() as CourseSegment);
      this.solids.shift();
    }
    return removed;
  }
}
