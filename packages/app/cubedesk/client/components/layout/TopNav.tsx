import React from 'react';

export default function TopNav() {
	return (
		<div className="bg-module fixed top-0 left-0 z-[10000] box-border h-[70px] w-full">
			<div className="mx-auto flex h-full w-[95%] max-w-[1600px] flex-row items-center justify-between">
				<a
					className="flex min-h-10 shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-current"
					href="/"
				>
					Timer
				</a>
			</div>
		</div>
	);
}
