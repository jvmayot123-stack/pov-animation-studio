import React from 'react';
import {AbsoluteFill, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, gripWorld} from '../sign/Kid';
import {SAM, TESSA, MILO, JADA, BEN, PIP, SCALE} from './cast';
import {Lantern} from './props';
import {Cabin, CAB} from './cabin';
import {INK_FOCAL, INK_RES} from '../sign/toon';
import {Lens} from '../sign/post';
import {V3, faceTo} from '../sign/kit';

// look-dev for the lake cabin: pick a view with --props='{"view":0..7, "flash":0..1, "power":0|1}'
const Cam: React.FC<{pos: V3; tgt: V3; fov: number}> = ({pos, tgt, fov}) => {
	const {camera, size} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(...pos);
	c.up.set(0, 1, 0);
	c.lookAt(new THREE.Vector3(...tgt));
	c.fov = fov;
	c.near = 0.03;
	c.far = 200;
	c.updateProjectionMatrix();
	INK_FOCAL.value = size.height / (2 * Math.tan((fov * Math.PI) / 360));
	INK_RES.value.set(size.width, size.height);
	return null;
};
export const VIEWS: {name: string; pos: V3; tgt: V3; fov: number}[] = [
	{name: 'rug master (from the lake window)', pos: [-0.6, 1.55, -2.2], tgt: [-0.1, 0.55, 0.9], fov: 52},
	{name: 'reverse: kids to the lake window + fireplace', pos: [0.6, 1.35, 2.0], tgt: [-0.6, 0.85, -1.6], fov: 54},
	{name: 'photo wall + closet + front door', pos: [0.2, 1.45, -0.8], tgt: [0.9, 1.3, 2.6], fov: 50},
	{name: 'kitchen + back door + hallway', pos: [-1.6, 1.45, 0.6], tgt: [2.4, 1.0, -0.9], fov: 56},
	{name: 'hallway to the bathroom', pos: [2.4, 1.35, 0.7], tgt: [7.6, 1.0, 0.7], fov: 48},
	{name: 'bathroom tub', pos: [7.3, 1.6, 1.8], tgt: [8.8, 0.45, 0.4], fov: 55},
	{name: 'closet POV (inside, facing the door)', pos: [2.1, 1.05, 3.45], tgt: [2.1, 0.75, 2.6], fov: 60},
	{name: 'exterior wide: cabin by the lake', pos: [9.5, 3.2, -13], tgt: [1.0, 1.0, -2.0], fov: 46},
];
const KIDS = [
	{look: PIP, key: 'PIP'},
	{look: SAM, key: 'SAM'},
	{look: TESSA, key: 'TESSA'},
	{look: MILO, key: 'MILO'},
	{look: JADA, key: 'JADA'},
	{look: BEN, key: 'BEN'},
];
// six kids sitting in a gentle arc on the rug, facing the middle
const seat = (i: number): V3 => {
	const a = -0.9 + (i / 5) * 1.8;
	return [CAB.rug[0] + Math.sin(a) * 1.0, 0, CAB.rug[2] + 0.35 - Math.cos(a) * 0.55];
};
const World: React.FC<{flash: number; power: number; t: number}> = ({flash, power, t}) => {
	const mid: V3 = [CAB.rug[0], 0, CAB.rug[2] - 0.3];
	const pipPos = seat(0);
	const pipPose = {rotY: faceTo(pipPos, mid), sit: 1, armR: [0.5, 0.2] as [number, number], elbowR: 0.6, openR: 0.05, gripR: 0.006, tearT: t, mouth: 'smile' as const, grin: 0.6};
	const lg = gripWorld(PIP, pipPos, pipPose, -1, SCALE.PIP);
	return (
		<>
			<Cabin t={t} flash={flash} power={power} doors={{closet: 0, bath: 1.2}} />
			<HeroCtx.Provider value>
				{KIDS.map((k, i) => {
					const p = seat(i);
					const pose = i === 0 ? pipPose : {rotY: faceTo(p, mid), sit: 1, mouth: 'line' as const, brow: 0.3};
					return <Kid key={k.key} look={k.look} position={p} pose={pose} scale={SCALE[k.key]} />;
				})}
				<Lantern p={lg} on={1} />
			</HeroCtx.Provider>
		</>
	);
};
const Lights: React.FC<{flash: number; power: number}> = ({flash, power}) => (
	<>
		<ambientLight color="#2c3858" intensity={0.22 + 0.5 * power} />
		<hemisphereLight args={['#3a4a6a', '#1a1410', 0.3 + 0.4 * power]} />
		{/* moonlight / lightning from the lake side: comes in through the north windows only */}
		<directionalLight
			ref={(l) => {
				if (l) {
					l.target.position.set(1, 0, 0);
					l.target.updateMatrixWorld();
					l.shadow.camera.updateProjectionMatrix();
				}
			}}
			position={[4, 9, -12]}
			color={flash > 0.05 ? '#dce8ff' : '#7f98c8'}
			intensity={0.55 + 4.5 * flash}
			castShadow
			shadow-mapSize={[2048, 2048]}
			shadow-camera-left={-11}
			shadow-camera-right={11}
			shadow-camera-top={11}
			shadow-camera-bottom={-11}
			shadow-camera-far={45}
			shadow-bias={-0.0005}
			shadow-normalBias={0.03}
		/>
		{/* embers */}
		<pointLight position={[CAB.X0 + 0.5, 0.35, (CAB.fire.z[0] + CAB.fire.z[1]) / 2]} color="#ff5a1e" intensity={1.4} distance={4.5} decay={2} />
		{power > 0.5 ? <pointLight position={[-0.2, CAB.H - 0.7, -0.3]} color="#ffe2b0" intensity={9} distance={12} decay={2} /> : null}
	</>
);
export const TelSet: React.FC = () => {
	const ip = getInputProps() as {view?: number; flash?: number; power?: number};
	const v = VIEWS[ip.view ?? 0];
	const flash = ip.flash ?? 0;
	const power = ip.power ?? 0;
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<ThreeCanvas width={1920} height={1080} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam pos={v.pos} tgt={v.tgt} fov={v.fov} />
				<fog attach="fog" args={['#0c1220', 14, 70]} />
				<Lights flash={flash} power={power} />
				<World flash={flash} power={power} t={3.2} />
				<Lens k={0.08} vig={0.5} sat={1.08} lift={0.18} vigColor="#0a0c18" />
			</ThreeCanvas>
			<div style={{position: 'absolute', left: 24, top: 18, fontFamily: 'sans-serif', fontSize: 30, color: '#fff', textShadow: '0 0 6px #000'}}>{v.name}</div>
		</AbsoluteFill>
	);
};
