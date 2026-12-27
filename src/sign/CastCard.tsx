import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, armIK, KidPose, KidLook} from './Kid';
import {LEO, MIA, AVA, OWEN, STILLWELL} from './cast';
import {Street, StopSign} from './street';
import {INK_FOCAL, INK_RES} from './toon';
import {Lens} from './post';
import {V3} from './kit';
import {useFonts} from './fonts';

const Cam: React.FC<{pos: V3; tgt: V3; fov: number; w: number; h: number}> = ({pos, tgt, fov, w, h}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(...pos);
	c.lookAt(new THREE.Vector3(...tgt));
	c.fov = fov;
	c.near = 0.05;
	c.far = 120;
	c.updateProjectionMatrix();
	INK_FOCAL.value = h / (2 * Math.tan((fov * Math.PI) / 360));
	INK_RES.value.set(w, h);
	return null;
};
const CARDS: {name: string; sub: string; voice: string; red?: boolean}[] = [
	{name: 'LEO', sub: 'YOU · leads the chain', voice: 'Liam'},
	{name: 'MIA', sub: 'holds your hand', voice: 'Laura'},
	{name: 'AVA', sub: 'feels her cold breath', voice: 'Sarah'},
	{name: 'OWEN', sub: 'counts the stripes', voice: 'Harry'},
	{name: 'MRS. STILLWELL', sub: 'safety patrol · 1956', voice: 'Siren', red: true},
];
export const CastCard: React.FC = () => {
	useFonts();
	const xs = [-1.55, -0.6, 0.35, 1.3, 2.45];
	const looks: KidLook[] = [LEO, MIA, AVA, OWEN, STILLWELL];
	const z = -4.6;
	const poses: KidPose[] = [
		{mouth: 'line', headYaw: 0.1, armL: [0.05, 0.1], elbowL: 1.95},
		{mouth: 'smile', headYaw: 0.05, brow: 0.3, armL: [0.05, 0.1], elbowL: 1.95, armR: [0.05, 0.1], elbowR: 1.95},
		{mouth: 'line', headYaw: -0.08, armL: [0.05, 0.1], elbowL: 1.9},
		{mouth: 'smile', brow: 0.3, armL: [0.05, 0.1], elbowL: 1.95},
		{mouth: 'smile', grin: 1, rotY: -0.12},
	];
	const swPos: V3 = [xs[4], 0.14, z];
	const ik = armIK(STILLWELL, swPos, poses[4], -1, [xs[4] - 0.42, 1.05, z + 0.12]);
	poses[4] = {...poses[4], armR: ik.arm, elbowR: ik.elbow, openR: 0};
	return (
		<AbsoluteFill style={{background: '#a7b3bf'}}>
			<ThreeCanvas width={1920} height={1080} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam pos={[0.45, 1.15, z + 6.0]} tgt={[0.45, 0.95, z]} fov={30} w={1920} h={1080} />
				<fog attach="fog" args={['#aab5c2', 18, 80]} />
				<ambientLight color="#c9d2e0" intensity={0.32} />
				<hemisphereLight args={['#dfe6f0', '#5a5048', 0.55]} />
				<directionalLight position={[-1.2, 7, 6]} color="#ffefd8" intensity={1.65} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} shadow-normalBias={0.025} />
				<Street t={0} />
				<HeroCtx.Provider value>
					{looks.map((l, i) => (
						<Kid key={i} look={l} position={[xs[i], 0.14, z]} pose={poses[i]} />
					))}
					<StopSign p={[xs[4] - 0.42, 0.14 + 0.55, z + 0.12]} />
				</HeroCtx.Provider>
				<Lens k={0.08} vig={0.45} sat={1.14} />
			</ThreeCanvas>
			<div style={{position: 'absolute', top: 30, width: '100%', textAlign: 'center', fontFamily: 'Fredoka', fontWeight: 700, fontSize: 86, color: '#fff', WebkitTextStroke: '10px #191b2a', paintOrder: 'stroke', letterSpacing: 1}}>
				DON'T LOOK AT THE <span style={{color: '#e8262c'}}>SIGN</span> <span style={{color: '#f6d03a'}}>· THE CAST</span>
			</div>
			{CARDS.map((c, i) => (
				<div key={i} style={{position: 'absolute', bottom: 36, left: 40 + i * 372, width: 352, textAlign: 'center'}}>
					<div style={{display: 'inline-block', background: 'rgba(25,27,42,0.92)', border: `5px solid ${c.red ? '#e8262c' : '#f6efe0'}`, borderRadius: 18, padding: '10px 18px', fontFamily: 'Fredoka', color: '#fff'}}>
						<div style={{fontWeight: 700, fontSize: c.name.length > 8 ? 34 : 44, color: c.red ? '#ff5a5f' : '#fff', lineHeight: 1.05}}>{c.name}</div>
						<div style={{fontWeight: 600, fontSize: 22, opacity: 0.9}}>{c.sub}</div>
						<div style={{fontWeight: 700, fontSize: 24, color: '#f6d03a'}}>🎙 {c.voice}</div>
					</div>
				</div>
			))}
		</AbsoluteFill>
	);
};
