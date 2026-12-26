import React from 'react';
import {getInputProps} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Kid, FacetCtx, HdCtx} from '../lf/Kid';
import {lerp, ease, clamp01, inkUniform} from '../three/toon';
import {SignPost4} from './Post4';
import {Street, Rain} from './street';
import {V3, v, lerp3, nz} from './kit';
import {Frame, Shot, headOf} from './types';
import {T} from './plan4';
import {frameAt, TWEET, FREEZE, HUM, KNOCK, FALL, KNEEL, FLUT, CARD, BLOW, SHUT, FZ, GRAB} from './blocking4';

// =====================================================================
// the shots (video time). 'lids' = Leo's POV with his eyes shut (the Story draws the eyelids)
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
type Shot4 = Shot & {lids?: boolean; who2?: string};
const SHOTS: Shot4[] = [
	// HOOK: 3:01 PM. Her, in the middle of the crosswalk, whistle at her lips, the sign up over the whole school
	{t: 0, k: 'cam', pos: [0.85, 1.12, -1.8], tgt: [0.02, 1.55, 0.35], pos2: [0.7, 1.14, -1.45], dur: 1.9, fov: 54, keep: true},
	// "Everybody shut your eyes. Whatever you hear..."
	{t: W('L4-01', 'whatever') - 0.12, k: 'cu', who: 'LEO', side: 0.55, d: 1.0, dy: 0.03, fov: 40},
	// "...DON'T open them." (she's looking right at you)
	{t: W('L4-01', 'don') - 0.1, k: 'pov', to: 'STILL', fov: 36, fov2: 29, dur: 1.4},
	// Mia: "there's three hundred kids out here!"
	{t: T('M4-01') - 0.1, k: 'cu', who: 'MIA', side: -0.5, d: 1.0, dy: 0.03, fov: 40},
	{t: W('M4-01', 'three') - 0.1, k: 'cam', pos: [3.0, 4.6, 0.7], tgt: [-0.4, 0.5, -5.0], pos2: [2.4, 4.9, 0.25], dur: 2.0, fov: 50, keep: true},
	{t: W('M4-01', 'we') - 0.1, k: 'cam', pos: [1.3, 1.35, -1.75], tgt: [0.5, 1.12, -4.55], fov: 44, keep: true},
	// "Then we save who we can. Hold hands. Now."
	{t: T('L4-02') - 0.1, k: 'cu', who: 'LEO', side: 0.3, d: 1.0, dy: 0.03, fov: 40},
	{t: GRAB - 0.08, k: 'look', pos: [1.75, 1.2, -2.75], to: 'HANDS2', fov: 46},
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
	{t: W('S4-01', 'crossing') - 0.1, k: 'cam', pos: [-2.35, 1.25, -0.35], tgt: [0.45, 0.95, -2.5], pos2: [-2.3, 1.25, -0.05], tgt2: [0.45, 0.95, -2.1], dur: 2.6, fov: 46, keep: true},
	// her humming, in the dark: a shadow slides across your eyelids
	{t: HUM.s - 0.02, k: 'pov', to: 'STILL', fov: 44, lids: true},
	// outside: she's walking backwards in front of you, bent right down into your face
	{t: HUM.s + 1.55, k: 'cam', pos: [3.3, 1.25, 0.42], tgt: [0.0, 1.18, 0.42], pos2: [3.05, 1.25, 0.46], dur: 3.0, fov: 38, keep: true},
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
	{t: W('O4-02', 'dropped') - 0.12, k: 'cam', pos: [1.78, 2.15, 2.7], tgt: [1.6, 0.0, 1.85], fov: 48, keep: true},
	{t: W('O4-02', 'breathe') - 0.6, k: 'look', pos: [1.5, 0.56, 2.85], to: 'OWENFACE', fov: 38},
	// "Don't open your eyes, Owen!"
	{t: T('A4-02') - 0.1, k: 'face', who: 'AVA', side: -0.3, d: 1.05, dy: 0.04, fov: 40},
	// slow footsteps, badges jingling: she picks up the inhaler and kneels beside him
	{t: KNEEL.s - 0.02, k: 'cam', pos: [3.4, 1.45, 4.3], tgt: [1.5, 0.72, 2.4], fov: 52, keep: true},
	{t: KNEEL.s + 2.5, k: 'cam', pos: [1.17, 0.72, 3.95], tgt: [1.55, 0.7, 2.05], fov: 44, keep: true},
	// "Here it is, sweetie. Just open your eyes... and take it."
	{t: W('S4-04', 'just') - 0.1, k: 'look', pos: [0.98, 0.45, 2.5], to: 'STILLFACE', fov: 54},
	// Owen's eyelids flutter...
	{t: FLUT.s - 0.03, k: 'look', pos: [1.16, 0.64, 2.75], to: 'OWENFACE', fov: 38, fov2: 33, dur: 2.4},
].sort((a, b) => a.t - b.t) as Shot4[];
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
			<ambientLight color="#c4ceda" intensity={0.5 - 0.06 * g} />
			<hemisphereLight args={['#d6e0ec', '#4a505c', 0.75 - 0.08 * g]} />
			<directionalLight
				ref={(l) => {
					if (l) {
						l.target.position.set(cam[0], 0, cam[2] - 2);
						l.target.updateMatrixWorld();
					}
					syncShadow(l);
				}}
				color="#eef2f8"
				intensity={0.75}
				position={[cam[0] - 4, 10, cam[2] + 5]}
				castShadow
				shadow-mapSize={[2048, 2048]}
				shadow-camera-left={-9}
				shadow-camera-right={9}
				shadow-camera-top={9}
				shadow-camera-bottom={-9}
				shadow-camera-far={40}
				shadow-bias={-0.0006}
				shadow-normalBias={0.02}
				shadow-radius={6}
			/>
			<pointLight color="#ffe6d0" intensity={1.4} distance={5} decay={1.8} position={[cam[0], cam[1] + 0.4, cam[2]]} />
		</>
	);
};

const SKY = '#a7b3bf';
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
			sh += Math.sin(d * 63) * amp * e;
			shy += Math.sin(d * 51 + 1.3) * amp * 0.6 * e;
		}
	}
	if (c.shake) sh += (Math.sin(t * 37) * 0.6 + Math.sin(t * 61) * 0.4) * 0.012 * c.shake;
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
	inkUniform.value.set('#1a1c24');
	const heroKeys = new Set(f.heroKeys ?? []);
	const all = f.actors.filter((a) => !(c!.pov && a.key === 'LEO'));
	const heroes = all.filter((a) => heroKeys.has(a.key));
	const crowd = all.filter((a) => !heroKeys.has(a.key));
	const k = c.pov ? 0.14 : 0.06;
	const tint: [number, number, number] = [0.95, 0.99, 1.05];
	const drawKid = (a: (typeof all)[number]) =>
		a.rot ? (
			<group key={a.key} position={a.pos} rotation={[a.rot[0], a.rot[1], a.rot[2], 'YXZ']} scale={a.scale ?? 1}>
				<Kid look={a.look} pose={{...a.pose, rotY: 0}} position={[0, 0, 0]} />
			</group>
		) : (
			<Kid key={a.key} look={a.look} pose={a.pose} position={a.pos} scale={a.scale} />
		);
	return (
		<FacetCtx.Provider value>
			<HdCtx.Provider value>
				<color attach="background" args={[SKY]} />
				<fog attach="fog" args={[SKY, 16, 70]} />
				<SignPost4 k={k} vignette={0.5 + 0.25 * f.grey} tint={tint} grey={f.grey} t={t} />
				<Lights f={f} cam={c.pos} />
				<Street t={f.rainT} newStripe={1} ripples={f.frozen ? 0 : 1} noStop traffic={false} />
				<group userData={{hero: true}}>
					{heroes.map(drawKid)}
					{f.heroExtra}
				</group>
				<HdCtx.Provider value={false}>
					{crowd.map(drawKid)}
					{f.crowdNode}
				</HdCtx.Provider>
				{f.extra}
				<Rain cam={c.pos} rt={f.rainT} frozen={f.frozen} amt={0.8} minDist={0.9} />
			</HdCtx.Provider>
		</FacetCtx.Provider>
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
