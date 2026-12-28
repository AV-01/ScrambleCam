import {useState, useEffect, useRef} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {cameraCalibrationFor, effectiveCameraId, withCameraCalibration} from '@cptimer/camera/camera-identity';
import {CameraPanel} from '@cptimer/camera/CameraPanel';
import {activeCloudConfig} from '@cptimer/camera/cloud-client';
import {useCamera, useSolveRecorder} from '@cptimer/camera/useCamera';
import {reconstructNote, reconstructProgress, useVideoReconstruct} from '@cptimer/camera/useVideoReconstruct';
import {Modal} from '@cptimer/components/Modal';
import {PovCalibration} from '@cptimer/components/PovCalibration';
import {SolveDialog} from '@cptimer/components/SolveDialog';
import {db, loadSettings, saveSettings, type SolveRow} from '@cptimer/data/db';
import {DEFAULT_SETTINGS} from '@cptimer/data/settings';
import type {Penalty} from '@cube/timer';
import {toastError} from '@/util/toast';
import {useSelector} from 'react-redux';
import {fetchSolve, fetchSolves} from '@/db/solves/query';
import {createSolveDb, deleteSolveDb, updateSolveDb} from '@/db/solves/update';
import type {RootState} from '@/reducers/reducers';
import type {Solve} from '@/types/solve';
import {useSettings} from '@/util/hooks/useSettings';
import {useSolveDb} from '@/util/hooks/useSolveDb';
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

export function useCpTimerTools(filter: Partial<Solve>) {
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [cameraOn, setCameraOn] = useState(false);
	const [povScramble, setPovScramble] = useState<string | null>(null);
	const settings = useLiveQuery(loadSettings, [], DEFAULT_SETTINGS);
	const timerType = useSettings('timer_type');
	const manual = useSettings('manual_entry');
	const timerDisabled = manual || timerType !== 'keyboard';
	const camera = useCamera(cameraOn && !timerDisabled, settings.cameraId);
	const deviceId = effectiveCameraId(camera.stream, settings.cameraId);
	const calibration = cameraCalibrationFor(settings, deviceId);
	const preview = useRef<HTMLVideoElement | null>(null);
	const recorder = useSolveRecorder(camera.stream, preview);
	const reconstruction = useVideoReconstruct();
	const timer = useSelector((state: RootState) => state.timer);
	const attempt = timer.inInspection || !!timer.spaceTimerStarted || !!timer.timeStartedAt;
	const inspectionStart = useRef<number | null>(null);

	useEffect(() => {
		if (timer.inInspection) inspectionStart.current ??= performance.now();
	}, [timer.inInspection]);

	useEffect(() => {
		if (attempt) {
			if (!timerDisabled) recorder.start();
			return;
		}
		// CubeDesk persists a completed attempt just after clearing the timer state.
		const discard = window.setTimeout(() => {
			if (recorder.isRecording()) recorder.discard();
			inspectionStart.current = null;
		}, 80);
		return () => window.clearTimeout(discard);
	}, [attempt, recorder.start, recorder.discard, recorder.isRecording, timerDisabled]);

	useSolveDb();
	const selected = selectedId ? fetchSolve(selectedId) : null;
	const saved = useLiveQuery(() => selectedId ? db.solves.get(selectedId) : undefined, [selectedId]);
	const row = selected ? reviewRow(selected, saved?.id === selected.id ? saved : undefined) : null;
	const solves = selected ? fetchSolves(filter) : [];
	const index = selected ? solves.findIndex(({id}) => id === selected.id) : -1;
	const status = row && reconstruction.status.stage !== 'idle' && reconstruction.status.solveId === row.id
		? reconstruction.status : null;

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
		await createSolveDb(solve);
		if (!record) return;
		if (!await record) {
			reconstruction.report(solve.id, 'the camera did not save a clip');
			return;
		}
		await db.transaction('rw', db.solves, db.videos, async () => {
			const current = fetchSolve(solve.id);
			if (!current) {
				await db.videos.delete(solve.id);
				return;
			}
			const previous = await db.solves.get(solve.id);
			await db.solves.put({
				...reviewRow(current, previous),
				...(inspectionMs !== null && {inspectionMs}),
				povTransform: previous?.povTransform ?? calibration?.transform ?? null,
			});
		});
	}

	function onOpenSolve(solve: Solve) {
		setSelectedId(solve.id);
		void db.transaction('rw', db.solves, async () => {
			const previous = await db.solves.get(solve.id);
			if (!previous) await db.solves.add(reviewRow(solve));
		}).catch(() => toastError('Could not save the solve for reconstruction.'));
	}

	return {
		onSolve,
		onOpenSolve,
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
					reconstruct={reconstruction.status}
				/>
			</section>
		),
		viewer: (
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
				<SolveDialog
					solve={row}
					number={index < 0 ? 1 : solves.length - index}
					event="333"
					previewMode={settings.preview}
					cube={settings.cube}
					wideMoves={settings.wideMoves}
					decimals={2}
					onClose={() => setSelectedId(null)}
					onPenalty={(penalty: Penalty) => selected && void updateSolveDb(
						{...selected, dnf: penalty === 'DNF', plus_two: penalty === '+2'},
						{dnf: penalty === 'DNF', plus_two: penalty === '+2'},
					)}
					onComment={(notes) => selected && void updateSolveDb(selected, {notes: notes || null})}
					cubes={[]}
					onCube={() => {}}
					onDelete={() => {
						if (selected) deleteSolveDb(selected);
						setSelectedId(null);
					}}
					onPrevious={index >= 0 && index + 1 < solves.length ? () => onOpenSolve(solves[index + 1]!) : null}
					onNext={index > 0 ? () => onOpenSolve(solves[index - 1]!) : null}
					stepAverages={[]}
					onReconstruct={row?.scramble ? () => reconstruction.enqueue(row.id, row.scramble) : null}
					reconstructNote={status ? reconstructNote(status) : null}
					reconstructBusy={!!status && status.stage !== 'done' && status.stage !== 'failed'}
					reconstructProgress={row ? reconstructProgress(reconstruction, row.id) : null}
					cloudVision={activeCloudConfig(settings.cloudVision)}
				/>
			</div>
		),
	};
}
