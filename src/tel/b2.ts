import {V3} from '../sign/kit';
import {Key} from './rig';
import {T} from './plan';
import {PartData} from './data';
import {seat, ARC_C, LAN_MID, DOOR_IN} from './stage';
import {PIP_REL} from './b1';

// =====================================================================
// PART 2 "Sam Is Next": the new line (Tessa starts, Sam last), "Sam is next", the closet door swings open
// on its own (the rules are scratched inside), Pip goes to pee, then Sam's voice is OUTSIDE the front door.
// =====================================================================
const S = seat;
const C = ARC_C;
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
// the new line runs the other way round the arc: Tessa (5) -> Jada (4) -> Milo (3) -> Pip (2) -> Ben (1) -> Sam (0)
const tP2 = T('#part2');
const tRe = T('#reline');
const tSwing = T('#closet_swing');
const tSweep = T('#sweep');
const tLeave = T('#pip_leaves');
const tKnock = T('#knock1');
const tTurn = T('#turn');
const tCreep = T('#creep');
const tRattle = T('#rattle');
const tTap = T('#tap');
const FRONT: V3 = [-1.1, 1.2, 2.6];
const CLOSET: V3 = [2.38, 1.2, 2.2]; // the open closet door, rules side
const WESTWIN: V3 = [-3.2, 1.35, 1.25];
const READ_AT: V3 = [1.25, 0, 0.35]; // where Jada stands to read the rules
const DOOR_BACK: V3 = [-1.45, 0, 1.72]; // Tessa recoils from the front door
// whisper (same as Part 1: one cupped hand at the mouth, the listener frozen, facing front)
const whisper = (to: string, t0: number, t1: number, emo: Key['emo'] = 'worried'): Key[] => [
	{t: t0, face: to, lean: 0.5, L: {k: 'cup', at: to + '.ear'}, R: 'lap', look: to + '.ear', emo, dur: 0.4},
	{t: t1, face: C, lean: 0.05, L: 'lap', R: 'lap', look: C, dur: 0.45},
];
const listen = (t0: number, t1: number): Key[] => [
	{t: t0 + 0.15, look: [C[0], 0.75, C[2]], lean: 0.04, emo: 'scared', dur: 0.35},
	{t: t1 + 0.1, look: C, emo: 'worried', dur: 0.45},
];
const wT = [T('T07') - 0.25, T('T07e') + 0.2] as const;
const wJ = [T('J04') - 0.45, T('J04e') + 0.2] as const;
const wM = [T('M06') - 0.45, T('M06e') + 0.2] as const;
const wP = [T('P09') - 0.45, T('P09e') + 0.25] as const;
const wB = [T('B03') - 0.45, T('B03e') + 0.2] as const;
// when the knocking starts, everyone gets up and faces the front door
const upAtKnock = (dt: number, at?: V3): Key[] => [
	{t: tKnock + 0.05, look: FRONT, emo: 'shock', dur: 0.2},
	{t: tKnock + 0.45 + dt, post: 'stand', dur: 0.7, L: 'rest', R: 'rest'},
	...(at ? [{t: tKnock + 1.2 + dt, pos: at}] : []),
	{t: tKnock + 1.6 + dt, face: FRONT, look: FRONT, emo: 'scared'},
];
// everybody slowly turns to look at Sam (the one INSIDE)
const turnToSam = (dt: number): Key[] => [{t: tTurn + dt, look: 'SAM', face: 'SAM', emo: 'terror', dur: 1.1}];

export const P2: PartData = {
	keys: {
		PIP: [
			// she puts the lantern back down in the middle, then waits by the line
			{t: tP2 + 0.2, face: LAN_MID, post: 'crouch', dur: 0.5, R: {k: 'reach', at: [-0.13, 0.22, -0.43]}, look: LAN_MID},
			{t: tP2 + 0.9, post: 'stand', R: 'rest', L: 'rest', dur: 0.45, emo: 'smile'},
			{t: tP2 + 1.3, pos: [0.15, 0, -0.08], look: 'SAM'},
			{t: T('S07'), look: 'SAM', emo: 'smile'},
			{t: W('S07', 'tessa'), look: 'TESSA'},
			// Sam is almost straight behind her here: a fixed point where his head is (he is about to get up, and a
			// moving target right behind flipped her head turn from one side to the other)
			{t: W('S07', 'last'), look: [0.7, 0.87, 0.2], emo: 'sly'},
			// into Tessa's seat once she is past: a few steps back into it, still facing the circle (a short walk turned
			// her round and straight back again)
			{t: tRe - 0.1, look: 'TESSA', dur: 0.8}, // watching Tessa get up and go round
			{t: tRe + 0.45, pos: S(2), back: true, emo: 'smile'},
			{t: tRe + 1.35, face: C, post: 'sit', dur: 0.85},
			{t: tRe + 1.9, look: 'TESSA'},
			...listen(wM[0], wM[1]),
			// "Sam is next." (she changes it, smiling)
			...whisper('BEN', wP[0], wP[1], 'creepy'),
			{t: wP[1] + 0.5, look: 'SAM', emo: 'smile'},
			{t: T('T08'), look: 'TESSA', emo: 'calm'},
			// "Milo said it weird!" (points at Milo, whiny)
			{t: T('P10'), look: 'MILO', emo: 'pout', R: {k: 'point', at: 'MILO'}, lean: 0.1},
			{t: T('P10e') + 0.2, R: 'lap', lean: 0},
			{t: T('M07'), look: 'MILO', emo: 'pout'},
			{t: T('J05'), look: 'JADA', emo: 'calm'},
			{t: tSwing + 0.25, look: CLOSET, emo: 'calm', dur: 0.6},
			{t: T('J07'), look: CLOSET, emo: 'smile'},
			{t: T('B04'), look: 'BEN', emo: 'sly'},
			// "I have to pee." off to the bathroom, down the dark hall
			{t: T('P11'), look: 'TESSA', emo: 'pout'},
			{t: T('P11e') + 0.15, post: 'stand', dur: 0.7, L: 'rest', R: 'rest'},
			{t: tLeave + 0.05, pos: [0.8, 0, 0.7], emo: 'calm', look: [3.6, 1.0, 0.7]},
			{t: tLeave + 0.9, pos: [1.6, 0, 0.95]},
			{t: tLeave + 1.75, pos: [2.6, 0, 0.75]},
			{t: tLeave + 2.75, pos: [3.6, 0, 0.7]},
			{t: tLeave + 3.7, pos: [6.0, 0, 0.7]},
			{t: tLeave + 6.2, hide: true},
		],
		SAM: [
			// "Okay. Let's play again. This time, Tessa starts. I'll go last."
			{t: T('S07'), look: 'TESSA', emo: 'focus', R: {k: 'point', at: 'TESSA'}},
			{t: W('S07', 'last') - 0.1, R: 'lap', look: 'PIP', emo: 'angry'},
			{t: W('S07', 'see'), look: 'PIP', emo: 'focus'},
			{t: T('T06'), look: 'TESSA', emo: 'calm'},
			{t: tRe + 0.2, post: 'stand', dur: 0.6, L: 'rest', R: 'rest'},
			{t: tRe + 0.9, pos: S(0), look: 'BEN'},
			{t: tRe + 2.0, face: C, post: 'sit', dur: 0.85, look: 'TESSA'}, // after Ben has gone past in front of him
			{t: T('T07'), look: 'TESSA', emo: 'worried'},
			{t: T('P09'), look: 'PIP', emo: 'worried'},
			...listen(wB[0], wB[1]),
			// out loud: "Sam... is next?"
			{t: T('S08'), look: C, emo: 'scared', lean: 0.02},
			{t: T('T08'), look: 'TESSA', emo: 'worried'},
			{t: T('P10'), look: 'PIP', emo: 'angry'},
			{t: T('M07'), look: 'MILO', emo: 'worried'},
			{t: T('J05'), look: 'JADA', emo: 'focus'},
			{t: tSwing + 0.1, look: CLOSET, emo: 'shock', dur: 0.3},
			{t: T('J07') + 1, look: CLOSET, emo: 'scared'},
			{t: T('B04'), look: 'BEN', emo: 'worried'},
			{t: T('P11'), look: 'PIP', emo: 'worried'},
			{t: tLeave + 0.5, look: 'PIP'},
			...upAtKnock(0.1),
			// everyone turns to look at YOU
			{t: tTurn + 0.6, look: 'MILO', emo: 'shock'},
			{t: T('S10') + 1.5, look: 'TESSA', emo: 'terror'},
			{t: T('M09'), look: 'MILO', emo: 'terror'},
			// "I'm right HERE!" a step toward them, hands out
			{t: T('S11') - 0.2, pos: [0.62, 0, -0.18], look: 'MILO', L: 'plead', R: 'plead', emo: 'terror', lean: 0.1},
			{t: T('S11e') + 0.4, L: 'rest', R: 'rest', lean: 0},
			{t: T('T11'), look: 'TESSA', emo: 'worried'},
			{t: T('J08'), look: 'JADA'},
			{t: tCreep, look: 'TESSA'},
			{t: T('TA01'), look: FRONT, emo: 'scared'},
			{t: T('S12') + 0.3, look: FRONT, emo: 'shock'},
			{t: T('M10'), look: 'MILO', emo: 'terror'},
			{t: T('J09'), look: 'JADA', emo: 'scared'},
			{t: tRattle, look: FRONT, emo: 'terror', L: 'hug', R: 'hug'},
			{t: tTap + 0.2, look: WESTWIN, face: WESTWIN, L: 'rest', R: 'rest', emo: 'shock', dur: 0.4},
			{t: T('J10'), look: 'JADA', emo: 'scared'},
			{t: T('J10e') + 0.4, look: WESTWIN, emo: 'terror'},
		],
		TESSA: [
			{t: T('S07'), look: 'SAM', emo: 'bored', L: 'cross', R: {k: 'phone', at: [-0.2, 0.0, -0.4]}},
			// "Fine. New line." she takes the lead, gets up first
			{t: T('T06'), look: 'SAM', emo: 'angry'},
			// she gets up on her own line and goes once Ben is out of the way; she turns away from Sam first
			// (getting up facing him swung her head into his)
			{t: T('T06') + 0.55, face: [-0.3, 0, 0.08], dur: 0.5},
			{t: T('T06') + 0.8, post: 'stand', dur: 0.6, L: 'rest', R: 'rest'},
			{t: T('T06') + 1.4, pos: [-0.3, 0, 0.08], look: 'JADA'},
			{t: T('T06') + 1.83, pos: [-0.8, 0, -0.2]},
			{t: T('T06') + 2.65, pos: S(5)},
			{t: T('T06') + 3.43, face: C, post: 'sit', dur: 0.6},
			...whisper('JADA', wT[0], wT[1], 'focus'),
			{t: T('B03'), look: 'BEN', emo: 'worried'},
			{t: T('S08'), look: 'SAM', emo: 'shock'},
			// "That's not what I said."
			{t: T('T08'), look: 'SAM', emo: 'angry', lean: 0.12, L: {k: 'point', at: 'SAM'}},
			{t: W('T08', 'real'), look: 'PIP', L: 'lap'},
			{t: T('T08e') + 0.2, lean: 0},
			{t: T('P10'), look: 'PIP', emo: 'angry'},
			{t: T('M07'), look: 'MILO'},
			{t: T('J05'), look: 'JADA', emo: 'focus'},
			{t: tSwing + 0.1, look: CLOSET, emo: 'shock', dur: 0.3},
			// the torch swings onto the door
			{t: tSweep + 0.2, post: 'kneel', dur: 0.7, R: {k: 'phone', at: CLOSET}, look: CLOSET, emo: 'scared'},
			{t: T('M08'), look: 'MILO', emo: 'bored'},
			// "It's just old kid stuff."
			{t: T('T09'), look: 'JADA', emo: 'bored', L: {k: 'reach', at: [-0.9, 0.85, 0.0], open: 1}},
			{t: T('T09e'), L: 'rest'},
			{t: T('B04'), look: 'BEN', emo: 'worried'},
			{t: T('P11'), look: 'PIP'},
			// "Pip, take a flashlight—"
			{t: T('T10') - 0.2, look: 'PIP', R: {k: 'phone', at: 'PIP'}, emo: 'worried'},
			...upAtKnock(0, [-1.3, 0, -0.15]),
			{t: tKnock + 1.0, R: {k: 'phone', at: FRONT}},
			...turnToSam(0.15),
			// "Rule three. Never open the door for a voice from the game."
			{t: T('T11'), look: 'SAM', emo: 'focus', R: {k: 'phone', at: 'SAM.chest'}},
			{t: W('T11', 'door'), look: FRONT},
			{t: T('J08'), look: 'JADA', emo: 'worried'},
			// she creeps to the front door with the torch
			{t: tCreep, pos: [-1.62, 0, 0.45], look: FRONT, R: {k: 'phone', at: FRONT}, emo: 'scared'},
			{t: tCreep + 1.0, pos: [-1.62, 0, 1.85]},
			{t: tCreep + 2.4, pos: [DOOR_IN[0], 0, 2.02], face: FRONT},
			{t: T('TA01'), look: FRONT, lean: 0.08, emo: 'focus'},
			{t: T('TA01e') + 0.3, lean: 0.12, emo: 'scared'},
			// "One of you isn't real." she stumbles back
			{t: T('S12') + 0.15, pos: DOOR_BACK, back: true, lean: -0.1, emo: 'terror', dur: 0.8},
			{t: T('M10'), look: 'MILO', lean: 0},
			{t: T('J09'), look: 'JADA'},
			{t: tRattle + 0.1, look: FRONT, emo: 'terror', R: {k: 'phone', at: FRONT}},
			{t: tTap + 0.3, look: WESTWIN, face: WESTWIN, R: {k: 'phone', at: WESTWIN}, dur: 0.4, emo: 'shock'},
		],
				MILO: [
			{t: tP2 + 1.0, face: C, dur: 0.8},
			{t: T('S07'), look: 'SAM', emo: 'calm'},
			{t: T('T06'), look: 'TESSA', emo: 'smile'},
			{t: tRe + 0.4, look: 'TESSA'},
			{t: tRe + 1.6, look: 'BEN'},
			{t: T('T07'), look: 'TESSA', emo: 'calm'},
			...listen(wJ[0], wJ[1]),
			...whisper('PIP', wM[0], wM[1], 'smile'),
			{t: T('S08'), look: 'SAM', emo: 'worried'},
			{t: T('T08'), look: 'TESSA', emo: 'worried'},
			{t: T('P10'), look: 'PIP', emo: 'shock'},
			// "I did NOT! I said it exactly!" (up on his knees)
			{t: T('M07') - 0.15, post: 'kneel', dur: 0.4, look: 'PIP', emo: 'angry', L: {k: 'point', at: 'PIP'}},
			{t: T('M07e') + 0.3, post: 'sit', dur: 0.6, L: 'lap'},
			{t: T('J05'), look: 'JADA', emo: 'worried'},
			{t: tSwing + 0.12, look: CLOSET, emo: 'shock', dur: 0.3},
			{t: tSweep + 0.3, R: {k: 'phone', at: CLOSET}, emo: 'scared'},
			// "Okay, that's not creepy at all."
			{t: T('M08'), look: 'TESSA', emo: 'sly', L: {k: 'reach', at: [-0.95, 0.9, 0.2], open: 1}},
			{t: T('M08e'), L: 'lap', look: CLOSET},
			{t: T('T09'), look: 'TESSA', emo: 'worried'},
			{t: T('B04'), look: 'BEN', emo: 'scared'},
			{t: T('P11'), look: 'PIP', emo: 'worried'},
			{t: tLeave + 0.5, look: 'PIP'},
			...upAtKnock(0.25),
			{t: tKnock + 1.2, R: {k: 'phone', at: FRONT}},
			...turnToSam(0.3),
			// "Sam... why are you outside?" (backs away from Sam)
			{t: T('M09') - 0.2, pos: [-0.75, 0, 0.62], back: true, look: 'SAM', emo: 'terror', R: 'hug', L: 'hug'},
			{t: T('T11'), look: 'TESSA', emo: 'scared'},
			{t: T('J08'), look: 'SAM'},
			{t: tCreep + 0.5, look: 'TESSA'},
			{t: T('S12') + 0.3, look: FRONT, emo: 'shock'},
			// "How does it know that?!"
			{t: T('M10'), look: 'SAM', emo: 'terror', L: 'plead', R: 'plead'},
			{t: T('M10e') + 0.3, L: 'hug', R: 'hug'},
			{t: T('J09'), look: 'JADA'},
			{t: tRattle, look: FRONT, emo: 'terror'},
			{t: tTap + 0.25, look: WESTWIN, face: WESTWIN, dur: 0.4, emo: 'shock'},
		],
				JADA: [
			{t: tP2 + 1.1, face: C, dur: 0.8},
			{t: T('S07'), look: 'SAM', emo: 'focus'},
			{t: T('T06'), look: 'TESSA', emo: 'calm'},
			{t: tRe + 0.4, look: 'TESSA'},
			{t: tRe + 1.8, look: 'TESSA'},
			...listen(wT[0], wT[1]),
			...whisper('MILO', wJ[0], wJ[1], 'focus'),
			{t: T('S08'), look: 'SAM', emo: 'worried'},
			{t: T('T08'), look: 'TESSA'},
			{t: T('P10'), look: 'PIP', emo: 'pout'},
			{t: T('M07'), look: 'MILO', emo: 'worried'},
			// "Hold on. Last time it changed right after—"
			{t: T('J05'), look: [C[0], 0.6, C[2]], emo: 'focus', R: {k: 'raise', off: [0, -0.25, 0]}},
			{t: tSwing + 0.05, look: CLOSET, emo: 'shock', R: 'lap', dur: 0.25},
			// "Guys... look at the closet door." she gets up and goes closer with her phone
			{t: T('J06') + 0.3, post: 'stand', dur: 0.7, L: 'rest'},
			{t: T('J06') + 1.0, pos: [0.0, 0, -0.1], look: CLOSET, R: {k: 'phone', at: CLOSET}, emo: 'scared'},
			// round the open end of the circle and behind Sam (straight across went right through Ben)
			{t: T('J06') + 2.0, pos: [0.36, 0, -0.82]},
			{t: T('J06') + 3.0, pos: [1.42, 0, -0.74]},
			{t: T('J06') + 4.0, pos: READ_AT, face: CLOSET},
			// reading the rules (her eyes follow the lines)
			{t: T('J07'), look: [CLOSET[0], 1.65, CLOSET[2]], emo: 'focus'},
			{t: W('J07', 'learns'), look: [CLOSET[0], 1.3, CLOSET[2]]},
			{t: W('J07', 'never', 1), look: [CLOSET[0], 0.95, CLOSET[2]], emo: 'scared'},
			{t: T('M08'), look: 'MILO'},
			{t: T('T09'), look: 'TESSA', emo: 'worried'},
			{t: T('B04'), look: [CLOSET[0], 0.4, CLOSET[2]], emo: 'scared', R: {k: 'phone', at: [CLOSET[0], 0.3, CLOSET[2]]}},
			{t: T('P11'), look: 'PIP'},
			{t: tLeave + 0.6, look: 'PIP', R: 'rest', face: 'PIP', dur: 0.6},
			{t: tKnock + 0.1, look: FRONT, face: FRONT, emo: 'shock', dur: 0.4},
			{t: tKnock + 1.4, R: {k: 'phone', at: FRONT}},
			...turnToSam(0.05),
			{t: T('S10') + 1, pos: [1.5, 0, 0.75], back: true},
			{t: T('S11'), look: 'SAM', emo: 'terror'},
			// "But which one is from the game?"
			{t: T('J08'), look: 'SAM', emo: 'worried', L: {k: 'reach', at: [1.0, 1.0, 0.1], open: 1}},
			{t: W('J08', 'game'), look: FRONT, L: 'rest'},
			{t: tCreep + 0.4, look: 'TESSA'},
			{t: T('S12') + 0.3, look: FRONT, emo: 'shock'},
			// "It heard us. It's been listening the whole time."
			{t: T('J09'), look: 'MILO', emo: 'terror'},
			{t: W('J09', 'listening'), look: FRONT},
			{t: tRattle, look: FRONT, emo: 'terror'},
			{t: tTap + 0.15, look: WESTWIN, face: WESTWIN, R: {k: 'phone', at: WESTWIN}, dur: 0.4, emo: 'shock'},
			// "That hand is way too small to be Sam's."
			{t: T('J10'), look: WESTWIN, emo: 'terror'},
		],
		BEN: [
			{t: T('S07'), look: 'SAM', emo: 'calm'},
			{t: T('T06'), look: 'TESSA'},
			// from the far end of the arc to Sam's old seat, through the middle
						// round the far side of the lantern, so he never squeezes past Tessa
			{t: T('T06') + 0.15, post: 'stand', dur: 0.6, L: 'rest', R: 'rest'},
			{t: T('T06') + 0.75, pos: [-0.85, 0, -0.72], look: 'SAM'},
			{t: T('T06') + 1.6, pos: [0.3, 0, -0.72]},
			{t: T('T06') + 3.0, pos: S(1)},
			{t: T('T06') + 4.25, face: C, post: 'sit', dur: 0.85},
			{t: T('T07'), look: 'TESSA', emo: 'calm'},
			...listen(wP[0], wP[1]),
			// "Sam... is next." (he isn't sure what he heard)
			...whisper('SAM', wB[0], wB[1], 'worried'),
			{t: T('S08'), look: 'SAM', emo: 'worried'},
			{t: T('T08'), look: 'TESSA'},
			{t: T('P10'), look: 'PIP'},
			{t: T('M07'), look: 'MILO'},
			{t: T('J05'), look: 'JADA'},
			{t: tSwing + 0.15, look: CLOSET, emo: 'shock', dur: 0.3},
			{t: T('J07'), look: CLOSET, emo: 'scared'},
			{t: T('T09'), look: 'TESSA', emo: 'worried'},
			// "Then why is it scratched from the inside?"
			{t: T('B04'), look: CLOSET, emo: 'scared', R: {k: 'point', at: [CLOSET[0], 0.35, CLOSET[2]]}},
			{t: T('B04e') + 0.3, R: 'lap', look: 'TESSA'},
			{t: T('P11'), look: 'PIP', emo: 'worried'},
			{t: tLeave + 0.4, look: 'PIP'},
			...upAtKnock(0.2),
			...turnToSam(0.2),
			{t: T('S10') + 0.5, pos: [0.3, 0, 0.5], back: true, look: 'SAM', emo: 'terror'},
			{t: T('T11'), look: 'TESSA'},
			{t: T('J08'), look: 'JADA'},
			{t: tCreep + 0.6, look: 'TESSA'},
			{t: T('S12') + 0.3, look: FRONT, emo: 'shock'},
			{t: T('M10'), look: 'MILO', emo: 'terror'},
			{t: tRattle, look: FRONT, emo: 'terror', L: 'hug', R: 'hug'},
			{t: tTap + 0.3, look: WESTWIN, face: WESTWIN, dur: 0.4, emo: 'shock', L: 'rest', R: 'rest'},
		],
	},
	lantern: [
		{t: tP2 + 0.55, holder: null, pos: [-0.13, 0, -0.43], on: 1},
	],
	nums: [
		{t: tP2, k: 'fear', v: 0.45, d: 2},
		{t: T('P09'), k: 'fear', v: 0.6, d: 0.5},
		// phones away for the new line
						{t: T('T06') + 0.35, k: 'phone.TESSA', v: 0, d: 0.1},
		{t: tRe, k: 'phone.JADA', v: 0, d: 0.1},
		{t: tRe, k: 'phone.MILO', v: 0, d: 0.1},
		// the closet door creaks open by itself
		{t: tSwing + 0.05, k: 'door.closet', v: 1.35, d: 1.7},
		{t: tSwing, k: 'fear', v: 0.8, d: 0.3},
		{t: tSweep + 0.2, k: 'phone.TESSA', v: 1, d: 0.15},
		{t: tSweep + 0.3, k: 'phone.MILO', v: 1, d: 0.15},
		{t: T('J06') + 0.9, k: 'phone.JADA', v: 1, d: 0.15},
		{t: T('M08'), k: 'fear', v: 0.55, d: 2},
		{t: T('B04'), k: 'fear', v: 0.7, d: 1},
		// knock knock knock
		{t: tKnock + 0.02, k: 'frontShake', v: 0.6, d: 0.05},
		{t: tKnock + 0.3, k: 'frontShake', v: 0, d: 0.2},
		{t: tKnock + 0.7, k: 'frontShake', v: 0.6, d: 0.05},
		{t: tKnock + 1.0, k: 'frontShake', v: 0, d: 0.2},
		{t: tKnock + 1.4, k: 'frontShake', v: 0.7, d: 0.05},
		{t: tKnock + 1.75, k: 'frontShake', v: 0, d: 0.2},
		{t: tKnock, k: 'fear', v: 0.9, d: 0.3},
		{t: T('S09') + 0.1, k: 'frontShake', v: 0.35, d: 0.1},
		{t: T('S09e'), k: 'frontShake', v: 0, d: 0.3},
		{t: tTurn, k: 'fear', v: 1, d: 1},
		{t: T('S12'), k: 'frontShake', v: 0.25, d: 0.1},
		{t: T('S12e'), k: 'frontShake', v: 0, d: 0.3},
		// the knob rattles like crazy
		{t: tRattle + 0.05, k: 'frontShake', v: 1, d: 0.1},
		{t: T('S13e') + 0.2, k: 'frontShake', v: 0, d: 0.4},
		{t: tRattle, k: 'danger', v: 0.5, d: 0.4},
		{t: T('S13e') + 0.5, k: 'danger', v: 0, d: 1.5},
		// a small wet hand taps the west window
		{t: tTap + 0.25, k: 'winHand', v: 1, d: 0.12},
		{t: T('#chose2 e') + 0.1, k: 'winHand', v: 0, d: 0.3},
		{t: T('#chose2'), k: 'fear', v: 0.7, d: 1.5},
	],
	startles: [
		{t: tSwing + 0.08, k: 0.9},
		{t: tKnock + 0.05, k: 0.85},
		{t: tKnock + 0.72, k: 0.3},
		{t: tKnock + 1.42, k: 0.3},
		{t: T('S11') + 0.1, who: ['TESSA', 'MILO', 'JADA', 'BEN'], k: 0.5},
		{t: T('S12') + 0.1, who: ['TESSA'], k: 1},
		{t: T('S12') + 0.15, who: ['SAM', 'MILO', 'JADA', 'BEN'], k: 0.6},
		{t: tRattle + 0.08, k: 0.9},
		{t: T('S13') + 0.05, k: 1},
		{t: tTap + 0.27, k: 0.8},
	],
};
export const _p2 = {PIP_REL};
