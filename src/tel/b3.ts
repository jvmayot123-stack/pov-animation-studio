import {V3} from '../sign/kit';
import {Key} from './rig';
import {T} from './plan';
import {PartData, jump} from './data';
import {COUCH_PIP, COUCH_Y} from './stage';

// =====================================================================
// PART 3 "The Vote": Sam begs Tessa not to open the door, his own voice begs from outside, Pip walks back in
// DRIPPING from the back door (wet prints from the lake), Sam follows the prints and slams the door, then
// Tessa makes them vote: Milo or Sam. Lightning: a 4th small pale hand is raised behind the couch.
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const tRet = T('#pip_return');
const tSlam = T('#slam_back');
const tFlash = 345.64; // the big flash during the vote
const tFlash2 = T('#flash2') + 0.1;
const FRONT: V3 = [-1.1, 1.2, 2.6];
const KNOB: V3 = [-0.7, 0.98, 2.55];
const KITCHEN: V3 = [1.6, 1.0, -1.7];
const PUMP: V3 = [2.9, 1.1, -1.7];
const LAKE_OUT: V3 = [1.8, -0.2, -6.0]; // down the back steps toward the lake
const CLOSET: V3 = [2.38, 1.2, 2.2];
const GHOST: V3 = [-0.55, 1.24, 1.84]; // the 4th hand, behind the couch
const PRINT: V3 = [-0.55, 0.98, 1.64]; // the wet handprint it leaves on the couch back
const GC: V3 = [-0.15, 0, 0.25]; // middle of the vote circle
// where everyone stands for the vote (Tessa runs it from the lake side of the lantern; Pip sits on the couch)
const V_T: V3 = [-0.35, 0, -1.0];
const V_M: V3 = [-1.2, 0, 0.1];
const V_B: V3 = [-1.0, 0, 0.72];
const V_S: V3 = [0.9, 0, -0.05];
const V_J: V3 = [1.15, 0, 0.5];
const NOT_PIP = ['SAM', 'TESSA', 'MILO', 'JADA', 'BEN'];
// counting hands: the torch goes from hand to hand
const one = W('T16', 'one');
const two = W('T16', 'two');
const three = W('T16', 'three');
const four = W('T16', 'four');

export const P3: PartData = {
	keys: {
		SAM: [
			// "Don't open it. Please." frozen where he stands, facing her; then he hurries to her, round the
			// south of Milo and the west end of the couch, and begs
			{t: T('S14') - 0.5, face: 'TESSA', look: 'TESSA', emo: 'terror', L: 'rest', R: 'rest', dur: 0.45},
			{t: W('S14', 'Please') + 0.25, L: {k: 'reach', at: 'TESSA', open: 1}, dur: 0.3},
			{t: W('S14', 'whispered') - 0.45, pos: [-1.3, 0, 0.3], dur: 1.45, L: 'rest'},
			{t: W('S14', 'whispered') + 0.9, pos: [-1.8, 0, 1.15], dur: 1.0},
			{t: W('S14', 'knows') - 0.05, face: 'TESSA', L: 'plead', R: 'plead', lean: 0.08, emo: 'terror'},
			// his OWN voice, outside
			{t: T('S15') + 0.1, look: FRONT, emo: 'shock', L: 'rest', R: 'rest', lean: 0},
			{t: T('S15') + 1.05, pos: [-1.55, 0, 1.98]},
			{t: W('S15', 'let') - 0.1, face: 'TESSA', look: 'TESSA', R: {k: 'reach', at: 'TESSA.chest', open: 1}, emo: 'terror'},
			{t: T('S15e') + 0.2, R: 'rest'},
			// footsteps from the kitchen: Pip
			{t: tRet + 0.1, look: KITCHEN, emo: 'shock', dur: 0.25},
			{t: tRet + 1.4, look: 'PIP', face: 'PIP', dur: 0.7},
			{t: T('J11'), look: 'PIP', emo: 'worried'},
			// "We didn't have running water..." he follows the wet prints to the back door
			{t: T('S16') + 0.3, pos: [-1.8, 0, 0.95], look: 'PIP'},
			{t: T('S16') + 1.62, pos: [-0.75, 0, -1.15]},
			{t: W('S16', 'pump') - 0.3, look: PUMP, emo: 'scared'},
			{t: W('S16', 'pump') + 1.0, pos: [0.9, 0, -1.55], look: [1.2, 0, -1.6]},
			{t: W('S16', 'pump') + 2.92, pos: [1.55, 0, -1.8], look: [1.9, 0.4, -2.4]},
			// he pushes the back door wide: the lake, the rain, wet prints coming UP from the water
			{t: W('S16', 'pump') + 3.92, face: [2.0, 1.0, -3.2], R: {k: 'push', at: [1.86, 1.0, -2.08]}, look: [2.0, 0.6, -3.6], emo: 'scared'},
			{t: W('S16', 'pump') + 4.9, R: 'rest'},
			{t: T('S17') - 0.2, look: LAKE_OUT, emo: 'terror'},
			// SLAM
			{t: tSlam - 0.6, pos: [1.85, 0, -1.65]},
			{t: tSlam - 0.1, R: {k: 'push', at: [2.2, 1.0, -1.85]}, look: [2.1, 1.0, -2.3], emo: 'terror'},
			{t: tSlam + 0.45, R: 'rest'},
			{t: tSlam + 0.5, pos: [1.2, 0, -1.2], back: true, emo: 'terror'},
			{t: T('B05'), look: 'BEN', emo: 'scared'},
			{t: T('B05') + 0.6, face: 'BEN', dur: 0.7}, // turned to Ben before he answers
			// "Nothing. It's... nothing." (he's lying): says it to Ben standing still, then joins the circle
			{t: T('S18'), look: 'BEN', emo: 'worried'},
			{t: T('S18e') + 0.05, pos: V_S},
			{t: T('S18e') + 1.15, face: GC, look: 'TESSA', dur: 0.6},
			{t: T('T12'), look: 'TESSA', emo: 'worried'},
			{t: W('T12', 'you'), emo: 'shock'},
			{t: T('M11'), look: 'MILO'},
			{t: T('T13'), look: 'TESSA', emo: 'worried'},
			{t: W('T13', 'milo'), look: 'MILO'},
			{t: T('P13'), look: 'PIP', emo: 'scared'},
			{t: T('T14'), look: 'TESSA', emo: 'worried'},
			{t: W('T14', 'closet') + 0.1, look: CLOSET, emo: 'scared'},
			// "Wait, that's crazy—"
			// his head is on Tessa before 'Wait' (a turn during the words swung the close-up round)
			{t: T('S19') - 0.55, look: 'TESSA', dur: 0.35},
			{t: T('S19') - 0.1, L: 'plead', R: 'plead', lean: 0.12, emo: 'angry'},
			{t: T('T15') - 0.05, L: 'rest', R: 'rest', lean: 0},
			// hands up for Milo... (Sam votes Milo, and can't look at him)
			{t: W('T15', 'milo') + 0.55, R: {k: 'raise', off: [0, -0.06, 0]}, look: 'MILO', emo: 'worried', dur: 0.35},
			{t: W('T15', 'hands', 1) - 0.1, R: 'rest', look: 'TESSA', dur: 0.4},
			{t: W('T15', 'sam') - 0.1, look: 'JADA', emo: 'scared'},
			{t: W('T15', 'sam') + 0.4, look: 'MILO'},
			{t: tFlash + 0.25, look: GHOST, emo: 'shock', dur: 0.2},
			{t: one - 0.1, look: 'JADA'},
			{t: two - 0.1, look: 'MILO'},
			{t: three - 0.1, look: 'TESSA'},
			{t: four - 0.05, look: GHOST, emo: 'terror', dur: 0.2},
			{t: T('M12'), look: 'MILO'},
			{t: tFlash2 + 0.1, look: PRINT, emo: 'shock', dur: 0.25},
			{t: tFlash2 + 0.9, look: 'PIP', emo: 'terror'},
			{t: T('T17'), look: 'TESSA', emo: 'scared'},
			{t: T('M13'), look: 'MILO', emo: 'worried'},
			{t: T('#choice3'), look: 'MILO', emo: 'scared'},
			// you chose: lock yourself in
			{t: T('#chose3') + 0.3, look: CLOSET, emo: 'focus', dur: 0.8},
		],
		TESSA: [
			{t: T('S14') - 2.5, R: {k: 'phone', at: FRONT}, L: 'rest'},
			{t: T('S14'), look: 'SAM', emo: 'cry'},
			// the voice: she steps to the door and her hand goes to the knob...
			{t: T('S15') + 0.15, look: KNOB, face: KNOB, emo: 'cry'},
			{t: T('S15') + 0.55, pos: [-0.85, 0, 2.18]},
			{t: W('S15', 'cold') - 0.1, L: {k: 'reach', at: KNOB, open: 0.75}, lean: 0.1, look: KNOB, dur: 0.8},
			
			{t: T('S15e') + 0.15, L: 'rest', lean: 0, look: FRONT},
			// ...footsteps behind them. The torch swings onto Pip
			{t: tRet + 0.05, look: KITCHEN, R: {k: 'phone', at: KITCHEN}, emo: 'shock', dur: 0.25},
			{t: tRet + 1.2, look: 'PIP', R: {k: 'phone', at: 'PIP'}, face: 'PIP', dur: 0.6},
			{t: T('J11'), look: 'PIP', emo: 'scared'},
			// she lights Sam's way to the back door
			{t: T('S16') + 1.0, look: 'SAM', R: {k: 'phone', at: 'SAM.chest'}},
			{t: T('S17') + 0.15, pos: [-1.75, 0, 2.0]},
			{t: T('S17') + 1.35, pos: [-1.8, 0, 0.6]},
			{t: T('S17') + 3.0, pos: [-1.25, 0, -0.5]},
			{t: T('B05'), look: 'SAM', emo: 'scared'},
			// she takes charge: the vote
			{t: T('S18') + 0.5, pos: V_T, R: {k: 'phone', at: [-0.15, 0.25, 0.3]}},
			{t: T('S18') + 1.85, face: GC, look: GC, dur: 0.7, emo: 'focus'},
			{t: T('T12'), look: 'SAM', emo: 'focus'},
			{t: W('T12', 'something'), look: GC},
			{t: W('T12', 'one') - 0.1, look: 'SAM', L: {k: 'point', at: 'SAM'}, R: {k: 'phone', at: 'SAM.chest'}, emo: 'angry'},
			{t: W('T12', 'two') - 0.05, look: 'MILO', L: {k: 'point', at: 'MILO'}, R: {k: 'phone', at: 'MILO.chest'}},
			{t: T('M11') + 0.3, L: 'rest'},
			{t: W('T13', 'sam') - 0.1, look: 'SAM', R: {k: 'phone', at: 'SAM.chest'}},
			{t: W('T13', 'milo') - 0.1, look: 'MILO', R: {k: 'phone', at: 'MILO.chest'}},
			{t: T('P13'), look: 'PIP', emo: 'worried', R: {k: 'phone', at: 'PIP.chest'}},
			{t: T('T14'), look: GC, emo: 'focus', R: {k: 'phone', at: [-0.15, 0.25, 0.3]}},
			{t: W('T14', 'closet') - 0.1, look: CLOSET, R: {k: 'phone', at: CLOSET}},
			{t: W('T14', 'uncle'), look: 'SAM', R: {k: 'phone', at: [-0.15, 0.25, 0.3]}},
			{t: T('S19'), look: 'SAM', emo: 'angry'},
			// hands up for Milo... hands up for Sam (her own hand goes up)
			{t: W('T15', 'milo'), look: 'MILO', emo: 'focus'},
			{t: W('T15', 'milo') + 0.4, look: 'PIP'},
			{t: W('T15', 'milo') + 0.7, look: 'BEN'},
			{t: W('T15', 'milo') + 0.95, look: 'SAM'},
			{t: W('T15', 'sam') - 0.2, L: {k: 'raise', off: [0, -0.04, 0]}, look: GC, dur: 0.35},
			{t: tFlash + 0.05, emo: 'scared'},
			// one... two... three... FOUR?
			{t: one - 0.15, look: 'JADA', R: {k: 'phone', at: 'JADA.chest'}},
			{t: two - 0.15, look: 'MILO', R: {k: 'phone', at: 'MILO.chest'}},
			{t: three - 0.15, look: [-0.22, 1.7, -0.92]},
			{t: four - 0.25, look: GHOST, R: {k: 'phone', at: GHOST}, emo: 'shock', lean: -0.06, dur: 0.3},
			{t: T('M12') - 0.1, L: 'rest', look: 'MILO', emo: 'terror', lean: 0},
			{t: tFlash2 + 0.05, look: PRINT, R: {k: 'phone', at: PRINT}, emo: 'shock', dur: 0.25},
			// "It's a tie." (shaking)
			{t: T('T17') - 0.1, look: 'SAM', emo: 'cry', R: {k: 'phone', at: [-0.2, 0.0, -0.2]}},
			{t: T('M13'), look: 'MILO'},
			{t: T('#choice3'), look: 'SAM', emo: 'scared'},
		],
		MILO: [
			{t: T('S14') - 2.5, R: {k: 'phone', at: FRONT}, L: 'rest'},
			{t: T('S14'), look: 'SAM', emo: 'terror'},
			{t: T('S15') + 0.1, look: FRONT, emo: 'terror', L: 'hug'},
			{t: tRet + 0.15, look: KITCHEN, emo: 'shock', dur: 0.25, L: 'rest'},
			{t: tRet + 1.3, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP'}, dur: 0.7},
			{t: T('S16') + 0.6, look: 'SAM'},
			{t: tSlam + 0.3, look: 'SAM', emo: 'shock'},
			{t: T('B05'), look: 'BEN', emo: 'scared'},
			{t: T('S18') + 0.9, pos: V_M, R: {k: 'phone', at: [-0.15, 0.2, 0.0]}},
			{t: T('S18') + 1.95, face: GC, look: 'TESSA', dur: 0.6},
			{t: W('T12', 'two'), emo: 'shock'},
			// "Me?!"
			{t: T('M11') - 0.05, L: 'plead', lean: -0.08, look: 'TESSA', emo: 'shock', dur: 0.25},
			{t: T('M11e') + 0.5, L: 'rest', lean: 0},
			{t: W('T13', 'milo'), emo: 'angry'},
			{t: T('P13'), look: 'PIP', emo: 'worried'},
			{t: T('T14'), look: 'TESSA'},
			{t: W('T14', 'closet') + 0.15, look: CLOSET, emo: 'scared'},
			{t: T('S19'), look: 'SAM'},
			{t: W('T15', 'milo') + 0.2, look: 'PIP', emo: 'angry'},
			{t: W('T15', 'milo') + 0.7, look: 'SAM', emo: 'sad'},
			// hands up for Sam: Milo's goes up fast
			{t: W('T15', 'sam') + 0.25, L: {k: 'raise'}, look: 'SAM', emo: 'angry', dur: 0.25},
			{t: one, look: 'TESSA', emo: 'focus'},
			{t: four, look: GHOST, emo: 'terror', dur: 0.25},
			// "Did everybody see that?!"
			{t: T('M12') - 0.15, L: {k: 'point', at: GHOST}, lean: 0.1, emo: 'terror', dur: 0.3},
			{t: T('M12e') + 0.3, L: 'rest', lean: 0},
			{t: tFlash2 + 0.1, look: PRINT, emo: 'shock'},
			{t: T('T17'), look: 'TESSA'},
			// "Sam, come on, man. You know it's not me."
			{t: T('M13') - 0.1, pos: [0.25, 0, 0.0], face: 'SAM', look: 'SAM', emo: 'worried'},
			{t: T('M13') + 1.6, L: 'plead', dur: 0.4},
			{t: T('#choice3'), look: 'SAM', emo: 'scared'},
			{t: T('#chose3') + 0.4, L: 'rest'},
		],
		JADA: [
			{t: T('S14') - 2.5, R: {k: 'phone', at: FRONT}, L: 'rest'},
			{t: T('S14'), look: 'SAM', emo: 'scared'},
			{t: T('S15') + 0.1, look: FRONT, emo: 'terror', L: 'hug'},
			{t: tRet + 0.1, look: KITCHEN, emo: 'shock', dur: 0.25, L: 'rest'},
			{t: tRet + 1.0, look: 'PIP', face: 'PIP', R: {k: 'phone', at: 'PIP'}, dur: 0.7},
			// "Pip... why is your hair wet?"
			{t: T('J11') - 0.1, pos: [1.25, 0, 0.3], look: 'PIP', emo: 'scared', lean: 0.05},
			{t: T('J11e') + 0.3, lean: 0},
			{t: T('S16') + 0.4, look: 'SAM'},
			{t: tSlam + 0.3, emo: 'shock'},
			{t: T('S18') + 1.2, pos: V_J, R: {k: 'phone', at: [-0.15, 0.2, 0.2]}},
			{t: T('S18') + 1.8, face: GC, look: 'TESSA', dur: 0.6, emo: 'worried'},
			{t: T('M11'), look: 'MILO'},
			{t: T('T13'), look: 'TESSA'},
			{t: T('P13'), look: 'PIP', emo: 'worried'},
			{t: T('T14'), look: 'TESSA'},
			{t: T('S19'), look: 'SAM'},
			{t: W('T15', 'milo') + 0.3, look: 'PIP'},
			// hands up for Sam: Jada's goes up slowly, and she can't look at him
			{t: W('T15', 'sam') + 0.1, L: {k: 'raise', off: [0, -0.1, 0]}, look: 'TESSA', emo: 'worried', dur: 0.45},
			{t: W('T15', 'sam') + 0.6, look: 'SAM', emo: 'sad'},
			{t: one, look: 'TESSA', emo: 'scared'},
			{t: four + 0.1, look: GHOST, emo: 'terror', dur: 0.25},
			{t: T('M12'), L: 'rest', look: 'MILO'},
			{t: tFlash2 + 0.1, look: PRINT, emo: 'shock'},
			{t: tFlash2 + 1.1, look: 'PIP', emo: 'scared'},
			{t: T('T17'), look: 'TESSA'},
			{t: T('M13'), look: 'MILO'},
			{t: T('#choice3'), look: 'SAM', emo: 'scared'},
		],
		BEN: [
			{t: T('S14') - 2.5, L: 'rest', R: 'rest'},
			{t: T('S14'), look: 'SAM', emo: 'terror'},
			{t: T('S15') + 0.1, look: FRONT, emo: 'terror', L: 'hug', R: 'hug'},
			{t: tRet + 0.1, look: KITCHEN, emo: 'shock', dur: 0.25, L: 'rest', R: 'rest'},
			{t: tRet + 1.2, look: 'PIP', face: 'PIP', dur: 0.7},
			{t: T('S16') + 0.5, look: 'SAM'},
			{t: T('#backdoor') + 0.15, pos: [-0.45, 0, 0.2], look: 'SAM', emo: 'scared'},
			// "Sam... what's out there?"
			{t: T('B05') - 0.1, look: 'SAM', lean: 0.08, emo: 'scared', L: {k: 'reach', at: 'SAM', open: 1}},
			{t: T('B05e') + 0.3, lean: 0, L: 'rest'},
			{t: T('S18') + 1.95, pos: V_B},
			{t: T('S18') + 2.95, face: GC, look: 'TESSA', dur: 0.6, emo: 'worried'},
			{t: T('M11'), look: 'MILO'},
			{t: T('T13'), look: 'TESSA'},
			{t: T('P13'), look: 'PIP', emo: 'worried'},
			{t: T('T14'), look: 'TESSA'},
			// hands up for Milo: Ben's goes up, not sure
			{t: W('T15', 'milo') + 0.4, L: {k: 'raise', off: [0, -0.12, 0]}, look: 'MILO', emo: 'worried', dur: 0.45},
			{t: W('T15', 'hands', 1) - 0.05, L: 'rest', look: 'TESSA', dur: 0.4},
			{t: one, look: 'TESSA', emo: 'scared'},
			// ...four? it's right behind him: he turns round
			{t: four + 0.1, look: GHOST, face: GHOST, emo: 'terror', dur: 0.5},
			{t: tFlash2 + 0.1, look: PRINT, emo: 'shock'},
			{t: tFlash2 + 0.25, pos: [-1.45, 0, 0.55], back: true, L: 'hug', R: 'hug'},
			{t: T('T17'), look: 'TESSA', face: GC, dur: 0.6},
			{t: T('M13'), look: 'MILO'},
			{t: T('#choice3'), look: 'SAM'},
		],
		PIP: [
			// she walks back in from the dark kitchen: dripping, little wet prints from the back door
			jump(tRet - 0.1, [1.9, 0, -1.85], {hide: false, face: 'JADA', look: 'TESSA', emo: 'calm', L: 'rest', R: 'rest', post: 'stand', lean: 0, y: 0}),
			{t: tRet + 0.05, pos: [1.25, 0, -1.4]},
			{t: tRet + 1.1, pos: [0.45, 0, -0.95], look: 'SAM'},
			{t: tRet + 2.35, face: 'JADA', look: 'SAM', emo: 'smile', dur: 0.6},
			{t: T('J11'), look: 'JADA', emo: 'smile'},
			// "I washed my hands." (holds them out, sweet)
			{t: T('P12') - 0.1, L: {k: 'reach', at: 'JADA.chest', open: 1}, R: {k: 'reach', at: 'JADA.chest', open: 1}, emo: 'smile', dur: 0.35},
			{t: T('P12e') + 0.35, L: 'rest', R: 'rest'},
			{t: T('S16'), look: 'SAM', emo: 'smile'},
			// her head follows Sam as he walks right past her
			{t: W('S16', 'pump'), look: 'SAM', emo: 'sly'},
			// while everyone watches the back door, she goes and sits on the couch
			{t: T('S17') + 0.15, pos: [0.4, 0, 0.55], look: 'SAM'},
			{t: T('S17') + 1.9, face: Math.PI, dur: 0.5},
			{t: T('S17') + 2.5, pos: COUCH_PIP, back: true, y: COUCH_Y, post: 'sit', dur: 0.7, L: 'lap', R: 'lap'},
			{t: tSlam + 0.3, look: 'SAM', emo: 'smile'},
			{t: T('T12'), look: 'TESSA', emo: 'smile'},
			{t: T('T13'), look: 'SAM'},
			// "We should vote! Like on TV!" (claps)
			{t: T('P13') + 0.6, L: 'plead', R: 'plead', emo: 'grin', lean: 0.1, look: 'TESSA', dur: 0.2},
			{t: T('P13e') + 0.3, L: 'lap', R: 'lap', lean: 0},
			{t: T('T14'), look: 'TESSA', emo: 'smile'},
			{t: T('S19'), look: 'SAM', emo: 'sly'},
			// hands up for Milo: Pip's shoots straight up
			{t: W('T15', 'milo') + 0.08, R: {k: 'raise', off: [0, 0.04, 0]}, look: 'MILO', emo: 'grin', dur: 0.15},
			{t: W('T15', 'hands', 1) - 0.1, R: 'lap', dur: 0.3},
			{t: W('T15', 'sam'), look: 'SAM', emo: 'smile'},
			// (in the flash her sleeves hang empty)
			{t: one, look: 'TESSA'},
			{t: four, look: 'SAM', emo: 'smile'},
			{t: T('M12'), look: 'MILO', emo: 'calm'},
			{t: tFlash2, look: 'SAM', emo: 'smile'},
			{t: T('T17'), look: 'TESSA'},
			{t: T('M13'), look: 'MILO', emo: 'sly'},
			{t: T('#choice3'), look: 'SAM', emo: 'smile'},
		],
	},
	nums: [
		{t: T('S14') - 2.5, k: 'phone.MILO', v: 1, d: 0.05},
		{t: T('S14') - 2.5, k: 'phone.JADA', v: 1, d: 0.05},
		{t: T('S14') - 2.5, k: 'phone.TESSA', v: 1, d: 0.05},
		{t: T('S14'), k: 'fear', v: 0.7, d: 1},
		// the voice at the door (a soft scratch on the wood)
		{t: T('S15') + 0.05, k: 'frontShake', v: 0.18, d: 0.08},
		{t: T('S15') + 0.6, k: 'frontShake', v: 0, d: 0.4},
		{t: T('S15'), k: 'fear', v: 0.85, d: 1.5},
		{t: T('S15'), k: 'danger', v: 0.35, d: 1.5},
		{t: T('S15e') + 0.1, k: 'frontShake', v: 0.14, d: 0.08},
		{t: T('S15e') + 0.5, k: 'frontShake', v: 0, d: 0.3},
		{t: tRet, k: 'danger', v: 0, d: 1},
		// the back door is open a crack behind her, and her wet prints lead from it
		{t: tRet - 0.6, k: 'door.back', v: 0.7, d: 0.5},
		{t: tRet - 0.1, k: 'prints', v: 0.12, d: 0.02},
		{t: tRet + 0.05, k: 'prints', v: 0.7, d: 2.25},
		{t: tRet, k: 'fear', v: 0.75, d: 0.5},
		{t: T('S16'), k: 'fear', v: 0.62, d: 2},
		// Sam pushes the back door wide (lightning), slams it
		{t: W('S16', 'pump') + 4.2, k: 'door.back', v: 1.35, d: 0.9},
		{t: W('S16', 'pump') + 4.2, k: 'printsOut', v: 1, d: 0.05},
		{t: T('#backdoor') + 2.5, k: 'fear', v: 0.8, d: 1},
		{t: tSlam + 0.2, k: 'door.back', v: 0, d: 0.22},
		{t: tSlam + 0.2, k: 'fear', v: 0.95, d: 0.2},
		{t: tSlam + 0.2, k: 'danger', v: 0.5, d: 0.2},
		{t: tSlam + 1.0, k: 'danger', v: 0, d: 2},
		{t: T('T12'), k: 'fear', v: 0.6, d: 2},
		{t: T('T15'), k: 'fear', v: 0.72, d: 2},
		// the 4th hand: up out of hiding in the dark, lit by the flash, still up when she counts "four?"
		{t: tFlash - 0.8, k: 'ghostHand', v: 0.7, d: 0.7},
		{t: tFlash - 0.05, k: 'ghostHand', v: 1, d: 0.1},
		{t: four + 0.6, k: 'ghostHand', v: 0, d: 0.28},
		{t: tFlash - 0.03, k: 'noHands', v: 1, d: 0.001},
		{t: tFlash + 0.1, k: 'noHands', v: 0, d: 0.001},
		{t: tFlash, k: 'fear', v: 1, d: 0.2},
		{t: tFlash, k: 'danger', v: 0.6, d: 0.15},
		{t: tFlash + 1.5, k: 'danger', v: 0, d: 1.5},
		{t: four, k: 'danger', v: 0.7, d: 0.2},
		{t: tFlash2 + 1, k: 'danger', v: 0, d: 2},
		// flash again: no hand. Just a wet handprint on the couch
		{t: tFlash2 - 0.05, k: 'handprint', v: 1, d: 0.02},
		{t: T('T17'), k: 'fear', v: 0.75, d: 1.5},
		{t: T('#choice3'), k: 'fear', v: 0.8, d: 1},
	],
	startles: [
		{t: T('S15') + 0.1, who: NOT_PIP, k: 0.6},
		{t: tRet + 0.1, who: NOT_PIP, k: 0.55},
		{t: W('S16', 'pump') + 4.25, who: ['SAM'], k: 0.6},
		{t: tSlam + 0.25, who: NOT_PIP, k: 1},
		{t: tFlash + 0.02, who: NOT_PIP, k: 0.7},
		{t: four + 0.05, who: ['TESSA', 'MILO', 'JADA', 'BEN', 'SAM'], k: 0.6},
		{t: tFlash2 + 0.02, who: NOT_PIP, k: 0.6},
	],
};
export const _p3: Key[] = [];
