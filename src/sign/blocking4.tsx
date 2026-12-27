import React from 'react';
import * as THREE from 'three';
import {KidLook, KidPose, HandAim, armIK, headCenter, eyePoint, handWorld, gripWorld, handQuat, Part} from './Kid';
import {LEO, MIA, AVA, OWEN, STILLWELL, extraLook} from './cast';
import {Actor, Frame} from './types';
import {V3, lerp, clamp01, ease, ramp, win, lerp3, mono, hash, nz, faceTo, wrapPi, rotY, addv, subv, scalev, dist2} from './kit';
import {plan, T, EV, talkOf, shapeOf, nodOf} from './plan4';
import {ST, STRIPES, GAP_I, GAP_Z, StopSign, Badge, Umbrella, FaceBulge, HandBulge, PaintBump, Spray, Puffs} from './street';
import {G, mat} from './toon';

// =====================================================================
// DON'T LOOK AT THE SIGN - Part 4 "EYES SHUT": who is where, doing what, at every moment.
// Street: x along the road, z across it (school at -z). The four kids cross toward +z.
// Everything here is a pure function of t (no state), so every render tab agrees.
// =====================================================================
export const TWEET = EV('tweet');
export const FREEZE = EV('freeze');
export const HUM = EV('hum');
export const KNOCK = EV('knock');
export const FALL = EV('fall');
export const KNEEL = EV('kneel');
export const FLUT = EV('flutter');
const C0 = EV('card');
export const CARD = {s: C0.s, e: C0.e, a: '🟥 GO BACK FOR OWEN', as: 'and risk opening your eyes', b: '🟦 KEEP WALKING', bs: 'and leave him with her'};
export const BLOW = TWEET.s + 0.1; // the whistle
export const SHUT = TWEET.s + 0.45; // four pairs of eyes squeeze shut
export const FZ = FREEZE.s + 0.75; // the whole school freezes mid-step
export const GRAB = T('w:L4-02:hold') - 0.05;
export const WALK0 = FZ + 0.25;
const STOP1 = T('S4-02') - 0.35;
const GO2 = T('A4-01') + 0.15;
const STOP2 = KNOCK.s - 0.12;
const GO3 = T('w:L4-04:walking') - 0.05;

// ---- the chain: single file, each kid a step behind and to the right of the one in front ----
const KEYS = ['LEO', 'MIA', 'AVA', 'OWEN'] as const;
const LOOKS: KidLook[] = [LEO, MIA, AVA, OWEN];
const SPACE = 0.44;
const XSTEP = 0.46;
const LAG = 0.16;
const KX = [0, XSTEP, 2 * XSTEP, 3 * XSTEP];
const Z0 = -3.8;
export const ZEND = GAP_Z + 3 * SPACE; // Leo's stop: Owen is on stripe 31 then
const S29 = STRIPES[GAP_I - 2];
const S30 = STRIPES[GAP_I - 1];
const leadZ = mono([
	[0, Z0],
	[WALK0, Z0],
	[STOP1, 0.1],
	[GO2, 0.1],
	[STOP2, GAP_Z],
	[GO3, GAP_Z],
	[T('w:O4-01:twenty') - 3 * LAG, S29 + 3 * SPACE],
	[T('w:O4-01:thirty') - 3 * LAG, S30 + 3 * SPACE],
	[FALL.s - 3 * LAG, ZEND],
	[999, ZEND],
]);
const zOf = (i: number, t: number) => leadZ(t - i * LAG) - i * SPACE;
const vOf = (i: number, t: number) => (zOf(i, t + 0.04) - zOf(i, t - 0.04)) / 0.08;
export const groundY = (z: number) => ST.curb * (1 - ease((z + ST.roadZ + 0.12) / 0.2));

// ---- arms swing against the legs (the rig doesn't do it by itself) ----
const swingArms = (ph: number, st: number, k = 1): Partial<KidPose> => ({
	armL: [-0.42 * st * Math.sin(ph) * k + 0.04, 0.07],
	armR: [0.42 * st * Math.sin(ph) * k + 0.04, 0.07],
	elbowL: 0.32 + 0.25 * st * Math.max(0, -Math.sin(ph)),
	elbowR: 0.32 + 0.25 * st * Math.max(0, Math.sin(ph)),
});
const ik = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, target: V3, open = 0.4): KidPose => {
	const r = armIK(look, pos, p, side, target);
	return side > 0 ? {...p, armL: r.arm, elbowL: r.elbow, openL: open} : {...p, armR: r.arm, elbowR: r.elbow, openR: open};
};
// IK that lands the middle of the grip (not the wrist) on the target; extra sets grip size / hand aim first
const ikGrip = (look: KidLook, pos: V3, p: KidPose, side: 1 | -1, target: V3, open: number, extra: Partial<KidPose>): KidPose => {
	let q: KidPose = {...p, ...extra};
	let wt = target;
	for (let i = 0; i < 3; i++) {
		q = ik(look, pos, q, side, wt, open);
		wt = subv(target, subv(gripWorld(look, pos, q, side), handWorld(look, pos, q, side)));
	}
	return q;
};
// hold a pole upright: thumb side up, palm facing in toward the body, fingers pointing forward
const poleAim = (yaw: number, side: 1 | -1, k = 1): HandAim => ({f: rotY([0, 0, 1], yaw), n: rotY([side > 0 ? -1 : 1, 0, 0], yaw), k});
// world rotation that stands a prop's long (y) axis along the hand's grip axis
const X90 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
const inHandQ = (look: KidLook, p: KidPose, side: 1 | -1) => handQuat(look, p, side).multiply(X90);
const blinkAt = (t: number, seed: number) => {
	const per = 2.6 + hash(seed) * 2.2;
	const u = ((t + hash(seed * 3.3) * per) % per) / per;
	return u < 0.045 ? Math.sin((u / 0.045) * Math.PI) : 0;
};
const spring = (t: number, at: number, dur = 0.5) => {
	const d = t - at;
	if (d < 0 || d > dur * 2.2) return 0;
	return Math.exp(-d / (dur * 0.45)) * Math.sin(Math.min(d / dur, 1) * Math.PI * 0.5 + d * 2) * (d < 0.06 ? d / 0.06 : 1);
};
const kick = (t: number, at: number, up = 0.07, down = 0.55) => (t < at ? 0 : t < at + up ? (t - at) / up : Math.exp(-(t - at - up) / (down * 0.4)));

// =====================================================================
// Mrs. Stillwell's path (precomputed at 60 Hz once: pure functions of t, identical in every tab)
// =====================================================================
const STILL0: V3 = [0, 0, 0.35];
export const INH_END: V3 = [2.3, 0.017, 2.52];
const OW_FALL: V3 = [KX[3], 0, GAP_Z + 0.16];
const SW_KNEEL: V3 = [KX[3] + 0.66, 0, GAP_Z + 1.42];
const PICK: V3 = [2.14, 0, 2.88];
const SW1 = T('S4-01') - 0.5;
const SW_A: V3 = [-0.74, 0, -0.55];
const S2E = T('S4-02e');
const WALK_IN = T('O4-02') + 1.0;
const PICK_T = KNEEL.s + 0.9;
const leoAt = (t: number): V3 => [KX[0], 0, zOf(0, t)];
const pathAt = (pts: V3[], u: number): {p: V3; dir: V3} => {
	const seg: number[] = [];
	let tot = 0;
	for (let i = 0; i < pts.length - 1; i++) {
		const l = dist2(pts[i], pts[i + 1]);
		seg.push(l);
		tot += l;
	}
	let s = clamp01(u) * tot;
	for (let i = 0; i < seg.length; i++) {
		if (s <= seg[i] || i === seg.length - 1) {
			const k = seg[i] > 0 ? clamp01(s / seg[i]) : 1;
			return {p: lerp3(pts[i], pts[i + 1], k), dir: subv(pts[i + 1], pts[i])};
		}
		s -= seg[i];
	}
	return {p: pts[pts.length - 1], dir: [0, 0, 1]};
};
type SwRaw = {pos: V3; face: number | null; lean: number; crouch: number; kneel: number; back?: boolean};
const swRaw = (t: number): SwRaw => {
	const L = zOf(0, t);
	const front: V3 = [0, 0, L + 0.86];
	const ava: V3 = [KX[2], 0, zOf(2, t)];
	const B: V3 = [KX[2] - 0.62, 0, ava[2] - 0.15];
	const C: V3 = [-1.0, 0, GAP_Z + 0.06];
	const side: V3 = [-0.64, 0, L + 0.05];
	if (t < SW1) return {pos: STILL0, face: Math.PI, lean: 0, crouch: 0, kneel: 0};
	if (t < SW1 + 2.6) {
		const {p, dir} = pathAt([STILL0, SW_A], ease((t - SW1) / 2.6));
		return {pos: p, face: Math.atan2(dir[0], dir[2]), lean: 0.04, crouch: 0, kneel: 0};
	}
	if (t < HUM.s) return {pos: SW_A, face: null, lean: 0.05, crouch: 0, kneel: 0};
	if (t < HUM.s + 1.1) {
		const {p} = pathAt([SW_A, [-0.4, 0, front[2] - 0.2], front], ease((t - HUM.s) / 1.1));
		return {pos: p, face: Math.PI, lean: 0.33 * ramp(t, HUM.s + 0.4, 0.7), crouch: 0.18 * ramp(t, HUM.s + 0.4, 0.7), kneel: 0};
	}
	if (t < S2E - 0.1) {
		const dear = win(t, T('w:S4-02:dear') - 0.1, S2E, 0.3);
		return {pos: front, face: Math.PI, lean: 0.33 + 0.08 * dear, crouch: 0.18 + 0.04 * dear, kneel: 0, back: true};
	}
	if (t < S2E + 1.6) {
		const u = ease((t - (S2E - 0.1)) / 1.7);
		const {p, dir} = pathAt([front, [-0.62, 0, L + 0.35], [-0.6, 0, L - 0.5], B], u);
		return {pos: p, face: Math.atan2(dir[0], dir[2]), lean: lerp(0.33, 0.1, ramp(u, 0, 0.3)), crouch: 0.04, kneel: 0};
	}
	if (t < KNOCK.s - 0.4) return {pos: B, face: null, lean: 0.3 * ramp(t, S2E + 1.5, 0.5), crouch: 0.1, kneel: 0};
	if (t < KNOCK.s + 2.0) {
		const u = ease((t - (KNOCK.s - 0.4)) / 2.4);
		const {p, dir} = pathAt([B, [-0.5, 0, L - 0.55], [-0.75, 0, L + 0.06], C], u);
		return {pos: p, face: Math.atan2(dir[0], dir[2]), lean: 0.08, crouch: 0, kneel: 0};
	}
	if (t < GO3) {
		const cr = win(t, KNOCK.s + 2.1, T('L4-03') + 0.3, 0.6);
		return {pos: C, face: null, lean: 0.12 + 0.3 * cr, crouch: 0.55 * cr, kneel: 0};
	}
	if (t < WALK_IN) {
		const k = ramp(t, GO3, 0.7);
		return {pos: lerp3(C, side, k), face: null, lean: 0.12, crouch: 0, kneel: 0};
	}
	// bend down for the inhaler (starting on her last step), then stand back up slowly (an old lady takes
	// about a second to get up), already stepping towards Owen as she rises
	const d = ramp(t, PICK_T - 0.3, 0.6) * (1 - ramp(t, PICK_T + 0.7, 1.0));
	if (t < PICK_T) {
		const s0: V3 = [-0.64, 0, ZEND + 0.05];
		const u = (t - WALK_IN) / (PICK_T - WALK_IN);
		const {p, dir} = pathAt([s0, [-0.15, 0, ZEND + 0.72], [1.0, 0, ZEND + 0.82], PICK], ease(u));
		return {pos: p, face: Math.atan2(dir[0], dir[2]), lean: 0.1 + 1.15 * d, crouch: d, kneel: 0};
	}
	if (t < PICK_T + 1.2) return {pos: PICK, face: faceTo(PICK, INH_END), lean: 0.1 + 1.15 * d, crouch: d, kneel: 0};
	const u = ease((t - (PICK_T + 1.2)) / 1.1);
	const p = lerp3(PICK, SW_KNEEL, u);
	// ease the turn from the inhaler round to Owen instead of starting it at full speed
	const f0 = faceTo(PICK, INH_END);
	const turn = f0 + wrapPi(faceTo(p, OW_FALL) - f0) * ease((t - (PICK_T + 1.15)) / 0.8);
	return {pos: p, face: turn, lean: 0.1 + 0.15 * u + 1.15 * d, crouch: d, kneel: ease((t - (PICK_T + 1.6)) / 0.9)};
};
// facing when she is not walking: toward whoever she is tormenting
const swWantYaw = (t: number, p: V3): number => {
	if (t < HUM.s) return faceTo(p, leoAt(t));
	if (t < KNOCK.s) return faceTo(p, [KX[2], 0, zOf(2, t)]);
	if (t < GO3) return faceTo(p, [-0.1, 0, GAP_Z]);
	if (t < FALL.s) return 0.3;
	return faceTo(p, OW_FALL);
};
const HZ = 60;
const N = Math.ceil(plan.dur * HZ) + 2;
let SW_TAB: {x: Float32Array; z: Float32Array; rot: Float32Array; dist: Float32Array} | null = null;
const swTable = () => {
	if (SW_TAB) return SW_TAB;
	const x = new Float32Array(N);
	const z = new Float32Array(N);
	const rot = new Float32Array(N);
	const dist = new Float32Array(N);
	let r = Math.PI;
	for (let i = 0; i < N; i++) {
		const t = i / HZ;
		const s = swRaw(t);
		x[i] = s.pos[0];
		z[i] = s.pos[2];
		const want = s.face ?? swWantYaw(t, s.pos);
		// turn smoothly (an old woman doesn't snap round)
		const d = wrapPi(want - r);
		r += d * (1 - Math.exp(-6 / HZ));
		rot[i] = r;
		if (i > 0) {
			const dx = x[i] - x[i - 1];
			const dz = z[i] - z[i - 1];
			const fwd = dx * Math.sin(r) + dz * Math.cos(r);
			dist[i] = dist[i - 1] + (Math.abs(fwd) > 1e-6 ? Math.sign(fwd) : 0) * Math.hypot(dx, dz);
		}
	}
	SW_TAB = {x, z, rot, dist};
	return SW_TAB;
};
const tab = (a: Float32Array, t: number) => {
	const f = clamp01(t / ((N - 1) / HZ)) * (N - 1);
	const i = Math.min(N - 2, Math.floor(f));
	const k = f - i;
	return a[i] * (1 - k) + a[i + 1] * k;
};
const swSpeed = (t: number) => Math.abs(tab(swTable().dist, t + 0.05) - tab(swTable().dist, t - 0.05)) / 0.1;

// =====================================================================
// small props
// =====================================================================
const Inhaler: React.FC<{p: V3; r?: V3; q?: THREE.Quaternion}> = ({p, r = [0, 0, 0], q}) => (
	<group position={p} rotation={q ? undefined : r} quaternion={q}>
		<Part g={G.rbox(0.032, 0.062, 0.026, 0.008, 2)} c="#2f7fe0" ink={0.004} />
		<Part g={G.rbox(0.03, 0.022, 0.034, 0.007, 2)} c="#2f7fe0" p={[0, -0.03, 0.022]} ink={0.004} />
		<Part g={G.cyl(0.012, 0.012, 0.05, 10)} c="#d9dde3" p={[0, 0.045, 0]} ink={0.003} />
	</group>
);
const Whistle: React.FC<{p: V3; yaw: number}> = ({p, yaw}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.capsule(0.011, 0.03, 10)} c="#c9ced6" r={[Math.PI / 2, 0, 0]} ink={0.003} shadow={false} />
		<Part g={G.sphere(0.016, 10)} c="#c9ced6" p={[0, 0.002, -0.018]} ink={0.003} shadow={false} />
	</group>
);
const BlobShadow: React.FC<{p: V3; r?: number}> = ({p, r = 0.22}) => (
	<mesh position={[p[0], p[1] + 0.006, p[2]]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.circle(r, 18)} material={mat('#3a3f4a', {flat: true, opacity: 0.35})} />
);

// =====================================================================
// the school crowd: they stare at the sign, surge off the curb at the whistle, and freeze mid-step
// =====================================================================
type CrowdKid = {i: number; x: number; z: number; row: number; look: KidLook; umb: string | null; ph0: number};
const CROWD: CrowdKid[] = (() => {
	const out: CrowdKid[] = [];
	const cols = [...Array.from({length: 7}, (_, i) => -4.6 + i * 0.64), ...Array.from({length: 6}, (_, i) => 2.1 + i * 0.62)];
	const avoid: [number, number][] = [
		[-2.3, -4.0],
		[4.4, -4.2],
	];
	let n = 0;
	cols.forEach((cx, ci) => {
		for (let r = 0; r < 5; r++) {
			const x = cx + (hash(ci * 9.1 + r * 3.7) - 0.5) * 0.16;
			const z = -3.92 - r * 0.64 + (hash(ci * 4.3 + r * 7.9) - 0.5) * 0.14;
			if (avoid.some(([ax, az]) => Math.hypot(x - ax, z - az) < 0.42)) continue;
			const umbs = ['#e8c232', '#2f6fbf', '#3aa07a', '#7a52c4', '#f2f2ee', '#e86fa6'];
			const umb = hash(n * 5.17 + 2) > 0.8 ? umbs[Math.floor(hash(n * 2.3) * umbs.length)] : null;
			out.push({i: n, x, z, row: r, look: extraLook(n + 3), umb, ph0: hash(n * 1.7) * 6.28});
			n++;
		}
	});
	return out;
})();
const SIGN_SEEN: V3 = [0.3, 2.85, 0.25];
const crowdPose = (c: CrowdKid, t0: number): {pos: V3; pose: KidPose; umbP?: V3} => {
	const t = Math.min(t0, FZ);
	const go = BLOW + 0.3 + c.row * 0.14 + hash(c.i * 3.1) * 0.12;
	// the rush at the whistle: a jog start, accelerating to ~1.15 m/s
	const d = t < go ? 0 : Math.max(0, (t - go) * 1.15 - 0.17 * (1 - Math.exp(-(t - go) / 0.15)));
	const z = c.z + d;
	const pos: V3 = [c.x, groundY(z), z];
	const run = d > 0 ? ease(Math.min(1, (t - go) / 0.3)) : 0;
	const st = run * 0.92;
	const ph = c.ph0 + (d / 0.8) * Math.PI * 2;
	const hc = headCenter(c.look, pos, {});
	const yawTo = faceTo(hc, SIGN_SEEN);
	const bodyYaw = d > 0 ? 0 : yawTo * 0.45;
	const pitch = -Math.atan2(SIGN_SEEN[1] - hc[1], dist2(hc, SIGN_SEEN)) * 0.8;
	const chat = t < BLOW && hash(c.i * 7.7) > 0.7 ? 0.35 + 0.35 * Math.sin(t * 9 + c.i) : 0;
	let pose: KidPose = {
		rotY: bodyYaw,
		walkPh: ph,
		stride: st,
		headYaw: wrapPi(yawTo - bodyYaw) * 0.85 + (t < BLOW ? nz(t * 0.3, c.i) * 0.08 : 0),
		headPitch: pitch,
		blink: t0 >= FZ ? 0 : blinkAt(t, c.i + 40),
		eyeScale: t0 >= FZ ? 1.04 : 1,
		pupil: [0, 0.25],
		mouth: t0 >= FZ ? 'o' : 'line',
		talk: t0 >= FZ ? 0.12 : chat,
		// jogging: body leans into the run, elbows bent ~90 degrees, arms pump opposite the legs
		lean: run * 0.15,
		armL: [-0.62 * st * Math.sin(ph) + 0.12 * run + 0.04, 0.08 + 0.04 * run],
		armR: [0.62 * st * Math.sin(ph) + 0.12 * run + 0.04, 0.08 + 0.04 * run],
		elbowL: 0.32 + run * (0.95 + 0.25 * Math.max(0, -Math.sin(ph))),
		elbowR: 0.32 + run * (0.95 + 0.25 * Math.max(0, Math.sin(ph))),
	};
	let umbP: V3 | undefined;
	if (c.umb) {
		const target = addv(pos, rotY([0.12, 1.12, 0.2], bodyYaw));
		pose = ik(c.look, pos, pose, 1, target, 0.1);
		pose = {...pose, gripL: 0.01, aimL: poleAim(bodyYaw, 1)};
		umbP = subv(gripWorld(c.look, pos, pose, 1), [0, 0.25, 0]);
	}
	return {pos, pose, umbP};
};

// =====================================================================
// the frame
// =====================================================================
const fearOf = (head: V3, sw: V3, base: number) => clamp01(base + (1 - clamp01((Math.hypot(head[0] - sw[0], head[1] - sw[1], head[2] - sw[2]) - 0.45) / 1.4)) * 0.75);
const shutAt = [SHUT + 0.42, SHUT + 0.03, SHUT + 0.1, SHUT];
const loud = new Set(['M4-01', 'O4-02', 'A4-02', 'O4-AH']);
const lineOf = (spk: string, t: number) => plan.lines.find((l) => l.spk === spk && t >= l.s - 0.05 && t <= l.e + 0.05);

export const frameAt = (t: number): Frame => {
	const frozen = t >= FZ;
	const grey = ramp(t, FZ - 0.05, 0.45);
	const tg: Record<string, V3> = {};
	const heroExtra: React.ReactNode[] = [];
	const extra: React.ReactNode[] = [];

	// ---------------- Mrs. Stillwell ----------------
	const S = swTable();
	const swP: V3 = [tab(S.x, t), 0, tab(S.z, t)];
	const raw = swRaw(t);
	const swRot = tab(S.rot, t);
	const swV = swSpeed(t);
	const swDist = tab(S.dist, t);
	const swSt = clamp01(swV / 0.5) * 0.6;
	const swPh = (swDist / 0.8) * Math.PI * 2;
	let sw: KidPose = {
		rotY: swRot,
		walkPh: swPh,
		stride: swSt,
		lean: raw.lean + 0.04 * swSt,
		crouch: raw.crouch,
		kneel: raw.kneel,
		// talking mouth through her lines (it closes between syllables); her closed smile otherwise and while humming
		mouth: lineOf('STILLWELL', t) && !win(t, T('S4-HUM'), T('S4-HUMe'), 0.08) ? 'o' : 'smile',
		grin: 1 + 0.35 * win(t, T('w:S4-04:open') - 0.1, T('S4-04e') + 0.4, 0.3),
		// humming is done with the lips closed: barely any jaw while she hums
		talk: talkOf('STILLWELL', t) * (1 - win(t, T('S4-HUM'), T('S4-HUMe'), 0.08)),
		vowel: shapeOf('STILLWELL', t),
		blink: blinkAt(t, 7) * (t < FZ ? 1 : 0.6),
		headRoll: 0.16 * Math.sin(t * 0.45) + (t > HUM.s ? 0.12 : 0),
		...swingArms(swPh, swSt, 0.6),
	};
	// her head follows her victim
	const victimHead = (): V3 => {
		if (t < SHUT) return [0, 1.3, Z0];
		if (t < KNOCK.s - 0.4) return t > S2E && t < KNOCK.s ? [KX[2], 1.3, zOf(2, t)] : [0, 1.3, zOf(0, t)];
		if (t < GO3) return t < T('J4-01e') ? [-0.45, 0.05, GAP_Z] : [0, 1.3, zOf(0, t)];
		if (t < FALL.s) return [0, 1.3, zOf(0, t)];
		return [OW_FALL[0], 0.55, OW_FALL[2] + 0.6];
	};
	{
		const hc = headCenter(STILLWELL, swP, sw);
		const v = victimHead();
		const yaw = wrapPi(faceTo(hc, v) - swRot);
		sw.headYaw = Math.max(-1.25, Math.min(1.25, yaw));
		const pitch = Math.atan2(hc[1] - v[1], Math.max(0.2, dist2(hc, v)));
		sw.headPitch = Math.max(-0.5, Math.min(0.9, pitch)) - (raw.lean + raw.crouch * 0.35) * 0.6 + 0.05 * nodOf('STILLWELL', t);
	}
	// the sign (right hand): held high over the school, then carried at her side, then planted
	let signP: V3;
	let signYaw = swRot;
	if (t < FZ + 0.5) {
		const hand = addv(swP, rotY([-0.3, 1.6 - 0.04 * Math.sin(t * 0.8), 0.14], swRot));
		sw = ik(STILLWELL, swP, sw, -1, hand, 0.0);
		sw = {...sw, gripR: 0.018, aimR: poleAim(swRot, -1)};
		signP = subv(gripWorld(STILLWELL, swP, sw, -1), [0, 0.5, 0]);
	} else if (raw.kneel > 0.01) {
		const plant = addv(swP, rotY([-0.42, 0, 0.12], swRot));
		sw = ikGrip(STILLWELL, swP, sw, -1, [plant[0], 0.62 + 0.25 * (1 - raw.kneel), plant[2]], 0.0, {gripR: 0.018, aimR: poleAim(swRot, -1)});
		signP = plant;
	} else {
		const lower = ease((t - (FZ + 0.5)) / 0.8);
		const hi = addv(swP, rotY([-0.3, 1.6, 0.14], swRot));
		const lo = addv(swP, rotY([-0.33, 0.82 + 0.02 * Math.sin(swPh), 0.08], swRot));
		sw = ik(STILLWELL, swP, sw, -1, lerp3(hi, lo, lower), 0.0);
		sw = {...sw, gripR: 0.018, aimR: poleAim(swRot + 0.25 * lower, -1)};
		signP = subv(gripWorld(STILLWELL, swP, sw, -1), [0, lerp(0.5, 0.64, lower), 0]);
		signP[1] = Math.max(0.01, signP[1]);
		signYaw = swRot + 0.25 * lower;
	}
	heroExtra.push(<StopSign key="sign" p={signP} yaw={signYaw} />);
	tg.SIGN = [signP[0], signP[1] + 1.55 + 0.22, signP[2]];
	// whistle at her lips until the world stops
	const swHead = headCenter(STILLWELL, swP, sw);
	const hy = swRot + (sw.headYaw ?? 0);
	if (t < FZ + 0.6) {
		const m = addv(swHead, rotY([0, -0.065, 0.13], hy));
		heroExtra.push(<Whistle key="wh" p={m} yaw={hy} />);
		sw = {...sw, mouth: 'o', talk: t > BLOW - 0.05 && t < BLOW + 1.4 ? 0.25 : 0.12, grin: 0};
	}
	// her left hand: the 4 badges ("room for four more"), the inhaler
	const leo0: V3 = [KX[0], groundY(zOf(0, t)), zOf(0, t)];
	if (t > GO3 + 0.8 && t < FALL.s + 0.2) {
		const lh = headCenter(LEO, leo0, {});
		const show = win(t, T('S4-03') - 0.4, FALL.s + 0.1, 0.5);
		const hold = addv(swP, rotY([0.24, 0.9, 0.2], swRot));
		const offer: V3 = addv(lh, [-0.16, -0.1, 0.2]);
		sw = ik(STILLWELL, swP, sw, 1, lerp3(hold, offer, show), 0.2);
		sw = {...sw, gripL: 0.008};
		const hp = gripWorld(STILLWELL, swP, sw, 1);
		[-1.5, -0.5, 0.5, 1.5].forEach((k, i) => heroExtra.push(<Badge key={'bd' + i} p={addv(hp, rotY([k * 0.03, 0.045 + Math.abs(k) * -0.008 + 0.004 * Math.sin(t * 7 + i), 0.012], swRot))} r={[0.2, swRot + k * 0.18, k * 0.12]} s={0.85} />));
		tg.BADGES = addv(hp, [0, 0.05, 0]);
	}
	// ---------------- the inhaler ----------------
	let inhP: V3 | null = null;
	let inhR: V3 = [0, 0, 0];
	let inhQ: THREE.Quaternion | undefined;

	// ---------------- the four kids ----------------
	const actors: Actor[] = [];
	const pos: V3[] = [];
	const poses: KidPose[] = [];
	const yaws: number[] = [];
	for (let i = 0; i < 4; i++) {
		const look = LOOKS[i];
		const key = KEYS[i];
		const z = zOf(i, t);
		const v = vOf(i, t);
		const x = KX[i] + (t > WALK0 ? nz(t * 0.4, i * 3) * 0.02 : 0);
		let p: V3 = [x, groundY(z), z];
		const st = clamp01(v / 0.22) * 0.62;
		const ph = ((z - Z0) / 0.58) * Math.PI * 2 + i * 1.3;
		const shut = t >= shutAt[i];
		const head0 = headCenter(look, p, {});
		const fear = shut ? fearOf(head0, swHead, 0.35) : 0;
		const ln = lineOf(key, t);
		const talk = talkOf(key, t);
		// facing: before the hold they talk to each other; then all face the crossing
		let yaw = 0;
		if (t < GRAB + 0.5) {
			const preYaw = [1.95, -0.85, -0.5, -0.35][i];
			yaw = lerp(preYaw, 0, ease((t - (GRAB - 0.1)) / 0.6));
		}
		let pose: KidPose = {
			rotY: yaw,
			walkPh: ph,
			stride: st,
			// fingers never freeze: a slow, small open/close (well under 1 Hz)
			openL: 0.34 + 0.07 * Math.sin(t * 0.83 + i * 1.7),
			openR: 0.34 + 0.07 * Math.sin(t * 0.71 + i * 2.3 + 1),
			lean: 0.05 + 0.06 * fear,
			blink: shut ? 1 : blinkAt(t, i * 5 + 1),
			squeeze: shut ? 0.45 + 0.5 * fear : 0,
			brow: shut ? 0.7 + 0.3 * fear : 0.45,
			mouth: ln ? (loud.has(ln.id) ? 'shout' : 'o') : shut ? 'frown' : 'line',
			talk,
			shiver: shut ? 0.25 + 0.75 * fear : 0,
			tearT: t,
			headPitch: shut ? 0.12 : 0,
			headYaw: 0,
			...swingArms(ph, st, 0.4),
		};
		// --- acting, per kid ---
		if (i === 0) {
			// LEO
			if (t < GRAB + 0.4) {
				pose.headYaw = 0.35 + 0.15 * Math.sin(t * 0.7);
				const dont = win(t, T('w:L4-01:don') - 0.15, T('L4-01e') + 0.2, 0.25);
				pose.armR = [0.9 * dont + 0.05, 0.2];
				pose.elbowR = 0.6 + 0.8 * dont;
				pose.openR = 1;
				// a real stop hand: fingers up, palm out toward the others
				pose.aimR = {f: rotY([0.1, 1, 0.25], yaw), n: rotY([-0.15, 0.1, 1], yaw), k: dont};
				pose.brow = -0.3 * dont + 0.6 * (1 - dont);
			}
			const recoil = kick(t, T('S4-02') - 0.02, 0.12, 0.9) + 0.6 * kick(t, T('w:S4-02:dear') - 0.05, 0.1, 0.6);
			const jolt = kick(t, KNOCK.s + 0.05, 0.06, 0.35) + kick(t, KNOCK.s + 0.62, 0.06, 0.35);
			const onJay = win(t, T('J4-01') - 0.1, T('L4-03e') + 0.3, 0.4);
			const sorry = win(t, T('L4-03') - 0.1, T('M4-02') + 1.0, 0.5);
			const back = win(t, T('M4-02') + 0.3, T('w:L4-04:walking'), 0.4);
			const beside = win(t, T('S4-03') - 0.1, FALL.s + 0.1, 0.4);
			const fallTurn = win(t, FALL.s + 0.1, CARD.s + 1, 0.35);
			pose.lean = (pose.lean ?? 0) - 0.16 * recoil + 0.1 * onJay;
			// he lifts his head a little to speak to Jayden (so his face and mouth show), then looks down again
			const speakUp = win(t, T('L4-03') - 0.1, T('L4-03e') + 0.1, 0.35);
			pose.headPitch = (pose.headPitch ?? 0) - 0.3 * recoil + 0.35 * jolt + 0.32 * onJay - 0.1 * beside - 0.2 * speakUp;
			pose.headYaw = (pose.headYaw ?? 0) + 0.25 * recoil + 0.95 * back + 0.55 * beside + 0.85 * fallTurn;
			pose.rotY = (pose.rotY ?? 0) + 0.35 * back + 0.3 * fallTurn;
			pose.crouch = 0.1 * jolt + 0.12 * onJay;
			pose.tears = Math.max(sorry, 0.7 * fallTurn);
			if (onJay > 0.5 && !ln) pose.mouth = 'o';
			pose.squeeze = Math.min(1, (pose.squeeze ?? 0) + 0.3 * recoil + 0.2 * beside);
			pose.shiver = Math.min(1, (pose.shiver ?? 0) + 0.4 * onJay);
		} else if (i === 1) {
			// MIA
			if (t < GRAB + 0.4) {
				pose.headYaw = 0.1 * Math.sin(t * 0.9);
				const three = win(t, T('w:M4-01:three') - 0.2, T('M4-01e'), 0.3);
				pose.armR = [0.85 * three + 0.05, 0.55 * three + 0.07];
				pose.elbowR = 0.3;
				pose.openR = 1;
				// palm up and open, presenting the crowd
				pose.aimR = {f: rotY([-0.75, 0.1, 0.65], yaw), n: [0, 1, 0], k: 0.85 * three};
				pose.headYaw = (pose.headYaw ?? 0) - 0.5 * win(t, T('w:M4-01:three'), T('w:M4-01:we'), 0.3);
				pose.brow = 0.9;
			}
			const slip = win(t, T('M4-02') - 0.1, T('w:L4-04:got') + 0.1, 0.4);
			pose.headPitch = (pose.headPitch ?? 0) + 0.25 * slip;
			pose.headYaw = (pose.headYaw ?? 0) - 0.4 * slip + 0.7 * win(t, FALL.s + 0.15, CARD.s + 1, 0.35);
			pose.squeeze = Math.min(1, (pose.squeeze ?? 0) + 0.3 * slip);
		} else if (i === 2) {
			// AVA
			if (t < GRAB + 0.4) {
				pose.armL = [0.35, -0.12];
				pose.elbowL = 1.95;
				pose.armR = [0.35, -0.12];
				pose.elbowR = 1.95;
				pose.headYaw = -0.2;
				pose.shiver = 0.3;
			}
			const cold = win(t, S2E + 0.2, KNOCK.s + 0.4, 0.5);
			const turn = win(t, T('A4-02') - 0.2, CARD.s + 1, 0.3);
			pose.shiver = Math.min(1, (pose.shiver ?? 0) + 0.6 * cold);
			pose.headYaw = (pose.headYaw ?? 0) + 0.45 * cold + 0.7 * turn + 0.5 * win(t, FALL.s + 0.15, T('A4-02'), 0.3);
			pose.headRoll = -0.18 * cold;
			pose.rotY = (pose.rotY ?? 0) + 0.85 * turn;
		} else {
			// OWEN: wheezing, counting, then the fall
			const wheeze = shut ? 0.25 + 0.25 * Math.max(0, Math.sin(t * 5.2)) : 0;
			if (!ln && t > SHUT) pose.mouth = 'o';
			if (!ln && t > SHUT) pose.talk = Math.max(pose.talk ?? 0, wheeze * 0.5);
			if (t >= FALL.s) {
				const u = clamp01((t - FALL.s) / 0.5);
				const fall = ease(u);
				p = lerp3(p, OW_FALL, ease(clamp01((t - FALL.s) / 0.35)));
				pose = {
					...pose,
					rotY: 0.08 * fall,
					walkPh: ph,
					stride: st * (1 - fall),
					lean: lerp(0.05, 0.9, ease(clamp01(u * 2))),
					fours: ease(clamp01((u - 0.3) / 0.7)),
					dip: 0.16,
					headPitch: lerp(0.1, -1.05, fall) + 0.08 * Math.sin(t * 5.2),
					headYaw: 0.2 * Math.sin(t * 0.9) * clamp01(t - FALL.s - 1),
					shiver: 0.9,
					squeeze: 0.95,
					brow: 1,
					tears: ramp(t, T('O4-02'), 1),
				};
				if (!ln) {
					pose.mouth = 'o';
					pose.talk = 0.35 + 0.3 * Math.max(0, Math.sin(t * 6.1));
				}
			}
			// eyelids fluttering, nearly opening
			if (t > FLUT.s - 0.1) {
				const f1 = Math.sin(t * 23) * 0.5 + 0.5;
				const f2 = Math.sin(t * 7.1) * 0.5 + 0.5;
				pose.blink = 1 - (0.25 * f1 * f2 + 0.3 * clamp01((t - (FLUT.e - 0.9)) / 0.7));
				pose.squeeze = 0.2;
			} else if (t > T('w:S4-04:open')) pose.blink = 0.96 + 0.04 * Math.sin(t * 31);
		}
		// --- speech life: mouth shape from the voice, small nods and brow lifts on the stressed words ---
		if (ln) {
			pose.vowel = shapeOf(key, t);
			const nd = nodOf(key, t);
			pose.headPitch = (pose.headPitch ?? 0) + 0.06 * nd;
			pose.headRoll = (pose.headRoll ?? 0) + 0.035 * Math.sin(t * 2.1 + i) * talk;
			if (!shut) pose.brow = (pose.brow ?? 0) + 0.25 * Math.max(0, nd);
		}
		// --- the gasp when the whistle blows: the head snaps back, brows jump ---
		const gk = kick(t, T('G-' + key) - 0.04, 0.08, 0.7);
		if (gk > 0.001) {
			pose.headPitch = (pose.headPitch ?? 0) - 0.16 * gk;
			pose.brow = Math.max(pose.brow ?? 0, 0.9 * gk);
			pose.lean = (pose.lean ?? 0) - 0.05 * gk;
		}
		pos.push(p);
		poses.push(pose);
		yaws.push(pose.rotY ?? 0);
	}
	// ---- the hands: k's left hand holds k+1's right hand (single file, echelon right) ----
	const hold = clamp01((t - GRAB) / 0.35);
	const owenFell = t >= FALL.s + 0.08;
	for (let k = 0; k < 3; k++) {
		if (hold <= 0) break;
		if (k === 2 && owenFell) continue;
		const a = addv(pos[k], rotY([0.2, 0, 0], yaws[k]));
		const b = addv(pos[k + 1], rotY([-0.2, 0, 0], yaws[k + 1]));
		const gy = Math.max(pos[k][1], pos[k + 1][1]);
		const J: V3 = [(a[0] + b[0]) / 2, gy + 0.77 + 0.012 * Math.sin(t * 2.2 + k), (a[2] + b[2]) / 2];
		const d = subv(b, a);
		const dl = Math.hypot(d[0], d[2]) || 1;
		const u: V3 = [d[0] / dl, 0, d[2] / dl];
		let gap = 0.025;
		if (k === 0) gap += 0.045 * win(t, T('w:M4-02:hand') - 0.2, T('w:L4-04:got'), 0.5) * (0.6 + 0.4 * Math.sin(t * 3));
		// real hand-holding: the left kid's hand in front, palm turned back; the right kid's behind, palm forward;
		// palms together, fingers angled across and wrapped round the edge of the other hand
		const fw: V3 = [-u[2], 0, u[0]];
		const ja = addv(subv(J, scalev(u, gap)), scalev(fw, 0.016));
		const jb = subv(addv(J, scalev(u, gap)), scalev(fw, 0.016));
		const hk = ease(hold);
		// before the grab the arms are where the acting put them
		const ha = handWorld(LOOKS[k], pos[k], poses[k], 1);
		const hb = handWorld(LOOKS[k + 1], pos[k + 1], poses[k + 1], -1);
		poses[k] = ik(LOOKS[k], pos[k], poses[k], 1, lerp3(ha, ja, hk), lerp(0.35, 0.27, hk));
		poses[k + 1] = ik(LOOKS[k + 1], pos[k + 1], poses[k + 1], -1, lerp3(hb, jb, hk), lerp(0.35, 0.27, hk));
		poses[k].aimL = {f: [u[0] * 0.62, -0.78, u[2] * 0.62], n: scalev(fw, -1), k: hk};
		poses[k + 1].aimR = {f: [-u[0] * 0.62, -0.78, -u[2] * 0.62], n: fw, k: hk};
		if (k === 0) tg.HANDS1 = J;
		if (k === 1) tg.HANDS2 = J;
	}
	// Leo's free right hand gropes ahead in the dark
	if (t > SHUT + 0.3) {
		const g = ramp(t, SHUT + 0.3, 0.6);
		const target = addv(pos[0], rotY([-0.14 + 0.04 * Math.sin(t * 0.9), 0.98 + 0.05 * Math.sin(t * 1.3), 0.36 + 0.06 * Math.sin(t * 0.7)], yaws[0]));
		const cur = handWorld(LEO, pos[0], poses[0], -1);
		const guard = win(t, HUM.s + 0.8, S2E + 0.5, 0.5) + win(t, T('S4-03') - 0.5, FALL.s, 0.5);
		const chest = addv(pos[0], rotY([-0.07, 0.98 + 0.01 * Math.sin(t * 9), 0.17], yaws[0]));
		poses[0] = ik(LEO, pos[0], poses[0], -1, lerp3(cur, lerp3(target, chest, clamp01(guard)), g), lerp(1, 0.2, clamp01(guard)));
	}
	// Owen's left hand clutches his inhaler (Ava's left reaches back for him after the fall)
	if (t < FALL.s + 0.12) {
		const chest = addv(pos[3], rotY([0.1, 0.9, 0.17], yaws[3]));
		poses[3] = ikGrip(OWEN, pos[3], poses[3], 1, chest, 0.15, {gripL: 0.016});
		inhP = gripWorld(OWEN, pos[3], poses[3], 1);
		inhQ = inHandQ(OWEN, poses[3], 1);
	} else {
		// it flies out of his hand, lands, skids... until she picks it up
		const t0 = FALL.s + 0.12;
		const from = addv(OW_FALL, [0.12, 0.75, 0.25]);
		const land: V3 = [1.95, 0.017, 2.02];
		if (t < t0 + 0.42) {
			const u = (t - t0) / 0.42;
			const q = lerp3(from, land, u);
			inhP = [q[0], q[1] + Math.sin(u * Math.PI) * 0.28 * (1 - u * 0.2), q[2]];
			inhR = [u * 9, u * 4, 0];
		} else if (t < PICK_T + 0.45) {
			const u = 1 - Math.exp(-(t - t0 - 0.42) / 0.18);
			inhP = lerp3(land, INH_END, u);
			inhR = [Math.PI / 2, 2.1 + u * 1.5, 0];
		} else {
			// in her left hand: carried at her side, held out to Owen as she kneels, down on the road while
			// she is still bent over it (all blended, so the hand never jumps)
			const carry = addv(swP, rotY([0.22, 0.85, 0.22], swRot));
			let target: V3 = carry;
			if (raw.kneel > 0) {
				const face: V3 = headCenter(OWEN, pos[3], poses[3]);
				const toHer = subv(swP, OW_FALL);
				const l = Math.hypot(toHer[0], toHer[2]);
				const near = 0.26 - 0.06 * win(t, T('w:S4-04:take') - 0.1, 99, 0.6);
				const kt: V3 = [face[0] + (toHer[0] / l) * near, 0.5 + 0.03 * Math.sin(t * 1.4), face[2] + (toHer[2] / l) * near];
				target = lerp3(carry, kt, raw.kneel);
			}
			target = lerp3(target, addv(INH_END, [0, 0.022, 0]), ease((raw.crouch - 0.15) / 0.7));
			sw = ikGrip(STILLWELL, swP, sw, 1, target, 0.15, {gripL: 0.016});
			const hp = gripWorld(STILLWELL, swP, sw, 1);
			// the grab: the inhaler slides the last few centimetres into her fingers and turns to lie in the grip
			const grab = ease((t - (PICK_T + 0.45)) / 0.25);
			inhP = lerp3(INH_END, hp, grab);
			const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 2.1 + 1.5, 0));
			inhQ = q0.slerp(inHandQ(STILLWELL, sw, 1), grab);
		}
	}
	// pick-up: her arm reaches down to the inhaler on the road (eased in from wherever the arm was)
	if (t >= PICK_T - 0.15 && t < PICK_T + 0.45) {
		const cur = gripWorld(STILLWELL, swP, {...sw, gripL: 0.016}, 1);
		const u = ease((t - (PICK_T - 0.15)) / 0.4);
		sw = ikGrip(STILLWELL, swP, sw, 1, lerp3(cur, addv(INH_END, [0, 0.022, 0]), u), lerp(0.6, 0.25, ease((t - (PICK_T + 0.2)) / 0.25)), {gripL: 0.016});
	}
	// Owen on the road: both hands on the asphalt, the right one sweeping for the inhaler
	if (t >= FALL.s) {
		const p3 = pos[3];
		const u = ease(clamp01((t - FALL.s - 0.1) / 0.35));
		const sweep = win(t, T('O4-02') - 0.3, KNEEL.s + 1, 0.5);
		const lH: V3 = [p3[0] + 0.15, 0.024, p3[2] + 0.42];
		const rH: V3 = [p3[0] - 0.15 + 0.1 * sweep * Math.sin(t * 2.3), 0.024, p3[2] + 0.42 + 0.08 * sweep * Math.sin(t * 1.7 + 1)];
		const curL = handWorld(OWEN, p3, poses[3], 1);
		const curR = handWorld(OWEN, p3, poses[3], -1);
		poses[3] = ik(OWEN, p3, poses[3], 1, lerp3(curL, lH, u), 0.9);
		poses[3] = ik(OWEN, p3, poses[3], -1, lerp3(curR, rH, u), 0.9);
		// palms flat on the asphalt, fingers forward and a little out
		const fy = poses[3].rotY ?? yaws[3];
		poses[3].aimL = {f: rotY([0.25, 0, 1], fy), n: [0, -1, 0], k: u};
		poses[3].aimR = {f: rotY([-0.25, 0, 1], fy), n: [0, -1, 0], k: u};
		poses[3].fingersR = [undefined, 0.9 - 0.25 * sweep * (0.5 + 0.5 * Math.sin(t * 4.1)), undefined, undefined, undefined];
		// Ava's free hand reaches back toward the sound
		const reach = win(t, T('A4-02') - 0.3, CARD.s + 1, 0.4);
		if (reach > 0) {
			const tgt = addv(pos[2], [0.35, 0.95, -0.25]);
			const cur = handWorld(AVA, pos[2], poses[2], 1);
			poses[2] = ik(AVA, pos[2], poses[2], 1, lerp3(cur, tgt, reach), 1);
		}
	}
	for (let i = 0; i < 4; i++) {
		actors.push({key: KEYS[i], look: LOOKS[i], pose: poses[i], pos: pos[i]});
		const hc = headCenter(LOOKS[i], pos[i], poses[i]);
		tg[KEYS[i] + 'FACE'] = hc;
		tg[KEYS[i] + 'FEET'] = [pos[i][0], pos[i][1] + 0.12, pos[i][2] + 0.1];
	}
	actors.push({key: 'STILL', look: STILLWELL, pose: sw, pos: swP});
	const swHead2 = headCenter(STILLWELL, swP, sw);
	tg.STILLFACE = swHead2;
	tg.CHAIN = [KX[1] + 0.2, 0.95, (zOf(0, t) + zOf(3, t)) / 2];
	tg.FWD = [0, 1.2, zOf(0, t) + 3];
	tg.CROWD = [-1.5, 1.0, -3.0];
	tg.OWENHANDS = [pos[3][0], 0.1, pos[3][2] + 0.42];
	if (inhP) {
		heroExtra.push(<Inhaler key="inh" p={inhP} r={inhR} q={inhQ} />);
		tg.INHALER = inhP;
	}
	// her breath, cold, right in their faces
	const breathOn = Math.max(win(t, HUM.s + 0.9, S2E + 0.2, 0.4), win(t, S2E + 1.3, KNOCK.s - 0.3, 0.4) * 0.8, win(t, KNEEL.s + 2.6, CARD.s, 0.5));
	if (breathOn > 0.01) {
		const fw = rotY([0, 0, 1], swRot + (sw.headYaw ?? 0));
		const mouth = addv(swHead2, addv(scalev(fw, 0.13), [0, -0.07, 0]));
		heroExtra.push(<Puffs key="br" p={mouth} t={t} dir={[fw[0], -0.15, fw[2]]} on={breathOn * 0.4} />);
	}

	// ---------------- Jayden, under stripe 31 ----------------
	const jFace = ramp(t, KNOCK.s - 0.25, 0.5) * (1 - 0.45 * ramp(t, T('L4-03e'), 1.2));
	extra.push(<FaceBulge key="jf" p={[-0.45, 0, GAP_Z]} k={jFace} talk={talkOf('JAYDEN', t)} yaw={-Math.PI / 2} />);
	const KP: V3 = [0.31, 0, GAP_Z + 0.03];
	[KNOCK.s + 0.05, KNOCK.s + 0.62].forEach((at, i) => {
		const k = t < at ? 0 : t < at + 0.08 ? (t - at) / 0.08 : t < at + 0.2 ? 1 : Math.max(0, 1 - (t - at - 0.2) / 0.22);
		extra.push(<HandBulge key={'kn' + i} p={[KP[0] + i * 0.05, 0, KP[2] + i * 0.08]} yaw={-Math.PI / 2 - 0.15} k={k} />);
		extra.push(<Spray key={'sp' + i} p={[KP[0] + i * 0.05, 0.01, KP[2] + i * 0.08]} t={t - at} seed={i + 1} />);
	});
	const press = win(t, T('J4-01') - 0.2, T('L4-03e') + 0.2, 0.5);
	extra.push(<HandBulge key="hp" p={[0.2, 0, GAP_Z - 0.16]} yaw={-Math.PI / 2 + 0.3} k={press * (0.75 + 0.1 * Math.sin(t * 3))} spread={0.6} />);
	extra.push(<PaintBump key="bump" p={[KX[3] + 0.02, 0, GAP_Z + 0.12]} k={ramp(t, FALL.s - 0.8, 0.45)} s={0.8} yaw={Math.PI / 2 + 0.1} />);
	tg.BULGE = [-0.45, 0.05, GAP_Z];
	tg.KNOCK = [KP[0], 0.04, KP[2]];

	// ---------------- the crowd ----------------
	const crowdNode: React.ReactNode[] = [];
	for (const c of CROWD) {
		const {pos: cp, pose, umbP} = crowdPose(c, t);
		actors.push({key: 'X' + c.i, look: c.look, pose, pos: cp});
		crowdNode.push(<BlobShadow key={'bs' + c.i} p={cp} />);
		if (umbP && c.umb) crowdNode.push(<Umbrella key={'u' + c.i} p={umbP} c={c.umb} tilt={0.05 * Math.sin(c.i)} />);
	}
	const leoPose = poses[0];
	const eye = eyePoint(LEO, pos[0], leoPose);
	return {
		t,
		actors,
		heroKeys: ['LEO', 'MIA', 'AVA', 'OWEN', 'STILL'],
		tg,
		extra,
		heroExtra,
		crowdNode,
		grey,
		rainT: frozen ? FZ : t,
		frozen,
		leo: {pos: pos[0], yaw: (leoPose.rotY ?? 0) + (leoPose.headYaw ?? 0) * 0.8, eyeH: eye[1] - pos[0][1]},
	};
};
