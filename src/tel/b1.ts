import {V3, ease} from '../sign/kit';
import {Key} from './rig';
import {T} from './plan';
import {PartData, jump} from './data';
import {seat, ARC_C, LAN_MID, DOOR_IN, DOOR_OUT, COUCH_PIP, COUCH_Y} from './stage';

// =====================================================================
// COLD OPEN (5 hard cuts) + PART 1 "One of You Isn't Real"
// =====================================================================
const S = seat;
const C = ARC_C;
// where Pip stands when the lantern relights: two steps from Sam, toward the middle
export const PIP_REL: V3 = [-0.01, 0, -0.36];
// the briefing: Uncle Ray by the front door, the kids in a loose line in front of the couch
export const RAY_AT: V3 = [-1.45, 0, 1.95];
// Uncle Ray leaves: the front door swings into the room (hinge at x -1.6, 1 m wide), so he waits on the latch side,
// outside its sweep, and the knob he pulls follows the door's angle
const RAY_LATCH: V3 = [-0.3, 0, 2.25];
const tPull = T('w:R03:nobody') - 0.05;
const DOOR_D = 0.8;
const doorAng = (t: number) => 1.35 * ease(Math.max(0, Math.min(1, (t - tPull) / DOOR_D)));
// (the grip point sits just off the knob's face, so the fingers wrap it and never sink into the door)
const knobAt = (a: number): V3 => [-1.6 + 0.9 * Math.cos(a) - 0.075 * Math.sin(a), 0.98, 2.62 - 0.9 * Math.sin(a) - 0.075 * Math.cos(a)];
const tLet = tPull + 0.32;
const BR: Record<string, V3> = {SAM: [0.62, 0, 0.05], TESSA: [-0.15, 0, 0.32], MILO: [-0.62, 0, 0.36], JADA: [-1.08, 0, 0.12], BEN: [-1.48, 0, -0.22]};
// cold open cut 2: everyone standing, staring at the shaking front door
const CO2: Record<string, V3> = {SAM: [0.25, 0, 0.0], TESSA: [-0.55, 0, 0.55], MILO: [-0.05, 0, 0.62], JADA: [-1.1, 0, 0.3], BEN: [-0.75, 0, -0.2], PIP: [0.75, 0, -0.45]};

const tCO2 = T('#co_door');
const tCO3 = T('#co_closet');
const tCO4 = T('#co_light');
const tCO5 = T('#co_lantern');
const tTitle = T('#title');
const tIn = T('R01') - 0.2; // first shot inside
const tLine = T('#line_up');
const tCup = T('#cup_ear');
const tBlow = T('#blowout');
const tRelight = T('#relight');
const tFlash = T('#pip_flash');

// whisper: lean in to the next kid and cup your hands round their ear for the line, then sit back up
const whisper = (from: string, to: string, t0: number, t1: number, emo: Key['emo'] = 'worried'): {a: Key[]; b: Key[]} => ({
	a: [
				{t: t0, face: to, lean: 0.5, side: 0, L: {k: 'cup', at: to + '.ear'}, R: 'lap', look: to + '.ear', emo, dur: 0.45},
		{t: t1, face: C, lean: 0.05, L: 'rest', R: 'rest', look: C, dur: 0.5},
	],
	b: [
				// the listener keeps still and faces front, eyes going wide (the ear turned a little toward the voice)
		{t: t0 + 0.15, look: [C[0], 0.75, C[2]], lean: 0.04, emo: 'scared', dur: 0.4},
		{t: t1 + 0.1, look: C, emo: 'worried', dur: 0.5},
	],
});
const w1 = whisper('PIP', 'SAM', tCup + 0.05, T('P06e') + 0.25, 'creepy');
const w2 = whisper('SAM', 'TESSA', T('S03') - 0.5, T('S03e') + 0.25);
const w3 = whisper('TESSA', 'MILO', T('T04') - 0.5, T('T04e') + 0.25);
const w4 = whisper('MILO', 'JADA', T('M04') - 0.5, T('M04e') + 0.25, 'grin');
const w5 = whisper('JADA', 'BEN', T('J02') - 0.5, T('J02e') + 0.25);

const sitAt = (key: string, i: number, t: number, extra: Partial<Key> = {}): Key[] => [
	{t, pos: S(i), face: C, look: C, L: 'rest', R: 'rest'},
	{t: t + 0.55, post: 'sit', dur: 0.9, ...extra},
];

export const P1: PartData = {
	keys: {
		PIP: [
			// cut 1: her cold little hands cupped round Sam's ear
			jump(0, S(0), {post: 'sit', face: 'SAM', lean: 0.5, L: {k: 'cup', at: 'SAM.ear'}, R: 'lap', look: 'SAM.ear', emo: 'creepy'}),
			// cut 2: standing behind the others, smiling
			jump(tCO2, CO2.PIP, {post: 'stand', face: 'SAM', lean: 0, L: 'rest', R: 'rest', look: 'SAM', emo: 'creepy'}),
			// cut 5: the lantern swings up to her face, right in front of you
			jump(tCO5, PIP_REL, {face: 'SAM', look: 'SAM', R: 'lantern', L: 'rest', emo: 'sly'}),
			{t: tCO5 + 0.25, R: 'lanternUp', emo: 'creepy', dur: 0.45},
			{t: tTitle, hide: true},
			// the lightning flash: she's already there, on the couch, with a lit lantern
			jump(tFlash - 0.1, COUCH_PIP, {hide: false, post: 'sit', y: COUCH_Y, face: Math.PI, look: 'SAM', R: 'lantern', L: 'lap', emo: 'smile', lean: 0}),
			{t: T('P01'), look: 'MILO', emo: 'sly'},
			// "Let's play Telephone!" hop off the couch, carry the lantern to the rug
			{t: T('P02') + 0.25, pos: [0.4, 0, 0.62], dur: 0.55, post: 'stand', y: 0},
			{t: T('P02') + 0.9, pos: [-0.05, 0, -0.22], look: 'TESSA', emo: 'grin'},
			{t: T('T02'), face: 'TESSA', look: 'TESSA'},
			{t: T('P03'), L: 'plead', R: 'lantern', emo: 'pout', lean: 0.12},
			{t: T('P03e') + 0.3, L: 'rest', lean: 0, emo: 'smile', look: 'SAM'},
			{t: T('T03') + 0.4, emo: 'grin', look: 'TESSA'},
			// set the lantern down in the middle, then skip to the first seat
			{t: T('T03') + 0.5, face: LAN_MID, post: 'crouch', dur: 0.5, R: {k: 'reach', at: [-0.13, 0.22, -0.43]}, look: LAN_MID},
			{t: T('T03') + 1.2, post: 'stand', R: 'rest', dur: 0.45},
			{t: T('T03') + 1.5, pos: S(0), face: C, look: 'SAM'},
			{t: tLine - 0.1, post: 'sit', dur: 0.9},
			{t: T('P04'), look: 'BEN', emo: 'smile'},
			{t: T('w:P04:whatever'), look: 'TESSA'},
			{t: T('w:P04:rule'), look: 'SAM'},
			{t: T('P05'), look: 'MILO', emo: 'smile'},
			{t: T('w:P05:not'), look: 'SAM', emo: 'creepy'},
			...w1.a,
			{t: T('P06e') + 0.8, look: 'SAM', emo: 'smile'},
			{t: T('S03') - 0.3, look: 'SAM.ear', emo: 'sly'},
			{t: T('B02') + 0.3, look: 'BEN', emo: 'calm'},
			{t: T('P07'), look: 'BEN', emo: 'pout', lean: 0.1, L: {k: 'reach', at: 'PIP.lap', open: 0.1}, R: {k: 'reach', at: 'PIP.lap', open: 0.1}},
			{t: T('P07e') + 0.4, L: 'lap', R: 'lap', lean: 0},
			{t: T('M05'), look: 'MILO'},
			{t: T('J03'), look: 'JADA', emo: 'pout'},
			{t: T('w:J03:sam') - 0.1, look: 'SAM', emo: 'sly'},
			{t: T('P08'), look: 'SAM', emo: 'sad', lean: 0.12},
			{t: tBlow + 0.2, look: C},
			// in the dark she's up, lantern in hand, two steps from you; a match, and there she is
			jump(tBlow + 2.4, PIP_REL, {post: 'stand', face: 'SAM', look: 'SAM', R: 'lantern', L: 'rest', lean: 0, emo: 'smile'}),
			{t: tRelight - 0.1, L: {k: 'reach', at: 'PIP.hand'}, dur: 0.3},
			{t: tRelight + 0.9, L: 'rest', emo: 'creepy', dur: 0.5},
		],
		SAM: [
			jump(0, S(1), {post: 'sit', face: C, look: [C[0], 0.7, C[2]], emo: 'terror', L: 'lap', R: 'lap'}),
			jump(tCO2, CO2.SAM, {post: 'stand', face: [-1.1, 1, 2.6], look: [-1.1, 1.2, 2.6], emo: 'terror', L: 'rest', R: 'rest'}),
			jump(tCO3, [2.08, 0, 3.12], {face: Math.PI, look: [1.8, 0.85, 2.6], emo: 'terror', hide: true}),
			jump(tCO5, S(1), {hide: false, post: 'sit', face: 'PIP', look: 'PIP', emo: 'terror'}),
			jump(tIn, BR.SAM, {post: 'stand', face: 'RAY', look: 'RAY', emo: 'calm', L: 'rest', R: 'rest'}),
			{t: T('T01'), look: 'TESSA', emo: 'smile'},
			{t: T('T01e') + 0.2, look: 'RAY', emo: 'calm'},
			{t: T('M01'), look: 'MILO', emo: 'smile'},
			{t: T('R03') + 0.6, look: 'RAY', emo: 'worried'},
			{t: T('#door_shut') + 0.6, look: DOOR_IN, emo: 'worried'},
			{t: T('#door_shut') + 1.5, R: {k: 'phone', at: [0.4, 0.3, -1.6]}, look: [0.4, 0.4, -1.4]},
			{t: T('J01'), look: 'JADA'},
			{t: T('B01'), look: 'BEN'},
			{t: T('M02'), look: 'MILO', emo: 'calm'},
			// the flash: Pip on the couch
			{t: tFlash + 0.12, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP'}, emo: 'shock', dur: 0.35},
			{t: T('M03') + 0.5, emo: 'worried'},
			{t: T('P02') + 1.0, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP.feet'}},
			{t: T('S01'), look: 'PIP', emo: 'smile'},
			{t: T('w:S01:nobody'), emo: 'worried'},
			{t: T('T03'), look: 'TESSA', emo: 'calm'},
			{t: T('T03') + 1.6, look: 'PIP'},
			...sitAt('SAM', 1, tLine + 0.1),
			{t: T('P04'), look: 'PIP', emo: 'worried'},
			...w1.b,
						{t: T('S02') - 0.05, look: 'PIP', emo: 'scared', dur: 0.45},
			{t: T('S03') - 0.75, look: C, dur: 0.35},
			...w2.a,
			{t: T('T04'), look: 'TESSA', emo: 'worried'},
			{t: T('B02'), look: 'BEN', emo: 'worried'},
			{t: T('P07'), look: 'PIP', emo: 'shock'},
			{t: T('M05'), look: 'MILO', emo: 'worried'},
			{t: T('T05'), look: 'TESSA'},
			{t: T('J03'), look: 'JADA', emo: 'worried'},
			{t: T('w:J03:sam'), emo: 'shock', R: 'rest'},
			// every flashlight swings to you
			{t: T('S04'), look: [C[0], 0.8, C[2]], emo: 'scared', L: 'brace', R: 'brace', lean: -0.1},
			{t: T('w:S04:passed'), look: 'JADA', L: 'rest', R: 'rest', lean: 0},
			{t: T('P08'), look: 'PIP', emo: 'worried'},
			{t: tBlow + 0.1, emo: 'terror', look: C},
			// the voice right behind your ear... you whip round
			{t: T('S05') + 0.2, emo: 'terror', look: [C[0] + 0.25, 0.72, C[2]]},
			{t: T('w:S05:real'), look: [C[0] + 0.6, 0.72, C[2] + 0.2], dur: 0.6},
			{t: T('S06') - 0.6, look: [1.6, 0.8, 1.1], face: [1.5, 0, 0.9], L: {k: 'reach', at: [1.0, 0.72, 0.5], open: 1}, dur: 0.3}, // turned before he shouts, a hand up toward the voice
			{t: tRelight + 0.2, look: 'PIP', face: C, L: 'rest', emo: 'shock', dur: 0.5},
		],
		TESSA: [
			jump(0, S(2), {post: 'sit', face: C, look: 'SAM', emo: 'worried'}),
			jump(tCO2, CO2.TESSA, {post: 'stand', face: [-1.1, 1, 2.6], look: [-1.1, 1.3, 2.6], emo: 'scared'}),
			{t: tCO2 + 0.85, look: 'SAM', emo: 'terror'},
			jump(tCO5, S(2), {post: 'sit', face: C, look: 'PIP', emo: 'terror', L: 'hug', R: 'hug'}),
			jump(tIn, BR.TESSA, {post: 'stand', face: 'RAY', look: 'RAY', emo: 'bored', L: 'cross', R: 'cross'}),
			{t: T('T01e') + 0.3, emo: 'bored'},
			{t: T('M01'), look: 'MILO', emo: 'pout'},
			{t: T('R03'), look: 'RAY'},
			{t: T('#door_shut') + 1.0, L: 'rest', R: {k: 'phone', at: [-0.2, 0.2, -1.4]}, look: [-0.2, 0.4, -1.4], emo: 'calm'},
			{t: T('J01'), look: 'JADA'},
			{t: T('M02'), look: 'MILO', emo: 'bored'},
			{t: tFlash + 0.12, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP'}, emo: 'shock', dur: 0.35},
			{t: T('P01') + 0.5, emo: 'worried'},
			{t: T('T02'), look: 'PIP', face: 'PIP', R: 'rest', L: 'cross', emo: 'pout'},
			{t: T('T02e') + 0.2, R: 'cross'},
			{t: T('T03'), L: 'rest', R: {k: 'point', at: [0.0, 0, -0.5]}, emo: 'bored'},
			{t: T('T03e') + 0.2, R: 'rest'},
			...sitAt('TESSA', 2, tLine + 0.3),
			{t: T('P04'), look: 'PIP'},
			{t: T('P06'), look: 'PIP', emo: 'worried'},
			...w2.b,
			...w3.a,
			{t: T('B02'), look: 'BEN', emo: 'worried'},
			{t: T('P07'), look: 'PIP', emo: 'shock'},
			{t: T('M05'), look: 'MILO'},
			{t: T('T05'), look: 'JADA', emo: 'focus'},
			{t: T('w:T05:changed'), look: 'MILO'},
			{t: T('J03'), look: 'JADA'},
			{t: T('#swing'), look: 'SAM', face: 'SAM', R: {k: 'phone', at: 'SAM'}, emo: 'angry', dur: 0.35},
			{t: T('P08'), look: 'PIP', emo: 'worried'},
			{t: tBlow + 0.15, emo: 'terror', look: [-3, 1.4, 1.3], R: 'hug', L: 'hug'},
			{t: tRelight + 0.3, look: 'PIP', emo: 'shock', R: {k: 'phone', at: 'PIP'}, L: 'rest'},
		],
		MILO: [
			jump(0, S(3), {post: 'sit', face: C, look: 'SAM', emo: 'worried'}),
			jump(tCO2, CO2.MILO, {post: 'stand', face: [-1.1, 1, 2.6], look: [-1.1, 1.3, 2.6], emo: 'scared'}),
			{t: tCO2 + 0.75, look: 'SAM', emo: 'terror'},
			jump(tCO5, S(3), {post: 'sit', face: C, look: 'PIP', emo: 'terror', L: 'hug', R: 'hug'}),
			jump(tIn, BR.MILO, {post: 'stand', face: 'RAY', look: 'RAY', emo: 'smile', L: 'rest', R: 'rest'}),
			// "what if it's a pizza guy?": a shrug, hands out at his sides (two fixed points had crossed his arms)
			{t: T('M01'), emo: 'grin', L: 'shrug', R: 'shrug'},
			{t: T('M01e') + 0.3, L: 'rest', R: 'rest'},
			{t: T('R03'), emo: 'pout'},
			{t: T('#door_shut') + 2.6, R: {k: 'phone', at: [-0.8, 0.5, -1.4]}, look: [-0.8, 0.5, -1.4], emo: 'calm'},
			{t: T('J01'), look: 'JADA'},
			// turns to her before he talks; the phone turns with him, lit toward the floor between them (a fixed point
			// behind him had twisted the arm out)
			{t: T('M02') - 0.35, face: 'TESSA', look: 'TESSA', emo: 'sly', R: {k: 'phone', at: [-0.32, 0.02, 0.3]}, dur: 0.4},
			{t: T('M02'), L: 'hips'}, // a hand on his hip: so we just sit in the dark...
			{t: T('w:M02:stare'), look: 'SAM'},
			{t: T('M02e'), L: 'rest'},
			{t: tFlash + 0.12, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP'}, emo: 'shock', lean: -0.12, dur: 0.3},
			{t: T('M03') + 0.1, pos: [-0.75, 0, 0.18], back: true, dur: 0.6, lean: 0},
			{t: T('P02') + 1.2, pos: BR.MILO, look: 'PIP'},
			{t: T('T02'), look: 'TESSA', emo: 'smile'},
			{t: T('P03'), look: 'PIP', emo: 'smile'},
			...sitAt('MILO', 3, tLine + 0.2),
			{t: T('P04'), look: 'PIP', emo: 'smile'},
			{t: T('P06'), look: 'PIP', emo: 'calm'},
			...w3.b,
			...w4.a,
			{t: T('B02'), look: 'BEN', emo: 'worried'},
			{t: T('P07'), look: 'PIP', emo: 'smile'},
			{t: T('M05'), look: 'PIP', emo: 'worried', L: {k: 'reach', at: [-0.9, 0.75, -0.1], open: 1}},
			{t: T('w:M05:how'), look: 'BEN'},
			{t: T('M05e'), L: 'rest'},
			{t: T('T05'), look: 'TESSA'},
			{t: T('J03'), look: 'JADA'},
			{t: T('#swing') + 0.1, look: 'SAM', face: 'SAM', R: {k: 'phone', at: 'SAM'}, emo: 'pout', dur: 0.35},
			{t: tBlow + 0.15, emo: 'terror', look: [-3, 1.4, 1.3], R: 'brace', L: 'brace'},
			{t: tRelight + 0.3, look: 'PIP', emo: 'shock', R: {k: 'phone', at: 'PIP'}, L: 'rest'},
		],
		JADA: [
			jump(0, S(4), {post: 'sit', face: C, look: 'SAM', emo: 'worried'}),
			jump(tCO2, CO2.JADA, {post: 'stand', face: [-1.1, 1, 2.6], look: [-1.1, 1.3, 2.6], emo: 'scared'}),
			{t: tCO2 + 0.95, look: 'SAM', emo: 'terror'},
			jump(tCO5, S(4), {post: 'sit', face: C, look: 'PIP', emo: 'terror', L: 'hug', R: 'hug'}),
			jump(tIn, BR.JADA, {post: 'stand', face: 'RAY', look: 'RAY', emo: 'focus', L: 'rest', R: 'rest'}),
			{t: T('M01'), look: 'MILO', emo: 'bored'},
			{t: T('R03'), look: 'RAY', emo: 'worried'},
			// her phone: 9%
			{t: T('#door_shut') + 1.8, R: {k: 'phone', at: [-1.2, 0.3, -1.4]}, look: 'JADA.hand', emo: 'worried'},
			{t: T('J01') - 0.35, look: 'SAM', dur: 0.32}, // up from the phone to Sam before she speaks (faces the lens)
			{t: T('B01'), look: 'BEN'},
			{t: T('M02'), look: 'MILO'},
			{t: tFlash + 0.12, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP'}, emo: 'shock', dur: 0.35},
			{t: T('P01') + 0.5, emo: 'worried'},
			{t: T('T02'), look: 'TESSA'},
			{t: T('P03'), look: 'PIP', emo: 'calm'},
			...sitAt('JADA', 4, tLine + 0.5),
			{t: T('P04'), look: 'PIP', emo: 'focus'},
			{t: T('P06'), look: 'PIP', emo: 'worried'},
			...w4.b,
			...w5.a,
			{t: T('B02'), look: 'BEN', emo: 'worried'},
			{t: T('P07'), look: 'PIP', emo: 'shock'},
			{t: T('M05'), look: 'MILO'},
			{t: T('T05'), look: 'TESSA'},
			{t: T('J03'), look: 'PIP', emo: 'focus'},
			{t: T('w:J03:sam') - 0.15, look: 'SAM', R: {k: 'point', at: 'SAM'}, emo: 'shock'},
			{t: T('#swing') + 0.15, R: {k: 'phone', at: 'SAM'}, face: 'SAM', dur: 0.35},
			{t: tBlow + 0.15, emo: 'terror', look: [-3, 1.4, 1.3], R: 'mouth', L: 'hug'},
			{t: tRelight + 0.3, look: 'PIP', emo: 'shock', R: {k: 'phone', at: 'PIP'}, L: 'rest'},
		],
		BEN: [
			jump(0, S(5), {post: 'sit', face: C, look: 'SAM', emo: 'worried'}),
			jump(tCO2, CO2.BEN, {post: 'stand', face: [-1.1, 1, 2.6], look: [-1.1, 1.3, 2.6], emo: 'scared'}),
			{t: tCO2 + 0.9, look: 'SAM', emo: 'terror'},
			jump(tCO5, S(5), {post: 'sit', face: C, look: 'PIP', emo: 'terror', L: 'hug', R: 'hug'}),
			jump(tIn, BR.BEN, {post: 'stand', face: 'RAY', look: 'RAY', emo: 'calm', L: 'rest', R: 'rest'}),
			{t: T('#door_shut') + 2.0, look: 'JADA'},
			// "Mine's dead." (holds up a dead phone)
			{t: T('B01') - 0.3, R: {k: 'phone', at: [-1.2, 1.3, -0.4]}, look: 'BEN.hand', emo: 'bored'},
			{t: T('B01e') + 0.6, R: 'rest', look: 'MILO'},
			{t: tFlash + 0.12, look: 'PIP', face: 'PIP', emo: 'shock', dur: 0.35},
			{t: T('P01') + 0.5, emo: 'worried'},
			{t: T('T02'), look: 'TESSA', emo: 'calm'},
			...sitAt('BEN', 5, tLine + 0.4),
			{t: T('P04'), look: 'PIP', emo: 'calm'},
			{t: T('P06'), look: 'PIP', emo: 'worried'},
			...w5.b,
			// out loud, unsure
			{t: T('B02'), look: 'TESSA', emo: 'worried', lean: 0.05},
			{t: T('w:B02:isn'), look: 'PIP'},
			{t: T('P07'), look: 'PIP', emo: 'shock'},
			{t: T('M05'), look: 'MILO', emo: 'worried'},
			{t: T('T05'), look: 'TESSA'},
			{t: T('J03'), look: 'JADA'},
			{t: T('#swing') + 0.2, look: 'SAM', emo: 'worried'},
			{t: tBlow + 0.15, emo: 'terror', look: [-3, 1.4, 1.3], R: 'hug', L: 'hug'},
			{t: tRelight + 0.3, look: 'PIP', emo: 'shock', L: 'rest', R: 'rest'},
		],
		RAY: [
			jump(0, [-1.1, 0, 4.5], {hide: true, face: Math.PI}),
			jump(tIn, RAY_AT, {hide: false, face: 'TESSA', look: 'TESSA', emo: 'focus', R: {k: 'hold', off: [0.02, 0.0, 0.05]}}),
			{t: T('w:R01:generator'), look: 'SAM'},
			{t: T('w:R01:gas') + 0.3, look: 'MILO'},
			{t: T('T01'), look: 'TESSA', emo: 'smile'},
			{t: T('R02'), look: 'SAM', emo: 'focus'},
			{t: T('w:R02:door'), look: 'TESSA', L: {k: 'point', at: 'TESSA'}, emo: 'angry'},
			{t: T('w:R02:key'), L: 'rest', look: 'JADA', emo: 'focus'},
			{t: T('w:R02:nobody'), look: 'SAM', emo: 'angry'},
			{t: T('M01'), look: 'MILO', emo: 'bored'},
			// heads for the door while Milo jokes: to the latch side, clear of where the door swings
			{t: T('M01') + 0.5, pos: RAY_LATCH, look: 'MILO'},
			{t: T('R03'), face: 'MILO', look: 'MILO', emo: 'bored', dur: 0.45},
			// "nobody delivers out here": turns, takes the knob and pulls the door open (the hand rides the knob)
			{t: tPull - 0.4, face: knobAt(0), look: knobAt(0), R: {k: 'grab', at: knobAt(0)}, dur: 0.35},
			...[0.11, 0.22, 0.32].map((dt): Key => ({t: tPull + dt - 0.11, R: {k: 'grab', at: knobAt(doorAng(tPull + dt))}, dur: 0.11})),
			// lets go once it swings, then round the open door and out (out by the time the door shuts)
			// the hand comes off the knob back toward him (out of the door's path), then down
			{t: tLet, R: {k: 'reach', at: [-0.5, 0.98, 2.12], open: 0.7}, face: [-1.1, 0, 4.2], look: [-1.1, 1.5, 3.8], dur: 0.14},
			{t: tLet + 0.14, R: 'rest', dur: 0.35},
			{t: tLet, pos: [-0.95, 0, 2.5], dur: 0.6},
			{t: tLet + 0.6, pos: DOOR_OUT, dur: 0.75},
			{t: T('#door_shut') + 0.8, hide: true},
		],
		PIPD: [jump(0, [-0.68, 0, -3.15], {hide: true, face: 0, y: 0.28, L: 'rest', R: 'rest', emo: 'calm'}), {t: tCO4, hide: false}, {t: tCO5, hide: true}],
		MOM: [jump(0, [0, 0, 40], {hide: true})],
	},
	lantern: [
		{t: 0, holder: null, pos: LAN_MID, on: 0.55},
		{t: tCO2, holder: null, pos: [0.95, 0, -0.1], on: 1},
		{t: tCO5, holder: 'PIP', side: -1, on: 1},
		{t: tTitle, holder: null, pos: [0, -20, 0], on: 0},
		{t: tFlash - 0.1, holder: 'PIP', side: -1, on: 1},
		{t: T('T03') + 0.95, holder: null, pos: [-0.13, 0, -0.43], on: 1},
		{t: tBlow + 0.25, on: 0, d: 0.25},
		{t: tBlow + 2.4, holder: 'PIP', side: -1, on: 0},
		{t: tRelight + 0.3, on: 1, d: 0.5},
	],
	nums: [
		{t: 0, k: 'fear', v: 0.5},
		{t: tCO2, k: 'frontShake', v: 1, d: 0.1},
		{t: tCO3 - 0.05, k: 'frontShake', v: 0, d: 0.05},
		{t: tCO3, k: 'seep', v: 0},
		{t: tCO3 + 0.6, k: 'seep', v: 1, d: 3},
		{t: tCO3 + 1.0, k: 'keyGlow', v: 1, d: 0.3},
		{t: tCO3 + 1.4, k: 'eye', v: 1, d: 0.25},
		{t: tCO4 - 0.05, k: 'eye', v: 0, d: 0.05},
		{t: tCO4 - 0.05, k: 'keyGlow', v: 0, d: 0.05},
		{t: tCO4 - 0.05, k: 'seep', v: 0, d: 0.05},
		{t: tTitle, k: 'fear', v: 0.1, d: 1},
		// Uncle Ray goes out the front door
		{t: tPull, k: 'door.front', v: 1.35, d: DOOR_D},
		{t: T('#door_shut') - 0.32, k: 'door.front', v: 0, d: 0.32},
		// phone lights come on one by one
		{t: T('#door_shut') + 1.45, k: 'phone.SAM', v: 1, d: 0.12},
		{t: T('#door_shut') + 1.0, k: 'phone.TESSA', v: 1, d: 0.12},
		{t: T('#door_shut') + 1.8, k: 'phone.JADA', v: 1, d: 0.12},
		{t: T('#door_shut') + 2.6, k: 'phone.MILO', v: 1, d: 0.12},
		{t: tFlash, k: 'fear', v: 0.35, d: 0.5},
		{t: tLine + 0.1, k: 'phone.SAM', v: 0, d: 0.1},
		{t: tLine + 0.3, k: 'phone.TESSA', v: 0, d: 0.1},
		{t: tLine + 0.5, k: 'phone.JADA', v: 0, d: 0.1},
		{t: tLine + 0.2, k: 'phone.MILO', v: 0, d: 0.1},
		{t: T('#swing') + 0.05, k: 'phone.TESSA', v: 1, d: 0.1},
		{t: T('#swing') + 0.15, k: 'phone.MILO', v: 1, d: 0.1},
		{t: T('#swing') + 0.2, k: 'phone.JADA', v: 1, d: 0.1},
		{t: T('P06'), k: 'fear', v: 0.45, d: 2},
		{t: T('#swing'), k: 'fear', v: 0.7, d: 0.5},
		// the gust: the west window slams open, the lantern and every phone die
		{t: tBlow + 0.08, k: 'westOpen', v: 1.75, d: 0.22},
		{t: tBlow + 0.3, k: 'phone.SAM', v: 0, d: 0.15},
		{t: tBlow + 0.35, k: 'phone.TESSA', v: 0, d: 0.15},
		{t: tBlow + 0.28, k: 'phone.JADA', v: 0, d: 0.15},
		{t: tBlow + 0.4, k: 'phone.MILO', v: 0, d: 0.15},
		{t: tBlow + 0.1, k: 'fear', v: 1, d: 0.3},
		{t: tBlow + 0.4, k: 'dark', v: 1, d: 0.3},
		{t: tRelight + 0.2, k: 'dark', v: 0, d: 0.6},
		{t: tRelight - 0.05, k: 'match', v: 1, d: 0.08},
		{t: tRelight + 1.0, k: 'match', v: 0, d: 0.3},
		{t: tRelight + 1.6, k: 'phone.TESSA', v: 1, d: 0.2},
		{t: tRelight + 1.9, k: 'phone.JADA', v: 1, d: 0.2},
		{t: tRelight + 2.1, k: 'phone.MILO', v: 1, d: 0.2},
		{t: tRelight + 1.0, k: 'fear', v: 0.75, d: 1},
	],
	startles: [
		{t: tCO2 + 0.4, k: 0.7},
		{t: T('#door_shut') - 0.02, k: 0.35},
		{t: tFlash + 0.1, k: 1},
		{t: T('#thunder1') + 0.05, k: 0.6},
		{t: tBlow + 0.08, k: 1},
		{t: T('S06') - 0.4, who: ['SAM'], k: 1},
		{t: T('S06'), who: ['TESSA', 'MILO', 'JADA', 'BEN'], k: 0.8},
		{t: tRelight + 0.05, k: 0.6},
	],
};
export const P1_TIMES = {tCO2, tCO3, tCO4, tCO5, tTitle, tIn, tLine, tCup, tBlow, tRelight, tFlash};
