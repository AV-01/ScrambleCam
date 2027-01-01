import { useState } from 'react';
import { toSolveRecord } from '@cube/coach';
import { diagnosticText, downloadReconstructionReport, lastVisionJournal } from '../camera/reconstruction-journal.js';
import type { SolveRow, VideoRow } from '../data/db.js';
import './ReconstructionDebugReport.css';

interface ReportProps {
  solveId: string;
  solve?: SolveRow;
  video?: VideoRow;
  error?: string;
}

export function reconstructionReport({ solveId, solve, video, error }: ReportProps) {
  const latest = lastVisionJournal();
  const saved = solve?.videoReconstructionJournal;
  const journal = latest?.solveId === solveId && (latest.stage === 'done' || latest.stage === 'failed')
    && (!saved || latest.at > saved.at) ? latest : saved;
  const reconstruction = solve?.reconstruction?.source === 'video' ? solve.reconstruction : undefined;
  const reason = error ?? solve?.videoReconstructionError ?? journal?.reason;
  if (!journal && !reason && !reconstruction) return null;

  let solved = journal?.solved;
  if (solved === undefined && solve && reconstruction) {
    try { solved = toSolveRecord({ ...solve, reconstruction }).solved; } catch { solved = false; }
  }
  return {
    ...journal,
    solveId,
    stage: reason ? 'failed' : journal?.stage ?? 'done',
    result: reason || journal?.stage === 'failed' ? 'failed' : solved ? 'solved' : 'unverified',
    solved,
    ...(reason ? { reason: diagnosticText(journal?.reason ?? reason) } : {}),
    runDiagnosticsAvailable: Boolean(journal),
    solve: solve && {
      scramble: solve.scramble,
      timeMs: solve.timeMs,
      penalty: solve.penalty,
      savedMoves: reconstruction?.moves.length,
    },
    recording: video && { mime: video.mime, bytes: video.blob.size, markers: video.markers },
  };
}

export function ReconstructionDebugReport(props: ReportProps) {
  const [feedback, setFeedback] = useState('');
  const report = reconstructionReport(props);
  if (!report) return null;
  const text = JSON.stringify(report, null, 2);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback('Debug report copied.');
    } catch {
      setFeedback('Could not copy the report. You can download the JSON instead.');
    }
  }

  return (
    <details className="reconstruction-debug-report">
      <summary>Debug report</summary>
      {!report.runDiagnosticsAvailable && <p>Only saved solve details are available for this run.</p>}
      <div className="reconstruction-debug-actions">
        <button type="button" onClick={() => void copy()}>Copy report</button>
        <button type="button" onClick={() => downloadReconstructionReport(props.solveId, text)}>Download JSON</button>
        <span role="status">{feedback}</span>
      </div>
      <pre tabIndex={0} aria-label="Reconstruction debug report">{text}</pre>
    </details>
  );
}
