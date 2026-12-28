import {KidLook, KidPose, HandAim, armIK, headCenter, handWorld, gripWorld, handPoint, handQuat, rigOf} from '../sign/Kid';
import * as THREE from 'three';
import {TORCH_KID, TORCH_R, PHONE_FINGERS, phoneLocal, phoneAim, torchAim} from './hold';
import {V3, lerp, clamp01, ease, lerp3, hash, nz, faceTo, wrapPi, rotY, rotX, addv, subv, scalev, dist2, lenv} from '../sign/kit';
import {talkOf, talkSoft, shapeOf, nodOf, lineOf, speakEmo} from './plan';

// =====================================================================
// The acting rig: every character is a list of timed keys (walk here, sit, look at her, cup Sam's ear,
// scared face...). Fields persist until a later key changes them; changes blend smoothly. Walking and
// running animate on their own from the distance covered. Everything is a pure function of t.
// =====================================================================
export type Post = 'stand' | 'sit' | 'kneel' | 'crouch' | 'fours' | 'bench'; // bench = on a seat, feet on the floor
export type Emo = 'calm' | 'smile' | 'grin' | 'worried' | 'scared' | 'terror' | 'angry' | 'shock' | 'sad' | 'sly' | 'creepy' | 'pout' | 'focus' | 'bored' | 'cry' | 'relief';
export type ArmK = 'rest' | 'lap' | 'hug' | 'mouth' | 'raise' | 'point' | 'cup' | 'phone' | 'lantern' | 'lanternUp' | 'reach' | 'grab' | 'push' | 'bang' | 'brace' | 'ear' | 'cross' | 'run' | 'hips' | 'wave' | 'hold' | 'plead' | 'shrug' | 'none';
export type Tgt = string | V3; // an actor key ('SAM'), an actor part ('SAM.ear', 'SAM.chest'), a named point, or a world point
export type Arm = {k: ArmK; at?: Tgt; open?: number; off?: V3};
export type Key = {
	t: number;
	pos?: V3; // walk/run there, starting at t
	run?: boolean;
	dur?: number; // how long the move / change takes
	back?: boolean; // back away (keep facing the way you were)
	face?: Tgt | number; // body facing when not walking
	post?: Post;
	look?: Tgt | null; // head turns to it (null = straight ahead)
	L?: Arm | ArmK;
	R?: Arm | ArmK;
	emo?: Emo;
	lean?: number;
	side?: number;
	y?: number; // vertical offset (sinking into water)
	hide?: boolean;
};
export type Cast = {key: string; look: KidLook; scale: number; keys: Key[]; still?: boolean};

const WALK_V = 1.05;
const RUN_V = 2.7;
// a straight walk a -> b over t0..t1. uc < 1: the walk was cut short at that fraction of its speed curve (the
// next walk carries on from there); m0: starts already moving (Hermite curve with that start slope);
// inDir: the heading it carries on from (the body turns smoothly through the corner)
type Move = {t0: number; t1: number; a: V3; b: V3; run: boolean; back: boolean; s0: number; uc?: number; m0?: number; inDir?: V3; cut?: boolean};
const profE = (m: Move, x: number) => (m.m0 === undefined ? x * x * x * (x * (x * 6 - 15) + 10) : (x * x * x - 2 * x * x + x) * m.m0 + (-2 * x * x * x + 3 * x * x));
const profD = (m: Move, x: number) => (m.m0 === undefined ? 30 * x * x * (x - 1) * (x - 1) : (3 * x * x - 4 * x + 1) * m.m0 + (-6 * x * x + 6 * x));
type Seg<T> = {t: number; v: T; prev: T; d: number};
export type Compiled = {c: Cast; moves: Move[]; p0: V3; face: Seg<Tgt | number>[]; post: Seg<Post>[]; look: Seg<Tgt | null>[]; L: Seg<Arm>[]; R: Seg<Arm>[]; emo: Seg<Emo>[]; lean: Seg<number>[]; side: Seg<number>[]; y: Seg<number>[]; hide: {t: number; v: boolean}[]};
const toArm = (a: Arm | ArmK): Arm => (typeof a === 'string' ? {k: a} : a);
export const OVERLAPS: {key: string; t: number; by: number; instant: boolean}[] = [];
export const compile = (c: Cast): Compiled => {
	const ks = [...c.keys].sort((a, b) => a.t - b.t);
	const p0 = ks.find((k) => k.pos)?.pos ?? [0, 0, 0];
	const moves: Move[] = [];
	let cur = p0;
	let sAcc = 0;
	let first = true;
	for (const k of ks) {
		if (!k.pos) continue;
		if (first) {
			first = false;
			cur = k.pos;
			continue;
		}
						// a new walk keyed before the last one has finished would teleport the body partway along it: cut
		// the old walk where the body really is and carry on from there at the same speed (an instant jump
		// just cuts it)
		const prev = moves[moves.length - 1];
		const instant = k.dur !== undefined && k.dur < 0.05;
		let vIn = 0;
		let inDir: V3 | undefined;
		if (prev && prev.t1 > k.t + 1e-6 && k.t > prev.t0) {
			OVERLAPS.push({key: c.key, t: k.t, by: prev.t1 - k.t, instant});
			const T0 = prev.t1 - prev.t0;
			const u0 = prev.uc ?? 1;
			const x = clamp01((k.t - prev.t0) / T0) * u0;
			const dd = dist2(prev.a, prev.b);
			const cut = lerp3(prev.a, prev.b, profE(prev, x));
			vIn = (dd * profD(prev, x)) / (T0 / u0);
			sAcc += dd * profE(prev, x) - dd * profE(prev, u0);
			prev.uc = x;
			prev.t1 = k.t;
			prev.cut = !instant;
			inDir = subv(prev.b, prev.a);
			// keep the cut walk's own end point for posAt: it stops at the cut
			cur = cut;
		}
		const d = dist2(cur, k.pos);
		if (d < 1e-4) continue;
		const v = k.run ? RUN_V : WALK_V;
		const dur = k.dur ?? d / v + (k.run ? 0.35 : 0.25);
		const mv: Move = {t0: k.t, t1: k.t + dur, a: cur, b: k.pos, run: !!k.run, back: !!k.back, s0: sAcc};
		if (vIn > 0.05 && !instant) {
			mv.m0 = Math.min(2.6, (vIn * dur) / d);
			mv.inDir = inDir;
		}
		moves.push(mv);
		sAcc += d;
		cur = k.pos;
	}
	const seg = <T>(get: (k: Key) => T | undefined, init: T, dflt = 0.4): Seg<T>[] => {
		const out: Seg<T>[] = [{t: -1e9, v: init, prev: init, d: 0}];
		for (const k of ks) {
			const v = get(k);
			if (v === undefined) continue;
			out.push({t: k.t, v, prev: out[out.length - 1].v, d: k.dur ?? dflt});
		}
		return out;
	};
	return {
		c,
		moves,
		p0,
		face: seg<Tgt | number>((k) => k.face, 0, 0.45),
		post: seg<Post>((k) => k.post, 'stand', 0.7),
		look: seg<Tgt | null>((k) => k.look, null, 0.28),
		L: seg<Arm>((k) => (k.L ? toArm(k.L) : undefined), {k: 'rest'}, 0.35),
		R: seg<Arm>((k) => (k.R ? toArm(k.R) : undefined), {k: 'rest'}, 0.35),
		emo: seg<Emo>((k) => k.emo, 'calm', 0.3),
		lean: seg<number>((k) => k.lean, 0, 0.5),
		side: seg<number>((k) => k.side, 0, 0.5),
		y: seg<number>((k) => k.y, 0, 0.5),
		hide: ks.filter((k) => k.hide !== undefined).map((k) => ({t: k.t, v: !!k.hide})),
	};
};
const segAt = <T>(s: Seg<T>[], t: number): {cur: Seg<T>; u: number} => {
	let i = 0;
	while (i + 1 < s.length && s[i + 1].t <= t) i++;
	const cur = s[i];
	return {cur, u: cur.d > 0 ? ease((t - cur.t) / cur.d) : 1};
};
const numAt = (s: Seg<number>[], t: number) => {
	const {cur, u} = segAt(s, t);
	return lerp(cur.prev, cur.v, u);
};
// where a character stands (moves only: no facing, so others can aim at it without recursion)
export const posAt = (cc: Compiled, t: number): {p: V3; speed: number; dir: V3 | null; dist: number; run: boolean; back: boolean; moveU: number; inDir?: V3; cut?: boolean; el?: number; rem?: number} => {
	let p = cc.p0;
	let dist = 0;
		for (const m of cc.moves) {
		const d = dist2(m.a, m.b);
		if (t < m.t0) break;
		const uc = m.uc ?? 1;
		if (t >= m.t1) {
			p = lerp3(m.a, m.b, profE(m, uc));
			dist = m.s0 + d * profE(m, uc);
			continue;
		}
		const u = (t - m.t0) / (m.t1 - m.t0);
		// accelerate, cruise, decelerate (smootherstep keeps the feet from skating at the ends); a walk that
		// carries on from another starts already moving
		const x = u * uc;
		const e = profE(m, x);
		p = lerp3(m.a, m.b, e);
		return {p, speed: (d * profD(m, x) * uc) / (m.t1 - m.t0), dir: subv(m.b, m.a), dist: m.s0 + d * e, run: m.run, back: m.back, moveU: u, inDir: m.inDir, cut: !!m.cut, el: t - m.t0, rem: m.t1 - t};
	}
	return {p, speed: 0, dir: null, dist, run: false, back: false, moveU: 1};
};
// the walk heading (turning smoothly through a corner from the walk it carries on from) and how much the
// body follows it (fades in and out at the ends of a walk, not at a corner)
type MoveInfo = ReturnType<typeof posAt>;
const walkHeading = (m: MoveInfo): number => {
	const hd = Math.atan2(m.dir![0], m.dir![2]);
	if (!m.inDir || m.moveU >= 0.3) return hd;
	const h0 = Math.atan2(m.inDir[0], m.inDir[2]);
	return h0 + wrapPi(hd - h0) * ease(m.moveU / 0.3);
};
// a person takes ~0.2 s for a small turn and ~0.6 s for a half turn, into the walk and out of it again
const walkK = (m: MoveInfo, rest: number): number => {
	const dA = Math.abs(wrapPi(walkHeading(m) - rest)) / Math.PI;
	const tIn = 0.2 + 0.42 * dA;
	const tOut = 0.2 + 0.36 * dA;
	return ease(Math.min(m.inDir ? 1 : (m.el ?? 0) / tIn, m.cut ? 1 : (m.rem ?? 0) / tOut, 1));
};
// turning on a face key: the bigger the turn, the longer it takes
const faceU = (fs: {cur: Seg<Tgt | number>; u: number}, y0: number, y1: number, t: number): number => {
	const dd = Math.max(fs.cur.d, 0.3 + 0.5 * (Math.abs(wrapPi(y1 - y0)) / Math.PI));
	return fs.cur.d > 0 ? ease(clamp01((t - fs.cur.t) / dd)) : 1;
};
// ---------------------------------------------------------------------
// emotions -> face numbers (blended) + the resting mouth shape (switches)
// ---------------------------------------------------------------------
type Face = {brow: number; eye: number; grin: number; squeeze: number; shiver: number; roll: number; lid: number; mouth: KidPose['mouth']; tears: number};
const EMO: Record<Emo, Face> = {
	calm: {brow: 0, eye: 1, grin: 0, squeeze: 0, shiver: 0, roll: 0, lid: 0, mouth: 'line', tears: 0},
	smile: {brow: -0.05, eye: 1, grin: 0.5, squeeze: 0, shiver: 0, roll: 0.03, lid: 0, mouth: 'smile', tears: 0},
	grin: {brow: -0.1, eye: 1, grin: 0.9, squeeze: 0, shiver: 0, roll: 0.05, lid: 0, mouth: 'grin', tears: 0},
	worried: {brow: 0.55, eye: 1.06, grin: 0, squeeze: 0, shiver: 0.08, roll: 0, lid: 0, mouth: 'line', tears: 0},
	scared: {brow: 0.9, eye: 1.18, grin: 0, squeeze: 0, shiver: 0.3, roll: 0, lid: 0, mouth: 'o', tears: 0},
	terror: {brow: 1, eye: 1.32, grin: 0, squeeze: 0, shiver: 0.6, roll: 0, lid: 0, mouth: 'o', tears: 0},
	angry: {brow: -0.85, eye: 0.97, grin: 0, squeeze: 0, shiver: 0, roll: 0, lid: 0.1, mouth: 'frown', tears: 0},
	shock: {brow: 1, eye: 1.38, grin: 0, squeeze: 0, shiver: 0.15, roll: 0, lid: 0, mouth: 'o', tears: 0},
	sad: {brow: 0.65, eye: 1.0, grin: 0, squeeze: 0, shiver: 0.05, roll: 0.05, lid: 0.15, mouth: 'frown', tears: 0},
	cry: {brow: 0.9, eye: 1.0, grin: 0, squeeze: 0.4, shiver: 0.35, roll: 0.05, lid: 0, mouth: 'frown', tears: 1},
	sly: {brow: -0.35, eye: 0.96, grin: 0.35, squeeze: 0, shiver: 0, roll: 0.08, lid: 0.12, mouth: 'smile', tears: 0},
	creepy: {brow: -0.15, eye: 1.04, grin: 0.75, squeeze: 0, shiver: 0, roll: 0.16, lid: 0, mouth: 'smile', tears: 0},
	pout: {brow: 0.45, eye: 1.04, grin: 0, squeeze: 0, shiver: 0, roll: 0.1, lid: 0, mouth: 'frown', tears: 0},
	focus: {brow: -0.25, eye: 0.98, grin: 0, squeeze: 0, shiver: 0, roll: 0, lid: 0.05, mouth: 'line', tears: 0},
	bored: {brow: 0.1, eye: 0.97, grin: 0, squeeze: 0, shiver: 0, roll: 0.06, lid: 0.35, mouth: 'line', tears: 0},
	relief: {brow: 0.4, eye: 1.0, grin: 0.35, squeeze: 0, shiver: 0, roll: 0.04, lid: 0.1, mouth: 'smile', tears: 0},
};
const faceAt = (cc: Compiled, t: number): Face => {
	const {cur, u} = segAt(cc.emo, t);
	const a = EMO[cur.prev];
	const b = EMO[cur.v];
	return {
		brow: lerp(a.brow, b.brow, u),
		eye: lerp(a.eye, b.eye, u),
		grin: lerp(a.grin, b.grin, u),
		squeeze: lerp(a.squeeze, b.squeeze, u),
		shiver: lerp(a.shiver, b.shiver, u),
		roll: lerp(a.roll, b.roll, u),
		lid: lerp(a.lid, b.lid, u),
		mouth: u > 0.4 ? b.mouth : a.mouth,
		tears: lerp(a.tears, b.tears, u),
	};
};
// ---------------------------------------------------------------------
// posture: sit (on the heels) / kneel / crouch / stand / on all fours. Sit <-> stand goes through a crouch.
// ---------------------------------------------------------------------
type PostV = {sit: number; kneel: number; crouch: number; fours: number; bench: number};
const PV: Record<Post, PostV> = {
	stand: {sit: 0, kneel: 0, crouch: 0, fours: 0, bench: 0},
	sit: {sit: 1, kneel: 0, crouch: 0, fours: 0, bench: 0},
	kneel: {sit: 0, kneel: 1, crouch: 0, fours: 0, bench: 0},
	crouch: {sit: 0, kneel: 0, crouch: 1, fours: 0, bench: 0},
	fours: {sit: 0, kneel: 0, crouch: 0, fours: 1, bench: 0},
	bench: {sit: 0, kneel: 0, crouch: 0, fours: 0, bench: 1},
};
const mixPV = (a: PostV, b: PostV, u: number): PostV => ({sit: lerp(a.sit, b.sit, u), kneel: lerp(a.kneel, b.kneel, u), crouch: lerp(a.crouch, b.crouch, u), fours: lerp(a.fours, b.fours, u), bench: lerp(a.bench, b.bench, u)});
const postAt = (cc: Compiled, t: number): PostV => {
	const {cur, u} = segAt(cc.post, t);
	const a = PV[cur.prev];
	const b = PV[cur.v];
	const viaCrouch = (cur.prev === 'stand' && cur.v !== 'stand' && cur.v !== 'crouch') || (cur.v === 'stand' && cur.prev !== 'stand' && cur.prev !== 'crouch');
	if (!viaCrouch) return mixPV(a, b, u);
	const c = PV.crouch;
	return u < 0.5 ? mixPV(a, c, ease(u * 2)) : mixPV(c, b, ease((u - 0.5) * 2));
};
// ---------------------------------------------------------------------
// the frame: resolve every actor (body first, then heads/arms that aim at each other)
// ---------------------------------------------------------------------
export type Act = {key: string; look: KidLook; pose: KidPose; pos: V3; scale: number; hide: boolean; still: boolean; armL?: Arm; armR?: Arm; armU?: [number, number]};
export type Ctx = {t: number; acts: Map<string, Act>; pts: Record<string, V3>};
const blinkAt = (t: number, seed: number) => {
	const per = 2.8 + hash(seed) * 2.4;
	const u = ((t + hash(seed * 3.3) * per) % per) / per;
	return u < 0.045 ? Math.sin((u / 0.045) * Math.PI) : 0;
};
export const kick = (t: number, at: number, up = 0.07, down = 0.55) => (t < at ? 0 : t < at + up ? (t - at) / up : Math.exp(-(t - at - up) / (down * 0.4)));
export const headOfAct = (a: Act): V3 => headCenter(a.look, a.pos, a.pose, a.scale);
// a world point on an actor: KEY, KEY.ear(L/R toward someone), KEY.chest, KEY.hand, KEY.lap, KEY.feet
export const resolveTgt = (ctx: Ctx, tg: Tgt, from?: V3): V3 => {
	if (Array.isArray(tg)) return tg;
	if (ctx.pts[tg]) return ctx.pts[tg];
	const [k, part] = tg.split('.');
	const a = ctx.acts.get(k);
	if (!a) return [0, 1, 0];
	const h = headOfAct(a);
	const yaw = (a.pose.rotY ?? 0) + (a.pose.headYaw ?? 0);
	const R = 0.115 * a.scale * (a.look.adult ? 1.15 : 1);
	switch (part) {
		case 'ear': {
			// the ear on the side facing `from`
			const l = rotY([1, 0, 0], yaw);
			const sd = from ? (Math.sign((from[0] - h[0]) * l[0] + (from[2] - h[2]) * l[2]) || 1) : 1;
			return [h[0] + l[0] * R * sd, h[1] - 0.005, h[2] + l[2] * R * sd];
		}
		case 'chest':
			return addv(a.pos, rotY([0, 0, 0.09 * a.scale], a.pose.rotY ?? 0)).map((x, i) => (i === 1 ? h[1] - 0.27 * a.scale : x)) as V3;
		case 'lap':
			return addv(a.pos, rotY([0, 0.22 * a.scale, 0.12 * a.scale], a.pose.rotY ?? 0));
		case 'feet':
			return addv(a.pos, [0, 0.05, 0]);
		case 'hand':
			return gripWorld(a.look, a.pos, a.pose, -1, a.scale);
		case 'handL':
			return gripWorld(a.look, a.pos, a.pose, 1, a.scale);
		default:
			return h;
	}
};
// a point in an actor's torso space (origin at the hip pivot, +z forward, +x the actor's left)
const bodyPt = (a: {look: KidLook; pos: V3; pose: KidPose; scale: number}, q: V3): V3 => {
	const r = rigOf(a.look, a.pose);
	const qq = rotX(q, r.L);
	const w = rotY([qq[0] * a.scale, (qq[1] + r.hipY) * a.scale, qq[2] * a.scale], a.pose.rotY ?? 0);
	return addv(a.pos, w);
};
const ik = (a: Act, p: KidPose, side: 1 | -1, target: V3, open = 0.4): KidPose => {
	const r = armIK(a.look, a.pos, p, side, target, a.scale);
	return side > 0 ? {...p, armL: r.arm, elbowL: r.elbow, openL: open} : {...p, armR: r.arm, elbowR: r.elbow, openR: open};
};
export const ikGrip = (a: Act, p: KidPose, side: 1 | -1, target: V3, open: number, extra: Partial<KidPose> = {}): KidPose => {
	let q: KidPose = {...p, ...extra};
	let wt = target;
		// the grip offset turns with the hand, so iterate until it settles (3 rounds stopped ~1-2 cm short, at a
	// different place every frame: that read as a jittery hand)
	for (let i = 0; i < 10; i++) {
		q = ik(a, q, side, wt, open);
		const g = gripWorld(a.look, a.pos, q, side, a.scale);
		if (i > 0 && lenv(subv(g, target)) < 0.0005) break;
		wt = subv(target, subv(g, handWorld(a.look, a.pos, q, side, a.scale)));
	}
	return q;
};
// like ikGrip, but puts a given hand-space point (the middle of a held phone) on the target
const ikAt = (a: Act, p: KidPose, side: 1 | -1, target: V3, open: number, extra: Partial<KidPose>, local: V3): KidPose => {
	let q: KidPose = {...p, ...extra};
	let wt = target;
		for (let i = 0; i < 10; i++) {
		q = ik(a, q, side, wt, open);
		const g = handPoint(a.look, a.pos, q, side, local, a.scale);
		if (i > 0 && lenv(subv(g, target)) < 0.0005) break;
		wt = subv(target, subv(g, handWorld(a.look, a.pos, q, side, a.scale)));
	}
	return q;
};
// clamp a reach to what the arm can do (no hyper-extension pops)
const reachable = (a: Act, side: 1 | -1, tg: V3, max = 0.95): V3 => {
	const D = a.look.adult ? 1.15 : 1;
	const sh = bodyPt(a, [side * 0.2 * D, 0.42 * D, 0]);
	const v = subv(tg, sh);
	const L = lenv(v);
	const lim = (0.21 + 0.18 + 0.05) * D * a.scale * max;
	return L > lim ? addv(sh, scalev(v, lim / L)) : tg;
};
type ArmOut = {arm: [number, number]; elbow: number; open: number; grip?: number; aim?: HandAim; roll?: number; fingers?: (number | undefined)[]};
const armOf = (a: Act, base: KidPose, side: 1 | -1, spec: Arm, ctx: Ctx, run: {ph: number; st: number; runK: number}): ArmOut => {
	const D = a.look.adult ? 1.15 : 1;
	const sit = (base.sit ?? 0) > 0.5;
	const pick = (p: KidPose): ArmOut => (side > 0 ? {arm: p.armL ?? [0, 0], elbow: p.elbowL ?? 0, open: p.openL ?? 0.5, grip: p.gripL, aim: p.aimL, roll: p.rollL, fingers: p.fingersL} : {arm: p.armR ?? [0, 0], elbow: p.elbowR ?? 0, open: p.openR ?? 0.5, grip: p.gripR, aim: p.aimR, roll: p.rollR, fingers: p.fingersR});
	const yaw = base.rotY ?? 0;
	const fwd = rotY([0, 0, 1], yaw);
	const h = headCenter(a.look, a.pos, base, a.scale);
	const tg = spec.at ? resolveTgt(ctx, spec.at, h) : null;
	const o = spec.off ?? [0, 0, 0];
	switch (spec.k) {
		case 'none':
		case 'rest': {
						const sw = run.st > 0.05 ? -0.42 * run.st * Math.sin(run.ph) * side * -1 : 0;
			const stand: ArmOut = {arm: [0.04 + sw, 0.08], elbow: 0.25 + 0.25 * run.st * Math.max(0, side * Math.sin(run.ph)), open: 0.55};
			// hands come onto the knees as the body goes down: blended, never switched (a switch popped the arm)
			const lowW = ease(clamp01(Math.max(((base.sit ?? 0) - 0.3) / 0.4, ((base.kneel ?? 0) - 0.3) / 0.4, ((base.crouch ?? 0) - 0.35) / 0.4, ((base.bench ?? 0) - 0.3) / 0.4)));
			if (lowW <= 0) return stand;
			const low = pick(ik(a, base, side, bodyPt(a, [side * 0.085, -0.03, 0.17 + 0.05 * (base.crouch ?? 0)]), 0.55));
			return lowW >= 1 ? low : blendArm(stand, low, lowW);
		}
		case 'run': {
			const sw = Math.sin(run.ph) * side;
			return {arm: [0.15 + 0.75 * sw, 0.12], elbow: 1.35 + 0.25 * Math.max(0, -sw), open: 0.3};
		}
		case 'lap':
			return pick(ik(a, base, side, bodyPt(a, [side * 0.035, -0.02, 0.15]), 0.6));
		// both hands held out in front, a hand's width apart (at the middle they sank into each other)
		case 'plead':
			return pick(ik(a, base, side, bodyPt(a, [side * 0.075 * D, 0.29 * D, 0.23 * D]), 0.95));
		// open hands out to the sides at the waist, elbows bent: "what if...?"
		case 'shrug':
			return pick(ik(a, base, side, bodyPt(a, [side * 0.27 * D, 0.14 * D, 0.2 * D]), 1));
		case 'hips':
			return pick(ik(a, base, side, bodyPt(a, [side * 0.2, 0.05, -0.02]), 0.2));
		// both arms across the chest: one forearm stacked over and in front of the other (at the same height they
		// passed through each other), and far enough forward to sit on the chest instead of inside it
		case 'hug': {
			const up = side > 0;
			return pick(ik(a, base, side, bodyPt(a, [-side * (up ? HUG[0] : HUG[3]) * D, (up ? HUG[1] : HUG[4]) * D, (up ? HUG[2] : HUG[5]) * D]), 0.75));
		}
		case 'cross': {
			const up = side > 0;
			return pick(ik(a, base, side, bodyPt(a, [-side * (up ? CROSS[0] : CROSS[3]) * D, (up ? CROSS[1] : CROSS[4]) * D, (up ? CROSS[2] : CROSS[5]) * D]), 0.3));
		}
		case 'mouth': {
			const p = addv(h, addv(scalev(fwd, 0.13 * a.scale), [0, -0.07 * a.scale + (side > 0 ? -0.025 : 0.0), 0]));
			const l = rotY([side * 0.02, 0, 0], yaw);
			return pick(ik(a, base, side, addv(p, l), 0.85));
		}
		case 'brace': {
			const p = addv(h, addv(scalev(fwd, 0.22 * a.scale), rotY([side * 0.1 * a.scale, -0.03, 0], yaw)));
			return pick(ik(a, base, side, p, 0.9));
		}
		case 'ear': {
			const p = addv(h, rotY([side * 0.14 * a.scale, 0.0, -0.01], yaw));
			return pick(ik(a, base, side, p, 0.8));
		}
		case 'raise': {
			const p = bodyPt(a, [side * (0.17 + o[0]) * D, (0.95 + o[1]) * D, 0.08 * D]);
			return {...pick(ik(a, base, side, p, 0.95)), fingers: [0.6, 1, 1, 1, 1]};
		}
		case 'wave': {
			const p = bodyPt(a, [side * (0.3 + 0.06 * Math.sin(ctx.t * 9)) * D, 0.78 * D, 0.1 * D]);
			return pick(ik(a, base, side, p, 1));
		}
		case 'point': {
			const sh = bodyPt(a, [side * 0.2 * D, 0.42 * D, 0]);
			const dir = tg ? subv(tg, sh) : fwd;
			const L = lenv(dir) || 1;
			const p = addv(sh, scalev(dir, (0.4 * D * a.scale) / L));
			return {...pick(ik(a, base, side, p, 0.2)), fingers: [0.2, 1, 0, 0, 0]};
		}
		case 'cup': {
			// cup a hand round your mouth at someone's ear: the hand sits between your mouth and their ear
						// the hand stays at the mouth (a curved shield just in front of the lips, on the ear's side), so it reads
			// as a whisper and never as a wave
			const ear = tg ?? addv(h, scalev(fwd, 0.25));
			const mouth = addv(addv(h, [0, -0.06 * a.scale, 0]), scalev(fwd, 0.07 * a.scale));
			const dir = subv(ear, mouth);
			const dl = Math.hypot(dir[0], dir[2]) || 1;
			const n: V3 = [dir[0] / dl, 0, dir[2] / dl];
			const lat: V3 = rotY(n, side * Math.PI * 0.5);
			const p = addv(addv(mouth, scalev(n, 0.075 * a.scale)), addv(scalev(lat, -0.03 * a.scale), [0, 0.012 * a.scale, 0]));
			const up: V3 = [0, 1, 0];
			const pn = scalev(lat, -1);
			return {...pick(ik(a, base, side, reachable(a, side, p), 0.6)), aim: {f: up, n: pn, k: 0.85}, fingers: [0.35, 0.6, 0.62, 0.62, 0.6]};
		}
		case 'phone': {
			// phone in front of the chest, flashlight pointing at `at` (or forward)
			const sh = bodyPt(a, [side * 0.12 * D, 0.3 * D, 0.06]);
						const dir0 = tg ? frontOnly(subv(tg, sh), fwd) : fwd;
			const dl = lenv(dir0) || 1;
			const dir: V3 = scalev(dir0, 1 / dl);
						const p = addv(sh, addv(scalev(dir, 0.26 * a.scale), [0, -0.02, 0]));
						if (a.key === TORCH_KID) {
				// closed fist round the barrel, held low with the arm angled down (the forearm points down-forward,
				// so the wrist stays nearly straight); first solve without a hand turn to see where the forearm points
				const shT = bodyPt(a, [side * 0.14 * D, 0.1 * D, 0.06]);
								const dT0 = tg ? frontOnly(subv(tg, shT), fwd) : fwd;
				const dT: V3 = scalev(dT0, 1 / (lenv(dT0) || 1));
								// kept inside the reach (an out-of-reach point flipped the arm between straight and bent)
				const p = reachable(a, side, addv(shT, scalev([dT[0], dT[1] * 0.5, dT[2]], 0.3 * a.scale)), 0.82);
				const dir = dT;
				const g = TORCH_R / a.scale;
				const ex0: Partial<KidPose> = side > 0 ? {gripL: g, aimL: undefined, rollL: 0, fingersL: undefined} : {gripR: g, aimR: undefined, rollR: 0, fingersR: undefined};
				const q0 = ikGrip(a, base, side, p, 0.12, ex0);
				const fv = new THREE.Vector3(0, -1, 0).applyQuaternion(handQuat(a.look, q0, side));
				const aim = torchAim(dir, [fv.x, fv.y, fv.z], side);
				return pick(ikGrip(a, base, side, p, 0.12, side > 0 ? {...ex0, aimL: aim} : {...ex0, aimR: aim}));
			}
						const ex0: Partial<KidPose> = side > 0 ? {gripL: 0, aimL: undefined, rollL: 0, fingersL: PHONE_FINGERS} : {gripR: 0, aimR: undefined, rollR: 0, fingersR: PHONE_FINGERS};
			const pl = phoneLocal(a.look, {...base, ...ex0, openL: 0.82, openR: 0.82}, side, a.scale);
						const pt = reachable(a, side, addv(p, [0, 0.03, 0]), 0.82);
			const q0 = ikAt(a, base, side, pt, 0.82, ex0, pl.c);
			const fv = new THREE.Vector3(0, -1, 0).applyQuaternion(handQuat(a.look, q0, side));
			const aim = phoneAim(dir, [fv.x, fv.y, fv.z], side);
			return pick(ikAt(a, base, side, pt, 0.82, side > 0 ? {...ex0, aimL: aim} : {...ex0, aimR: aim}, pl.c));
		}
		case 'lantern': {
			const p = bodyPt(a, [side * 0.13 * D + o[0], 0.12 * D + o[1], 0.2 * D + o[2]]);
			const q = ikGrip(a, base, side, p, 0.1, side > 0 ? {gripL: 0.004} : {gripR: 0.004});
			return pick(q);
		}
		case 'lanternUp': {
			// held up beside the face (not in front of it): the face is lit from the side and stays readable
			const lft: V3 = [fwd[2] * side, 0, -fwd[0] * side];
			const p = addv(h, addv(addv(scalev(fwd, 0.2 * a.scale), scalev(lft, 0.2 * a.scale)), [0, 0.2 * a.scale, 0]));
			const q = ikGrip(a, base, side, reachable(a, side, p), 0.1, side > 0 ? {gripL: 0.004} : {gripR: 0.004});
			return pick(q);
		}
		case 'hold': {
			// something gripped at a fixed point in body space (`off`): a phone to the ear, a gas can
			const p = bodyPt(a, [side * 0.15 * D + o[0], 0.2 * D + o[1], 0.15 * D + o[2]]);
			const q = ikGrip(a, base, side, p, 0.2, side > 0 ? {gripL: 0.015} : {gripR: 0.015});
			return pick(q);
		}
		case 'reach': {
			const p = reachable(a, side, tg ?? addv(h, scalev(fwd, 0.5)));
			return pick(ik(a, base, side, p, spec.open ?? 0.95));
		}
		case 'grab': {
			const p = reachable(a, side, tg ?? addv(h, scalev(fwd, 0.5)));
			const q = ikGrip(a, base, side, p, 0.15, side > 0 ? {gripL: 0.028} : {gripR: 0.028});
			return pick(q);
		}
		case 'push': {
			const p0 = tg ?? addv(h, scalev(fwd, 0.4));
			const l = rotY([side * 0.16, 0, 0], yaw);
			return pick(ik(a, base, side, reachable(a, side, addv(p0, addv(l, [0, side > 0 ? 0.05 : -0.02, 0]))), 1));
		}
		case 'bang': {
			// hammering a door with the side of the fist: forward/back at ~2.4 Hz, hands alternating
			const p0 = tg ?? addv(h, scalev(fwd, 0.4));
			const ph = ctx.t * 2.4 * Math.PI * 2 + (side > 0 ? 0 : Math.PI);
			const back = 0.09 * (0.5 + 0.5 * Math.cos(ph));
			const l = rotY([side * 0.13, 0, 0], yaw);
			const p = addv(addv(p0, l), addv(scalev(fwd, -back), [0, 0.03 * Math.sin(ph), 0]));
			return pick(ik(a, base, side, reachable(a, side, p), 0.05));
		}
	}
	return {arm: [0, 0.08], elbow: 0.2, open: 0.5};
};
// sw: where along the blend the hand changes what it holds (a phone comes out of / goes into the pocket
// with the hand low, so it shows up early when taken out and goes away late when put away)
const fadeAim = (a: ArmOut['aim'], w: number): ArmOut['aim'] => (a && w > 0 ? {...a, k: a.k * w} : undefined);
const blendArm = (x: ArmOut, y: ArmOut, u: number, sw = 0.5): ArmOut => ({
	arm: [lerp(x.arm[0], y.arm[0], u), lerp(x.arm[1], y.arm[1], u)],
	elbow: lerp(x.elbow, y.elbow, u),
	open: lerp(x.open, y.open, u),
	grip: u < sw ? x.grip : y.grip,
	// the wrist turn fades out and back in instead of snapping at the switch
	aim: u < sw ? fadeAim(x.aim, 1 - u / sw) : fadeAim(y.aim, (u - sw) / (1 - sw)),
	roll: lerp(x.roll ?? 0, y.roll ?? 0, u),
	fingers: u < sw ? x.fingers : y.fingers,
});
const isHeld = (a: Arm) => a.k === 'phone';
// a light held in one hand points at most ~63 deg off the chest; a target further round (or behind) eases
// back toward the front instead of twisting the arm behind the back. Smooth all the way round: no flip.
// hand targets for hug / folded arms: [x, y, z] of the upper (left) hand, then of the lower (right) hand
const HUG = [0.16, 0.41, 0.22, 0.18, 0.25, 0.14];
const CROSS = [0.13, 0.34, 0.23, 0.13, 0.2, 0.18];
const frontOnly = (d: V3, fwd: V3, A = 1.1): V3 => {
	const h = Math.hypot(d[0], d[2]);
	if (h < 1e-5) return d;
	const af = Math.atan2(fwd[0], fwd[2]);
	const a2 = af + A * Math.sin(wrapPi(Math.atan2(d[0], d[2]) - af));
	return [Math.sin(a2) * h, d[1], Math.cos(a2) * h];
};
const switchAt = (from: Arm, to: Arm) => (isHeld(from) && !isHeld(to) ? 0.88 : !isHeld(from) && isHeld(to) ? 0.12 : 0.5);
// facing for a still character: a yaw, or toward a target (which may itself be moving)
const yawFor = (cc: Compiled, f: Tgt | number, p: V3, ctxPos: (k: string) => V3 | null, pts: Record<string, V3>): number => {
	if (typeof f === 'number') return f;
	if (Array.isArray(f)) return faceTo(p, f);
	if (pts[f]) return faceTo(p, pts[f]);
	const op = ctxPos(f.split('.')[0]);
	return op ? faceTo(p, op) : 0;
};
// ---------------------------------------------------------------------
// evaluate the whole cast at time t
// ---------------------------------------------------------------------
export type Startle = {t: number; who?: string[]; k?: number};
export const evalCast = (cast: Compiled[], t: number, pts: Record<string, V3>, startles: Startle[] = [], fear = 0): Ctx => {
	const P = new Map<string, ReturnType<typeof posAt>>();
	for (const cc of cast) P.set(cc.c.key, posAt(cc, t));
	const CC = new Map(cast.map((cc) => [cc.c.key, cc] as const));
	const posOf = (k: string) => P.get(k)?.p ?? null;
	const acts = new Map<string, Act>();
	const ctx: Ctx = {t, acts, pts};
	const lidOf = new Map<string, number>();
		const runInfo = new Map<string, {ph: number; st: number; runK: number}>();
	// body yaw at another moment (face keys + walk heading), to know how fast someone is turning
	// the rest yaw (face keys only, no walk)
	const restAt = (cc: Compiled, tt: number, p: V3): number => {
		const fs = segAt(cc.face, tt);
		const a0 = yawFor(cc, fs.cur.prev, p, posOf, pts);
		const a1 = yawFor(cc, fs.cur.v, p, posOf, pts);
		return a0 + wrapPi(a1 - a0) * faceU(fs, a0, a1, tt);
	};
	// turning into a walk and out of it again. Which way round is decided from where the body faced when the
	// walk began (turning in) and where it will face when it ends (turning out); deciding it every frame
	// flipped a body by a whole turn when a walk went almost straight away from where it was facing.
	// A shuffle of a few centimetres is a side-step: no turn at all.
	const walkBlend = (cc: Compiled, mm: MoveInfo, rest: number, tt: number, p: V3): number => {
		const wh = walkHeading(mm);
		const len = mm.dir ? Math.hypot(mm.dir[0], mm.dir[2]) : 0;
		const shortK = mm.inDir ? 1 : ease(clamp01((len - 0.2) / 0.4));
		if (shortK <= 0) return rest;
		const el = mm.el ?? 0;
		const rem = mm.rem ?? 0;
		const ref = el < rem ? wrapPi(wh - restAt(cc, tt - el, p)) : wrapPi(Math.atan2(mm.dir![0], mm.dir![2]) - restAt(cc, tt + rem, p));
		const d = ref + wrapPi(wh - rest - ref);
		return rest + d * walkK(mm, rest) * shortK;
	};
	const yawAt = (cc: Compiled, tt: number, p: V3): number => {
		const mm = posAt(cc, tt);
		let y = restAt(cc, tt, p);
		if (mm.dir && !mm.back) y = walkBlend(cc, mm, y, tt, p);
		return y;
	};
	// pass 1: bodies
	for (const cc of cast) {
		const c = cc.c;
		const m = P.get(c.key)!;
		const pv = postAt(cc, t);
		// facing: rest yaw (blended between face keys), turned along the walk while moving
		const fs = segAt(cc.face, t);
		const yPrev = yawFor(cc, fs.cur.prev, m.p, posOf, pts);
		const yNow = yawFor(cc, fs.cur.v, m.p, posOf, pts);
		let yaw = yPrev + wrapPi(yNow - yPrev) * faceU(fs, yPrev, yNow, t);
		if (m.dir && !m.back) yaw = walkBlend(cc, m, yaw, t, m.p);
		const run = m.run ? 1 : 0;
		const still = !!c.still;
		const seedF = hash(c.key.length * 5.3 + c.key.charCodeAt(0) * 0.7);
		const upright = (1 - pv.sit) * (1 - pv.kneel) * (1 - pv.fours) * (1 - pv.crouch) * (1 - pv.bench);
		const sp = (tt: number) => posAt(cc, tt).speed;
		// turning on the spot: people step their feet round instead of spinning on them
		const rate = Math.abs(wrapPi(yaw - yawAt(cc, t - 0.1, m.p))) / 0.1;
				// a walk close in time fades the stepping out over a few frames (a hard cut-off popped the feet)
		let nearWalk = m.speed;
		for (const d of [0.1, 0.2, 0.3]) nearWalk = Math.max(nearWalk, sp(t - d) * (1 - d / 0.4), sp(t + d) * (1 - d / 0.4));
		const turnK = still ? 0 : clamp01((rate - 0.7) / 2.2) * upright * (1 - ease(clamp01(nearWalk / 0.3)));
		// stepping back to sit is a short step, not a stride
		const stW = clamp01(m.speed / 0.75) * (run ? 1.25 : 0.72) * (m.back ? 0.55 : 1) * (0.35 + 0.65 * upright);
		const st = stW + 0.3 * turnK;
		const ph = turnK > 0.001 ? t * Math.PI * 2 * 1.8 + seedF * 6 : (m.dist / (run ? 1.45 : 0.7)) * Math.PI * 2 + hash(c.key.length * 7.1) * 6;
		// lean into the first steps, settle back on the stop; a slight forward carriage while walking
		const acc = (sp(t + 0.06) - sp(t - 0.06)) / 0.12;
		const leanWalk = still ? 0 : Math.max(-0.08, Math.min(0.11, acc * 0.05)) + 0.05 * stW * (1 - run);
		// getting up / getting down: the chest goes forward over the feet in the middle of it
		const ps = segAt(cc.post, t);
		const lowP = (q: Post) => q === 'sit' || q === 'kneel' || q === 'bench';
		const leanPost = lowP(ps.cur.prev) !== lowP(ps.cur.v) && ps.cur.prev !== 'fours' && ps.cur.v !== 'fours' ? 0.34 * Math.sin(Math.PI * ps.u) : 0;
		// standing still is never still: a slow weight shift and a little drift
		const idle = still ? 0 : (1 - clamp01(m.speed / 0.2)) * (1 - turnK);
		const swayS = idle * (upright * 0.022 * Math.sin(t * 0.85 + seedF * 6) + 0.008 * nz(t * 0.4, seedF * 9));
		const swayF = idle * (0.012 * Math.sin(t * 0.55 + seedF * 4) + 0.006 * nz(t * 0.3, seedF * 5));
		runInfo.set(c.key, {ph, st, runK: run});
		let face = faceAt(cc, t);
		// the voice tag of the line being said takes over the face
		const se = speakEmo(c.key, t);
		if (se.emo && se.k > 0) {
			const b = EMO[se.emo];
			const k = se.k * 0.85;
			face = {brow: lerp(face.brow, b.brow, k), eye: lerp(face.eye, b.eye, k), grin: lerp(face.grin, b.grin, k), squeeze: lerp(face.squeeze, b.squeeze, k), shiver: lerp(face.shiver, b.shiver, k), roll: lerp(face.roll, b.roll, k), lid: lerp(face.lid, b.lid, k), mouth: k > 0.5 ? b.mouth : face.mouth, tears: lerp(face.tears, b.tears, k)};
		}
				lidOf.set(c.key, face.lid);
		const bph = hash(c.key.length) * 6;
		const breathe = still ? 0 : (Math.sin(t * 1.6 + bph) * (1 - fear) + Math.sin(t * 2.6 + bph) * fear) * (0.012 + 0.016 * fear);
		const shiv = still ? 0 : face.shiver * nz(t * 1.7, c.key.length * 1.3);
				const lean = numAt(cc.lean, t) + run * st * 0.16 + breathe + leanWalk + leanPost + swayF;
		const y = numAt(cc.y, t);
		const bob = run ? 0.028 * Math.abs(Math.sin(ph)) : 0;
		const hideK = cc.hide.filter((h) => h.t <= t).pop();
		const pose: KidPose = {
			rotY: yaw,
			walkPh: ph,
			stride: st * (1 - pv.sit) * (1 - pv.kneel) * (1 - pv.bench),
			sit: pv.sit,
			bench: pv.bench,
			kneel: pv.kneel,
			crouch: pv.crouch,
			fours: pv.fours,
			lean,
						sideLean: numAt(cc.side, t) + shiv * 0.006 + swayS,
			brow: face.brow,
						eyeScale: 1 + (face.eye - 1) * 0.4,
			grin: face.grin,
			squeeze: face.squeeze,
			mouth: face.mouth,
			tears: face.tears,
			tearT: t,
			shiver: face.shiver,
			headRoll: face.roll * (hash(c.key.charCodeAt(0)) > 0.5 ? 1 : -1),
		};
		acts.set(c.key, {key: c.key, look: c.look, pose, pos: [m.p[0], m.p[1] + y + bob, m.p[2]], scale: c.scale, hide: hideK ? hideK.v : false, still});
	}
	// pass 2: heads (look-at), faces (talk, blink, startle), arms
	for (const cc of cast) {
		const c = cc.c;
		const a = acts.get(c.key)!;
		const base = a.pose;
		const h = headCenter(a.look, a.pos, base, a.scale);
		const yaw = base.rotY ?? 0;
		// gaze directions in WORLD yaw, blended in world space: a body turning under a head that's looking at
		// something no longer drags the target across 'straight behind' (which flipped the head in one frame)
		// a point almost straight below the head (a phone in the lap, the floor at their feet) has no real
		// direction: the closer it is, the more the head just faces the way the body does and looks down
		const near = (o: V3, p: V3, w: number, by: number) => {
			const k = ease(clamp01((dist2(o, p) - 0.12) / 0.33));
			return by + wrapPi(w - by) * k;
		};
		const ang = (tg: Tgt | null): [number, number] => {
			if (tg === null) return [yaw, 0];
			const p = resolveTgt(ctx, tg, h);
			const pitch = -Math.atan2(p[1] - h[1], Math.max(0.05, dist2(h, p)));
			return [near(h, p, faceTo(h, p), yaw), pitch];
		};
		// each channel (head, eyes, shoulders) starts a new look from where it actually was at that moment,
		// not from where the last look was heading (keys closer together than a full turn made heads jump)
		const LS = cc.look;
		let li = 0;
		while (li + 1 < LS.length && LS[li + 1].t <= t) li++;
		const ysC = new Map<number, number>();
		// where a target was at another moment (positions only), so the shape of each head turn is fixed
		// when the look begins and doesn't change while the turn plays out
		const hOff = subv(h, a.pos);
		const angAt = (tg: Tgt | null, tt: number): [number, number] => {
			if (Math.abs(tt - t) < 1e-6) return ang(tg);
			const me = posAt(cc, tt).p;
			const o: V3 = [me[0] + hOff[0], me[1] + hOff[1], me[2] + hOff[2]];
			if (tg === null) return [yawAt(cc, tt, me), 0];
			let p: V3;
			if (Array.isArray(tg)) p = tg;
			else if (ctx.pts[tg]) p = ctx.pts[tg];
			else {
				const k = tg.split('.')[0];
				const oc = CC.get(k);
				const oa = acts.get(k);
				if (!oc || !oa) return ang(tg);
				const q = posAt(oc, tt).p;
				const now = resolveTgt(ctx, tg, h);
				p = [q[0] + now[0] - oa.pos[0], now[1], q[2] + now[2] - oa.pos[2]];
			}
			return [near(o, p, faceTo(o, p), yawAt(cc, tt, me)), -Math.atan2(p[1] - o[1], Math.max(0.05, dist2(o, p)))];
		};
		const gz = (i: number, tt: number, k: 0 | 1 | 2, depth: number): [number, number] => {
			const sg = LS[i];
			const [we, pe] = angAt(sg.v, tt);
			if (sg.d <= 0.002) return [we, pe]; // a jump (a cut to a new scene): already looking there
			const [wp, pp] = depth > 0 && i > 0 ? gz(i - 1, sg.t, k, depth - 1) : angAt(sg.prev, sg.t);
			let ys = ysC.get(i);
			if (ys === undefined) {
				ys = yawAt(cc, sg.t, posAt(cc, sg.t).p);
				ysC.set(i, ys);
			}
			// the gaze swings through the front of the body (as it stood when this look began), the way a
			// person turns their head along with their shoulders, not round the back of their own neck; but
			// never the long way round for a small change. Decided once, from where things were at the start.
			const weS = angAt(sg.v, sg.t)[0];
			const dA = wrapPi(weS - wp);
			const r0 = wrapPi(wp - ys);
			const behind = Math.abs(r0 + dA) > Math.PI;
			const dB = dA - 2 * Math.PI * Math.sign(dA);
			const dS = behind && Math.abs(dB) <= 3.9 ? dB : dA;
			// follow the target if it moves on, staying on the same side of the turn
			const dW = dS + wrapPi(we - wp - dS);
			const hd = Math.max(sg.d, 0.2 + 0.24 * Math.abs(dS));
			const lt = tt - sg.t;
			let u: number;
			if (k === 0) {
				// the head follows a beat after the eyes (slower on big turns, with a tiny settle)
				const u0 = clamp01((lt - 0.05) / hd);
				u = ease(u0) + 0.05 * Math.sin(Math.PI * u0) * u0;
			} else if (k === 1) u = ease(clamp01(lt / 0.07)); // the eyes jump first (a saccade)
			else u = ease(clamp01((lt - 0.14) / (hd * 1.5))); // the shoulders come round last
			return [wp + dW * u, lerp(pp, pe, u)];
		};
		const rel = (w: number) => wrapPi(w - yaw);
		// size and age of the current look change (a blink rides on a big turn)
		const lt = t - LS[li].t;
		const dY = Math.abs(wrapPi(ang(LS[li].v)[0] - gz(li, LS[li].t, 0, 1)[0]));
		const [wH, pH] = gz(li, t, 0, 2);
		const [wE, pE] = gz(li, t, 1, 2);
		const [wB] = gz(li, t, 2, 2);
		const hw = rel(wH);
		let hp = pH;
		const eyW = rel(wE);
		const eyP = pE;
		const ri0 = runInfo.get(c.key)!;
		// a gaze right behind someone: the head eases back to the front instead of flipping from one shoulder
		// to the other (the turn limits fade out over the last 0.9 rad before straight back)
		const fall = (v: number) => clamp01((Math.PI - Math.abs(v)) / 0.9);
		const yb = rel(wB);
		const twist = a.still || (base.fours ?? 0) > 0.3 ? 0 : Math.sign(yb) * Math.min(0.32, 0.3 * Math.abs(yb)) * fall(yb) * (1 - clamp01(ri0.st / 0.2));
		// the neck turns so far; past that the eyes take the rest
		const HY = 1.05;
		const hd0 = hw - twist;
		const hy = Math.sign(hd0) * Math.min(HY, Math.abs(hd0)) * fall(hw);
		hp = Math.max(-0.6, Math.min(0.55, hp));
		const clampA = (v: number, m: number) => Math.max(-m, Math.min(m, v));
		const pupX = clampA(Math.tan(clampA(wrapPi(eyW - hy - twist), 0.5)) / 0.42, 1.15) * fall(eyW);
		const pupY = clampA(-Math.tan(clampA(eyP - hp, 0.4)) / 0.42, 0.8);
		// little eye darts between things (more when scared); Pip barely moves her eyes
		const sd = c.key.length * 1.7 + c.key.charCodeAt(0) * 0.31;
		const sper = 0.9;
		const sT = t + hash(sd) * 3;
		const si = Math.floor(sT / sper);
		const sAmp = a.still ? 0 : c.key === 'PIP' ? 0.2 : 1;
		const lastJump = (i: number) => {
			for (let j = i; j > i - 4; j--) if (hash(j * 3.17 + sd) > 0.42) return j;
			return i - 4;
		};
		const sOf = (i: number): [number, number] => [(hash(i * 12.9898 + sd) - 0.5) * (0.26 + 0.34 * fear) * sAmp, (hash(i * 78.233 + sd) - 0.5) * 0.14 * sAmp];
		const jB = lastJump(si);
		const sB = sOf(jB);
		const sA = sOf(lastJump(jB - 1));
		const sk = ease(clamp01((sT - jB * sper) / 0.05));
		// a blink rides on a big head turn
		const tb = !a.still && dY > 0.55 && lt >= 0 && lt < 0.22 ? Math.sin((Math.PI * lt) / 0.22) * 0.95 : 0;
		// talking: lip-sync, head nods on stressed words, a little sway
		const ln = lineOf(c.key, t);
		const talk = talkOf(c.key, t);
		const nod = nodOf(c.key, t);
		const loud = ln ? /shout|scream|yell/.test(ln.tags) || (/!/.test(ln.text) && /[A-Z]{3,}/.test(ln.text)) : false;
		const whisper = ln ? ln.tags.includes('whisper') : false;
		// startles (lightning, bangs): flinch back, eyes wide, shoulders up
		let jolt = 0;
		for (const s of startles) if (!s.who || s.who.includes(c.key)) jolt = Math.max(jolt, kick(t, s.t, 0.08, 0.7) * (s.k ?? 1));
		if (a.still) jolt = 0;
				const up = (1 - (base.sit ?? 0)) * (1 - (base.kneel ?? 0)) * (1 - (base.fours ?? 0)) * (1 - (base.bench ?? 0));
		let pose: KidPose = {
			...base,
			twist,
			headYaw: hy + nz(t * 0.35, c.key.length * 2.1) * (a.still ? 0 : 0.04),
			headPitch: hp - nod * 0.05 - jolt * 0.12 + nz(t * 0.3, c.key.length * 3.7) * (a.still ? 0 : 0.025),
			pupil: [clampA(pupX + lerp(sA[0], sB[0], sk), 1.2), clampA(pupY + lerp(sA[1], sB[1], sk), 0.85)],
			blink: Math.max(a.still ? 0 : Math.max(blinkAt(t, c.key.length * 3 + c.key.charCodeAt(1)), tb) * (1 - jolt), lidOf.get(c.key) ?? 0),
			eyeScale: (base.eyeScale ?? 1) + jolt * 0.1,
			brow: Math.min(1, (base.brow ?? 0) + jolt * 0.6),
			// startle: duck a little at the knees and pull back; stressed words push the chest forward a touch
			crouch: Math.min(1, (base.crouch ?? 0) + jolt * 0.2 * up),
			lean: (base.lean ?? 0) - jolt * 0.14 + nod * 0.03,
		};
		if (ln) {
			pose.mouth = loud ? 'shout' : 'o';
			pose.talk = talk * (whisper ? 0.65 : 1);
			pose.vowel = shapeOf(c.key, t);
			pose.headRoll = (pose.headRoll ?? 0) + 0.03 * Math.sin(t * 2.1 + c.key.length) * talkSoft(c.key, t);
		} else if (jolt > 0.3) {
			pose.mouth = 'o';
			pose.talk = jolt * 0.3;
		}
		// arms (blend from the previous arm spec)
				const ri = runInfo.get(c.key)!;
		const specs: Arm[] = [];
		const us: number[] = [];
		for (const side of [1, -1] as const) {
						const sgs = side > 0 ? cc.L : cc.R;
			const sg = segAt(sgs, t);
			const A1 = armOf(a, pose, side, sg.cur.v, ctx, ri);
			const sw = switchAt(sg.cur.prev, sg.cur.v);
			specs.push(sg.u < sw ? sg.cur.prev : sg.cur.v);
			us.push(sg.u < sw ? 1 - sg.u / sw : (sg.u - sw) / (1 - sw));
			let out = A1;
			if (sg.u < 1) {
				// blend from where the arm really is: if the last move had not finished, keep it running underneath
				let A0 = armOf(a, pose, side, sg.cur.prev, ctx, ri);
				const i = sgs.indexOf(sg.cur);
				const ps = i > 0 ? sgs[i - 1] : null;
				if (ps && ps.d > 0 && t - ps.t < ps.d) {
					const pu = ease((t - ps.t) / ps.d);
					A0 = blendArm(armOf(a, pose, side, ps.prev, ctx, ri), A0, pu, switchAt(ps.prev, ps.v));
				}
				out = blendArm(A0, A1, sg.u, sw);
			}
			// startle: elbows jump up a little
			const j = jolt * 0.25;
			if (side > 0) pose = {...pose, armL: [out.arm[0] + j, out.arm[1] + j * 0.5], elbowL: out.elbow + j, openL: out.open, gripL: out.grip, aimL: out.aim, rollL: out.roll, fingersL: out.fingers};
			else pose = {...pose, armR: [out.arm[0] + j, out.arm[1] + j * 0.5], elbowR: out.elbow + j, openR: out.open, gripR: out.grip, aimR: out.aim, rollR: out.roll, fingersR: out.fingers};
		}
		acts.set(c.key, {...a, pose, armL: specs[0], armR: specs[1], armU: [us[0], us[1]]});
	}
	return ctx;
};
