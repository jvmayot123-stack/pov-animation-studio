import {V3} from '../sign/kit';
import {T} from './plan';
import {PartData, jump} from './data';
import {PHOTO74} from './stage';

// =====================================================================
// PART 5 "There's No Pip": Jada's phone (2%), Uncle Ray on speaker. "Say every name." ...and Pip.
// "Sam... there's no Pip." The window where she stood is empty. The girl in the old photo, 1974. The phone dies.
// The lantern light grows behind them: Pip, right there. "Obviously." (in Tessa's voice). The lantern goes out:
// in each lightning flash she is closer (far - halfway - right in front of Sam), Milo's voice under the floor,
// the frames crash, Tessa's voice from the hallway. They hide behind the couch; she counts them down. Sam peeks:
// nothing. He turns: the lantern flares on beside him. "One more game. Or I pick who's next."
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const tP5 = T('#part5');
const tDial = T('#dial');
const tStatic = T('#static');
const tDies = T('#phone_dies');
const tGrow = T('#lantern_grows');
const tOut = T('#chase_out');
const F1 = 554.978; // the lightning (plan flashes)
const F2 = 556.278;
const F3 = 564.466;
const FP = 586.343;
const tCrash = T('#chase_crash');
const tHide = T('#hide');
const tSteps = T('#count_steps');
const tPeek = T('#peek');
const tFlare = T('#flare');
const tCh5 = T('#choice5');
const tChose5 = T('#chose5');

// Pip at the lake window (where Part 4 left her), and the window itself
const PW: V3 = [-0.4, 0, -2.02];
const PW_LOOK: V3 = [-0.4, 1.0, -2.05];
// the huddle in front of the couch: a shallow arc facing the lake (west to east: Ben, Jada, Sam, Tessa). Jada's
// phone, on speaker, held out flat between her and Sam; the others crowd in toward it
const H_B: V3 = [-0.66, 0, 0.3];
const H_J: V3 = [-0.22, 0, 0.14];
const H_S: V3 = [0.22, 0, 0.12];
const H_T: V3 = [0.66, 0, 0.3];
const PHONE: V3 = [0.0, 0.86, -0.16]; // the phone in Jada's hand, where they all lean in to
const PHONE_DOWN: V3 = [0.02, 0.0, -0.3]; // its back to the floor: screen up, speaker up
const FACE_IN: V3 = [0.0, 0, -0.9]; // the arc faces this
const PHOTO: V3 = [PHOTO74[0], PHOTO74[1] - 0.04, PHOTO74[2]];
const WALL_L: V3 = [-0.6, 1.3, 2.45];
const WALL_R: V3 = [1.3, 1.3, 2.45];
// the lantern grows behind them: Pip, an arm's length back
const P_GROW: V3 = [0.0, 0, -0.78];
const P_NEAR: V3 = [0.02, 0, -0.5];
// backed off from her (after "who are you?")
const B_B: V3 = [-0.62, 0, 0.56];
const B_J: V3 = [-0.18, 0, 0.56];
const B_S: V3 = [0.26, 0, 0.56];
const B_T: V3 = [0.7, 0, 0.56];
// in the dark they back up against the couch: one line along its front (west to east: Ben, Jada, Sam, Tessa)
const C_B: V3 = [-0.62, 0, 0.56];
const C_J: V3 = [-0.18, 0, 0.56];
const C_S: V3 = [0.26, 0, 0.56];
const C_T: V3 = [0.7, 0, 0.56];
// Pip in each flash: far - halfway - right in front of Sam
const PF1: V3 = [-0.4, 0, -1.6];
const PF2: V3 = [0.12, 0, -0.5];
const PF3: V3 = [0.26, 0, 0.11];
const HALL: V3 = [3.2, 1.2, 0.7]; // the dark hallway (Tessa's voice)
// behind the couch (between its back and the south wall), round its east end (past the side table); Tessa is in
// first, at the far (west) end; Ben, last in, nearest the gap's mouth
const EAST_A: V3 = [1.62, 0, 0.72];
const EAST_A2: V3 = [1.95, 0, 1.05];
const EAST_B2: V3 = [1.95, 0, 1.68];
const EAST_B: V3 = [1.62, 0, 2.06];
const HD_T: V3 = [-1.05, 0, 2.08];
const HD_S: V3 = [-0.6, 0, 2.08];
const HD_J: V3 = [-0.15, 0, 2.08];
const HD_B: V3 = [0.3, 0, 2.08];
// when the lantern flares she is standing on the couch seat right behind him, leaning over its back
const P_FLARE: V3 = [-0.6, 0, 1.3];
const P_FLARE_Y = 0.53;
const OVER: V3 = [-0.3, 0.75, -0.9]; // what Sam sees over the back of the couch: the dark room
// Pip's count: slow steps across the room toward the couch
const PC0: V3 = [-0.45, 0, -1.7];
const PC1: V3 = [0.15, 0, -0.75];
const PC2: V3 = [0.95, 0, 0.05];
const PC3: V3 = [1.62, 0, 0.6];
const COUCH_TOP: V3 = [-0.2, 0.95, 1.5];

// a run along a list of points (one key per leg, each leg starting as the last one ends)
const runVia = (t0: number, pts: V3[], from: V3, v = 2.6, extra: Partial<import('./rig').Key> = {}) => {
	const out: import('./rig').Key[] = [];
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
const rT = runVia(tHide - 0.38, [EAST_A, EAST_A2, EAST_B2, EAST_B, HD_T], C_T);
const rS = runVia(tHide + 0.04, [EAST_A, EAST_A2, EAST_B2, EAST_B, HD_S], C_S);
const rJ = runVia(tHide + 0.46, [EAST_A, EAST_A2, EAST_B2, EAST_B, HD_J], C_J);
const rB = runVia(tHide + 0.88, [EAST_A, EAST_A2, EAST_B2, EAST_B, HD_B], C_B);
// down behind the couch, backs to the wall, facing the back of the couch (so a lens over the couch sees their faces)
// (turn to face the wall first, then down: getting down, the head goes well forward)
const down = (t: number, extra: Partial<import('./rig').Key> = {}): import('./rig').Key[] => [
	{t, face: Math.PI, dur: 0.4, look: null, emo: extra.emo},
	{t: t + 0.32, post: 'sit', dur: 0.85, lean: 0.04, ...extra},
];

const KEYS5: PartData['keys'] = {
	SAM: [
		// (cut in) in the huddle, his own phone in his hand: dead
		jump(tP5, H_S, {face: FACE_IN, look: 'PIP', emo: 'terror', L: 'rest', R: 'phone', lean: 0, post: 'stand', y: 0}),
		{t: tP5 + 1.0, look: 'SAM.hand', emo: 'scared', dur: 0.4},
		// "Jada, your phone. Now."
		{t: T('S28') - 0.3, look: 'JADA', R: 'rest', emo: 'angry', dur: 0.45},
		{t: T('J14') + 0.15, look: 'JADA.hand', emo: 'worried', dur: 0.4},
		// it rings... Ray picks up
		{t: tDial + 0.4, face: [-0.1, 0, -0.9], look: PHONE, lean: 0.14, emo: 'focus', dur: 0.5},
		{t: W('R04', 'kiddo') + 0.2, emo: 'relief', dur: 0.4},
		{t: W('R04', 'flooded') + 0.1, emo: 'worried', dur: 0.4},
		// "No. Milo's gone. We played Telephone and something-"
		{t: T('S29') - 0.25, lean: 0.2, emo: 'scared', L: 'plead', dur: 0.4},
		{t: W('S29', 'something') + 0.5, L: 'rest', dur: 0.5},
		{t: W('R05', 'what') + 0.05, lean: 0.08, emo: 'shock', dur: 0.25},
		{t: W('R05', 'listen') - 0.1, emo: 'worried', dur: 0.4},
		// "Tessa... Jada... Ben... and Pip." his eyes go round them, then across the room to her
		{t: T('S30') - 0.2, look: 'TESSA', lean: 0.04, emo: 'focus', dur: 0.35},
		{t: W('S30', 'Jada') - 0.22, look: 'JADA', dur: 0.35},
		{t: W('S30', 'Ben') - 0.24, look: 'BEN', dur: 0.35},
		{t: W('S30', 'and') - 0.22, look: 'PIP', emo: 'scared', dur: 0.45},
		// static... "Sam... there's no Pip."
		{t: tStatic + 0.3, look: PHONE, emo: 'worried', dur: 0.5},
		{t: W('R06', 'Sam') + 0.1, emo: 'scared', dur: 0.3},
		{t: W('R06', 'no') + 0.05, look: PW_LOOK, emo: 'terror', dur: 0.45},
		// "What? Little Pip. Our cousin. She's seven."
		{t: T('S31') - 0.1, look: PHONE, lean: 0.18, emo: 'scared', L: 'plead', dur: 0.35},
		{t: W('S31', 'seven') + 0.4, L: 'rest', dur: 0.5},
		// "I dropped off FIVE kids. You, Tessa, Milo, Jada and Ben."
		{t: W('R07', 'five') + 0.1, emo: 'shock', lean: 0.06, dur: 0.3},
		{t: W('R07', 'Tessa') - 0.1, look: 'TESSA', dur: 0.35},
		{t: W('R07', 'Jada') - 0.1, look: 'JADA', dur: 0.35},
		{t: W('R07', 'Ben') - 0.1, look: 'BEN', dur: 0.35},
		{t: W('R07', 'There') - 0.05, look: PHONE, emo: 'terror', dur: 0.4},
		// "The girl in the old photo on the wall..." they turn round to it
		{t: W('R07', 'old') - 0.3, face: PHOTO, look: null, lean: 0, dur: 1.0, emo: 'terror'},
		{t: W('R07', 'old') - 0.3 + 0.6, look: PHOTO, dur: 0.45},
		// "Get away from her." eyes all over the dark
		{t: W('R07', 'Get') + 0.1, look: WALL_L, emo: 'terror', dur: 0.45},
		{t: W('R07', 'whisper') - 0.1, look: WALL_R, dur: 0.5},
		{t: tDies + 0.1, look: 'JADA.hand', emo: 'scared', dur: 0.35},
		{t: T('S32') - 0.3, look: PHOTO, emo: 'worried', dur: 0.5},
		{t: T('J15') + 0.3, look: 'JADA', dur: 0.5},
		{t: W('J15', 'Pip', 1) - 0.2, look: PHOTO, emo: 'scared', dur: 0.5},
		// warm light grows on the wall in front of them... they turn round: Pip
		{t: tGrow + 0.9, emo: 'terror', dur: 0.3},
		{t: tGrow + 1.15, face: 'PIP', look: 'PIP', dur: 0.95},
		{t: T('T21') + 0.25, pos: B_S, back: true, dur: 0.9},
		{t: W('T01@pipvoice', 'Obviously') + 0.15, emo: 'shock', dur: 0.2},
		// the lantern goes out. Back against the couch
		{t: tOut + 0.15, face: P_NEAR, look: [0.02, 1.0, -0.5], lean: -0.06, dur: 0.4, emo: 'terror'},
		{t: tOut + 1.2, face: [0.26, 0, -1.0], look: PF1, dur: 0.5},
		{t: F2 + 0.25, look: PF2, dur: 0.3},
		// Milo's voice, under the boards
		{t: T('M15') + 0.2, look: [0.26, 0, 0.2], emo: 'terror', dur: 0.5},
		// the frames crash behind them
		{t: tCrash + 0.08, look: COUCH_TOP, emo: 'shock', dur: 0.3},
		// "Sam! Over here!" - Tessa's voice, from the hallway (the real Tessa is holding his hand)
		{t: T('T22') + 0.05, look: HALL, emo: 'terror', dur: 0.35},
		// he turns back: she's right in front of him
		{t: F3 - 0.36, look: 'PIP', dur: 0.3},
		{t: F3 + 0.05, emo: 'terror', lean: -0.08, dur: 0.15},
		{t: F3 + 1.0, lean: 0, dur: 0.4},
		// round the end of the couch and down behind it
		...rS.keys.map((k, i) => (i === 0 ? {...k, look: null} : k)),
		...down(rS.end + 0.05, {look: [-0.6, 0.85, 1.55], emo: 'terror', L: 'rest', R: 'rest'}),
		{t: Math.max(T('TA02') + 0.2, rS.end + 1.25), look: 'TESSA', dur: 0.4},
		{t: T('P19') + 0.3, look: [-0.4, 1.1, 1.2], emo: 'terror', dur: 0.5},
		{t: W('P19', 'breathing') + 0.3, L: 'mouth', dur: 0.35},
		{t: W('P20', 'five', 1) + 0.25, look: 'JADA', emo: 'scared', dur: 0.5},
		// he peeks over the back of the couch: nothing
		{t: tPeek + 0.05, L: 'rest', dur: 0.4},
		{t: tPeek + 0.1, face: Math.PI, dur: 0.45, look: COUCH_TOP},
		{t: tPeek + 0.3, post: 'stand', dur: 1.0, lean: 0.12, look: OVER, emo: 'scared'},
		{t: FP + 0.3, look: [-1.4, 0.7, -0.4], dur: 0.6},
		{t: FP + 1.0, look: [0.8, 0.7, -0.6], dur: 0.6},
		// back down onto his knees behind the couch, a breath... then the light, right in front of him
		{t: tFlare - 1.25, post: 'kneel', dur: 0.8, lean: 0.0, look: [-0.6, 0.5, 1.7], emo: 'relief'},
		{t: tFlare + 0.02, look: 'PIP', emo: 'terror', lean: -0.1, dur: 0.2},
		{t: T('P21e') + 0.2, emo: 'scared'},
		// "You chose: PLAY ONE LAST GAME"
		{t: tChose5 + 0.2, emo: 'angry', dur: 0.6},
	],
	TESSA: [
		jump(tP5, H_T, {face: FACE_IN, look: 'PIP', emo: 'scared', L: 'hug', R: {k: 'phone', at: PW_LOOK}, lean: 0, post: 'stand', y: 0}),
		{t: T('S28') + 0.2, look: 'SAM', R: {k: 'phone', at: [0.4, 0.0, -0.3]}, dur: 0.6},
		{t: tDial + 0.6, look: PHONE, emo: 'worried', dur: 0.5},
		{t: W('R05', 'what') + 0.1, look: 'SAM', emo: 'scared', dur: 0.35},
		{t: W('R05', 'Who') + 0.1, look: PHONE, dur: 0.4},
		{t: W('S30', 'Tessa') + 0.1, look: 'SAM', dur: 0.35},
		{t: W('S30', 'Pip') + 0.05, look: 'PIP', emo: 'scared', dur: 0.45},
		{t: tStatic + 0.4, look: PHONE, dur: 0.5},
		// "...there's no Pip." the torch swings to the window: empty
		{t: W('R06', 'Pip') + 0.15, R: {k: 'phone', at: PW_LOOK}, look: PW_LOOK, emo: 'terror', dur: 0.55},
		{t: T('S31') + 0.6, look: 'SAM', dur: 0.4},
		{t: W('R07', 'Tessa') - 0.05, look: PHONE, emo: 'shock', dur: 0.35},
		{t: W('R07', 'Milo') + 0.1, emo: 'sad', dur: 0.4},
		{t: W('R07', 'There') + 0.1, look: 'SAM', emo: 'terror', R: {k: 'phone', at: [0.95, 0.0, -0.2]}, dur: 0.5},
		// "...the old photo on the wall" the torch finds it
		{t: W('R07', 'old') - 0.2, face: PHOTO, look: null, R: {k: 'phone', at: [PHOTO[0], PHOTO[1] - 0.15, PHOTO[2]]}, dur: 1.0},
		{t: W('R07', 'old') - 0.2 + 0.6, look: PHOTO, dur: 0.45},
		{t: W('R07', 'Get') + 0.2, look: WALL_R, emo: 'terror', dur: 0.45},
		{t: W('R07', 'whisper') + 0.1, look: PHOTO, dur: 0.5},
		{t: T('J15') + 0.6, look: 'JADA', emo: 'scared', dur: 0.5},
		{t: W('J15', 'Pip', 1) - 0.1, look: PHOTO, dur: 0.5},
		// light behind them
		{t: tGrow + 1.0, emo: 'terror', dur: 0.3},
		{t: tGrow + 1.3, face: 'PIP', look: 'PIP', R: {k: 'phone', at: [0.0, 0.5, -0.7]}, dur: 0.9},
		// "Pip... who are you?" backing away
		{t: T('T21') - 0.05, pos: B_T, back: true, dur: 1.2, emo: 'terror', L: 'hug'},
		{t: W('T01@pipvoice', 'Obviously') + 0.1, emo: 'shock', dur: 0.2},
		// the torch dies with the lantern
		{t: tOut + 0.25, face: P_NEAR, look: [0.02, 1.0, -0.5], lean: -0.05, dur: 0.4},
		{t: tOut + 1.3, face: [0.7, 0, -1.0], look: PF1, R: 'rest', dur: 0.5},
		{t: F2 + 0.3, look: PF2, dur: 0.3},
		{t: T('M15') + 0.35, look: [0.7, 0, 0.2], dur: 0.5},
		{t: tCrash + 0.12, look: COUCH_TOP, emo: 'shock', dur: 0.3},
		// she grabs Sam's hand; then her own voice calls from the hallway
		{t: tCrash + 0.9, face: 'SAM', L: {k: 'grab', at: 'SAM.hand'}, look: 'SAM', emo: 'terror', dur: 0.4},
		{t: T('T22') + 0.12, look: HALL, dur: 0.35},
		{t: F3 + 0.1, look: 'PIP', emo: 'terror', dur: 0.2},
		{t: tHide - 0.95, face: EAST_A, L: 'rest', dur: 0.45},
		...rT.keys.map((k, i) => (i === 0 ? {...k, look: null, L: 'rest' as const} : k)),
		...down(rT.end + 0.05, {look: [-1.05, 0.85, 1.55], emo: 'terror'}),
		// "Nobody breathe." (a whisper)
		{t: T('TA02') - 0.2, look: 'SAM', emo: 'scared', dur: 0.35},
		{t: T('TA02e') + 0.2, look: [-1.0, 1.1, 1.0], L: 'mouth', dur: 0.4},
		{t: W('P20', 'good') - 0.2, look: 'SAM', dur: 0.4},
		{t: tPeek + 0.4, look: 'SAM.chest', L: {k: 'reach', at: 'SAM.chest', open: 1}, dur: 0.5},
		{t: tPeek + 1.5, L: 'rest', dur: 0.5},
		{t: tFlare + 0.08, look: 'PIP', emo: 'terror', dur: 0.25},
	],
	JADA: [
		jump(tP5, H_J, {face: FACE_IN, look: 'PIP', emo: 'scared', L: 'rest', R: 'rest', lean: 0, post: 'stand', y: 0}),
		{t: T('S28') + 0.1, look: 'SAM', dur: 0.45},
		// "It's at two percent." her phone out, on speaker, held out flat between her and Sam
		{t: T('J14') - 0.45, R: {k: 'phone', at: PHONE_DOWN}, look: 'JADA.hand', emo: 'worried', dur: 0.5},
		{t: tDial + 0.2, face: [0.1, 0, -0.9], dur: 0.5},
		{t: T('R04') + 0.3, look: 'SAM', emo: 'relief', dur: 0.4},
		{t: W('R04', 'flooded'), look: 'JADA.hand', emo: 'worried', dur: 0.4},
		{t: W('R05', 'Who') + 0.15, look: 'SAM', dur: 0.4},
		{t: W('S30', 'Jada') + 0.1, look: 'SAM', emo: 'scared', dur: 0.3},
		{t: W('S30', 'Pip') + 0.05, look: 'PIP', dur: 0.45},
		{t: tStatic + 0.2, look: 'JADA.hand', emo: 'worried', dur: 0.4},
		{t: W('R06', 'Pip') + 0.25, look: PW_LOOK, emo: 'terror', dur: 0.45},
		{t: T('S31') + 1.2, look: 'JADA.hand', dur: 0.4},
		{t: W('R07', 'Jada') - 0.1, look: 'SAM', emo: 'shock', dur: 0.35},
		{t: W('R07', 'anymore') - 0.2, look: 'JADA.hand', emo: 'sad', dur: 0.45},
		{t: W('R07', 'old') - 0.15, face: PHOTO, look: null, R: {k: 'phone', at: [-0.2, 0, 0.75]}, emo: 'terror', dur: 1.05},
		{t: W('R07', 'old') - 0.15 + 0.6, look: PHOTO, dur: 0.45},
		{t: W('R07', 'Get') + 0.15, look: WALL_L, dur: 0.45},
		// the phone dies in her hand
		{t: tDies - 0.1, look: 'JADA.hand', emo: 'shock', dur: 0.3},
		{t: tDies + 1.3, look: PHOTO, emo: 'scared', R: 'rest', dur: 0.6},
		// "It was always right after Pip..." (a whisper, to them)
		{t: T('J15') - 0.3, look: 'SAM', emo: 'focus', dur: 0.45},
		{t: W('J15', 'Every') - 0.1, look: 'TESSA', dur: 0.4},
		{t: W('J15', 'Pip', 1) - 0.25, look: PHOTO, emo: 'scared', dur: 0.5},
		{t: tGrow + 1.05, emo: 'terror', dur: 0.3},
		{t: tGrow + 1.25, face: 'PIP', look: 'PIP', dur: 1.0},
		{t: T('T21') + 0.15, pos: B_J, back: true, dur: 1.0},
		{t: tOut + 0.2, face: P_NEAR, look: [0.02, 1.0, -0.5], lean: -0.06, dur: 0.4},
		{t: tOut + 1.2, face: [-0.18, 0, -1.0], look: PF1, dur: 0.5},
		{t: F2 + 0.2, look: PF2, dur: 0.3},
		{t: T('M15') + 0.1, look: [-0.18, 0, 0.2], emo: 'terror', L: 'mouth', dur: 0.5},
		{t: tCrash + 0.1, look: COUCH_TOP, L: 'rest', emo: 'shock', dur: 0.3},
		{t: T('T22') + 0.25, look: HALL, dur: 0.35},
		{t: F3 + 0.12, look: 'PIP', emo: 'terror', dur: 0.2},
		...rJ.keys.map((k, i) => (i === 0 ? {...k, look: null} : k)),
		...down(rJ.end + 0.05, {look: [-0.15, 0.85, 1.55], emo: 'terror'}),
		{t: T('TA02') + 0.1, L: 'mouth', R: 'mouth', look: 'SAM', dur: 0.4},
		{t: T('P19') + 0.5, look: [0.0, 1.1, 1.2], emo: 'cry', dur: 0.5},
		{t: tPeek + 0.4, look: 'SAM.chest', emo: 'terror', dur: 0.5},
		{t: tFlare + 0.12, look: 'PIP', dur: 0.25},
	],
	BEN: [
		jump(tP5, H_B, {face: FACE_IN, look: 'PIP', emo: 'terror', L: 'rest', R: 'rest', lean: 0, post: 'stand', y: 0}),
		{t: T('S28') + 0.3, look: 'JADA.hand', emo: 'scared', dur: 0.5},
		{t: T('R04') + 0.5, look: PHONE, emo: 'worried', dur: 0.4},
		{t: W('R05', 'Who') + 0.2, look: 'SAM', dur: 0.4},
		{t: W('S30', 'Ben') + 0.1, look: 'SAM', dur: 0.3},
		{t: W('S30', 'Pip') + 0.05, look: 'PIP', emo: 'terror', dur: 0.45},
		{t: tStatic + 0.5, look: PHONE, dur: 0.5},
		{t: W('R06', 'Pip') + 0.3, look: PW_LOOK, dur: 0.45},
		{t: T('S31') + 0.9, look: 'SAM', emo: 'cry', dur: 0.4},
		{t: W('R07', 'Ben') - 0.05, look: PHONE, dur: 0.35},
		{t: W('R07', 'old') - 0.1, face: PHOTO, look: null, emo: 'terror', dur: 1.1},
		{t: W('R07', 'old') - 0.1 + 0.6, look: PHOTO, dur: 0.45},
		{t: W('R07', 'Get') + 0.25, look: WALL_R, dur: 0.5},
		{t: W('R07', 'whisper') + 0.2, look: WALL_L, L: 'hug', dur: 0.5},
		{t: T('J15') + 0.5, look: 'JADA', emo: 'cry', dur: 0.5},
		{t: tGrow + 0.95, emo: 'terror', dur: 0.3},
		{t: tGrow + 1.2, face: 'PIP', look: 'PIP', dur: 0.9},
		{t: T('T21') + 0.35, pos: B_B, back: true, dur: 0.8},
		{t: tOut + 0.3, face: P_NEAR, look: [0.02, 1.0, -0.5], lean: -0.06, dur: 0.4},
		{t: tOut + 1.4, face: [-0.62, 0, -1.0], look: PF1, dur: 0.5},
		{t: F2 + 0.35, look: PF2, dur: 0.3},
		{t: T('M15') + 0.25, look: [-0.62, 0, 0.2], emo: 'cry', dur: 0.5},
		{t: tCrash + 0.14, look: COUCH_TOP, emo: 'terror', dur: 0.3},
		{t: T('T22') + 0.3, look: HALL, dur: 0.35},
		{t: F3 + 0.1, look: 'PIP', dur: 0.2},
		// "I wanna go home!"
		{t: T('B08') - 0.15, emo: 'cry', L: 'hug', lean: -0.05, look: [-0.3, 1.25, -0.6], dur: 0.3},
		...rB.keys.map((k, i) => (i === 0 ? {...k, look: null, L: 'rest' as const} : k)),
		...down(rB.end + 0.05, {look: [0.3, 0.85, 1.55], emo: 'cry'}),
		{t: T('TA02') + 0.3, L: 'mouth', look: 'JADA', dur: 0.4},
		{t: T('P19') + 0.7, look: [0.3, 1.1, 1.2], dur: 0.5},
		{t: tPeek + 0.5, look: 'SAM', emo: 'terror', dur: 0.4},
		{t: tFlare + 0.15, look: 'PIP', dur: 0.25},
	],
	PIP: [
		// at the window with the lantern, watching them; the voice on the phone
		{t: tP5, look: 'SAM', emo: 'smile', R: 'lantern'},
		{t: W('R04', 'kiddo') + 0.4, look: 'JADA.hand', emo: 'calm', dur: 0.6},
		{t: W('R05', 'dark') + 0.3, look: 'SAM', emo: 'sly', dur: 0.5},
		{t: W('S30', 'Pip') - 0.05, emo: 'grin', dur: 0.3},
		{t: tStatic + 0.2, emo: 'creepy', dur: 0.4},
		// the lantern goes out at the window... and she's gone
		{t: tStatic + 2.2, hide: true},
		// the lantern grows behind them
		jump(tGrow - 0.4, P_GROW, {hide: false, face: 'SAM', look: 'SAM', R: 'lantern', L: 'rest', emo: 'creepy', lean: 0}),
		{t: tGrow + 1.6, look: 'SAM', emo: 'smile', dur: 0.4},
		// "Wanna play again?" the light up beside her face
		{t: T('P17') - 0.35, R: 'lanternUp', emo: 'grin', dur: 0.45},
		{t: T('T21') + 0.1, look: 'TESSA', emo: 'calm', dur: 0.4},
		// "I'm your cousin. I've always been your cousin." a step toward them
		{t: T('P18') - 0.2, pos: P_NEAR, look: 'TESSA', emo: 'smile', dur: 0.9},
		{t: T('P18e') + 0.05, emo: 'sly', dur: 0.3},
		// "Obviously." - in Tessa's voice
		{t: T('T01@pipvoice') - 0.15, emo: 'creepy', look: 'TESSA', dur: 0.25},
		// out. In each flash, closer (never seen moving)
		{t: tOut + 0.05, R: 'lantern', dur: 0.15},
		{t: T('#chase_out') + 0.22, hide: true},
		jump(F1 - 0.3, PF1, {face: 'SAM', look: 'SAM', emo: 'creepy'}),
		{t: F1 - 0.02, hide: false},
		{t: F1 + 0.36, hide: true},
		jump(F2 - 0.3, PF2, {face: 'SAM', look: 'SAM', emo: 'creepy'}),
		{t: F2 - 0.02, hide: false},
		{t: F2 + 0.36, hide: true},
		jump(F3 - 0.3, PF3, {face: 'SAM', look: 'SAM', emo: 'creepy'}),
		{t: F3 - 0.02, hide: false},
		{t: F3 + 0.38, hide: true},
		// "Ten... nine... eight..." slow steps across the room
		jump(tSteps + 1.33, PC0, {hide: false, face: 'SAM', look: COUCH_TOP, emo: 'creepy', R: 'lantern', L: 'rest'}),
		{t: tSteps + 1.4, pos: PC1, dur: 3.2},
		{t: W('P19', 'I') - 0.1, look: COUCH_TOP, emo: 'sly', dur: 0.5},
		{t: T('P20') - 0.1, pos: PC2, dur: 3.0},
		{t: W('P20', 'five') + 0.3, pos: PC3, dur: 1.6},
		{t: W('P20', 'good') + 0.6, hide: true},
		// the lantern flares on: she's right there, kneeling up on the couch, over its back, in his face
		jump(tFlare - 0.3, P_FLARE, {face: 0, look: 'SAM', post: 'kneel', y: P_FLARE_Y, R: 'lanternUp', L: 'rest', emo: 'grin', lean: 0.35}),
		{t: tFlare - 0.02, hide: false},
		{t: T('P21') + 0.1, emo: 'creepy', dur: 0.3},
		{t: W('P21', 'pick') - 0.1, emo: 'grin', dur: 0.3},
	],
};
export const P5: PartData = {
	keys: KEYS5,
	lantern: [
		// static on the line: the lantern at the window stutters and goes out
		{t: tStatic + 0.3, on: 0.3, d: 0.08},
		{t: tStatic + 0.5, on: 0.95, d: 0.08},
		{t: tStatic + 0.9, on: 0.15, d: 0.08},
		{t: tStatic + 1.1, on: 0.6, d: 0.06},
		{t: tStatic + 1.4, on: 0, d: 0.3},
		// it grows behind them
		{t: tGrow - 0.4, holder: 'PIP', side: -1, k: 1.25},
		{t: tGrow, on: 1, d: 1.8},
		// out
		{t: tOut, on: 0, d: 0.12, k: 1},
		// flares on beside Sam
		{t: tFlare, on: 1, d: 0.1, k: 1.35},
		{t: tFlare + 0.6, k: 1.1},
	],
	nums: [
		{t: tP5, k: 'fear', v: 0.8, d: 1.5},
		// Tessa's torch stays on; Jada's phone lights the huddle from below; Sam's is dead
		{t: tP5, k: 'phone.TESSA', v: 1, d: 0.2},
		{t: tP5, k: 'phone.JADA', v: 0.45, d: 0.3},
		{t: tP5, k: 'dead.SAM', v: 1, d: 0.001},
		{t: tP5, k: 'scrDim', v: 1, d: 0.001},
		{t: tChose5 + 2.3, k: 'scrDim', v: 0, d: 0.001},
		{t: T('S28'), k: 'dead.SAM', v: 0, d: 0.001},
		{t: tStatic, k: 'fear', v: 0.95, d: 0.5},
		{t: tStatic, k: 'danger', v: 0.25, d: 0.3},
		{t: T('R06') + 2, k: 'danger', v: 0, d: 2},
		// the phone dies
		{t: tDies, k: 'phone.JADA', v: 0, d: 0.12},
		{t: tDies, k: 'dead.JADA', v: 1, d: 0.001},
		{t: tGrow, k: 'danger', v: 0.4, d: 1.8},
		{t: T('P18e'), k: 'danger', v: 0.2, d: 1},
		// the lantern goes out: the torch dies with it, and the room goes dark
		{t: tOut, k: 'phone.TESSA', v: 0, d: 0.1},
		{t: tOut, k: 'dark', v: 0.55, d: 0.2},
		// black between the flashes: they are seen only in the lightning (and so is she)
		{t: T('#chase_out') + 0.22, k: 'black', v: 1, d: 0.001},
		{t: T('M15') - 0.15, k: 'black', v: 0, d: 0.001},
		{t: F3 - 0.25, k: 'black', v: 1, d: 0.001},
		{t: F3 + 0.5, k: 'black', v: 0, d: 0.9},
		{t: tOut, k: 'fear', v: 1, d: 0.2},
		{t: F1, k: 'danger', v: 0.5, d: 0.1},
		{t: F3, k: 'danger', v: 0.75, d: 0.05},
		{t: F3 + 1.0, k: 'danger', v: 0.2, d: 1.5},
		// the frames come off the wall one by one; every door slams
		{t: tCrash, k: 'photo3', v: 1, d: 0.42},
		{t: tCrash + 0.3, k: 'photo4', v: 1, d: 0.4},
		{t: tCrash + 0.15, k: 'tilt0', v: 0.6, d: 0.12},
		{t: tCrash + 0.45, k: 'tilt1', v: 1, d: 0.12},
		{t: tCrash + 0.55, k: 'tilt2', v: 0.8, d: 0.12},
		{t: tCrash + 0.65, k: 'tilt5', v: 1, d: 0.12},
		{t: tCrash + 0.5, k: 'door.closet', v: 0, d: 0.22},
		{t: tCrash + 0.8, k: 'door.bath', v: 0, d: 0.2},
		// hiding: barely any light at all
		{t: tHide + 2, k: 'dark', v: 0.45, d: 2},
		{t: tPeek, k: 'danger', v: 0.25, d: 1},
		{t: tFlare, k: 'danger', v: 0.7, d: 0.06},
		{t: tFlare, k: 'dark', v: 0.2, d: 0.1},
		{t: T('P21e') + 0.3, k: 'danger', v: 0.3, d: 1.5},
		{t: tCh5, k: 'danger', v: 0, d: 0.5},
	],
	startles: [
		{t: W('R06', 'Pip') + 0.05, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.5},
		{t: tDies + 0.02, who: ['JADA'], k: 0.5},
		{t: tGrow + 0.95, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.7},
		{t: F1 + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.8},
		{t: F2 + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.9},
		{t: tCrash + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
		{t: F3 + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
		{t: FP + 0.02, who: ['SAM'], k: 0.5},
		{t: tFlare + 0.02, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
	],
};
export const P5_HIDE = {S: HD_S, T: HD_T, J: HD_J, B: HD_B, P: P_FLARE};
export const P5_TIMES = {tCh5, tChose5};
