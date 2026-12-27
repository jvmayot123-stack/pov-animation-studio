import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Kid, HeroCtx, KidPose, KidLook, armIK, gripWorld, handQuat, handPoint} from './Kid';
import {LEO, MIA, AVA, STILLWELL} from './cast';
import {INK_FOCAL, INK_RES} from './toon';
import {V3} from './kit';

// QA: close-ups of the five-finger hands (open, relaxed, fist, grip, flat on the ground) and a full-body scale check
const Cam: React.FC<{pos: V3; at: V3; fov: number}> = ({pos, at, fov}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.position.set(...pos);
	c.lookAt(new THREE.Vector3(...at));
	c.fov = fov;
	c.updateProjectionMatrix();
	INK_FOCAL.value = 1080 / (2 * Math.tan((fov * Math.PI) / 360));
	INK_RES.value.set(1080, 1080);
	return null;
};
type Shot = {look: KidLook; pose: KidPose; cam: (hand: V3) => {pos: V3; fov: number}; pole?: boolean; ground?: boolean; label: string};
const O: V3 = [0, 0, 0];
const reach = (look: KidLook, p: KidPose, side: 1 | -1, t: V3): KidPose => {
	const r = armIK(look, O, p, side, t);
	return side > 0 ? {...p, armL: r.arm, elbowL: r.elbow} : {...p, armR: r.arm, elbowR: r.elbow};
};
const SHOTS: Shot[] = [
	{label: 'relaxed', look: LEO, pose: {openL: 0.35}, cam: (h) => ({pos: [h[0] + 0.32, h[1] + 0.04, h[2] + 0.42], fov: 26})},
	{label: 'open', look: LEO, pose: reach(LEO, {openL: 1}, 1, [0.25, 1.0, 0.3]), cam: (h) => ({pos: [h[0] + 0.25, h[1] + 0.05, h[2] + 0.5], fov: 26})},
	{label: 'fist', look: LEO, pose: reach(LEO, {openL: 0}, 1, [0.22, 0.85, 0.28]), cam: (h) => ({pos: [h[0] + 0.2, h[1] + 0.08, h[2] + 0.5], fov: 26})},
	{label: 'grip pole', look: LEO, pose: reach(LEO, {openL: 0.15, gripL: 0.018, aimL: {f: [0, 0, 1], n: [-1, 0, 0], k: 1}}, 1, [0.24, 0.72, 0.22]), pole: true, cam: (h) => ({pos: [h[0] + 0.3, h[1] + 0.1, h[2] + 0.45], fov: 26})},
	{label: 'flat on ground', look: LEO, pose: reach(LEO, {crouch: 0.9, lean: 0.6, openL: 0.9, aimL: {f: [0.15, 0, 1], n: [0, -1, 0], k: 1}}, 1, [0.18, 0.03, 0.42]), ground: true, cam: (h) => ({pos: [h[0] + 0.35, h[1] + 0.22, h[2] + 0.35], fov: 28})},
	{label: 'gloved relaxed', look: STILLWELL, pose: {openL: 0.35}, cam: (h) => ({pos: [h[0] + 0.34, h[1] + 0.05, h[2] + 0.45], fov: 26})},
	{label: 'body scale', look: MIA, pose: reach(MIA, {openR: 1, openL: 0.35}, -1, [-0.3, 1.05, 0.25]), cam: () => ({pos: [0.35, 0.85, 2.0], fov: 36})},
	{label: 'body scale 2', look: AVA, pose: {openL: 0.35, openR: 0.35, armL: [0.1, 0.12], armR: [0.1, 0.12]}, cam: () => ({pos: [0.9, 0.7, 1.4], fov: 34})},
];
export const HandTest: React.FC = () => {
	const f = useCurrentFrame();
	const s = SHOTS[f % SHOTS.length];
	const h = handPoint(s.look, O, s.pose, s.label === 'body scale' ? -1 : 1, [0, -0.05, 0]);
	const at: V3 = s.label.startsWith('body') ? [0, 0.75, 0] : h;
	const cm = s.cam(h);
	const g = gripWorld(s.look, O, s.pose, 1);
	const gq = handQuat(s.look, s.pose, 1);
	return (
		<AbsoluteFill style={{background: '#cfd6de'}}>
			<ThreeCanvas width={1080} height={1080} gl={{antialias: true, preserveDrawingBuffer: true}}>
				<Cam pos={cm.pos} at={at} fov={cm.fov} />
				<ambientLight intensity={0.6} />
				<directionalLight position={[3, 5, 4]} intensity={1.4} />
				<mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
					<planeGeometry args={[10, 10]} />
					<meshBasicMaterial color={s.ground ? '#4a4f58' : '#9aa3ad'} />
				</mesh>
				{s.pole ? (
					<mesh position={g} quaternion={gq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2))}>
						<cylinderGeometry args={[0.018, 0.018, 0.5, 16]} />
						<meshStandardMaterial color="#9aa0a8" />
					</mesh>
				) : null}
				<HeroCtx.Provider value>
					<Kid look={s.look} position={O} pose={s.pose} />
				</HeroCtx.Provider>
			</ThreeCanvas>
			<div style={{position: 'absolute', left: 20, top: 14, font: 'bold 40px sans-serif', color: '#222'}}>{s.label}</div>
		</AbsoluteFill>
	);
};
