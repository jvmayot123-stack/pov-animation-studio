import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {TelScene} from './TelScene';
import {T, plan} from './plan';
import {num} from './blocking';
import {KEYHOLE_VIEWS} from './shots4';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/special-elite/400.css';

// NEVER PLAY TELEPHONE IN THE DARK (16:9 long form, 6 parts)
const FONT = '"Fredoka", sans-serif';
const TYPE = '"Special Elite", monospace';
const INK = '#0b0d14';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const stroke = (w: number) => ({WebkitTextStroke: `${w}px ${INK}`, paintOrder: 'stroke fill'}) as const;
const pop = (t: number, s: number, d = 0.22, k = 2.2) => interpolate(t, [s, s + d], [0, 1], {...clamp, easing: Easing.out(Easing.back(k))});
const fade = (t: number, s: number, e: number, fi = 0.25, fo = 0.3) => Math.min(interpolate(t, [s, s + fi], [0, 1], clamp), interpolate(t, [e - fo, e], [1, 0], clamp));
const ev = (k: string) => plan.events.find((e) => e.k === k);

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

// ---------- the title ----------
const Title: React.FC<{t: number}> = ({t}) => {
	const e = ev('title');
	if (!e || t < e.s || t > e.e) return null;
	const a = fade(t, e.s, e.e, 0.35, 0.45);
	const words = ['NEVER PLAY', 'TELEPHONE', 'IN THE DARK'];
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `radial-gradient(ellipse at center, rgba(4,6,14,${0.25 * a}) 30%, rgba(2,3,8,${0.75 * a}) 100%)`}}>
			<div style={{textAlign: 'center', opacity: a}}>
				{words.map((w, i) => {
					const k = pop(t, e.s + 0.15 + i * 0.32, 0.3, 1.8);
					const big = i === 1;
					const jit = big ? Math.sin(t * 2.1) * 1.5 : 0;
					return (
						<div key={w} style={{fontFamily: FONT, fontWeight: 700, fontSize: big ? 190 : 104, lineHeight: big ? 1.0 : 1.12, letterSpacing: big ? 6 : 10, color: big ? '#ffd23f' : '#eef1f8', ...stroke(big ? 18 : 12), textShadow: big ? '0 0 40px rgba(255,190,60,0.55), 0 14px 0 #3a1d08' : '0 8px 0 #0a0c18', transform: `translateX(${jit}px) scale(${0.85 + 0.15 * k})`, opacity: k}}>
							{w}
						</div>
					);
				})}
				<div style={{marginTop: 26, fontFamily: TYPE, fontSize: 40, color: '#b9c6e8', letterSpacing: 4, opacity: pop(t, e.s + 1.3, 0.4, 1.2)}}>one of you isn't real</div>
			</div>
		</AbsoluteFill>
	);
};
// ---------- PART N cards ----------
const PART_NAMES = ['', "One of You Isn't Real", 'Sam Is Next', 'The Vote', 'Only Five Left', "There's No Pip", 'Pass It On'];
const PartCard: React.FC<{t: number}> = ({t}) => {
	for (let n = 1; n <= 6; n++) {
		const e = ev('part' + n);
		if (!e || t < e.s || t > e.e) continue;
		const a = fade(t, e.s, e.e, 0.2, 0.35);
		const k = pop(t, e.s, 0.35, 2);
		const k2 = pop(t, e.s + 0.25, 0.35, 1.6);
		return (
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `rgba(3,4,10,${0.45 * a})`}}>
				<div style={{textAlign: 'center', opacity: a}}>
					<div style={{display: 'inline-block', padding: '10px 38px', borderRadius: 18, background: '#ffd23f', border: `7px solid ${INK}`, fontFamily: FONT, fontWeight: 700, fontSize: 70, color: INK, letterSpacing: 8, transform: `scale(${k}) rotate(-2deg)`, boxShadow: '0 10px 0 #5a3a08'}}>PART {n}</div>
					<div style={{marginTop: 30, fontFamily: FONT, fontWeight: 700, fontSize: 112, color: '#f2f4fa', ...stroke(14), textShadow: '0 9px 0 #0a0c18', transform: `scale(${0.8 + 0.2 * k2})`, opacity: k2}}>{PART_NAMES[n]}</div>
				</div>
			</AbsoluteFill>
		);
	}
	return null;
};
// ---------- the clock: "UNCLE RAY BACK IN 20:00" (counts down from when he leaves; breaks in Part 5) ----------
const tRay = T('#door_shut');
const tGlitch = T('#part5') - 1;
const hideHud = (t: number) => {
	for (const k of ['title', 'part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'choice1', 'choice2', 'choice3', 'choice4', 'choice5', 'chose1', 'chose2', 'chose3', 'chose4', 'chose5', 'end_card']) {
		const e = ev(k);
		if (e && t >= e.s - 0.05 && t <= e.e + 0.05) return true;
	}
	return false;
};
const Timer: React.FC<{t: number}> = ({t}) => {
	// gone once Uncle Ray is back (Part 6)
	if (t < tRay + 1 || hideHud(t) || t > T('#headlights') + 2.0) return null;
	const a = interpolate(t, [tRay + 1, tRay + 1.5], [0, 1], clamp);
	const left = Math.max(0, 20 * 60 - (t - tRay));
	const mm = Math.floor(left / 60);
	const ss = Math.floor(left % 60);
	const broken = t >= tGlitch;
	// the glitch: digits scramble for a second, then "--:--" for good
	const scr = broken && t < tGlitch + 1.2;
	const txt = broken ? (scr ? `${'0123456789'[Math.floor(t * 23) % 10]}${'0123456789'[Math.floor(t * 17) % 10]}:${'0123456789'[Math.floor(t * 29) % 10]}${'0123456789'[Math.floor(t * 13) % 10]}` : '--:--') : `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
	const red = broken;
	const off = scr ? Math.sin(t * 61) * 5 : 0;
	return (
		<div style={{position: 'absolute', left: 48, top: 40, opacity: a, transform: `translateX(${off}px)`}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '12px 26px 12px 18px', borderRadius: 20, background: 'rgba(8,10,20,0.72)', border: `4px solid ${red ? '#ff3b4a' : 'rgba(255,255,255,0.18)'}`}}>
				<span style={{fontSize: 40}}>🕒</span>
				<div>
					<div style={{fontFamily: FONT, fontWeight: 600, fontSize: 24, color: '#b9c3dc', letterSpacing: 3}}>UNCLE RAY BACK IN</div>
					<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 52, lineHeight: 1, color: red ? '#ff4b58' : '#ffd23f', letterSpacing: 2}}>{txt}</div>
				</div>
			</div>
		</div>
	);
};
// ---------- heartbeat: a soft red pulse at the edges when the fear is high ----------
const Heart: React.FC<{t: number}> = ({t}) => {
	const fear = num('fear', t, 0.1);
	if (fear < 0.4 || hideHud(t)) return null;
	const k = interpolate(fear, [0.4, 1], [0, 1], clamp);
	const bpm = 70 + 60 * k; // well under 2.2 Hz
	const ph = ((t * bpm) / 60) % 1;
	const beat = Math.exp(-ph * 14) + 0.6 * Math.exp(-Math.max(0, ph - 0.22) * 16) * (ph > 0.22 ? 1 : 0);
	const a = 0.04 + 0.17 * k * beat;
	return (
		<>
			<AbsoluteFill style={{pointerEvents: 'none', background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(150,0,18,${a}) 100%)`}} />
			{k > 0.35 ? (
				<div style={{position: 'absolute', right: 52, top: 44, fontSize: 52, transform: `scale(${1 + 0.18 * beat})`, opacity: interpolate(k, [0.35, 0.6], [0, 1], clamp)}}>💓</div>
			) : null}
		</>
	);
};
// ---------- the choices ----------
type Choice = {a: string; b: string; chose: string};
const CHOICES: Choice[] = [
	{a: 'SAY "PIP IS LYING!"', b: 'PLAY AGAIN TO PROVE IT', chose: 'PLAY AGAIN TO PROVE IT'},
	{a: 'OPEN THE DOOR', b: 'KEEP IT SHUT', chose: 'KEEP IT SHUT'},
	{a: 'VOTE MILO', b: 'LOCK YOURSELF IN TO PROVE IT', chose: 'LOCK YOURSELF IN TO PROVE IT'},
	{a: 'SEARCH THE CABIN FOR MILO', b: 'CALL UNCLE RAY', chose: 'CALL UNCLE RAY'},
	{a: 'RUN FOR THE DOOR', b: 'PLAY ONE LAST GAME', chose: 'PLAY ONE LAST GAME'},
];
const ChoiceCard: React.FC<{t: number}> = ({t}) => {
	for (let i = 0; i < 5; i++) {
		const e = ev('choice' + (i + 1));
		if (!e || t < e.s || t > e.e) continue;
		const c = CHOICES[i];
		const a = pop(t, e.s, 0.25, 2.2);
		const b1 = pop(t, e.s + 0.35, 0.22, 2.4);
		const o = pop(t, e.s + 0.5, 0.2, 2.4);
		const b2 = pop(t, e.s + 0.62, 0.22, 2.4);
		const sub = pop(t, e.s + 1.1, 0.3, 2.4);
		const bar = interpolate(t, [e.s + 0.6, e.e], [1, 0], clamp);
		const out = interpolate(t, [e.e - 0.25, e.e], [1, 0], clamp);
		const btn = (emo: string, txt: string, bg: string, sh: string, k: number) => (
			<div style={{transform: `scale(${k})`, opacity: k, padding: '26px 34px', borderRadius: 26, background: bg, border: `8px solid ${INK}`, boxShadow: `0 12px 0 ${sh}`, fontFamily: FONT, fontWeight: 700, fontSize: txt.length > 22 ? 52 : 60, color: '#fff', width: 760, textAlign: 'center'}}>
				{emo} {txt}
			</div>
		);
		const bell = Math.sin((t - e.s) * 6) * 12 * Math.max(0, 1 - (t - e.s - 1.1) / 3);
		return (
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `rgba(4,5,12,${0.55 * a * out})`, opacity: out}}>
				<div style={{textAlign: 'center'}}>
					<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 120, lineHeight: 1, color: '#ffd23f', ...stroke(18), textShadow: '0 10px 0 #3a1d08', transform: `scale(${1.35 - 0.35 * a})`, opacity: a}}>WHAT WOULD YOU DO?</div>
					<div style={{display: 'flex', gap: 40, alignItems: 'center', justifyContent: 'center', marginTop: 56}}>
						{btn('🟥', c.a, '#e2364b', '#7d1426', b1)}
						<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 72, color: '#ffd23f', ...stroke(12), opacity: o, transform: `scale(${o})`}}>OR</div>
						{btn('🟦', c.b, '#2f6fe0', '#153a80', b2)}
					</div>
					<div style={{width: 900, height: 18, margin: '50px auto 0', borderRadius: 10, background: 'rgba(14,10,28,0.7)', border: `4px solid ${INK}`}}>
						<div style={{width: `${bar * 100}%`, height: '100%', borderRadius: 10, background: '#ffd23f'}} />
					</div>
					<div style={{marginTop: 26, fontFamily: FONT, fontWeight: 700, fontSize: 46, color: '#fff', ...stroke(9), opacity: b2}}>Comment 🟥 or 🟦 below 👇</div>
					<div style={{display: 'inline-flex', alignItems: 'center', gap: 14, marginTop: 22, padding: '12px 34px', borderRadius: 40, background: '#e8262b', border: `6px solid ${INK}`, fontFamily: FONT, fontWeight: 700, fontSize: 42, color: '#fff', transform: `scale(${sub})`, opacity: sub}}>
						<span style={{display: 'inline-block', transform: `rotate(${bell}deg)`}}>🔔</span> SUBSCRIBE so you don't miss what happens
					</div>
				</div>
			</AbsoluteFill>
		);
	}
	return null;
};
const YouChose: React.FC<{t: number}> = ({t}) => {
	for (let i = 0; i < 5; i++) {
		const e = ev('chose' + (i + 1));
		if (!e || t < e.s || t > e.e) continue;
		const a = fade(t, e.s, e.e, 0.15, 0.3);
		const k = pop(t, e.s, 0.3, 2.2);
		return (
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 120, opacity: a}}>
				<div style={{fontFamily: FONT, fontWeight: 600, fontSize: 44, color: '#e4e8f4', ...stroke(8), letterSpacing: 3}}>YOU CHOSE:</div>
				<div style={{marginTop: 12, padding: '18px 40px', borderRadius: 24, background: '#2f6fe0', border: `7px solid ${INK}`, boxShadow: '0 10px 0 #153a80', fontFamily: FONT, fontWeight: 700, fontSize: 64, color: '#fff', transform: `scale(${k})`}}>🟦 {CHOICES[i].chose}</div>
			</AbsoluteFill>
		);
	}
	return null;
};
// ---------- looking out through the closet keyhole (Part 4): black all round a keyhole-shaped hole ----------
const KeyholeMask: React.FC<{t: number}> = ({t}) => {
	const w = KEYHOLE_VIEWS.find(([a, b]) => t >= a && t < b);
	if (!w) return null;
	// the hole breathes very slightly (his eye moving at the hole), never a jump
	const dx = Math.sin((t - w[0]) * 0.9) * 10;
	const dy = Math.sin((t - w[0]) * 0.6 + 1) * 6;
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<svg width="100%" height="100%" viewBox="0 0 3840 2160" preserveAspectRatio="none">
				<defs>
					<filter id="khBlur" x="-20%" y="-20%" width="140%" height="140%">
						<feGaussianBlur stdDeviation="38" />
					</filter>
					<mask id="khMask">
						<rect x="0" y="0" width="3840" height="2160" fill="#fff" />
						<g filter="url(#khBlur)" transform={`translate(${1920 + dx} ${1000 + dy})`}>
							<circle cx="0" cy="-170" r="430" fill="#000" />
							<path d="M -235 60 L 235 60 L 360 900 L -360 900 Z" fill="#000" />
						</g>
					</mask>
				</defs>
				<rect x="0" y="0" width="3840" height="2160" fill="#020203" mask="url(#khMask)" />
			</svg>
		</AbsoluteFill>
	);
};
// ---------- the phone video (Part 4): glitch in, the splash (white water + drops on the lens), a short cut-off ----------
// Part 4: Sam's memory of the drive up. Fades in from white, soft warm edges, fades back out to white
const memIn = () => T('#truck') + 0.35;
const memOut = () => T('#truck_end') + 0.75;
const inMemory = (t: number) => t >= memIn() && t < memOut();
const MemoryFx: React.FC<{t: number}> = ({t}) => {
	const a = T('#truck');
	const b = T('#truck_end');
	const w = Math.max(interpolate(t, [a, a + 0.3, a + 0.42, a + 1.1], [0, 1, 1, 0], clamp), interpolate(t, [b, b + 0.7, b + 0.8, b + 1.3], [0, 1, 1, 0], clamp));
	return (
		<>
			{inMemory(t) ? <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(255,250,236,0) 52%, rgba(255,246,226,0.6) 100%)'}} /> : null}
			{w > 0.002 ? <AbsoluteFill style={{background: '#fffaf0', opacity: w}} /> : null}
		</>
	);
};
const VideoFx: React.FC<{t: number}> = ({t}) => {
	const s = T('#video');
	const e = T('#video_splash e');
	if (t < s || t > e) return null;
	const splash = T('#video_splash') + 0.9;
	const cut = T('#video_splash') + 3.0;
	const flash = interpolate(t, [splash - 0.02, splash + 0.05, splash + 0.45], [0, 0.9, 0], clamp);
		const tearIn = interpolate(t, [s, s + 0.06, s + 0.25], [0, 1, 0], clamp);
	const stat = interpolate(t, [cut - 0.04, cut + 0.04], [0, 1], clamp);
	const seed = Math.floor(t * 30) % 97;
	const bars = (k: number) => (
		<svg width="100%" height="100%" viewBox="0 0 960 540" preserveAspectRatio="none">
			<filter id={`vstat${k}`}>
				<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
				<feColorMatrix type="saturate" values="0" />
			</filter>
			<rect width="960" height="540" filter={`url(#vstat${k})`} opacity="0.7" />
			{[0, 1, 2].map((i) => {
				const y = ((seed * 37 + i * 181) % 540) | 0;
				return <rect key={i} x="0" y={y} width="960" height={6 + ((seed + i * 7) % 18)} fill="#fff" opacity="0.16" />;
			})}
		</svg>
	);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			
			{flash > 0.01 ? <AbsoluteFill style={{background: `rgba(225,238,248,${flash})`}} /> : null}
			{tearIn > 0.01 ? <AbsoluteFill style={{opacity: tearIn * 0.28, mixBlendMode: 'screen'}}>{bars(1)}</AbsoluteFill> : null}
			{stat > 0.01 ? <AbsoluteFill style={{opacity: stat, background: '#0a0a0c'}}>{bars(2)}</AbsoluteFill> : null}
		</AbsoluteFill>
	);
};
// ---------- the phone video (Part 4): REC frame ----------
const PhoneVideo: React.FC<{t: number}> = ({t}) => {
	const s = T('#video');
	const e = T('#video_splash e');
	if (t < s || t > e) return null;
	const blink = Math.floor((t - s) * 1.5) % 2 === 0;
	const sec = Math.floor(t - s);
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<div style={{position: 'absolute', inset: 34, border: '4px solid rgba(255,255,255,0.75)', borderRadius: 26}} />
			<div style={{position: 'absolute', left: 74, top: 64, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT, fontWeight: 700, fontSize: 44, color: '#fff', ...stroke(5)}}>
				<span style={{width: 26, height: 26, borderRadius: 13, background: '#ff2a36', opacity: blink ? 1 : 0.2}} /> REC
			</div>
			<div style={{position: 'absolute', right: 80, top: 64, fontFamily: TYPE, fontSize: 40, color: '#fff'}}>00:00:{String(12 + sec).padStart(2, '0')}</div>
			<div style={{position: 'absolute', right: 80, bottom: 64, fontFamily: TYPE, fontSize: 32, color: '#fff', opacity: 0.85}}>🔋 3%</div>
		</AbsoluteFill>
	);
};
// ---------- end card ----------
const EndCard: React.FC<{t: number}> = ({t}) => {
	const e = ev('end_card');
	if (!e || t < e.s) return null;
	const a = interpolate(t, [e.s, e.s + 0.6], [0, 1], clamp);
	const k = pop(t, e.s + 0.2, 0.35, 2);
	const k2 = pop(t, e.s + 0.9, 0.3, 2.2);
	const bell = Math.sin((t - e.s) * 6) * 12;
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: `rgba(3,4,10,${0.7 * a})`}}>
			<div style={{textAlign: 'center'}}>
				<div style={{fontFamily: FONT, fontWeight: 700, fontSize: 150, color: '#ffd23f', ...stroke(18), textShadow: '0 12px 0 #3a1d08', transform: `scale(${k})`, opacity: k}}>What would YOU do? 👇</div>
				<div style={{marginTop: 30, fontFamily: FONT, fontWeight: 600, fontSize: 52, color: '#eef1f8', ...stroke(8), opacity: k2}}>Tell me in the comments</div>
				<div style={{display: 'inline-flex', alignItems: 'center', gap: 16, marginTop: 40, padding: '16px 44px', borderRadius: 50, background: '#e8262b', border: `7px solid ${INK}`, fontFamily: FONT, fontWeight: 700, fontSize: 56, color: '#fff', transform: `scale(${k2})`, opacity: k2}}>
					<span style={{display: 'inline-block', transform: `rotate(${bell}deg)`}}>🔔</span> SUBSCRIBE for the next one
				</div>
			</div>
		</AbsoluteFill>
	);
};
// Part 6: she bursts into lake water - a white flash fills the room
const BURST_FLASH = 667.111;
const WhiteFlash: React.FC<{t: number}> = ({t}) => {
	const a = interpolate(t, [BURST_FLASH - 0.03, BURST_FLASH + 0.03, BURST_FLASH + 0.2, BURST_FLASH + 0.75], [0, 0.95, 0.8, 0], clamp);
	return a > 0.004 ? <AbsoluteFill style={{background: '#f4f8ff', opacity: a}} /> : null;
};
// "THE NEXT DAY": out to black from the cabin, the caption, then up on Sam's front door
const NextDay: React.FC<{t: number}> = ({t}) => {
	const e = ev('next_day');
	if (!e || t < e.s || t > e.s + 2.2) return null;
	const b = Math.min(interpolate(t, [e.s, e.s + 0.45], [0, 1], clamp), interpolate(t, [e.s + 1.7, e.s + 2.2], [1, 0], clamp));
	const txt = Math.min(interpolate(t, [e.s + 0.5, e.s + 0.75], [0, 1], clamp), interpolate(t, [e.s + 1.45, e.s + 1.7], [1, 0], clamp));
	return (
		<AbsoluteFill style={{background: '#000', opacity: b, alignItems: 'center', justifyContent: 'center'}}>
			<div style={{fontFamily: TYPE, fontSize: 96, color: '#f2efe6', letterSpacing: 14, opacity: txt}}>THE NEXT DAY</div>
		</AbsoluteFill>
	);
};
// the cold open's very first beat: black, then the picture fades up under the whisper
const OpenFade: React.FC<{t: number}> = ({t}) => {
	if (t > 0.9) return null;
	return <AbsoluteFill style={{background: '#000', opacity: interpolate(t, [0.25, 0.9], [1, 0], clamp)}} />;
};
// freeze the picture under the choice card (the story pauses while you decide)
const sceneTime = (t: number) => {
	for (let i = 1; i <= 5; i++) {
		const e = ev('choice' + i);
		if (e && t >= e.s && t <= e.e) return e.s - 0.04;
	}
	return t;
};
const filterAt = (t: number) => {
	// Milo's phone video: flatter, colder, a cheap little sensor
		if (t >= T('#video') && t < T('#video_splash e')) return 'contrast(1.12) saturate(0.7) brightness(1.08)';
	// the memory: soft, faded summer colours
	if (inMemory(t)) return 'sepia(0.26) saturate(0.84) brightness(1.05) contrast(0.93)';
	for (let i = 1; i <= 5; i++) {
		const e = ev('choice' + i);
		if (e && t >= e.s && t <= e.e) {
			const b = Math.min(interpolate(t, [e.s, e.s + 0.25], [0, 1], clamp), interpolate(t, [e.e - 0.25, e.e], [1, 0], clamp));
			return `blur(${b * 9}px) brightness(${1 - b * 0.25})`;
		}
	}
	return '';
};
export const TelStory: React.FC<{still?: number; mute?: boolean}> = ({still, mute}) => {
	const frame = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const fontsReady = useFonts();
	const t = still ?? frame / fps;
	const filt = filterAt(t);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{fontsReady ? (
				<AbsoluteFill style={{filter: filt || undefined}}>
					<ThreeCanvas width={width} height={height} shadows flat gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 50, near: 0.02, far: 160, position: [0, 1.2, 0]}}>
						<TelScene t={sceneTime(t)} />
					</ThreeCanvas>
				</AbsoluteFill>
			) : null}
			<OpenFade t={t} />
						<KeyholeMask t={t} />
												<VideoFx t={t} />
						<MemoryFx t={t} />
			<PhoneVideo t={t} />
						{(t >= T('#video') && t < T('#video_splash e')) || inMemory(t) ? null : <Heart t={t} />}
			{(t >= T('#video') && t < T('#video_splash e')) || inMemory(t) ? null : <Timer t={t} />}
			<Title t={t} />
			<PartCard t={t} />
			<ChoiceCard t={t} />
			<YouChose t={t} />
			<WhiteFlash t={t} />
			<NextDay t={t} />
			<EndCard t={t} />
			{!mute && still === undefined ? <Audio src={staticFile('tel_mix.wav')} /> : null}
		</AbsoluteFill>
	);
};
