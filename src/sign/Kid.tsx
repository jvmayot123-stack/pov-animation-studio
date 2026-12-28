import React, {createContext, useContext} from 'react';
import * as THREE from 'three';
import {G, ink, mat} from './toon';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
		eyeK?: number; // overall eye size for a film's cast (default 1)
	iris?: string; // human eyes: a coloured iris + pupil + catchlight, lids resting over the top of the iris
	tie?: string; // hair tie / scrunchie colour
	cap?: string;
	brows?: string;
	freckles?: boolean;
	blush?: boolean;
	buttons?: string; // cardigan buttons
	turtle?: boolean; // rolled turtleneck in the top colour
	raincoat?: boolean; // glossy rain jacket: longer flared hem, wooden toggles, funnel collar
	hoodUp?: boolean; // hood worn over the head (in the top colour), open around the face
		drips?: boolean; // water keeps dripping off the hood and hem (uses pose.tearT as the clock)
	noHands?: boolean; // empty sleeves (a one-frame horror beat)
	noHead?: boolean; // POV: the body without the head and neck (the lens is where the eyes would be)
	drowned?: boolean; // the reflection version: no face at all, wet hair hanging over it
};
export type KidPose = {
	rotY?: number;
	walkPh?: number;
	stride?: number;
	crouch?: number;
	kneel?: number;
	sit?: number; // sitting back on the heels (knees on the floor in front, shins flat behind)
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
	gripL?: number; // radius (m) of something held: the fingers and thumb wrap round it
	gripR?: number;
	aimL?: HandAim; // turn the hand toward world directions (fingers f, palm normal n), blended by k
	aimR?: HandAim;
	rollL?: number; // forearm roll: + turns the palm backward / down (pronation)
	rollR?: number;
	fingersL?: (number | undefined)[]; // per-finger open override [thumb, index, middle, ring, pinky]
	fingersR?: (number | undefined)[];
	armSwing?: boolean;
	blink?: number; // 1 = shut
	squeeze?: number; // eyes screwed shut (fear)
	brow?: number; // 1 worried, -1 angry
	eyeScale?: number;
	pupil?: [number, number];
	mouth?: 'line' | 'o' | 'smile' | 'frown' | 'shout' | 'grin';
	talk?: number;
	vowel?: number; // mouth shape while talking: 0 round (oo, o) .. 1 wide (ee, s)
	grin?: number;
	tears?: number;
	tearT?: number;
	shiver?: number;
		dip?: number; // on all fours: chest lower so straight arms reach the ground
		twist?: number; // shoulders turned against the hips (follow the head), feet stay planted
	bench?: number; // sitting on a seat (thighs level, shins down); the hip is at shin height above the feet
};
export type HandAim = {f: V3; n: V3; k: number};
export const HeroCtx = createContext(false);
export const NoCastCtx = createContext(false);
export const LowCtx = createContext(false);

// ------------------------- proportions -------------------------
export const dims = (look: KidLook) => {
	// measured on the Grandma's Games cast picture (Noah and Mom), in head widths (HW = 0.277 m for a kid):
	// height 5.2 HW, torso 1.5 HW wide and 1.8 HW tall, shoulder balls 0.6 HW across just outside the torso,
	// hip block 1.16 HW wide under the hem, legs 0.44 HW wide with a 0.15 HW gap, shoes as wide as the legs,
	// arms 0.38 HW thick hanging just outside the torso, hands 0.45 HW, neck 0.36 HW wide.
	// Adults are the same body scaled up (Mom is Noah x1.15).
	const k = look.adult ? 1.15 : 1;
	return {
		thigh: 0.32 * k,
		shin: 0.25 * k,
		foot: 0.066 * k,
		legX: 0.07 * k,
		legR: 0.049 * k,
		torso: 0.5 * k,
		torsoW: 0.352 * k,
		torsoD: 0.22 * k,
		neck: 0.06 * k,
		neckR: 0.044 * k,
		headR: 0.11 * k,
		shoulderR: 0.073 * k,
		sw: 0.22 * k,
		shY: 0.42 * k,
		upper: 0.21 * k,
		fore: 0.18 * k,
		armR: 0.044 * k,
		hand: 0.053 * k,
	};
};
// head centre above the neck pivot (the pivot sits on top of the torso)
export const headOff = (D: ReturnType<typeof dims>) => D.neck + D.headR * 0.9;
export type Rig = {
	D: ReturnType<typeof dims>;
	hipY: number;
	L: number; // total torso pitch
	legs: {th: number; kn: number; ft: number; spread: number}[]; // [left, right]
		tw: number; // torso twist against the hips: walk counter-twist + pose.twist
	twW: number; // the walking part only (the head counter-turns it to stay facing forward)
	sx: number; // torso weight shift over the standing leg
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
		const si = clamp01(p.sit ?? 0);
	const be = clamp01(p.bench ?? 0);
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
		// sitting on the heels: thighs forward and down to the knees, shins flat on the floor behind
				th = lerp(th, -1.0, si);
		k = lerp(k, 2.62, si);
		// on a seat: thighs forward and level (a little apart), shins straight down
		th = lerp(th, -1.5, be);
		k = lerp(k, 1.45 + (i === 0 ? 0.06 : -0.04), be);
		// heel strike (toe up) when the leg lands in front, toe-off (heel up) as it pushes off behind
				const free = (1 - cr) * (1 - kn) * (1 - fo) * (1 - si) * (1 - be);
		const roll = st * free * (-0.2 * Math.max(0, Math.sin(phi)) + 0.3 * Math.max(0, -Math.sin(phi + 0.5)));
				return {th, kn: k, ft: lerp(lerp(-(th + k) * (1 - fo) + fo * 0.9 + roll, 0.1, si), 0.05, be), spread: 0};
	});
	// walking: the hip rides on whichever leg reaches lowest, so the standing foot stays on the ground
	// (lowest when the legs are spread at heel strike, highest at mid-stance)
	let reach = 0;
	for (let i = 0; i < 2; i++) {
		const phi = ph + (i === 0 ? 0 : Math.PI);
		const th = -0.42 * st * Math.sin(phi);
		const k = st * (0.18 + 0.62 * Math.max(0, Math.cos(phi + 0.6)));
		reach = Math.max(reach, D.thigh * Math.cos(th) + D.shin * Math.cos(th + k));
	}
	const drop = st > 0 ? D.thigh + D.shin - reach : 0;
	let hipY = stand - drop - cr * (D.thigh * 0.78);
	hipY = lerp(hipY, D.thigh + 0.07, Math.max(kn, 0));
	hipY = lerp(hipY, D.thigh + 0.075, fo);
		hipY = lerp(hipY, D.thigh * Math.cos(1.0) + D.legR * 1.05, si);
	hipY = lerp(hipY, D.shin * Math.cos(0.05) + D.foot, be);
	const L = (p.lean ?? 0) + cr * 0.35;
	const free = (1 - cr) * (1 - kn) * (1 - fo) * (1 - si) * (1 - be);
	return {D, hipY, L: lerp(L, 1.32, fo) + (p.dip ?? 0) * fo, legs, tw: 0.075 * st * Math.sin(ph) * free + (p.twist ?? 0), twW: 0.075 * st * Math.sin(ph) * free, sx: -0.011 * st * Math.cos(ph) * free};
};
// world position of a point given in torso space (origin = hip pivot)
const torsoToWorld = (pos: V3, p: KidPose, r: Rig, scale: number, q: V3): V3 => {
	const a = rotX(rotY(q, r.tw), r.L);
	const local: V3 = [(a[0] + r.sx) * scale, (a[1] + r.hipY) * scale, a[2] * scale];
	const w = rotY(local, p.rotY ?? 0);
	return [pos[0] + w[0], pos[1] + w[1], pos[2] + w[2]];
};
export const headCenter = (look: KidLook, pos: V3, p: KidPose, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	// head rotates about its base (YXZ: yaw, then pitch)
	let h: V3 = [0, headOff(D), 0];
	h = rotX(h, p.headPitch ?? 0);
	h = rotY(h, (p.headYaw ?? 0) - 0.8 * r.twW);
	return torsoToWorld(pos, p, r, scale, [h[0], D.torso + h[1], h[2]]);
};
export const eyePoint = (look: KidLook, pos: V3, p: KidPose, scale = 1): V3 => {
	const r = rigOf(look, p);
	const D = r.D;
	let h: V3 = [0, headOff(D) + D.headR * 0.1, D.headR * 1.05];
	h = rotX(h, p.headPitch ?? 0);
	h = rotY(h, (p.headYaw ?? 0) - 0.8 * r.twW);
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
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.04, 0.05];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.28;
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
	q = [q[0] - r.sx, q[1] - r.hipY, q[2]];
	q = rotX(q, -r.L);
	q = rotY(q, -r.tw);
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
type PartProps = {g: THREE.BufferGeometry; c: string; ink?: number | false; p?: V3; r?: V3; q?: THREE.Quaternion; s?: V3 | number; shadow?: boolean; order?: THREE.EulerOrder; flat?: boolean; minPx?: number; maxPx?: number; sheen?: boolean};
export const Part: React.FC<PartProps> = ({g, c, ink: w = 0.011, p, r, q, s, shadow = true, order, flat, minPx, maxPx, sheen}) => {
	const hero = useContext(HeroCtx);
	const low = useContext(LowCtx);
	const nocast = useContext(NoCastCtx);
	const sc: V3 | undefined = s === undefined ? undefined : typeof s === 'number' ? [s, s, s] : s;
	return (
		<group position={p} rotation={r && !q ? new THREE.Euler(r[0], r[1], r[2], order ?? 'XYZ') : undefined} quaternion={q} scale={sc}>
			<mesh geometry={g} material={mat(c, {hero, flat, sheen})} castShadow={shadow && !low && !nocast} receiveShadow={!low} />
			{w ? <mesh geometry={g} material={ink(w * 1.9, low ? Math.min(2.2, minPx ?? 2.2) : minPx ?? 3.6, low ? Math.min(6, maxPx ?? 6) : maxPx ?? 14, '#0c0c10')} /> : null}
		</group>
	);
};
export const shade = (c: string, k: number) => {
	const x = new THREE.Color(c);
	x.multiplyScalar(k);
	return '#' + x.getHexString();
};
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
// Grandma's Games head: as wide as it is tall, widest at the cheeks, a broad round chin
export const HX = 0.9;
export const HY = 1.05;
export const HZ = 0.95;
const CHIN = 0.95; // lower half a little flatter
// width factor by normalised height (1 at the crown, ~1.07 at the cheeks and jaw)
const cheekW = (yn: number) => {
	const t = clamp01((-yn - 0.15) / 0.85);
	return 1 - 0.07 * t * t * (3 - 2 * t);
};
const yNorm = (R: number, y: number) => (y >= 0 ? y / (HY * R) : y / (HY * CHIN * R));
const headGeo = (R: number, seg: number) =>
	G.shape(`head${R.toFixed(4)}|${seg}`, () => {
		const geo = new THREE.SphereGeometry(R, seg, Math.round(seg * 0.75));
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const yn = pos.getY(i) / R;
			const w = cheekW(yn);
			pos.setXYZ(i, pos.getX(i) * HX * w, pos.getY(i) * HY * (yn < 0 ? CHIN : 1), pos.getZ(i) * HZ * w);
		}
		geo.computeVertexNormals();
		// weld the normals along the seam and at the poles so shading and ink stay smooth
		const nor = geo.attributes.normal;
		const acc = new Map<string, [number, number, number, number[]]>();
		for (let i = 0; i < pos.count; i++) {
			const k = `${pos.getX(i).toFixed(5)}|${pos.getY(i).toFixed(5)}|${pos.getZ(i).toFixed(5)}`;
			const a = acc.get(k) ?? [0, 0, 0, []];
			a[0] += nor.getX(i);
			a[1] += nor.getY(i);
			a[2] += nor.getZ(i);
			a[3].push(i);
			acc.set(k, a);
		}
		acc.forEach(([x, y, z, ids]) => {
			const l = Math.hypot(x, y, z) || 1;
			ids.forEach((i) => nor.setXYZ(i, x / l, y / l, z / l));
		});
		return geo;
	});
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
const surfZ = (R: number, x: number, y: number) => {
	const yn = yNorm(R, y);
	const w = cheekW(yn);
	return HZ * w * R * Math.sqrt(Math.max(0, 1 - (x / (HX * w * R)) ** 2 - yn ** 2));
};

// ------------------------- face -------------------------
// big white eyeballs that stick out of the face, small black pupils, skin eyelids that roll down over them
const Eye: React.FC<{side: 1 | -1; R: number; skin: string; open: number; sq: number; pupil: [number, number]; es: number; brow: number; ex: number; ey: number; pupilK: number; inset: number; ring?: boolean; iris?: string; wide?: number}> = ({side, R, skin, open, sq, pupil, es, brow, ex, ey, pupilK, inset, ring, iris, wide = 0}) => {
	const low = useContext(LowCtx);
	const seg = low ? 14 : 26;
	// Part 3 size: eyeballs ~0.3 of the head radius, set high and close together
	// Grandma's Games size: eyeballs ~0.28 of the head radius, close together, just above the middle
	const er = R * 0.32 * es;
	const x = side * R * ex;
	const y = R * ey;
	const z = surfZ(R, x, y) - er * inset;
	// upper lid angle: -1.35 wide open .. 1.3 shut. Worried brows drop the lid a little; squeeze shuts hard
	// upper lid rim sits at elevation -lidA, lower lid rim at lowB; shut = both meet below centre (lash line)
	const shut = 1 - clamp01(open);
	const meet = -0.42 + 0.25 * sq;
	// wide open: the lid rolls fully back out of sight (plain white eyes, like the old videos)
		// human eyes: the upper lid rests over the top of the iris and lifts to show white above it when scared;
	// angry brows press it down; the lower lid sits just under the iris
	const restA = iris ? -0.5 - 0.62 * wide + 0.3 * Math.max(0, -brow) + 0.08 * Math.max(0, brow) : -1.62 + 0.4 * Math.max(0, -brow);
	const lidA = lerp(restA, -meet, shut);
	const lowB = lerp(iris ? -0.92 - 0.25 * wide : -1.5, meet, shut);
	// turn the eyeball to follow the curve of the head, so it sits evenly in the face (its outer edge
	// no longer sinks under the skin and leaves a stray dark outline arc beside the eye)
	const zs = surfZ(R, x, y);
	const ry = Math.atan2(x / (HX * HX), zs / (HZ * HZ)) * 0.8;
	const rx = -Math.atan2(y / (HY * HY), zs / (HZ * HZ)) * 0.5;
	const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)).invert();
	const pv = new THREE.Vector3(pupil[0] * 0.42, pupil[1] * 0.42 + 0.02, 1).normalize().applyQuaternion(q);
	const pd: V3 = [pv.x, pv.y, pv.z];
	const pr = er * pupilK;
	return (
		<group position={[x, y, z]} rotation={[rx, ry, 0]}>
			<Part g={G.sphere(er, seg)} c={iris ? '#f7f4ef' : '#ffffff'} s={[1, 1.04, 0.9]} ink={ring || iris ? false : R * 0.05} shadow={false} />
			{/* kids: a clean outline ring hugging the front of the eyeball (a back-face hull leaked out as a loose
			    dark crescent beside the eye where the face curves away) */}
			{ring && !iris ? <Part g={G.torus(er * 0.985, R * 0.022, Math.PI * 2, low ? 24 : 44)} c="#0c0c10" flat p={[0, 0, er * 0.9 * 0.17]} s={[1, 1.04, 1]} ink={false} shadow={false} /> : null}
			{open > 0.12 ? (
				<>
										{iris ? (() => {
						// the eyeball surface point the eye looks through, and how far it is from the centre
						const sp = new THREE.Vector3(pd[0], pd[1] * 1.04, pd[2] * 0.9);
						const rr = sp.length();
						const qn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), sp.normalize());
						// thin domes that follow the eyeball: dark limbal ring, iris, pupil; then a wet catchlight
						const dome = (r: number, top: number, c: string, flat = false, key = '') => {
							const z0 = 0.9 * Math.sqrt(Math.max(0, 1 - r * r)) - 0.004;
							return <Part key={key} g={G.sphere(er * r, low ? 14 : 24)} c={c} flat={flat} ink={false} p={[0, 0, er * z0]} s={[1, 1, (top - z0) / r]} shadow={false} />;
						};
						return (
							<group quaternion={qn}>
								<group position={[0, 0, (rr - 0.9) * er]}>
									{dome(0.5, 0.906, shade(iris, 0.5), true, 'lr')}
									{dome(0.41, 0.915, iris, false, 'ir')}
									{dome(0.2, 0.926, '#07070a', true, 'pu')}
									<Part g={G.circle(er * 0.085, 10)} c="#ffffff" flat ink={false} p={[-er * 0.16, er * 0.18, er * 0.93]} shadow={false} />
									<Part g={G.circle(er * 0.038, 8)} c="#ffffff" flat ink={false} p={[er * 0.13, -er * 0.14, er * 0.925]} shadow={false} />
								</group>
							</group>
						);
					})() : (
						<Part g={G.sphere(pr, low ? 10 : 16)} c="#0d0e12" ink={false} p={[pd[0] * er * 0.9, pd[1] * er * 0.94, pd[2] * er * 0.81]} s={[1, 1.08, 0.45]} shadow={false} />
					)}
				</>
			) : null}
			{/* upper lid: a skin dome that rolls over the eyeball; its open rim reads as the lash line */}
			<group rotation={[lidA, 0, side * 0.08]} visible={lidA > -1.5}>
				{/* rolled back inside the head when the eye is wide open: no outline then (it poked out beside the eye) */}
				<Part g={G.cap(er * 1.07, seg, 0.5)} c={skin} s={[1.02, 1, 0.94]} ink={lidA > -1.15 ? R * 0.045 : false} shadow={false} />
				{/* lash line along the lid rim (front half) + three lashes when shut */}
								{shut > 0.12 || brow < -0.2 || iris ? <Part g={G.torus(er * 1.07, R * (iris ? 0.03 : 0.026), Math.PI, 20)} c="#1a1214" s={[1.02, 1, 0.94]} r={[Math.PI / 2, 0, 0]} ink={false} shadow={false} /> : null}
				{open < 0.3
					? [0.25, 0.5, 0.75].map((f, i) => {
							const th = Math.PI * (side > 0 ? f : 1 - f);
							return <Part key={i} g={G.capsule(R * 0.013, R * 0.06, 4)} c="#1a1214" ink={false} p={[Math.cos(th) * er * 1.12, -R * 0.025, Math.sin(th) * er * 1.02]} r={[1.2, 0, Math.cos(th) * -0.9]} shadow={false} />;
						})
					: null}
			</group>
						{shut > 0.02 || iris ? (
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
const Mouth: React.FC<{R: number; p: KidPose; skin: string; my: number}> = ({R, p, skin, my}) => {
	const talk = clamp01(p.talk ?? 0);
	let m = p.mouth ?? 'line';
	if (talk > 0.06 && (m === 'line' || m === 'frown' || m === 'smile')) m = 'o';
	const y = R * my;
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
		const w = R * (0.4 + 0.04 * clamp01(p.grin ?? 1));
		const s1 = R * 0.05;
		const s2 = s1 + R * (0.15 + 0.13 * op);
		const yy = y + R * 0.13;
		return (
			<group>
				<Part g={crescent(w, s1, s2, R, yy, R * 0.008)} c="#7a1f27" ink={false} shadow={false} />
				<Part g={crescent(w * 0.92, s1 * 0.96 + R * 0.008, s2 - R * 0.018, R, yy, R * 0.012)} c="#2e0a0e" ink={false} shadow={false} />
				<Part g={crescent(w * 0.78, s1 + R * 0.014, s1 + R * (0.048 + 0.02 * op), R, yy, R * 0.016)} c="#f6f3ea" ink={false} shadow={false} />
				{op > 0.35 ? <Part g={crescent(w * 0.5, s2 - R * (0.04 + 0.08 * op), s2 - R * 0.025, R, yy, R * 0.016)} c="#e0707e" ink={false} shadow={false} /> : null}
			</group>
		);
	}
	// 'o' (talking) or 'shout': dark open mouth with top teeth and tongue
	const sh = m === 'shout';
	const vw = clamp01(p.vowel ?? 0.5);
	// the jaw opens with the voice's loudness; bright sounds (ee, s) stretch the mouth wide and flat,
	// dark ones (oo, o) make it round and tall
	// closed (talk 0) = lips together, a thin dark line as wide as the resting mouth; every syllable drops
	// the jaw. Shouting opens wider and taller, but still closes between words.
	const open = sh ? 0.18 + 0.82 * talk : talk;
	const w = sh ? R * (0.11 + 0.05 * vw + 0.02 * open) : R * (0.075 + 0.045 * vw + 0.012 * open * vw);
	const h = Math.max(R * 0.02, (sh ? R * 0.19 : R * 0.14 * (1.18 - 0.34 * vw)) * open);
	return (
		<group position={[0, y - h * 0.15, z - R * 0.045]} rotation={[0.3, 0, 0]}>
			<Part g={G.sphere(1, 16)} c={dark} s={[w, h, R * 0.07]} ink={R * 0.02} shadow={false} />
			{open > 0.45 ? <Part g={G.sphere(1, 12)} c="#f6f3ea" ink={false} s={[w * 0.5, h * 0.12, R * 0.02]} p={[0, h * 0.8, R * 0.04]} shadow={false} /> : null}
			{open > 0.2 ? <Part g={G.sphere(1, 12)} c="#d9606c" ink={false} s={[w * 0.55, h * 0.3, R * 0.03]} p={[0, -h * 0.55, R * 0.04]} shadow={false} /> : null}
		</group>
	);
};
// hair cap: the crown of a sphere down to an edge whose elevation changes around the head
// (ef at the front, es at the sides, eb at the back), so the fringe, temples and nape are separate
const hairCap = (r: number, seg: number, ef: number, es: number, eb: number) =>
	G.shape(`hc2${r.toFixed(4)}|${seg}|${ef.toFixed(3)}|${es.toFixed(3)}|${eb.toFixed(3)}`, () => {
		const c1 = (ef - eb) / 2;
		const c0 = ((ef + eb) / 2 + es) / 2;
		const c2 = ((ef + eb) / 2 - es) / 2;
		const geo = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.6), 0, Math.PI * 2, 0, Math.PI / 2);
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const y = pos.getY(i);
			const z = pos.getZ(i);
			const az = Math.atan2(x, z); // 0 = front
			const edge = c0 + c1 * Math.cos(az) + c2 * Math.cos(2 * az);
			const v = 1 - Math.asin(Math.min(1, Math.max(-1, y))) / (Math.PI / 2); // 0 crown .. 1 equator
			const el = Math.PI / 2 - v * (Math.PI / 2 - edge);
			// the last strip rolls inward and tucks into the head: no gap between hair and skin at the
			// temples (through that gap the shell's inside outline showed as stray dark strands by the eyes)
			const tq = Math.min(1, Math.max(0, (v - 0.8) / 0.2));
			const rr = r * (1 - 0.11 * tq * tq * (3 - 2 * tq));
			const hr = Math.cos(el);
			const hl = Math.hypot(x, z) || 1;
			pos.setXYZ(i, (x / hl) * hr * rr, Math.sin(el) * rr, (z / hl) * hr * rr);
		}
		const nor = geo.attributes.normal;
		for (let i = 0; i < pos.count; i++) {
			const l = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)) || 1;
			nor.setXYZ(i, pos.getX(i) / l, pos.getY(i) / l, pos.getZ(i) / l);
		}
		return geo;
	});
// the lowest front edge for a helmet so the fringe line sits just above the kids' eyeballs (eye outline
// included) all along their top arc, instead of cutting through them. Pure numbers, memoised.
const KID_EX = 0.36;
const KID_EY = 0.27;
// kids' eyeball size vs the old cast: a bit smaller, like the old videos (they sit further out of the face now)
export const KID_EYE = 0.86;
const fcMemo = new Map<string, number>();
const fringeClear = (a: number, side: number, r: number) => {
	const key = `${a}|${side}|${r}`;
	const hit = fcMemo.get(key);
	if (hit !== undefined) return hit;
	const es = 1.04 * KID_EYE;
	const er = 0.32 * es;
	const m = 0.045;
	const edgeY = (ef: number, x: number) => {
		const eb = -0.5;
		const c1 = (ef - eb) / 2;
		const c0 = ((ef + eb) / 2 + side) / 2;
		const c2 = ((ef + eb) / 2 - side) / 2;
		const xl = x / (HX * 1.03 * 1.02);
		let el = ef;
		for (let k = 0; k < 4; k++) {
			const rr = r * Math.cos(el) * 1.02;
			const az = Math.asin(Math.min(1, xl / rr));
			el = c0 + c1 * Math.cos(az) + c2 * Math.cos(2 * az);
		}
		return (0.02 + 1.04 * r * Math.sin(el)) * HY * 0.98;
	};
	const ok = (ef: number) => {
		for (let i = 0; i <= 24; i++) {
			const x = KID_EX - er * 0.95 + (i / 24) * er * 1.9;
			const u = (x - KID_EX) / er;
			const ye = KID_EY + er * 1.04 * Math.sqrt(Math.max(0, 1 - u * u));
			if (edgeY(ef, x) < ye + m) return false;
		}
		return true;
	};
	let out = a;
	while (!ok(out) && out < a + 0.6) out += 0.01;
	out = Math.round(out * 1000) / 1000;
	fcMemo.set(key, out);
	return out;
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
	const helmet = (a: number, r = 1.07, side?: number) => {
		const sd = side ?? a * 0.62 + 0.06;
		const a2 = look.bigEyes ? a : fringeClear(a, sd, r);
		return <Part g={hairCap(R * r, seg, a2, sd, -0.5)} c={c} p={[0, R * 0.02, -R * 0.02]} s={[1.02, 1.04, 0.99]} ink={W} />;
	};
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
				{helmet(0.48, 1.07, 0.05)}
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
				{helmet(0.46, 1.07, 0.12)}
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
				{/* worn pushed back, the brim up above the eyes (they sit high on these faces): from above, when he sits on
				    the floor and Sam stands, the brim used to cover them */}
				<Part g={G.cap(R * 1.1, seg, 0.5)} c={cc} r={[-0.48, 0, 0]} p={[0, R * 0.12, -R * 0.03]} ink={W} />
				<Part g={G.cyl(R * 0.74, R * 0.74, R * 0.07, 18)} c={shade(cc, 0.85)} p={[0, R * 0.66, R * 0.92]} r={[-0.28, 0, 0]} s={[1, 1, 0.58]} ink={W * 0.8} />
			</group>
		);
	}
	return helmet(0.46);
};
// a bar from a to b (capsule along its local y)
const barBetween = (a: V3, b: V3) => {
	const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
	const len = d.length();
	const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
	const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
	return {p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as V3, len, r: [e.x, e.y, e.z] as V3};
};
// glasses: two rims floating just in front of the eyeballs (never cutting through them), a bridge,
// clear lenses with a shine, hinges and arms back to the tops of the ears. The rims only meet at the bridge.
const Glasses: React.FC<{c: string; R: number; ex: number; ey: number; es: number; inset: number; earX: number; earY: number; big: boolean}> = ({c, R, ex, ey, es, inset, earX, earY, big}) => {
	const low = useContext(LowCtx);
	const er = R * 0.32 * es;
	const gy = R * ey;
	const tube = R * (big ? 0.036 : 0.03);
	const rimR = Math.min(er * 1.08, R * ex - tube * 0.95);
	const yaw = 0.14;
	const inkW = R * 0.016;
	const zOf = (gx: number) => surfZ(R, gx, gy) - er * inset + er * 0.9 * 0.86;
	return (
		<group>
			{[1, -1].map((sd) => {
				const gx = sd * R * ex;
				const rz = zOf(gx);
				const outer: V3 = [gx + sd * rimR * Math.cos(yaw), gy + R * 0.03, rz - rimR * Math.sin(yaw) - R * 0.01];
				const ear: V3 = [sd * (earX + R * 0.08), earY + R * 0.17, -R * 0.06];
				const arm = barBetween(outer, ear);
				return (
					<group key={sd}>
						<group position={[gx, gy, rz]} rotation={[0, sd * yaw, 0]}>
							<Part g={G.torus(rimR, tube, Math.PI * 2, low ? 20 : 40)} c={c} ink={inkW} shadow={false} />
							{!low ? (
								<>
									<mesh geometry={G.circle(rimR - tube * 0.5, 32)} position={[0, 0, -R * 0.004]} material={mat('#e6f4ff', {flat: true, opacity: 0.16})} />
									<mesh geometry={G.plane(rimR * 0.22, rimR * 0.95)} position={[-sd * rimR * 0.28, rimR * 0.18, R * 0.002]} rotation={[0, 0, sd * 0.6]} material={mat('#ffffff', {flat: true, opacity: 0.42})} />
								</>
							) : null}
						</group>
						{/* hinge + arm to the ear */}
						<Part g={G.rbox(tube * 1.6, tube * 2.2, tube * 2.4, tube * 0.5, 2)} c={c} p={outer} ink={inkW * 0.8} shadow={false} />
						<Part g={G.capsule(tube * 0.62, Math.max(0.001, arm.len - tube * 1.2), 8)} c={c} p={arm.p} r={arm.r} ink={inkW * 0.7} shadow={false} />
					</group>
				);
			})}
			{/* bridge over the nose */}
			<Part g={G.torus(R * 0.07, tube * 0.75, Math.PI, 12)} c={c} p={[0, gy + rimR * 0.18, zOf(R * ex) + R * 0.012]} ink={inkW * 0.8} shadow={false} />
		</group>
	);
};
const Head: React.FC<{look: KidLook; p: KidPose}> = ({look, p}) => {
	const low = useContext(LowCtx);
	const D = dims(look);
	const R = D.headR;
	const seg = low ? 16 : 32;
	const open = 1 - clamp01(p.blink ?? 0);
	const sq = clamp01(p.squeeze ?? 0);
		// human eyes don't balloon with fear: the lids open up instead
	const es = (look.iris ? 1 : p.eyeScale ?? 1) * (look.bigEyes ?? 1) * (look.bigEyes ? 1 : KID_EYE) * (look.eyeK ?? 1);
	const wide = clamp01(((p.eyeScale ?? 1) - 1) / 0.12);
	const pu = p.pupil ?? [0, 0];
	const brow = p.brow ?? 0;
	const bc = look.brows ?? shade(look.old ? '#9a9aa4' : look.hair, 0.78);
	const tears = clamp01(p.tears ?? 0);
	const skin = look.skin;
	// Part 3 face layout. Kids: big eyes high up at the fringe, almost touching, a small chin under the
	// mouth. Ms. Stillwell: eyes in the middle of the face, glasses rings overlapping, a thin grin low down
	const S = !!look.bigEyes;
	const ex = S ? 0.35 : 0.36;
	const ey = S ? 0.1 : 0.27;
	const noseY = R * (S ? -0.17 : -0.15);
	const earY = R * (S ? 0.0 : -0.04);
	const earX = R * HX * cheekW(yNorm(R, earY));
	const face = !look.drowned;
	return (
		<group>
			<Part g={headGeo(R, low ? 20 : 40)} c={skin} ink={R * 0.075} />
			{/* ears */}
			{[1, -1].map((sd) => (
				<group key={'e' + sd}>
					<Part g={G.sphere(R * 0.19, 16)} c={skin} p={[sd * (earX + R * 0.01), earY, -R * 0.05]} s={[0.55, 1, 0.75]} r={[0, sd * 0.35, 0]} ink={R * 0.04} />
					<Part g={G.sphere(R * 0.1, 10)} c={shade(skin, 0.82)} p={[sd * (earX + R * 0.055), earY, -R * 0.02]} s={[0.4, 1, 0.7]} ink={false} shadow={false} />
				</group>
			))}
			{face ? (<>
			{/* big round nose */}
			<Part g={G.sphere(R * 0.12, 18)} c={mix(skin, '#f08a7a', 0.06)} p={[0, noseY, surfZ(R, 0, noseY) - R * 0.03 + R * (look.glasses ? 0.04 : 0)]} s={[1, 0.95, 0.55]} ink={R * 0.012} shadow={false} />
			<Eye side={1} R={R} skin={skin} open={open} sq={sq} pupil={pu} es={es} brow={brow} ex={ex} ey={ey} pupilK={S ? 0.27 : 0.34} inset={S ? 0.55 : 0.06} ring={!S} iris={look.iris} wide={wide} />
			<Eye side={-1} R={R} skin={skin} open={open} sq={sq} pupil={pu} es={es} brow={brow} ex={ex} ey={ey} pupilK={S ? 0.27 : 0.34} inset={S ? 0.55 : 0.06} ring={!S} iris={look.iris} wide={wide} />
			{/* thick brows above the eyeballs: inner ends lift when worried, drop when angry */}
			{[1, -1].map((sd) => {
				const bx = sd * R * ex;
				const by = R * (ey + (S ? 0.4 : 0.47 - 0.333 * (1 - KID_EYE * (look.eyeK ?? 1))) + 0.05 * Math.max(0, brow) - 0.06 * sq);
				return <Part key={'b' + sd} g={G.capsule(R * 0.042, R * 0.24, 8)} c={bc} ink={S ? false : R * 0.015} flat={S} p={[bx, by, surfZ(R, bx, by) + R * (S ? 0.1 : 0.15)]} r={[-0.35, 0, Math.PI / 2 - sd * 0.32 * brow + sd * 0.25 * sq - sd * 0.08]} shadow={false} />;
			})}
			<Mouth R={R} p={p} skin={skin} my={S ? -0.49 : -0.44} />
			</>) : (
				// no face: smooth skin with long wet strands hanging down over it
				[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((k, i) => {
					const x = k * R * 0.12;
					const yTop = R * 0.62;
					const len = R * (1.25 + 0.12 * Math.abs(Math.sin(i * 2.3)));
					return <Part key={'ws' + i} g={G.capsule(R * 0.055, len, 8)} c={shade(look.hair, 0.8)} ink={R * 0.012} p={[x * 1.05, yTop - len / 2, surfZ(R, x, R * 0.1) + R * 0.07]} r={[0.12, 0, k * 0.035]} shadow={false} />;
				})
			)}
			{face && look.blush && !low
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
			{face && look.freckles && !low
				? [-1, 1].map((sd) => [0, 1, 2, 3].map((j) => {
						const fx = sd * R * (0.36 + (j % 2) * 0.1 + j * 0.03);
						const fy = -R * (0.22 + (j % 2) * 0.06);
						return <Part key={`${sd}${j}`} g={G.sphere(R * 0.024, 6)} c={shade(skin, 0.7)} ink={false} p={[fx, fy, surfZ(R, fx, fy) + R * 0.004]} shadow={false} />;
					}))
				: null}
			{face && look.glasses ? <Glasses c={look.glasses} R={R} ex={ex} ey={ey} es={es} inset={S ? 0.55 : 0.06} earX={earX} earY={earY} big={S} /> : null}
			{face && tears > 0.01 && !low
				? [1, -1].map((sd) => {
						const tt = ((p.tearT ?? 0) * 0.6 + (sd > 0 ? 0 : 0.45)) % 1;
						const tx = sd * R * 0.42;
						const ty = -R * (0.18 + tt * 0.5);
						return <Part key={'t' + sd} g={G.sphere(R * 0.075, 10)} c="#bfe6ff" ink={R * 0.02} p={[tx, ty, surfZ(R, tx, ty) + R * 0.02]} s={[0.8 * tears, 1.25 * tears, 0.6]} shadow={false} />;
					})
				: null}
			<group scale={[HX * 1.03, HY * 0.98, HZ * 1.04]}>
				<Hair look={look} R={R} />
				{look.hoodUp ? (
					<group position={[0, R * 0.06, -R * 0.06]}>
						{/* hood worn up: outer shell, darker lining, a thick hem round the face and two drawstrings */}
						<Part g={hoodGeo(R * 1.3, 0.98, false)} c={look.top} ink={R * 0.05} sheen={look.raincoat} />
						<Part g={hoodGeo(R * 1.27, 0.98, true)} c={shade(look.top, 0.7)} ink={false} shadow={false} />
						<Part g={G.torus(R * 1.3 * Math.sin(0.98), R * 0.085, Math.PI * 2, low ? 18 : 40)} c={shade(look.top, 0.93)} p={[0, 0, R * 1.3 * Math.cos(0.98)]} ink={R * 0.03} sheen={look.raincoat} />
						{!low
							? [1, -1].map((sd) => (
									<group key={'ds' + sd} position={[sd * R * 0.42, -R * 0.82, R * 0.78]}>
										<Part g={G.capsule(R * 0.022, R * 0.42, 6)} c="#f4f1e8" p={[0, -R * 0.2, 0]} ink={false} shadow={false} />
										<Part g={G.sphere(R * 0.05, 10)} c="#3a2a1e" p={[0, -R * 0.45, 0]} ink={R * 0.01} shadow={false} />
									</group>
								))
							: null}
					</group>
				) : null}
			</group>
		</group>
	);
};
// ------------------------- hands: palm, four fingers and a thumb -------------------------
// Sized from the body (k = 1 kid, 1.15 adult) so every hand fits its sleeve: the palm is as wide as the
// cuff, the middle finger a little shorter than the palm, fingers chubby like the rest of the cartoon.
// Hand space: origin at the wrist, fingers point -y, the thumb is on the +z side, the palm faces -side*x
// (toward the body when the arm hangs), the back of the hand faces +side*x.
export const handDims = (look: KidLook) => {
	const k = (look.adult ? 1.15 : 1) * 1.12;
	const ad = look.adult ? 1 : 0;
	const gl = look.gloves ? 1 : 0;
	return {
		k,
		pw: 0.07 * k, // palm width across the knuckles
		pt: 0.029 * k * (1 + 0.06 * gl), // palm thickness
		pl: 0.058 * k * (1 + 0.05 * ad), // wrist to knuckles
		y0: 0.006 * k, // top of the palm (just inside the cuff)
		fr: 0.0092 * k * (1 - 0.05 * ad + 0.07 * gl), // finger radius
		fl: [0.047, 0.053, 0.049, 0.038].map((x) => x * k * (1 + 0.07 * ad)), // index .. pinky, knuckle to last joint
		tr: 0.0106 * k * (1 - 0.04 * ad + 0.07 * gl), // thumb radius
		tl: [0.022, 0.021, 0.018].map((x) => x * k * (1 + 0.05 * ad)), // thumb: base bone, first and last joint
	};
};
type HDims = ReturnType<typeof handDims>;
const SEG = [0.46, 0.31, 0.23];
const KZ = [0.375, 0.125, -0.125, -0.375];
const KY = [0.955, 0.985, 0.96, 0.9];
const SPREAD = [-0.13, -0.03, 0.07, 0.18];
const A_OPEN = [0.06, 0.08, 0.05];
const A_REL = [0.42, 0.62, 0.36];
const A_FIST = [1.5, 1.75, 1.05];
type HV = [number, number, number];
const hadd = (a: HV, b: HV, k = 1): HV => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const hnorm = (a: HV): HV => {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
const hdot = (a: HV, b: HV) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const hcross = (a: HV, b: HV): HV => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// bend direction d toward the pad side (-b) by th, keeping the frame orthonormal
const bend = (d: HV, b: HV, th: number): [HV, HV] => {
	const c = Math.cos(th);
	const s = Math.sin(th);
	return [
		[d[0] * c - b[0] * s, d[1] * c - b[1] * s, d[2] * c - b[2] * s],
		[b[0] * c + d[0] * s, b[1] * c + d[1] * s, b[2] * c + d[2] * s],
	];
};
// finger joint angles [knuckle, middle, tip]: open 1 / relaxed 0.4 / fist 0, or wrapped round a held object
const fingerAngles = (o: number, j: number, grip: number, H: HDims): number[] => {
	const cas = j / 3; // the pinky curls a little more than the index (natural cascade)
	const rel = A_REL.map((a, i) => a + cas * [0.1, 0.12, 0.06][i]);
	const opn = A_OPEN.map((a, i) => a + cas * [0.04, 0.05, 0.02][i]);
	if (grip > 0) {
		// each bone is a chord of a circle round the object
		const Rc = grip + H.fr * 1.05;
		const al = SEG.map((f) => 2 * Math.asin(Math.min(1, (f * H.fl[j]) / (2 * Rc))));
		const g = [al[0] / 2 + 0.1, (al[0] + al[1]) / 2, (al[1] + al[2]) / 2];
		return o <= 0.4 ? g : g.map((a, i) => lerp(a, opn[i], (o - 0.4) / 0.6));
	}
	if (o >= 0.4) return rel.map((a, i) => lerp(a, opn[i], (o - 0.4) / 0.6));
	return A_FIST.map((a, i) => lerp(a, rel[i], o / 0.4));
};
type HSeg = {a: HV; b: HV; r: number; f: number}; // f: finger 0 thumb .. 4 pinky
type HNail = {p: HV; d: HV; b: HV; s: HV};
// the whole hand pose in hand space
export const handShape = (look: KidLook, p: KidPose, side: 1 | -1) => {
	const H = handDims(look);
	const o0 = clamp01((side > 0 ? p.openL : p.openR) ?? 0.35);
	const grip = (side > 0 ? p.gripL : p.gripR) ?? 0;
	const fo = (side > 0 ? p.fingersL : p.fingersR) ?? [];
	const sx = -side; // the palm faces sx * x
	const segs: HSeg[] = [];
	const nails: HNail[] = [];
	for (let j = 0; j < 4; j++) {
		const o = clamp01(fo[j + 1] ?? o0);
		const ang = fingerAngles(o, j, grip, H);
		const phi = SPREAD[j] * (0.3 + 0.7 * clamp01((o - 0.4) / 0.6)) * (grip > 0 ? 0.3 : 1);
		let pt: HV = [sx * H.pt * 0.06, H.y0 - H.pl * KY[j], H.pw * KZ[j] * 0.98];
		let d: HV = [0, -Math.cos(phi), -Math.sin(phi)];
		let b: HV = [-sx, 0, 0];
		const r0 = H.fr * [1.0, 1.04, 1.0, 0.9][j];
		for (let k = 0; k < 3; k++) {
			[d, b] = bend(d, b, ang[k]);
			const L = SEG[k] * H.fl[j];
			const q = hadd(pt, d, L);
			const r = r0 * [1, 0.95, 0.9][k];
			segs.push({a: pt, b: q, r, f: j + 1});
			if (k === 2) nails.push({p: hadd(hadd(pt, d, L * 0.66), b, r * 0.8), d, b, s: [r * 0.78, L * 0.5 + r * 0.25, r * 0.32]});
			pt = q;
		}
	}
	// the thumb: base orientation and two joint bends per state
	const ot = clamp01(fo[0] ?? o0);
	type TS = {d: HV; b: HV; f: [number, number]};
	const T_OPEN: TS = {d: [sx * 0.12, -0.6, 0.79], b: [-sx * 0.5, 0, 0.86], f: [0.04, 0.06]};
	const T_REL: TS = {d: [sx * 0.36, -0.84, 0.36], b: [-sx * 0.3, 0, 0.95], f: [0.15, 0.22]};
	const T_FIST: TS = {d: [sx * 0.72, -0.55, -0.42], b: [sx * 0.8, 0, 0.6], f: [0.28, 0.42]};
	const T_GRIP: TS = {d: [sx * 0.72, -0.62, -0.16], b: [sx * 0.55, 0, 0.83], f: [0.22, 0.32]};
	const lo = grip > 0 ? T_GRIP : T_FIST;
	const mixT = (a: TS, c: TS, u: number): TS => ({d: [lerp(a.d[0], c.d[0], u), lerp(a.d[1], c.d[1], u), lerp(a.d[2], c.d[2], u)], b: [lerp(a.b[0], c.b[0], u), lerp(a.b[1], c.b[1], u), lerp(a.b[2], c.b[2], u)], f: [lerp(a.f[0], c.f[0], u), lerp(a.f[1], c.f[1], u)]});
	const ts = ot >= 0.4 ? mixT(T_REL, T_OPEN, (ot - 0.4) / 0.6) : mixT(lo, T_REL, ot / 0.4);
	let d = hnorm(ts.d);
	let b = hnorm(hadd(ts.b, d, -hdot(ts.b, d)));
	let pt: HV = [sx * H.pt * 0.18, H.y0 - H.pl * 0.32, H.pw * 0.34];
	const base = pt;
	for (let k = 0; k < 3; k++) {
		if (k > 0) [d, b] = bend(d, b, ts.f[k - 1]);
		const L = H.tl[k];
		const q = hadd(pt, d, L);
		const r = H.tr * [1.1, 1, 0.93][k];
		segs.push({a: pt, b: q, r, f: 0});
		if (k === 2) nails.push({p: hadd(hadd(pt, d, L * 0.62), b, r * 0.8), d, b, s: [r * 0.78, L * 0.44 + r * 0.25, r * 0.3]});
		pt = q;
	}
	return {H, segs, nails, thumbBase: base, sx};
};
// where a held object sits in hand space (centre of the curled fingers; the grip axis is hand z)
export const gripLocal = (look: KidLook, p: KidPose, side: 1 | -1): V3 => {
	const H = handDims(look);
	const grip = ((side > 0 ? p.gripL : p.gripR) ?? 0) || 0.012;
	const sx = -side;
	const ky = H.y0 - H.pl * 0.97;
	return [sx * (H.pt * 0.06 + grip + H.fr * 1.05), ky + 0.1 * grip, 0.002];
};
const Y_UP = new THREE.Vector3(0, 1, 0);
// world rotation of the forearm frame at the wrist (same chain as the scene graph)
const forearmQ = (look: KidLook, p: KidPose, side: 1 | -1, r: Rig) => {
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.04, 0.05];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.28;
	const tw = (side > 0 ? p.twistL : p.twistR) ?? 0;
	const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.rotY ?? 0, 0));
	q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r.L, r.tw, p.sideLean ?? 0, 'XYZ')));
	q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-arm[0], 0, side * arm[1], 'ZYX')));
	q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, tw, 0)));
	q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-e, 0, 0)));
	return q;
};
// the hand's rotation inside the forearm: roll, then an optional aim at world directions
const handLocalQ = (look: KidLook, p: KidPose, side: 1 | -1, r: Rig) => {
	const roll = (side > 0 ? p.rollL : p.rollR) ?? 0;
	const q = new THREE.Quaternion().setFromAxisAngle(Y_UP, -side * roll);
	const aim = side > 0 ? p.aimL : p.aimR;
	if (aim && aim.k > 0.001) {
		const f = hnorm(aim.f as HV);
		const n = hnorm(hadd(aim.n as HV, f, -hdot(aim.n as HV, f)));
		// hand basis in world: x = -side*n, y = -f, z = x cross y
		const X = new THREE.Vector3(-side * n[0], -side * n[1], -side * n[2]);
		const Y = new THREE.Vector3(-f[0], -f[1], -f[2]);
		const Z = new THREE.Vector3().crossVectors(X, Y);
		const w = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
				const loc = forearmQ(look, p, side, r).invert().multiply(w);
		q.slerp(loc, clamp01(aim.k));
	}
	// a real wrist only bends so far: keep the twist (the forearm turns), limit the bend
	const sw = swingOf(q);
	const ang = 2 * Math.acos(Math.min(1, Math.abs(sw.w)));
	if (ang > WRIST_MAX) {
		const tw = sw.clone().invert().multiply(q);
		return new THREE.Quaternion().slerp(sw, WRIST_MAX / ang).multiply(tw);
	}
	return q;
};
const WRIST_MAX = 1.0;
// the bend part of a hand turn (the rest is a twist round the forearm, y)
const swingOf = (q: THREE.Quaternion) => {
	const tw = new THREE.Quaternion(0, q.y, 0, q.w);
	if (tw.lengthSq() < 1e-10) tw.set(0, 0, 0, 1);
	else tw.normalize();
	return q.clone().multiply(tw.invert());
};
// a point given in hand space -> world (matches the rendered hand exactly)
export const handPoint = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, local: V3, scale = 1): V3 => {
	const r = rigOf(look, p);
	const wr = handWorld(look, pos, p, side, scale);
	const fq = forearmQ(look, p, side, r);
	const hq = fq.clone().multiply(handLocalQ(look, p, side, r));
	const off = new THREE.Vector3(0, r.D.armR * 0.05, 0).applyQuaternion(fq);
	const v = new THREE.Vector3(local[0], local[1], local[2]).applyQuaternion(hq);
	return [wr[0] + (off.x + v.x) * scale, wr[1] + (off.y + v.y) * scale, wr[2] + (off.z + v.z) * scale];
};
// world rotation of the hand (for props held in it)
export const handQuat = (look: KidLook, p: KidPose, side: 1 | -1) => {
	const r = rigOf(look, p);
	return forearmQ(look, p, side, r).multiply(handLocalQ(look, p, side, r));
};
export const gripWorld = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, scale = 1): V3 => handPoint(look, pos, p, side, gripLocal(look, p, side), scale);
// tapered palm: narrower and a touch thicker at the wrist
const palmGeo = (H: HDims) =>
	G.shape(`palm${H.pw.toFixed(4)}|${H.pt.toFixed(4)}|${H.pl.toFixed(4)}`, () => {
		const geo = new RoundedBoxGeometry(H.pt, H.pl, H.pw, 3, Math.min(H.pt * 0.46, H.pw * 0.2));
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const yn = clamp01(pos.getY(i) / H.pl + 0.5); // 0 knuckles .. 1 wrist
			pos.setX(i, pos.getX(i) * lerp(0.9, 1.06, yn));
			pos.setZ(i, pos.getZ(i) * lerp(1.0, 0.72, yn));
		}
		geo.computeVertexNormals();
		return geo;
	});
const segQ = (a: HV, b: HV) => {
	const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
	return new THREE.Quaternion().setFromUnitVectors(Y_UP, d);
};
const Hand: React.FC<{look: KidLook; p: KidPose; side: 1 | -1; q: THREE.Quaternion}> = ({look, p, side, q}) => {
	const low = useContext(LowCtx);
	const {H, segs, nails, sx} = handShape(look, p, side);
	const c = look.gloves ?? look.skin;
	const nailC = mix(look.skin, '#fff1ee', 0.55);
	return (
		<group quaternion={q}>
			{/* wrist filler (hidden in the cuff unless the wrist bends) */}
			<Part g={G.sphere(1, low ? 8 : 14)} c={c} p={[0, H.y0 * 0.2, 0]} s={[H.pt * 0.55, H.pl * 0.22, H.pw * 0.36]} ink={false} shadow={false} />
			<Part g={palmGeo(H)} c={c} p={[0, H.y0 - H.pl / 2, 0]} ink={0.006} minPx={1.5} maxPx={6} />
			{!low ? (
				<>
					{/* thumb muscle and the pad under the little finger */}
					<Part g={G.sphere(1, 16)} c={c} p={[sx * H.pt * 0.24, H.y0 - H.pl * 0.44, H.pw * 0.2]} s={[H.pt * 0.36, H.pl * 0.31, H.pw * 0.22]} ink={false} />
					<Part g={G.sphere(1, 14)} c={c} p={[sx * H.pt * 0.2, H.y0 - H.pl * 0.52, -H.pw * 0.27]} s={[H.pt * 0.36, H.pl * 0.36, H.pw * 0.2]} ink={false} />
				</>
			) : null}
			{segs.map((sg, i) =>
				low && sg.f > 0 ? null : (
					<Part
						key={i}
						g={G.capsule(sg.r, Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1], sg.b[2] - sg.a[2]), low ? 6 : 14)}
						c={c}
						p={[(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2, (sg.a[2] + sg.b[2]) / 2]}
						q={segQ(sg.a, sg.b)}
						ink={low ? false : 0.0038}
						minPx={1.15}
						maxPx={5.5}
						shadow={!low}
					/>
				),
			)}
			{low
				? // far kids: each finger in two bent pieces (knuckle -> middle joint -> tip)
				  [0, 1, 2, 3].flatMap((j) => {
						const a = segs[j * 3].a;
						const m = segs[j * 3].b;
						const b = segs[j * 3 + 2].b;
						return [
							[a, m],
							[m, b],
						].map(([u, v], k) => (
							<Part key={'lf' + j + k} g={G.capsule(segs[j * 3].r * (k ? 0.93 : 1), Math.max(0.001, Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2])), 6)} c={c} p={[(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2]} q={segQ(u, v)} ink={false} shadow={false} />
						));
				  })
				: null}
			{!low && !look.gloves
				? nails.map((n, i) => {
						const X = new THREE.Vector3(...hcross(n.d, n.b));
						const qq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3(...n.d), new THREE.Vector3(...n.b)));
						return <Part key={'n' + i} g={G.sphere(1, 10)} c={nailC} p={n.p} q={qq} s={n.s} ink={false} shadow={false} />;
				  })
				: null}
		</group>
	);
};
const Arm: React.FC<{look: KidLook; p: KidPose; side: 1 | -1}> = ({look, p, side}) => {
	const D = dims(look);
	const low = useContext(LowCtx);
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.04, 0.05];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.28;
	const tw = (side > 0 ? p.twistL : p.twistR) ?? 0;
		const c = look.top;
	const r = D.armR;
	const W = 0.014;
	const hq = handLocalQ(look, p, side, rigOf(look, p));
	return (
		<group position={[side * D.sw, D.shY, 0]} rotation={new THREE.Euler(-arm[0], 0, side * arm[1], 'ZYX')}>
			<group rotation={[0, tw, 0]}>
				<Part g={G.sphere(r * 1.3, low ? 10 : 28)} c={c} p={[0, -r * 0.4, 0]} ink={W} />
				<Part g={G.capsule(r, D.upper - r * 0.6, low ? 8 : 28)} c={c} p={[0, -D.upper / 2, 0]} ink={W} />
				{/* fabric creases at the inside of the elbow */}
				{!low ? [0, 1].map((i) => <Part key={'cr' + i} g={G.torus(r * 0.55, r * 0.05, 1.1, 10)} c={shade(c, 0.74)} ink={false} shadow={false} p={[0, -D.upper + r * (0.25 + i * 0.32), r * 0.97]} r={[0, 0, -Math.PI / 2 - 0.55]} />) : null}
				<group position={[0, -D.upper, 0]} rotation={[-e, 0, 0]}>
					<Part g={G.sphere(r * 1.07, low ? 8 : 24)} c={c} ink={W * 0.6} />
					<Part g={G.capsule(r * 0.95, D.fore - r * 1.5, low ? 8 : 28)} c={c} p={[0, -D.fore / 2 + r * 0.35, 0]} ink={W} />
										{/* knitted rib cuff: turns with a third of the wrist bend, the way a sleeve goes with the hand */}
					<group position={[0, -D.fore + r * 0.05, 0]} quaternion={new THREE.Quaternion().slerp(swingOf(hq), 0.33)}>
						<Part g={G.cyl(r * 1.0, r * 0.98, r * 0.55, low ? 8 : 28)} c={look.vest ? '#f2f2ee' : shade(c, 0.86)} p={[0, r * 0.25, 0]} ink={W * 0.8} />
						{!low ? <Part g={cuffRib(r * 1.0, r * 0.34, 16)} c={shade(look.vest ? '#f2f2ee' : c, look.vest ? 0.86 : 0.74)} p={[0, r * 0.33, 0]} ink={false} shadow={false} /> : null}
					</group>
					{!look.noHands ? (
						<group position={[0, -D.fore + r * 0.05, 0]}>
							<Hand look={look} p={p} side={side} q={hq} />
						</group>
					) : null}
				</group>
			</group>
		</group>
	);
};
// knitted ribbing: thin raised bars round a cuff (one merged mesh)
const cuffRib = (r: number, h: number, n: number) =>
	G.shape(`crib${r.toFixed(4)}|${h.toFixed(4)}|${n}`, () => {
		const parts: THREE.BufferGeometry[] = [];
		for (let i = 0; i < n; i++) {
			const a = (i / n) * Math.PI * 2;
			const b = new THREE.BoxGeometry(r * 0.09, h, 0.003);
			b.translate(0, 0, r + 0.0008);
			b.rotateY(a);
			parts.push(b);
		}
		return mergeGeometries(parts)!;
	});
// ribbing across the front and sides of a rounded band (skips the rounded corners)
const bandRib = (w: number, h: number, t: number, rad: number, gap: number) =>
	G.shape(`brib${w.toFixed(4)}|${h.toFixed(4)}|${t.toFixed(4)}|${rad.toFixed(4)}|${gap.toFixed(4)}`, () => {
		const parts: THREE.BufferGeometry[] = [];
		const bw = gap * 0.36;
		const nx = Math.floor((w - 2 * rad) / gap);
		for (let i = 0; i <= nx; i++) {
			const x = -((nx * gap) / 2) + i * gap;
			const b = new THREE.BoxGeometry(bw, h, 0.003);
			b.translate(x, 0, t / 2 + 0.0008);
			parts.push(b);
		}
		const nz = Math.floor((t - 2 * rad) / gap);
		for (const sd of [1, -1])
			for (let i = 0; i <= nz; i++) {
				const z = -((nz * gap) / 2) + i * gap;
				const b = new THREE.BoxGeometry(0.003, h, bw);
				b.translate(sd * (w / 2 + 0.0008), 0, z);
				parts.push(b);
			}
		return mergeGeometries(parts)!;
	});
// HD sneaker: rounded upper, rubber toe cap, midsole line, laces, tongue and heel tab
const Sneaker: React.FC<{look: KidLook; r: number; f: number; W: number}> = ({look, r, f, W}) => {
	const low = useContext(LowCtx);
	const sole = look.soles ?? look.shoes;
	const lightShoe = new THREE.Color(look.shoes).getHSL({h: 0, s: 0, l: 0}).l > 0.6;
	const lace = lightShoe ? '#aeb6c0' : '#f4f4f0';
	return (
		<group>
			<Part g={G.sphere(1, low ? 14 : 32)} c={look.shoes} p={[0, -f * 0.42, f * 0.48]} s={[r * 1.04, f * 0.58, f * 1.12]} ink={W} />
			<Part g={G.rbox(r * 2.0, f * 0.24, f * 2.1, f * 0.1, low ? 2 : 4)} c={sole} p={[0, -f * 0.88, f * 0.48]} ink={W * 0.8} />
			{!low ? (
				<>
					{/* midsole line */}
					<Part g={G.rbox(r * 2.03, f * 0.045, f * 2.13, f * 0.02, 2)} c={shade(sole, 0.7)} p={[0, -f * 0.77, f * 0.48]} ink={false} shadow={false} />
					{/* rubber toe cap */}
					<Part g={G.sphere(1, 24)} c={sole} p={[0, -f * 0.6, f * 1.2]} s={[r * 0.9, f * 0.3, f * 0.42]} ink={W * 0.5} shadow={false} />
					{/* laces across the top of the foot */}
					{[0.12, 0.32, 0.5].map((t, i) => {
						const y = -f * 0.42 + f * 0.58 * Math.sqrt(1 - t * t) + 0.0012;
						const sl = Math.atan2((0.58 / 1.12) * t, Math.sqrt(1 - t * t));
						return <Part key={'l' + i} g={G.rbox(r * 0.95, 0.0035, f * 0.09, 0.0015, 1)} c={lace} p={[0, y, f * (0.48 + 1.12 * t)]} r={[sl, 0, 0]} ink={false} shadow={false} />;
					})}
					{/* tongue + heel tab */}
					<Part g={G.rbox(r * 0.8, f * 0.3, f * 0.12, f * 0.05, 2)} c={shade(look.shoes, 0.92)} p={[0, f * 0.18, f * 0.36]} r={[-0.35, 0, 0]} ink={W * 0.5} />
					<Part g={G.rbox(r * 0.55, f * 0.36, f * 0.1, f * 0.045, 2)} c={sole} p={[0, -f * 0.12, -f * 0.6]} r={[0.2, 0, 0]} ink={W * 0.5} shadow={false} />
				</>
			) : null}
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
			<Part g={G.capsule(r, D.thigh - r * 0.4, low ? 8 : 28)} c={look.pants} p={[0, -D.thigh / 2, 0]} ink={W} />
			{/* outer side seam */}
			{!low ? <Part g={G.box(0.0026, D.thigh * 0.82, 0.004)} c={shade(look.pants, 0.72)} p={[side * (r + 0.0006), -D.thigh * 0.5, 0]} ink={false} shadow={false} /> : null}
			<group position={[0, -D.thigh, 0]} rotation={[leg.kn, 0, 0]}>
				<Part g={G.sphere(r * 0.98, low ? 8 : 20)} c={look.pants} ink={false} />
				<Part g={G.capsule(r * 0.92, D.shin - r * 1.84, low ? 8 : 28)} c={look.pants} p={[0, -D.shin / 2, 0]} ink={W} />
				{!low ? <Part g={G.box(0.0026, D.shin * 0.7, 0.004)} c={shade(look.pants, 0.72)} p={[side * (r * 0.92 + 0.0006), -D.shin * 0.45, 0]} ink={false} shadow={false} /> : null}
				<Part g={G.cyl(r * 0.98, r * 1.02, r * 0.5, low ? 14 : 28)} c={shade(look.pants, 0.84)} p={[0, -D.shin + r * 0.45, 0]} ink={W * 0.7} />
				<group position={[0, -D.shin, 0]} rotation={[leg.ft, 0, 0]}>
					<Sneaker look={look} r={r} f={D.foot} W={W} />
				</group>
			</group>
		</group>
	);
};
// hood shell: a sphere with the face cut out (cone of half-angle `alpha` around +z) and the neck cut out
// at the front; the back hangs lower. `inner` builds the lining (reversed winding, inward normals).
const hoodGeo = (Rr: number, alpha: number, inner: boolean) =>
	G.shape(`hood${Rr.toFixed(4)}|${alpha.toFixed(3)}|${inner ? 1 : 0}`, () => {
		const src = new THREE.SphereGeometry(Rr, 44, 30).toNonIndexed();
		const a = src.attributes.position;
		const ca = Math.cos(alpha);
		const P: number[] = [];
		const N: number[] = [];
		for (let i = 0; i < a.count; i += 3) {
			let cx = 0;
			let cy = 0;
			let cz = 0;
			for (let k = 0; k < 3; k++) {
				cx += a.getX(i + k);
				cy += a.getY(i + k);
				cz += a.getZ(i + k);
			}
			const l = Math.hypot(cx, cy, cz) || 1;
			const fz = cz / l;
			const fy = cy / l;
			if (fz > ca) continue; // face opening
			if (fy < -0.5 && fz > -0.25) continue; // under the chin
			if (fy < -0.86) continue; // neck
			const order = inner ? [0, 2, 1] : [0, 1, 2];
			for (const k of order) {
				const x = a.getX(i + k);
				const y = a.getY(i + k);
				const z = a.getZ(i + k);
				const ll = Math.hypot(x, y, z) || 1;
				P.push(x, y, z);
				const sg = inner ? -1 : 1;
				N.push((sg * x) / ll, (sg * y) / ll, (sg * z) / ll);
			}
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
		geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
		return geo;
	});
const openCyl = (rt: number, rb: number, h: number, seg: number) =>
	G.shape(`ocyl${rt.toFixed(4)}|${rb.toFixed(4)}|${h.toFixed(4)}|${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, true));
// sweater body: a rounded box that narrows a little towards the waist
const torsoGeo = (W: number, H: number, T: number, seg: number) =>
	G.shape(`torso${W.toFixed(4)}|${H.toFixed(4)}|${T.toFixed(4)}|${seg}`, () => {
		const geo = G.rbox(W, H, T, Math.min(W, T) * 0.47, seg).clone();
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const t = clamp01(pos.getY(i) / H + 0.5); // 0 bottom .. 1 top
			pos.setX(i, pos.getX(i) * (1 - 0.04 * (1 - t) ** 1.4));
		}
		return geo;
	});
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
			<Part g={torsoGeo(W, H * 0.96, T, low ? 2 : 8)} c={top} p={[0, H * 0.5, 0]} ink={I} sheen={look.raincoat} />
			{[1, -1].map((sd) => (
				<Part key={sd} g={G.sphere(D.shoulderR, low ? 12 : 32)} c={top} p={[sd * (W / 2 + D.shoulderR * 0.4), D.shY + D.shoulderR * 0.05, 0]} s={[1, 0.98, 1.05]} ink={I} sheen={look.raincoat} />
			))}
			{look.raincoat ? (
				<>
					{/* flared rain-jacket hem down over the hips, a darker front placket and wooden toggles */}
					<Part g={openCyl(W * 0.5, W * 0.6, H * 0.36, low ? 14 : 36)} c={top} p={[0, -H * 0.16, 0]} s={[1, 1, (T / W) * 1.18]} ink={I} sheen />
					<Part g={G.rbox(W * 0.12, H * 1.1, 0.012, 0.005, 2)} c={shade(top, 0.86)} p={[0, H * 0.4, T / 2 + 0.006]} ink={false} shadow={false} />
					{!low
						? [0.78, 0.52, 0.26, -0.02].map((y, i) => (
								<group key={'tg' + i} position={[0, H * y, T / 2 + (y < 0 ? 0.026 : 0.014)]}>
									<Part g={G.capsule(0.0075, 0.03, 8)} c="#7a5230" r={[0, 0, Math.PI / 2]} ink={0.004} shadow={false} />
									<Part g={G.torus(0.011, 0.002, Math.PI * 2, 10)} c="#3a2a1e" p={[0.022, 0, -0.002]} ink={false} shadow={false} />
								</group>
							))
						: null}
				</>
			) : (
				<>
					{/* knitted hem band */}
					<Part g={G.rbox(W * 0.99, H * 0.13, T * 1.05, H * 0.06, low ? 4 : 6)} c={shade(top, 0.88)} p={[0, H * 0.07, 0]} ink={I * 0.9} />
					{!low ? <Part g={bandRib(W * 0.99, H * 0.105, T * 1.05, H * 0.06, 0.016)} c={shade(top, 0.76)} p={[0, H * 0.07, 0]} ink={false} shadow={false} /> : null}
				</>
			)}
			{/* soft folds where the sweater bunches above the hem (plain sweaters) */}
			{!low && !look.stripe && !look.vest && !look.raincoat
				? [1, -1].map((sd) =>
						[0, 1].map((i) => <Part key={`fo${sd}${i}`} g={G.torus(0.035 + i * 0.012, 0.0022, 0.85, 12)} c={shade(top, 0.76)} ink={false} shadow={false} p={[sd * (0.038 + i * 0.016), H * (0.2 + i * 0.07) + 0.035 + i * 0.012, T / 2 + 0.0009]} r={[0, 0, -Math.PI / 2 - 0.425 + sd * 0.35]} />),
					)
				: null}
			{/* collar: white t-shirt ring or a rolled turtleneck */}
			<Part g={G.torus(D.neckR * (look.raincoat ? 1.95 : 1.75), D.neckR * (look.raincoat ? 1.1 : look.turtle ? 0.95 : 0.65), Math.PI * 2, low ? 10 : 20)} c={look.turtle || look.raincoat ? shade(top, 0.95) : look.collar ?? '#f4f2ec'} p={[0, H * 0.97, 0]} r={[Math.PI / 2, 0, 0]} ink={I * 0.7} sheen={look.raincoat} />
			{look.stripe ? <Part g={G.box(W * 0.16, H * 0.84, 0.014)} c={look.stripe} p={[0, H * 0.5, T / 2 + 0.003]} ink={false} shadow={false} /> : null}
			{look.stripe && !low ? (
				<>
					{/* zip-up jacket: zipper teeth, a metal pull and two slanted pocket welts */}
					<Part g={G.box(0.0035, H * 0.8, 0.003)} c={shade(look.stripe, 0.55)} p={[0, H * 0.5, T / 2 + 0.0112]} ink={false} shadow={false} />
					<Part g={G.rbox(0.012, 0.028, 0.005, 0.003, 2)} c="#9ea4ae" p={[0, H * 0.85, T / 2 + 0.0135]} ink={false} shadow={false} />
					<Part g={G.torus(0.0055, 0.0016, Math.PI * 2, 10)} c="#7c828c" p={[0, H * 0.85 + 0.017, T / 2 + 0.0125]} ink={false} shadow={false} />
					{[1, -1].map((sd) => <Part key={'pk' + sd} g={G.rbox(W * 0.17, 0.006, 0.004, 0.002, 1)} c={shade(top, 0.7)} p={[sd * 0.058, H * 0.3, T / 2 + 0.0012]} r={[0, 0, sd * 0.55]} ink={false} shadow={false} />)}
				</>
			) : null}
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
			{look.hood && !look.hoodUp ? <Part g={G.torus(D.headR * 0.6, D.headR * 0.22, Math.PI * 1.3, 18)} c={shade(top, 0.92)} p={[0, H * 0.97, -T * 0.22]} r={[Math.PI / 2 + 0.3, 0, Math.PI * 0.85]} ink={0.01} /> : null}
		</group>
	);
};

// fly seam, front pocket openings and back pockets on the hip block
const PantsDetail: React.FC<{look: KidLook; w: number; h: number; t: number}> = ({look, w, h, t}) => {
	const low = useContext(LowCtx);
	if (low) return null;
	const dk = shade(look.pants, 0.68);
	return (
		<group>
			<Part g={G.box(0.0028, h * 0.55, 0.003)} c={dk} p={[0.012, h * 0.12, t / 2 + 0.0008]} ink={false} shadow={false} />
			<Part g={G.torus(0.012, 0.0014, Math.PI / 2, 8)} c={dk} p={[0, h * 0.12 - h * 0.275 + 0.012, t / 2 + 0.0008]} r={[0, 0, -Math.PI / 2]} ink={false} shadow={false} />
			{[1, -1].map((sd) => (
				<Part key={'fp' + sd} g={G.torus(h * 0.42, 0.0016, Math.PI / 2, 10)} c={dk} p={[sd * (w / 2 - h * 0.04), h * 0.5, t / 2 + 0.0008]} r={[0, 0, sd > 0 ? Math.PI : -Math.PI / 2]} ink={false} shadow={false} />
			))}
			{[1, -1].map((sd) => (
				<Part key={'bp' + sd} g={G.rbox(w * 0.3, h * 0.5, 0.004, 0.006, 2)} c={shade(look.pants, 0.9)} p={[sd * w * 0.22, -h * 0.05, -t / 2 - 0.0015]} ink={0.004} shadow={false} />
			))}
		</group>
	);
};

// water dripping off a wet coat: drops fall from the hem to the floor under gravity, each on its own cycle
const Drips: React.FC<{t: number; top: number; R: number}> = ({t, top, R}) => {
	const low = useContext(LowCtx);
	if (low) return null;
	return (
		<group>
			{[0, 1, 2, 3, 4, 5].map((i) => {
				const per = 0.7 + 0.23 * ((i * 7) % 5) / 4;
				const u = ((t + i * 0.37) / per) % 1;
				const fall = Math.max(0, u - 0.35) / 0.65; // hangs, then drops
				const y = top - 4.9 * (fall * 0.32) ** 2 * 3.2;
				if (y < 0.01) return null;
				const ang = i * 1.9 + 0.4;
				const sz = fall > 0 ? 1 : 0.6 + u;
				return <Part key={i} g={G.sphere(0.0055, 8)} c="#cfe9ff" p={[Math.sin(ang) * R, y, Math.cos(ang) * R * 0.75]} s={[sz * 0.8, sz * (1 + fall * 0.8), sz * 0.8]} ink={0.002} shadow={false} />;
			})}
		</group>
	);
};
// ------------------------- the character -------------------------
export const Kid: React.FC<{look: KidLook; pose: KidPose; position: V3; scale?: number}> = ({look, pose, position, scale = 1}) => {
	const r = rigOf(look, pose);
	const D = r.D;
	return (
		<group position={position} rotation={[0, pose.rotY ?? 0, 0]} scale={scale}>
			{look.drips ? <Drips t={pose.tearT ?? 0} top={r.hipY - D.torso * 0.24} R={D.torsoW * 0.55} /> : null}
			<group position={[0, r.hipY, 0]}>
				<Leg look={look} leg={r.legs[0]} side={1} />
				<Leg look={look} leg={r.legs[1]} side={-1} />
				<group position={[0, -D.torso * 0.08, 0]} rotation={[r.L * 0.5, 0, 0]}>
					<Part g={G.rbox(D.torsoW * 0.8, D.torso * 0.22, D.torsoD * 0.82, D.torso * 0.08, 6)} c={look.pants} ink={0.012} />
					<PantsDetail look={look} w={D.torsoW * 0.8} h={D.torso * 0.22} t={D.torsoD * 0.82} />
				</group>
				<group position={[r.sx, 0, 0]} rotation={[r.L, r.tw, pose.sideLean ?? 0]}>
					<Torso look={look} />
					<Arm look={look} p={pose} side={1} />
					<Arm look={look} p={pose} side={-1} />
					{look.noHead ? null : (
					<group position={[0, D.torso, 0]} rotation={new THREE.Euler(pose.headPitch ?? 0, (pose.headYaw ?? 0) - 0.8 * r.twW, pose.headRoll ?? 0, 'YXZ')}>
						{/* long neck */}
						<Part g={G.cyl(D.neckR, D.neckR * 1.08, D.neck + D.headR * 0.5, 14)} c={look.skin} p={[0, (D.neck + D.headR * 0.5) / 2 - 0.01, 0]} ink={0.008} />
						<group position={[0, headOff(D), 0]}>
							<NoCastCtx.Provider value>
								<Head look={look} p={pose} />
							</NoCastCtx.Provider>
						</group>
					</group>
					)}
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
