import { afterEach, expect, it, vi } from 'vitest';
import { diagnosticText, finishVisionJournal, writeVisionJournal } from '../src/camera/reconstruction-journal.js';
import { reconstructionReport } from '../src/components/ReconstructionDebugReport.js';
import type { SolveRow } from '../src/data/db.js';

const solve: SolveRow = {
  id: 'first-solve', sessionId: 'session', scramble: 'R', timeMs: 1000, finishedAt: 0, penalty: 'OK',
  reconstruction: { source: 'video', moves: [{ move: { family: 'R', amount: -1 }, confidence: 0.9, startMs: 300, endMs: 400 }] },
};

afterEach(() => vi.unstubAllGlobals());

it('keeps cloud diagnostics for the selected solve after another run replaces the last journal', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: storage.get.bind(storage), setItem: storage.set.bind(storage) });
  const journal = finishVisionJournal({
    stage: 'done', solveId: solve.id, backend: 'cloud', solved: true,
    cloud: { phase: 'response', fittedFrames: 20 },
  });
  writeVisionJournal(finishVisionJournal({ stage: 'failed', solveId: 'second-solve', reason: 'No final turn' }));

  expect(reconstructionReport({ solveId: solve.id, solve: { ...solve, videoReconstructionJournal: journal } }))
    .toMatchObject({ result: 'solved', backend: 'cloud', cloud: { fittedFrames: 20 } });
  expect(reconstructionReport({ solveId: 'second-solve' })).toMatchObject({ result: 'failed', reason: 'No final turn' });
  expect(reconstructionReport({ solveId: 'unrelated-solve' })).toBeNull();
});

it('reports older solves from saved data without claiming to have the run diagnostics', () => {
  expect(reconstructionReport({ solveId: solve.id, solve })).toMatchObject({
    result: 'solved', runDiagnosticsAvailable: false, solve: { savedMoves: 1 },
  });
  expect(reconstructionReport({ solveId: solve.id, error: 'Network error' })).toMatchObject({
    result: 'failed', runDiagnosticsAvailable: false, reason: 'Network error',
  });
});

it('redacts the configured token, bearer values and endpoint URLs', () => {
  const report = diagnosticText('request to https://server.test/?key=one failed with Bearer abc and secret', 'secret');
  expect(report).toBe('request to [redacted] failed with [redacted] and [redacted]');
});
