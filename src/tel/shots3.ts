import {Shot} from './camera';
import {T} from './plan';

// PART 3 shots ("The Vote")
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const GHOST: [number, number, number] = [-0.55, 1.22, 1.84];
const tFlash = 345.64;
const four = W('T16', 'four');
// the vote master: over Tessa's shoulder from the lake side, the couch (and what's behind it) in the back
// (high, so the hands and heads in front never cover the couch back)
const VOTE: Shot = {t: 0, k: 'cam', pos: [0.45, 2.15, -2.2], tgt: [-0.05, 0.75, 0.8], fov: 50};
// the reverse: high over the couch end, looking at Tessa's face over the circle, so her lips read while the hands go up
const FRONT: Shot = {t: 0, k: 'cam', pos: [-0.2, 2.2, 1.0], tgt: [-0.3, 0.85, -0.55], fov: 50};
export const SHOTS3: Shot[] = [
	// PART 3 card: the front door, Tessa by it, the others frozen
	{t: T('#part3'), k: 'cam', pos: [0.95, 1.6, -0.9], tgt: [-1.0, 1.05, 1.9], fov: 50},
	// "Don't open it. Please." Sam comes to her (seen from by the door)
	{t: T('S14') - 0.35, k: 'look', pos: [0.7, 1.5, 1.4], to: 'SAM', fov: 44}, // he begs from where he stands, then hurries off to her: from above the couch, clear of Ben and Milo
	{t: W('S14', 'whispered') - 0.35, k: 'look', pos: [-2.2, 1.6, 1.0], to: 'SAM', fov: 46}, // he hurries towards us, round Milo
	{t: W('S14', 'knows') - 0.25, k: 'look', pos: [-0.5, 1.5, 1.5], to: 'SAM', fov: 48}, // at Tessa's side: his face as he begs
	// his own voice outside: she goes to the door
	{t: T('S15') - 0.1, k: 'cam', pos: [1.2, 1.5, 2.1], pos2: [0.72, 1.4, 2.12], tgt: [-0.85, 1.05, 2.25], tgt2: [-0.72, 1.0, 2.47], fov: 46, fov2: 40}, // eases in on her hand at the knob
	
	{t: W('S15', 'let') - 0.15, k: 'look', pos: [-0.1, 1.42, 1.4], to: 'SAM', fov: 44},
	// footsteps from the kitchen... Pip walks out of the dark, dripping
	{t: T('#pip_return') - 0.05, k: 'cam', pos: [-1.2, 1.35, 1.78], tgt: [1.5, 0.85, -1.55], fov: 44, push: 0.1},
	// the wet little prints behind her, all the way from the back door
	{t: T('#pip_return') + 1.45, k: 'cam', pos: [0.15, 0.38, -0.55], tgt: [1.9, 0.25, -2.35], fov: 48},
		{t: T('#pip_return') + 2.65, k: 'cu', who: 'PIP', side: 0.3, fov: 40, push: 0.08},
	{t: W('J11', 'is') - 0.3, k: 'cu', who: 'JADA', side: 0.3, fov: 40},
	{t: T('P12') - 0.15, k: 'cu', who: 'PIP', side: 0.15, d: 1.05, fov: 40, push: 0.1},
	// "We didn't have running water." Sam follows the prints
	{t: T('S16') + 0.2, k: 'look', pos: [0.2, 1.45, -1.55], to: 'SAM', fov: 46},
	// the pump
	{t: W('S16', 'pump') - 0.3, k: 'cam', pos: [2.2, 1.35, -1.2], tgt: [2.9, 1.05, -1.7], fov: 40, push: 0.1},
	// the trail of prints from the back door; Sam walks along it, right past Pip
	{t: W('S16', 'pump') + 1.0, k: 'cam', pos: [1.75, 1.25, -2.3], tgt: [0.3, 0.35, -0.9], fov: 50},
	// he pushes the back door wide (lightning)
	{t: W('S16', 'pump') + 2.25, k: 'cam', pos: [0.55, 1.45, -1.95], tgt: [1.85, 1.0, -2.25], fov: 50, push: 0.06},
	// POV: the back steps, the rain, the lake, little wet prints coming UP from the water
	{t: W('S16', 'pump') + 3.95, k: 'pov', to: [2.1, -0.15, -9.6], fov: 54},
	// SLAM
	{t: T('#slam_back'), k: 'cam', pos: [0.6, 1.3, -0.95], tgt: [1.95, 1.0, -2.2], fov: 44},
	{t: T('#slam_back') + 1.6, k: 'look', pos: [1.65, 1.3, -2.05], to: 'SAM', fov: 42},
	{t: T('B05') - 0.15, k: 'cu', who: 'BEN', side: 0.3, fov: 40},
	{t: T('S18') - 0.15, k: 'look', pos: [0.2, 1.4, 0.75], to: 'SAM', fov: 32}, // tighter: his lie has to read on his face
	// THE VOTE
	{...VOTE, t: T('#turn_rug')},
	{t: T('T12') - 0.15, k: 'cu', who: 'TESSA', side: 0.25, d: 1.2, fov: 42},
	{t: W('T12', 'two') + 0.12, k: 'cam', pos: [-0.75, 1.55, -1.6], tgt: [-0.05, 0.95, 0.3], fov: 54}, // after her line: stays on her face till she's said it
	{t: T('M11') - 0.15, k: 'cu', who: 'MILO', side: 0.3, fov: 40},
	{t: T('T13') + 0.3, k: 'cu', who: 'TESSA', side: -0.25, d: 1.2, fov: 42, push: 0.08},
	{t: T('P13') - 0.15, k: 'cu', who: 'PIP', side: 0.2, d: 1.1, fov: 40},
		{t: T('T14') - 0.15, k: 'cu', who: 'TESSA', side: 0.25, d: 1.3, fov: 42, push: 0.06},
	// the closet (the rules still scratched inside the open door)
	{t: W('T14', 'Until') - 0.15, k: 'cam', pos: [0.8, 1.4, 0.9], tgt: [2.2, 1.0, 2.75], fov: 46},
	{t: T('S19') - 0.15, k: 'look', pos: [-0.12, 1.31, -0.68], to: 'SAM', fov: 40}, // fixed: Sam pleads toward Tessa (and the lens)
	// hands up for Milo... hands up for Sam
		{...FRONT, t: T('T15') - 0.05},
	// lightning: Pip's sleeves hang empty...
	{t: tFlash - 0.34, k: 'cu', who: 'PIP', side: 0.2, d: 1.15, fov: 40},
	// ...and a 4th small pale hand is up behind the couch
	{t: tFlash + 0.3, k: 'cam', pos: [-0.25, 1.3, 0.4], tgt: GHOST, fov: 42},
	// one... two... three...
		{t: W('T16', 'One,') - 0.25, k: 'cu', who: 'TESSA', side: -0.3, d: 1.3, fov: 42},
	// four?
	{t: four - 0.2, k: 'cam', pos: [-0.15, 1.35, 0.45], tgt: GHOST, fov: 40, push: 0.12},
	// "Did everybody see that?!" - Milo 3/4 front, between where he faces and where he points (the arm goes past the lens)
	{t: T('M12') + 0.2, k: 'look', pos: [-0.45, 1.3, 0.78], to: 'MILO', fov: 44},
	// flash again: no hand. A wet handprint on the couch, and Pip with her hands in her lap
	{t: T('#flash2'), k: 'cam', pos: [-0.2, 1.4, -0.2], tgt: [-0.1, 0.85, 1.4], fov: 50, push: 0.1},
	{t: T('T17') - 0.15, k: 'cu', who: 'TESSA', side: 0.3, d: 1.2, fov: 40},
	// "Sam, come on, man."
	{t: T('M13') - 0.15, k: 'look', pos: [1.45, 1.42, -0.55], to: 'MILO', fov: 42}, // over Sam's shoulder
	// CHOICE 3
	{t: T('#choice3'), k: 'cu', who: 'SAM', side: 0.3, d: 1.3, fov: 38, push: 0.08},
	// you chose: lock yourself in (from inside the closet, looking out at Sam)
	{t: T('#chose3'), k: 'cam', pos: [2.1, 1.3, 3.3], tgt: [0.9, 1.1, -0.05], fov: 50},
];
