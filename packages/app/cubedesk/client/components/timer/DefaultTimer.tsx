import {SolveAnalysisTabContext} from '@/components/solve-info/SolveAnalysisTabContext';
import {useCpTimerTools} from '@/components/timer/CpTimerTools';
import StreamOverlay from '@/components/timer/StreamOverlay';
import Timer from '@/components/timer/Timer';
import {setEventType, setSetting} from '@/db/settings/update';
import {useMe} from '@/util/hooks/useMe';
import {useSettings} from '@/util/hooks/useSettings';
import React, {useEffect, useMemo} from 'react';

const eventType = '333';
const headerOptions = {
	eventTypes: [eventType],
	customHeadersLeft: (
		<div className="text-text mr-2 flex shrink-0 items-center gap-1.5 sm:mr-4">
			<img src="/icon3.svg" alt="" width={24} height={24} className="size-6" />
			<span className="whitespace-nowrap text-base font-semibold sm:text-lg">ScrambleCam</span>
		</div>
	),
};

export default function DefaultTimer() {
	const me = useMe();
	const savedEventType = useSettings('event_type');
	const sessionId = useSettings('session_id');

	useEffect(() => {
		if (savedEventType !== eventType) {
			setSetting('locked_scramble', null);
			setEventType(eventType);
		}
	}, [savedEventType]);

	const loggedIn = !!me;
	const timerSolveData = useMemo(
		() => ({
			session_id: loggedIn ? sessionId : 'demo',
			from_timer: true,
			event_type: eventType,
		}),
		[loggedIn, sessionId],
	);

	const tools = useCpTimerTools();

	return (
		<SolveAnalysisTabContext.Provider value={tools.renderAnalysis}>
			{loggedIn && <StreamOverlay />}
			<Timer
				demoMode={!loggedIn}
				discordPrompt={loggedIn}
				eventType={eventType}
				headerOptions={headerOptions}
				solvesFilter={timerSolveData}
				cameraWindow={tools.cameraWindow}
				onSolve={tools.onSolve}
			/>
			{tools.calibrationDialog}
		</SolveAnalysisTabContext.Provider>
	);
}
