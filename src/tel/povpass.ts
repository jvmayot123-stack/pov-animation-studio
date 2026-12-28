import {V3, lenv, subv} from '../sign/kit';
import {Shot, samEye} from './camera';
import {frameAt, sceneAt} from './blocking';
import {plan} from './plan';
import {headOfAct} from './rig';

// =====================================================================
// The POV pass: whole stretches of the film seen through Sam's eyes (the channel's style). Inside each stretch the
// shots are replaced by POV "looks": Sam's head turns to whoever is talking, and to what each original shot was
// about. Outside the stretches the film keeps its own shots (the masters, the chain, the scenes without Sam).
// Each stretch runs from the start of one original shot to the start of another (times from the shot lists).
// =====================================================================
const RANGES: [number, number][] = [
	[56.25, 72.96], // in the dark... and Pip is on the couch (before it, the group stood in a row in front of Sam)
	[79.11, 87.55], // Pip asks to play
	[106.3, 133.82], // the end of round one, the swing to Sam, the match
	[133.82, 140.16], // lights back on: Pip is suddenly standing somewhere else (a cut, as before)
	[151.91, 158.6], // Part 2 opens
	[172.66, 191.42], // who said it wrong
	[203.1, 214.62], // (between them Jada reads the closet door with her back to Sam: the old shots of the door)
	[225.78, 259.27], // the argument
	[315.7, 364.63], // Part 3: Ben, Tessa, Milo, Pip
	[422.54, 460.11], // Part 4: the closet door opens, Milo is gone, his phone, the window
	[481.62, 510.48], // Part 5: Uncle Ray on the phone... Pip is gone
	[519.29, 534.0], // (Sam's face and the cabin in between, as before: an empty window for 9 s says nothing)
	[545.82, 554.25], // there's no Pip (from Pip's line: Jada had her back to him before it)
	[604.07, 640.34], // Part 6: the last game with Pip
	[656.79, 667.09], // Pip bursts
	[695.57, 699.99], // the count-off...
	[707.13, 715.63], // ...each of them saying their number (Uncle Ray had his back to Sam before it)
	[721.01, 731.27], // Uncle Ray's story (not while he's turned away)
	[733.97, 742.55],
	[744.25, 999], // Sam's house, the next day
];
// moments Sam's own hands are in the picture (pointing, pleading, reaching): his body is drawn, without the head
const HANDS: [number, number][] = [
	[152.3, 155.9], // he points at Tessa
	[232.5, 235.9], // pleading
	[619.1, 637.9], // pointing at Pip, the last game
];
// a look that frames something else than the shot it replaced (the end: Mom and Pip together, not Pip under a
// headless Mom)
const OVERRIDE: [number, string][] = [[760.88, 'MOM+PIP']];
// looks added by hand where the person talking turns their back on Sam to look at something: Sam looks at it too
const EXTRA: [number, string | V3][] = [
];
const NEAR = 0.9; // looks closer together than this merge into one (a head that turns every half second twitches)
const present = (k: string, t: number) => {
	const a = frameAt(t).ctx.acts.get(k);
	return !!a && !a.hide;
};
type Key = {t: number; to: string | V3 | null; src?: Shot; spk?: boolean};
// what an original shot was about, as something for Sam to look at
const subjOf = (s: Shot): string | V3 | null => {
	const other = (k?: string) => (k && k !== 'SAM' ? k : null);
	switch (s.k) {
		case 'pov':
			return s.to ?? null;
		case 'cu':
			return other(s.who);
		case 'look':
			// (a look at someone's hand - the phone in it - is a look at them: from Sam's eyes it was all floor)
			return typeof s.to === 'string' ? (s.to.split('.')[0] === 'SAM' ? null : s.to.endsWith('.hand') ? s.to.split('.')[0] : s.to) : s.to ?? null;
		case 'ots':
			return s.who === 'SAM' ? (s.to as string) : s.to === 'SAM' ? other(s.who) : (s.to as string);
		case 'two':
			return s.who === 'SAM' ? other(s.b) : s.b === 'SAM' ? other(s.who) : `${s.who}+${s.b}`;
		case 'cam':
			// a wide: no new look (its aim point was chosen for a lens across the room; from Sam's eyes it was often an
			// empty corner or the seat of the couch)
			return null;
	}
	return null;
};
// a look at someone only works if they're facing Sam, or far enough off that their back isn't the whole picture
const faceable = (to: string | V3, t: number): boolean => {
	if (typeof to !== 'string' || to.includes('.')) return true;
	const f = frameAt(t);
	const eye = samEye(f);
	for (const k of to.split('+')) {
		const a = f.ctx.acts.get(k);
		if (!a || a.hide) return false;
		const h = headOfAct(a);
		const yaw = (a.pose.rotY ?? 0) + (a.pose.headYaw ?? 0);
		const dx = eye[0] - h[0];
		const dz = eye[2] - h[2];
		const d = Math.hypot(dx, dz) || 1;
		const dot = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / d;
		if (dot < -0.1 && d < 2.6) return false;
	}
	return true;
};
const same = (a: string | V3 | null, b: string | V3 | null) => (a === null || b === null ? a === b : typeof a === 'string' || typeof b === 'string' ? a === b : lenv(subv(a, b)) < 0.05);
export const withPov = (shots: Shot[]): Shot[] => {
	const S = [...shots].sort((a, b) => a.t - b.t);
	const snap = (t: number) => {
		let best = t;
		let bd = 0.04;
		for (const s of S) if (Math.abs(s.t - t) < bd) [best, bd] = [s.t, Math.abs(s.t - t)];
		return best;
	};
	const R = RANGES.map(([a, b]) => [snap(a), snap(b)] as [number, number]);
	const inR = (t: number) => R.some(([a, b]) => t >= a && t < b);
	const out: Shot[] = S.filter((s) => !inR(s.t));
	for (const [a, b] of R) {
		const keys: Key[] = [];
		for (const s of S) if (s.t >= a && s.t < b) keys.push({t: s.t, to: subjOf(s), src: s});
		// whoever starts talking (and is there to be looked at) gets looked at, a beat before they speak
		for (const l of plan.lines) {
			if (l.spk === 'SAM' || l.kind === 'thought' || l.s < a + 0.3 || l.s >= b - 0.5 || l.e - l.s < 0.7) continue;
			if (!present(l.spk, l.s + 0.1) || sceneAt(l.s) === 'black') continue;
			keys.push({t: l.s - 0.25, to: l.spk, spk: true});
		}
		for (const [t, to] of EXTRA) if (t >= a && t < b) keys.push({t, to, src: {t, k: 'pov', to}});
		keys.sort((x, y) => x.t - y.t);
		const res: Key[] = [];
		for (const k of keys) {
			if (k.to === null) continue;
			if (k.src?.k !== 'pov' && !faceable(k.to, k.t + 0.45)) continue;
			const last = res[res.length - 1];
			if (last && same(last.to, k.to)) continue;
			// an authored POV (a fixed lens, a scare) keeps its own moment
			if (last && k.t - last.t < NEAR && k.src?.k !== 'pov' && last.src?.k !== 'pov' && last.t > a) {
				last.to = k.to;
				continue;
			}
			res.push({...k});
		}
		if (!res.length) continue;
		res[0].t = a;
		for (const k of res) for (const [ot, to] of OVERRIDE) if (Math.abs(k.t - ot) < 0.06) k.to = to;
		// merging can leave two looks at the same thing in a row
		const fin = res.filter((k, i) => i === 0 || !same(res[i - 1].to, k.to));
		fin.forEach((k, i) => {
			const src = k.src?.k === 'pov' ? k.src : undefined;
			const k1 = i + 1 < fin.length ? fin[i + 1].t : b;
			const hands = HANDS.some(([h0, h1]) => h0 < k1 && h1 > k.t);
			out.push({t: k.t, k: 'pov', to: k.to!, auto: true, ...(src ? {fov: src.fov, hh: src.hh, roll: src.roll} : {}), ...(i === 0 ? {cut: true} : {}), ...(hands ? {hands: true} : {})});
		});
		// leaving the stretch: the original shot that was running at b picks up again
		if (!S.some((s) => Math.abs(s.t - b) < 1e-6) && !R.some(([a2]) => Math.abs(a2 - b) < 1e-6)) {
			const run = [...S].reverse().find((s) => s.t < b);
			if (run && b < plan.dur) out.push({...run, t: b});
		}
	}
	return out.sort((x, y) => x.t - y.t);
};
