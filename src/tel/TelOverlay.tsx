import React, {useEffect, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, delayRender, continueRender, interpolate, Easing} from 'remotion';
import {CapsLayer} from './TelCaps';
import {titleAt, labelAt, PART_NAMES} from './overlay';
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
		Promise.all([document.fonts.load('700 100px Fredoka'), document.fonts.load('400 100px "Special Elite"'), document.fonts.load('400 100px Knewave')]).then(() => {
			setReady(true);
			continueRender(h);
		});
	}, [h]);
	return ready;
};

// ---------- title: cream brush letters with a red glow, a red typewriter line, a yellow time line ----------
const TAG = "One of you isn't real.";
const WHEN = 'TONIGHT · 9:40 PM';
const glow = (k: number) => `0 0 10px rgba(255,36,48,${0.95 * k}), 0 0 26px rgba(235,10,28,${0.85 * k}), 0 0 60px rgba(190,0,16,${0.6 * k}), 0 7px 2px rgba(25,0,4,0.55)`;
const Title: React.FC<{t: number}> = ({t}) => {
	const s = titleAt(t);
	if (!s) return null;
	const {dt} = s;
	const a = Math.min(interpolate(dt, [0, 0.35], [0, 1], clamp), interpolate(dt, [s.t - 0.45, s.t], [1, 0], clamp));
	const pop = (d0: number, k = 1.7) => interpolate(dt, [d0, d0 + 0.42], [0, 1], {...clamp, easing: Easing.out(Easing.back(k))});
	const k1 = pop(0.12);
	const k2 = pop(0.34);
	// the red line types itself out, one letter at a time
	const n = Math.floor(interpolate(dt, [0.85, 1.75], [0, TAG.length], clamp));
	const k3 = pop(1.85, 2.2);
	// a slow flicker in the red glow (never in the letters), like a sign in a storm
	const fl = 0.8 + 0.2 * Math.sin(dt * 9.3) * Math.sin(dt * 3.7);
	const line = (txt: string, k: number) => (
		<div style={{fontFamily: BRUSH, fontSize: 138, lineHeight: 1.04, letterSpacing: 3, color: '#fbf4ea', textShadow: glow(fl), opacity: k > 0 ? Math.min(1, k * 1.4) : 0, transform: `scale(${0.7 + 0.3 * k}) rotate(-1.5deg)`, whiteSpace: 'nowrap'}}>{txt}</div>
	);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `radial-gradient(ellipse at center, rgba(40,0,6,${0.55 * a}) 0%, rgba(14,0,3,${0.82 * a}) 70%, rgba(4,0,1,${0.92 * a}) 100%)`}}>
			<div style={{textAlign: 'center', opacity: a, marginTop: -20}}>
				{line('NEVER PLAY TELEPHONE', k1)}
				{line('IN THE DARK', k2)}
				<div style={{marginTop: 38, height: 74, fontFamily: TYPE, fontSize: 66, color: '#ff2433', letterSpacing: 3, textShadow: '0 0 14px rgba(255,20,36,0.5), 0 3px 0 rgba(20,0,0,0.7)', whiteSpace: 'pre'}}>
					{TAG.slice(0, n)}
					<span style={{opacity: 0}}>{TAG.slice(n)}</span>
				</div>
				<div style={{marginTop: 26, fontFamily: FONT, fontWeight: 700, fontSize: 70, letterSpacing: 1, color: '#ffc81e', ...stroke(10, '#2a1400'), textShadow: '0 0 18px rgba(255,170,20,0.35), 0 6px 0 rgba(30,12,0,0.8)', transform: `scale(${k3})`, opacity: k3 > 0 ? 1 : 0}}>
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
			{s.timer ? (
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 34, lineHeight: 1.2, marginTop: 2, color: s.broken ? '#ff4250' : '#ff86b0', ...stroke(8, s.broken ? '#2a0006' : '#3b0a20'), textShadow: s.broken ? '0 0 14px rgba(255,30,40,0.6), 0 4px 0 rgba(6,6,12,0.5)' : '0 4px 0 rgba(6,6,12,0.5)', transform: `translateX(${s.jit}px)`, whiteSpace: 'nowrap'}}>
					UNCLE RAY BACK IN {s.timer}
				</div>
			) : null}
		</div>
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
			<CapsLayer t={t} />
		</AbsoluteFill>
	);
};
