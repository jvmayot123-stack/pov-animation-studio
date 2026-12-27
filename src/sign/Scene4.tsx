import React from 'react';
import {getInputProps} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Kid, HeroCtx, LowCtx} from './Kid';
import {lerp, ease, clamp01} from './kit';
import {Lens} from './post';
import {Street, Rain} from './street';
import {V3, v, lerp3, nz} from './kit';
import {Frame, Shot, headOf} from './types';
import {T} from './plan4';
import {GREY, INK_FOCAL, INK_RES} from './toon';
import {frameAt, TWEET, FREEZE, HUM, KNOCK, FALL, KNEEL, FLUT, CARD, BLOW, SHUT, FZ, GRAB} from './blocking4';

// =====================================================================
// the shots (video time). 'lids' = Leo's POV with his eyes shut (the Story draws the eyelids)
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
type Shot4 = Shot & {lids?: boolean; who2?: string};
const SHOTS: Shot4[] = [
	// HOOK: 3:01 PM. Her, in the middle of the crosswalk, whistle at her lips, the sign up over the whole school
	{t: 0, k: 'cam', pos: [0.95, 0.95, -2.35], tgt: [0.12, 1.95, 0.3], pos2: [0.78, 1.0, -1.95], dur: 1.9, fov: 56, keep: true},
	// "Everybody shut your eyes. Whatever you hear..."
	{t: W('L4-01', 'whatever') - 0.12, k: 'cu', who: 'LEO', side: 0.55, d: 1.0, dy: 0.03, fov: 40},
	// "...DON'T open them." (she's looking right at you)
	{t: W('L4-01', 'don') - 0.1, k: 'pov', to: 'STILL', fov: 36, fov2: 29, dur: 1.4},
	// Mia: "there's three hundred kids out here!"
	{t: T('M4-01') - 0.1, k: 'cu', who: 'MIA', side: 0.9, d: 1.0, dy: 0.03, fov: 40},
	{t: W('M4-01', 'three') - 0.1, k: 'cam', pos: [3.0, 4.6, 0.7], tgt: [-0.4, 0.5, -5.0], pos2: [2.4, 4.9, 0.25], dur: 2.0, fov: 50, keep: true},
	{t: W('M4-01', 'we') - 0.1, k: 'face', who: 'MIA', side: 0.75, d: 1.3, dy: 0.05, fov: 40},
	// "Then we save who we can. Hold hands. Now."
	{t: T('L4-02') - 0.1, k: 'cu', who: 'LEO', side: -0.45, d: 1.0, dy: 0.03, fov: 40},
	{t: GRAB - 0.08, k: 'look', pos: [2.0, 1.35, -2.15], to: 'CHAIN', fov: 50},
	{t: W('L4-02', 'now') - 0.08, k: 'face', who: 'STILL', side: 0.0, d: 1.5, dy: 0.1, fov: 40},
	// TWEEEEEET
	{t: BLOW - 0.02, k: 'face', who: 'STILL', side: 0.15, d: 1.3, dy: 0.06, fov: 36, shake: 0.5},
	// four pairs of eyes squeeze shut
	{t: SHUT - 0.15, k: 'cam', pos: [0.78, 1.32, -2.72], tgt: [0.36, 1.25, -4.4], fov: 42, keep: true},
	// your last look at her... and your eyes shut: the red dark of your own eyelids (300 footsteps)
	{t: SHUT + 0.27, k: 'pov', to: 'STILLFACE+SIGN', fov: 44},
	{t: SHUT + 0.47, k: 'pov', to: 'STILL', fov: 44, lids: true},
	// outside: the whole school steps off the curb... and FREEZES
	{t: FREEZE.s, k: 'cam', pos: [1.9, 2.25, 2.7], tgt: [0.45, 0.95, -3.0], pos2: [1.8, 2.15, 2.4], dur: 1.6, fov: 50, keep: true},
	// four kids in colour, walking through them with their eyes shut
	{t: FZ + 0.75, k: 'cam', pos: [2.6, 3.4, -0.6], tgt: [0.5, 0.7, -3.6], pos2: [1.9, 2.6, -0.2], tgt2: [0.45, 0.8, -2.85], dur: 1.6, fov: 50, keep: true},
	// "Four little ducklings... crossing with their eyes closed."
	{t: T('S4-01') - 0.1, k: 'look', pos: [0.55, 1.5, -1.0], to: 'STILLFACE', fov: 38},
	{t: W('S4-01', 'crossing') - 0.1, k: 'cam', pos: [-1.35, 1.9, 0.95], tgt: [0.35, 1.0, -2.3], pos2: [-1.2, 1.85, 0.75], tgt2: [0.35, 1.0, -2.0], dur: 2.6, fov: 48, keep: true},
	// her humming, in the dark: a shadow slides across your eyelids
	{t: HUM.s - 0.02, k: 'pov', to: 'STILL', fov: 44, lids: true},
	// outside: she's walking backwards in front of you, bent right down into your face
	{t: HUM.s + 1.55, k: 'look', pos: [2.45, 1.22, 0.55], pos2: [2.2, 1.22, 0.6], dur: 3.0, to: 'LEOFACE+STILLFACE', fov: 40},
	// "...dear." over your shoulder: her face
	{t: W('S4-02', 'dear') - 0.08, k: 'look', pos: [-0.42, 1.24, -0.5], to: 'STILLFACE', fov: 38},
	// "Her breath is so cold..."
	{t: T('A4-01') - 0.1, k: 'cu', who: 'AVA', side: 0.45, d: 1.0, dy: 0.03, fov: 40},
	// knock... knock... under your sneaker
	{t: KNOCK.s - 0.05, k: 'cam', pos: [1.3, 0.34, 2.2], tgt: [0.18, 0.05, 0.98], fov: 44, keep: true, shake: 0.2},
	// "Leo...? You're standing on me..."
	{t: T('J4-01') - 0.12, k: 'look', pos: [-0.78, 0.4, 0.22], to: 'BULGE', fov: 46},
	{t: W('J4-01', 'standing') - 0.1, k: 'cam', pos: [-0.75, 0.45, 2.1], tgt: [-0.25, 0.1, 0.97], pos2: [-0.5, 1.55, 2.35], tgt2: [0.0, 1.2, 0.97], dur: 1.6, fov: 48, keep: true},
	// "I'm sorry, Jayden. I'll come back for you. I promise."
	{t: T('L4-03') - 0.1, k: 'cu', who: 'LEO', side: 0.15, d: 1.0, dy: 0.02, fov: 38},
	// "Leo... my hand's slipping."
	{t: T('M4-02') - 0.1, k: 'look', pos: [0.92, 0.86, 1.78], to: 'HANDS1', fov: 34},
	{t: W('M4-02', 'my') - 0.1, k: 'cu', who: 'MIA', side: 0.55, d: 1.0, dy: 0.03, fov: 40},
	// "I've got you. Keep walking. Count the stripes."
	{t: T('L4-04') - 0.1, k: 'cu', who: 'LEO', side: 0.5, d: 1.0, dy: 0.03, fov: 40},
	{t: W('L4-04', 'walking') - 0.1, k: 'track', who: 'LEO', off: [-2.05, 0.95, -0.35], to: 'CHAIN', fov: 46, world: true},
	// Owen counting: "Twenty-nine... thirty..."
	{t: T('O4-01') - 0.1, k: 'cu', who: 'OWEN', side: -0.3, d: 1.0, dy: 0.03, fov: 40},
	{t: W('O4-01', 'thirty') - 0.12, k: 'track', who: 'OWEN', off: [0.45, 0.3, 0.78], to: 'OWENFEET', fov: 48, world: true},
	// "Thirty-one stripes... and room for four more." (right beside you)
	{t: T('S4-03') - 0.1, k: 'track', who: 'LEO', off: [-0.6, 1.3, 2.0], to: 'LEOFACE+STILLFACE', fov: 42, world: true},
	{t: W('S4-03', 'room') - 0.1, k: 'track', who: 'STILL', off: [-0.78, 1.3, 1.45], to: 'BADGES', fov: 34, world: true},
	// THUD: Owen trips on the bumpy 31st stripe
	{t: FALL.s - 0.06, k: 'cam', pos: [3.5, 0.95, 1.55], tgt: [1.0, 0.45, 1.4], fov: 46, keep: true, shake: 0.3},
	// the inhaler skids away across the road
	{t: FALL.s + 0.75, k: 'look', pos: [3.05, 0.24, 3.15], to: 'INHALER', fov: 42},
	// "My inhaler! I dropped my inhaler! I can't breathe!"
	{t: T('O4-02') - 0.08, k: 'look', pos: [1.36, 0.64, 2.9], to: 'OWENFACE', fov: 42},
	{t: W('O4-02', 'dropped') - 0.12, k: 'look', pos: [3.0, 0.32, 3.25], to: 'OWENFACE', fov: 46},
	{t: W('O4-02', 'breathe') - 0.6, k: 'look', pos: [1.5, 0.56, 2.85], to: 'OWENFACE', fov: 38},
	// "Don't open your eyes, Owen!"
	{t: T('A4-02') - 0.1, k: 'face', who: 'AVA', side: -0.3, d: 1.05, dy: 0.04, fov: 40},
	// slow footsteps, badges jingling: she picks up the inhaler and kneels beside him
	{t: KNEEL.s - 0.02, k: 'cam', pos: [3.4, 1.45, 4.3], tgt: [1.5, 0.72, 2.4], fov: 52, keep: true},
	{t: KNEEL.s + 0.7, k: 'look', pos: [3.0, 0.42, 1.25], to: 'STILLFACE+INHALER', fov: 50},
	{t: KNEEL.s + 2.75, k: 'look', pos: [1.05, 1.3, 1.2], to: 'STILLFACE', fov: 50},
	// "Here it is, sweetie. Just open your eyes... and take it."
	{t: W('S4-04', 'just') - 0.1, k: 'look', pos: [1.22, 0.6, 1.95], to: 'STILLFACE', fov: 54},
	// Owen's eyelids flutter...
	{t: FLUT.s - 0.03, k: 'look', pos: [1.16, 0.64, 2.75], to: 'OWENFACE', fov: 38, fov2: 33, dur: 2.4},
].sort((a, b) => a.t - b.t) as Shot4[];
// which crowd kids come within 2.2 m of the lens, in view, at any of 5 points through a shot (pure, cached per shot)
const nearCache = new Map<number, Set<string>>();
const nearForShot = (i: number): Set<string> => {
	const hit = nearCache.get(i);
	if (hit) return hit;
	const t0 = SHOTS[i].t;
	const t1 = i + 1 < SHOTS.length ? SHOTS[i + 1].t : t0 + 3;
	const out = new Set<string>();
	for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) {
		const ff = frameAt(t0 + (t1 - t0) * u);
		const cc = cameraAt(ff);
		if (!cc) continue;
		const fw = [cc.tgt[0] - cc.pos[0], cc.tgt[1] - cc.pos[1], cc.tgt[2] - cc.pos[2]];
		const fl = Math.hypot(fw[0], fw[1], fw[2]) || 1;
		for (const a of ff.actors) {
			const v = [a.pos[0] - cc.pos[0], a.pos[1] + 0.8 - cc.pos[1], a.pos[2] - cc.pos[2]];
			const d = Math.hypot(v[0], v[1], v[2]);
			const ahead = (v[0] * fw[0] + v[1] * fw[1] + v[2] * fw[2]) / fl;
			if (d < 2.2 && ahead > 0.2 && ahead / d > Math.cos(((cc.fov * 0.5 + 12) * Math.PI) / 180)) out.add(a.key);
		}
	}
	nearCache.set(i, out);
	return out;
};
const shotIndex = (t: number) => {
	let i = 0;
	while (i + 1 < SHOTS.length && SHOTS[i + 1].t <= t) i++;
	return i;
};
export const lidsAt = (t: number) => !!SHOTS[shotIndex(t)].lids && t < CARD.s;

type Cam = {pos: V3; tgt: V3; fov: number; roll?: number};
export const leoEye4 = (f: Frame): V3 => {
	const l = f.leo;
	return [l.pos[0] + Math.sin(l.yaw) * 0.06, l.pos[1] + l.eyeH, l.pos[2] + Math.cos(l.yaw) * 0.06];
};
const resolve = (f: Frame, to: string, eye: V3): V3 => {
	if (to.includes('+')) {
		const [a, b] = to.split('+');
		return lerp3(resolve(f, a, eye), resolve(f, b, eye), 0.5);
	}
	if (f.tg[to]) return f.tg[to];
	const a = f.actors.find((x) => x.key === to);
	if (a) return headOf(a);
	const yaw = f.leo.yaw;
	return [eye[0] + Math.sin(yaw) * 3, eye[1], eye[2] + Math.cos(yaw) * 3];
};
const CU_MIN = 1.02;
const POV_MIN = 1.55;
const CU_K = 1.5;
const evalShot = (s: Shot4, f: Frame): Cam | null => {
	const t = f.t;
	const u = s.dur ? ease(clamp01((t - s.t) / s.dur)) : 0;
	const fov = s.fov2 !== undefined ? lerp(s.fov ?? 50, s.fov2, u) : s.fov ?? 50;
	switch (s.k) {
		case 'look': {
			const p0 = s.pos2 ? lerp3(s.pos!, s.pos2, u) : s.pos!;
			return {pos: p0, tgt: resolve(f, s.to!, p0), fov, roll: s.roll};
		}
		case 'cam': {
			const tg = s.tgt2 ? lerp3(s.tgt!, s.tgt2, u) : s.tgt!;
			return {pos: s.pos2 ? lerp3(s.pos!, s.pos2, u) : s.pos!, tgt: tg, fov, roll: s.roll};
		}
		case 'pov': {
			let eye = leoEye4(f);
			let tgt = resolve(f, s.to!, eye);
			const who = f.actors.find((x) => x.key === s.to);
			if (who && !s.lids) {
				const ad = who.look.adult ? 1.17 : 1;
				const dx = eye[0] - tgt[0];
				const dz = eye[2] - tgt[2];
				const dh = Math.hypot(dx, dz);
				if (dh < POV_MIN * ad && dh > 0.05) {
					const k = Math.min(POV_MIN * ad - dh, 1.0);
					eye = [eye[0] + (dx / dh) * k, eye[1], eye[2] + (dz / dh) * k];
				}
				tgt = [tgt[0], tgt[1] - 0.15 * ad, tgt[2]];
			}
			return {pos: eye, tgt, fov, roll: s.roll};
		}
		case 'cu': {
			const a = f.actors.find((x) => x.key === s.who);
			if (!a) return null;
			const h = headOf(a);
			const yaw = (a.pose.rotY ?? 0) + (a.pose.headYaw ?? 0) * 0.5 + (s.side ?? 0.3);
			const adult = a.look.adult ? 1.17 : 1;
			const d = Math.max(s.d ?? 0.9, CU_MIN * adult) * CU_K * (1 - 0.04 * clamp01((t - s.t) / 4));
			return {pos: [h[0] + Math.sin(yaw) * d, h[1] + (s.dy ?? 0.0) - 0.02, h[2] + Math.cos(yaw) * d], tgt: [h[0], h[1] - 0.19 * adult, h[2]], fov};
		}
		case 'face': {
			const a = f.actors.find((x) => x.key === s.who);
			if (!a) return null;
			const h = headOf(a);
			const yaw = (a.pose.rotY ?? 0) + (a.pose.headYaw ?? 0) + (s.side ?? 0);
			const adult = a.look.adult ? 1.17 : 1;
			const d = Math.max(s.d ?? 1.0, CU_MIN * adult) * CU_K * (1 - 0.05 * clamp01((t - s.t) / 3));
			return {pos: [h[0] + Math.sin(yaw) * d, h[1] + (s.dy ?? 0) - 0.03, h[2] + Math.cos(yaw) * d], tgt: [h[0], h[1] - 0.17 * adult, h[2]], fov};
		}
		case 'track': {
			const who = f.actors.find((x) => x.key === s.who);
			if (!who) return null;
			const o = s.off ?? [0, 1.3, 2];
			const c: V3 = [who.pos[0] + o[0], o[1], who.pos[2] + o[2]];
			return {pos: c, tgt: s.to ? resolve(f, s.to, c) : headOf(who), fov};
		}
	}
	return null;
};
const cameraAt = (f: Frame): (Cam & {idx: number; pov: boolean; shake: number}) | null => {
	const t = f.t;
	const i = shotIndex(t);
	const s = SHOTS[i];
	let c = evalShot(s, f);
	if (!c) {
		for (let k = i - 1; k >= 0 && !c; k--) c = evalShot(SHOTS[k], f);
		if (!c) return null;
	} else if (s.k !== 'cam') {
		// aim at a target averaged over +-2 frames inside this shot: head nods and syllable bobs
		// no longer twitch the whole frame, while cuts stay sharp (pure function of t)
		const W = [1, 2, 3, 2, 1];
		const acc: V3 = [0, 0, 0];
		const accP: V3 = [0, 0, 0];
		let ws = 0;
		for (let j = -2; j <= 2; j++) {
			const tt = t + j / 30;
			if (shotIndex(tt) !== i) continue;
			const cc = j === 0 ? c : evalShot(s, frameAt(tt));
			if (!cc) continue;
			const w = W[j + 2];
			acc[0] += cc.tgt[0] * w;
			acc[1] += cc.tgt[1] * w;
			acc[2] += cc.tgt[2] * w;
			accP[0] += cc.pos[0] * w;
			accP[1] += cc.pos[1] * w;
			accP[2] += cc.pos[2] * w;
			ws += w;
		}
		// the position too: a camera that follows a walking head no longer copies every step bounce
		if (ws > 0) c = {...c, tgt: [acc[0] / ws, acc[1] / ws, acc[2] / ws], pos: [accP[0] / ws, accP[1] / ws, accP[2] / ws]};
	}
	// a living, hand-held camera (calmer once the world has stopped)
	const hh = (s.k === 'pov' ? 0.6 : 1) * (f.frozen ? 0.6 : 1);
	c = {
		...c,
		pos: [c.pos[0] + nz(t * 0.9, 1.3) * 0.011 * hh, c.pos[1] + nz(t * 1.1, 4.1) * 0.007 * hh, c.pos[2] + nz(t * 0.8, 7.7) * 0.011 * hh],
		tgt: [c.tgt[0] + nz(t * 0.7, 2.9) * 0.016 * hh, c.tgt[1] + nz(t * 0.85, 5.3) * 0.011 * hh, c.tgt[2] + nz(t * 0.75, 8.1) * 0.01 * hh],
	};
	return {...c, idx: i, pov: s.k === 'pov', shake: s.shake ?? 0};
};

// =====================================================================
// light: a grey, rainy afternoon
// =====================================================================
const syncShadow = (l: THREE.DirectionalLight | null) => {
	if (!l) return;
	l.shadow.camera.updateProjectionMatrix();
	l.shadow.needsUpdate = true;
};
const Lights: React.FC<{f: Frame; cam: V3}> = ({f, cam}) => {
	const g = f.grey;
	return (
		<>
			<ambientLight color="#c9d2e0" intensity={0.32 + 0.04 * g} />
			<hemisphereLight args={['#dfe6f0', '#5a5048', 0.55]} />
			<directionalLight
				ref={(l) => {
					if (l) {
						l.target.position.set(cam[0], 0, cam[2] - 1.5);
						l.target.updateMatrixWorld();
					}
					syncShadow(l);
				}}
				color="#ffefd8"
				intensity={1.65 - 0.2 * g}
				position={[cam[0] - 1.2, 7, cam[2] + 6]}
				castShadow
				shadow-mapSize={[2048, 2048]}
				shadow-camera-left={-8}
				shadow-camera-right={8}
				shadow-camera-top={8}
				shadow-camera-bottom={-8}
				shadow-camera-far={40}
				shadow-bias={-0.0004}
				shadow-normalBias={0.025}
			/>
		</>
	);
};

const SKY = '#a7b3bf';
// (the grey sky of a rainy afternoon)
const JOLTS: [number, number, number][] = [
	[BLOW, 0.014, 0.5],
	[FZ, 0.03, 0.6],
	[KNOCK.s + 0.05, 0.022, 0.4],
	[KNOCK.s + 0.62, 0.022, 0.4],
	[T('w:S4-02:that'), 0.01, 0.3],
	[FALL.s + 0.1, 0.035, 0.6],
	[FALL.s + 0.3, 0.02, 0.4],
	[T('O4-02'), 0.012, 0.4],
];
export const SignScene4: React.FC<{t: number}> = ({t}) => {
	const {camera} = useThree();
	const cam3 = camera as THREE.PerspectiveCamera;
	const f = frameAt(t);
	let c = cameraAt(f);
	const dbgCam = (getInputProps() as {cam?: string}).cam;
	if (dbgCam) {
		const n = dbgCam.split(',').map(Number);
		c = {pos: [n[0], n[1], n[2]], tgt: [n[3], n[4], n[5]], fov: n[6] ?? 50, idx: 0, pov: false, shake: 0};
	}
	if (!c) return <color attach="background" args={['#000000']} />;
	const pos = v(c.pos);
	const tgt = v(c.tgt);
	const dist = tgt.distanceTo(pos);
	tgt.x += Math.sin(t * 0.7) * 0.008 * dist;
	tgt.y += Math.sin(t * 0.53 + 1) * 0.006 * dist;
	// eyes shut, shuffling: the POV sways a little
	if (c.pov) {
		tgt.y += Math.sin(t * 1.6) * 0.01 * dist;
		pos.y += Math.sin(t * 1.6) * 0.004;
	}
	let sh = 0;
	let shy = 0;
	for (const [at, amp, dur] of JOLTS) {
		const d = t - at;
		if (d > 0 && d < dur) {
			const e = (1 - d / dur) ** 1.5;
			sh += Math.sin(d * 31) * amp * e;
			shy += Math.sin(d * 25 + 1.3) * amp * 0.6 * e;
		}
	}
	if (c.shake) sh += (Math.sin(t * 19) * 0.6 + Math.sin(t * 29) * 0.4) * 0.012 * c.shake;
	pos.x += sh;
	tgt.x += sh * 1.5;
	pos.y += shy;
	tgt.y += shy * 1.5;
	cam3.position.copy(pos);
	cam3.up.set(0, 1, 0);
	cam3.lookAt(tgt);
	if (c.roll) cam3.rotateZ(c.roll);
	cam3.fov = c.fov * 1.08;
	cam3.near = 0.03;
	cam3.far = 90;
	cam3.updateProjectionMatrix();
	cam3.updateMatrixWorld();
	GREY.value = f.grey;
	INK_FOCAL.value = 1920 / (2 * Math.tan((cam3.fov * Math.PI) / 360));
	INK_RES.value.set(1080, 1920);
	const heroKeys = new Set(f.heroKeys ?? []);
	const all = f.actors.filter((a) => !(c!.pov && a.key === 'LEO'));
	const heroes = all.filter((a) => heroKeys.has(a.key));
	// crowd kids near the lens get the full-detail body and hands; the rest stay light. Decided once per shot
	// (so nobody switches detail mid-shot and pops)
	const near = nearForShot(shotIndex(f.t));
	const nearCam = (a: (typeof all)[number]) => near.has(a.key);
	const crowdAll = all.filter((a) => !heroKeys.has(a.key));
	const crowdNear = crowdAll.filter(nearCam);
	const crowd = crowdAll.filter((a) => !nearCam(a));
	const drawKid = (a: (typeof all)[number]) =>
		a.rot ? (
			<group key={a.key} position={a.pos} rotation={[a.rot[0], a.rot[1], a.rot[2], 'YXZ']} scale={a.scale ?? 1}>
				<Kid look={a.look} pose={{...a.pose, rotY: 0}} position={[0, 0, 0]} />
			</group>
		) : (
			<Kid key={a.key} look={a.look} pose={a.pose} position={a.pos} scale={a.scale} />
		);
	return (
		<>
			<color attach="background" args={[SKY]} />
			<fog attach="fog" args={[SKY, 18, 80]} />
			<Lights f={f} cam={c.pos} />
			<Street t={f.rainT} />
			<HeroCtx.Provider value>
				{heroes.map(drawKid)}
				{f.heroExtra}
			</HeroCtx.Provider>
			{crowdNear.map(drawKid)}
			<LowCtx.Provider value>
				{crowd.map(drawKid)}
				{f.crowdNode}
			</LowCtx.Provider>
			{f.extra}
			<Rain cam={c.pos} rt={f.rainT} frozen={f.frozen} amt={0.8} minDist={0.9} />
			<Lens k={c.pov ? 0.14 : 0.07} vig={0.45 + 0.2 * f.grey} sat={1.14} danger={f.danger ?? 0} />
		</>
	);
};

// ---- QA helpers ----
export const sign4Shots = () => SHOTS.map((s, i) => ({i, t: s.t, k: s.k, who: s.who ?? s.to ?? ''}));
export const sign4Debug = (t: number) => {
	const f = frameAt(t);
	const c = cameraAt(f);
	return {cam: c, f, shot: c ? SHOTS[c.idx] : null};
};
export const _keepScene4 = [TWEET, HUM, KNEEL, CARD];
export const nearDebug = (t: number) => nearForShot(shotIndex(t)).size;
export const shotStartDebug = (i: number) => SHOTS[i].t;
