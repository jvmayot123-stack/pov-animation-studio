import React, {useEffect, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, delayRender, continueRender} from 'remotion';
import {capAt, styleOf, cleanWord} from './caps';
import '@fontsource/fredoka/700.css';
import '@fontsource/special-elite/400.css';

// The subtitle layer on its own (see-through), laid over the 4K picture at the end. Same look as the Shorts.
const FONT = '"Fredoka", sans-serif';
const TYPE = '"Special Elite", monospace';
const INK = '#0b0d14';
const stroke = (w: number) => ({WebkitTextStroke: `${w}px ${INK}`, paintOrder: 'stroke fill'}) as const;

const useFonts = () => {
	const [ready, setReady] = useState(false);
	const [h] = useState(() => delayRender('fonts'));
	useEffect(() => {
		Promise.all([document.fonts.load('700 100px Fredoka'), document.fonts.load('400 100px "Special Elite"')]).then(() => {
			setReady(true);
			continueRender(h);
		});
	}, [h]);
	return ready;
};

export const TelCaps: React.FC = () => {
	const ready = useFonts();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return ready ? <CapsLayer t={frame / fps} /> : <AbsoluteFill />;
};
// the subtitle block alone (also drawn by the overlay layer)
export const CapsLayer: React.FC<{t: number}> = ({t}) => {
	const st = capAt(t);
	if (!st) return null;
	const {c, a, on} = st;
	const s = styleOf(c.ln);
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'flex-end'}}>
			<div style={{position: 'absolute', bottom: 54, width: '100%', textAlign: 'center'}}>
				<div style={{display: 'inline-block', marginBottom: 12, padding: '7px 22px', borderRadius: 12, background: s.red ? 'rgba(170,12,18,0.92)' : 'rgba(14,16,24,0.82)', color: s.red ? '#fff' : s.tagCol, fontFamily: FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3}}>{s.tag}</div>
				<div style={{padding: '0 50px', fontFamily: s.red ? TYPE : FONT, fontWeight: 700, fontSize: s.red ? 88 : 92, lineHeight: 1.06, color: '#fff', ...stroke(s.red ? 15 : 18), textShadow: s.red ? '0 0 22px rgba(255,30,30,0.5), 0 8px 0 rgba(8,8,14,0.6)' : '0 8px 0 rgba(8,8,14,0.55)', transform: `scale(${a})`, fontStyle: s.italic ? 'italic' : undefined, whiteSpace: 'nowrap'}}>
					{c.words.map((w, i) => {
						const lit = on[i];
						const col = s.red ? (lit ? '#ff3b3b' : '#f2e9e4') : lit ? '#ffd84a' : '#ffffff';
						return (
							<span key={i} style={{color: col, display: 'inline-block', transform: lit ? 'scale(1.08)' : undefined, margin: '0 19px'}}>
								{cleanWord(w.w)}
							</span>
						);
					})}
				</div>
			</div>
		</AbsoluteFill>
	);
};
