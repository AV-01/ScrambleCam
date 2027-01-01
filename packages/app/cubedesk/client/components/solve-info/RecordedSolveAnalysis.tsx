import {ReconstructionProgress} from '@/components/solve-info/ReconstructionProgress';
import {Button} from '@/components/ui/button';
import type {Solve} from '@/types/solve';
import {CLOUD_UPLOAD_NETWORK_ERROR, describeCloudReconstructionFailure} from '@cptimer/camera/cloud-client';
import {SolveVideo} from '@cptimer/camera/SolveVideo';
import {reconstructProgress, type VideoReconstruct} from '@cptimer/camera/useVideoReconstruct';
import {SolveAnalysis} from '@cptimer/components/SolveAnalysis';
import {ReconstructionDebugReport} from '@cptimer/components/ReconstructionDebugReport';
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
	const error = status?.stage === 'failed' ? status.reason : row?.videoReconstructionError ?? row?.videoReconstructionJournal?.reason;
	const canRetryUpload = progress === null && error === CLOUD_UPLOAD_NETWORK_ERROR
		&& !!cloudVision && !!video && !!solve.scramble && !row?.reconstruction;
	const summary = progress !== null
		? null
		: error ? `Couldn’t reconstruct this solve. ${describeCloudReconstructionFailure(error)}`
		: !stored ? 'Loading analysis…'
		: savingClip ? 'Saving recording…'
		: video && !solve.scramble ? 'No scramble was saved for this solve.'
		: video && solve.dnf ? 'Analysis is skipped for DNF solves.'
		: video && !row?.reconstruction ? 'Preparing analysis…'
		: !video && !row?.reconstruction ? 'No recording for this solve.' : null;

	return (
		<div className="cptimer-tools cptimer-analysis-tab w-full min-w-0 space-y-3">
			{summary && <p className="text-text/70 text-sm" role="status">{summary}</p>}
			{canRetryUpload && (
				<Button variant="secondary" onClick={() => reconstruction.enqueue(solve.id, solve.scramble)}>
					Retry upload
				</Button>
			)}
			<ReconstructionProgress reconstruction={reconstruction} solveId={solve.id} />
			{progress === null && !savingClip && <ReconstructionDebugReport solveId={solve.id} solve={row} video={video} error={error} />}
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
