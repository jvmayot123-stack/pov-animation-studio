import React from 'react';
import {Composition} from 'remotion';
import {LookDev} from './sign/LookDev';
import {CastCard} from './sign/CastCard';

export const Root: React.FC = () => (
	<>
		<Composition id="LookDev" component={LookDev} durationInFrames={6} fps={30} width={1080} height={1920} />
		<Composition id="CastCard" component={CastCard} durationInFrames={1} fps={30} width={1920} height={1080} />
	</>
);
