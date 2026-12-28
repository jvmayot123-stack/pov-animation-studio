import React, {useEffect, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, delayRender, continueRender, interpolate, interpolateColors, Easing} from 'remotion';
import {CapsLayer} from './TelCaps';
import {titleAt, labelAt, cardAt, CHOICES, PART_NAMES} from './overlay';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/special-elite/400.css';
import '@fontsource/knewave/400.css';

// The see-through layer over the 4K picture: title card, top-left label, subtitles (see overlay.ts).
const FONT = '"Fredoka", sans-serif';
const TYPE = '"Special Elite", monospace';
const BRUSH = '"Knewave", cursive';
const INK = '#0b0d14';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const stroke = (w: number, c = INK) => ({WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill'}) as const;

const useFonts = () => {
	const [ready, setReady] = useState(false);
	const [h] = useState(() => delayRender('fonts'));
	useEffect(() => {
		Promise.all([document.fonts.load('600 100px Fredoka'), document.fonts.load('700 100px Fredoka'), document.fonts.load('400 100px "Special Elite"'), document.fonts.load('400 100px Knewave')]).then(() => {
			setReady(true);
			continueRender(h);
		});
	}, [h]);
	return ready;
};

// ---------- title, The Substitute's design: big cream brush letters with a soft dark edge over the dimmed
// scene, and a yellow time line under them ----------
const WHEN = 'TONIGHT · 9:40 PM';
const EDGE = '0 2px 0 rgba(40,30,26,0.9), 2px 6px 0 rgba(28,20,18,0.55), 0 0 4px rgba(20,14,12,0.6), 0 12px 24px rgba(0,0,0,0.45)';
const Title: React.FC<{t: number}> = ({t}) => {
	const s = titleAt(t);
	if (!s) return null;
	const {dt} = s;
	const a = Math.min(interpolate(dt, [0, 0.35], [0, 1], clamp), interpolate(dt, [s.t - 0.45, s.t], [1, 0], clamp));
	const pop = (d0: number, k = 1.7) => interpolate(dt, [d0, d0 + 0.42], [0, 1], {...clamp, easing: Easing.out(Easing.back(k))});
	const k1 = pop(0.12);
	const k2 = pop(0.34);
	const k3 = pop(1.1, 2.2);
	const line = (txt: string, k: number) => (
		<div style={{fontFamily: BRUSH, fontSize: 152, lineHeight: 1.02, letterSpacing: 2, color: '#f8f2e8', textShadow: EDGE, opacity: k > 0 ? Math.min(1, k * 1.4) : 0, transform: `scale(${0.7 + 0.3 * k})`, whiteSpace: 'nowrap'}}>{txt}</div>
	);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `radial-gradient(ellipse at center, rgba(0,0,0,${0.18 * a}) 35%, rgba(0,0,0,${0.5 * a}) 100%)`}}>
			<div style={{textAlign: 'center', opacity: a, marginTop: 40}}>
				{line('NEVER PLAY TELEPHONE', k1)}
				{line('IN THE DARK', k2)}
				<div style={{marginTop: 56, fontFamily: FONT, fontWeight: 700, fontSize: 84, letterSpacing: 0, color: '#ffd21c', ...stroke(11, '#2b1500'), textShadow: '0 6px 0 rgba(30,14,0,0.85), 0 0 16px rgba(255,180,20,0.3)', transform: `scale(${k3})`, opacity: k3 > 0 ? 1 : 0}}>
					{WHEN}
				</div>
			</div>
		</AbsoluteFill>
	);
};

// ---------- top-left label, like the old long forms: "TITLE · PART N", the part's name, the countdown ----------
const Label: React.FC<{t: number}> = ({t}) => {
	const s = labelAt(t);
	if (!s) return null;
	const sh = '0 5px 0 rgba(6,6,12,0.55)';
	return (
		<div style={{position: 'absolute', left: 52, top: 40, opacity: s.a, transform: `translateY(${(1 - s.a) * -10}px)`}}>
			<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 50, lineHeight: 1.1, letterSpacing: 0.5, color: '#ffffff', ...stroke(10), textShadow: sh, whiteSpace: 'nowrap'}}>NEVER PLAY TELEPHONE · PART {s.n}</div>
			<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 42, lineHeight: 1.12, color: '#ffd23f', ...stroke(9), textShadow: sh, whiteSpace: 'nowrap'}}>{PART_NAMES[s.n]}</div>
			{s.chose ? (
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 32, lineHeight: 1.2, marginTop: 2, color: '#ffffff', ...stroke(7), textShadow: '0 4px 0 rgba(6,6,12,0.5)', whiteSpace: 'nowrap'}}>
					You chose: <span style={{color: '#8ec1ff'}}>{s.chose}</span>
				</div>
			) : null}
			{s.timer ? (
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, lineHeight: 1.2, marginTop: 2, color: s.broken ? '#ff4250' : '#ff86b0', ...stroke(8, s.broken ? '#2a0006' : '#3b0a20'), textShadow: s.broken ? '0 0 14px rgba(255,30,40,0.6), 0 4px 0 rgba(6,6,12,0.5)' : '0 4px 0 rgba(6,6,12,0.5)', transform: `translateX(${s.jit}px)`, whiteSpace: 'nowrap'}}>
					UNCLE RAY BACK IN {s.timer}
				</div>
			) : null}
		</div>
	);
};

// ---------- the choice card: The Hall Pass's design ----------
const CHECK = (sz: number, c: string) => (
	<svg width={sz} height={sz} viewBox="0 0 24 24" style={{display: 'inline-block', verticalAlign: '-0.08em'}}>
		<path d="M4 12.5l5 5L20 6.5" fill="none" stroke={c} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
	</svg>
);
const BELL = (sz: number, c: string, filled: boolean) => (
	<svg width={sz} height={sz} viewBox="0 0 24 24">
		<path d="M12 2.6c-.8 0-1.4.6-1.4 1.4v.7C7.9 5.3 6 7.7 6 10.6v4.2l-1.8 2.1v1h15.6v-1L18 14.8v-4.2c0-2.9-1.9-5.3-4.6-5.9V4c0-.8-.6-1.4-1.4-1.4z" fill={filled ? c : 'none'} stroke={c} strokeWidth={1.9} strokeLinejoin="round" />
		<path d="M9.6 19.6a2.5 2.5 0 0 0 4.8 0" fill={filled ? c : 'none'} stroke={c} strokeWidth={1.9} strokeLinecap="round" />
	</svg>
);
// a plain arrow pointer, white with a dark edge
const CURSOR = (
	<svg width={62} height={88} viewBox="0 0 28 40" style={{display: 'block', filter: 'drop-shadow(0 5px 4px rgba(0,0,0,0.5))'}}>
		<path d="M2 2 L2 32 L9.5 25 L14.5 37 L20 34.6 L15 22.8 L25 22.8 Z" fill="#ffffff" stroke="#0b0d14" strokeWidth={2.2} strokeLinejoin="round" />
	</svg>
);
const ChoiceCard: React.FC<{t: number}> = ({t}) => {
	const s = cardAt(t);
	if (!s) return null;
	const {i, dt, dur} = s;
	const c = CHOICES[i];
	const P = (d0: number, d = 0.25, k = 2.2) => interpolate(dt, [d0, d0 + d], [0, 1], {...clamp, easing: Easing.out(Easing.back(k))});
	const F = (d0: number, d = 0.25) => interpolate(dt, [d0, d0 + d], [0, 1], clamp);
	const E = (d0: number, d: number) => interpolate(dt, [d0, d0 + d], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const out = interpolate(dt, [dur - 0.3, dur], [1, 0], clamp);
	const kT = P(0, 0.3, 1.8);
	const kA = P(0.35);
	const kO = P(0.5, 0.2, 2.4);
	const kB = P(0.62);
	const kSub = F(0.85, 0.3);
	const kC = P(1.0, 0.25, 2.0);
	const kS = P(1.3, 0.3, 2.0);
	const line = interpolate(dt, [0.9, dur - 0.25], [1, 0], clamp);
	// the reveal: the one Sam picks lights up, the other greys out
	const R0 = dur - 1.8;
	const rv = F(R0, 0.25);
	const kPick = P(R0, 0.32, 3);
	const kTag = P(R0 + 0.12, 0.3, 2.6);
	// the subscribe click: the pointer glides in, clicks SUBSCRIBE, then the bell, then leaves
	const tc1 = 2.38;
	const tc2 = 3.22;
	const sub1 = dt >= tc1 ? 1 : 0;
	const bellOn = dt >= tc2 ? 1 : 0;
	const W1 = 400; // subscribe button
	const BW = 92; // bell button
	const GAP = 22;
	const H = 92;
	const pA: [number, number] = [W1 + 560, H + 300];
	const pB: [number, number] = [W1 * 0.55, H * 0.58];
	const pC: [number, number] = [W1 + GAP + BW * 0.52, H * 0.6];
	const pD: [number, number] = [W1 + GAP + BW + 520, H + 320];
	const m1 = E(1.6, 0.72);
	const m2 = E(2.72, 0.42);
	const m3 = E(3.66, 0.5);
	const lerp2 = (a: [number, number], b: [number, number], u: number): [number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
	const cur = dt < 2.72 ? lerp2(pA, pB, m1) : dt < 3.66 ? lerp2(pB, pC, m2) : lerp2(pC, pD, m3);
	const press = (tc: number) => (dt >= tc - 0.06 && dt < tc + 0.1 ? 0.84 : 1);
	const curK = press(tc1) * press(tc2);
	const curA = F(1.5, 0.2) * (1 - F(3.75, 0.4));
	const rip = (tc: number, at: [number, number]) => {
		const u = interpolate(dt, [tc, tc + 0.45], [0, 1], clamp);
		if (u <= 0 || u >= 1) return null;
		return <div style={{position: 'absolute', left: at[0] - 70 * u, top: at[1] - 70 * u, width: 140 * u, height: 140 * u, borderRadius: '50%', border: `6px solid rgba(255,255,255,${0.8 * (1 - u)})`}} />;
	};
	const ring = bellOn ? Math.sin((dt - tc2) * Math.PI * 2 * 2.4) * 20 * Math.exp(-(dt - tc2) * 1.5) : 0;
	const bump = (tc: number) => (dt >= tc && dt < tc + 0.35 ? 1 + 0.08 * Math.sin(((dt - tc) / 0.35) * Math.PI) : 1);

	const btn = (side: 'a' | 'b', k: number) => {
		const txt = side === 'a' ? c.a : c.b;
		const hint = side === 'a' ? c.sa : c.sb;
		const red = side === 'a';
		const picked = c.pick === side;
		const dim = picked ? 0 : rv;
		const col = interpolateColors(dim, [0, 1], [red ? '#ea3f4c' : '#2c6fe6', '#3a3d49']);
		const edge = interpolateColors(dim, [0, 1], [red ? '#9e1e2c' : '#173f9c', '#24262f']);
		const glow = picked ? rv : 0;
		return (
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${k * (picked ? 1 + 0.06 * kPick : 1 - 0.04 * dim)})`, opacity: k > 0.02 ? 1 : 0}}>
				<div
					style={{
						position: 'relative',
						padding: '20px 46px',
						borderRadius: 16,
						background: col,
						boxShadow: `0 0 0 ${7 * glow}px #ffd23f, 0 0 ${36 * glow}px ${10 * glow}px rgba(255,205,50,${0.55 * glow}), 0 9px 0 ${edge}, 0 14px 18px rgba(0,0,0,0.35)`,
						fontFamily: FONT,
						fontWeight: 700,
						fontSize: txt.length > 22 ? 50 : 56,
						letterSpacing: 0.5,
						color: interpolateColors(dim, [0, 1], ['#ffffff', '#757986']),
						whiteSpace: 'nowrap',
					}}
				>
					{txt}
					{picked && kTag > 0.01 ? (
						<div style={{position: 'absolute', right: -46, top: -40, transform: `rotate(8deg) scale(${kTag})`, padding: '7px 18px 7px 14px', borderRadius: 10, background: '#ffd23f', border: `4px solid ${INK}`, color: '#1b1300', fontSize: 30, fontWeight: 700, whiteSpace: 'nowrap', boxShadow: '0 5px 0 rgba(0,0,0,0.35)'}}>
							{CHECK(28, '#1b1300')} YOU CHOSE
						</div>
					) : null}
				</div>
				<div style={{marginTop: 20, fontFamily: FONT, fontWeight: 600, fontSize: 34, color: interpolateColors(dim, [0, 1], ['#f2f3f8', '#6e717c']), textShadow: '0 3px 8px rgba(0,0,0,0.85)', opacity: kSub}}>{hint}</div>
			</div>
		);
	};
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `rgba(4,6,14,${0.42 * F(0, 0.3) * out})`, opacity: out}}>
			<div style={{textAlign: "center", marginTop: 50}}>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 122, lineHeight: 1, color: '#ffd23f', ...stroke(16), textShadow: '0 9px 0 #3a1d08', transform: `scale(${1.3 - 0.3 * kT})`, opacity: kT}}>WHAT WOULD YOU DO?</div>
				<div style={{display: 'flex', gap: 40, alignItems: 'flex-start', justifyContent: 'center', marginTop: 52}}>
					{btn('a', kA)}
					<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 76, lineHeight: '106px', color: '#ffd23f', ...stroke(11), opacity: kO, transform: `scale(${kO})`}}>OR</div>
					{btn('b', kB)}
				</div>
				<div style={{width: 900, height: 10, margin: '38px auto 0', borderRadius: 6, background: 'rgba(8,10,26,0.8)', opacity: F(0.8, 0.2)}}>
					<div style={{width: `${line * 100}%`, height: '100%', borderRadius: 6, background: '#ffd23f'}} />
				</div>
				<div style={{marginTop: 26, fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#ffffff', ...stroke(7), textShadow: '0 4px 6px rgba(0,0,0,0.6)', transform: `scale(${kC})`, opacity: kC > 0.02 ? 1 : 0}}>
					Comment for <span style={{color: '#ffd23f'}}>Part {i + 2}</span> ↓
				</div>
				{/* subscribe: a pointer comes in and clicks it, then the bell */}
				<div style={{position: 'relative', display: 'inline-flex', gap: GAP, marginTop: 44, transform: `scale(${kS})`, opacity: kS > 0.02 ? 1 : 0}}>
					<div style={{width: W1, height: H, boxSizing: 'border-box', borderRadius: H / 2, background: sub1 ? '#3b3c46' : '#e8262b', border: `5px solid ${INK}`, boxShadow: '0 7px 0 rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: FONT, fontWeight: 700, fontSize: 44, letterSpacing: 1, color: sub1 ? '#d6d7de' : '#ffffff', transform: `scale(${bump(tc1)})`}}>
						{sub1 ? CHECK(38, '#d6d7de') : null}
						{sub1 ? 'SUBSCRIBED' : 'SUBSCRIBE'}
					</div>
					<div style={{width: BW, height: H, boxSizing: 'border-box', borderRadius: '50%', background: bellOn ? '#ffd23f' : '#3b3c46', border: `5px solid ${INK}`, boxShadow: '0 7px 0 rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${bump(tc2)})`}}>
						<div style={{transform: `rotate(${ring}deg)`, transformOrigin: '50% 12%', display: 'flex'}}>{BELL(52, bellOn ? '#1b1300' : '#ffffff', !!bellOn)}</div>
					</div>
					{rip(tc1, pB)}
					{rip(tc2, pC)}
					<div style={{position: 'absolute', left: cur[0] - 4, top: cur[1] - 4, opacity: curA, transform: `scale(${curK})`, transformOrigin: '4px 4px'}}>{CURSOR}</div>
				</div>
				<div style={{marginTop: 16, fontFamily: FONT, fontWeight: 600, fontSize: 32, color: '#ffffff', textShadow: '0 3px 8px rgba(0,0,0,0.85)', opacity: F(1.45, 0.3)}}>so you don't miss Part {i + 2}</div>
			</div>
		</AbsoluteFill>
	);
};

export const TelOverlay: React.FC = () => {
	const ready = useFonts();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (!ready) return <AbsoluteFill />;
	const t = frame / fps;
	return (
		<AbsoluteFill>
			<Title t={t} />
			<Label t={t} />
			<ChoiceCard t={t} />
			<CapsLayer t={t} />
		</AbsoluteFill>
	);
};
