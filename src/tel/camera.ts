import {V3, lerp, ease, clamp01, lerp3, nz, rotY, addv, subv, scalev, lenv, dist2} from '../sign/kit';
import {headCenter} from '../sign/Kid';
import {Frame, frameAt, tgtAt} from './blocking';
import {CAB} from './cabin';
import {headOfAct, Act} from './rig';
import {lineOf} from './plan';

// =====================================================================
// The camera: a list of shots (cuts), each a framing rule that reads the frame (where the actors are).
// Long-form grammar: hold 3-6 s, classic coverage, slow pushes on some holds, still frames
// (hand-held only where a shot asks for it: the chase, the panic).
// =====================================================================
export type Shot = {
	t: number;
	k: 'cam' | 'look' | 'cu' | 'pov' | 'two' | 'ots';
	pos?: V3;
	pos2?: V3;
	tgt?: V3;
	tgt2?: V3;
	arc?: boolean; // tgt -> tgt2 swings round the camera (a pan) instead of sliding in a straight line
	to?: string | V3; // look target (actor key, actor part, or point)
	who?: string; // cu / ots subject
	b?: string; // two-shot second actor
	side?: number; // angle around the subject (radians from where it faces)
	d?: number; // distance
	dy?: number; // height offset
	fov?: number;
	fov2?: number;
	dur?: number; // push duration (defaults to the whole shot)
	push?: number; // slow push-in amount (0.06-0.14 of the distance) across the hold
	hh?: number; // hand-held amount (0 = locked off)
	roll?: number;
	pov?: boolean;
};
export type Cam = {pos: V3; tgt: V3; fov: number; roll?: number};
const headOf = (f: Frame, k: string): V3 | null => {
	const a = f.ctx.acts.get(k);
	return a ? headOfAct(a) : null;
};
// Sam's eye (for POV shots): just in front of his face
export const samEye = (f: Frame): V3 => {
	const a = f.ctx.acts.get('SAM');
	if (!a) return [0, 1.2, 0];
	const h = headCenter(a.look, a.pos, a.pose, a.scale);
	const yaw = (a.pose.rotY ?? 0) + (a.pose.headYaw ?? 0);
	return addv(h, addv(rotY([0, 0, 0.09], yaw), [0, 0.01, 0]));
};
// a pan: the aim swings round p from a to b (yaw, height and distance eased together)
const arcTgt = (p: V3, a: V3, b: V3, u: number): V3 => {
	const ya = Math.atan2(a[0] - p[0], a[2] - p[2]);
	let yb = Math.atan2(b[0] - p[0], b[2] - p[2]);
	while (yb - ya > Math.PI) yb -= 2 * Math.PI;
	while (yb - ya < -Math.PI) yb += 2 * Math.PI;
	const y = ya + (yb - ya) * u;
	const r = Math.hypot(a[0] - p[0], a[2] - p[2]) * (1 - u) + Math.hypot(b[0] - p[0], b[2] - p[2]) * u;
	return [p[0] + Math.sin(y) * r, a[1] + (b[1] - a[1]) * u, p[2] + Math.cos(y) * r];
};
type Vr = {off: number; dm: number; side: number; zf?: boolean};
const V0: Vr = {off: 0, dm: 1, side: 1};
const evalShot = (s: Shot, f: Frame, t0: number, t1: number, vr: Vr = V0): Cam | null => {
	const t = f.t;
	const u = ease(clamp01((t - s.t) / (s.dur ?? Math.max(0.5, t1 - t0))));
	const fov = s.fov2 !== undefined ? lerp(s.fov ?? 45, s.fov2, u) : s.fov ?? 45;
	let c: Cam | null = null;
	switch (s.k) {
		case 'cam': {
			const p = s.pos2 ? lerp3(s.pos!, s.pos2, u) : s.pos!;
			c = {pos: p, tgt: s.tgt2 ? (s.arc ? arcTgt(p, s.tgt!, s.tgt2, u) : lerp3(s.tgt!, s.tgt2, u)) : s.tgt!, fov, roll: s.roll};
			break;
		}
		case 'look': {
			const p = s.pos2 ? lerp3(s.pos!, s.pos2, u) : s.pos!;
			c = {pos: p, tgt: tgtAt(f, s.to!), fov, roll: s.roll};
			break;
		}
		case 'pov': {
			const eye = samEye(f);
			c = {pos: eye, tgt: tgtAt(f, s.to!), fov, roll: s.roll};
			break;
		}
		case 'cu': {
			const a = f.ctx.acts.get(s.who!);
			if (!a) return null;
			const h = headOfAct(a);
			const yaw = (a.pose.rotY ?? 0) + (a.pose.headYaw ?? 0) * 0.6 + (s.side ?? 0.35) + vr.off;
			const adult = a.look.adult ? 1.15 : 1;
			const d = (s.d ?? 1.15) * adult * Math.max(0.8, a.scale) * vr.dm;
			c = {pos: [h[0] + Math.sin(yaw) * d, h[1] + (s.dy ?? 0.02), h[2] + Math.cos(yaw) * d], tgt: [h[0], h[1] - 0.12 * adult * a.scale, h[2]], fov};
			break;
		}
		case 'two': {
			const A = headOf(f, s.who!);
			const B = headOf(f, s.b!);
			if (!A || !B) return null;
			const mid = lerp3(A, B, 0.5);
			const ab = subv(B, A);
			const sep = Math.hypot(ab[0], ab[2]) || 0.3;
			// perpendicular to the line between them, on the side given
						const sd = s.side ?? vr.side;
			const n0: V3 = [(-ab[2] / sep) * sd, 0, (ab[0] / sep) * sd];
			const n = rotY(n0, vr.off);
			const d = (s.d ?? 1) * Math.max(1.05, sep * 1.25 + 0.6) * vr.dm;
			c = {pos: [mid[0] + n[0] * d, mid[1] + (s.dy ?? 0.05), mid[2] + n[2] * d], tgt: [mid[0], mid[1] - 0.1, mid[2]], fov};
			break;
		}
		case 'ots': {
			// over the shoulder of `who`, onto `to`
			const A = f.ctx.acts.get(s.who!);
			const B = typeof s.to === 'string' ? headOf(f, s.to.split('.')[0]) : (s.to as V3);
			if (!A || !B) return null;
			const ha = headOfAct(A);
			const dir = subv(B, ha);
			const L = Math.hypot(dir[0], dir[2]) || 1;
			const back: V3 = [(-dir[0] / L) * (s.d ?? 0.55), 0, (-dir[2] / L) * (s.d ?? 0.55)];
						const sw = (s.side ?? 0.28) + vr.off * 0.4;
			const side: V3 = [(dir[2] / L) * sw, 0, (-dir[0] / L) * sw];
			c = {pos: addv(addv(ha, back), addv(side, [0, (s.dy ?? 0.12), 0])), tgt: [B[0], B[1] - 0.08, B[2]], fov};
			break;
		}
	}
		if (!c) return null;
	if (vr.zf && vr.dm !== 1) c = {...c, fov: Math.max(16, (2 * Math.atan(Math.tan((c.fov * Math.PI) / 360) / vr.dm) * 180) / Math.PI)};
	// a slow push across the hold
	if (s.push) {
		const k = s.push * ease(clamp01((t - s.t) / Math.max(0.5, t1 - t0)));
		c = {...c, pos: lerp3(c.pos, c.tgt, k)};
	}
	return c;
};
// ---------------------------------------------------------------------
// keep the view clear: no other actor between the lens and the subject, the lens inside the room and out of
// the furniture, and in front of the faces. Picked once per shot (from pure functions, so every tab agrees).
const segDist = (p1: V3, q1: V3, p2: V3, q2: V3): number => {
	const d1 = subv(q1, p1);
	const d2 = subv(q2, p2);
	const r = subv(p1, p2);
	const a = d1[0] * d1[0] + d1[1] * d1[1] + d1[2] * d1[2];
	const e = d2[0] * d2[0] + d2[1] * d2[1] + d2[2] * d2[2];
	const f = d2[0] * r[0] + d2[1] * r[1] + d2[2] * r[2];
	const c = d1[0] * r[0] + d1[1] * r[1] + d1[2] * r[2];
	const b = d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2];
	const den = a * e - b * b;
	let sN = den > 1e-9 ? clamp01((b * f - c * e) / den) : 0;
	let tN = (b * sN + f) / e;
	if (tN < 0) {
		tN = 0;
		sN = clamp01(-c / a);
	} else if (tN > 1) {
		tN = 1;
		sN = clamp01((b - c) / a);
	}
	const c1 = addv(p1, scalev(d1, sN));
	const c2 = addv(p2, scalev(d2, tN));
	return lenv(subv(c1, c2));
};
type Box = [number, number, number, number, number]; // x0 x1 z0 z1 ytop
const FURN: Box[] = [
	[-1.45, 1.05, 0.8, 1.95, 1.0], // couch (the back reaches z 1.72, 0.97 high; a lens just behind it saw only red)
	[-2.85, -1.85, 0.6, 1.5, 1.05], // armchair
	[1.05, 1.55, 1.1, 1.6, 1.1], // side table and its lamp (the shade is up to 1.08)
	[-3.2, -2.3, -1.5, 0.3, 1.25], // fireplace
];
const roomOk = (p: V3): number => {
	let pen = 0;
	const inLiving = p[0] > CAB.X0 + 0.12 && p[0] < CAB.X1 - 0.12 && p[2] > CAB.Z0 + 0.12 && p[2] < CAB.Z1 - 0.12;
	const inHall = p[0] >= CAB.X1 - 0.12 && p[0] < CAB.hall.x1 && p[2] > CAB.hall.z[0] + 0.1 && p[2] < CAB.hall.z[1] - 0.1;
	const inBath = p[0] > CAB.bath.x[0] + 0.1 && p[0] < CAB.bath.x[1] - 0.1 && p[2] > CAB.bath.z[0] + 0.1 && p[2] < CAB.bath.z[1] - 0.1;
	if (!inLiving && !inHall && !inBath) pen += 3;
	if (p[1] < 0.25 || p[1] > CAB.H - 0.15) pen += 3;
	for (const b of FURN) if (p[0] > b[0] && p[0] < b[1] && p[2] > b[2] && p[2] < b[3] && p[1] < b[4] + 0.12) pen += 3;
	return pen;
};
const occl = (f: Frame, cam: V3, tgt: V3, skip: string[]): number => {
	let n = 0;
	const L = lenv(subv(tgt, cam));
	if (L < 0.05) return 0;
	// stop just short of the subject
	const end = addv(cam, scalev(subv(tgt, cam), Math.max(0, (L - 0.16) / L)));
	for (const a of f.acts) {
		if (skip.includes(a.key)) continue;
		const h = headOfAct(a);
		const r = 0.19 * a.scale * (a.look.adult ? 1.15 : 1);
		const d = segDist(cam, end, [a.pos[0], a.pos[1] + 0.05, a.pos[2]], [h[0], h[1] + 0.13 * a.scale, h[2]]);
		if (d < r) n += 1 + (r - d) / r;
		// the lens inside someone
		const dc = segDist(cam, cam, [a.pos[0], a.pos[1] + 0.05, a.pos[2]], [h[0], h[1] + 0.13 * a.scale, h[2]]);
		if (dc < r + 0.12) n += 2;
	}
	return n;
};
const facing = (f: Frame, cam: V3, keys: string[]): number => {
	let pen = 0;
	for (const k of keys) {
		const a = f.ctx.acts.get(k);
		if (!a) continue;
		const h = headOfAct(a);
		const yaw = (a.pose.rotY ?? 0) + (a.pose.twist ?? 0) + (a.pose.headYaw ?? 0);
		const fw: V3 = [Math.sin(yaw), 0, Math.cos(yaw)];
		const to = subv(cam, h);
		const l = Math.hypot(to[0], to[2]) || 1;
		const dot = (fw[0] * to[0] + fw[2] * to[2]) / l;
		if (dot < -0.1) pen += 1.2;
		else if (dot < 0.25) pen += 0.4;
	}
	return pen;
};
// other people's heads that sit in the frame nearer than the subject (a big face cut by the frame edge)
const clutter = (f: Frame, c: Cam, skip: string[], subj: V3): number => {
	const fwd = subv(c.tgt, c.pos);
	const fl = lenv(fwd) || 1;
	const F: V3 = scalev(fwd, 1 / fl);
	const Rr: V3 = [-F[2], 0, F[0]];
	const rl = Math.hypot(Rr[0], Rr[2]) || 1;
	const R: V3 = [Rr[0] / rl, 0, Rr[2] / rl];
	const U: V3 = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
	const th = Math.tan((c.fov * Math.PI) / 360);
	const tw = th * (16 / 9);
	const vs = subv(subj, c.pos);
	const zs = vs[0] * F[0] + vs[1] * F[1] + vs[2] * F[2];
	let pen = 0;
	for (const a of f.acts) {
		if (skip.includes(a.key)) continue;
		const h = headOfAct(a);
		const chest: V3 = [h[0] * 0.6 + a.pos[0] * 0.4, h[1] - 0.3 * a.scale, h[2] * 0.6 + a.pos[2] * 0.4];
		for (const [pt, rad, w] of [[h, 0.13, 1], [chest, 0.2, 0.6]] as [V3, number, number][]) {
			const v = subv(pt, c.pos);
			const z = v[0] * F[0] + v[1] * F[1] + v[2] * F[2];
			if (z < 0.05) continue;
			const x = (v[0] * R[0] + v[2] * R[2]) / z;
			const y = (v[0] * U[0] + v[1] * U[1] + v[2] * U[2]) / z;
			const r = (rad * a.scale) / z;
			if (Math.abs(x) - r > tw || Math.abs(y) - r > th) continue;
			if (z > zs * 0.92) {
				pen += 0.05 * w;
				continue;
			}
			const size = r / th;
			const cen = 1 - 0.55 * Math.min(1, Math.max(Math.abs(x) / tw, Math.abs(y) / th));
			// a face cut by the frame edge is the worst kind
			const cut = Math.abs(x) + r > tw || Math.abs(y) + r > th ? 1.4 : 1;
			pen += w * Math.min(4, size * 3.5) * cen * cut;
		}
	}
	return pen;
};
const VCACHE = new Map<number, Vr>();
const OFFS = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25];
const pickVariant = (s: Shot, i: number, t0: number, t1: number): Vr => {
	const hit = VCACHE.get(i);
	if (hit) return hit;
	const keys = s.k === 'two' ? [s.who!, s.b!] : [s.who!];
	const skip = s.k === 'ots' ? [s.who!, typeof s.to === 'string' ? s.to.split('.')[0] : ''] : keys;
	const looks = s.k === 'ots' ? [typeof s.to === 'string' ? s.to.split('.')[0] : ''] : keys;
	const times = [t0 + 0.25, (t0 + t1) / 2, Math.max(t0 + 0.3, t1 - 0.3)];
	const frames = times.map((tt) => frameAt(tt));
	let best: Vr = V0;
	let bestS = Infinity;
	const sides = s.k === 'two' && s.side === undefined ? [1, -1] : [1];
		const dms: [number, boolean][] = s.k === 'ots' ? [[1, false]] : [[1, false], [0.85, false], [1.35, true], [1.75, true], [2.2, true]];
	for (const side of sides)
		for (const [dm, zf] of dms)
			for (const off of OFFS) {
				const vr: Vr = {off, dm, side, zf};
				let sc = Math.abs(off) * 0.12 + Math.abs(dm - 1) * 0.12;
				for (const f of frames) {
					const c = evalShot(s, f, t0, t1, vr);
					if (!c) {
						sc += 5;
						continue;
					}
										const subj = s.k === 'two' ? c.tgt : (() => {
						const a = f.ctx.acts.get(looks[0]);
						return a ? headOfAct(a) : c.tgt;
					})();
										sc += occl(f, c.pos, c.tgt, skip) + roomOk(c.pos) + facing(f, c.pos, looks) + clutter(f, c, skip, subj);
					if (s.k === 'ots') {
						const A = f.ctx.acts.get(s.who!);
						if (A && lenv(subv(c.pos, headOfAct(A))) < 0.3 * A.scale) sc += 3;
					}
				}
				if (sc < bestS - 1e-6) {
					bestS = sc;
					best = vr;
				}
			}
	VCACHE.set(i, best);
	return best;
};
let SHOTS: Shot[] = [];
export const setShots = (s: Shot[]) => {
	SHOTS = [...s].sort((a, b) => a.t - b.t);
	VCACHE.clear();
	ACACHE.clear();
};
export const shotIndex = (t: number) => {
	let i = 0;
	while (i + 1 < SHOTS.length && SHOTS[i + 1].t <= t) i++;
	return i;
};
export const shotList = () => SHOTS;
export const shotVariant = (i: number) => VCACHE.get(i);
// ---------------------------------------------------------------------
// close-ups and two-shots don't orbit with the head: the lens is placed once per shot (at the moment, of three,
// that keeps the faces most toward the lens and the view clearest across the whole hold) and then only travels
// with the actor's feet if they walk. The aim still follows the head. (Following the head's yaw every frame swung
// the camera up to 2 m when someone turned to look at somebody else.)
type Anchor = {pos: V3; root: V3};
const ACACHE = new Map<number, Anchor | null>();
const rootOf = (s: Shot, f: Frame): V3 | null => {
	const A = f.ctx.acts.get(s.who!);
	if (!A) return null;
	if (s.k === 'two') {
		const B = f.ctx.acts.get(s.b!);
		return B ? lerp3(A.pos, B.pos, 0.5) : null;
	}
	return A.pos;
};
const noPush = (s: Shot): Shot => (s.push ? {...s, push: undefined} : s);
// how much each face turns away from the lens: 0 frontal, 1 profile, 2 the back of the head
const turnAway = (f: Frame, cam: V3, keys: string[]): number => {
	let pen = 0;
	for (const k of keys) {
		const a = f.ctx.acts.get(k);
		if (!a) continue;
		const h = headOfAct(a);
		const yaw = (a.pose.rotY ?? 0) + (a.pose.twist ?? 0) + (a.pose.headYaw ?? 0);
		const to = subv(cam, h);
		const l = Math.hypot(to[0], to[2]) || 1;
		const dot = (Math.sin(yaw) * to[0] + Math.cos(yaw) * to[2]) / l;
		pen += 1 - dot + (dot < 0.2 ? 0.6 : 0);
	}
	return pen;
};
const anchorOf = (s: Shot, i: number, t0: number, t1: number, vr: Vr): Anchor | null => {
	if (ACACHE.has(i)) return ACACHE.get(i)!;
	const lo = t0 + 0.05;
	const hi = Math.max(lo, t1 - 0.05);
	const at = (u: number) => lo + (hi - lo) * u;
	const keys = s.k === 'two' ? [s.who!, s.b!] : [s.who!];
	// sample the hold; the moments the subject is talking count double (that's when the mouth has to show)
	const st = [0.1, 0.3, 0.5, 0.7, 0.9].map(at);
	const sf = st.map((tt) => frameAt(tt));
	const sw = st.map((tt) => (keys.some((k) => lineOf(k, tt)) ? 2 : 1));
	const cf = [0.08, 0.3, 0.5, 0.7, 0.92].map((u) => frameAt(at(u)));
	// the side and distance stay as the variant picker chose them (it knows the walls); only the moment is chosen here
	let best: Anchor | null = null;
	let bestS = Infinity;
	for (const fc of cf) {
		const r = rootOf(s, fc);
		const c = evalShot(noPush(s), fc, t0, t1, vr);
		if (!r || !c) continue;
		let sc = 0;
		sf.forEach((f, j) => {
			const r2 = rootOf(s, f);
			if (!r2) {
				sc += 3 * sw[j];
				return;
			}
			const p = addv(c.pos, subv(r2, r));
			const subj = s.k === 'two' ? lerp3(headOf(f, s.who!) ?? c.tgt, headOf(f, s.b!) ?? c.tgt, 0.5) : headOf(f, s.who!) ?? c.tgt;
			sc += sw[j] * (turnAway(f, p, keys) + occl(f, p, subj, keys) + roomOk(p));
		});
		if (sc < bestS - 1e-6) {
			bestS = sc;
			best = {pos: c.pos, root: r};
		}
	}
	ACACHE.set(i, best);
	return best;
};
export type CamOut = Cam & {idx: number; pov: boolean};
export const cameraAt = (f: Frame): CamOut | null => {
	const t = f.t;
	const i = shotIndex(t);
	const s = SHOTS[i];
	if (!s) return null;
	const t0 = s.t;
	const t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t : t0 + 4;
		const vr = s.k === 'cu' || s.k === 'two' || s.k === 'ots' ? pickVariant(s, i, t0, t1) : V0;
	const anch = s.k === 'cu' || s.k === 'two' ? anchorOf(s, i, t0, t1, vr) : null;
	const ev = (ff: Frame): Cam | null => {
		const cc = evalShot(anch ? noPush(s) : s, ff, t0, t1, vr);
		if (!cc || !anch) return cc;
		const r = rootOf(s, ff);
		return r ? {...cc, pos: addv(anch.pos, subv(r, anch.root))} : cc;
	};
	let c = ev(f);
	if (!c) return null;
	if (s.k !== 'cam') {
		// aim/position averaged over +-2 frames inside the shot: nods and syllable bobs don't twitch the frame
		const W = [1, 2, 3, 2, 1];
		const acc: V3 = [0, 0, 0];
		const accP: V3 = [0, 0, 0];
		let ws = 0;
		for (let j = -2; j <= 2; j++) {
			const tt = t + j / 30;
			if (shotIndex(tt) !== i) continue;
			const cc = j === 0 ? c : ev(frameAt(tt));
			if (!cc) continue;
			const w = W[j + 2];
			for (let q = 0; q < 3; q++) {
				acc[q] += cc.tgt[q] * w;
				accP[q] += cc.pos[q] * w;
			}
			ws += w;
		}
		if (ws > 0) c = {...c, tgt: scalev(acc, 1 / ws), pos: scalev(accP, 1 / ws)};
	}
	// the slow push, applied after the anchor (toward wherever the face is now)
	if (anch && s.push) {
		const k = s.push * ease(clamp01((t - t0) / Math.max(0.5, t1 - t0)));
		c = {...c, pos: lerp3(c.pos, c.tgt, k)};
	}
	const hh = s.hh ?? 0;
	if (hh > 0) {
		c = {
			...c,
			pos: [c.pos[0] + nz(t * 0.9, 1.3) * 0.012 * hh, c.pos[1] + nz(t * 1.1, 4.1) * 0.008 * hh, c.pos[2] + nz(t * 0.8, 7.7) * 0.012 * hh],
			tgt: [c.tgt[0] + nz(t * 0.7, 2.9) * 0.018 * hh, c.tgt[1] + nz(t * 0.85, 5.3) * 0.012 * hh, c.tgt[2] + nz(t * 0.75, 8.1) * 0.012 * hh],
		};
	}
	return {...c, idx: i, pov: s.k === 'pov' || !!s.pov};
};
export const _cam = {lenv, dist2, roomOk};
export type {Act};
