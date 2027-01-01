import {useState, useEffect, useLayoutEffect, useRef} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {cameraCalibrationFor, effectiveCameraId, withCameraCalibration} from '@cptimer/camera/camera-identity';
import {CameraPanel} from '@cptimer/camera/CameraPanel';
import {activeCloudConfig} from '@cptimer/camera/cloud-client';
import {useCamera, useSolveRecorder} from '@cptimer/camera/useCamera';
import {useVideoReconstruct} from '@cptimer/camera/useVideoReconstruct';
import {Modal} from '@cptimer/components/Modal';
import {PovCalibration} from '@cptimer/components/PovCalibration';
import {ReconstructionProgress} from '@/components/solve-info/ReconstructionProgress';
import {RecordedSolveAnalysis} from '@/components/solve-info/RecordedSolveAnalysis';
import {db, loadSettings, saveSettings, type SolveRow} from '@cptimer/data/db';
import {DEFAULT_SETTINGS} from '@cptimer/data/settings';
import {toastError} from '@/util/toast';
import {useSelector} from 'react-redux';
import {fetchSolve} from '@/db/solves/query';
import {createSolveDb} from '@/db/solves/update';
import type {RootState} from '@/reducers/reducers';
import type {Solve} from '@/types/solve';
import {useSettings} from '@/util/hooks/useSettings';
import legacyStyles from '@cptimer/styles.css?inline';
import './cptimer-tools.css';

const scopedStyles = `@scope (.cptimer-tools) {${legacyStyles.replaceAll(':root', ':scope')}}`;
const phone = {pairing: {state: 'idle'} as const, start: () => {}, stop: () => {}};
const reviewSession = 'cubedesk-review';

function reviewRow(solve: Solve, saved?: SolveRow): SolveRow {
	return {
		...saved,
		id: solve.id,
		sessionId: reviewSession,
		scramble: solve.scramble,
		timeMs: Math.round((solve.raw_time ?? Math.max(0, solve.time - (solve.plus_two ? 2 : 0))) * 1000),
		penalty: solve.dnf ? 'DNF' : solve.plus_two ? '+2' : 'OK',
		finishedAt: solve.ended_at ?? solve.started_at ?? 0,
		comment: solve.notes || undefined,
	};
}

export function useCpTimerTools() {
	const [cameraOn, setCameraOn] = useState(false);
	const [savingClips, setSavingClips] = useState<string[]>([]);
	const [povScramble, setPovScramble] = useState<string | null>(null);
	const settings = useLiveQuery(loadSettings, [], DEFAULT_SETTINGS);
	const timerType = useSettings('timer_type');
	const manual = useSettings('manual_entry');
	const inspection = useSettings('inspection');
	const timerDisabled = manual || timerType !== 'keyboard';
	const camera = useCamera(cameraOn && !timerDisabled, settings.cameraId);
	const deviceId = effectiveCameraId(camera.stream, settings.cameraId);
	const calibration = cameraCalibrationFor(settings, deviceId);
	const preview = useRef<HTMLVideoElement | null>(null);
	const recorder = useSolveRecorder(camera.stream, preview);
	const reconstruction = useVideoReconstruct();
	const {enqueue} = reconstruction;
	const timer = useSelector((state: RootState) => state.timer);
	const attempt = timer.inInspection || !!timer.spaceTimerStarted || !!timer.timeStartedAt;
	const shouldRecord = !!timer.timeStartedAt || (!inspection && !timer.inInspection && !!timer.spaceTimerStarted);
	const inspectionStart = useRef<number | null>(null);

	useEffect(() => {
		if (timer.inInspection) inspectionStart.current ??= performance.now();
	}, [timer.inInspection]);

	useLayoutEffect(() => {
		if (shouldRecord && !timerDisabled) recorder.start();
	}, [shouldRecord, recorder.start, timerDisabled]);

	useEffect(() => {
		if (attempt) return;
		// CubeDesk persists a completed attempt just after clearing the timer state.
		const discard = window.setTimeout(() => {
			if (recorder.isRecording()) recorder.discard();
			inspectionStart.current = null;
		}, 80);
		return () => window.clearTimeout(discard);
	}, [attempt, recorder.discard, recorder.isRecording]);

	useEffect(() => {
		let active = true;
		void db.solves.where('sessionId').equals(reviewSession)
			.filter((row) => !!row.scramble && row.penalty !== 'DNF' && !row.reconstruction && !row.videoReconstructionError)
			.toArray()
			.then(async (rows) => {
				const ids = await db.videos.bulkGet(rows.map(({id}) => id));
				if (!active) return;
				rows.forEach((row, index) => {
					if (ids[index]) enqueue(row.id, row.scramble);
				});
			})
			.catch(() => toastError('Could not resume analysis of recorded solves.'));
		return () => { active = false; };
	}, [enqueue]);

	async function onSolve(solve: Solve) {
		const startMs = solve.started_at === null ? null : solve.started_at - performance.timeOrigin;
		const stopMs = solve.ended_at === null ? null : solve.ended_at - performance.timeOrigin;
		const inspectionMs = startMs === null || inspectionStart.current === null
			? null : Math.max(0, Math.round(startMs - inspectionStart.current));
		const record = !timerDisabled && recorder.isRecording() && startMs !== null && stopMs !== null
			? recorder.finish(solve.id, {
				result: reviewRow(solve),
				startMs,
				stopMs,
				inspectionMs,
			})
			: null;
		inspectionStart.current = null;
		if (record) setSavingClips((ids) => [...ids, solve.id]);
		try {
			await createSolveDb(solve);
			if (!record) return;
			const saved = await record;
			const recorded = await db.transaction('rw', db.solves, db.videos, async () => {
				const current = fetchSolve(solve.id);
				if (!current) {
					await db.videos.delete(solve.id);
					return null;
				}
				const previous = await db.solves.get(solve.id);
				const row = {
					...reviewRow(current, previous),
					...(inspectionMs !== null && {inspectionMs}),
					povTransform: previous?.povTransform ?? calibration?.transform ?? null,
				};
				await db.solves.put(row);
				return row;
			});
			if (!recorded) return;
			if (!saved) await reconstruction.report(recorded.id, 'the camera did not save a clip');
			else if (recorded.scramble && recorded.penalty !== 'DNF') enqueue(recorded.id, recorded.scramble);
		} finally {
			if (record) setSavingClips((ids) => ids.filter((id) => id !== solve.id));
		}
	}

	return {
		onSolve,
		renderAnalysis: (solve: Solve) => (
			<RecordedSolveAnalysis
				key={solve.id}
				solve={solve}
				savingClip={savingClips.includes(solve.id)}
				reconstruction={reconstruction}
				appearance={settings.cube}
				wideMoves={settings.wideMoves}
				cloudVision={activeCloudConfig(settings.cloudVision)}
			/>
		),
		cameraWindow: (
			<section className="cptimer-tools cptimer-camera-window" aria-label="Camera">
				<h2>Camera</h2>
				<CameraPanel
					camera={camera}
					active={cameraOn}
					recording={recorder.recording}
					videoRef={preview}
					deviceId={settings.cameraId}
					calibration={camera.stream && !attempt && !recorder.recording && timer.scramble ? {
						ready: !!calibration,
						open: () => setPovScramble(timer.scramble ?? null),
					} : undefined}
					blockedReason={timerDisabled ? 'Switch to the keyboard timer to record solves.' : null}
					onActive={setCameraOn}
					onDevice={(cameraId) => void saveSettings({...settings, cameraId})
						.catch(() => toastError('Could not save the camera selection.'))}
					phone={phone}
					canSwitchSource={false}
					reconstructionProgress={reconstruction.status.stage !== 'idle' && (
						<ReconstructionProgress reconstruction={reconstruction} solveId={reconstruction.status.solveId} compact />
					)}
				/>
			</section>
		),
		calibrationDialog: (
			<div className="cptimer-tools">
				<style>{scopedStyles}</style>
				<Modal
					open={povScramble !== null}
					title="Calibrate Cuber POV"
					className="pov-calibration-dialog"
					onClose={() => setPovScramble(null)}
				>
					{povScramble && <PovCalibration
						liveStream={camera.stream}
						cameraId={deviceId}
						cameraError={camera.error}
						scramble={povScramble}
						settings={settings}
						onCancel={() => setPovScramble(null)}
						onSave={(profile) => {
							void loadSettings().then((current) => saveSettings({
								...current,
								povCalibrations: withCameraCalibration(current.povCalibrations, profile),
							})).then(() => setPovScramble(null), () => toastError('Could not save the camera calibration.'));
						}}
					/>}
				</Modal>
			</div>
		),
	};
}
