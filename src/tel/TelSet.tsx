import React from 'react';
import {AbsoluteFill, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, gripWorld} from '../sign/Kid';
import {SAM, TESSA, MILO, JADA, BEN, PIP, SCALE} from './cast';
import {Lantern} from './props';
import {Cabin, CAB} from './cabin';
import {TelLights, Beam} from './lights';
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
	{name: 'closet POV (inside, facing the door)', pos: [2.05, 1.0, 3.12], tgt: [2.1, 0.85, 2.4], fov: 62},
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
// six kids sitting in an arc on the south half of the rug, facing its middle (Pip at +x: screen-left from the lake side)
export const ARC_C: V3 = [-0.2, 0, -0.55];
export const seat = (i: number): V3 => {
	const a = ((80 - i * 32) * Math.PI) / 180;
	return [ARC_C[0] + Math.sin(a) * 1.15, 0, ARC_C[2] + Math.cos(a) * 1.15];
};
const World: React.FC<{flash: number; power: number; t: number; view: number}> = ({flash, power, t, view}) => {
	const mid: V3 = ARC_C;
	const pipPos = seat(0);
	const pipPose = {rotY: faceTo(pipPos, mid), sit: 1, armR: [0.5, 0.2] as [number, number], elbowR: 0.6, openR: 0.05, gripR: 0.006, tearT: t, mouth: 'smile' as const, grin: 0.6};
	const lg = gripWorld(PIP, pipPos, pipPose, -1, SCALE.PIP);
	return (
		<>
			<Cabin t={t} flash={flash} power={power} doors={{closet: view === 6 ? 0 : 0, bath: 1.2}} winHand={1} prints={view === 3 ? 1 : 0} puddle={view === 0 ? 0.8 : 0} handprint={1} />
			<HeroCtx.Provider value>
				{KIDS.map((k, i) => {
					const p = seat(i);
					const pose = i === 0 ? pipPose : {rotY: faceTo(p, mid), sit: 1, mouth: 'line' as const, brow: 0.3};
					return <Kid key={k.key} look={k.look} position={p} pose={pose} scale={SCALE[k.key]} />;
				})}
				<Lantern p={lg} on={1} light={false} />
			</HeroCtx.Provider>
		</>
	);
};
const lanternFlame = (): V3 => {
	const p = seat(0);
	const pose = {rotY: faceTo(p, ARC_C), sit: 1, armR: [0.5, 0.2] as [number, number], elbowR: 0.6, openR: 0.05, gripR: 0.006};
	const g = gripWorld(PIP, p, pose, -1, SCALE.PIP);
	return [g[0], g[1] - 0.12, g[2]];
};
const BEAMS: Record<number, Beam[]> = {
	4: [{p: [3.0, 1.2, 0.7], at: [7.6, 0.7, 0.8], on: 1}],
	5: [{p: [7.4, 1.3, 1.6], at: [8.7, 0.5, 0.6], on: 1}],
};
export const TelSet: React.FC = () => {
	const ip = getInputProps() as {view?: number; flash?: number; power?: number};
	const v = VIEWS[ip.view ?? 0];
	const flash = ip.flash ?? 0;
	const power = ip.power ?? 0;
	return (
		<AbsoluteFill style={{background: '#000'}}>
			<ThreeCanvas width={1920} height={1080} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam pos={v.pos} tgt={v.tgt} fov={v.fov} />
				<fog attach="fog" args={[(ip.view ?? 0) === 7 ? '#22345e' : '#0c1220', (ip.view ?? 0) === 7 ? 18 : 14, (ip.view ?? 0) === 7 ? 90 : 70]} />
				<TelLights flash={flash} power={power} lantern={lanternFlame()} beams={BEAMS[ip.view ?? 0] ?? []} ext={(ip.view ?? 0) === 7 ? 1 : 0} />
				<World flash={flash} power={power} t={3.2} view={ip.view ?? 0} />
				<Lens k={0.06} vig={0.42} sat={1.12} lift={0.4} exposure={1.12} contrast={0.18} vigColor="#16203e" shadowTint="#1c3a8a" shadowK={0.16} />
			</ThreeCanvas>
			<div style={{position: 'absolute', left: 24, top: 18, fontFamily: 'sans-serif', fontSize: 30, color: '#fff', textShadow: '0 0 6px #000'}}>{v.name}</div>
		</AbsoluteFill>
	);
};
