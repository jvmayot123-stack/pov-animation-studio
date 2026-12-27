import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, armIK, KidPose, KidLook, gripWorld, handQuat, handPoint, Part} from './Kid';
import {LEO, MIA, AVA, OWEN, STILLWELL} from './cast';
import {Street, StopSign} from './street';
import {G, INK_FOCAL, INK_RES} from './toon';
import {Lens} from './post';
import {V3} from './kit';
import {useFonts} from './fonts';

// the cast with their five-finger hands: a lineup plus a close-up of one hand each
const Cam: React.FC<{pos: V3; tgt: V3; fov: number; w: number; h: number}> = ({pos, tgt, fov, w, h}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(...pos);
	c.lookAt(new THREE.Vector3(...tgt));
	c.fov = fov;
	c.near = 0.03;
	c.far = 120;
	c.updateProjectionMatrix();
	INK_FOCAL.value = h / (2 * Math.tan((fov * Math.PI) / 360));
	INK_RES.value.set(w, h);
	return null;
};
const Z = -4.6;
const Y0 = 0.14;
const XS = [-1.5, -0.55, 0.4, 1.35, 2.5];
const LOOKS: KidLook[] = [LEO, MIA, AVA, OWEN, STILLWELL];
const reach = (i: number, p: KidPose, side: 1 | -1, t: V3): KidPose => {
	const r = armIK(LOOKS[i], [XS[i], Y0, Z], p, side, [XS[i] + t[0], Y0 + t[1], Z + t[2]]);
	return side > 0 ? {...p, armL: r.arm, elbowL: r.elbow} : {...p, armR: r.arm, elbowR: r.elbow};
};
const POSES: KidPose[] = [
	// Leo waves, palm to camera
	reach(0, {mouth: 'smile', grin: 0.6, headYaw: 0.08, openR: 1, aimR: {f: [0.1, 1, 0], n: [0, 0, 1], k: 1}}, -1, [-0.3, 1.18, 0.12]),
	// Mia holds up three fingers
	reach(1, {mouth: 'o', brow: 0.4, headYaw: 0.05, openL: 0.1, fingersL: [0, 1, 1, 1, 0], aimL: {f: [0, 1, 0], n: [0, 0, 1], k: 1}}, 1, [0.27, 1.1, 0.14]),
	// Ava: thumbs up
	reach(2, {mouth: 'smile', grin: 0.5, headYaw: -0.06, openR: 0, fingersR: [1, 0, 0, 0, 0], aimR: {f: [0, 0, 1], n: [1, 0, 0], k: 1}}, -1, [-0.24, 0.78, 0.26]),
	// Owen clutches his inhaler
	reach(3, {mouth: 'line', brow: 0.5, openL: 0.15, gripL: 0.016}, 1, [0.08, 0.84, 0.2]),
	// Mrs. Stillwell grips the STOP sign; her left glove open
	reach(4, {mouth: 'smile', grin: 1, rotY: -0.12, openR: 0, gripR: 0.018, aimR: {f: [0, 0, 1], n: [1, 0, 0], k: 1}, openL: 0.85}, -1, [-0.36, 0.98, 0.14]),
];
const SIDE: (1 | -1)[] = [-1, 1, -1, 1, -1];
const X90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const Lights: React.FC = () => (
	<>
		<fog attach="fog" args={['#aab5c2', 18, 80]} />
		<ambientLight color="#c9d2e0" intensity={0.32} />
		<hemisphereLight args={['#dfe6f0', '#5a5048', 0.55]} />
		<directionalLight position={[-1.2, 7, 6]} color="#ffefd8" intensity={1.65} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0004} shadow-normalBias={0.025} />
	</>
);
const World: React.FC = () => {
	const inh = gripWorld(OWEN, [XS[3], Y0, Z], POSES[3], 1);
	const inhQ = handQuat(OWEN, POSES[3], 1).multiply(X90);
	const sg = gripWorld(STILLWELL, [XS[4], Y0, Z], POSES[4], -1);
	return (
		<>
			<Street t={0} />
			<HeroCtx.Provider value>
				{LOOKS.map((l, i) => (
					<Kid key={i} look={l} position={[XS[i], Y0, Z]} pose={POSES[i]} />
				))}
				<StopSign p={[sg[0], sg[1] - 0.62, sg[2]]} />
				<group position={inh} quaternion={inhQ}>
					<Part g={G.rbox(0.032, 0.062, 0.026, 0.008, 2)} c="#2f7fe0" ink={0.004} />
					<Part g={G.rbox(0.03, 0.022, 0.034, 0.007, 2)} c="#2f7fe0" p={[0, -0.03, 0.022]} ink={0.004} />
					<Part g={G.cyl(0.012, 0.012, 0.05, 10)} c="#d9dde3" p={[0, 0.045, 0]} ink={0.003} />
				</group>
			</HeroCtx.Provider>
		</>
	);
};
const NAMES = ['LEO', 'MIA', 'AVA', 'OWEN', 'MRS. STILLWELL'];
const TILE = 330;
export const CastHands: React.FC = () => {
	useFonts();
	return (
		<AbsoluteFill style={{background: '#a7b3bf'}}>
			<ThreeCanvas width={1920} height={1080} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam pos={[0.5, 1.3, Z + 5.4]} tgt={[0.5, 1.12, Z]} fov={34} w={1920} h={1080} />
				<Lights />
				<World />
				<Lens k={0.08} vig={0.45} sat={1.14} />
			</ThreeCanvas>
			<div style={{position: 'absolute', top: 18, width: '100%', textAlign: 'center'}}>
				<div style={{display: 'inline-block', background: 'rgba(25,27,42,0.9)', borderRadius: 22, padding: '4px 34px 10px', fontFamily: 'Fredoka', fontWeight: 700, fontSize: 70, color: '#fff'}}>
					THE CAST <span style={{color: '#f6d03a'}}>· NEW HANDS</span>
				</div>
			</div>
			{LOOKS.map((l, i) => {
				const h = handPoint(l, [XS[i], Y0, Z], POSES[i], SIDE[i], [0, -0.045, 0]);
				const cam: V3 = [h[0] + 0.12 * (i === 4 ? -1 : 0.4), h[1] + 0.05, h[2] + 0.42];
				return (
					<div key={i} style={{position: 'absolute', bottom: 24, left: 34 + i * (TILE + 46), width: TILE, height: TILE + 46}}>
						<div style={{width: TILE, height: TILE, borderRadius: 22, overflow: 'hidden', border: `6px solid ${i === 4 ? '#e8262c' : '#f6efe0'}`, boxSizing: 'border-box', background: '#a7b3bf'}}>
							<ThreeCanvas width={TILE - 12} height={TILE - 12} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
								<Cam pos={cam} tgt={h} fov={30} w={TILE - 12} h={TILE - 12} />
								<Lights />
								<World />
							</ThreeCanvas>
						</div>
						<div style={{textAlign: 'center', fontFamily: 'Fredoka', fontWeight: 700, fontSize: i === 4 ? 30 : 36, color: i === 4 ? '#ff5a5f' : '#fff', WebkitTextStroke: '6px #191b2a', paintOrder: 'stroke', marginTop: 2}}>{NAMES[i]}</div>
					</div>
				);
			})}
		</AbsoluteFill>
	);
};
