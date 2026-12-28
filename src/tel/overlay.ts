// The see-through layer laid over the 4K picture at the end: the title card (Hall Pass / Substitute design),
// the top-left label (title · PART N, the part's name, Uncle Ray's countdown) and the subtitles.
// Pure functions of time, so identical frames can be found and rendered once.
import {T, plan} from './plan';
import {capKey} from './caps';

const ev = (k: string) => plan.events.find((e) => e.k === k);
const cl = (x: number) => Math.max(0, Math.min(1, x));
const q = (x: number) => Math.round(x * 1000) / 1000;

export const PART_NAMES = ['', "One of You Isn't Real", 'Sam Is Next', 'The Vote', 'Only Five Left', "There's No Pip", 'Pass It On'];

// ---------- the title card ----------
export type TitleS = {t: number; dt: number};
export const titleAt = (t: number): TitleS | null => {
	const e = ev('title');
	if (!e || t < e.s || t > e.e) return null;
	return {t: e.e - e.s, dt: t - e.s};
};

// ---------- the label ----------
const tRay = T('#door_shut');
const p5 = ev('part5')!.s;
const tGlitch = p5 + 0.9; // the clock breaks just after the Part 5 label comes up
const tRayBack = T('#headlights') + 2.0;
const BURST_FLASH = 667.111;
// when the label is off the screen: the cards, the "next day" black, Milo's phone video, the truck memory, the white flash
const hidden: [number, number][] = (() => {
	const out: [number, number][] = [];
	for (const e of plan.events) {
		if (/^(title|choice\d|chose\d)$/.test(e.k)) out.push([e.s - 0.05, e.e + 0.05]);
		if (e.k === 'next_day') out.push([e.s, e.s + 2.2]);
		if (e.k === 'end_card') out.push([e.s, 1e9]);
	}
	out.push([T('#video'), T('#video_splash e')]);
	out.push([T('#truck') + 0.35, T('#truck_end') + 0.75]);
	out.push([BURST_FLASH - 0.05, BURST_FLASH + 0.75]);
	return out.sort((a, b) => a[0] - b[0]);
})();
const partAt = (t: number) => {
	let n = 0;
	for (let i = 1; i <= 6; i++) {
		const e = ev('part' + i);
		if (e && t >= e.s) n = i;
	}
	return n;
};
export type LabelS = {n: number; a: number; timer: string | null; broken: boolean; jit: number};
export const labelAt = (t: number): LabelS | null => {
	const n = partAt(t);
	if (n < 1) return null;
	if (hidden.some(([a, b]) => t >= a && t < b)) return null;
	// fades in from the moment it is allowed back (the part start, or the end of whatever hid it)
	let from = ev('part' + n)!.s;
	for (const [, b] of hidden) if (b <= t && b > from) from = b;
	const a = q(cl((t - from) / 0.3));
	let timer: string | null = null;
	let broken = false;
	let jit = 0;
	if (t >= tRay + 1 && t < tRayBack) {
		const left = Math.max(0, 20 * 60 - (t - tRay));
		const mm = Math.floor(left / 60);
		const ss = Math.floor(left % 60);
		timer = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
		if (t >= tGlitch) {
			broken = true;
			if (t < tGlitch + 1.2) {
				// the digits scramble for a second, shaking, then "--:--" for good
				const f = Math.floor(t * 30);
				const d = (k: number) => '0123456789'[(f * k + 3) % 10];
				timer = `${d(7)}${d(3)}:${d(9)}${d(1)}`;
				jit = Math.round(Math.sin(f * 2.1) * 5);
			} else timer = '--:--';
		}
	}
	return {n, a, timer, broken, jit};
};

// everything that changes the overlay picture
export const ovKey = (t: number): string => {
	const ti = titleAt(t);
	const lb = labelAt(t);
	const c = capKey(t);
	const tk = ti ? `T${Math.round(ti.dt * 30)}` : '';
	const lk = lb ? `L${lb.n}|${lb.a}|${lb.timer ?? ''}|${lb.jit}` : '';
	return tk || lk || c ? `${tk}#${lk}#${c}` : '';
};
