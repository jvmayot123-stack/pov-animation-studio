import planJson from './plan_tel.json';

// NEVER PLAY TELEPHONE IN THE DARK: the timeline from the voice files (line + word times, story events,
// lightning flashes, lip-sync envelopes). `mouth` is whose lips move (null for voices from outside the
// door, on the phone, under the floor, and Sam's thoughts).
export type Word = {w: string; s: number; e: number};
export type Line = {id: string; line: string; spk: string; mouth: string | null; kind: 'say' | 'off' | 'thought'; fx: string | null; tags: string; s: number; e: number; text: string; words: Word[]; env?: number[]; shp?: number[]};
export type Ev = {k: string; s: number; e: number};
export type Plan = {dur: number; frames: number; fps: number; envHz: number; lines: Line[]; events: Ev[]; flashes: {t: number; a: number}[]};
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
// 'S01' line start, 'S01e' line end, 'w:S01:word[:n]' word onset, '#event' / '#event e' event start/end; optional +/- offset
export const T = (a: string): number => {
	const m = a.match(/^(.*?)([+-]\d*\.?\d+)?$/)!;
	const base = m[1];
	const off = m[2] ? parseFloat(m[2]) : 0;
	let t: number;
	if (base.startsWith('#')) {
		const ee = base.endsWith(' e');
		const e = EV(ee ? base.slice(1, -2) : base.slice(1));
		t = ee ? e.e : e.s;
	} else if (base.startsWith('w:')) {
		const [, id, w, n] = base.split(':');
		t = wordAt(id, w, n ? parseInt(n, 10) : 0);
	} else if (byId.has(base)) t = L(base).s;
	else if (base.endsWith('e') && byId.has(base.slice(0, -1))) t = L(base.slice(0, -1)).e;
	else throw new Error('bad time ' + a);
	return t + off;
};
const sample = (arr: number[] | undefined, l: Line, t: number, dflt: number) => {
	if (!arr || !arr.length) return dflt;
	const i = (t - l.s) * plan.envHz;
	const i0 = Math.max(0, Math.min(arr.length - 1, Math.floor(i)));
	const i1 = Math.min(arr.length - 1, i0 + 1);
	const f = Math.max(0, Math.min(1, i - i0));
	return arr[i0] * (1 - f) + arr[i1] * f;
};
// lines bucketed by mouth so lookups are quick
const byMouth = new Map<string, Line[]>();
for (const l of plan.lines) {
	if (!l.mouth) continue;
	const a = byMouth.get(l.mouth) ?? [];
	a.push(l);
	byMouth.set(l.mouth, a);
}
export const lineOf = (who: string, t: number): Line | null => {
	for (const l of byMouth.get(who) ?? []) if (t >= l.s - 0.05 && t <= l.e + 0.05) return l;
	return null;
};
// mouth opening 0..1 for a character at time t (from the voice envelope)
export const talkOf = (who: string, t: number): number => {
	const l = lineOf(who, t);
	return l ? sample(l.env, l, t, 0.4) : 0;
};
// mouth shape 0 = round (oo, o) .. 1 = wide (ee, s)
export const shapeOf = (who: string, t: number): number => {
	const l = lineOf(who, t);
	return l ? sample(l.shp, l, t, 0.5) : 0.5;
};
// the voice level averaged over the last `w` seconds (syllables smoothed out)
const talkAvg = (who: string, t: number, w: number): number => {
	let s = 0;
	for (let i = 0; i < 5; i++) s += talkOf(who, t - (w * i) / 4);
	return s / 5;
};
// a soft voice level for the body (head roll, sway): no per-syllable flicker
export const talkSoft = (who: string, t: number): number => talkAvg(who, t + 0.08, 0.2);
// emphasis: louder now than the third of a second before (head nods on stressed words); both levels are
// averaged and the result is smoothed over ~0.27 s, so a nod is a soft beat of the head, never a twitch
const nodRaw = (who: string, t: number): number => {
	const now = talkAvg(who, t - 0.03, 0.12);
	const before = talkAvg(who, t - 0.2, 0.3);
	return Math.max(-1, Math.min(1, (now - before) * 1.6));
};
const NOD_W = [0.1, 0.38, 0.71, 0.92, 1, 0.92, 0.71, 0.38, 0.1];
const NOD_S = NOD_W.reduce((a, b) => a + b, 0);
export const nodOf = (who: string, t: number): number => {
	if (!lineOf(who, t) && !lineOf(who, t - 0.6)) return 0;
	let s = 0;
	for (let j = -4; j <= 4; j++) s += NOD_W[j + 4] * nodRaw(who, t + j / 30);
	return s / NOD_S;
};
export const speaking = (who: string, t: number) => (byMouth.get(who) ?? []).some((l) => t >= l.s && t <= l.e);
// who is talking right now (any line, any kind) and which line
export const lineAt = (t: number): Line | null => {
	for (const l of plan.lines) if (t >= l.s && t <= l.e) return l;
	return null;
};
// lightning: 0..1 brightness (a double strobe for every flash in the plan)
export const flashAt = (t: number): number => {
	let f = 0;
	for (const fl of plan.flashes) {
		const d = t - fl.t;
		if (d < -0.02 || d > 0.7) continue;
		const a = fl.a;
		const s1 = d < 0 ? 0 : Math.exp(-d / 0.06) * (d < 0.03 ? d / 0.03 : 1);
		const s2 = d > 0.12 ? Math.exp(-(d - 0.12) / 0.12) * 0.75 : 0;
		f = Math.max(f, a * Math.max(s1, s2));
	}
	return Math.min(1, f);
};
// the voice tag ("scared, shaky whisper", "sweet, then creepy") -> a face for the speaker.
// "then ..." parts take over for the second half of the line.
export type TagEmo = 'calm' | 'smile' | 'grin' | 'worried' | 'scared' | 'terror' | 'angry' | 'shock' | 'sad' | 'sly' | 'creepy' | 'pout' | 'focus' | 'bored' | 'cry' | 'relief';
const TAG: [RegExp, TagEmo][] = [
	[/crying with relief|relieved/, 'relief'],
	[/terrified|horrified(?! pause)|panick|freaking out|screaming|desperate|confused screams/, 'terror'],
	[/shocked|startled|gasp|realizing|horrified pause/, 'shock'],
	[/crying|sniffles/, 'cry'],
	[/sad|weak|tired/, 'sad'],
	[/creepy|cold|darker|dropping low/, 'creepy'],
	[/scared but brave|brave|determined|intense|steady|serious|firm|urgent/, 'focus'],
	[/scared|shak|shiver|voice cracking/, 'scared'],
	[/worried|uneasy|hesitant|unsure|nervous|confused|begging|pleading/, 'worried'],
	[/straining|struggling|angry|pounding|banging/, 'angry'],
	[/annoyed|unhappy|upset|defensive/, 'pout'],
	[/smug|sarcastic|lying|suspicious/, 'sly'],
	[/excited|giggl|laughs|happy|cheerful|clapping/, 'grin'],
	[/sweet|cute|innocent|sing-song|smiling|joking/, 'smile'],
	[/dry|flat/, 'bored'],
	[/calm|quiet/, 'calm'],
];
const tagEmo = (part: string): TagEmo | null => {
	for (const [re, e] of TAG) if (re.test(part)) return e;
	return null;
};
const emoCache = new Map<string, [TagEmo | null, TagEmo | null]>();
const lineEmos = (l: Line): [TagEmo | null, TagEmo | null] => {
	const hit = emoCache.get(l.id);
	if (hit) return hit;
	const parts = l.tags.split(',').map((x) => x.trim());
	const thenIdx = parts.findIndex((x) => x.startsWith('then'));
	const first = (thenIdx >= 0 ? parts.slice(0, thenIdx) : parts).map(tagEmo).find((x) => x) ?? null;
	const second = thenIdx >= 0 ? parts.slice(thenIdx).map(tagEmo).find((x) => x) ?? first : first;
	const out: [TagEmo | null, TagEmo | null] = [first, second];
	emoCache.set(l.id, out);
	return out;
};
// the face a speaker makes for the line they're saying (and holds for half a second after); k = 0..1 weight
export const speakEmo = (who: string, t: number): {emo: TagEmo | null; k: number} => {
	for (const l of byMouth.get(who) ?? []) {
		if (t < l.s - 0.15 || t > l.e + 0.6) continue;
		const [a, b] = lineEmos(l);
		const u = (t - l.s) / Math.max(0.1, l.e - l.s);
		const emo = u < 0.5 ? a : b;
		const k = Math.min(1, (t - (l.s - 0.15)) / 0.2, (l.e + 0.6 - t) / 0.4);
		return {emo, k: Math.max(0, k)};
	}
	return {emo: null, k: 0};
};
