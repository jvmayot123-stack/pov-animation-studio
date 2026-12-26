import React, {createContext, useContext} from 'react';
import * as THREE from 'three';
import {G, ink, mat} from './toon';
import {V3, clamp01, lerp, rotX, rotY, wrapPi} from './kit';

// ===========================================================================
// One character family: chunky toon kids (and one tall old lady), big heads, huge round eyes,
// puffy jackets, black ink outlines. Characters face +z at rotY 0; their LEFT side is +x.
// ===========================================================================
export type HairStyle = 'spiky' | 'bob' | 'bun' | 'curly' | 'short' | 'puffs' | 'long' | 'buzz' | 'oldbun' | 'cap';
export type KidLook = {
	skin: string;
	hair: string;
	hairStyle: HairStyle;
	top: string;
	stripe?: string; // vertical zip stripe on the jacket
	collar?: string;
	hood?: boolean;
	pants: string;
	shoes: string;
	soles?: string;
	backpack?: string;
	glasses?: string;
	adult?: boolean;
	old?: boolean;
	vest?: boolean; // reflective bands (safety patrol jacket)
	gloves?: string;
	badges?: boolean;
	whistle?: boolean;
	cap?: string;
	brows?: string;
	freckles?: boolean;
};
export type KidPose = {
	rotY?: number;
	walkPh?: number;
	stride?: number;
	crouch?: number;
	kneel?: number;
	fours?: number;
	lean?: number;
	sideLean?: number;
	headYaw?: number;
	headPitch?: number;
	headRoll?: number;
	armL?: [number, number]; // [pitch forward, roll outward]
	armR?: [number, number];
	elbowL?: number;
	elbowR?: number;
	twistL?: number;
	twistR?: number;
	openL?: number; // 0 fist .. 1 open hand
	openR?: number;
	armSwing?: boolean;
	blink?: number; // 1 = shut
	squeeze?: number; // eyes screwed shut (fear)
	brow?: number; // 1 worried, -1 angry
	eyeScale?: number;
	pupil?: [number, number];
	mouth?: 'line' | 'o' | 'smile' | 'frown' | 'shout' | 'grin';
	talk?: number;
	grin?: number;
	tears?: number;
	tearT?: number;
	shiver?: number;
};
export const HeroCtx = createContext(false);
export const LowCtx = createContext(false);

// ------------------------- proportions -------------------------
export const dims = (look: KidLook) => {
	const A = !!look.adult;
	return {
		thigh: A ? 0.39 : 0.28,
		shin: A ? 0.38 : 0.27,
		foot: 0.075,
		legX: A ? 0.1 : 0.088,
		legR: A ? 0.075 : 0.068,
		torso: A ? 0.54 : 0.4,
		torsoW: A ? 0.42 : 0.36,
		torsoD: A ? 0.3 : 0.25,
		neck: A ? 0.075 : 0.04,
		headR: A ? 0.148 : 0.168,
		sw: A ? 0.215 : 0.19,
		shY: A ? 0.47 : 0.335,
		upper: A ? 0.27 : 0.19,
		fore: A ? 0.25 : 0.175,
		armR: A ? 0.06 : 0.056,
		hand: A ? 0.085 : 0.075,
	};
};
export type Rig = {
	D: ReturnType<typeof dims>;
	hipY: number;
	L: number; // total torso pitch
	legs: {th: number; kn: number; ft: number; spread: number}[]; // [left, right]
};
// the lower body: hip height and leg angles from walk / crouch / kneel / fours
export const rigOf = (look: KidLook, p: KidPose): Rig => {
	const D = dims(look);
	const stand = D.thigh + D.shin + D.foot;
	const st = p.stride ?? 0;
	const ph = p.walkPh ?? 0;
	const cr = clamp01(p.crouch ?? 0);
	const kn = clamp01(p.kneel ?? 0);
	const fo = clamp01(p.fours ?? 0);
	const legs = [0, 1].map((i) => {
		const phi = ph + (i === 0 ? 0 : Math.PI);
		// walking: forward swing is negative x-rotation
		let th = -0.42 * st * Math.sin(phi) - cr * 1.05;
		let k = st * (0.18 + 0.62 * Math.max(0, Math.cos(phi + 0.6))) + cr * 1.9;
		// kneel: left leg foot planted (thigh level), right knee on the ground
		const kth = i === 0 ? -1.45 : -0.12;
		const kkn = i === 0 ? 1.5 : 1.62;
		th = lerp(th, kth, kn);
		k = lerp(k, kkn, kn);
		// on hands and knees: thighs straight down, shins flat behind
		th = lerp(th, -0.05, fo);
		k = lerp(k, 1.62, fo);
		return {th, kn: k, ft: -(th + k) * (1 - fo) + fo * 0.9, spread: 0};
	});
	let hipY = stand - 0.018 * st * Math.abs(Math.cos(ph)) - cr * (D.thigh * 0.78);
	hipY = lerp(hipY, D.thigh + 0.07, Math.max(kn, 0));
	hipY = lerp(hipY, D.thigh + 0.075, fo);
	const L = (p.lean ?? 0) + cr * 0.35;
	return {D, hipY, L: lerp(L, 1.32, fo), legs};
};
// world position of a point given in torso space (origin = hip pivot)
const torsoToWorld = (pos: V3, p: KidPose, r: Rig, scale: number, q: V3): V3 => {
	const a = rotX(q, r.L);
	const local: V3 = [a[0] * scale, (a[1] + r.hipY) * scale, a[2] * scale];
	const w = rotY(local, p.rotY ?? 0);
	return [pos[0] + w[0], pos[1] + w[1], pos[2] + w[2]];
};
export const headCenter = (look: KidLook, pos: V3, p: KidPose, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	// head rotates about its base (YXZ: yaw, then pitch)
	let h: V3 = [0, D.headR * 0.98, 0];
	h = rotX(h, p.headPitch ?? 0);
	h = rotY(h, p.headYaw ?? 0);
	return torsoToWorld(pos, p, r, scale, [h[0], D.torso + D.neck + h[1], h[2]]);
};
export const eyePoint = (look: KidLook, pos: V3, p: KidPose, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	let h: V3 = [0, D.headR * 0.98, D.headR * 0.85];
	h = rotX(h, p.headPitch ?? 0);
	h = rotY(h, p.headYaw ?? 0);
	return torsoToWorld(pos, p, r, scale, [h[0], D.torso + D.neck + h[1], h[2]]);
};
export const shoulderWorld = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, scale = 1): V3 => {
	const r = rigOf(look, p);
	return torsoToWorld(pos, p, r, scale, [side * r.D.sw, r.D.shY, 0]);
};
// hand (wrist) world position from the arm angles: the inverse of armIK
export const handWorld = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.05, 0.08];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.15;
	let h: V3 = [0, -(D.upper + D.fore * Math.cos(e)), D.fore * Math.sin(e)];
	h = rotX(h, -arm[0]);
	const b = side * arm[1];
	h = [h[0] * Math.cos(b) - h[1] * Math.sin(b), h[0] * Math.sin(b) + h[1] * Math.cos(b), h[2]];
	return torsoToWorld(pos, p, r, scale, [side * D.sw + h[0], D.shY + h[1], h[2]]);
};
// two-bone IK: arm angles that put the wrist at a world target
export const armIK = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, target: V3, scale = 1): {arm: [number, number]; elbow: number} => {
	const r = rigOf(look, p);
	const D = r.D;
	const U = D.upper;
	const F = D.fore;
	// world -> torso space
	let q: V3 = [(target[0] - pos[0]) / scale, (target[1] - pos[1]) / scale, (target[2] - pos[2]) / scale];
	q = rotY(q, -(p.rotY ?? 0));
	q = [q[0], q[1] - r.hipY, q[2]];
	q = rotX(q, -r.L);
	const v: V3 = [q[0] - side * D.sw, q[1] - D.shY, q[2]];
	let d = Math.hypot(v[0], v[1], v[2]);
	const dMax = U + F - 0.004;
	const dMin = Math.abs(U - F) + 0.04;
	const k = d > dMax ? dMax / d : d < dMin ? dMin / Math.max(d, 1e-4) : 1;
	const vx = v[0] * k;
	const vy = v[1] * k;
	const vz = v[2] * k;
	d = Math.hypot(vx, vy, vz);
	const cosT = (U * U + F * F - d * d) / (2 * U * F);
	const e = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosT)));
	const hy = -(U + F * Math.cos(e));
	const hz = F * Math.sin(e);
	const rr = Math.hypot(vx, vy);
	let y1 = -rr;
	let b = Math.atan2(vx / Math.max(rr, 1e-5), -vy / Math.max(rr, 1e-5));
	if (Math.abs(b) > Math.PI / 2) {
		y1 = rr;
		b = Math.atan2(-vx / Math.max(rr, 1e-5), vy / Math.max(rr, 1e-5));
	}
	const a = Math.atan2(vz, y1) - Math.atan2(hz, hy);
	return {arm: [-wrapPi(a), b * side], elbow: e};
};

// ------------------------- parts -------------------------
type PartProps = {g: THREE.BufferGeometry; c: string; ink?: number | false; p?: V3; r?: V3; s?: V3 | number; shadow?: boolean; order?: THREE.EulerOrder; flat?: boolean};
export const Part: React.FC<PartProps> = ({g, c, ink: w = 0.011, p, r, s, shadow = true, order, flat}) => {
	const hero = useContext(HeroCtx);
	const low = useContext(LowCtx);
	const sc: V3 | undefined = s === undefined ? undefined : typeof s === 'number' ? [s, s, s] : s;
	return (
		<group position={p} rotation={r ? new THREE.Euler(r[0], r[1], r[2], order ?? 'XYZ') : undefined} scale={sc}>
			<mesh geometry={g} material={mat(c, {hero, flat})} castShadow={shadow && !low} receiveShadow={!low} />
			{w ? <mesh geometry={g} material={ink(w, low ? 1.2 : 1.6, low ? 4 : 7)} /> : null}
		</group>
	);
};
const shade = (c: string, k: number) => {
	const x = new THREE.Color(c);
	x.multiplyScalar(k);
	return '#' + x.getHexString();
};

// ------------------------- face -------------------------
const Eye: React.FC<{x: number; R: number; open: number; sq: number; pupil: [number, number]; es: number; hr: number}> = ({x, R, open, sq, pupil, es, hr}) => {
	const low = useContext(LowCtx);
	const seg = low ? 12 : 22;
	const er = R * 0.335 * es;
	const z = R * 0.8;
	const y = R * 0.06;
	if (open < 0.14) {
		// shut: a curved lash line (screwed shut when squeezed)
		const arc = sq > 0.3 ? Math.PI * 0.75 : Math.PI * 0.85;
		return (
			<group position={[x, y - er * 0.1, z + 0.004]} rotation={[0.1, 0, 0]}>
				<Part g={G.torus(er * 0.85, R * 0.03, arc, 16)} c="#15161c" ink={false} r={[0, 0, Math.PI + (Math.PI - arc) / 2 + (sq > 0.3 ? (x > 0 ? -0.18 : 0.18) : 0)]} shadow={false} />
				{sq > 0.3 ? (
					<>
						<Part g={G.capsule(R * 0.012, er * 0.35, 6)} c="#15161c" ink={false} p={[x > 0 ? er * 0.95 : -er * 0.95, er * 0.2, 0]} r={[0, 0, x > 0 ? -0.9 : 0.9]} shadow={false} />
						<Part g={G.capsule(R * 0.012, er * 0.35, 6)} c="#15161c" ink={false} p={[x > 0 ? er * 0.95 : -er * 0.95, -er * 0.2, 0]} r={[0, 0, x > 0 ? -2.2 : 2.2]} shadow={false} />
					</>
				) : null}
			</group>
		);
	}
	const py = clamp01(open);
	return (
		<group position={[x, y, z]} scale={[1, py, 1]}>
			<Part g={G.sphere(er, seg)} c="#fbfbfd" s={[1, 1.05, 0.55]} ink={hr * 0.11} shadow={false} />
			<Part g={G.sphere(er * 0.4, low ? 8 : 14)} c="#121318" ink={false} p={[pupil[0] * er * 0.38, pupil[1] * er * 0.38, er * 0.42]} s={[1, 1, 0.5]} shadow={false} />
			{!low ? <Part g={G.sphere(er * 0.12, 8)} c="#ffffff" ink={false} p={[pupil[0] * er * 0.38 + er * 0.12, pupil[1] * er * 0.38 + er * 0.14, er * 0.56]} shadow={false} /> : null}
		</group>
	);
};
const Mouth: React.FC<{R: number; p: KidPose; adult: boolean}> = ({R, p, adult}) => {
	const talk = clamp01(p.talk ?? 0);
	let m = p.mouth ?? 'line';
	if (talk > 0.08 && (m === 'line' || m === 'frown' || m === 'smile')) m = 'o';
	const y = -R * 0.5;
	const z = R * 0.9;
	const dark = '#3a1018';
	if (m === 'line') return <Part g={G.capsule(R * 0.028, R * 0.2, 6)} c={dark} ink={false} p={[0, y, z]} r={[0, 0, Math.PI / 2]} shadow={false} />;
	if (m === 'smile' || m === 'frown') {
		const up = m === 'smile';
		return <Part g={G.torus(R * 0.17, R * 0.03, Math.PI * 0.8, 14)} c={dark} ink={false} p={[0, y + (up ? R * 0.1 : -R * 0.06), z - 0.004]} r={[0, 0, up ? Math.PI + Math.PI * 0.1 : Math.PI * 0.1]} shadow={false} />;
	}
	if (m === 'grin') {
		const k = 0.85 + 0.35 * clamp01(p.grin ?? 1);
		return (
			<group position={[0, y + R * 0.02, z - R * 0.02]} scale={[k, 1, 1]}>
				<Part g={G.sphere(R * 0.26, 16)} c="#fbf6ea" s={[1.25, 0.48, 0.32]} ink={R * 0.06} shadow={false} />
				<Part g={G.capsule(R * 0.012, R * 0.5, 6)} c="#2a1a1a" ink={false} p={[0, 0, R * 0.075]} r={[0, 0, Math.PI / 2]} shadow={false} />
				{[-0.2, -0.07, 0.07, 0.2].map((xx, i) => (
					<Part key={i} g={G.capsule(R * 0.008, R * 0.07, 4)} c="#3a2a2a" ink={false} p={[xx * R, 0, R * 0.077]} shadow={false} />
				))}
				{adult ? null : null}
			</group>
		);
	}
	// 'o' (talking) or 'shout'
	const sh = m === 'shout';
	const open = sh ? 0.75 + 0.25 * talk : 0.25 + 0.75 * talk;
	const w = sh ? R * 0.2 : R * 0.13;
	const h = (sh ? R * 0.2 : R * 0.15) * open;
	return (
		<group position={[0, y - h * 0.2, z - R * 0.02]}>
			<Part g={G.sphere(1, 14)} c={dark} s={[w, Math.max(R * 0.03, h), R * 0.06]} ink={R * 0.05} shadow={false} />
			{sh || open > 0.55 ? <Part g={G.sphere(1, 10)} c="#f6f2ea" ink={false} s={[w * 0.75, h * 0.22, R * 0.03]} p={[0, h * 0.68, R * 0.035]} shadow={false} /> : null}
			<Part g={G.sphere(1, 10)} c="#c4505a" ink={false} s={[w * 0.6, h * 0.35, R * 0.03]} p={[0, -h * 0.5, R * 0.03]} shadow={false} />
		</group>
	);
};
const Hair: React.FC<{look: KidLook; R: number}> = ({look, R}) => {
	const low = useContext(LowCtx);
	const seg = low ? 12 : 24;
	const c = look.hair;
	const st = look.hairStyle;
	const capBase = <Part g={G.cap(R * 1.06, seg, 0.52)} c={c} r={[-0.38, 0, 0]} p={[0, R * 0.02, -R * 0.03]} ink={R * 0.07} />;
	if (st === 'spiky')
		return (
			<group>
				{capBase}
				{[-0.55, -0.2, 0.15, 0.5].map((x, i) => (
					<Part key={i} g={G.cone(R * 0.22, R * 0.42, 8)} c={c} p={[x * R, R * 0.78, R * 0.5]} r={[1.15, 0, -x * 0.7]} ink={R * 0.05} />
				))}
				{[-0.6, 0, 0.6].map((x, i) => (
					<Part key={'t' + i} g={G.cone(R * 0.25, R * 0.45, 8)} c={c} p={[x * R * 0.7, R * 0.98, 0]} r={[0.3, 0, -x * 0.6]} ink={R * 0.05} />
				))}
			</group>
		);
	if (st === 'bob')
		return (
			<group>
				{capBase}
				<Part g={G.sphere(R * 1.07, seg)} c={c} s={[1.04, 0.72, 0.98]} p={[0, R * 0.08, -R * 0.1]} ink={R * 0.07} />
				{[-0.5, -0.17, 0.17, 0.5].map((x, i) => (
					<Part key={i} g={G.sphere(R * 0.28, 10)} c={c} p={[x * R * 1.1, R * 0.62, R * 0.72]} s={[1, 0.8, 0.6]} ink={R * 0.05} />
				))}
				<Part g={G.sphere(R * 0.4, 12)} c={c} p={[-R * 0.88, -R * 0.2, -R * 0.05]} s={[0.55, 1.2, 0.9]} ink={R * 0.05} />
				<Part g={G.sphere(R * 0.4, 12)} c={c} p={[R * 0.88, -R * 0.2, -R * 0.05]} s={[0.55, 1.2, 0.9]} ink={R * 0.05} />
			</group>
		);
	if (st === 'bun' || st === 'oldbun')
		return (
			<group>
				{capBase}
				<Part g={G.sphere(R * 0.42, seg)} c={c} p={st === 'bun' ? [0, R * 1.12, -R * 0.12] : [0, R * 0.62, -R * 0.82]} ink={R * 0.06} />
				{st === 'oldbun' ? (
					<>
						<Part g={G.sphere(R * 0.3, 12)} c={shade(c, 0.92)} p={[-R * 0.82, R * 0.2, R * 0.1]} s={[0.6, 1, 1]} ink={R * 0.05} />
						<Part g={G.sphere(R * 0.3, 12)} c={shade(c, 0.92)} p={[R * 0.82, R * 0.2, R * 0.1]} s={[0.6, 1, 1]} ink={R * 0.05} />
					</>
				) : null}
			</group>
		);
	if (st === 'curly' || st === 'puffs') {
		const pts: V3[] = [];
		for (let i = 0; i < 11; i++) {
			const a = (i / 11) * Math.PI * 2;
			pts.push([Math.cos(a) * R * 0.78, R * 0.55 + Math.sin(a * 2) * R * 0.05, Math.sin(a) * R * 0.78 - R * 0.05]);
		}
		pts.push([0, R * 0.95, 0], [R * 0.4, R * 0.85, R * 0.3], [-R * 0.4, R * 0.85, R * 0.3], [0, R * 0.8, -R * 0.45]);
		return (
			<group>
				{capBase}
				{pts.map((q, i) => (q[2] > R * 0.55 ? null : <Part key={i} g={G.sphere(R * 0.3, low ? 8 : 12)} c={c} p={q} ink={R * 0.05} />))}
				{st === 'puffs' ? (
					<>
						<Part g={G.sphere(R * 0.38, 14)} c={c} p={[-R * 0.95, R * 0.75, -R * 0.1]} ink={R * 0.05} />
						<Part g={G.sphere(R * 0.38, 14)} c={c} p={[R * 0.95, R * 0.75, -R * 0.1]} ink={R * 0.05} />
					</>
				) : null}
			</group>
		);
	}
	if (st === 'long')
		return (
			<group>
				{capBase}
				<Part g={G.rbox(R * 1.9, R * 1.7, R * 0.6, R * 0.25)} c={c} p={[0, -R * 0.35, -R * 0.62]} ink={R * 0.06} />
				<Part g={G.sphere(R * 0.3, 10)} c={c} p={[0, R * 0.62, R * 0.72]} s={[2.2, 0.7, 0.6]} ink={R * 0.05} />
			</group>
		);
	if (st === 'cap')
		return (
			<group>
				<Part g={G.cap(R * 1.08, seg, 0.5)} c={look.cap ?? '#c0392b'} r={[-0.25, 0, 0]} p={[0, R * 0.05, 0]} ink={R * 0.07} />
				<Part g={G.cyl(R * 0.75, R * 0.75, R * 0.06, 16)} c={look.cap ?? '#c0392b'} p={[0, R * 0.38, R * 0.85]} s={[1, 1, 0.75]} ink={R * 0.05} />
			</group>
		);
	if (st === 'buzz') return <Part g={G.cap(R * 1.02, seg, 0.5)} c={c} r={[-0.3, 0, 0]} p={[0, R * 0.02, -R * 0.02]} ink={R * 0.06} />;
	// short
	return (
		<group>
			{capBase}
			<Part g={G.sphere(R * 0.32, 12)} c={c} p={[R * 0.25, R * 0.72, R * 0.6]} s={[2.0, 0.7, 0.7]} r={[0, 0, -0.15]} ink={R * 0.05} />
		</group>
	);
};
const Head: React.FC<{look: KidLook; p: KidPose}> = ({look, p}) => {
	const low = useContext(LowCtx);
	const D = dims(look);
	const R = D.headR;
	const seg = low ? 14 : 28;
	const open = 1 - clamp01(p.blink ?? 0);
	const sq = clamp01(p.squeeze ?? 0);
	const es = p.eyeScale ?? 1;
	const pu = p.pupil ?? [0, 0];
	const brow = p.brow ?? 0;
	const bc = look.brows ?? shade(look.hair === '#e8e8ea' || look.old ? '#8a8a90' : look.hair, 0.8);
	const tears = clamp01(p.tears ?? 0);
	return (
		<group>
			<Part g={G.sphere(R, seg)} c={look.skin} s={[1, 0.96, 0.95]} ink={R * 0.075} />
			{/* ears */}
			<Part g={G.sphere(R * 0.2, 10)} c={look.skin} p={[R * 0.96, -R * 0.05, -R * 0.02]} s={[0.55, 1, 0.8]} ink={R * 0.05} />
			<Part g={G.sphere(R * 0.2, 10)} c={look.skin} p={[-R * 0.96, -R * 0.05, -R * 0.02]} s={[0.55, 1, 0.8]} ink={R * 0.05} />
			{/* nose */}
			<Part g={G.sphere(R * 0.11, 10)} c={shade(look.skin, 0.93)} p={[0, -R * 0.2, R * 0.95]} s={[1, 0.85, 0.8]} ink={R * 0.035} shadow={false} />
			<Eye x={R * 0.37} R={R} open={open} sq={sq} pupil={pu} es={es} hr={R} />
			<Eye x={-R * 0.37} R={R} open={open} sq={sq} pupil={pu} es={es} hr={R} />
			{/* brows: inner ends lift when worried, drop when angry */}
			{[1, -1].map((s) => (
				<Part key={s} g={G.capsule(R * 0.045, R * 0.26, 6)} c={bc} ink={false} p={[s * R * 0.38, R * (0.42 + 0.05 * Math.max(0, brow) - 0.04 * sq), R * 0.86]} r={[0, 0, Math.PI / 2 - s * 0.3 * brow + s * 0.2 * sq]} shadow={false} />
			))}
			<Mouth R={R} p={p} adult={!!look.adult} />
			{look.old && !low ? (
				<>
					{[1, -1].map((s) => (
						<Part key={'w' + s} g={G.torus(R * 0.16, R * 0.012, Math.PI * 0.5, 10)} c={shade(look.skin, 0.75)} ink={false} p={[s * R * 0.55, -R * 0.38, R * 0.78]} r={[0, s * 0.5, s > 0 ? -0.6 : Math.PI + 0.6 - Math.PI * 0.5]} shadow={false} />
					))}
					<Part g={G.torus(R * 0.3, R * 0.01, Math.PI * 0.5, 12)} c={shade(look.skin, 0.8)} ink={false} p={[0, R * 0.42, R * 0.86]} r={[0, 0, Math.PI * 0.25]} shadow={false} />
				</>
			) : null}
			{look.freckles && !low
				? [-1, 1].map((s) => [0, 1, 2].map((j) => <Part key={`${s}${j}`} g={G.sphere(R * 0.022, 6)} c={shade(look.skin, 0.72)} ink={false} p={[s * R * (0.42 + j * 0.08), -R * (0.2 + (j % 2) * 0.05), R * 0.9]} shadow={false} />))
				: null}
			{look.glasses ? (
				<group position={[0, R * 0.06, R * 0.93]}>
					{[1, -1].map((s) => (
						<Part key={s} g={G.torus(R * 0.36 * (p.eyeScale ?? 1) * 0.95, R * 0.04, Math.PI * 2, 24)} c={look.glasses!} p={[s * R * 0.37, 0, 0]} ink={R * 0.025} shadow={false} />
					))}
					<Part g={G.capsule(R * 0.03, R * 0.1, 6)} c={look.glasses} p={[0, R * 0.02, 0]} r={[0, 0, Math.PI / 2]} ink={false} shadow={false} />
				</group>
			) : null}
			{tears > 0.01 && !low
				? [1, -1].map((s) => {
						const tt = ((p.tearT ?? 0) * 0.6 + (s > 0 ? 0 : 0.45)) % 1;
						return <Part key={'t' + s} g={G.sphere(R * 0.07, 10)} c="#bfe6ff" ink={R * 0.025} p={[s * R * 0.42, -R * (0.12 + tt * 0.55), R * 0.93 - tt * R * 0.1]} s={[0.8 * tears, 1.2 * tears, 0.6]} shadow={false} />;
					})
				: null}
			<Hair look={look} R={R} />
		</group>
	);
};
// a hand: palm + fingers that curl from open (1) to fist (0); fingers point down the forearm
const Hand: React.FC<{look: KidLook; side: 1 | -1; open: number}> = ({look, side, open}) => {
	const low = useContext(LowCtx);
	const D = dims(look);
	const h = D.hand;
	const c = look.gloves ?? look.skin;
	const curl = (1 - clamp01(open)) * 1.5;
	return (
		<group>
			<Part g={G.rbox(h * 0.42, h * 0.62, h * 0.8, h * 0.16, 2)} c={c} p={[0, -h * 0.32, 0]} ink={h * 0.09} />
			{low ? (
				<group position={[0, -h * 0.55, 0]} rotation={[0, 0, -side * curl * 0.7]}>
					<Part g={G.rbox(h * 0.36, h * 0.5, h * 0.75, h * 0.15, 2)} c={c} p={[0, -h * 0.2, h * 0.04]} ink={h * 0.08} />
				</group>
			) : (
				[-0.3, -0.1, 0.1, 0.3].map((z, i) => (
					<group key={i} position={[0, -h * 0.6, z * h]} rotation={[0, 0, 0]}>
						<group rotation={[0, 0, -side * curl]}>
							<Part g={G.capsule(h * 0.1, h * (i === 0 || i === 3 ? 0.3 : 0.38), 6)} c={c} p={[0, -h * 0.22, 0]} ink={h * 0.06} shadow={false} />
						</group>
					</group>
				))
			)}
			{/* thumb (toward the front, +z) */}
			<group position={[side * -h * 0.05, -h * 0.25, h * 0.38]} rotation={[0.5 + curl * 0.3, 0, side * 0.35]}>
				<Part g={G.capsule(h * 0.11, h * 0.28, 6)} c={c} p={[0, -h * 0.15, 0]} ink={h * 0.06} shadow={false} />
			</group>
		</group>
	);
};
const Arm: React.FC<{look: KidLook; p: KidPose; side: 1 | -1}> = ({look, p, side}) => {
	const D = dims(look);
	const low = useContext(LowCtx);
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.05, 0.08];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.15;
	const tw = (side > 0 ? p.twistL : p.twistR) ?? 0;
	const open = (side > 0 ? p.openL : p.openR) ?? 0.35;
	const c = look.top;
	const r = D.armR;
	return (
		<group position={[side * D.sw, D.shY, 0]} rotation={new THREE.Euler(-arm[0], 0, side * arm[1], 'ZYX')}>
			<group rotation={[0, tw, 0]}>
				<Part g={G.sphere(r * 1.25, low ? 10 : 16)} c={c} ink={r * 0.18} />
				<Part g={G.capsule(r, D.upper - r, low ? 8 : 12)} c={c} p={[0, -D.upper / 2, 0]} ink={r * 0.18} />
				<group position={[0, -D.upper, 0]} rotation={[-e, 0, 0]}>
					<Part g={G.capsule(r * 0.92, D.fore - r * 0.6, low ? 8 : 12)} c={c} p={[0, -D.fore / 2, 0]} ink={r * 0.18} />
					{/* cuff */}
					<Part g={G.cyl(r * 0.98, r * 0.98, r * 0.5, low ? 8 : 14)} c={look.vest ? '#f2f2ee' : shade(c, 0.85)} p={[0, -D.fore + r * 0.35, 0]} ink={r * 0.12} />
					<group position={[0, -D.fore, 0]}>
						<Hand look={look} side={side} open={open} />
					</group>
				</group>
			</group>
		</group>
	);
};
const Leg: React.FC<{look: KidLook; leg: Rig['legs'][number]; side: 1 | -1}> = ({look, leg, side}) => {
	const D = dims(look);
	const low = useContext(LowCtx);
	const r = D.legR;
	return (
		<group position={[side * D.legX, 0, 0]} rotation={[leg.th, 0, side * leg.spread]}>
			<Part g={G.capsule(r, D.thigh - r * 0.5, low ? 8 : 12)} c={look.pants} p={[0, -D.thigh / 2, 0]} ink={r * 0.16} />
			<group position={[0, -D.thigh, 0]} rotation={[leg.kn, 0, 0]}>
				<Part g={G.capsule(r * 0.88, D.shin - r * 0.4, low ? 8 : 12)} c={look.pants} p={[0, -D.shin / 2, 0]} ink={r * 0.16} />
				<group position={[0, -D.shin, 0]} rotation={[leg.ft, 0, 0]}>
					<Part g={G.rbox(r * 1.75, D.foot * 0.95, D.foot * 2.85, D.foot * 0.38, 2)} c={look.shoes} p={[0, -D.foot * 0.48, D.foot * 0.6]} ink={r * 0.14} />
					<Part g={G.rbox(r * 1.85, D.foot * 0.32, D.foot * 2.95, D.foot * 0.14, 2)} c={look.soles ?? '#f4f4f0'} p={[0, -D.foot * 0.86, D.foot * 0.62]} ink={r * 0.12} />
				</group>
			</group>
		</group>
	);
};
const Torso: React.FC<{look: KidLook}> = ({look}) => {
	const D = dims(look);
	const low = useContext(LowCtx);
	const W = D.torsoW;
	const H = D.torso;
	const T = D.torsoD;
	return (
		<group>
			{/* puffy jacket */}
			<Part g={G.rbox(W, H * 0.98, T, Math.min(W, T) * 0.42, low ? 2 : 4)} c={look.top} p={[0, H * 0.5, 0]} ink={0.012} />
			{/* hem + collar */}
			<Part g={G.rbox(W * 1.03, H * 0.13, T * 1.04, T * 0.25, 2)} c={shade(look.top, 0.82)} p={[0, H * 0.06, 0]} ink={0.01} />
			<Part g={G.torus(D.headR * 0.42, D.headR * 0.13, Math.PI * 2, low ? 10 : 18)} c={look.collar ?? shade(look.top, 0.9)} p={[0, H * 0.98, 0]} r={[Math.PI / 2, 0, 0]} ink={0.008} />
			{look.stripe ? <Part g={G.box(W * 0.11, H * 0.86, 0.012)} c={look.stripe} p={[0, H * 0.5, T / 2 + 0.004]} ink={false} shadow={false} /> : null}
			{look.vest ? (
				<>
					{[0.3, 0.55].map((y, i) => (
						<Part key={i} g={G.rbox(W * 1.02, H * 0.06, T * 1.03, T * 0.3, 2)} c="#f2f4f0" p={[0, H * y, 0]} ink={0.006} />
					))}
					<Part g={G.box(W * 0.12, H * 0.9, 0.014)} c="#f2f4f0" p={[0, H * 0.5, T / 2 + 0.006]} ink={false} shadow={false} />
				</>
			) : null}
			{look.badges && !low
				? (
						[
							[-0.11, 0.74, '#d92b2b'],
							[-0.06, 0.66, '#2d5fd6'],
							[-0.13, 0.62, '#f0c419'],
							[-0.08, 0.81, '#e8e8e8'],
						] as [number, number, string][]
					).map(([x, y, c], i) => <Part key={i} g={G.cyl(0.02, 0.02, 0.01, 12)} c={c} p={[x, H * y, T / 2 + 0.012]} r={[Math.PI / 2, 0, 0]} ink={0.004} shadow={false} />)
				: null}
			{look.backpack ? (
				<>
					<Part g={G.rbox(W * 0.78, H * 0.78, 0.14, 0.05, 2)} c={look.backpack} p={[0, H * 0.52, -T / 2 - 0.065]} ink={0.011} />
					<Part g={G.rbox(W * 0.6, H * 0.3, 0.06, 0.025, 2)} c={shade(look.backpack, 0.85)} p={[0, H * 0.32, -T / 2 - 0.15]} ink={0.008} />
					{[1, -1].map((s) => (
						<Part key={s} g={G.rbox(0.04, 0.05, T * 0.7, 0.012, 1)} c={shade(look.backpack!, 0.8)} p={[s * W * 0.3, H * 0.96, -T * 0.12]} ink={0.005} shadow={false} />
					))}
				</>
			) : null}
			{look.hood ? <Part g={G.torus(D.headR * 0.62, D.headR * 0.2, Math.PI * 1.3, 16)} c={shade(look.top, 0.92)} p={[0, H * 0.98, -T * 0.2]} r={[Math.PI / 2 + 0.3, 0, Math.PI * 0.85]} ink={0.008} /> : null}
		</group>
	);
};

// ------------------------- the character -------------------------
export const Kid: React.FC<{look: KidLook; pose: KidPose; position: V3; scale?: number}> = ({look, pose, position, scale = 1}) => {
	const r = rigOf(look, pose);
	const D = r.D;
	const sh = pose.shiver ?? 0;
	const jx = sh ? Math.sin((pose.tearT ?? 0) * 40) * 0.004 * sh : 0;
	return (
		<group position={position} rotation={[0, pose.rotY ?? 0, 0]} scale={scale}>
			<group position={[jx, r.hipY, 0]}>
				<Leg look={look} leg={r.legs[0]} side={1} />
				<Leg look={look} leg={r.legs[1]} side={-1} />
				<group rotation={[r.L, 0, pose.sideLean ?? 0]}>
					<Torso look={look} />
					<Arm look={look} p={pose} side={1} />
					<Arm look={look} p={pose} side={-1} />
					<group position={[0, D.torso + D.neck, 0]} rotation={new THREE.Euler(pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headRoll ?? 0, 'YXZ')}>
						<Part g={G.cyl(D.headR * 0.36, D.headR * 0.42, D.neck * 2.4, 12)} c={look.skin} p={[0, 0, 0]} ink={0.006} />
						<group position={[0, D.headR * 0.98, 0]}>
							<Head look={look} p={pose} />
						</group>
					</group>
					{look.whistle ? (
						<group position={[0, D.torso * 0.86, D.torsoD / 2 + 0.02]}>
							<Part g={G.torus(0.09, 0.006, Math.PI, 12)} c="#d6262a" r={[0.2, 0, Math.PI]} p={[0, 0.07, -0.01]} ink={false} shadow={false} />
						</group>
					) : null}
				</group>
			</group>
		</group>
	);
};
