import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {SignScene4, lidsAt} from './Scene4';
import {plan, T} from './plan4';
import type {Line} from './plan4';
import {TWEET, FREEZE, HUM, KNOCK, FALL, KNEEL, FLUT, CARD, BLOW, SHUT, FZ} from './blocking4';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/special-elite/400.css';

// DON'T LOOK AT THE SIGN - Part 4 "EYES SHUT" (vertical Short)
const FONT = '"Fredoka", sans-serif';
const TYPE = '"Special Elite", monospace';
const INK = '#0e1016';
const SPK_COLOR: Record<string, string> = {LEO: '#8fd3ff', MIA: '#ff8fc8', OWEN: '#7fe08a', AVA: '#c9a6ff', JAYDEN: '#ffc04d', STILLWELL: '#ff4a4a'};
const SPK_NAME: Record<string, string> = {LEO: 'LEO (YOU)', MIA: 'MIA', OWEN: 'OWEN', AVA: 'AVA', JAYDEN: 'JAYDEN', STILLWELL: 'MRS. STILLWELL'};
const TAG_BY_ID: Record<string, string> = {'S4-HUM': 'MRS. STILLWELL (HUMMING)', 'L4-01': 'LEO (WHISPERING)', 'S4-02': 'MRS. STILLWELL · IN YOUR EAR', 'J4-01': 'STRIPE 31', 'O4-01': 'OWEN (COUNTING)', 'S4-03': 'MRS. STILLWELL · RIGHT BESIDE YOU'};
const POP_TAG = new Set(['J4-01', 'S4-02']);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const stroke = (w: number) => ({WebkitTextStroke: `${w}px ${INK}`, paintOrder: 'stroke fill'}) as const;
const pop = (t: number, s: number, d = 0.22, k = 2.2) => interpolate(t, [s, s + d], [0, 1], {...clamp, easing: Easing.out(Easing.back(k))});
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);

const useFonts = () => {
	const [ready, setReady] = useState(false);
	const [h] = useState(() => delayRender('fonts'));
	useEffect(() => {
		Promise.all([...['500', '600', '700'].map((w) => document.fonts.load(`${w} 100px Fredoka`)), document.fonts.load('400 100px "Special Elite"')]).then(() => {
			setReady(true);
			continueRender(h);
		});
	}, [h]);
	return ready;
};
const inCard = (t: number) => t >= CARD.s;

// ---------- captions: 2-3 words, the word being said lights up ----------
type Chunk = {words: {w: string; s: number; e: number}[]; s: number; e: number; spk: string; id: string};
const chunks: Chunk[] = (() => {
	const out: Chunk[] = [];
	plan.lines.forEach((ln: Line) => {
		const ws = ln.words;
		if (!ws.length) return;
		let i = 0;
		while (i < ws.length) {
			const seg = [ws[i]];
			let len = ws[i].w.length;
			while (seg.length < 3 && i + seg.length < ws.length && !/[.,!?—…"']$/.test(seg[seg.length - 1].w) && len + ws[i + seg.length].w.length <= 14) {
				len += ws[i + seg.length].w.length + 1;
				seg.push(ws[i + seg.length]);
			}
			out.push({words: seg, s: seg[0].s - 2 / 30, e: 0, spk: ln.spk, id: ln.id});
			i += seg.length;
		}
		out[out.length - 1].e = ln.e + 0.25;
	});
	for (let i = 0; i < out.length - 1; i++) if (!out[i].e || out[i].e > out[i + 1].s) out[i].e = out[i].e && out[i].e < out[i + 1].s ? out[i].e : out[i + 1].s;
	return out;
})();
const clean = (w: string) => w.replace(/^'+|'+$/g, '');
const Captions: React.FC<{t: number}> = ({t}) => {
	const c = chunks.find((x) => t >= x.s && t < x.e);
	if (!c) return null;
	const a = interpolate(t, [c.s, c.s + 0.08], [0.85, 1], clamp);
	const she = c.spk === 'STILLWELL';
	const under = c.spk === 'JAYDEN';
	const whisper = c.id === 'L4-01' || c.id === 'L4-02' || c.id === 'M4-01' || c.id === 'A4-01' || c.id === 'M4-02';
	const lineStart = plan.lines.find((l) => l.id === c.id)!.s;
	const tag = TAG_BY_ID[c.id] ?? SPK_NAME[c.spk] ?? c.spk;
	const tagA = POP_TAG.has(c.id) ? pop(t, lineStart - 0.05, 0.3, 2.4) : 1;
	const stripe = c.id === 'J4-01';
	const wob = under ? Math.sin(t * 9) * 3 : 0;
	return (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{position: 'absolute', top: 1215, width: '100%', textAlign: 'center'}}>
				<div style={{display: 'inline-block', marginBottom: 12, padding: '7px 22px', borderRadius: 12, background: she ? 'rgba(170,12,18,0.92)' : stripe ? 'rgba(236,236,228,0.95)' : 'rgba(14,16,24,0.82)', color: she ? '#fff' : stripe ? '#141018' : SPK_COLOR[c.spk] ?? '#fff', fontFamily: FONT, fontWeight: 700, fontSize: stripe ? 40 : 30, letterSpacing: 3, transform: `scale(${tagA})`, border: stripe ? `5px solid ${INK}` : undefined}}>
					{tag}
				</div>
				<div style={{padding: '0 50px', fontFamily: she ? TYPE : FONT, fontWeight: 700, fontSize: she ? 88 : 92, lineHeight: 1.06, color: '#fff', ...stroke(she ? 15 : 18), textShadow: she ? '0 0 22px rgba(255,30,30,0.5), 0 8px 0 rgba(8,8,14,0.6)' : under ? '0 0 18px rgba(200,220,255,0.6), 0 8px 0 rgba(8,8,14,0.55)' : '0 8px 0 rgba(8,8,14,0.55)', transform: `scale(${a}) translateX(${wob}px)`, fontStyle: under || whisper ? 'italic' : undefined, filter: under ? 'blur(0.6px)' : undefined}}>
					{c.words.map((w, i) => {
						const on = t >= w.s - 0.04 && t < w.e + 0.08;
						const col = she ? (on ? '#ff3b3b' : '#f2e9e4') : under ? (on ? '#ffc04d' : '#dfe6f2') : on ? '#ffd84a' : '#ffffff';
						return (
							<span key={i} style={{color: col, display: 'inline-block', transform: on ? 'scale(1.08)' : undefined, margin: '0 19px'}}>
								{clean(w.w).toUpperCase()}
							</span>
						);
					})}
				</div>
			</div>
		</AbsoluteFill>
	);
};

// ---------- title, always at the top; "You chose: CROSS WITH YOUR EYES SHUT" for the first beats ----------
const TopTitle: React.FC<{t: number}> = ({t}) => {
	if (inCard(t)) return null;
	const a = pop(t, 0.1, 0.35, 1.8);
	const b = pop(t, 0.45, 0.3, 2);
	const chose = interpolate(t, [0.7, 0.95, 6.4, 6.8], [0, 1, 1, 0], clamp);
	return (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{position: 'absolute', top: 92, width: '100%', textAlign: 'center'}}>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 64, color: '#fff', ...stroke(13), transform: `scale(${0.6 + 0.4 * a})`, opacity: a, letterSpacing: 1}}>
					DON'T LOOK AT THE <span style={{color: '#ff2a2a'}}>SIGN</span>
				</div>
				<div style={{marginTop: 8, fontFamily: FONT, fontWeight: 700, fontSize: 44, color: '#ffd84a', ...stroke(10), opacity: b}}>
					PART 4 <span style={{color: '#fff'}}>·</span> <span style={{color: '#fff', fontStyle: 'italic'}}>Eyes Shut</span>
				</div>
				<div style={{display: 'inline-block', marginTop: 14, padding: '8px 22px', borderRadius: 14, background: 'rgba(14,16,24,0.85)', border: `4px solid ${INK}`, opacity: chose, transform: `scale(${0.8 + 0.2 * chose})`}}>
					<span style={{fontFamily: FONT, fontWeight: 600, fontSize: 34, color: '#cfd6e4'}}>You chose: </span>
					<span style={{fontFamily: FONT, fontWeight: 700, fontSize: 38, color: '#ff4a5e'}}>CROSS WITH YOUR EYES SHUT</span>
				</div>
			</div>
		</AbsoluteFill>
	);
};

// ---------- the clock: 3:01 PM... and it stops dead when the world does ----------
const Clock: React.FC<{t: number}> = ({t}) => {
	if (inCard(t)) return null;
	const stopped = t >= FZ;
	const blink = stopped ? 1 : Math.floor(t * 2) % 2 ? 1 : 0.25;
	const glitch = stopped && Math.sin(t * 29) > 0.93 ? 4 : 0;
	const sl = t > FZ && t < FZ + 0.25 ? 1 - (t - FZ) / 0.25 : 0;
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', right: 46, top: 330, padding: '8px 20px', borderRadius: 14, background: stopped ? 'rgba(150,10,16,0.88)' : 'rgba(14,16,24,0.75)', border: `4px solid ${INK}`, transform: `translateY(${-sl * 14}px) translateX(${glitch}px)`, display: 'flex', alignItems: 'center', gap: 10}}>
				<span style={{fontSize: 34}}>{stopped ? '⏸' : '🕒'}</span>
				<span style={{fontFamily: FONT, fontWeight: 700, fontSize: 42, color: '#fff', letterSpacing: 1}}>
					3<span style={{opacity: blink}}>:</span>01 PM
				</span>
			</div>
		</AbsoluteFill>
	);
};

// ---------- EYES: four little eyes, one per kid. Shut... shut... shut... and Owen's starts to open ----------
const KID_ROW: {k: string; col: string; shut: number}[] = [
	{k: 'LEO', col: '#8fd3ff', shut: SHUT + 0.42},
	{k: 'MIA', col: '#ff8fc8', shut: SHUT + 0.03},
	{k: 'AVA', col: '#c9a6ff', shut: SHUT + 0.1},
	{k: 'OWEN', col: '#7fe08a', shut: SHUT},
];
const Eye: React.FC<{open: number; col: string; warn?: boolean}> = ({open, col, warn}) => (
	<svg width={78} height={46} viewBox="0 0 78 46">
		<path d="M4 23 Q39 -6 74 23 Q39 52 4 23 Z" fill={open > 0.05 ? '#fdfdff' : 'none'} stroke={INK} strokeWidth={5} transform={`translate(0 ${23 * (1 - open)}) scale(1 ${Math.max(0.04, open)})`} style={{transformOrigin: '39px 23px'}} />
		{open > 0.2 ? <circle cx={39} cy={23} r={9 * Math.min(1, open * 1.3)} fill={warn ? '#e8262b' : INK} /> : null}
		{open <= 0.2 ? (
			<>
				<path d="M6 21 Q39 40 72 21" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
				<path d="M6 21 Q39 40 72 21" fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round" />
				{[14, 26, 39, 52, 64].map((x, i) => (
					<line key={i} x1={x} y1={28 + (i === 2 ? 3 : i % 4 === 0 ? -2 : 1)} x2={x + (x - 39) * 0.15} y2={38 + (i === 2 ? 4 : 1)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
				))}
			</>
		) : null}
	</svg>
);
const EyesHud: React.FC<{t: number}> = ({t}) => {
	if (t < SHUT - 0.1 || inCard(t)) return null;
	const a = pop(t, SHUT - 0.1, 0.3, 2.2);
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: 36, top: 320, padding: '10px 14px 8px', borderRadius: 16, background: 'rgba(14,16,24,0.8)', border: `4px solid ${INK}`, transform: `scale(${a * 1.3})`, transformOrigin: 'left top'}}>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 26, color: '#fff', letterSpacing: 3, marginBottom: 4}}>EYES SHUT</div>
				{KID_ROW.map((r) => {
					let open = t < r.shut ? 1 : 1 - clamp01_((t - r.shut) / 0.12);
					let warn = false;
					// Owen's eye: fluttering, opening...
					if (r.k === 'OWEN' && t > FLUT.s - 0.1) {
						const f1 = Math.sin(t * 23) * 0.5 + 0.5;
						const f2 = Math.sin(t * 7.1) * 0.5 + 0.5;
						open = 0.1 + 0.32 * f1 * f2 + 0.2 * clamp01_((t - (FLUT.e - 0.8)) / 0.6);
						warn = true;
					}
					const down = r.k === 'OWEN' && t > FALL.s + 0.3;
					const sh = r.k === 'OWEN' && t > FLUT.s - 0.1 ? Math.sin(t * 50) * 3 : 0;
					return (
						<div key={r.k} style={{display: 'flex', alignItems: 'center', gap: 10, height: 50, transform: `translateX(${sh}px)`}}>
							<Eye open={open} col={r.col} warn={warn} />
							<span style={{fontFamily: FONT, fontWeight: 700, fontSize: 28, color: warn ? '#ff4a4a' : r.col, ...stroke(5)}}>{r.k}</span>
							{down ? <span style={{fontSize: 26}}>🫁</span> : null}
						</div>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};
const clamp01_ = (x: number) => Math.max(0, Math.min(1, x));

// ---------- your own eyelids: red dark, veins, a shadow sliding across ----------
const Eyelids: React.FC<{t: number}> = ({t}) => {
	if (!lidsAt(t)) return null;
	const hum = t > HUM.s && t < HUM.s + 1.6;
	// the shadow slides across, right to left, as she passes in front of you
	const sx = hum ? interpolate(t, [HUM.s + 0.2, HUM.s + 1.5], [1300, -500], clamp) : -2000;
	const breathe = 0.85 + 0.15 * Math.sin(t * 2.4);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: `radial-gradient(ellipse 75% 60% at 50% 46%, rgba(205,58,30,${0.42 * breathe}) 0%, rgba(120,16,10,0.72) 55%, rgba(30,2,4,0.96) 100%)`}} />
			<svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: 0.35}}>
				{Array.from({length: 14}, (_, i) => {
					const x0 = ((i * 97) % 1080) + 0;
					const y0 = ((i * 211) % 1920) + 0;
					return <path key={i} d={`M${x0} ${y0} q ${60 + (i % 5) * 20} ${40 - (i % 3) * 30} ${130 + (i % 4) * 30} ${(i % 2 ? 1 : -1) * 70} t ${110} ${(i % 3) * 30 - 20}`} fill="none" stroke="#2a0204" strokeWidth={2 + (i % 3)} />;
				})}
			</svg>
			{hum ? <div style={{position: 'absolute', left: sx, top: 380, width: 620, height: 1200, borderRadius: '45% 45% 40% 40%', background: 'radial-gradient(ellipse at 50% 45%, rgba(8,0,0,0.95) 0%, rgba(8,0,0,0.8) 45%, rgba(8,0,0,0) 72%)', filter: 'blur(24px)'}} /> : null}
			<AbsoluteFill style={{background: 'repeating-radial-gradient(circle at 50% 50%, rgba(0,0,0,0.0) 0px, rgba(0,0,0,0.04) 3px, rgba(0,0,0,0) 6px)'}} />
		</AbsoluteFill>
	);
};
// the lids squeezing shut (from the POV)
const LidClose: React.FC<{t: number}> = ({t}) => {
	const s0 = SHUT + 0.47;
	if (t < s0 - 0.2 || t > s0 + 0.05) return null;
	const k = interpolate(t, [s0 - 0.2, s0], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: -200, right: -200, top: -1100 + k * 1100, height: 1100, background: '#1a0204', borderRadius: '0 0 50% 50% / 0 0 120px 120px'}} />
			<div style={{position: 'absolute', left: -200, right: -200, bottom: -1100 + k * 1100, height: 1100, background: '#1a0204', borderRadius: '50% 50% 0 0 / 120px 120px 0 0'}} />
		</AbsoluteFill>
	);
};

// ---------- the count: STRIPE 29... 30... ----------
const Count: React.FC<{t: number}> = ({t}) => {
	const ws = plan.lines.find((l) => l.id === 'O4-01')!.words;
	const s0 = ws[0].s;
	if (t < s0 - 0.05 || t > FALL.s + 0.9) return null;
	const n = t < ws[1].s - 0.05 ? 29 : t < FALL.s - 0.05 ? 30 : 31;
	const at = n === 29 ? s0 : n === 30 ? ws[1].s : FALL.s;
	const a = pop(t, at - 0.04, 0.22, 3);
	const red = n === 31;
	return (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{position: 'absolute', left: 44, top: 690, width: 300, textAlign: 'center', opacity: interpolate(t, [FALL.s + 0.5, FALL.s + 0.9], [1, 0], clamp)}}>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 38, color: '#fff', ...stroke(8), letterSpacing: 4}}>STRIPE</div>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: red ? 170 : 150, lineHeight: 1, color: red ? '#ff3344' : '#ffd84a', ...stroke(22), transform: `scale(${red ? 1 + 0.05 * Math.sin(t * 30) : 1.35 - 0.35 * a}) rotate(${red ? -6 : 0}deg)`}}>
					{n}
					{red ? '!' : ''}
				</div>
			</div>
		</AbsoluteFill>
	);
};
// comic sound words: the knocks, the THUD
const Bangs: React.FC<{t: number}> = ({t}) => {
	const B: [number, string, number, number, number, string][] = [
		[KNOCK.s + 0.05, 'KNOCK', 520, 640, 8, '#ff4a3a'],
		[KNOCK.s + 0.62, 'KNOCK', 160, 760, -9, '#ff4a3a'],
		[FALL.s + 0.08, 'THUD!', 280, 600, -6, '#ffd84a'],
	];
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{B.map(([at, txt, x, y, r, col], i) => {
				if (t < at - 0.02 || t > at + 0.6) return null;
				const a = pop(t, at - 0.02, 0.16, 3.2);
				const o = interpolate(t, [at + 0.35, at + 0.6], [1, 0], clamp);
				return (
					<div key={i} style={{position: 'absolute', left: x, top: y, fontFamily: FONT, fontWeight: 700, fontSize: 140, color: col, ...stroke(20), transform: `scale(${(0.3 + 0.7 * a) * (1 + 0.04 * Math.sin(t * 70))}) rotate(${r}deg)`, opacity: o}}>
						{txt}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};
// TWEEEEET (the whistle) and FREEZE
const Sfx: React.FC<{t: number}> = ({t}) => {
	const tw = BLOW;
	const twA = t > tw - 0.02 && t < tw + 1.5 ? pop(t, tw, 0.18, 3) : 0;
	const twO = interpolate(t, [tw + 1.1, tw + 1.5], [1, 0], clamp);
	return twA > 0 ? (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{position: 'absolute', top: 1000, fontFamily: FONT, fontWeight: 700, fontSize: 132, color: '#ffffff', ...stroke(20), transform: `scale(${(0.3 + 0.7 * twA) * (1 + 0.03 * Math.sin(t * 80))}) rotate(-6deg) translateX(${Math.sin(t * 90) * 6}px)`, opacity: twO, whiteSpace: 'nowrap'}}>TWEEEEET!</div>
		</AbsoluteFill>
	) : null;
};
// flashes: the whistle (white), the world stopping (white), the THUD (red)
const Flash: React.FC<{t: number}> = ({t}) => {
	let o = 0;
	for (const [g, a] of [[BLOW, 0.4], [FZ, 0.75]] as [number, number][]) if (t > g - 0.02 && t < g + 0.35) o = Math.max(o, a * (1 - (t - g) / 0.35));
	let r = 0;
	for (const [g, a] of [[FALL.s + 0.08, 0.5], [W('S4-02', 'that'), 0.35]] as [number, number][]) if (t > g - 0.02 && t < g + 0.45) r = Math.max(r, a * (1 - (t - g) / 0.45));
	return (
		<>
			{o > 0 ? <AbsoluteFill style={{background: '#ffffff', opacity: o}} /> : null}
			{r > 0 ? <AbsoluteFill style={{background: '#d01020', opacity: r, mixBlendMode: 'multiply'}} /> : null}
		</>
	);
};
// red edges, pulsing with a heartbeat: she's close; the fall; she kneels by Owen
const Danger: React.FC<{t: number}> = ({t}) => {
	const k = Math.max(
		interpolate(t, [HUM.s, T('S4-02'), T('A4-01e'), T('A4-01e') + 0.6], [0, 0.85, 0.85, 0], clamp),
		interpolate(t, [KNOCK.s, KNOCK.s + 0.2, T('J4-01e'), T('J4-01e') + 0.6], [0, 0.5, 0.5, 0], clamp),
		interpolate(t, [T('S4-03') - 0.2, T('S4-03') + 0.3, FALL.s + 0.6, FALL.s + 1.5], [0, 0.6, 0.6, 0.35], clamp),
		interpolate(t, [KNEEL.s, T('S4-04'), CARD.s - 0.2, CARD.s + 0.2], [0.35, 0.7, 1, 0], clamp),
	);
	if (k <= 0.01) return null;
	const per = t > FLUT.s ? 0.36 : 0.55;
	const hb = (t % per) / per;
	const beat = Math.exp(-(((hb - 0.03) / 0.06) ** 2)) + 0.7 * Math.exp(-(((hb - 0.38) / 0.06) ** 2));
	const p = 0.55 + 0.45 * Math.min(1, beat);
	return <AbsoluteFill style={{boxShadow: `inset 0 0 ${220 * k}px ${50 * k}px rgba(190,0,0,${0.5 * k * p})`}} />;
};
// "DON'T OPEN THEM" as her offer hangs in the air
const DontOpen: React.FC<{t: number}> = ({t}) => {
	const s0 = FLUT.s + 0.2;
	if (t < s0 || inCard(t)) return null;
	const a = pop(t, s0, 0.3, 2.5);
	return (
		<AbsoluteFill style={{alignItems: 'center'}}>
			<div style={{position: 'absolute', top: 1260, fontFamily: FONT, fontWeight: 700, fontSize: 92, color: '#ff3344', ...stroke(16), transform: `scale(${(0.5 + 0.5 * a) * (1 + 0.03 * Math.sin(t * 24))}) translateX(${Math.sin(t * 37) * 4}px)`, opacity: a, textAlign: 'center', lineHeight: 1.05}}>
				OWEN, DON'T
				<br />
				OPEN THEM!
			</div>
		</AbsoluteFill>
	);
};

// ---------- the choice card (vertical), with the subscribe button ----------
const ChoiceCard: React.FC<{t: number}> = ({t}) => {
	const c = CARD;
	if (t < c.s) return null;
	const a = pop(t, c.s, 0.25, 2.4);
	const b = pop(t, c.s + 0.35, 0.22, 2.5);
	const o = pop(t, c.s + 0.5, 0.2, 2.5);
	const d = pop(t, c.s + 0.62, 0.22, 2.5);
	const sub = pop(t, c.s + 1.2, 0.3, 2.5);
	const bar = interpolate(t, [c.s + 0.6, c.e], [1, 0], clamp);
	const bounce = Math.abs(Math.sin((t - c.s) * 5)) * 12;
	const btn = (txt: string, sb: string, bg: string, sh: string, k: number) => (
		<div style={{transform: `scale(${k})`, opacity: k, textAlign: 'center'}}>
			<div style={{padding: '26px 30px', borderRadius: 26, background: bg, border: `8px solid ${INK}`, boxShadow: `0 12px 0 ${sh}`, fontFamily: FONT, fontWeight: 700, fontSize: txt.length > 16 ? 60 : 70, color: '#fff', width: 860}}>{txt}</div>
			<div style={{marginTop: 18, fontFamily: FONT, fontWeight: 600, fontSize: 42, color: '#f4f2ea', ...stroke(8)}}>{sb}</div>
		</div>
	);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `rgba(10,8,16,${0.45 * a})`}}>
			<div style={{textAlign: 'center', marginTop: -40}}>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 132, lineHeight: 1.0, color: '#ffd84a', ...stroke(20), transform: `scale(${1.4 - 0.4 * a})`, opacity: a}}>
					WHAT WOULD
					<br />
					YOU DO?
				</div>
				<div style={{display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'center', marginTop: 56}}>
					{btn(c.a, c.as, '#e2364b', '#7d1426', b)}
					<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 80, color: '#ffd84a', ...stroke(14), opacity: o, transform: `scale(${o})`}}>OR</div>
					{btn(c.b, c.bs, '#2f6fe0', '#153a80', d)}
				</div>
				<div style={{width: 820, height: 18, margin: '46px auto 0', borderRadius: 10, background: 'rgba(14,10,28,0.7)', border: `4px solid ${INK}`}}>
					<div style={{width: `${bar * 100}%`, height: '100%', borderRadius: 10, background: '#ffd84a'}} />
				</div>
				<div style={{marginTop: 28, fontFamily: FONT, fontWeight: 700, fontSize: 54, color: '#fff', ...stroke(10), opacity: d}}>
					Comment for <span style={{color: '#ffd84a'}}>Part 5</span> <span style={{display: 'inline-block', transform: `translateY(${bounce}px)`}}>↓</span>
				</div>
				<div style={{display: 'inline-block', marginTop: 24, padding: '12px 30px', borderRadius: 40, background: '#e8262b', border: `6px solid ${INK}`, fontFamily: FONT, fontWeight: 700, fontSize: 40, color: '#fff', transform: `scale(${sub})`, opacity: sub}}>
					🔔 SUBSCRIBE so you don't miss it
				</div>
			</div>
		</AbsoluteFill>
	);
};

const sceneTime = (t: number) => (t >= CARD.s ? CARD.s - 0.04 : t);
const filterAt = (t: number) => {
	if (t >= CARD.s) {
		const b = interpolate(t, [CARD.s, CARD.s + 0.25], [0, 1], clamp);
		return `blur(${b * 9}px) brightness(${1 - b * 0.25})`;
	}
	// through your eyelids: only a blurred red glow of the world gets in
	if (lidsAt(t)) return 'blur(26px) brightness(0.8) saturate(0.5)';
	return '';
};
export const SignStory4: React.FC<{still?: number}> = ({still}) => {
	const frame = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const fontsReady = useFonts();
	const t = still ?? frame / fps;
	const filt = filterAt(t);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{fontsReady ? (
				<AbsoluteFill style={{filter: filt || undefined}}>
					<ThreeCanvas width={width} height={height} shadows flat gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 50, near: 0.03, far: 90, position: [0, 1.2, 0]}}>
						<SignScene4 t={sceneTime(t)} />
					</ThreeCanvas>
				</AbsoluteFill>
			) : null}
			<Eyelids t={t} />
			<LidClose t={t} />
			<Danger t={t} />
			<Flash t={t} />
			<Sfx t={t} />
			<Count t={t} />
			<Bangs t={t} />
			<DontOpen t={t} />
			{t < CARD.s && !(t > FLUT.s + 0.2) ? <Captions t={t} /> : null}
			<TopTitle t={t} />
			<Clock t={t} />
			<EyesHud t={t} />
			<ChoiceCard t={t} />
			{still === undefined && !(plan as unknown as {provisional?: boolean}).provisional ? <Audio src={staticFile('sign4_mix.wav')} /> : null}
		</AbsoluteFill>
	);
};
export const _keepStory4 = [TWEET, FREEZE];
