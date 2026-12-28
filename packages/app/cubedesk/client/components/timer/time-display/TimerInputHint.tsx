import React from 'react';

export default function TimerInputHint() {
	return (
		<div className="text-center text-base font-normal text-gray-500">
			Hold{' '}
			<kbd className="rounded-md border border-b-2 border-gray-500/50 px-2 py-0.5 font-mono text-sm">
				Space
			</kbd>{' '}
			or touch and hold the timer
		</div>
	);
}
