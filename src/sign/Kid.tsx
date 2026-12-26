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
	wrinkles?: boolean;
	bigEyes?: number; // eyeball scale (Stillwell's eyes fill her glasses)
	cap?: string;
	brows?: string;
	freckles?: boolean;
	blush?: boolean;
	buttons?: string; // cardigan buttons
	turtle?: boolean; // rolled turtleneck in the top colour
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
export const NoCastCtx = createContext(false);
export const LowCtx = createContext(false);

// ------------------------- proportions -------------------------
export const dims = (look: KidLook) => {
	const A = !!look.adult;
	// measured from the Grandma's Games cast picture: head ~1/5 of the height on a visible neck,
	// long wide puffy sweater, big shoulder balls, thick arms, big ball hands at the hem, thick straight legs
	return {
		thigh: A ? 0.37 : 0.29,
		shin: A ? 0.36 : 0.28,
		foot: A ? 0.072 : 0.066,
		legX: A ? 0.088 : 0.08,
		legR: A ? 0.056 : 0.051,
		torso: A ? 0.58 : 0.5,
		torsoW: A ? 0.38 : 0.35,
		torsoD: A ? 0.26 : 0.24,
		neck: A ? 0.05 : 0.06,
		neckR: A ? 0.038 : 0.035,
		headR: A ? 0.135 : 0.132,
		shoulderR: A ? 0.125 : 0.115,
		sw: A ? 0.205 : 0.19,
		shY: A ? 0.49 : 0.42,
		upper: A ? 0.25 : 0.21,
		fore: A ? 0.22 : 0.18,
		armR: A ? 0.062 : 0.056,
		hand: A ? 0.08 : 0.072,
	};
};
// head centre above the neck pivot (the pivot sits on top of the torso)
export const headOff = (D: ReturnType<typeof dims>) => D.neck + D.headR * 0.9;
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
	let h: V3 = [0, headOff(D), 0];
	h = rotX(h, p.headPitch ?? 0);
	h = rotY(h, p.headYaw ?? 0);
	return torsoToWorld(pos, p, r, scale, [h[0], D.torso + h[1], h[2]]);
};
export const eyePoint = (look: KidLook, pos: V3, p: KidPose, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	let h: V3 = [0, headOff(D) + D.headR * 0.1, D.headR * 1.05];
	h = rotX(h, p.headPitch ?? 0);
	h = rotY(h, p.headYaw ?? 0);
	return torsoToWorld(pos, p, r, scale, [h[0], D.torso + h[1], h[2]]);
};
export const shoulderWorld = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, scale = 1): V3 => {
	const r = rigOf(look, p);
	return torsoToWorld(pos, p, r, scale, [side * r.D.sw, r.D.shY, 0]);
};
// hand (wrist) world position from the arm angles: the inverse of armIK
export const handWorld = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.05, 0.1];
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
// every visible part = toon mesh + black ink hull. Characters get heavy ink like the long form.
type PartProps = {g: THREE.BufferGeometry; c: string; ink?: number | false; p?: V3; r?: V3; s?: V3 | number; shadow?: boolean; order?: THREE.EulerOrder; flat?: boolean; maxPx?: number};
export const Part: React.FC<PartProps> = ({g, c, ink: w = 0.011, p, r, s, shadow = true, order, flat, maxPx}) => {
	const hero = useContext(HeroCtx);
	const low = useContext(LowCtx);
	const nocast = useContext(NoCastCtx);
	const sc: V3 | undefined = s === undefined ? undefined : typeof s === 'number' ? [s, s, s] : s;
	return (
		<group position={p} rotation={r ? new THREE.Euler(r[0], r[1], r[2], order ?? 'XYZ') : undefined} scale={sc}>
			<mesh geometry={g} material={mat(c, {hero, flat})} castShadow={shadow && !low && !nocast} receiveShadow={!low} />
			{w ? <mesh geometry={g} material={ink(w * 1.9, low ? 2.2 : 3.6, low ? 6 : maxPx ?? 14, '#0c0c10')} /> : null}
		</group>
	);
};
export const shade = (c: string, k: number) => {
	const x = new THREE.Color(c);
	x.multiplyScalar(k);
	return '#' + x.getHexString();
};
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
// oval head like the old cast (taller than wide): sphere scaled [HX, HY, HZ]
export const HX = 0.9;
export const HY = 1.12;
export const HZ = 0.95;
// a crescent (smile) from x=-w..w: top edge sags s1, bottom edge sags s2; every point is wrapped onto
// the head surface (centred at height y0, lifted off it by `off`) so it never cuts into the face
const crescent = (w: number, s1: number, s2: number, R: number, y0: number, off: number) =>
	G.shape(`cr${w.toFixed(4)}|${s1.toFixed(4)}|${s2.toFixed(4)}|${R.toFixed(3)}|${y0.toFixed(4)}|${off.toFixed(4)}`, () => {
		const sh = new THREE.Shape();
		sh.moveTo(-w, 0);
		sh.quadraticCurveTo(0, -2 * s1, w, 0);
		sh.quadraticCurveTo(0, -2 * s2, -w, 0);
		const geo = new THREE.ShapeGeometry(sh, 32);
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const y = y0 + pos.getY(i);
			pos.setXYZ(i, x, y, surfZ(R, x, y) + off);
		}
		geo.computeVertexNormals();
		return geo;
	});
// z of a point on the head surface
const surfZ = (R: number, x: number, y: number) => HZ * R * Math.sqrt(Math.max(0, 1 - (x / (HX * R)) ** 2 - (y / (HY * R)) ** 2));

// ------------------------- face -------------------------
// big white eyeballs that stick out of the face, small black pupils, skin eyelids that roll down over them
const Eye: React.FC<{side: 1 | -1; R: number; skin: string; open: number; sq: number; pupil: [number, number]; es: number; brow: number; sp?: number}> = ({side, R, skin, open, sq, pupil, es, brow, sp = 1}) => {
	const low = useContext(LowCtx);
	const seg = low ? 14 : 26;
	// Part 3 size: eyeballs ~0.3 of the head radius, set high and close together
	// Grandma's Games size: eyeballs ~0.28 of the head radius, close together, just above the middle
	const er = R * 0.25 * es;
	const x = side * R * 0.29 * sp;
	const y = R * 0.1;
	const z = surfZ(R, x, y) - er * 0.55;
	// upper lid angle: -1.35 wide open .. 1.3 shut. Worried brows drop the lid a little; squeeze shuts hard
	// upper lid rim sits at elevation -lidA, lower lid rim at lowB; shut = both meet below centre (lash line)
	const shut = 1 - clamp01(open);
	const meet = -0.42 + 0.25 * sq;
	// wide open: the lid rolls fully back out of sight (plain white eyes, like the old videos)
	const lidA = lerp(-1.62 + 0.4 * Math.max(0, -brow), -meet, shut);
	const lowB = lerp(-1.5, meet, shut);
	const pdir: V3 = [pupil[0] * 0.42, pupil[1] * 0.42 + 0.02, 1];
	const pl = Math.hypot(...pdir);
	const pd: V3 = [pdir[0] / pl, pdir[1] / pl, pdir[2] / pl];
	const pr = er * 0.34;
	return (
		<group position={[x, y, z]}>
			<Part g={G.sphere(er, seg)} c="#fdfdfb" s={[1, 1.04, 0.9]} ink={R * 0.055} shadow={false} />
			{open > 0.12 ? (
				<>
					<Part g={G.sphere(pr, low ? 10 : 16)} c="#0d0e12" ink={false} p={[pd[0] * er * 0.9, pd[1] * er * 0.94, pd[2] * er * 0.81]} s={[1, 1.08, 0.45]} shadow={false} />
					{!low ? <Part g={G.sphere(pr * 0.3, 8)} c="#ffffff" ink={false} p={[pd[0] * er * 0.9 + pr * 0.35, pd[1] * er * 0.94 + pr * 0.4, pd[2] * er * 0.86]} shadow={false} /> : null}
				</>
			) : null}
			{/* upper lid: a skin dome that rolls over the eyeball; its open rim reads as the lash line */}
			<group rotation={[lidA, 0, side * 0.08]}>
				<Part g={G.cap(er * 1.07, seg, 0.5)} c={skin} s={[1.02, 1, 0.94]} ink={R * 0.045} shadow={false} />
				{/* lash line along the lid rim (front half) + three lashes when shut */}
				{shut > 0.12 || brow < -0.2 ? <Part g={G.torus(er * 1.07, R * 0.026, Math.PI, 20)} c="#1a1214" s={[1.02, 1, 0.94]} r={[Math.PI / 2, 0, 0]} ink={false} shadow={false} /> : null}
				{open < 0.3
					? [0.25, 0.5, 0.75].map((f, i) => {
							const th = Math.PI * (side > 0 ? f : 1 - f);
							return <Part key={i} g={G.capsule(R * 0.013, R * 0.06, 4)} c="#1a1214" ink={false} p={[Math.cos(th) * er * 1.12, -R * 0.025, Math.sin(th) * er * 1.02]} r={[1.2, 0, Math.cos(th) * -0.9]} shadow={false} />;
						})
					: null}
			</group>
			{shut > 0.02 ? (
				<group rotation={[Math.PI - lowB, 0, 0]}>
					<Part g={G.cap(er * 1.055, seg, 0.5)} c={skin} s={[1.02, 1, 0.93]} ink={R * 0.04} shadow={false} />
				</group>
			) : null}
			{sq > 0.3 ? (
				// screwed-shut crease lines at the outer corner
				<Part g={G.torus(er * 0.5, R * 0.018, Math.PI * 0.5, 10)} c={shade(skin, 0.6)} ink={false} p={[side * er * 0.95, -er * 0.1, er * 0.3]} r={[0, side * 0.9, side > 0 ? -Math.PI * 0.25 : Math.PI * 0.75]} shadow={false} />
			) : null}
		</group>
	);
};
const Mouth: React.FC<{R: number; p: KidPose; skin: string}> = ({R, p, skin}) => {
	const talk = clamp01(p.talk ?? 0);
	let m = p.mouth ?? 'line';
	if (talk > 0.08 && (m === 'line' || m === 'frown' || m === 'smile')) m = 'o';
	const y = -R * 0.5;
	const z = surfZ(R, 0, y) + R * 0.005;
	const dark = '#4a1418';
	const lip = shade(skin, 0.62);
	if (m === 'line') return <Part g={G.capsule(R * 0.022, R * 0.13, 6)} c={lip} ink={false} p={[0, y, z]} r={[0, 0, Math.PI / 2]} shadow={false} />;
	if (m === 'smile' || m === 'frown') {
		const up = m === 'smile';
		return <Part g={G.torus(R * 0.12, R * 0.024, Math.PI * 0.75, 14)} c={lip} ink={false} p={[0, y + (up ? R * 0.11 : -R * 0.07), z - R * 0.02]} r={[up ? 0.15 : -0.15, 0, up ? Math.PI + Math.PI * 0.125 : Math.PI * 0.125]} shadow={false} />;
	}
	if (m === 'grin') {
		// the Part 3 crossing-guard grin: a thin, wide crescent smile — dark red lips, a white band of
		// top teeth, a pink tongue when it opens (no cheek lines, no separate teeth)
		const op = clamp01(Math.max(talk, 0.15 * clamp01(p.grin ?? 1)));
		const w = R * (0.44 + 0.05 * clamp01(p.grin ?? 1));
		const s1 = R * 0.05;
		const s2 = s1 + R * (0.21 + 0.14 * op);
		const yy = y + R * 0.13;
		return (
			<group>
				<Part g={crescent(w, s1, s2, R, yy, R * 0.008)} c="#7a1f27" ink={false} shadow={false} />
				<Part g={crescent(w * 0.92, s1 * 0.96 + R * 0.008, s2 - R * 0.018, R, yy, R * 0.012)} c="#2e0a0e" ink={false} shadow={false} />
				<Part g={crescent(w * 0.88, s1 + R * 0.012, s1 + R * (0.12 + 0.03 * op), R, yy, R * 0.016)} c="#ffffff" ink={false} shadow={false} />
				{op > 0.35 ? <Part g={crescent(w * 0.5, s2 - R * (0.04 + 0.08 * op), s2 - R * 0.025, R, yy, R * 0.016)} c="#e0707e" ink={false} shadow={false} /> : null}
			</group>
		);
	}
	// 'o' (talking) or 'shout': dark open mouth with top teeth and tongue
	const sh = m === 'shout';
	const open = sh ? 0.8 + 0.2 * talk : 0.3 + 0.7 * talk;
	const w = sh ? R * 0.16 : R * 0.105;
	const h = (sh ? R * 0.18 : R * 0.11) * open;
	return (
		<group position={[0, y - h * 0.15, z - R * 0.045]} rotation={[0.3, 0, 0]}>
			<Part g={G.sphere(1, 16)} c={dark} s={[w, Math.max(R * 0.03, h), R * 0.07]} ink={R * 0.02} shadow={false} />
			{open > 0.4 ? <Part g={G.sphere(1, 12)} c="#fbf8f0" ink={false} s={[w * 0.72, h * 0.2, R * 0.03]} p={[0, h * 0.74, R * 0.045]} shadow={false} /> : null}
			<Part g={G.sphere(1, 12)} c="#d9606c" ink={false} s={[w * 0.62, h * 0.38, R * 0.035]} p={[0, -h * 0.5, R * 0.04]} shadow={false} />
		</group>
	);
};
// smooth helmet hair with a clean fringe line (Part 3 look) + per-style extras
const Hair: React.FC<{look: KidLook; R: number}> = ({look, R}) => {
	const low = useContext(LowCtx);
	const seg = low ? 16 : 32;
	const c = look.hair;
	const c2 = shade(c, 0.88);
	const st = look.hairStyle;
	const W = R * 0.06;
	// tilted hemisphere: fringe at the front (elevation a), nape at the back (-a), ear level at the sides
	const helmet = (a: number, r = 1.07) => <Part g={G.cap(R * r, seg, 0.5)} c={c} r={[-a, 0, 0]} p={[0, R * 0.02, -R * 0.02]} s={[1.02, 1.04, 0.99]} ink={W} />;
	if (st === 'spiky' || st === 'short')
		return (
			<group>
				{helmet(0.46)}
				{/* a little top knot at the crown */}
				<Part g={G.sphere(R * 0.2, 16)} c={c} p={[0, R * 1.02, -R * 0.42]} ink={W * 0.8} />
				{st === 'spiky'
					? [-0.35, 0, 0.35].map((x, i) => <Part key={i} g={G.sphere(R * 0.2, 12)} c={c2} p={[x * R, R * 0.66, R * 0.74]} s={[1.3, 0.55, 0.6]} r={[0.5, 0, 0]} ink={W * 0.6} />)
					: null}
			</group>
		);
	if (st === 'buzz') return helmet(0.56, 1.045);
	if (st === 'bob')
		return (
			<group>
				{helmet(0.48)}
				{/* bob sides down to the jaw */}
				{[1, -1].map((sd) => (
					<Part key={sd} g={G.sphere(R * 0.46, 18)} c={c} p={[sd * R * 0.9, -R * 0.2, -R * 0.12]} s={[0.42, 1.05, 0.95]} ink={W * 0.85} />
				))}
				<Part g={G.sphere(R * 1.0, seg)} c={c} p={[0, -R * 0.12, -R * 0.4]} s={[1.05, 0.95, 0.75]} ink={W} />
			</group>
		);
	if (st === 'long')
		return (
			<group>
				{helmet(0.46)}
				{/* a ponytail from a bun at the back of the crown, hanging down the back */}
				<Part g={G.sphere(R * 0.3, 18)} c={c} p={[0, R * 0.78, -R * 0.78]} ink={W * 0.85} />
				<Part g={G.capsule(R * 0.26, R * 0.9, 12)} c={c2} p={[0, R * 0.05, -R * 1.04]} r={[0.12, 0, 0]} s={[1.25, 1, 0.55]} ink={W * 0.85} />
			</group>
		);
	if (st === 'bun' || st === 'oldbun') {
		const old = st === 'oldbun';
		return (
			<group>
				{helmet(old ? 0.56 : 0.46)}
				<Part g={G.sphere(R * (old ? 0.36 : 0.34), 20)} c={old ? c : c} p={old ? [0, R * 1.18, -R * 0.12] : [0, R * 1.05, -R * 0.42]} ink={W * 0.9} />
				{old ? <Part g={G.torus(R * 0.26, R * 0.045, Math.PI * 2, 18)} c={c2} p={[0, R * 1.0, -R * 0.1]} r={[Math.PI / 2, 0, 0]} ink={false} /> : null}
			</group>
		);
	}
	if (st === 'curly' || st === 'puffs') {
		const pts: V3[] = [];
		for (let i = 0; i < 12; i++) {
			const a = (i / 12) * Math.PI * 2;
			if (Math.sin(a) > 0.55) continue;
			pts.push([Math.cos(a) * R * 0.82, R * 0.55, Math.sin(a) * R * 0.82 - R * 0.06]);
		}
		pts.push([0, R * 0.98, 0], [R * 0.42, R * 0.88, R * 0.25], [-R * 0.42, R * 0.88, R * 0.25], [0, R * 0.85, -R * 0.45]);
		return (
			<group>
				{helmet(0.48)}
				{pts.map((q, i) => (
					<Part key={i} g={G.sphere(R * 0.27, low ? 8 : 13)} c={i % 3 ? c : c2} p={q} ink={W * 0.7} />
				))}
				{st === 'puffs' ? [1, -1].map((sd) => <Part key={sd} g={G.sphere(R * 0.4, 16)} c={c} p={[sd * R * 0.98, R * 0.65, -R * 0.15]} ink={W} />) : null}
			</group>
		);
	}
	if (st === 'cap') {
		const cc = look.cap ?? '#3c6fd1';
		return (
			<group>
				{helmet(0.45)}
				<Part g={G.cap(R * 1.1, seg, 0.5)} c={cc} r={[-0.25, 0, 0]} p={[0, R * 0.08, 0]} ink={W} />
				<Part g={G.cyl(R * 0.78, R * 0.78, R * 0.07, 18)} c={shade(cc, 0.85)} p={[0, R * 0.42, R * 0.82]} r={[0.25, 0, 0]} s={[1, 1, 0.72]} ink={W * 0.8} />
			</group>
		);
	}
	return helmet(0.46);
};
const Head: React.FC<{look: KidLook; p: KidPose}> = ({look, p}) => {
	const low = useContext(LowCtx);
	const D = dims(look);
	const R = D.headR;
	const seg = low ? 16 : 32;
	const open = 1 - clamp01(p.blink ?? 0);
	const sq = clamp01(p.squeeze ?? 0);
	const es = (p.eyeScale ?? 1) * (look.bigEyes ?? 1);
	const pu = p.pupil ?? [0, 0];
	const brow = p.brow ?? 0;
	const bc = look.brows ?? shade(look.old ? '#9a9aa4' : look.hair, 0.78);
	const tears = clamp01(p.tears ?? 0);
	const skin = look.skin;
	return (
		<group>
			<Part g={G.sphere(R, seg)} c={skin} s={[HX, HY, HZ]} ink={R * 0.075} />
			{/* ears */}
			{[1, -1].map((sd) => (
				<group key={'e' + sd}>
					<Part g={G.sphere(R * 0.22, 12)} c={skin} p={[sd * R * HX * 0.97, -R * 0.08, -R * 0.04]} s={[0.5, 1, 0.78]} ink={R * 0.04} />
					<Part g={G.sphere(R * 0.11, 10)} c={shade(skin, 0.82)} p={[sd * R * HX * 1.05, -R * 0.08, -R * 0.02]} s={[0.4, 1, 0.7]} ink={false} shadow={false} />
				</group>
			))}
			{/* big round nose */}
			<Part g={G.sphere(R * 0.11, 16)} c={mix(skin, '#f08a7a', 0.08)} p={[0, -R * 0.2, surfZ(R, 0, -R * 0.2) - R * 0.01 + R * (look.glasses ? 0.04 : 0)]} s={[1, 0.95, 0.6]} ink={R * 0.018} shadow={false} />
			<Eye side={1} R={R} skin={skin} open={open} sq={sq} pupil={pu} es={es} brow={brow} sp={look.bigEyes ? 1.42 : 1} />
			<Eye side={-1} R={R} skin={skin} open={open} sq={sq} pupil={pu} es={es} brow={brow} sp={look.bigEyes ? 1.42 : 1} />
			{/* thick brows above the eyeballs: inner ends lift when worried, drop when angry */}
			{[1, -1].map((sd) => {
				const bx = sd * R * 0.3;
				const by = R * (0.5 + 0.05 * Math.max(0, brow) - 0.06 * sq);
				return <Part key={'b' + sd} g={G.capsule(R * 0.042, R * 0.24, 8)} c={bc} ink={R * 0.015} p={[bx, by, surfZ(R, bx, by) + R * 0.1]} r={[-0.35, 0, Math.PI / 2 - sd * 0.32 * brow + sd * 0.25 * sq - sd * 0.08]} shadow={false} />;
			})}
			<Mouth R={R} p={p} skin={skin} />
			{look.blush && !low
				? [1, -1].map((sd) => <Part key={'c' + sd} g={G.sphere(R * 0.14, 12)} c={mix(skin, '#ff7d8a', 0.35)} ink={false} p={[sd * R * 0.56, -R * 0.3, surfZ(R, sd * R * 0.56, -R * 0.3) - R * 0.02]} s={[1, 0.65, 0.35]} shadow={false} />)
				: null}
			{look.wrinkles && !low ? (
				<>
					{[1, -1].map((sd) => (
						<Part key={'w' + sd} g={G.torus(R * 0.15, R * 0.013, Math.PI * 0.55, 10)} c={shade(skin, 0.72)} ink={false} p={[sd * R * 0.5, -R * 0.42, surfZ(R, sd * R * 0.5, -R * 0.42) - R * 0.01]} r={[0, sd * 0.5, sd > 0 ? -0.5 : Math.PI + 0.5 - Math.PI * 0.55]} shadow={false} />
					))}
					{[0.72, 0.8].map((yy, i) => (
						<Part key={'f' + i} g={G.torus(R * 0.32, R * 0.01, Math.PI * 0.4, 12)} c={shade(skin, 0.78)} ink={false} p={[0, R * (yy - 0.42), surfZ(R, 0, R * yy) - R * 0.3]} r={[-0.5, 0, Math.PI * 0.3]} shadow={false} />
					))}
				</>
			) : null}
			{look.freckles && !low
				? [-1, 1].map((sd) => [0, 1, 2, 3].map((j) => {
						const fx = sd * R * (0.36 + (j % 2) * 0.1 + j * 0.03);
						const fy = -R * (0.22 + (j % 2) * 0.06);
						return <Part key={`${sd}${j}`} g={G.sphere(R * 0.024, 6)} c={shade(skin, 0.7)} ink={false} p={[fx, fy, surfZ(R, fx, fy) + R * 0.004]} shadow={false} />;
					}))
				: null}
			{look.glasses ? (
				<group>
					{[1, -1].map((sd) => {
						const gx = sd * R * 0.3 * (look.bigEyes ? 1.38 : 1);
						const gy = R * 0.11;
						return <Part key={sd} g={G.torus(R * (look.bigEyes ? 0.38 : 0.34 * es), R * (look.bigEyes ? 0.05 : 0.032), Math.PI * 2, 32)} c={look.glasses!} p={[gx, gy, surfZ(R, gx, gy) + R * 0.05]} ink={look.bigEyes ? false : R * 0.03} shadow={false} />;
					})}
				</group>
			) : null}
			{tears > 0.01 && !low
				? [1, -1].map((sd) => {
						const tt = ((p.tearT ?? 0) * 0.6 + (sd > 0 ? 0 : 0.45)) % 1;
						const tx = sd * R * 0.42;
						const ty = -R * (0.18 + tt * 0.5);
						return <Part key={'t' + sd} g={G.sphere(R * 0.075, 10)} c="#bfe6ff" ink={R * 0.02} p={[tx, ty, surfZ(R, tx, ty) + R * 0.02]} s={[0.8 * tears, 1.25 * tears, 0.6]} shadow={false} />;
					})
				: null}
			<group scale={[HX * 1.02, HY * 0.97, HZ * 1.02]}>
				<Hair look={look} R={R} />
			</group>
		</group>
	);
};
// a plain ball hand, like the Grandma's Games / Part 3 cast (no fingers)
const Hand: React.FC<{look: KidLook; side: 1 | -1; open: number}> = ({look}) => {
	const low = useContext(LowCtx);
	const D = dims(look);
	const h = D.hand;
	const c = look.gloves ?? look.skin;
	return <Part g={G.sphere(h, low ? 12 : 22)} c={c} p={[0, -h * 0.85, 0]} ink={h * 0.09} />;
};
const Arm: React.FC<{look: KidLook; p: KidPose; side: 1 | -1}> = ({look, p, side}) => {
	const D = dims(look);
	const low = useContext(LowCtx);
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.05, 0.1];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.15;
	const tw = (side > 0 ? p.twistL : p.twistR) ?? 0;
	const open = (side > 0 ? p.openL : p.openR) ?? 0.35;
	const c = look.top;
	const r = D.armR;
	const W = 0.014;
	return (
		<group position={[side * D.sw, D.shY, 0]} rotation={new THREE.Euler(-arm[0], 0, side * arm[1], 'ZYX')}>
			<group rotation={[0, tw, 0]}>
				<Part g={G.sphere(r * 1.3, low ? 10 : 18)} c={c} p={[0, -r * 0.4, 0]} ink={W} />
				<Part g={G.capsule(r, D.upper - r * 0.6, low ? 8 : 14)} c={c} p={[0, -D.upper / 2, 0]} ink={W} />
				<group position={[0, -D.upper, 0]} rotation={[-e, 0, 0]}>
					<Part g={G.sphere(r * 1.02, low ? 8 : 14)} c={c} ink={false} />
					<Part g={G.capsule(r * 0.95, D.fore - r * 0.9, low ? 8 : 14)} c={c} p={[0, -D.fore / 2 + r * 0.05, 0]} ink={W} />
					{/* cuff */}
					<Part g={G.cyl(r * 1.0, r * 0.98, r * 0.55, low ? 8 : 16)} c={look.vest ? '#f2f2ee' : shade(c, 0.86)} p={[0, -D.fore + r * 0.3, 0]} ink={W * 0.8} />
					<group position={[0, -D.fore + r * 0.05, 0]}>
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
	const W = 0.012;
	return (
		<group position={[side * D.legX, 0, 0]} rotation={[leg.th, 0, side * leg.spread]}>
			<Part g={G.capsule(r, D.thigh - r * 0.4, low ? 8 : 20)} c={look.pants} p={[0, -D.thigh / 2, 0]} ink={W} />
			<group position={[0, -D.thigh, 0]} rotation={[leg.kn, 0, 0]}>
				<Part g={G.sphere(r * 0.98, low ? 8 : 12)} c={look.pants} ink={false} />
				<Part g={G.capsule(r * 0.92, D.shin - r * 0.35, low ? 8 : 20)} c={look.pants} p={[0, -D.shin / 2, 0]} ink={W} />
				<Part g={G.cyl(r * 0.98, r * 1.02, r * 0.5, 14)} c={shade(look.pants, 0.84)} p={[0, -D.shin + r * 0.45, 0]} ink={W * 0.7} />
				<group position={[0, -D.shin, 0]} rotation={[leg.ft, 0, 0]}>
					{/* round sneaker + white sole */}
					<Part g={G.sphere(D.foot, 20)} c={look.shoes} p={[0, -D.foot * 0.35, D.foot * 0.75]} s={[(r * 2.25) / D.foot, 0.7, 1.55]} ink={W} />
					<Part g={G.rbox(r * 2.6, D.foot * 0.32, D.foot * 3.0, D.foot * 0.15, 2)} c={look.soles ?? '#f4f4f0'} p={[0, -D.foot * 0.86, D.foot * 0.7]} ink={W * 0.8} />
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
	const top = look.top;
	const I = 0.016;
	return (
		<group>
			{/* puffy sweater / jacket: rounded body + huge round shoulder pads */}
			<Part g={G.rbox(W, H * 0.96, T, Math.min(W, T) * 0.47, low ? 2 : 5)} c={top} p={[0, H * 0.5, 0]} ink={I} />
			{[1, -1].map((sd) => (
				<Part key={sd} g={G.sphere(D.shoulderR, low ? 12 : 22)} c={top} p={[sd * (W / 2 - D.shoulderR * 0.18), D.shY + D.shoulderR * 0.05, 0]} s={[1, 0.98, 1.05]} ink={I} />
			))}
			{/* hem band */}
			<Part g={G.rbox(W * 1.02, H * 0.12, T * 1.03, Math.min(W, T) * 0.3, 2)} c={shade(top, 0.84)} p={[0, H * 0.06, 0]} ink={I * 0.8} />
			{/* collar: white t-shirt ring or a rolled turtleneck */}
			<Part g={G.torus(D.neckR * 1.75, D.neckR * (look.turtle ? 0.95 : 0.65), Math.PI * 2, low ? 10 : 20)} c={look.turtle ? shade(top, 0.95) : look.collar ?? '#f4f2ec'} p={[0, H * 0.97, 0]} r={[Math.PI / 2, 0, 0]} ink={I * 0.7} />
			{look.stripe ? <Part g={G.box(W * 0.16, H * 0.84, 0.014)} c={look.stripe} p={[0, H * 0.5, T / 2 + 0.003]} ink={false} shadow={false} /> : null}
			{look.buttons
				? [0.3, 0.48, 0.66, 0.84].map((y, i) => <Part key={'bt' + i} g={G.sphere(0.014, 8)} c={look.buttons!} p={[W * 0.08, H * y, T / 2 + 0.01]} s={[1, 1, 0.5]} ink={0.004} shadow={false} />)
				: null}
			{look.vest ? (
				<>
					{/* wide grey-white reflective bands, like the Part 3 safety jacket */}
					{[0.22, 0.5].map((y, i) => (
						<Part key={i} g={G.rbox(W * 1.05, H * 0.1, T * 1.06, T * 0.35, 3)} c="#e4e6e3" p={[0, H * y, 0]} ink={0.008} />
					))}
					<Part g={G.box(W * 0.17, H * 0.9, 0.016)} c="#eceeea" p={[0, H * 0.5, T / 2 + 0.006]} ink={false} shadow={false} />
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
					).map(([x, y, cc], i) => <Part key={i} g={G.cyl(0.022, 0.022, 0.01, 14)} c={cc} p={[x, H * y, T / 2 + 0.014]} r={[Math.PI / 2, 0, 0]} ink={0.005} shadow={false} />)
				: null}
			{look.backpack ? (
				<>
					<Part g={G.rbox(W * 0.8, H * 0.8, 0.16, 0.06, 3)} c={look.backpack} p={[0, H * 0.52, -T / 2 - 0.07]} ink={I} />
					<Part g={G.rbox(W * 0.62, H * 0.32, 0.07, 0.03, 2)} c={shade(look.backpack, 0.86)} p={[0, H * 0.32, -T / 2 - 0.16]} ink={0.01} />
				</>
			) : null}
			{look.hood ? <Part g={G.torus(D.headR * 0.6, D.headR * 0.22, Math.PI * 1.3, 18)} c={shade(top, 0.92)} p={[0, H * 0.97, -T * 0.22]} r={[Math.PI / 2 + 0.3, 0, Math.PI * 0.85]} ink={0.01} /> : null}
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
				<Part g={G.rbox(D.torsoW * 0.86, 0.12, D.torsoD * 0.82, D.torsoD * 0.3, 4)} c={look.pants} p={[0, -0.03, 0]} r={[r.L * 0.5, 0, 0]} ink={0.012} />
				<group rotation={[r.L, 0, pose.sideLean ?? 0]}>
					<Torso look={look} />
					<Arm look={look} p={pose} side={1} />
					<Arm look={look} p={pose} side={-1} />
					<group position={[0, D.torso, 0]} rotation={new THREE.Euler(pose.headPitch ?? 0, pose.headYaw ?? 0, pose.headRoll ?? 0, 'YXZ')}>
						{/* long neck */}
						<Part g={G.cyl(D.neckR, D.neckR * 1.08, D.neck + D.headR * 0.5, 14)} c={look.skin} p={[0, (D.neck + D.headR * 0.5) / 2 - 0.01, 0]} ink={0.008} />
						<group position={[0, headOff(D), 0]}>
							<NoCastCtx.Provider value>
								<Head look={look} p={pose} />
							</NoCastCtx.Provider>
						</group>
					</group>
					{look.whistle ? (
						<group position={[0, D.torso * 0.86, D.torsoD / 2 + 0.02]}>
							<Part g={G.torus(0.09, 0.005, Math.PI, 12)} c="#9aa0a6" r={[0.2, 0, Math.PI]} p={[0, 0.07, -0.01]} ink={false} shadow={false} />
						</group>
					) : null}
				</group>
			</group>
		</group>
	);
};
