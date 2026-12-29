import type { FaceletString, Move, TimedMove } from '@cube/contracts';
import { applyMove, isRotation, parseAlg } from '@cube/engine';
import { ease } from './geometry.js';

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

interface Prefix {
  scramble: string;
  states: FaceletString[]; // states[i] = scrambled state after i timed moves
}
const cache = new WeakMap<readonly TimedMove[], Prefix>();

function prefixStates(scramble: string, moves: readonly TimedMove[]): FaceletString[] {
  const hit = cache.get(moves);
  if (hit && hit.scramble === scramble && hit.states.length === moves.length + 1) return hit.states;
  let s: FaceletString = SOLVED;
  for (const m of parseAlg(scramble)) s = applyMove(s, m);
  const states = [s];
  for (const tm of moves) {
    s = applyMove(s, tm.move);
    states.push(s);
  }
  cache.set(moves, { scramble, states });
  return states;
}

/** Animate timestamp-only regrips in the space between turns, without retiming the solve itself. */
export function replayMovesWithRotations(moves: readonly TimedMove[], endMs: number): TimedMove[] {
  const rotationMs = 160;
  let previousEnd = 0;
  return moves.map((timed, index) => {
    let replay = timed;
    if (isRotation(timed.move) && timed.startMs === timed.endMs) {
      const stamp = timed.endMs;
      const startMs = Math.min(stamp, Math.max(previousEnd, stamp - rotationMs));
      const nextStart = moves[index + 1]?.startMs ?? endMs;
      const stopMs = Math.max(stamp, Math.min(startMs + rotationMs, nextStart, endMs));
      replay = { ...timed, startMs, endMs: stopMs };
    }
    previousEnd = replay.endMs;
    return replay;
  });
}

/**
 * Cube state at `timeMs`. Moves are applied in order while endMs <= timeMs;
 * the next move, if mid-turn, is returned with an eased progress in (0,1).
 * `facelets` is the state before that turning move.
 */
export function stateAt(
  scramble: string,
  moves: readonly TimedMove[],
  timeMs: number,
): { facelets: string; turning: { move: Move; progress: number } | null } {
  const states = prefixStates(scramble, moves);
  let k = 0;
  while (k < moves.length && moves[k]!.endMs <= timeMs) k++;
  const next = moves[k];
  if (next && next.startMs < timeMs && timeMs < next.endMs) {
    const raw = (timeMs - next.startMs) / (next.endMs - next.startMs);
    const progress = Math.min(1 - 1e-9, Math.max(1e-9, ease(raw)));
    return { facelets: states[k]!, turning: { move: next.move, progress } };
  }
  return { facelets: states[k]!, turning: null };
}
