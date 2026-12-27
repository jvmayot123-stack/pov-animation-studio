import React, {createContext, useContext} from 'react';
import * as THREE from 'three';
import {G, ink, mat} from './toon';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
	tie?: string; // hair tie / scrunchie colour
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
	dip?: number; // on all fours: chest lower so straight arms reach the ground
};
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
		neck: 0.07 * k,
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
	return {D, hipY, L: lerp(L, 1.32, fo) + (p.dip ?? 0) * fo, legs};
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
type PartProps = {g: THREE.BufferGeometry; c: string; ink?: number | false; p?: V3; r?: V3; s?: V3 | number; shadow?: boolean; order?: THREE.EulerOrder; flat?: boolean; maxPx?: number; sheen?: boolean};
export const Part: React.FC<PartProps> = ({g, c, ink: w = 0.011, p, r, s, shadow = true, order, flat, maxPx, sheen}) => {
	const hero = useContext(HeroCtx);
	const low = useContext(LowCtx);
	const nocast = useContext(NoCastCtx);
	const sc: V3 | undefined = s === undefined ? undefined : typeof s === 'number' ? [s, s, s] : s;
	return (
		<group position={p} rotation={r ? new THREE.Euler(r[0], r[1], r[2], order ?? 'XYZ') : undefined} scale={sc}>
			<mesh geometry={g} material={mat(c, {hero, flat, sheen})} castShadow={shadow && !low && !nocast} receiveShadow={!low} />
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
const Eye: React.FC<{side: 1 | -1; R: number; skin: string; open: number; sq: number; pupil: [number, number]; es: number; brow: number; ex: number; ey: number; pupilK: number; inset: number}> = ({side, R, skin, open, sq, pupil, es, brow, ex, ey, pupilK, inset}) => {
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
	const lidA = lerp(-1.62 + 0.4 * Math.max(0, -brow), -meet, shut);
	const lowB = lerp(-1.5, meet, shut);
	const pdir: V3 = [pupil[0] * 0.42, pupil[1] * 0.42 + 0.02, 1];
	const pl = Math.hypot(...pdir);
	const pd: V3 = [pdir[0] / pl, pdir[1] / pl, pdir[2] / pl];
	const pr = er * pupilK;
	return (
		<group position={[x, y, z]}>
			<Part g={G.sphere(er, seg)} c="#ffffff" s={[1, 1.04, 0.9]} ink={R * 0.05} shadow={false} />
			{open > 0.12 ? (
				<>
					<Part g={G.sphere(pr, low ? 10 : 16)} c="#0d0e12" ink={false} p={[pd[0] * er * 0.9, pd[1] * er * 0.94, pd[2] * er * 0.81]} s={[1, 1.08, 0.45]} shadow={false} />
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
const Mouth: React.FC<{R: number; p: KidPose; skin: string; my: number}> = ({R, p, skin, my}) => {
	const talk = clamp01(p.talk ?? 0);
	let m = p.mouth ?? 'line';
	if (talk > 0.08 && (m === 'line' || m === 'frown' || m === 'smile')) m = 'o';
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
				<Part g={crescent(w * 0.88, s1 + R * 0.012, s1 + R * (0.09 + 0.03 * op), R, yy, R * 0.016)} c="#ffffff" ink={false} shadow={false} />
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
// hair cap: the crown of a sphere down to an edge whose elevation changes around the head
// (ef at the front, es at the sides, eb at the back), so the fringe, temples and nape are separate
const hairCap = (r: number, seg: number, ef: number, es: number, eb: number) =>
	G.shape(`hc${r.toFixed(4)}|${seg}|${ef.toFixed(3)}|${es.toFixed(3)}|${eb.toFixed(3)}`, () => {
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
			const hr = Math.cos(el);
			const hl = Math.hypot(x, z) || 1;
			pos.setXYZ(i, (x / hl) * hr * r, Math.sin(el) * r, (z / hl) * hr * r);
		}
		const nor = geo.attributes.normal;
		for (let i = 0; i < pos.count; i++) {
			const l = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i)) || 1;
			nor.setXYZ(i, pos.getX(i) / l, pos.getY(i) / l, pos.getZ(i) / l);
		}
		return geo;
	});
// smooth helmet hair with a clean fringe line (Part 3 look) + per-style extras
const Hair: React.FC<{look: KidLook; R: number}> = ({look, R}) => {
	const low = useContext(LowCtx);
	const seg = low ? 16 : 40;
	const c = look.hair;
	const c2 = shade(c, 0.88);
	const st = look.hairStyle;
	const W = R * 0.06;
	const HR = R * 1.07;
	// strand lines: darker on light hair, a cool lighter grey on black hair so they still read
	const darkHair = new THREE.Color(c).getHSL({h: 0, s: 0, l: 0}).l < 0.2;
	const strandC = darkHair ? mix(c, '#7a8299', 0.3) : shade(c, 0.74);
	const tie = look.tie ?? '#f2c94c';
	// a point on the hair shell: elevation el (0 = ear level, pi/2 = crown), azimuth az (0 = front, + = her left)
	const on = (el: number, az: number, d = 1): V3 => [Math.sin(az) * Math.cos(el) * HR * d * 1.02, Math.sin(el) * HR * d * 1.04 + R * 0.02, Math.cos(az) * Math.cos(el) * HR * d * 0.99 - R * 0.02];
	// tilted hemisphere: fringe at the front (elevation a), nape at the back, ear level at the sides
	const helmet = (a: number, r = 1.07, side?: number) => <Part g={hairCap(R * r, seg, a, side ?? a * 0.62 + 0.06, -0.5)} c={c} p={[0, R * 0.02, -R * 0.02]} s={[1.02, 1.04, 0.99]} ink={W} sheen />;
	// a round clump of hair that bulges a little out of the shell (gives the lumpy cartoon outline)
	const clump = (key: string, el: number, az: number, rr: number, out = 0.06) => <Part key={key} g={G.sphere(R * rr, low ? 10 : 24)} c={c} p={on(el, az, (HR - R * rr + R * out) / HR)} ink={W * 0.8} sheen />;
	// a flat lock lying on the shell (fringe pieces, sideburns)
	const lock = (key: string, el: number, az: number, rr: number, sc: V3, roll = 0) => <Part key={key} g={G.sphere(R * rr, low ? 8 : 18)} c={c} p={on(el, az, 0.985)} s={sc} r={[-el, az, roll]} order="YXZ" ink={W * 0.65} sheen />;
	// combed strand lines: meridian arcs from e0 (front) over the crown to e1
	const strands = (azs: number[], e0: number, e1: number, col = strandC) =>
		low ? null : (
			<group position={[0, R * 0.02, -R * 0.02]} scale={[1.02, 1.04, 0.99]}>
				{azs.map((az, i) => (
					<Part key={'st' + i} g={G.torus(HR * 1.004, R * 0.014, e1 - e0, 28)} c={col} ink={false} shadow={false} r={[0, -Math.PI / 2 + az, e0]} />
				))}
			</group>
		);
	if (st === 'spiky' || st === 'short')
		return (
			<group>
				{helmet(0.46)}
				{/* bushy top like the old Leo: big soft clumps over the crown and sides */}
				{(
					[
						[1.12, 0, 0.36],
						[0.98, 0.8, 0.33],
						[0.98, -0.8, 0.33],
						[0.7, 1.5, 0.3],
						[0.7, -1.5, 0.3],
						[0.85, 2.35, 0.32],
						[0.85, -2.35, 0.32],
						[1.05, 3.14, 0.34],
						[0.35, 2.1, 0.28],
						[0.35, -2.1, 0.28],
					] as [number, number, number][]
				).map(([el, az, rr], i) => clump('c' + i, el, az, rr))}
				{/* fringe: rounded locks along the hairline, sweeping a little to one side */}
				{[-0.66, -0.33, 0, 0.33, 0.66].map((az, i) => lock('f' + i, 0.5, az, 0.17, [1.35, 0.78, 0.42], -0.25))}
				{strands([-0.55, -0.2, 0.15, 0.5], 0.66, 2.2)}
				{st === 'spiky' ? [-0.35, 0, 0.35].map((x, i) => <Part key={i} g={G.sphere(R * 0.2, 12)} c={c2} p={[x * R, R * 0.66, R * 0.74]} s={[1.3, 0.55, 0.6]} r={[0.5, 0, 0]} ink={W * 0.6} sheen />) : null}
			</group>
		);
	if (st === 'buzz') {
		const ea = 0.56;
		return (
			<group>
				{helmet(ea, 1.045)}
				{/* crisp, slightly raised hairline edge across the forehead (a clean line-up) */}
				{!low ? (
					<group position={[0, R * 0.02, -R * 0.02]} scale={[1.02, 1.04, 0.99]}>
						<Part g={G.torus(R * 1.045 * Math.cos(ea + 0.03), R * 0.035, 2.5, 32)} c={c} p={[0, R * 1.045 * Math.sin(ea + 0.03), 0]} r={[Math.PI / 2, 0, Math.PI / 2 - 1.25]} ink={W * 0.5} sheen />
					</group>
				) : null}
				{strands([-0.7, -0.35, 0, 0.35, 0.7], 0.7, 2.0)}
			</group>
		);
	}
	if (st === 'bob')
		return (
			<group>
				{helmet(0.48, 1.07, 0.05)}
				{/* bob sides down to the jaw */}
				{[1, -1].map((sd) => (
					<Part key={sd} g={G.sphere(R * 0.46, 18)} c={c} p={[sd * R * 0.9, -R * 0.2, -R * 0.12]} s={[0.42, 1.05, 0.95]} ink={W * 0.85} sheen />
				))}
				<Part g={G.sphere(R * 1.0, seg)} c={c} p={[0, -R * 0.12, -R * 0.4]} s={[1.05, 0.95, 0.75]} ink={W} sheen />
				{strands([-0.6, -0.2, 0.2, 0.6], 0.6, 2.4)}
			</group>
		);
	if (st === 'long')
		return (
			<group>
				{helmet(0.46, 1.07, 0.12)}
				{/* soft side-swept fringe */}
				{[-0.5, 0.0, 0.5].map((az, i) => lock('f' + i, 0.53, az, 0.21, [1.75, 0.62, 0.36], -0.3))}
				{strands([-0.95, -0.6, -0.25, 0.1, 0.45, 0.8], 0.6, 2.45)}
				{/* ponytail: tied at the back of the crown with a scrunchie, two tapering sections and a curled tip */}
				<Part g={G.sphere(R * 0.3, 22)} c={c} p={[0, R * 0.78, -R * 0.78]} ink={W * 0.85} sheen />
				<Part g={G.torus(R * 0.21, R * 0.08, Math.PI * 2, 20)} c={tie} p={[0, R * 0.62, -R * 0.97]} r={[-1.2, 0, 0]} ink={W * 0.6} />
				<Part g={G.capsule(R * 0.25, R * 0.5, 16)} c={c} p={[0, R * 0.22, -R * 1.07]} r={[0.2, 0, 0]} s={[1.25, 1, 0.6]} ink={W * 0.85} sheen />
				<Part g={G.capsule(R * 0.21, R * 0.42, 16)} c={c2} p={[0, -R * 0.36, -R * 1.13]} r={[-0.06, 0, 0]} s={[1.15, 1, 0.6]} ink={W * 0.85} sheen />
				<Part g={G.sphere(R * 0.17, 16)} c={c2} p={[0, -R * 0.7, -R * 1.06]} s={[1.05, 1, 0.75]} ink={W * 0.7} sheen />
				{!low ? [-0.08, 0.08].map((x, i) => <Part key={'pl' + i} g={G.capsule(R * 0.012, R * 0.7, 6)} c={strandC} p={[x * R, -R * 0.05, -R * 1.25]} r={[0.08, 0, 0]} ink={false} shadow={false} />) : null}
			</group>
		);
	if (st === 'bun' || st === 'oldbun') {
		const old = st === 'oldbun';
		const bunP: V3 = old ? [0, R * 1.18, -R * 0.12] : [0, R * 1.05, -R * 0.42];
		const bunR = R * (old ? 0.36 : 0.34);
		return (
			<group>
				{helmet(old ? 0.56 : 0.46)}
				<Part g={G.sphere(bunR, low ? 14 : 28)} c={c} p={bunP} ink={W * 0.9} sheen />
				{/* wrap lines round the bun */}
				{!low
					? [0.35, -0.4].map((tilt, i) => <Part key={'bw' + i} g={G.torus(bunR * 0.97, R * 0.014, Math.PI * 1.3, 24)} c={strandC} p={bunP} r={[Math.PI / 2 + tilt, 0.3 * (i ? -1 : 1), 0.4]} ink={false} shadow={false} />)
					: null}
				{old ? (
					<>
						<Part g={G.torus(R * 0.26, R * 0.045, Math.PI * 2, 18)} c={c2} p={[0, R * 1.0, -R * 0.1]} r={[Math.PI / 2, 0, 0]} ink={false} />
						{/* two hairpins through the bun */}
						{!low ? [0.5, -0.4].map((a, i) => <Part key={'hp' + i} g={G.capsule(R * 0.018, R * 0.42, 6)} c="#45464f" p={[bunP[0], bunP[1] + R * 0.05, bunP[2] + R * 0.12]} r={[0.3, 0, Math.PI / 2 + a]} ink={false} shadow={false} />) : null}
						{strands([-0.95, -0.62, -0.3, 0.02, 0.34, 0.66, 0.98], 0.64, 1.62)}
					</>
				) : (
					<>
						<Part g={G.torus(R * 0.24, R * 0.06, Math.PI * 2, 20)} c={tie} p={[0, R * 0.9, -R * 0.36]} r={[-1.95, 0, 0]} ink={W * 0.5} />
						{strands([-0.75, -0.38, 0, 0.38, 0.75], 0.54, 1.7)}
					</>
				)}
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
					<Part key={i} g={G.sphere(R * 0.27, low ? 8 : 16)} c={i % 3 ? c : c2} p={q} ink={W * 0.7} sheen />
				))}
				{st === 'puffs' ? [1, -1].map((sd) => <Part key={sd} g={G.sphere(R * 0.4, 16)} c={c} p={[sd * R * 0.98, R * 0.65, -R * 0.15]} ink={W} sheen />) : null}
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
	// Part 3 face layout. Kids: big eyes high up at the fringe, almost touching, a small chin under the
	// mouth. Ms. Stillwell: eyes in the middle of the face, glasses rings overlapping, a thin grin low down
	const S = !!look.bigEyes;
	const ex = S ? 0.325 : 0.36;
	const ey = S ? 0.1 : 0.27;
	const noseY = R * (S ? -0.17 : -0.15);
	const earY = R * (S ? 0.0 : -0.04);
	const earX = R * HX * cheekW(yNorm(R, earY));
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
			{/* big round nose */}
			<Part g={G.sphere(R * 0.12, 18)} c={mix(skin, '#f08a7a', 0.06)} p={[0, noseY, surfZ(R, 0, noseY) - R * 0.03 + R * (look.glasses ? 0.04 : 0)]} s={[1, 0.95, 0.55]} ink={R * 0.012} shadow={false} />
			<Eye side={1} R={R} skin={skin} open={open} sq={sq} pupil={pu} es={es} brow={brow} ex={ex} ey={ey} pupilK={S ? 0.27 : 0.34} inset={S ? 0.55 : 0.38} />
			<Eye side={-1} R={R} skin={skin} open={open} sq={sq} pupil={pu} es={es} brow={brow} ex={ex} ey={ey} pupilK={S ? 0.27 : 0.34} inset={S ? 0.55 : 0.38} />
			{/* thick brows above the eyeballs: inner ends lift when worried, drop when angry */}
			{[1, -1].map((sd) => {
				const bx = sd * R * ex;
				const by = R * (ey + 0.4 + 0.05 * Math.max(0, brow) - 0.06 * sq);
				return <Part key={'b' + sd} g={G.capsule(R * 0.042, R * 0.24, 8)} c={bc} ink={S ? false : R * 0.015} flat={S} p={[bx, by, surfZ(R, bx, by) + R * 0.1]} r={[-0.35, 0, Math.PI / 2 - sd * 0.32 * brow + sd * 0.25 * sq - sd * 0.08]} shadow={false} />;
			})}
			<Mouth R={R} p={p} skin={skin} my={S ? -0.49 : -0.44} />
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
						const gx = sd * R * ex;
						const gy = R * ey;
						return <Part key={sd} g={G.torus(R * (S ? 0.37 : 0.38 * es), R * (S ? 0.055 : 0.034), Math.PI * 2, 32)} c={look.glasses!} p={[gx, gy, surfZ(R, gx, gy) + R * 0.05]} ink={look.bigEyes ? false : R * 0.03} shadow={false} />;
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
			<group scale={[HX * 1.03, HY * 0.98, HZ * 1.04]}>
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
	const arm = (side > 0 ? p.armL : p.armR) ?? [0.04, 0.05];
	const e = (side > 0 ? p.elbowL : p.elbowR) ?? 0.28;
	const tw = (side > 0 ? p.twistL : p.twistR) ?? 0;
	const open = (side > 0 ? p.openL : p.openR) ?? 0.35;
	const c = look.top;
	const r = D.armR;
	const W = 0.014;
	return (
		<group position={[side * D.sw, D.shY, 0]} rotation={new THREE.Euler(-arm[0], 0, side * arm[1], 'ZYX')}>
			<group rotation={[0, tw, 0]}>
				<Part g={G.sphere(r * 1.3, low ? 10 : 28)} c={c} p={[0, -r * 0.4, 0]} ink={W} />
				<Part g={G.capsule(r, D.upper - r * 0.6, low ? 8 : 28)} c={c} p={[0, -D.upper / 2, 0]} ink={W} />
				{/* fabric creases at the inside of the elbow */}
				{!low ? [0, 1].map((i) => <Part key={'cr' + i} g={G.torus(r * 0.55, r * 0.05, 1.1, 10)} c={shade(c, 0.74)} ink={false} shadow={false} p={[0, -D.upper + r * (0.25 + i * 0.32), r * 0.97]} r={[0, 0, -Math.PI / 2 - 0.55]} />) : null}
				<group position={[0, -D.upper, 0]} rotation={[-e, 0, 0]}>
					<Part g={G.sphere(r * 1.07, low ? 8 : 24)} c={c} ink={W * 0.6} />
					<Part g={G.capsule(r * 0.95, D.fore - r * 0.9, low ? 8 : 28)} c={c} p={[0, -D.fore / 2 + r * 0.05, 0]} ink={W} />
					{/* knitted rib cuff */}
					<Part g={G.cyl(r * 1.0, r * 0.98, r * 0.55, low ? 8 : 28)} c={look.vest ? '#f2f2ee' : shade(c, 0.86)} p={[0, -D.fore + r * 0.3, 0]} ink={W * 0.8} />
					{!low ? <Part g={cuffRib(r * 1.0, r * 0.46, 16)} c={shade(look.vest ? '#f2f2ee' : c, look.vest ? 0.86 : 0.74)} p={[0, -D.fore + r * 0.3, 0]} ink={false} shadow={false} /> : null}
					<group position={[0, -D.fore + r * 0.05, 0]}>
						<Hand look={look} side={side} open={open} />
					</group>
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
			<Part g={torsoGeo(W, H * 0.96, T, low ? 2 : 8)} c={top} p={[0, H * 0.5, 0]} ink={I} />
			{[1, -1].map((sd) => (
				<Part key={sd} g={G.sphere(D.shoulderR, low ? 12 : 32)} c={top} p={[sd * (W / 2 + D.shoulderR * 0.4), D.shY + D.shoulderR * 0.05, 0]} s={[1, 0.98, 1.05]} ink={I} />
			))}
			{/* knitted hem band */}
			<Part g={G.rbox(W * 0.99, H * 0.13, T * 1.05, H * 0.06, low ? 4 : 6)} c={shade(top, 0.88)} p={[0, H * 0.07, 0]} ink={I * 0.9} />
			{!low ? <Part g={bandRib(W * 0.99, H * 0.105, T * 1.05, H * 0.06, 0.016)} c={shade(top, 0.76)} p={[0, H * 0.07, 0]} ink={false} shadow={false} /> : null}
			{/* soft folds where the sweater bunches above the hem (plain sweaters) */}
			{!low && !look.stripe && !look.vest
				? [1, -1].map((sd) =>
						[0, 1].map((i) => <Part key={`fo${sd}${i}`} g={G.torus(0.035 + i * 0.012, 0.0022, 0.85, 12)} c={shade(top, 0.76)} ink={false} shadow={false} p={[sd * (0.038 + i * 0.016), H * (0.2 + i * 0.07) + 0.035 + i * 0.012, T / 2 + 0.0009]} r={[0, 0, -Math.PI / 2 - 0.425 + sd * 0.35]} />),
					)
				: null}
			{/* collar: white t-shirt ring or a rolled turtleneck */}
			<Part g={G.torus(D.neckR * 1.75, D.neckR * (look.turtle ? 0.95 : 0.65), Math.PI * 2, low ? 10 : 20)} c={look.turtle ? shade(top, 0.95) : look.collar ?? '#f4f2ec'} p={[0, H * 0.97, 0]} r={[Math.PI / 2, 0, 0]} ink={I * 0.7} />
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
			{look.hood ? <Part g={G.torus(D.headR * 0.6, D.headR * 0.22, Math.PI * 1.3, 18)} c={shade(top, 0.92)} p={[0, H * 0.97, -T * 0.22]} r={[Math.PI / 2 + 0.3, 0, Math.PI * 0.85]} ink={0.01} /> : null}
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
				<group position={[0, -D.torso * 0.08, 0]} rotation={[r.L * 0.5, 0, 0]}>
					<Part g={G.rbox(D.torsoW * 0.8, D.torso * 0.22, D.torsoD * 0.82, D.torso * 0.08, 6)} c={look.pants} ink={0.012} />
					<PantsDetail look={look} w={D.torsoW * 0.8} h={D.torso * 0.22} t={D.torsoD * 0.82} />
				</group>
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
