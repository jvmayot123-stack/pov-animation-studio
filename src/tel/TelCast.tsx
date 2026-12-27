import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, KidPose, KidLook, gripWorld, Part} from '../sign/Kid';
import {SAM, TESSA, MILO, JADA, BEN, PIP, PIP_DROWNED, RAY, MOM, SCALE} from './cast';
import {Lantern} from './props';
import {G, INK_FOCAL, INK_RES} from '../sign/toon';
import {Lens} from '../sign/post';
import {V3} from '../sign/kit';
import {useFonts} from '../sign/fonts';

// Telephone cast lineup in a warm cabin room, with the drowned reflection in a window at the end
const Cam: React.FC<{pos: V3; tgt: V3; fov: number; w: number; h: number}> = ({pos, tgt, fov, w, h}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(...pos);
	c.lookAt(new THREE.Vector3(...tgt));
	c.fov = fov;
	c.near = 0.03;
	c.far = 80;
	c.updateProjectionMatrix();
	INK_FOCAL.value = h / (2 * Math.tan((fov * Math.PI) / 360));
	INK_RES.value.set(w, h);
	return null;
};
const Z = -4.2;
type Who = {name: string; key: string; look: KidLook; x: number; pose: KidPose};
const CAST: Who[] = [
	{name: 'UNCLE RAY', key: 'RAY', look: RAY, x: -2.75, pose: {mouth: 'smile', grin: 0.4, headYaw: 0.15, armL: [0.1, 0.12], elbowL: 0.4}},
	{name: 'TESSA', key: 'TESSA', look: TESSA, x: -1.9, pose: {mouth: 'smile', grin: 0.3, brow: -0.2, headYaw: 0.1, armR: [0.15, 0.25], elbowR: 1.4, armL: [0.15, 0.25], elbowL: 1.4}},
	{name: 'MILO', key: 'MILO', look: MILO, x: -1.15, pose: {mouth: 'smile', grin: 0.9, headYaw: 0.05, headRoll: 0.08}},
	{name: 'SAM (YOU)', key: 'SAM', look: SAM, x: -0.4, pose: {mouth: 'line', brow: 0.3, headYaw: 0.02}},
	{name: 'JADA', key: 'JADA', look: JADA, x: 0.35, pose: {mouth: 'line', brow: 0.15, headYaw: -0.05}},
	{name: 'BEN', key: 'BEN', look: BEN, x: 1.05, pose: {mouth: 'line', brow: 0.35, headPitch: 0.12, headYaw: -0.08}},
	{name: 'PIP', key: 'PIP', look: PIP, x: 1.7, pose: {mouth: 'smile', grin: 0.7, headYaw: -0.12, headRoll: -0.1, armR: [0.42, 0.12], elbowR: 0.35, openR: 0.05, gripR: 0.006, tearT: 0.4}},
	{name: 'MOM', key: 'MOM', look: MOM, x: 2.4, pose: {mouth: 'smile', grin: 0.5, headYaw: -0.15}},
];
const Room: React.FC = () => (
	<>
		{/* plank floor, log wall, a window with the storm outside */}
		<Part g={G.box(14, 0.05, 8)} c="#7a5536" p={[0, -0.025, Z]} ink={false} />
		{[-6, -4.6, -3.2, -1.8, -0.4, 1, 2.4, 3.8].map((zz, i) => (
			<Part key={'pl' + i} g={G.box(14, 0.004, 0.012)} c="#5a3c24" p={[0, 0.002, Z + 4 - (i + 1) * 0.95]} ink={false} shadow={false} />
		))}
		{Array.from({length: 11}, (_, i) => (
			<Part key={'lg' + i} g={G.cyl(0.16, 0.16, 14, 18)} c={i % 2 ? '#8a6040' : '#94683f'} p={[0, 0.16 + i * 0.3, Z - 1.6]} r={[0, 0, Math.PI / 2]} ink={0.01} />
		))}
	</>
);
const World: React.FC = () => {
	const pip = CAST[6];
	const pp: V3 = [pip.x, 0, Z];
	const lg = gripWorld(PIP, pp, pip.pose, -1, SCALE.PIP);
	const wx = 3.25;
	return (
		<>
			<Room />
			<HeroCtx.Provider value>
				{CAST.map((c) => (
					<Kid key={c.key} look={c.look} position={[c.x, 0, Z]} pose={c.pose} scale={SCALE[c.key]} />
				))}
				<Lantern p={lg} on={1} />
				{/* the window: storm-blue glass with the drowned girl reflected in it */}
				<Part g={G.rbox(1.0, 1.7, 0.08, 0.03, 2)} c="#3a2a1e" p={[wx, 1.05, Z - 0.55]} ink={0.01} />
				<Part g={G.box(0.86, 1.56, 0.02)} c="#1d2a3c" p={[wx, 1.05, Z - 0.5]} ink={false} />
				<Kid look={PIP_DROWNED} position={[wx, 0.2, Z - 0.45]} pose={{rotY: 0, armL: [0.05, 0.05], armR: [0.05, 0.05], tearT: 0.9}} scale={0.8} />
				<Part g={G.box(0.04, 1.56, 0.03)} c="#3a2a1e" p={[wx, 1.05, Z - 0.3]} ink={0.006} />
				<Part g={G.box(0.86, 0.04, 0.03)} c="#3a2a1e" p={[wx, 1.05, Z - 0.3]} ink={0.006} />
			</HeroCtx.Provider>
		</>
	);
};
export const TelCast: React.FC = () => {
	useFonts();
	return (
		<AbsoluteFill style={{background: '#20242e'}}>
			<ThreeCanvas width={1920} height={1080} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam pos={[0.25, 1.25, Z + 6.6]} tgt={[0.25, 0.95, Z]} fov={36} w={1920} h={1080} />
				<ambientLight color="#c8cfe0" intensity={0.38} />
				<hemisphereLight args={['#e6dccb', '#3a2a20', 0.55]} />
				<directionalLight position={[-2, 6, 5]} color="#ffe6c8" intensity={1.55} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-3} shadow-bias={-0.0004} shadow-normalBias={0.025} />
				<World />
				<Lens k={0.06} vig={0.5} sat={1.1} />
			</ThreeCanvas>
			<div style={{position: 'absolute', top: 16, width: '100%', textAlign: 'center'}}>
				<div style={{display: 'inline-block', background: 'rgba(20,22,32,0.9)', borderRadius: 22, padding: '4px 34px 10px', fontFamily: 'Fredoka', fontWeight: 700, fontSize: 62, color: '#fff'}}>
					NEVER PLAY <span style={{color: '#f2c11d'}}>TELEPHONE</span> IN THE DARK · CAST
				</div>
			</div>
			{CAST.map((c, i) => (
				<div key={c.key} style={{position: 'absolute', bottom: 26, left: `${50 + ((c.x - 0.25) / 7.6) * 100 * 1.02}%`, transform: 'translateX(-50%)', fontFamily: 'Fredoka', fontWeight: 700, fontSize: 30, color: c.key === 'PIP' ? '#f2c11d' : '#fff', WebkitTextStroke: '6px #191b2a', paintOrder: 'stroke', whiteSpace: 'nowrap'}}>
					{c.name}
				</div>
			))}
			<div style={{position: 'absolute', bottom: 26, right: 40, fontFamily: 'Fredoka', fontWeight: 700, fontSize: 26, color: '#9fd0ff', WebkitTextStroke: '6px #191b2a', paintOrder: 'stroke'}}>THE REFLECTION</div>
		</AbsoluteFill>
	);
};
