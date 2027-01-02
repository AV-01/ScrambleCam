import { describe, expect, it } from 'vitest';
import { SOLVED_FACELETS, type SolveRecord } from '@cube/contracts';
import { applyMoves, isSolved, parseAlg, segment } from '../src/index.js';
import { buildFixture, type FixtureSolve } from './fixture-record.js';
import cfop from './fixtures/cfop-solves.json' with { type: 'json' };

describe('segment CFOP on hand-written solves', () => {
  for (const fx of cfop.solves as FixtureSolve[]) {
    it(fx.id, () => {
      const { record, expected } = buildFixture(fx);
      expect(segment(record, 'CFOP')).toEqual(expected);
    });
  }
});

const roux: FixtureSolve = {
  id: 'roux',
  segments: [
    { step: 'first-block', alg: "D2 F' L2 U' L B'", pauseMs: 0 },
    { step: 'second-block', alg: "U R2 U' r' U M' R U2 R" },
    { step: 'cmll', pre: 'U', alg: "R U R' U R U2 R'" },
    { step: 'lse', alg: "M' U2 M U M' U2 M U2" },
  ],
};

const zz: FixtureSolve = {
  id: 'zz',
  segments: [
    { step: 'eoline', alg: "F' B R2 L D'", pauseMs: 0 },
    { step: 'f2l', alg: "R U R' L' U L U2 R' U' R L U' L'" },
    { step: 'll', pre: 'U', alg: "R U R' U R U2 R' U2 R U R' U' R' F R2 U' R' U' R U R' F' U" },
  ],
};

describe('segment Roux and ZZ', () => {
  it('Roux: first block, second block, CMLL, LSE', () => {
    const { record, expected } = buildFixture(roux, 'Roux');
    expect(segment(record, 'Roux')).toEqual(expected);
  });

  it('ZZ: EOLine, F2L, last layer', () => {
    const { record, expected } = buildFixture(zz, 'ZZ');
    expect(segment(record, 'ZZ')).toEqual(expected);
  });
});

describe('segment edge cases', () => {
  const basic = (cfop.solves as FixtureSolve[])[0]!;

  it('returns only completed steps when the solve stops early', () => {
    const { record } = buildFixture(basic);
    const full = segment(record, 'CFOP');
    const cut = { ...record, moves: record.moves.slice(0, -3) };
    const got = segment(cut, 'CFOP');
    expect(got.map((s) => s.step)).toEqual(['cross', 'f2l-1', 'f2l-2', 'f2l-3', 'f2l-4', 'oll']);
    expect(got).toEqual(full.slice(0, 6));
  });

  it('counts moves that undo themselves', () => {
    const fx: FixtureSolve = {
      ...basic,
      segments: basic.segments.map((s) => (s.step === 'f2l-2' ? { ...s, alg: `R R' ${s.alg}` } : s)),
    };
    const { record } = buildFixture(fx);
    expect(segment(record, 'CFOP').find((s) => s.step === 'f2l-2')!.moveCount).toBe(5);
  });

  it('starts the first step at the timer start, else the first turn', () => {
    const { record } = buildFixture({ ...basic, segments: [{ ...basic.segments[0]!, pauseMs: 800 }, ...basic.segments.slice(1)] });
    expect(segment(record, 'CFOP')[0]).toMatchObject({ startMs: 0, recognitionMs: 800 });
    const noTimer = { ...record, events: {} };
    expect(segment(noTimer, 'CFOP')[0]).toMatchObject({ startMs: 800, recognitionMs: 0 });
  });

  it('returns nothing for a solve with no moves on a scrambled cube', () => {
    const { record } = buildFixture(basic);
    expect(segment({ ...record, moves: [] }, 'CFOP')).toEqual([]);
  });

  it('prefers the cross colour whose F2L finishes first over an earlier incidental cross', () => {
    const scramble = "F2 D F' L2 U2 F2 L' D2 B' L2 U B2 D2 F2 U' B2 U' F2 L2 D2";
    const solution =
      "z' y2 y U y' L R2 L2 y L' D' y' D L' D' F y U' L' y' L2 U' L2 U L' F' L' F L' D' L2 D L' D' L' D L2 x' L' U L U' L2 U L' U' z U2 F R' F R2 U' R' U' R U R' F2 U R2 F R U R U' R' F' R U2 R' U2 R U";
    const startState = applyMoves(SOLVED_FACELETS, parseAlg(scramble));
    const moves = parseAlg(solution);
    const endState = applyMoves(startState, moves);
    const record: SolveRecord = {
      id: 'issue-3',
      source: 'video',
      scramble,
      startState,
      moves: moves.map((move, i) => ({ move, startMs: i * 100, endMs: (i + 1) * 100, confidence: 1 })),
      events: { timerStartMs: 0 },
      endState,
      solved: isSolved(endState),
    };

    expect(segment(record, 'CFOP').map(({ step, moveCount, caseName }) => ({ step, moveCount, caseName }))).toEqual([
      { step: 'cross', moveCount: 12, caseName: 'U' },
      { step: 'f2l-1', moveCount: 0, caseName: 'BR' },
      { step: 'f2l-2', moveCount: 8, caseName: 'FR' },
      { step: 'f2l-3', moveCount: 8, caseName: 'FL' },
      { step: 'f2l-4', moveCount: 9, caseName: 'FR' },
      { step: 'oll', moveCount: 12, caseName: 'OLL 30' },
      { step: 'pll', moveCount: 14, caseName: 'Rb-perm' },
      { step: 'auf', moveCount: 1, caseName: 'U' },
    ]);

    // When no colour completes F2L yet, selection falls back to earliest cross.
    const partial: SolveRecord = { ...record, moves: record.moves.slice(0, 20) };
    expect(segment(partial, 'CFOP')[0]).toMatchObject({ step: 'cross', moveCount: 9, caseName: 'L' });
  });
});
