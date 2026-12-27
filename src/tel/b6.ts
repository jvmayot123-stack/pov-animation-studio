import {V3} from '../sign/kit';
import {T} from './plan';
import {PartData, jump} from './data';
import {Key} from './rig';
import {ARC_C, LAN_MID, HALL0, HALL1} from './stage';
import {HOUSE} from './house';

// =====================================================================
// PART 6 "Pass It On": the last game. Sam picks the line and puts Pip last. The whisper goes round the circle
// while black lake water spreads over the floor: "Pip isn't real. Give Milo back." Pip clamps Ben's wrist; he says
// it anyway. Pip has to say it out loud... and bursts into lake water. The power comes back. A splash in the
// bathroom: the tub is full of black water and a hand comes up out of it. They pull. Ben throws her lantern in.
// Milo comes up. Headlights: Uncle Ray. Count off: five. Nobody says six. Who was Pip? Wet footprints in the hall.
// The next day, at Sam's front door: "Pip's staying with us this week!" ... "Wanna play Telephone?"
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
export const tP6 = T('#part6');
const tWater = T('#water_rise');
const tFlick = T('#flicker');
export const tBurst = T('#burst');
export const FB = 667.111; // the white flash: she bursts
const tRun = T('#bath_run');
const tTub = T('#tub');
const tTug = T('#tug');
const tBen = T('#ben_step');
export const tThrow = T('#throw');
export const tOutM = T('#burst_out');
export const tHead = T('#headlights');
const tSil = T('#silence6');
export const tPrints = T('#footprints');
export const tNext = T('#next_day');
const tPipSt = T('#pip_steps');
export const tHouse = tNext + 0.85; // under the black, the scene changes to Sam's house
// the hand comes up out of the tub; the lantern goes in; Milo comes up (the mix's splashes)
export const tHand = tTub + 1.1;
export const tSplashL = tThrow + 0.8;

// ---- the circle: five on the floor round the lantern (Sam, Tessa, Jada, Ben, Pip), open to the lake side ----
const seat6 = (i: number): V3 => {
	const a = ((80 - 40 * i) * Math.PI) / 180;
	return [ARC_C[0] + Math.sin(a) * 1.15, 0, ARC_C[2] + Math.cos(a) * 1.15];
};
export const C6_S = seat6(0);
export const C6_T = seat6(1);
export const C6_J = seat6(2);
export const C6_B = seat6(3);
export const C6_P = seat6(4);
const C: V3 = ARC_C;
const DOWN: V3 = [ARC_C[0], 0.75, ARC_C[2]]; // a listener's eyes drop to the middle
const LANT: V3 = [LAN_MID[0], 0.2, LAN_MID[2]];
const PIP_FLOOR: V3 = [C6_P[0] + 0.25, 0.0, C6_P[2] + 0.05];
const HALLV: V3 = [3.4, 1.0, 0.7]; // toward the hallway (the splash from the bathroom)
// Ben's right hand on his knee as he leans in to whisper to Pip: where her hand clamps it
const BEN_WRIST: V3 = [-1.14, 0.34, 0.03];
const BEN_PICK: V3 = [-0.38, 0, -0.18]; // where Ben stoops for the lantern

// ---- the bathroom ----
const TUBW: V3 = [8.74, 0.58, 0.75]; // the black water in the tub
const B6_S: V3 = [8.26, 0, 0.42];
const B6_T: V3 = [8.26, 0, 1.08];
const B6_J: V3 = [7.5, 0, 0.45];
const B6_B: V3 = [7.55, 0, 1.45];
const B6_B2: V3 = [8.22, 0, 1.68]; // Ben steps up to the tub's corner with the lantern
const S_BACK: V3 = [7.86, 0, 0.36];
const T_BACK: V3 = [7.86, 0, 1.16];
// Milo, deep under the black water: standing on nothing, arms up; his hands come up through the surface
export const MILO_TUB: V3 = [8.74, 0, 0.75];
const MILO_DEEP = -0.86;
// where Sam's and Tessa's hands hold Milo's (just over the water, between the rims)
const GS0: V3 = [8.6, 0.615, 0.56];
const GS1: V3 = [8.58, 0.67, 0.56];
const GS2: V3 = [8.62, 0.6, 0.56];
const GS3: V3 = [8.57, 0.69, 0.56];
const GT0: V3 = [8.6, 0.615, 0.95];
const GT1: V3 = [8.58, 0.67, 0.95];
const GT2: V3 = [8.62, 0.6, 0.95];
const GT3: V3 = [8.57, 0.69, 0.95];
const WIN_B: V3 = [8.1, 1.6, 2.0]; // the bathroom window (the headlights)
// Ray in the bathroom doorway; the five of them in an arc facing him (count-off order: south to north)
export const RAY_DOOR: V3 = [6.95, 0, 0.7];
export const K_T: V3 = [7.62, 0, 1.62];
export const K_J: V3 = [7.98, 0, 1.25];
export const K_B: V3 = [8.12, 0, 0.72];
export const K_M: V3 = [7.92, 0, 0.25];
export const K_S: V3 = [7.5, 0, 0.08];
const HALL_LOOK: V3 = [4.6, 0.1, 0.7]; // down the hallway floor (the wet prints)
const LIVING: V3 = [1.8, 1.2, 0.7]; // back toward the living room (the closet door)

// ---- the sting: Sam's house ----
const D = HOUSE.deck;
export const MOM_DOOR: V3 = [0.0, 0, 0.38];
const MOM_IN: V3 = [0.0, 0, -0.7];
export const SAM_PATH0: V3 = [0.3, 0, 5.6];
export const SAM_STEPS: V3 = [0.05, 0, 2.5];
const PIP_IN: V3 = [0.06, 0, -0.55];
const PIP_DOOR: V3 = [0.3, 0, -0.08];
export const PIP_OUT: V3 = [0.55, 0, 0.45];

// a run along a list of points (one key per leg, each leg starting as the last one ends)
const runVia = (t0: number, pts: V3[], from: V3, v = 2.6, extra: Partial<Key> = {}) => {
	const out: Key[] = [];
	let t = t0;
	let p = from;
	let end = t0;
	for (const q of pts) {
		const d = Math.hypot(q[0] - p[0], q[2] - p[2]);
		const dur = d / v + 0.22;
		out.push({t, pos: q, run: true, dur, ...(out.length ? {} : extra)});
		end = t + dur;
		t += dur * 0.82;
		p = q;
	}
	return {keys: out, end};
};
// whisper: a cupped hand at the next one's ear; the listener's eyes drop to the middle
const whisper = (to: string, t0: number, t1: number, emo: Key['emo'] = 'focus'): Key[] => [
	{t: t0, face: to, lean: 0.5, L: {k: 'cup', at: to + '.ear'}, R: 'lap', look: to + '.ear', emo, dur: 0.4},
	{t: t1, face: C, lean: 0.06, L: 'lap', R: 'lap', look: 'PIP', dur: 0.45},
];
const listen = (t0: number, t1: number): Key[] => [
	{t: t0 + 0.15, look: DOWN, lean: 0.04, emo: 'scared', dur: 0.35},
	{t: t1 + 0.1, look: 'PIP', emo: 'worried', dur: 0.45},
];
const wS = [T('S38') - 0.45, T('S38e') + 0.2] as const;
const wT = [T('T23') - 0.45, T('T23e') + 0.2] as const;
const wJ = [T('J16') - 0.45, T('J16e') + 0.2] as const;
const wB = [T('B09') - 0.45, T('B09e') + 0.2] as const;

// down the hallway to the bathroom, each from their place in the circle
const RW1: V3 = [2.25, 0, 0.48];
const runS = runVia(tRun + 1.45, [RW1, HALL0, HALL1, [7.45, 0, 0.62], B6_S], C6_S);
const runT = runVia(tRun + 1.72, [[2.2, 0, 0.66], [3.6, 0, 0.82], [6.8, 0, 0.82], [7.45, 0, 0.86], B6_T], C6_T);
const runJ = runVia(tRun + 2.0, [[1.15, 0, 0.3], [2.25, 0, 0.6], [3.6, 0, 0.7], [6.8, 0, 0.66], B6_J], C6_J);
const runB = runVia(tRun + 2.95, [[1.15, 0, 0.12], [2.25, 0, 0.58], [3.6, 0, 0.76], [6.8, 0, 0.8], [7.25, 0, 0.86]], BEN_PICK);
const tBin = runB.end - 0.15 + 0.85; // Ben in his corner
// Ray: in at the front door, through the living room, down the hall to the bathroom door
const RAY_IN: V3 = [2.0, 0, 0.92];
const runR = runVia(tHead + 1.65, [[3.6, 0, 0.72], [6.4, 0, 0.7], RAY_DOOR], RAY_IN, 2.6);

const SIT6 = {post: 'sit' as const, face: C as V3, L: 'lap' as const, R: 'lap' as const, lean: 0.06, y: 0, hide: false, side: 0};

const KEYS6: PartData['keys'] = {
	SAM: [
		jump(tP6, C6_S, {...SIT6, look: 'PIP', emo: 'worried'}),
		// (thinking) it loved the game... the last one has to say it out loud
		{t: T('S33') + 0.3, look: LANT, emo: 'worried', dur: 0.6},
		{t: W('S33', 'Pip') - 0.2, look: 'PIP', dur: 0.5},
		{t: W('S33', 'last') - 0.3, emo: 'focus', dur: 0.6},
		// "Okay, Pip. One last game. But I pick the line."
		{t: T('S34') - 0.2, lean: 0.12, emo: 'focus', dur: 0.4},
		{t: W('S34', 'But') - 0.15, L: 'plead', dur: 0.4},
		{t: T('S34e') + 0.2, L: 'lap', dur: 0.5},
		// "I go first. Then Tessa, Jada, Ben... and Pip goes last."
		{t: W('S35', 'Then') - 0.05, L: {k: 'point', at: 'TESSA'}, look: 'TESSA', dur: 0.35},
		{t: W('S35', 'Jada') - 0.2, L: {k: 'point', at: 'JADA'}, look: 'JADA', dur: 0.35},
		{t: W('S35', 'Ben') - 0.2, L: {k: 'point', at: 'BEN'}, look: 'BEN', dur: 0.35},
		{t: W('S35', 'and') - 0.15, L: {k: 'point', at: 'PIP'}, look: 'PIP', dur: 0.4},
		{t: T('S35e') + 0.25, L: 'lap', dur: 0.5},
		// "...Last?" "No. I always go first."
		{t: T('P24') + 0.2, emo: 'worried', lean: 0.04, dur: 0.4},
		// "Your rules, Pip. No changing it." "That's the rule. ... You said it."
		{t: T('S36') - 0.15, emo: 'angry', lean: 0.14, dur: 0.35},
		{t: W('S36', 'rules') - 0.15, L: {k: 'point', at: 'PIP'}, dur: 0.35},
		{t: T('S36e') + 0.15, L: 'lap', dur: 0.45},
		{t: T('S37') - 0.1, emo: 'focus', dur: 0.4},
		{t: W('S37', 'said') - 0.35, L: {k: 'point', at: 'PIP'}, emo: 'angry', dur: 0.35},
		{t: T('S37e') + 0.2, L: 'lap', dur: 0.5},
		// the water comes up through the boards
		{t: tWater + 0.35, look: [C6_S[0] - 0.3, 0, C6_S[2] + 0.1], emo: 'scared', lean: 0.1, dur: 0.45},
		{t: tWater + 1.35, look: PIP_FLOOR, dur: 0.45},
		// "Pip isn't real. Give Milo back." (to Tessa)
		...whisper('TESSA', wS[0], wS[1], 'focus'),
		{t: wT[0] + 0.3, look: 'TESSA', emo: 'worried', dur: 0.4},
		{t: wJ[0] + 0.3, look: 'JADA', dur: 0.45},
		{t: wB[0] + 0.25, look: 'BEN', dur: 0.45},
		{t: W('B09', 'real') + 0.1, look: 'PIP', emo: 'scared', dur: 0.4},
		// the lantern flickers
		{t: tFlick + 0.15, look: LANT, dur: 0.35},
		{t: tFlick + 1.3, look: 'PIP', dur: 0.4},
		// "Say it! Out loud! That's the game!"
		{t: T('S39') - 0.2, lean: 0.24, emo: 'angry', L: {k: 'point', at: 'PIP'}, dur: 0.35},
		{t: T('S39e') + 0.15, L: 'lap', lean: 0.08, dur: 0.5},
		// she stands... and says it in all their voices
		{t: T('P27') + 0.4, look: 'PIP', emo: 'scared', lean: -0.02, dur: 0.6},
		{t: W('P27', 'back') - 0.05, emo: 'terror', lean: -0.12, dur: 0.3},
		// she bursts: arms up over his face
		{t: FB - 0.12, L: 'brace', R: 'brace', look: null, lean: -0.18, dur: 0.18},
		{t: FB + 0.75, L: 'lap', R: 'lap', look: PIP_FLOOR, emo: 'shock', lean: 0.02, dur: 0.6},
		// the lights come back on; he looks round the room... then the splash, down the hall
		{t: FB + 2.0, look: LANT, dur: 0.6},
		{t: tRun + 0.25, look: HALLV, emo: 'shock', dur: 0.4},
		{t: tRun + 0.45, post: 'stand', dur: 0.65},
		{t: tRun + 0.9, face: RW1, dur: 0.6, look: null},
		...runS.keys,
		{t: runS.end - 0.05, face: Math.PI / 2, look: TUBW, emo: 'terror', lean: 0.28, dur: 0.4},
		// the hand comes up: grab it
		{t: W('S40', 'Grab') - 0.05, R: {k: 'grab', at: GS0}, lean: 0.52, emo: 'angry', look: GS0, dur: 0.32},
		{t: W('S40', 'Pull') - 0.1, lean: 0.44, dur: 0.4},
		{t: tTug + 0.2, R: {k: 'grab', at: GS1}, lean: 0.4, dur: 0.8},
		{t: T('TA03') + 0.05, R: {k: 'grab', at: GS2}, lean: 0.56, emo: 'terror', dur: 0.5},
		{t: T('J17') + 0.1, look: 'JADA', dur: 0.45},
		{t: T('J17e') + 0.2, look: GS2, dur: 0.45},
		{t: T('B10') + 0.3, look: 'BEN', dur: 0.45},
		{t: tSplashL + 0.1, look: TUBW, emo: 'shock', dur: 0.35},
		{t: tSplashL + 0.6, R: {k: 'grab', at: GS3}, lean: 0.4, emo: 'angry', dur: 2.2},
		// Milo comes up: they fall back
		{t: tOutM + 0.12, R: 'rest', lean: -0.2, emo: 'shock', dur: 0.3},
		{t: tOutM + 0.15, pos: S_BACK, back: true, dur: 0.55},
		{t: tOutM + 0.9, look: 'MILO', lean: 0, emo: 'relief', dur: 0.5},
		{t: T('M16') + 0.2, emo: 'worried', dur: 0.5},
		// headlights through the window
		{t: tHead + 0.4, look: WIN_B, emo: 'shock', dur: 0.4},
		// (in the hall shot) everyone into an arc facing the door
		jump(tHead + 2.15, K_S, {face: RAY_DOOR, post: 'stand', look: [6.2, 1.2, 0.7], L: 'rest', R: 'rest', emo: 'worried', lean: 0}),
		{t: tHead + 3.3, look: 'RAY', dur: 0.4},
		{t: T('S41') - 0.25, emo: 'scared', dur: 0.3},
		// nobody says six
		{t: tSil + 0.5, look: [6.3, 1.0, 0.55], dur: 0.6},
		{t: tSil + 1.9, look: 'MILO', dur: 0.5},
		{t: T('R09') + 0.1, look: 'RAY', emo: 'worried', dur: 0.45},
		{t: T('S42') - 0.2, emo: 'sad', dur: 0.4},
		{t: W('R10', 'closet') + 0.1, look: LIVING, emo: 'scared', dur: 0.45},
		{t: T('R10e') + 0.2, look: 'RAY', dur: 0.45},
		{t: T('M18') + 0.2, look: 'MILO', dur: 0.4},
		{t: tPrints + 0.5, look: HALL_LOOK, emo: 'terror', dur: 0.5},
		{t: T('R11') + 0.1, look: 'RAY', emo: 'scared', dur: 0.45},
		// the next day: up the path to his own front door
		jump(tHouse, SAM_PATH0, {face: Math.PI, post: 'stand', look: [0, 1.4, 0.5], L: 'rest', R: 'rest', emo: 'sad', lean: 0}),
		{t: tHouse + 0.25, pos: SAM_STEPS, dur: 3.0},
		{t: tHouse + 2.2, look: 'MOM', emo: 'calm', dur: 0.5},
		{t: T('S43') - 0.2, emo: 'sad', dur: 0.4},
		{t: W('MO02', 'Pip') + 0.15, emo: 'shock', dur: 0.3},
		{t: T('S44') - 0.2, emo: 'scared', dur: 0.4},
		{t: W('MO03', 'cousin') + 0.1, emo: 'terror', dur: 0.4},
		{t: tPipSt + 0.4, look: 'PIP', dur: 0.5},
	],
	TESSA: [
		jump(tP6, C6_T, {...SIT6, look: 'SAM', emo: 'worried'}),
		{t: T('S33') + 1.2, look: 'PIP', dur: 0.6},
		{t: T('S34') + 0.2, look: 'SAM', dur: 0.5},
		{t: W('S35', 'Tessa') + 0.1, emo: 'scared', dur: 0.3},
		{t: T('P23') + 0.1, look: 'PIP', dur: 0.4},
		{t: T('S36') + 0.3, look: 'SAM', emo: 'worried', dur: 0.45},
		{t: T('P25') + 0.1, look: 'PIP', dur: 0.45},
		{t: tWater + 0.45, look: [C6_T[0], 0, C6_T[2] - 0.35], emo: 'terror', dur: 0.45},
		...listen(wS[0], wS[1]),
		...whisper('JADA', wT[0], wT[1], 'scared'),
		{t: wJ[1] + 0.2, look: 'BEN', dur: 0.45},
		{t: wB[1] + 0.1, look: 'PIP', dur: 0.4},
		{t: tFlick + 0.25, look: LANT, dur: 0.35},
		{t: tFlick + 1.35, look: 'PIP', dur: 0.4},
		{t: T('S39') + 0.2, look: 'SAM', dur: 0.4},
		{t: T('P27') + 0.3, look: 'PIP', emo: 'terror', lean: -0.04, dur: 0.6},
		{t: FB - 0.1, L: 'brace', R: 'brace', look: null, lean: -0.2, dur: 0.18},
		{t: FB + 0.85, L: 'lap', R: 'lap', look: PIP_FLOOR, emo: 'shock', lean: 0, dur: 0.6},
		{t: FB + 2.2, look: 'SAM', dur: 0.5},
		{t: tRun + 0.32, look: HALLV, emo: 'shock', dur: 0.4},
		{t: tRun + 0.65, post: 'stand', dur: 0.7},
		{t: tRun + 1.15, face: [2.2, 0, 0.66], dur: 0.6, look: null},
		...runT.keys,
		{t: runT.end - 0.05, face: Math.PI / 2, look: TUBW, emo: 'terror', lean: 0.26, dur: 0.4},
		{t: tHand + 0.4, look: GT0, dur: 0.35},
		// "I've got him!"
		{t: T('T24') - 0.05, L: {k: 'grab', at: GT0}, lean: 0.52, emo: 'angry', dur: 0.32},
		{t: tTug + 0.25, L: {k: 'grab', at: GT1}, lean: 0.4, dur: 0.8},
		// "He's slipping! I can't hold him!"
		{t: T('TA03') - 0.1, L: {k: 'grab', at: GT2}, lean: 0.56, emo: 'terror', dur: 0.5},
		{t: T('B10') + 0.4, look: 'BEN', dur: 0.45},
		{t: tSplashL + 0.1, look: TUBW, emo: 'shock', dur: 0.35},
		{t: tSplashL + 0.6, L: {k: 'grab', at: GT3}, lean: 0.4, emo: 'angry', dur: 2.2},
		{t: tOutM + 0.12, L: 'rest', lean: -0.2, emo: 'shock', dur: 0.3},
		{t: tOutM + 0.18, pos: T_BACK, back: true, dur: 0.55},
		{t: tOutM + 0.85, look: 'MILO', lean: 0, emo: 'relief', dur: 0.5},
		// "Milo!" (a hand on his arm)
		{t: T('T25') - 0.3, pos: [8.12, 0, 1.0], dur: 0.6, look: 'MILO', emo: 'cry'},
		{t: T('T25') + 0.3, face: 'MILO', L: {k: 'reach', at: [8.66, 1.28, 0.93], open: 0.7}, lean: 0.2, dur: 0.5},
		{t: tHead + 0.45, look: WIN_B, emo: 'shock', L: 'rest', lean: 0, dur: 0.4},
		jump(tHead + 2.15, K_T, {face: RAY_DOOR, post: 'stand', look: [6.2, 1.2, 0.7], L: 'rest', R: 'rest', emo: 'worried', lean: 0}),
		{t: tHead + 3.4, look: 'RAY', dur: 0.4},
		{t: tSil + 0.4, look: 'JADA', dur: 0.5},
		{t: tSil + 1.6, look: [6.3, 1.0, 0.8], dur: 0.6},
		{t: T('R09') + 0.2, look: 'RAY', dur: 0.45},
		{t: T('S42') + 0.1, look: 'SAM', emo: 'sad', dur: 0.45},
		{t: T('R10') + 0.2, look: 'RAY', dur: 0.45},
		{t: T('M18') + 0.25, look: 'MILO', dur: 0.4},
		{t: tPrints + 0.6, look: HALL_LOOK, emo: 'terror', dur: 0.5},
		{t: T('R11') + 0.2, look: 'RAY', dur: 0.45},
		{t: tHouse, hide: true},
	],
	MILO: [
		// gone since Part 4 (under the boards): deep under the tub's black water now
		jump(tP6, [MILO_TUB[0], 0, MILO_TUB[2]], {hide: true, face: -Math.PI / 2, post: 'stand', y: -1.8, L: 'raise', R: 'raise', emo: 'terror', look: null, lean: 0}),
		// a hand comes up out of the water, then the other
		{t: tHand - 0.55, hide: false},
		{t: tHand - 0.52, y: MILO_DEEP, dur: 0.55},
		{t: tHand - 0.3, R: {k: 'reach', at: [8.6, 0.7, 0.56], open: 1}, L: 'rest', dur: 0.34},
		{t: tHand + 0.45, L: {k: 'reach', at: [8.6, 0.68, 0.95], open: 1}, dur: 0.35},
		// Sam has his right hand, then Tessa his left
		{t: W('S40', 'Grab') + 0.24, R: {k: 'grab', at: 'SAM.hand'}, dur: 0.1},
		{t: T('T24') + 0.25, L: {k: 'grab', at: 'TESSA.handL'}, dur: 0.1},
		// they pull: he comes up a little ... then slips back
		{t: tTug + 0.2, y: MILO_DEEP + 0.03, dur: 0.8},
		{t: T('TA03') + 0.05, y: MILO_DEEP - 0.02, dur: 0.5},
		{t: tSplashL + 0.6, y: MILO_DEEP + 0.08, dur: 2.2},
		// up out of the black water, standing in the tub
		{t: tOutM - 0.03, y: 0.33, dur: 0.4, emo: 'terror'},
		{t: tOutM + 0.2, R: 'hug', L: 'hug', dur: 0.45},
		{t: tOutM + 0.6, look: 'SAM', dur: 0.4},
		{t: W('M16', 'pulled') - 0.1, look: [8.74, 0.4, 0.6], emo: 'scared', dur: 0.45},
		{t: W('M16', 'There') - 0.1, look: 'TESSA', emo: 'terror', dur: 0.45},
		{t: T('T25') + 0.2, look: 'TESSA', emo: 'cry', dur: 0.4},
		{t: tHead + 0.5, look: WIN_B, emo: 'shock', dur: 0.4},
		// out of the tub (in the hall shot)
		jump(tHead + 2.15, K_M, {face: RAY_DOOR, y: 0, post: 'stand', look: [6.2, 1.2, 0.7], L: 'hug', R: 'hug', emo: 'scared', lean: 0}),
		{t: tHead + 3.5, look: 'RAY', dur: 0.4},
		{t: tSil + 0.6, look: 'SAM', dur: 0.5},
		{t: tSil + 1.8, look: [6.3, 1.0, 0.6], dur: 0.6},
		{t: T('R09') + 0.25, look: 'RAY', dur: 0.45},
		{t: T('M18') - 0.3, look: 'RAY', emo: 'scared', dur: 0.4},
		{t: tPrints + 0.55, look: HALL_LOOK, emo: 'terror', dur: 0.5},
		{t: T('R11') + 0.25, look: 'RAY', dur: 0.45},
		{t: tHouse, hide: true},
	],
	JADA: [
		jump(tP6, C6_J, {...SIT6, look: 'PIP', emo: 'worried'}),
		{t: T('S33') + 2.0, look: LANT, dur: 0.6},
		{t: T('S34') + 0.4, look: 'SAM', dur: 0.5},
		{t: W('S35', 'Jada') + 0.1, emo: 'scared', dur: 0.3},
		{t: T('P23') + 0.15, look: 'PIP', dur: 0.4},
		{t: T('S37') + 0.4, look: 'SAM', dur: 0.45},
		{t: T('P25') + 0.15, look: 'PIP', dur: 0.45},
		{t: tWater + 0.55, look: [C6_J[0] - 0.25, 0, C6_J[2] - 0.2], emo: 'terror', dur: 0.45},
		{t: tWater + 1.5, look: 'SAM', dur: 0.45},
		{t: wS[1] - 0.6, look: 'TESSA', dur: 0.45},
		...listen(wT[0], wT[1]),
		...whisper('BEN', wJ[0], wJ[1], 'scared'),
		{t: wB[1] + 0.15, look: 'PIP', dur: 0.4},
		{t: tFlick + 0.2, look: LANT, dur: 0.35},
		{t: tFlick + 1.3, look: 'PIP', dur: 0.4},
		{t: T('P27') + 0.35, emo: 'terror', lean: -0.05, dur: 0.6},
		{t: FB - 0.11, L: 'brace', R: 'brace', look: null, lean: -0.2, dur: 0.18},
		{t: FB + 0.8, L: 'lap', R: 'lap', look: PIP_FLOOR, emo: 'shock', lean: 0, dur: 0.6},
		{t: FB + 2.1, look: 'BEN', dur: 0.5},
		{t: tRun + 0.35, look: HALLV, emo: 'shock', dur: 0.4},
		{t: tRun + 0.9, post: 'stand', dur: 0.75},
		{t: tRun + 1.45, face: [1.15, 0, 0.3], dur: 0.5, look: null},
		...runJ.keys,
		{t: runJ.end - 0.05, face: [8.6, 0, 0.75], look: TUBW, emo: 'terror', dur: 0.4},
		// "Something's still holding him!"
		{t: T('J17') - 0.2, lean: 0.18, emo: 'terror', L: 'mouth', dur: 0.35},
		{t: T('J17e') + 0.2, lean: 0.05, L: 'rest', dur: 0.4},
		{t: T('B10') + 0.35, look: 'BEN', dur: 0.45},
		{t: tSplashL + 0.1, look: TUBW, emo: 'shock', dur: 0.35},
		{t: tOutM + 0.1, look: 'MILO', emo: 'shock', dur: 0.3},
		{t: tOutM + 1.0, emo: 'relief', dur: 0.5},
		{t: tHead + 0.42, look: WIN_B, emo: 'shock', dur: 0.4},
		jump(tHead + 2.15, K_J, {face: RAY_DOOR, post: 'stand', look: [6.2, 1.2, 0.7], L: 'rest', R: 'rest', emo: 'worried', lean: 0}),
		{t: tHead + 3.35, look: 'RAY', dur: 0.4},
		{t: tSil + 0.45, look: 'TESSA', dur: 0.5},
		{t: tSil + 1.7, look: [6.3, 1.0, 0.7], dur: 0.6},
		{t: T('R09') + 0.15, look: 'RAY', dur: 0.45},
		{t: T('R10') + 0.3, look: 'RAY', emo: 'sad', dur: 0.45},
		{t: T('M18') + 0.3, look: 'MILO', dur: 0.4},
		{t: tPrints + 0.65, look: HALL_LOOK, emo: 'terror', dur: 0.5},
		{t: T('R11') + 0.3, look: 'RAY', dur: 0.45},
		{t: tHouse, hide: true},
	],
	BEN: [
		jump(tP6, C6_B, {...SIT6, look: 'PIP', emo: 'scared'}),
		{t: T('S33') + 2.6, look: 'SAM', dur: 0.6},
		{t: W('S35', 'Ben') + 0.1, emo: 'scared', dur: 0.3},
		{t: T('P23') + 0.2, look: 'PIP', dur: 0.4},
		{t: T('S36') + 0.4, look: 'SAM', dur: 0.45},
		{t: T('P25') + 0.2, look: 'PIP', dur: 0.45},
		{t: tWater + 0.5, look: [C6_B[0] + 0.1, 0, C6_B[2] - 0.35], emo: 'terror', dur: 0.45},
		{t: tWater + 1.6, look: 'PIP', dur: 0.45},
		{t: wT[1] - 0.5, look: 'JADA', dur: 0.45},
		...listen(wJ[0], wJ[1]),
		// to Pip: she clamps his wrist... he says it anyway
		...whisper('PIP', wB[0], wB[1], 'terror').slice(0, 1),
		{t: W('B09', 'real') + 0.15, R: {k: 'reach', at: 'PIP.hand', open: 0.55}, dur: 0.18},
		{t: W('B09', 'real') + 0.3, look: 'BEN.hand', emo: 'terror', dur: 0.3},
		{t: W('B09', 'Give') - 0.25, look: 'PIP.ear', emo: 'angry', dur: 0.3},
		{t: wB[1], face: C, lean: -0.02, L: 'lap', look: 'PIP', emo: 'terror', dur: 0.45},
		{t: tFlick + 0.3, look: LANT, dur: 0.35},
		{t: tFlick + 1.3, look: 'PIP', dur: 0.4},
		// she lets go to stand up
		{t: T('P27') + 0.15, R: 'lap', lean: -0.08, dur: 0.5},
		{t: FB - 0.1, L: 'brace', R: 'brace', look: null, lean: -0.22, dur: 0.18},
		{t: FB + 0.8, L: 'lap', R: 'lap', look: PIP_FLOOR, emo: 'shock', lean: 0, dur: 0.6},
		{t: FB + 2.3, look: LANT, dur: 0.5},
		{t: tRun + 0.4, look: HALLV, emo: 'shock', dur: 0.4},
		// up, and he takes her lantern with him
		{t: tRun + 0.6, post: 'stand', dur: 0.75},
		{t: tRun + 1.3, pos: BEN_PICK, dur: 0.75, look: LANT},
		{t: tRun + 2.05, post: 'crouch', R: {k: 'reach', at: [LAN_MID[0], 0.22, LAN_MID[2]], open: 0.8}, dur: 0.45},
		{t: tRun + 2.5, R: 'lantern', dur: 0.2},
		{t: tRun + 2.55, post: 'stand', dur: 0.4, look: null},
		{t: tRun + 2.65, face: [1.15, 0, 0.12], dur: 0.3},
		...runB.keys,
		{t: runB.end - 0.15, pos: B6_B, dur: 0.85},
		{t: tBin - 0.05, face: [8.6, 0, 0.75], look: TUBW, emo: 'terror', dur: 0.4},
		{t: T('J17') + 0.3, look: 'JADA', dur: 0.4},
		// he steps up to the tub with the lantern: "Game's over, Pip! LET HIM GO!"
		{t: tBen + 0.1, pos: B6_B2, dur: 1.1, look: TUBW, emo: 'angry'},
		{t: tBen + 1.25, face: [8.74, 0, 0.75], dur: 0.35},
		{t: W('B10', 'Pip') - 0.2, R: 'lanternUp', lean: 0.05, dur: 0.4},
		// throw
		{t: tThrow + 0.25, R: {k: 'reach', at: [8.86, 1.0, 1.05], open: 0.4}, lean: 0.25, dur: 0.2},
		{t: tThrow + 0.75, R: 'rest', lean: 0.05, look: TUBW, dur: 0.45},
		{t: tOutM + 0.1, look: 'MILO', emo: 'shock', dur: 0.3},
		{t: tOutM + 1.0, emo: 'relief', dur: 0.5},
		{t: tHead + 0.48, look: WIN_B, emo: 'shock', dur: 0.4},
		jump(tHead + 2.15, K_B, {face: RAY_DOOR, post: 'stand', look: [6.2, 1.2, 0.7], L: 'rest', R: 'rest', emo: 'worried', lean: 0}),
		{t: tHead + 3.45, look: 'RAY', dur: 0.4},
		{t: tSil + 0.55, look: [8.74, 0.6, 0.75], dur: 0.5},
		{t: tSil + 1.75, look: [6.3, 1.0, 0.65], dur: 0.6},
		{t: T('R09') + 0.2, look: 'RAY', dur: 0.45},
		{t: T('M18') + 0.35, look: 'MILO', dur: 0.4},
		{t: tPrints + 0.7, look: HALL_LOOK, emo: 'terror', dur: 0.5},
		{t: T('R11') + 0.35, look: 'RAY', dur: 0.45},
		{t: tHouse, hide: true},
	],
	PIP: [
		jump(tP6, C6_P, {...SIT6, look: 'SAM', emo: 'smile'}),
		{t: T('S33') + 0.8, emo: 'sly', dur: 0.6},
		// "Okay!" (delighted)
		{t: T('P22') - 0.15, emo: 'grin', lean: 0.12, dur: 0.3},
		{t: T('P22e') + 0.3, lean: 0.06, emo: 'smile', dur: 0.4},
		{t: W('S35', 'Tessa') + 0.2, look: 'TESSA', dur: 0.4},
		{t: W('S35', 'Ben') + 0.15, look: 'SAM', dur: 0.4},
		// "...Last?" "No. I always go first."
		{t: T('P23') - 0.15, emo: 'creepy', lean: 0.0, dur: 0.4},
		{t: T('P24') - 0.1, emo: 'angry', lean: 0.18, dur: 0.35},
		{t: T('S36') + 0.4, emo: 'creepy', lean: 0.08, dur: 0.5},
		// "...Okay." (and the water comes up round her)
		{t: T('P25') - 0.2, emo: 'creepy', lean: 0.02, look: 'SAM', dur: 0.4},
		{t: wB[0] + 0.25, look: 'BEN', emo: 'creepy', dur: 0.4},
		// her cold hand clamps onto his wrist
		{t: W('B09', 'real') - 0.05, R: {k: 'grab', at: BEN_WRIST}, dur: 0.2},
		{t: wB[1] + 0.2, look: 'SAM', dur: 0.45},
		// "That's... not... fair..."
		{t: T('P26') - 0.1, look: [C6_P[0] + 0.3, 0.3, C6_P[2]], emo: 'pout', lean: 0.12, dur: 0.45},
		{t: T('P26e') + 0.15, look: 'SAM', emo: 'angry', dur: 0.4},
		// she stands, and says it out loud: "Pip... isn't... real. Give... Milo... BACK!"
		{t: T('P27') + 0.1, R: 'rest', post: 'stand', lean: 0, dur: 1.7, emo: 'angry'},
		{t: W('P27', 'Give') - 0.1, lean: 0.06, dur: 0.4},
		{t: W('P27', 'back') - 0.15, L: 'raise', R: 'raise', lean: -0.12, emo: 'creepy', dur: 0.3},
		// for one flicker: her real face. Then the splash
		{t: FB - 0.38, hide: true},
		jump(FB + 0.05, [0, 0, 40], {hide: true}),
		// the sting: inside Sam's house, behind Mom
		jump(tHouse, PIP_IN, {hide: true, y: D, face: 0, post: 'stand', L: 'rest', R: 'lantern', look: null, emo: 'smile', lean: 0}),
		{t: tPipSt + 0.05, hide: false},
		{t: tPipSt + 0.1, pos: PIP_DOOR, dur: 0.75},
		{t: tPipSt + 0.7, pos: PIP_OUT, dur: 0.8},
		{t: tPipSt + 1.5, face: [SAM_STEPS[0], 0, SAM_STEPS[2]], look: 'SAM', emo: 'creepy', dur: 0.6},
	],
	// her real face: drowned, for one flicker
	PIPD: [
		// placed (hidden) well before, so she is already turned and posed when she shows
		jump(FB - 1.6, C6_P, {hide: true, face: C, y: 0, post: 'stand', L: 'raise', R: 'raise', look: 'SAM', emo: 'creepy', lean: -0.12}),
		{t: FB - 0.38, hide: false},
		{t: FB + 0.01, hide: true},
	],
	RAY: [
		jump(tHead + 1.6, RAY_IN, {hide: false, face: 1.7, post: 'stand', L: 'rest', R: {k: 'hold', off: [-0.06, -0.28, -0.12]}, look: null, emo: 'scared', lean: 0, y: 0}),
		...runR.keys,
		{t: runR.end - 0.1, face: [8.0, 0, 0.75], look: 'TESSA', emo: 'scared', dur: 0.4},
		// "Count off. Now."
		{t: T('R08') - 0.1, emo: 'angry', dur: 0.3},
		{t: T('T26') - 0.2, look: 'TESSA', emo: 'focus', dur: 0.3},
		{t: T('J18') - 0.25, look: 'JADA', dur: 0.35},
		{t: T('B11') - 0.25, look: 'BEN', dur: 0.35},
		{t: T('M17') - 0.25, look: 'MILO', dur: 0.35},
		{t: T('S41') - 0.25, look: 'SAM', dur: 0.35},
		// silence: nobody says six
		{t: tSil + 0.3, look: [7.5, 1.4, 1.6], dur: 0.8},
		{t: tSil + 1.6, look: [7.6, 1.4, 0.2], dur: 0.8},
		// "Five. Good. Nobody ever plays Telephone in this cabin again."
		{t: T('R09') - 0.1, look: [7.85, 1.1, 0.75], emo: 'relief', dur: 0.5},
		{t: W('R09', 'Nobody') - 0.1, emo: 'angry', dur: 0.4},
		// "Uncle Ray... who was Pip?"
		{t: T('S42') + 0.3, look: 'SAM', emo: 'worried', dur: 0.45},
		// "My big sister..."
		{t: W('R10', 'sister') - 0.2, look: [7.6, 0.4, 0.5], emo: 'sad', dur: 0.6},
		{t: W('R10', 'After') - 0.2, look: 'SAM', dur: 0.5},
		{t: W('R10', 'closet') - 0.35, face: [5.0, 0, 0.7], look: null, dur: 1.1},
		{t: W('R10', 'closet') + 0.85, look: LIVING, dur: 0.5},
		{t: T('R10e') + 0.1, face: [8.0, 0, 0.75], look: null, dur: 0.6},
		{t: T('R10e') + 0.75, look: 'SAM', dur: 0.45},
		{t: T('M18') + 0.3, look: 'MILO', dur: 0.45},
		// the wet footprints, down the hall behind him
		{t: tPrints + 0.35, face: [4.0, 0, 0.7], look: null, emo: 'scared', dur: 0.7},
		{t: tPrints + 1.0, look: HALL_LOOK, dur: 0.5},
		{t: T('R11') - 0.3, face: [8.0, 0, 0.75], look: null, emo: 'sad', dur: 0.6},
		{t: T('R11') + 0.35, look: 'SAM', dur: 0.45},
		{t: tHouse, hide: true},
	],
	MOM: [
		jump(tHouse, MOM_IN, {hide: false, y: D, face: 0, post: 'stand', L: 'rest', R: 'rest', look: null, emo: 'smile', lean: 0}),
		// she opens the door and steps out onto the porch
		{t: tNext + 1.75, pos: MOM_DOOR, dur: 0.9},
		{t: T('MO01') - 0.2, look: 'SAM', emo: 'grin', L: 'wave', dur: 0.35},
		{t: W('MO01', 'How') - 0.2, L: 'rest', emo: 'smile', dur: 0.45},
		{t: W('MO02', 'Pip') - 0.2, emo: 'grin', R: 'plead', dur: 0.4},
		{t: T('MO02e') + 0.2, R: 'rest', emo: 'smile', dur: 0.4},
		{t: T('S44') + 0.3, emo: 'calm', dur: 0.4},
		// "Your little cousin, silly. Pip!" (laughs, calls back into the house)
		{t: T('MO03') - 0.1, emo: 'grin', dur: 0.3},
		{t: W('MO03', 'Pip') - 0.2, look: [0.6, 1.6, -1.0], dur: 0.4},
		{t: tPipSt + 0.9, look: 'PIP', emo: 'smile', dur: 0.5},
		{t: tPipSt + 2.0, look: 'SAM', dur: 0.5},
	],
};

// the lantern's flight into the tub: thrown up and out of Ben's hand, onto the water, then under
const throwPath = (): {t: number; pos: V3}[] => {
	const t0 = tThrow + 0.42;
	// leaves his hand where his hand is at the release (its grip minus the handle height), moving the way his hand moves
	const p0: V3 = [8.652, 1.04 - 0.215, 1.326];
	const p1: V3 = [8.76, 0.36, 1.02]; // its base on the water (the water is at 0.58; the top of the handle just under)
	const out: {t: number; pos: V3}[] = [];
	const dur = tSplashL - t0;
	for (let i = 0; i <= Math.round(dur * 30); i++) {
		const u = Math.min(1, i / (dur * 30));
		out.push({t: t0 + i / 30, pos: [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, p0[2] + (p1[2] - p0[2]) * u]});
	}
	// sinking under the black water
	for (let i = 1; i <= 15; i++) out.push({t: tSplashL + i / 30, pos: [p1[0], p1[1] - 0.025 * i, p1[2]]});
	return out;
};

export const P6: PartData = {
	keys: KEYS6,
	lantern: [
		// back on the rug in the middle of the circle
		{t: tP6, holder: null, pos: LAN_MID, on: 1, d: 0.001, k: 1},
		// the flicker
		{t: tFlick + 0.2, on: 0.25, d: 0.07},
		{t: tFlick + 0.32, on: 1, d: 0.08},
		{t: tFlick + 0.78, on: 0.12, d: 0.07},
		{t: tFlick + 0.95, on: 0.9, d: 0.1},
		{t: tFlick + 1.3, on: 0.3, d: 0.06},
		{t: tFlick + 1.42, on: 1, d: 0.12},
		// she says it: it gutters... and goes cold when she bursts
		{t: W('P27', 'back'), on: 0.5, d: 0.2},
		{t: FB - 0.4, on: 0.9, d: 0.08},
		{t: FB, on: 0, d: 0.06},
		// Ben takes it
		{t: tRun + 2.5, holder: 'BEN', side: -1},
		// thrown
		{t: tThrow + 0.42, holder: null},
		...throwPath(),
		{t: tSplashL + 0.6, pos: [0, -20, 0]},
		// the sting: Pip holds it, lit, on Sam's porch
		{t: tHouse, holder: 'PIP', side: -1, on: 0.85, d: 0.001, k: 0.6},
	],
	nums: [
		{t: tP6, k: 'fear', v: 0.85, d: 1},
		{t: tP6, k: 'danger', v: 0.15, d: 1},
		{t: tP6, k: 'dark', v: 0.1, d: 0.001},
		{t: tP6, k: 'emberK', v: 0.3, d: 0.001},
		{t: tP6, k: 'black', v: 0, d: 0.001},
		{t: tP6, k: 'door.closet', v: 0, d: 0.001},
		{t: tP6, k: 'door.bath', v: 0, d: 0.001},
		{t: T('P24'), k: 'danger', v: 0.4, d: 0.3},
		{t: T('S36') + 1, k: 'danger', v: 0.2, d: 1},
		// the black lake water spreads over the floor
		{t: tWater, k: 'roomWater', v: 1, d: 2.6},
		{t: tWater, k: 'fear', v: 0.95, d: 1},
		{t: tFlick, k: 'danger', v: 0.45, d: 0.2},
		{t: T('P27'), k: 'danger', v: 0.7, d: 2},
		// she bursts: the water goes with her, the doors fly open, the lights come back on
		{t: FB, k: 'roomWater', v: 0, d: 0.45},
		{t: FB, k: 'pipPuddle', v: 1, d: 0.5},
		{t: FB, k: 'door.closet', v: 1.35, d: 0.3},
		{t: FB, k: 'door.bath', v: 1.25, d: 0.25},
		{t: FB, k: 'danger', v: 0, d: 0.8},
		{t: FB + 0.65, k: 'power', v: 0.6, d: 0.06},
		{t: FB + 0.8, k: 'power', v: 0.05, d: 0.06},
		{t: FB + 0.95, k: 'power', v: 1, d: 0.35},
		{t: FB + 0.7, k: 'dark', v: 0, d: 0.5},
		{t: FB + 1, k: 'fear', v: 0.6, d: 1.5},
		// the tub: black water, bubbling
		{t: FB + 0.6, k: 'tubWater', v: 1.06, d: 0.001},
		{t: tTub, k: 'tubBubble', v: 1, d: 0.4},
		{t: tTub, k: 'fear', v: 1, d: 0.6},
		{t: tTub, k: 'danger', v: 0.35, d: 0.6},
		{t: T('TA03'), k: 'danger', v: 0.55, d: 0.4},
		{t: tSplashL, k: 'steam', v: 1, d: 0.001},
		{t: tOutM, k: 'danger', v: 0, d: 1},
		{t: tOutM + 1.2, k: 'tubBubble', v: 0, d: 2},
		{t: tOutM + 1, k: 'fear', v: 0.7, d: 2},
		// headlights, and Uncle Ray with the gas can
		{t: tHead, k: 'head', v: 1, d: 0.4},
		{t: tHead, k: 'headSweep', v: 1, d: 2.2},
		{t: tHead + 1.7, k: 'gasCan', v: 1, d: 0.001},
		{t: tHead + 2, k: 'fear', v: 0.45, d: 2},
		{t: tSil, k: 'fear', v: 0.75, d: 1},
		{t: T('R09'), k: 'fear', v: 0.3, d: 2},
		// wet footprints, down the hall away from the bathroom
		{t: tPrints + 0.25, k: 'hallPrints', v: 1, d: 3.0},
		{t: tPrints, k: 'fear', v: 0.8, d: 0.8},
		{t: tPrints, k: 'danger', v: 0.25, d: 1},
		{t: tNext, k: 'danger', v: 0, d: 1},
		// the next day
		{t: tHouse, k: 'fear', v: 0.2, d: 0.001},
		{t: tHouse, k: 'head', v: 0, d: 0.001},
		{t: tHouse, k: 'gasCan', v: 0, d: 0.001},
		{t: tHouse, k: 'houseDoor', v: 0, d: 0.001},
		{t: tNext + 1.6, k: 'houseDoor', v: 1.3, d: 0.8},
		{t: W('MO02', 'Pip'), k: 'fear', v: 0.55, d: 1},
		{t: T('S44'), k: 'fear', v: 0.8, d: 1},
		{t: tPipSt, k: 'fear', v: 1, d: 0.6},
		{t: tPipSt, k: 'danger', v: 0.35, d: 1.5},
		{t: tPipSt + 0.2, k: 'pipDrip', v: 1, d: 0.001},
	],
	scenes: [{t: tHouse, s: 'house'}],
	startles: [
		{t: T('P24') + 0.05, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.35},
		{t: tWater + 0.3, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.5},
		{t: W('B09', 'real') + 0.02, who: ['BEN'], k: 0.9},
		{t: W('P27', 'back') + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.6},
		{t: FB + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
		{t: tRun + 0.2, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.6},
		{t: tHand + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
		{t: tSplashL + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.6},
		{t: tOutM + 0.04, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
		{t: tHead + 0.3, who: ['SAM', 'TESSA', 'JADA', 'BEN', 'MILO'], k: 0.5},
		{t: tPrints + 1.6, who: ['SAM', 'TESSA', 'JADA', 'BEN', 'MILO', 'RAY'], k: 0.5},
		{t: W('MO02', 'Pip') + 0.05, who: ['SAM'], k: 0.6},
		{t: tPipSt + 0.4, who: ['SAM'], k: 0.8},
	],
};
export const P6_SPOTS = {B6_S, B6_T, B6_J, B6_B, B6_B2, TUBW, WIN_B, PIP_FLOOR, LANT};
export {seat6};
