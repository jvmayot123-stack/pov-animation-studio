import {V3} from '../sign/kit';
import {T} from './plan';
import {PartData, jump} from './data';
import {CLOSET_IN, KEYHOLE, LAN_MID} from './stage';
import {CAB} from './cabin';
import {DRIVER, truckSeat, truckSitY} from './truckpos';
import {SCALE} from './cast';

// =====================================================================
// PART 4 "Only Five Left": Sam lets them lock him in the closet. Inside, by his phone light: scratches all the
// way down the door, PIP carved at the bottom, black lake water seeping up through the boards, a cold wet hand.
// Outside they play another round in the lantern light (a strip of it under the door) - the light goes out,
// Milo: "why is your hand so cold-", a scream. An eye at the keyhole. Pip, through the door: "Only five left."
// The door opens: Milo is gone, Pip holds the lantern. Milo's phone was recording (the floor turned to water).
// The window: for one flash, Pip has no face. The truck memory: five of them in the back. No Pip.
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const DOOR_Z = CAB.Z1 + 0.02 + 0.026; // the closet door's inside face
const CLOSET: V3 = [2.1, 1.2, 2.2];
const ON_DOOR = (x: number, y: number): V3 => [x, y, DOOR_Z];
const CARVE: V3 = [2.075, 0.13, DOOR_Z];

export const SEEP_AT: V3 = [1.76, 0, 2.82]; // the front-left corner of the closet floor, where the water comes up
const SEEP_LOOK: V3 = [1.9, 0.02, 2.88];
const HAND_AT: V3 = [1.92, 0.07, 2.88]; // the wet hand up out of the water (cabin.tsx Closet)
// Sam's spots inside the closet
const S_IN: V3 = [CLOSET_IN[0], 0, 3.02];
const S_BACK: V3 = [2.38, 0, 3.14]; // pressed back against the coats (away from the hand)
// (crouched, a kid's head is ~0.35 m in front of their feet: these keep it off the door)
const S_LISTEN: V3 = [1.86, 0, 3.12]; // in front of the keyhole
const S_READ: V3 = [2.2, 0, 3.12]; // crouched to read the bottom of the door (the carving on his left)
const S_BANG: V3 = [2.02, 0, 2.86];
// the second round, in a ring round the lantern, open on the closet side: through the keyhole (past the lamp
// and the end of the couch) Sam sees the far-left of it - Milo, and Pip right next to him (seen again on Milo's phone)
const R = 0.8;
const ring = (deg: number): V3 => [LAN_MID[0] + Math.sin((deg * Math.PI) / 180) * R, 0, LAN_MID[2] + Math.cos((deg * Math.PI) / 180) * R];
const R_T = ring(60);
const R_J = ring(132);
const R_P = ring(204);
const R_M = ring(240);
const R_B = ring(300);
const P_WHISPER = ring(216); // her step in to his ear (on his left)
const MILO_PHONE: V3 = [R_M[0] - 0.12, 0.012, R_M[2] + 0.1]; // where his phone lands when he goes under
// times
const tIn = T('S20') - 0.2;
const tShut = T('#closet_shut');
const tFlick = T('#phone_flicker');
const tWater = T('#water');
const tTouch = W('S23', 'touched');
const tOut = 405.6; // the lantern goes out (the strip of light under the door goes dark)
const tScream = W('M14', 'ahhhhh');
const tBack = 410.4; // the light comes back: Milo is gone
const tEye = T('#eye');
const tOpen = T('#door_open');
const NOT_PIP = ['SAM', 'TESSA', 'MILO', 'JADA', 'BEN'];
const tPick = T('#phone_pick');
// ---- P4d: the window, the truck memory, choice 4 ----
const tVidE = T('#video_splash e'); // back in the room
const tWin = T('#window_scare');
const tFl = tWin + 0.2; // the lightning
const tTr = T('#truck') + 0.35; // into the memory (under the white fade)
const tTrE = T('#truck_end') + 0.75; // back to the cabin (under the fade)
const tCh4 = T('#chose4');
const PIP_WIN: V3 = [-0.4, 0, -2.02]; // at the lake window, her back to the room
const PIPD_WIN: V3 = [-0.4, 0, -3.15]; // her "reflection": the drowned girl just outside the glass, facing in
// on the back bench of the truck: thighs on the cushion, feet on the floor, hands in the lap
const SIT = (who: string) => ({post: 'bench' as const, y: truckSitY(SCALE[who] ?? 1), face: 0, L: 'lap' as const, R: 'lap' as const, lean: 0});
const AHEAD: V3 = [0, 1.2, 3]; // the road ahead, through the windscreen
const OUTSIDE: V3 = [-3, 1.0, -0.6]; // something out the side window
// after the door: the huddle round Ben and Milo's phone (Pip backs off to the couch with the lantern)
const BEN_PICK: V3 = [-0.92, 0, -0.42];
const H_T: V3 = [-0.4, 0, -0.2];
const H_S: V3 = [0.02, 0, -0.52];
const H_J: V3 = [-1.4, 0, -0.66]; // at Ben's left shoulder
const P_BACK: V3 = [-0.72, 0, 0.52];
// after the whisper Pip steps back to arm's length in front of Milo (so his phone can film her face)
const toPip = ((): V3 => {
	const d = [P_WHISPER[0] - R_M[0], P_WHISPER[2] - R_M[2]];
	const l = Math.hypot(d[0], d[1]);
	return [d[0] / l, 0, d[1] / l];
})();
const P_STEP: V3 = [R_M[0] + toPip[0] * 0.66, 0, R_M[2] + toPip[2] * 0.66];
const M_FLOOR: V3 = [R_M[0] + toPip[0] * 0.3, 0, R_M[2] + toPip[2] * 0.3];
// where their hands meet: a little nearer Pip (short arms), on Milo's left / Pip's right (his left = (fz, -fx))
const HANDS_AT: V3 = [R_M[0] + toPip[0] * 0.38 + toPip[2] * 0.12, 0.8, R_M[2] + toPip[2] * 0.38 - toPip[0] * 0.12];

export const P4: PartData = {
	keys: {
		SAM: [
			// "Fine. Lock me in." he goes to the closet, then turns back to them
			{t: tIn, pos: [1.72, 0, 1.72], look: CLOSET, emo: 'angry', L: 'rest', R: 'rest', lean: 0},
			{t: W('S20', 'if') - 0.1, face: 'TESSA', look: 'TESSA', emo: 'sad', dur: 0.6},
			// "...then you'll know it's not me." backing into the closet, still facing them
			{t: W('S20', 'then') - 0.1, R: 'plead', emo: 'angry', dur: 0.3},
			{t: W('S20', 'then') + 0.05, pos: S_IN, back: true, look: 'TESSA'},
			{t: T('S20e') + 0.05, R: 'rest', emo: 'scared', dur: 0.4},
			// the door shuts on him
			{t: tShut - 0.2, face: Math.PI, look: ON_DOOR(2.1, 1.35), dur: 0.6},
			// phone light on: the scratches, all the way down
			{t: tShut + 0.9, R: {k: 'phone', at: ON_DOOR(2.05, 1.15)}, look: ON_DOOR(2.05, 1.15), emo: 'worried'},
			{t: T('S21') + 0.1, R: {k: 'phone', at: ON_DOOR(1.98, 1.25)}, look: ON_DOOR(1.98, 1.2), dur: 0.6},
			{t: W('S21', 'down') - 0.4, R: {k: 'phone', at: ON_DOOR(2.18, 0.8)}, look: ON_DOOR(2.15, 0.8), dur: 1.0},
			{t: W('S21', 'locked') - 0.3, R: {k: 'phone', at: ON_DOOR(2.02, 0.5)}, look: ON_DOOR(2.02, 0.5), emo: 'scared', dur: 1.0},
			// the light stutters
			{t: tFlick + 0.1, emo: 'shock', dur: 0.2},
			// down on his heels to read the very bottom
			{t: T('S22') - 0.75, pos: S_READ, back: true, dur: 0.5},
			{t: T('S22') - 0.25, post: 'crouch', dur: 0.8, R: {k: 'phone', at: CARVE}, look: CARVE, emo: 'focus'},
			{t: 391.2, emo: 'scared'},
			// black water coming up between the boards in the corner, spreading toward his feet
			{t: tWater + 0.9, look: SEEP_LOOK, R: {k: 'phone', at: SEEP_LOOK}, emo: 'scared', dur: 0.6},
			{t: tTouch - 1.1, look: HAND_AT, R: {k: 'phone', at: HAND_AT}, emo: 'terror', dur: 0.25},
			// it touches his foot: up and back, hard against the coats
			{t: tTouch - 0.55, post: 'stand', dur: 0.3},
			{t: tTouch - 0.5, pos: S_BACK, back: true, dur: 0.45, look: HAND_AT, R: {k: 'phone', at: HAND_AT}},
			// voices through the door: another round. He goes down to the keyhole
			{t: T('T19') + 0.2, look: KEYHOLE, R: {k: 'phone', at: [2.1, 0.4, DOOR_Z]}, emo: 'worried', dur: 0.4},
			{t: W('T19', 'round') - 0.1, pos: S_LISTEN, look: KEYHOLE},
			{t: W('T19', 'pip') - 0.2, post: 'crouch', dur: 0.6, lean: 0.1, R: {k: 'phone', at: [2.0, 0.3, DOOR_Z]}, look: KEYHOLE},
			// the light through the keyhole dies
			{t: tOut + 0.15, emo: 'scared', dur: 0.3},
			{t: W('M14', 'cold') - 0.2, emo: 'terror'},
			// the scream: he jerks back from the hole... then, slowly, leans in again
			{t: tScream + 0.05, lean: -0.2, dur: 0.2, emo: 'terror'},
			{t: tScream + 0.6, emo: 'scared', dur: 0.4},
			// something on the other side looks back
			{t: tEye + 0.15, emo: 'terror', lean: -0.26, dur: 0.15},
			// "Your turn, Sam." he scrambles back against the coats
			{t: T('P15') + 0.1, post: 'stand', dur: 0.35, lean: 0},
			{t: T('P15') + 0.15, pos: S_BACK, back: true, dur: 0.5, look: KEYHOLE},
			// "Tessa! TESSA! Let me out!" (phone away, both fists on the door)
			{t: T('S24') - 0.55, R: 'rest', dur: 0.3},
			{t: T('S24') - 0.5, pos: S_BANG, dur: 0.62, look: ON_DOOR(2.0, 1.2), emo: 'terror'},
			{t: T('S24') - 0.05, L: {k: 'bang', at: ON_DOOR(1.92, 1.2)}, R: {k: 'bang', at: ON_DOOR(2.14, 1.18)}, dur: 0.2},
			// the door opens and he bursts out (pushing it wide)
			{t: tOpen + 0.05, L: 'rest', R: 'rest', dur: 0.25},
			{t: tOpen + 0.2, pos: [2.05, 0, 1.62], look: 'TESSA', emo: 'terror', lean: 0.1},
			// "Where's Milo?!" (he looks across the room for him)
			{t: T('S25') - 0.35, look: R_M, emo: 'shock', dur: 0.3, lean: 0},
			{t: T('S25') + 0.2, pos: [1.95, 0, 1.22], look: R_M},
			{t: T('T20') + 0.1, face: 'TESSA', look: 'TESSA', emo: 'scared', dur: 0.6},
			{t: W('T20', 'gone') - 0.3, look: R_M, emo: 'shock'},
			{t: T('P16') + 0.1, look: 'PIP', emo: 'terror'},
			{t: T('J12'), look: 'JADA', emo: 'scared'},
			// over to Ben and the phone
			{t: T('J12e') - 0.5, pos: [1.68, 0, 0.62], look: 'BEN', emo: 'worried'},
			{t: T('J12e') + 0.3, pos: H_S, look: 'BEN'},
						{t: T('J13') - 0.4, face: 'BEN', look: 'BEN.hand', dur: 0.5},
			// back from the video: Ben looks up... then Pip is standing at the lake window
			{t: tVidE + 0.1, look: 'BEN', emo: 'scared'},
			{t: tWin - 0.35, look: 'PIP', emo: 'worried', dur: 0.4},
			{t: tFl + 0.05, emo: 'terror', dur: 0.15},
			{t: tFl + 1.3, emo: 'scared'},
			// the memory: summer, the five of them in the back of Uncle Ray's truck, laughing
			jump(tTr, truckSeat(2), {...SIT('SAM'), look: 'MILO', emo: 'smile'}),
			{t: tTr + 2.4, look: AHEAD, emo: 'smile', dur: 0.5},
			{t: tTr + 3.6, look: DRIVER, dur: 0.5},
			{t: tTr + 6.6, look: AHEAD, dur: 0.6},
			// back in the dark: there were only five of them in that truck
			jump(tTrE, H_S, {post: 'stand', y: 0, face: 'PIP', look: 'PIP', emo: 'terror', L: 'rest', R: 'rest', lean: 0}),
			// "You chose: CALL UNCLE RAY" - his phone comes out
			{t: tCh4 + 0.3, R: 'phone', look: 'SAM.hand', emo: 'focus', dur: 0.5},
		],
		TESSA: [
			// she follows him across (round the east side of the ring) to shut the door on him
			// she follows him across (behind Milo) to shut the door on him
			{t: T('S20') + 1.1, pos: [0.98, 0, -0.22], look: 'SAM', emo: 'worried'},
			{t: T('S20') + 2.95, pos: [1.85, 0, 1.72], look: 'SAM'},
			{t: T('T18') - 0.05, face: 'SAM', look: 'SAM', emo: 'sad', dur: 0.4},
			// her left hand takes the inside edge of the open door and swings it shut (the torch stays in her right)
			{t: tShut - 0.62, L: {k: 'grab', at: [2.3, 0.95, 1.93]}, look: 'SAM', dur: 0.28},
			{t: tShut - 0.28, L: 'rest', dur: 0.32},
			// back to the ring for another round
			{t: tShut + 3.0, pos: [1.62, 0, 0.88], look: LAN_MID, emo: 'worried'},
			{t: tShut + 3.85, pos: R_T, look: LAN_MID},
			{t: tShut + 6.6, face: LAN_MID, dur: 0.6},
			{t: T('T19'), look: 'PIP', emo: 'focus'},
			{t: tOut, look: LAN_MID, emo: 'shock', dur: 0.2},
			{t: tScream, look: R_M, emo: 'terror', dur: 0.2},
			{t: tBack + 0.2, look: R_M, emo: 'terror'},
			// Sam hammering: she runs to it (east of the side table), turns the knob, and steps back as he bursts out
			{t: T('S24') + 0.15, pos: [1.62, 0, 0.88], run: true, look: CLOSET, emo: 'scared'},
			{t: T('S24') + 0.75, pos: [1.6, 0, 2.12], run: true, look: CLOSET},
			{t: tOpen - 0.45, L: {k: 'grab', at: [1.82, 0.95, 2.56]}, face: CLOSET, dur: 0.3},
			{t: tOpen - 0.02, pos: [1.62, 0, 1.72], back: true, dur: 0.55, look: 'SAM'},
			{t: tOpen + 0.12, L: 'rest', dur: 0.35},
			{t: T('S25'), face: 'SAM', look: 'SAM', emo: 'scared', dur: 0.5},
			// "The lantern went out... and when it came back... he was just gone."
			{t: T('T20'), look: 'SAM', emo: 'sad'},
			{t: W('T20', 'gone') - 0.6, look: R_M, emo: 'cry'},
			{t: T('P16') + 0.1, look: 'PIP', emo: 'scared'},
			{t: T('J12'), look: 'JADA'},
			// over to Ben and the phone
			{t: T('J12e'), pos: [1.62, 0, 0.75], look: 'BEN', emo: 'worried'},
			{t: T('J12e') + 1.0, pos: H_T, look: 'BEN'},
						{t: T('J13') - 0.2, face: 'BEN', look: 'BEN.hand', dur: 0.5},
			{t: tVidE + 0.2, look: 'BEN', emo: 'scared'},
			{t: tWin - 0.25, look: 'PIP', dur: 0.4},
			{t: tFl + 0.05, L: 'hug', emo: 'terror', dur: 0.2},
			{t: tFl + 1.6, emo: 'scared'},
			jump(tTr, truckSeat(3), {...SIT('TESSA'), look: 'MILO', emo: 'grin'}),
			{t: tTr + 3.2, look: DRIVER, emo: 'grin', dur: 0.5},
			{t: tTr + 6.4, look: AHEAD, emo: 'smile', dur: 0.6},
			jump(tTrE, H_T, {post: 'stand', y: 0, face: 'PIP', look: 'PIP', emo: 'scared', L: 'hug', R: 'rest', lean: 0}),
		],
		JADA: [
			// out of Sam's way
			{t: T('S20') - 0.5, pos: [1.64, 0, 0.18], back: true, look: 'SAM', emo: 'worried'},
			{t: tShut + 3.4, pos: R_J, look: LAN_MID},
			{t: tShut + 7.0, face: LAN_MID, dur: 0.6},
			{t: T('T19'), look: 'TESSA', emo: 'scared'},
			{t: tOut, look: LAN_MID, emo: 'shock', dur: 0.2},
			{t: tScream, look: R_M, emo: 'terror', dur: 0.2},
			{t: T('S24'), look: CLOSET, emo: 'scared'},
			{t: tOpen + 0.3, look: 'SAM'},
			{t: T('P16') + 0.2, look: 'PIP', emo: 'scared'},
			// "The right number? Wait... why were we ever six?"
			{t: T('J12'), look: 'PIP', emo: 'worried'},
			{t: W('J12', 'wait') - 0.1, look: 'TESSA', emo: 'scared', L: 'hug', dur: 0.4},
			{t: W('J12', 'six') + 0.2, look: 'PIP'},
			// to Ben: "Play it."
						{t: T('B06') - 0.9, pos: [-0.7, 0, -1.15], look: 'BEN', L: 'rest', emo: 'worried'},
			{t: T('B06') + 0.1, pos: H_J, look: 'BEN'},
						{t: T('J13') - 0.3, face: 'BEN', look: 'BEN', emo: 'focus', dur: 0.5},
			{t: T('J13e') + 0.1, look: 'BEN.hand', dur: 0.3},
			{t: tVidE + 0.15, look: 'BEN', emo: 'scared'},
			{t: tWin - 0.2, look: 'PIP', dur: 0.4},
			{t: tFl + 0.05, emo: 'terror', dur: 0.15},
			{t: tFl + 1.5, emo: 'scared'},
			jump(tTr, truckSeat(1), {...SIT('JADA'), look: 'BEN', emo: 'smile'}),
			{t: tTr + 1.8, look: 'MILO', emo: 'grin', dur: 0.5},
			{t: tTr + 3.3, look: DRIVER, dur: 0.5},
			{t: tTr + 5.9, look: AHEAD, emo: 'smile', dur: 0.6},
			jump(tTrE, H_J, {post: 'stand', y: 0, face: 'PIP', look: 'PIP', emo: 'scared', L: 'rest', R: 'rest', lean: 0}),
		],
		MILO: [
			{t: T('S20') + 0.2, look: 'SAM', emo: 'worried'},
			{t: tShut + 2.8, pos: [0.14, 0, -0.9], look: LAN_MID},
			{t: tShut + 3.75, pos: R_M, look: LAN_MID},
			{t: tShut + 7.0, face: LAN_MID, dur: 0.6},
			{t: T('T19'), look: 'TESSA', emo: 'worried'},
			// Pip whispers to him... then holds his hand. He films her (his phone light on her face)
			{t: W('T19', 'start') + 1.9, look: 'PIP.ear', emo: 'worried'},
						{t: tOut - 0.75, look: 'PIP', R: 'phone', dur: 0.45}, // filming her, the phone up at his chest
									{t: tOut - 0.7, face: 'PIP', look: 'PIP', dur: 0.7},
			{t: tOut + 0.1, emo: 'scared', look: 'PIP'},
						{t: W('M14', 'why') - 0.3, L: {k: 'grab', at: HANDS_AT}, dur: 0.35},
			{t: W('M14', 'hand') - 0.3, look: HANDS_AT, emo: 'shock'},
			// the floor goes to water under him: he looks down... and goes under
									{t: W('M14', 'cold') + 0.2, look: M_FLOOR, emo: 'terror', dur: 0.4},
						{t: tScream - 0.05, y: -1.6, dur: 0.6, L: 'raise', emo: 'terror'},
			{t: tScream + 0.4, R: 'rest', dur: 0.15},
						{t: tScream + 0.62, hide: true},
			jump(tTr, truckSeat(4), {...SIT('MILO'), hide: false, look: 'SAM', emo: 'grin'}),
			{t: tTr + 2.0, look: 'TESSA', dur: 0.5},
			{t: tTr + 3.5, look: DRIVER, emo: 'grin', dur: 0.5},
			{t: tTr + 6.2, look: AHEAD, emo: 'smile', dur: 0.6},
			{t: tTrE, hide: true},
		],
		BEN: [
			{t: T('S20') + 0.5, look: 'SAM', emo: 'worried', L: 'rest', R: 'rest'},
			{t: tShut + 3.6, pos: R_B, look: LAN_MID},
			{t: tShut + 7.2, face: LAN_MID, dur: 0.6},
			{t: T('T19'), look: 'TESSA', emo: 'scared'},
			{t: tOut, look: LAN_MID, emo: 'shock', dur: 0.2, L: 'hug'},
			{t: tScream, look: R_M, emo: 'terror', dur: 0.2},
			{t: T('S24'), look: CLOSET, emo: 'scared'},
			{t: tOpen + 0.4, look: 'SAM', L: 'rest'},
			{t: T('P16') + 0.2, look: 'PIP', emo: 'terror'},
			{t: T('J12'), look: 'JADA', emo: 'scared', L: 'rest'},
			// Milo's phone, face up on the boards where he went under: he picks it up (still recording)
			{t: W('J12', 'wait') + 0.4, pos: BEN_PICK, look: MILO_PHONE, emo: 'worried'},
			{t: tPick - 0.3, face: MILO_PHONE, dur: 0.4},
			{t: tPick, post: 'crouch', dur: 0.55, R: {k: 'grab', at: [MILO_PHONE[0], 0.03, MILO_PHONE[2]]}, look: MILO_PHONE, emo: 'focus'},
			{t: tPick + 0.85, R: 'phone', dur: 0.35, look: 'BEN.hand'},
			{t: tPick + 1.0, post: 'stand', dur: 0.55},
			{t: T('B06'), look: 'BEN.hand', emo: 'shock'},
			{t: T('J13'), look: 'JADA', emo: 'scared'},
						{t: T('J13e') + 0.25, look: 'BEN.hand', emo: 'worried'},
			// he turns to Sam with the phone still up, then looks up from it on 'water' (faces the lens the whole line)
			{t: T('B07') - 0.3, face: 'SAM', look: 'SAM', emo: 'shock', dur: 0.5},
			{t: W('B07', 'floor.') + 0.45, look: 'BEN.hand', dur: 0.22},
			{t: W('B07', 'It') - 0.22, look: 'SAM', dur: 0.2},
			{t: W('B07', 'water.') - 0.2, emo: 'terror', dur: 0.3},
			{t: tWin - 0.3, look: 'PIP', dur: 0.4},
			jump(tTr, truckSeat(0), {...SIT('BEN'), look: OUTSIDE, emo: 'calm'}),
			{t: tTr + 1.6, look: 'JADA', emo: 'grin', dur: 0.5},
			{t: tTr + 3.4, look: DRIVER, emo: 'grin', dur: 0.5},
			{t: tTr + 6.0, look: AHEAD, emo: 'smile', dur: 0.6},
			jump(tTrE, BEN_PICK, {post: 'stand', y: 0, face: 'PIP', look: 'PIP', emo: 'terror', L: 'rest', R: 'phone', lean: 0}),
		],
		PIP: [
			{t: T('S20') + 0.3, look: 'SAM', emo: 'smile'},
			{t: tShut + 0.4, look: CLOSET, emo: 'sly'},
			// off the couch, into the ring
			{t: tShut + 3.2, pos: [0.4, 0, 0.62], dur: 0.72, post: 'stand', y: 0, L: 'rest', R: 'rest'},
			{t: tShut + 3.9, pos: [-0.55, 0, 0.05], look: LAN_MID},
			{t: tShut + 5.0, pos: R_P, look: LAN_MID},
			{t: tShut + 7.6, face: LAN_MID, dur: 0.6},
			// "Pip, you start." "Yay!" she goes to Milo, whispers, takes his hand
			{t: T('P14'), emo: 'grin', look: 'TESSA'},
			{t: W('T19', 'start') + 1.35, pos: P_WHISPER, dur: 0.6, look: 'MILO.ear'},
			{t: W('T19', 'start') + 2.0, face: 'MILO', lean: 0.45, L: {k: 'cup', at: 'MILO.ear'}, look: 'MILO.ear', emo: 'creepy', dur: 0.4},
									{t: tOut - 0.9, lean: 0, L: 'rest', look: 'MILO', emo: 'smile', dur: 0.4},
			{t: tOut - 0.8, pos: P_STEP, back: true, dur: 0.7, look: 'MILO'},
						{t: tOut + 0.5, face: 'MILO', look: 'MILO.hand', emo: 'creepy', dur: 0.5}, // staring into his phone
			{t: W('M14', 'why') - 0.4, R: {k: 'grab', at: HANDS_AT}, look: 'MILO.hand', emo: 'creepy', dur: 0.4},
						{t: tScream + 0.3, R: 'rest', look: MILO_PHONE, emo: 'sly'},
			// when the light comes back she is holding the lantern
			jump(tBack - 0.15, [LAN_MID[0] - 0.25, 0, LAN_MID[2] + 0.25], {face: 'TESSA', look: 'TESSA', R: 'lantern', L: 'rest', emo: 'calm', lean: 0}),
			{t: T('S24'), look: CLOSET, emo: 'smile'},
			{t: tOpen + 0.3, look: 'SAM', emo: 'smile'},
			// "See? Now we're the right number." (the lantern up beside her face)
			{t: T('P16') - 0.2, R: 'lanternUp', face: 'SAM', look: 'SAM', emo: 'grin', dur: 0.4},
			{t: T('P16e') + 0.6, R: 'lantern', emo: 'smile', dur: 0.5},
			{t: T('J12'), look: 'JADA', emo: 'sly'},
			// "...why were we ever six?" she backs off toward the couch, the lantern low, still smiling
			{t: W('J12', 'wait') + 0.3, pos: P_BACK, back: true, dur: 2.2, look: 'JADA', emo: 'smile'},
						{t: T('B06'), look: 'BEN', emo: 'sly'},
			// while they watch the video she goes to the lake window and stands looking out
			jump(tVidE - 5.5, PIP_WIN, {face: Math.PI, look: [-0.4, 1.0, -3.4], R: 'lantern', L: 'rest', emo: 'calm', lean: 0}),
			// after the flash she turns round to them, sweet as ever
			{t: tFl + 1.25, face: 'SAM', look: 'SAM', emo: 'smile', dur: 0.7},
			{t: tTr, hide: true}, // she was never in that truck
			{t: tTrE, hide: false},
		],
		PIPD: [jump(tFl - 0.06, PIPD_WIN, {hide: false, face: 0, y: 0.28}), {t: tFl + 0.55, hide: true}],
	},
	lantern: [
		{t: tOut, on: 0, d: 0.12},
		{t: tBack - 0.15, holder: 'PIP', side: -1},
		{t: tBack, on: 1, d: 0.35},
	],
	nums: [
		{t: T('#part4'), k: 'fear', v: 0.7, d: 2},
		// the closet door: open (from the vote), shut on him, opened again
		{t: tShut - 0.3, k: 'door.closet', v: 0, d: 0.38},
		{t: T('S24'), k: 'closetShake', v: 1, d: 0.08},
		{t: tOpen - 0.15, k: 'closetShake', v: 0, d: 0.15},
		{t: tOpen + 0.05, k: 'door.closet', v: 1.35, d: 0.55},
		// in the dark every light dies but Milo's phone (he's filming); they come back with the lantern
		{t: tOut, k: 'phone.TESSA', v: 0, d: 0.1},
		{t: tOut + 0.05, k: 'phone.JADA', v: 0, d: 0.1},
		{t: tBack + 0.15, k: 'phone.TESSA', v: 1, d: 0.2},
		{t: tBack + 0.5, k: 'phone.JADA', v: 1, d: 0.2},
		// his phone light
		{t: tShut + 0.9, k: 'phone.SAM', v: 1, d: 0.1},
		{t: tFlick + 0.05, k: 'phone.SAM', v: 0.12, d: 0.04},
		{t: tFlick + 0.3, k: 'phone.SAM', v: 1, d: 0.04},
		{t: tFlick + 0.85, k: 'phone.SAM', v: 0.08, d: 0.04},
		{t: tFlick + 1.25, k: 'phone.SAM', v: 0.9, d: 0.06},
		{t: tFlick + 1.75, k: 'phone.SAM', v: 0.15, d: 0.05},
		{t: tFlick + 2.2, k: 'phone.SAM', v: 1, d: 0.08},
		{t: T('S24') - 0.55, k: 'phone.SAM', v: 0, d: 0.1},
		// lake water seeping in under the door, and the hand that comes up out of it
		{t: tWater + 0.1, k: 'seep', v: 1, d: 3.6},
		{t: tTouch - 1.3, k: 'wetHand', v: 1, d: 0.7},
		{t: tTouch + 0.9, k: 'wetHand', v: 0, d: 0.6},
		{t: T('T19') - 0.5, k: 'seep', v: 0, d: 2.5},
		// lantern light through the keyhole and under the door (while it's shut and the lantern is lit)
		{t: tShut + 0.05, k: 'keyGlow', v: 1, d: 0.2},
		{t: tOut, k: 'keyGlow', v: 0, d: 0.12},
		{t: tBack, k: 'keyGlow', v: 1, d: 0.35},
		{t: tEye, k: 'keyGlow', v: 0.25, d: 0.1},
		{t: T('P15') - 0.1, k: 'keyGlow', v: 1, d: 0.3},
		{t: tOpen, k: 'keyGlow', v: 0, d: 0.05},
		// the eye at the keyhole
		{t: tEye + 0.1, k: 'eye', v: 1, d: 0.18},
		{t: T('P15') - 0.2, k: 'eye', v: 0, d: 0.2},
		// Milo goes under: black water opens in the floor round him, then is gone
		{t: W('M14', 'cold') + 0.1, k: 'floorWater', v: 1, d: 1.0},
		{t: tScream + 1.6, k: 'floorWater', v: 0, d: 0.5},
		{t: tScream + 0.5, k: 'miloPhone', v: 1, d: 0.001},
		{t: tPick + 0.92, k: 'miloPhone', v: 0, d: 0.001},
		{t: tPick + 0.92, k: 'benLive', v: 1, d: 0.001},
		// mood
		{t: tShut, k: 'fear', v: 0.85, d: 0.4},
		{t: T('S22'), k: 'fear', v: 0.8, d: 2},
		{t: tTouch - 0.6, k: 'fear', v: 1, d: 0.2},
		{t: tTouch - 0.6, k: 'danger', v: 0.5, d: 0.2},
		{t: tTouch + 2, k: 'danger', v: 0, d: 2},
		{t: tScream, k: 'danger', v: 0.45, d: 0.2},
		{t: tEye + 0.1, k: 'danger', v: 0.55, d: 0.2},
		{t: T('P15') + 0.8, k: 'danger', v: 0, d: 3},
				{t: T('T20'), k: 'fear', v: 0.85, d: 2},
		{t: tWin, k: 'fear', v: 1, d: 0.3},
		{t: tFl, k: 'danger', v: 0.6, d: 0.1},
		{t: tFl + 0.6, k: 'danger', v: 0, d: 2.5},
		{t: tTrE, k: 'fear', v: 0.9, d: 0.001},
	],
	scenes: [
		{t: tTr, s: 'truck'},
		{t: tTrE, s: 'cabin'},
	],
	startles: [
		{t: tFlick + 0.06, who: ['SAM'], k: 0.4},
		{t: tTouch - 0.6, who: ['SAM'], k: 1},
		{t: tOut, who: NOT_PIP, k: 0.5},
		{t: tScream, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 0.9},
		{t: tEye + 0.12, who: ['SAM'], k: 1},
		{t: T('P15') + 0.05, who: ['SAM'], k: 0.6},
				{t: tOpen + 0.1, who: ['SAM'], k: 0.4},
		{t: tFl + 0.04, who: ['SAM', 'TESSA', 'JADA', 'BEN'], k: 1},
	],
};
export const MILO_PHONE_AT = MILO_PHONE;
export const MILO_RING = R_M;
