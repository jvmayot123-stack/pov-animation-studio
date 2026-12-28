import React from 'react';
import {Composition} from 'remotion';
import {LookDev} from './sign/LookDev';
import {CastCard} from './sign/CastCard';
import {CastHands} from './sign/CastHands';
import {WalkTest} from './sign/WalkTest';
import {HandTest} from './sign/HandTest';
import {SignStory4} from './sign/Story4';
import {Probe4} from './sign/Probe4';
import {plan as plan4} from './sign/plan4';
import {TelCast} from './tel/TelCast';
import {TelSet} from './tel/TelSet';
import {TelStory} from './tel/TelStory';
import {TelCaps} from './tel/TelCaps';
import {TelOverlay} from './tel/TelOverlay';
import {plan as telPlan} from './tel/plan';

export const Root: React.FC = () => (
	<>
		<Composition id="LookDev" component={LookDev} durationInFrames={6} fps={30} width={1080} height={1920} />
		<Composition id="Sign4" component={SignStory4} durationInFrames={plan4.frames} fps={30} width={1080} height={1920} />
		<Composition id="Probe4" component={Probe4} durationInFrames={60} fps={30} width={1080} height={1920} />
		<Composition id="WalkTest" component={WalkTest} durationInFrames={16} fps={30} width={1080} height={1080} />
		<Composition id="HandTest" component={HandTest} durationInFrames={8} fps={30} width={1080} height={1080} />
		<Composition id="CastCard" component={CastCard} durationInFrames={1} fps={30} width={1920} height={1080} />
		<Composition id="CastHands" component={CastHands} durationInFrames={1} fps={30} width={1920} height={1080} />
		<Composition id="TelCast" component={TelCast} durationInFrames={1} fps={30} width={1920} height={1080} />
		<Composition id="TelSet" component={TelSet} durationInFrames={1} fps={30} width={1920} height={1080} />
		<Composition id="TelStory" component={TelStory} durationInFrames={telPlan.frames} fps={30} width={1920} height={1080} />
		<Composition id="TelCaps" component={TelCaps} durationInFrames={telPlan.frames} fps={30} width={1920} height={1080} />
		<Composition id="TelOverlay" component={TelOverlay} durationInFrames={telPlan.frames} fps={30} width={1920} height={1080} />
	</>
);
