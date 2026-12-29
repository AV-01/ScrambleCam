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
	customHeadersLeft: <img src="/icon.svg" alt="cpTimer" width={32} height={32} className="size-8 shrink-0" />,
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
