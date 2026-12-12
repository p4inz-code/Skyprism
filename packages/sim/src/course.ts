/**
 * The day 2 test course: a start pad and four gaps of 2.0, 3.0, 4.0 and 4.5 m.
 * It is not generated content; it exists so the movement can be crossed by hand.
 * The client draws it and the tests walk it.
 */
import type { Solid } from './move.ts';

export type CoursePiece = {
  /** Length along the course, metres. */
  length: number;
  /** Gap before this piece, metres. The first piece has 0. */
  gap: number;
  /** Width across the course, metres. */
  width: number;
  /** Height of the top face below the start pad, metres. */
  drop: number;
};

/** Front edge of the start pad, in z. Forward is -z. */
export const COURSE_START_Z = 8;

/** Spawn point, in z. */
export const COURSE_SPAWN_Z = 4;

export const TEST_COURSE: readonly CoursePiece[] = [
  { length: 24, gap: 0, width: 5, drop: 0 },
  { length: 7, gap: 2.0, width: 4.2, drop: 0 },
  { length: 7, gap: 3.0, width: 4.2, drop: 0 },
  { length: 8, gap: 4.0, width: 4.0, drop: 0 },
  { length: 9, gap: 4.5, width: 4.0, drop: 0 },
  { length: 40, gap: 2.5, width: 4.0, drop: 0 },
];

/** Flat box solids for a course. */
export function courseSolids(pieces: readonly CoursePiece[] = TEST_COURSE): Solid[] {
  const solids: Solid[] = [];
  let front = COURSE_START_Z;
  for (const piece of pieces) {
    front -= piece.gap;
    const back = front - piece.length;
    solids.push({
      minX: -piece.width / 2,
      maxX: piece.width / 2,
      minZ: back,
      maxZ: front,
      top: -piece.drop,
    });
    front = back;
  }
  return solids;
}
