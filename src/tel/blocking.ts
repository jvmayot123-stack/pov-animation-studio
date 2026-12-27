import {KidLook} from '../sign/Kid';
import {V3, lerp, ease, clamp01, addv} from '../sign/kit';
import {SAM, TESSA, MILO, JADA, BEN, PIP, PIP_DROWNED, RAY, MOM, SCALE} from './cast';
import {Cast, Compiled, compile, evalCast, Ctx, Key, Startle, Act, resolveTgt} from './rig';
import {PartData, LanternK, NumK, SceneK} from './data';
import {flashAt} from './plan';
import {gripWorld} from '../sign/Kid';
import {LANTERN_TOP} from './props';
import {P1} from './b1';
import {P2} from './b2';
import {P3} from './b3';
import {P4} from './b4';
import {P5} from './b5';
import {P6} from './b6';

// =====================================================================
// The whole film's blocking: every part's keys merged per character, compiled once (module level,
// identical in every render tab), then evaluated as a pure function of t.
// =====================================================================
const PARTS: PartData[] = [P1, P2, P3, P4, P5, P6];
const LOOKS: Record<string, KidLook> = {SAM, TESSA, MILO, JADA, BEN, PIP, PIPD: PIP_DROWNED, RAY, MOM};
const merged = new Map<string, Key[]>();
for (const p of PARTS) for (const [k, ks] of Object.entries(p.keys)) merged.set(k, [...(merged.get(k) ?? []), ...ks]);
export const CAST: Compiled[] = [...merged.entries()].map(([key, keys]) => compile({key, look: LOOKS[key], scale: SCALE[key === 'PIPD' ? 'PIP' : key] ?? 1, keys, still: key === 'PIPD'} as Cast));
const LANTERN: LanternK[] = PARTS.flatMap((p) => p.lantern ?? []).sort((a, b) => a.t - b.t);
const NUMS = new Map<string, NumK[]>();
for (const p of PARTS) for (const n of p.nums ?? []) NUMS.set(n.k, [...(NUMS.get(n.k) ?? []), n]);
for (const v of NUMS.values()) v.sort((a, b) => a.t - b.t);
const SCENES: SceneK[] = PARTS.flatMap((p) => p.scenes ?? []).sort((a, b) => a.t - b.t);
const STARTLES: Startle[] = PARTS.flatMap((p) => p.startles ?? []);

// a numeric channel: holds its value, eases to each new key over d seconds
export const num = (k: string, t: number, dflt = 0): number => {
	const ks = NUMS.get(k);
	if (!ks) return dflt;
	let v = dflt;
	for (const n of ks) {
		if (n.t > t) break;
		const d = n.d ?? 0.3;
		const u = d > 0 ? ease((t - n.t) / d) : 1;
		v = lerp(v, n.v, u);
	}
	return v;
};
export const sceneAt = (t: number): SceneK['s'] => {
	let s: SceneK['s'] = 'cabin';
	for (const k of SCENES) if (k.t <= t) s = k.s;
	return s;
};
// the lantern: who holds it (or where it sits) and how bright it is
export type LanternS = {p: V3; flame: V3; light: V3; on: number; held: boolean; holder: string | null; sway: number; k: number};
const lanternAt = (t: number, ctx: Ctx): LanternS => {
	let holder: string | null = null;
	let side: 1 | -1 = -1;
	let pos: V3 = [0, -20, 0];
	let on = 0;
	let k = 1;
	for (const l of LANTERN) {
		if (l.t > t) break;
		if (l.holder !== undefined) holder = l.holder;
		if (l.side !== undefined) side = l.side;
		if (l.pos) pos = [l.pos[0], l.pos[1] + LANTERN_TOP, l.pos[2]];
		if (l.k !== undefined) k = l.k;
		if (l.on !== undefined) {
			const d = l.d ?? 0;
			on = d > 0 ? lerp(on, l.on, ease((t - l.t) / d)) : l.on;
		}
	}
		let p = pos;
	let sway = 0;
	let push: V3 = [0, 0, 0];
	if (holder) {
		const a = ctx.acts.get(holder);
		// a hidden holder takes her lantern with her (it never hangs in the air on its own)
		if (a && a.hide) p = [0, -20, 0];
		else if (a) {
			p = gripWorld(a.look, a.pos, a.pose, side, a.scale);
			// a hanging lantern swings a little with the walk
						sway = 0.12 * Math.sin((a.pose.walkPh ?? 0) * 1) * Math.min(1, (a.pose.stride ?? 0) * 1.5) + 0.03 * Math.sin(t * 1.3);
			// the light itself sits a little out from the holder's body, so her own coat isn't burnt white
			const dx = p[0] - a.pos[0];
			const dz = p[2] - a.pos[2];
			const dl = Math.hypot(dx, dz) || 1;
			push = [(dx / dl) * 0.4, 0.05, (dz / dl) * 0.4];
		}
	}
	// the lantern gutters a little (never strobes: under 2 Hz)
	const flick = 1 + 0.05 * Math.sin(t * 7.1) * Math.sin(t * 1.7) + 0.03 * Math.sin(t * 11.3 + 1);
		const flame: V3 = [p[0], p[1] - LANTERN_TOP + 0.1, p[2]];
	return {p, flame, light: addv(flame, push), on: clamp01(on) * flick, held: !!holder, holder, sway, k: holder ? k * 0.5 : k};
};
export type Frame = {
	t: number;
	scene: SceneK['s'];
	ctx: Ctx;
	acts: Act[];
	lantern: LanternS;
	flash: number;
	fear: number;
	n: (k: string, d?: number) => number;
};
const PTS: Record<string, V3> = {};
export const frameAt = (t: number): Frame => {
	const fear = num('fear', t, 0.1);
	const ctx = evalCast(CAST, t, PTS, STARTLES, fear);
	const acts = [...ctx.acts.values()].filter((a) => !a.hide);
	const scene = sceneAt(t);
	return {
		t,
		scene,
		ctx,
		acts,
		lantern: lanternAt(t, ctx),
		flash: scene === 'cabin' ? flashAt(t) : 0,
		fear,
		n: (k: string, d = 0) => num(k, t, d),
	};
};
export const tgtAt = (f: Frame, tg: string | V3): V3 => resolveTgt(f.ctx, tg);
