import React from 'react';
import {AbsoluteFill, useCurrentFrame, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, armIK, KidPose} from './Kid';
import {LEO, MIA, AVA, OWEN, STILLWELL, extraLook} from './cast';
import {Street, StopSign, Rain} from './street';
import {GREY, INK_FOCAL} from './toon';
import {Lens} from './post';
import {V3} from './kit';

const Cam: React.FC<{pos: V3; tgt: V3; fov: number}> = ({pos, tgt, fov}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(...pos);
	c.lookAt(new THREE.Vector3(...tgt));
	c.fov = fov;
	c.near = 0.03;
	c.far = 90;
	c.updateProjectionMatrix();
	INK_FOCAL.value = 1920 / (2 * Math.tan((fov * Math.PI) / 360));
	return null;
};
const SHOTS: {pos: V3; tgt: V3; fov: number}[] = [
	{pos: [0.55, 1.2, 3.4], tgt: [0.55, 0.95, 0], fov: 44},
	{pos: [0.32, 1.32, 1.05], tgt: [0.02, 1.25, 0], fov: 44},
	{pos: [1.4, 1.62, 1.25], tgt: [1.8, 1.6, 0], fov: 44},
	{pos: [3.5, 3.2, 7.5], tgt: [0, 0.8, -2], fov: 52},
	{pos: [0.62, 1.25, 0.75], tgt: [0.55, 1.22, -0.2], fov: 40},
	{pos: [-0.45, 1.22, 0.8], tgt: [-0.55, 1.2, -0.2], fov: 40},
	{pos: [1.25, 1.2, 0.6], tgt: [1.1, 1.18, -0.4], fov: 40},
	{pos: [3.2, 1.0, -0.2], tgt: [0.4, 0.75, -0.2], fov: 46},
];
export const LookDev: React.FC = () => {
	const f = useCurrentFrame();
	const grey = Number((getInputProps() as {grey?: number}).grey ?? 0);
	GREY.value = grey;
	const s = SHOTS[f % SHOTS.length];
	const kids: [string, typeof LEO, V3][] = [
		['LEO', LEO, [0, 0, 0]],
		['MIA', MIA, [0.55, 0, -0.2]],
		['AVA', AVA, [1.1, 0, -0.4]],
		['OWEN', OWEN, [-0.55, 0, -0.2]],
	];
	const base: KidPose = {armSwing: false, blink: 0, mouth: 'line'};
	const sw: V3 = [1.8, 0, 0.0];
	let swPose: KidPose = {mouth: 'grin', grin: 1, rotY: 0};
	const ik = armIK(STILLWELL, sw, swPose, -1, [1.62, 1.55, 0.25]);
	swPose = {...swPose, armR: ik.arm, elbowR: ik.elbow, openR: 0};
	return (
		<AbsoluteFill style={{background: '#a7b3bf'}}>
			<ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam {...s} />
				<color attach="background" args={['#a7b3bf']} />
				<fog attach="fog" args={['#a7b3bf', 16, 70]} />
				<ambientLight color="#c9d2e0" intensity={0.32} />
				<hemisphereLight args={['#dfe6f0', '#5a5048', 0.55]} />
				<directionalLight position={[-3, 7, 8]} color="#ffefd8" intensity={1.65} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} shadow-normalBias={0.025} />
				<Street t={0} />
				<HeroCtx.Provider value>
					{kids.map(([k, l, p], i) => (
						<Kid key={k} look={l} position={p} pose={{...base, blink: i === 1 ? 1 : 0, squeeze: i === 1 ? 1 : 0, brow: i === 2 ? 1 : 0, mouth: i === 3 ? 'shout' : i === 0 ? 'o' : 'line', talk: i === 0 ? 0.6 : 0, headYaw: i === 0 ? 0.3 : 0, pupil: i === 0 ? [0.5, 0] : [0, 0]}} />
					))}
					<Kid look={STILLWELL} position={sw} pose={swPose} />
					<StopSign p={[1.58, 0.75, 0.3]} />
				</HeroCtx.Provider>
				{Array.from({length: 12}, (_, i) => (
					<Kid key={i} look={extraLook(i)} position={[-3 + (i % 6) * 0.7, 0.14, -4.2 - Math.floor(i / 6) * 0.7]} pose={{blink: 0}} />
				))}
				<Rain cam={s.pos} rt={1.3} frozen={false} />
				<Lens k={0.16} vig={0.5} sat={1.14} />
			</ThreeCanvas>
		</AbsoluteFill>
	);
};
