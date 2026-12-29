import {reconstructNote, reconstructProgress, type VideoReconstruct} from '@cptimer/camera/useVideoReconstruct';
import React from 'react';

export function ReconstructionProgress({reconstruction, solveId, compact = false}: {
	reconstruction: VideoReconstruct;
	solveId: string;
	compact?: boolean;
}) {
	const value = reconstructProgress(reconstruction, solveId);
	if (value === null) return null;

	const {status} = reconstruction;
	const label = status.stage !== 'idle' && status.solveId === solveId
		? reconstructNote(status) ?? 'Preparing analysis…'
		: 'Queued for analysis…';

	return (
		<div className={compact ? 'cptimer-camera-progress' : 'space-y-2'}>
			{!compact && <p className="text-text/70 text-sm" role="status">{label}</p>}
			<progress
				className="cptimer-analysis-progress"
				aria-label="Reconstruction progress"
				aria-valuetext={label}
				value={value}
				max={1}
			/>
		</div>
	);
}
