import {plan} from './plan';
import type {Line} from './plan';

// Burned-in subtitles for the Telephone long form, in the same style as the Sign Shorts: 2-3 words at a time,
// the word being said lights up, a speaker tag above. Pure functions (no React) so the frames can be listed
// in node: only frames where something changes get rendered, then laid over the 4K picture.
export type CapWord = {w: string; s: number; e: number};
export type Chunk = {i: number; words: CapWord[]; s: number; e: number; ln: Line};
export type CapStyle = {tag: string; tagCol: string; red: boolean; italic: boolean};

const COL: Record<string, string> = {SAM: '#8fd3ff', TESSA: '#c9a6ff', MILO: '#7fe08a', JADA: '#5fe3d0', BEN: '#ffb36b', PIP: '#ffd84a', RAY: '#ff9a8a', MOM: '#ff8fc8'};
const BASE: Record<string, string> = {SAM: 'SAM', TESSA: 'TESSA', MILO: 'MILO', JADA: 'JADA', BEN: 'BEN', PIP: 'PIP', RAY: 'UNCLE RAY', MOM: 'MOM'};
// the voices in the dark in Part 5 are the thing copying them
const LURES: Record<string, string> = {M15: "MILO'S VOICE (UNDER THE FLOOR)", T22: "TESSA'S VOICE (IN THE DARK)"};

export const styleOf = (l: Line): CapStyle => {
	const base = BASE[l.spk] ?? l.spk;
	const whisper = /whisper/.test(l.tags);
	const lure = LURES[l.id.split('@')[0]];
	const red = !!lure || (l.spk === 'SAM' && l.kind === 'off') || (l.spk === 'PIP' && /creepy|cold/.test(l.tags));
	let tag: string;
	if (lure) tag = lure;
	else if (l.spk === 'SAM' && l.kind === 'off') tag = l.fx === 'ghost' ? "SAM'S VOICE (WHISPERING)" : "SAM'S VOICE (OUTSIDE)";
	else if (l.kind === 'off' && l.fx === 'phone') tag = `${base} (ON THE PHONE)`;
	else if (l.kind === 'off' && l.fx === 'video') tag = `${base} (ON THE VIDEO)`;
	else if (l.kind === 'off') tag = `${base} (THROUGH THE DOOR)`;
	else if (l.kind === 'thought') tag = `${base} (THINKING)`;
	else if (whisper) tag = `${base} (WHISPERING)`;
	else tag = l.spk === 'SAM' ? 'SAM (YOU)' : base;
	return {tag, tagCol: COL[l.spk] ?? '#ffffff', red, italic: l.kind === 'thought' || whisper};
};

export const chunks: Chunk[] = (() => {
	const out: Chunk[] = [];
	for (const ln of plan.lines) {
		const ws = ln.words;
		if (!ws.length) continue;
		let i = 0;
		while (i < ws.length) {
			const seg = [ws[i]];
			let len = ws[i].w.length;
			while (seg.length < 3 && i + seg.length < ws.length && !/[.,!?—…"']$/.test(seg[seg.length - 1].w) && len + ws[i + seg.length].w.length <= 14) {
				len += ws[i + seg.length].w.length + 1;
				seg.push(ws[i + seg.length]);
			}
			out.push({i: out.length, words: seg, s: seg[0].s - 2 / 30, e: 0, ln});
			i += seg.length;
		}
		out[out.length - 1].e = ln.e + 0.25;
	}
	for (let i = 0; i < out.length - 1; i++) if (!out[i].e || out[i].e > out[i + 1].s) out[i].e = out[i].e && out[i].e < out[i + 1].s ? out[i].e : out[i + 1].s;
	return out;
})();

// never over the title, the part cards, the choice cards or the end card
const HIDE = plan.events.filter((e) => /^(title|part\d|choice\d|chose\d|next_day|end_card)$/.test(e.k));
export const cleanWord = (w: string) => w.replace(/^['"“”‘’]+|['"“”‘’]+$/g, '').toUpperCase();

export type CapState = {c: Chunk; a: number; on: boolean[]};
export const capAt = (t: number): CapState | null => {
	if (HIDE.some((e) => t >= e.s && t <= e.e)) return null;
	const c = chunks.find((x) => t >= x.s && t < x.e);
	if (!c) return null;
	const a = 0.85 + 0.15 * Math.min(1, Math.max(0, (t - c.s) / 0.08));
	// one word lit at a time: it hands over to the next word as that one starts
	const ws = c.ln.words;
	const on = c.words.map((w) => {
		const nx = ws[ws.indexOf(w) + 1];
		return t >= w.s - 0.04 && t < Math.min(w.e + 0.08, nx ? nx.s - 0.04 : Infinity);
	});
	return {c, a, on};
};
// everything that changes the picture, so identical frames are rendered once
export const capKey = (t: number): string => {
	const s = capAt(t);
	return s ? `${s.c.i}|${s.a.toFixed(3)}|${s.on.map((o) => (o ? 1 : 0)).join('')}` : '';
};
