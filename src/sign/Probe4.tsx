import React from 'react';
import {getInputProps, useCurrentFrame} from 'remotion';
import {SignStory4} from './Story4';

// QA: render any list of moments (seconds) as frames 0..n-1: --props='{"ts":[1.5,12.2]}'
export const Probe4: React.FC = () => {
	const f = useCurrentFrame();
	const ts = ((getInputProps() as {ts?: number[]}).ts ?? [0]) as number[];
	return <SignStory4 still={ts[Math.min(f, ts.length - 1)]} />;
};
