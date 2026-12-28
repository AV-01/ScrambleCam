import type {Solve} from '@/types/solve';
import {SolveVideo} from '@cptimer/camera/SolveVideo';
import {reconstructNote, reconstructProgress, type VideoReconstruct} from '@cptimer/camera/useVideoReconstruct';
import {SolveAnalysis} from '@cptimer/components/SolveAnalysis';
import type {CubeAppearance} from '@cptimer/cube/appearance';
import {db} from '@cptimer/data/db';
import {moveText, type WideMoves} from '@cptimer/notation';
import {useLiveQuery} from 'dexie-react-hooks';
import React from 'react';

interface Props {
	solve: Solve;
	savingClip: boolean;
	reconstruction: VideoReconstruct;
	appearance: CubeAppearance;
	wideMoves?: WideMoves;
	cloudVision: {endpoint: string; token?: string} | null;
}

export function RecordedSolveAnalysis({solve, savingClip, reconstruction, appearance, wideMoves, cloudVision}: Props) {
	const stored = useLiveQuery(async () => {
		const [row, video] = await Promise.all([db.solves.get(solve.id), db.videos.get(solve.id)]);
		return {row, video};
	}, [solve.id]);
	const row = stored?.row;
	const video = stored?.video;

	const current = reconstruction.status;
	const status = current.stage !== 'idle' && current.solveId === solve.id ? current : null;
	const progress = reconstructProgress(reconstruction, solve.id);
	const error = status?.stage === 'failed' ? status.reason : row?.videoReconstructionError;
	const summary = progress !== null
		? (status ? reconstructNote(status) : 'Queued for analysis…')
		: error ? `Couldn’t reconstruct this solve. ${error}`
		: !stored ? 'Loading analysis…'
		: savingClip ? 'Saving recording…'
		: video && !solve.scramble ? 'No scramble was saved for this solve.'
		: video && solve.dnf ? 'Analysis is skipped for DNF solves.'
		: video && !row?.reconstruction ? 'Preparing analysis…'
		: !video && !row?.reconstruction ? 'No recording for this solve.' : null;

	return (
		<div className="cptimer-tools cptimer-analysis-tab w-full min-w-0 space-y-3">
			{summary && <p className="text-text/70 text-sm" role="status">{summary}</p>}
			{progress !== null && (
				<progress className="cptimer-analysis-progress" aria-label="Reconstruction progress" value={progress} max={1} />
			)}
			{row?.reconstruction ? (
				<>
					<SolveAnalysis
						solve={{...row, reconstruction: row.reconstruction}}
						averages={[]}
						appearance={appearance}
						video={video}
						cloudVision={cloudVision}
					/>
					<details>
						<summary className="cursor-pointer text-sm">Reconstructed moves</summary>
						<p className="mt-2 font-mono text-sm leading-relaxed">
							{row.reconstruction.moves.map(({move}) => moveText(move, wideMoves)).join(' ')}
						</p>
					</details>
				</>
			) : video && <SolveVideo video={video} splits={[]} decimals={2} />}
		</div>
	);
}
