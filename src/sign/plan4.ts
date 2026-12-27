import planJson from './plan4.json';

// the Part 4 timeline: line + word times from the voice files, story events, lip-sync envelopes
export type Word = {w: string; s: number; e: number};
export type Line = {id: string; spk: string; s: number; e: number; words: Word[]; env?: number[]; shp?: number[]};
export type Ev = {k: string; s: number; e: number};
export type Plan = {dur: number; frames: number; fps: number; envHz: number; lines: Line[]; events: Ev[]};
export const plan = planJson as unknown as Plan;
const byId = new Map(plan.lines.map((l) => [l.id, l]));
export const L = (id: string): Line => {
	const l = byId.get(id);
	if (!l) throw new Error('no line ' + id);
	return l;
};
export const EV = (k: string, n = 0): Ev => {
	const e = plan.events.filter((x) => x.k === k)[n];
	if (!e) throw new Error('no event ' + k);
	return e;
};
export const norm = (w: string) => w.toLowerCase().replace(/[’']/g, "'").split("'")[0].replace(/[^a-z0-9]/g, '');
export const wordAt = (id: string, w: string, n = 0): number => {
	const ws = L(id).words;
	const key = norm(w);
	const exact = ws.filter((x) => norm(x.w) === key);
	const pick = exact.length ? exact : ws.filter((x) => norm(x.w).startsWith(key));
	const hit = pick[Math.min(n, pick.length - 1)];
	if (!hit) throw new Error(`no word ${w} in ${id}`);
	return hit.s;
};
// 'S4-01' line start, 'S4-01e' line end, 'w:L4-02:hold[:n]' word onset, with optional +/- offset
export const T = (a: string): number => {
	if (byId.has(a)) return L(a).s;
	if (a.endsWith('e') && byId.has(a.slice(0, -1))) return L(a.slice(0, -1)).e;
	const m = a.match(/^(.*?)([+-]\d*\.?\d+)?$/)!;
	const base = m[1];
	const off = m[2] ? parseFloat(m[2]) : 0;
	let t: number;
	if (base.startsWith('w:')) {
		const [, id, w, n] = base.split(':');
		t = wordAt(id, w, n ? parseInt(n, 10) : 0);
	} else if (base.endsWith('e') && byId.has(base.slice(0, -1))) t = L(base.slice(0, -1)).e;
	else t = L(base).s;
	return t + off;
};
// mouth opening 0..1 for a speaker at time t (from the voice envelope)
export const talkOf = (spk: string, t: number): number => {
	for (const l of plan.lines) {
		if (l.spk !== spk || t < l.s - 0.05 || t > l.e + 0.05) continue;
		if (!l.env || !l.env.length) return 0.5 + 0.5 * Math.sin(t * 20);
		const i = (t - l.s) * plan.envHz;
		const i0 = Math.max(0, Math.min(l.env.length - 1, Math.floor(i)));
		const i1 = Math.min(l.env.length - 1, i0 + 1);
		const f = Math.max(0, Math.min(1, i - i0));
		return l.env[i0] * (1 - f) + l.env[i1] * f;
	}
	return 0;
};
const sample = (arr: number[] | undefined, l: Line, t: number, dflt: number) => {
	if (!arr || !arr.length) return dflt;
	const i = (t - l.s) * plan.envHz;
	const i0 = Math.max(0, Math.min(arr.length - 1, Math.floor(i)));
	const i1 = Math.min(arr.length - 1, i0 + 1);
	const f = Math.max(0, Math.min(1, i - i0));
	return arr[i0] * (1 - f) + arr[i1] * f;
};
// mouth shape 0 = round (oo, o) .. 1 = wide (ee, s), from the voice's brightness
export const shapeOf = (spk: string, t: number): number => {
	for (const l of plan.lines) if (l.spk === spk && t >= l.s - 0.05 && t <= l.e + 0.05) return sample(l.shp, l, t, 0.5);
	return 0.5;
};
// speech emphasis: how much louder this moment is than the last third of a second (head nods on stressed words)
export const nodOf = (spk: string, t: number): number => {
	const now = talkOf(spk, t - 0.05);
	const before = (talkOf(spk, t - 0.2) + talkOf(spk, t - 0.32) + talkOf(spk, t - 0.44)) / 3;
	return Math.max(-1, Math.min(1, (now - before) * 1.6));
};
export const speaking = (spk: string, t: number) => plan.lines.some((l) => l.spk === spk && t >= l.s && t <= l.e);
