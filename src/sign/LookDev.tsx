import React from 'react';
import {AbsoluteFill, useCurrentFrame, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, armIK, KidPose} from './Kid';
import {LEO, MIA, AVA, OWEN, STILLWELL, extraLook} from './cast';
import {Street, StopSign, Rain} from './street';
import {GREY, INK_FOCAL, INK_RES} from './toon';
import {Lens} from './post';
import {V3} from './kit';
import {useFonts} from './fonts';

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
	INK_RES.value.set(1080, 1920);
	return null;
};
const POS: Record<string, V3> = {LEO: [0, 0, 0], MIA: [0.85, 0, -0.3], AVA: [1.7, 0, -0.6], OWEN: [-0.85, 0, -0.3], STILL: [2.8, 0, 0.2]};
const KH = 1.26;
const AH = 1.56;
const cu = (k: string, h: number, dx: number): {pos: V3; tgt: V3; fov: number} => {
	const p = POS[k];
	return {pos: [p[0] + dx, h - 0.1, p[2] + 1.55], tgt: [p[0] + dx * 0.25, h - 0.3, p[2]], fov: 42};
};
const SHOTS: {pos: V3; tgt: V3; fov: number}[] = [cu('LEO', KH, 0.18), cu('OWEN', KH, -0.22), cu('AVA', KH, 0.2), cu('MIA', KH, -0.15), cu('STILL', AH + 0.14, 0.12), {pos: [0.9, 1.3, 4.6], tgt: [0.9, 0.95, -0.2], fov: 48}];
export const LookDev: React.FC = () => {
	useFonts();
	const f = useCurrentFrame();
	const grey = Number((getInputProps() as {grey?: number}).grey ?? 0);
	GREY.value = grey;
	const s = SHOTS[f % SHOTS.length];
	const kids: [string, typeof LEO, V3][] = [
		['LEO', LEO, POS.LEO],
		['MIA', MIA, POS.MIA],
		['AVA', AVA, POS.AVA],
		['OWEN', OWEN, POS.OWEN],
	];
	const base: KidPose = {armSwing: false, blink: 0, mouth: 'line'};
	const sw: V3 = POS.STILL;
	let swPose: KidPose = {mouth: 'grin', grin: 1, rotY: 0};
	const ik = armIK(STILLWELL, sw, swPose, -1, [sw[0] - 0.4, 1.2, sw[2] + 0.12]);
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
						<Kid key={k} look={l} position={p} pose={{...base, blink: 0, brow: i === 2 ? 0.6 : i === 1 ? 0.4 : 0, mouth: i === 3 ? 'o' : i === 1 ? 'shout' : i === 0 ? 'o' : 'line', talk: i === 0 ? 0.5 : i === 1 ? 0.7 : 0.3, headYaw: i === 0 ? 0.25 : i === 3 ? -0.2 : 0.15, pupil: i === 0 ? [0.4, 0.1] : [0, 0]}} />
					))}
					<Kid look={STILLWELL} position={sw} pose={swPose} />
					<StopSign p={[sw[0] - 0.4, 0.55, sw[2] + 0.12]} />
				</HeroCtx.Provider>
				{Array.from({length: 12}, (_, i) => (
					<Kid key={i} look={extraLook(i)} position={[-3.6 + (i % 6) * 0.85, 0.14, -4.2 - Math.floor(i / 6) * 0.8]} pose={{blink: 0}} />
				))}
				<Rain cam={s.pos} rt={1.3} frozen={false} />
				<Lens k={0.16} vig={0.5} sat={1.14} />
			</ThreeCanvas>
		</AbsoluteFill>
	);
};
