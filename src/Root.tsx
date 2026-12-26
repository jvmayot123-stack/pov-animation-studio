import React from 'react';
import {Composition} from 'remotion';
import {LookDev} from './sign/LookDev';

export const Root: React.FC = () => (
	<>
		<Composition id="LookDev" component={LookDev} durationInFrames={8} fps={30} width={1080} height={1920} />
	</>
);
