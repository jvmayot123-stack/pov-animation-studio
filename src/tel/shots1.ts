import {Shot} from './camera';
import {T} from './plan';
import {KEYHOLE} from './stage';

// the shots for the cold open and Part 1 (video time)
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
export const SHOTS1: Shot[] = [
	// ---- COLD OPEN ----
	// 1. black... a small cold hand cups an ear: "One of you isn't real."
	{t: 0, k: 'cam', pos: [-0.04, 0.9, -0.88], tgt: [0.76, 0.7, 0.04], fov: 40, push: 0.08},
	// 2. the front door shakes: "OPEN THE DOOR!"
	{t: T('#co_door'), k: 'cam', pos: [-0.5, 1.95, -1.5], tgt: [-1.1, 1.0, 2.6], fov: 46},
	// ...and everyone stares at the Sam who is inside
	{t: T('#co_door') + 0.85, k: 'cam', pos: [-1.0, 1.35, 1.95], tgt: [-0.25, 0.95, 0.2], fov: 50, push: 0.08},
	// 3. inside the closet: water creeping under the door... an eye fills the keyhole
	{t: T('#co_closet'), k: 'cam', pos: [2.02, 1.05, 3.3], tgt: [1.95, 0.55, 2.62], pos2: [1.8, 0.88, KEYHOLE[2] + 0.15], tgt2: [KEYHOLE[0], KEYHOLE[1] + 0.004, KEYHOLE[2]], fov: 56, fov2: 34, dur: 5.0},
	// 4. lightning: in the window, a girl in a yellow raincoat with no face
	{t: T('#co_light'), k: 'cam', pos: [-0.62, 1.35, -1.2], tgt: [-0.68, 1.3, -3.1], fov: 40, push: 0.1},
	// 5. the lantern swings up to Pip's face, very close: "Wanna play again?"
	{t: T('#co_lantern'), k: 'pov', to: 'PIP', fov: 44},
	// ---- TITLE + PART 1 card: the cabin by the black lake ----
	{t: T('#title'), k: 'cam', pos: [-6.8, 3.3, -14.5], tgt: [0.0, 1.3, -1.5], pos2: [-6.2, 3.1, -13.3], fov: 40, dur: 6.3},
	{t: T('#p1_ext'), k: 'cam', pos: [-4.5, 1.8, -9.5], tgt: [0.2, 1.3, -1.5], pos2: [-3.9, 1.72, -8.4], fov: 44},
	// ---- inside: Uncle Ray at the door ----
	{t: T('R01') - 0.2, k: 'cam', pos: [0.5, 1.5, 1.25], tgt: [-0.8, 1.2, 0.95], fov: 50}, // from the side: Ray's face on the left, the kids in profile
	{t: W('R01', 'generator') - 0.2, k: 'cu', who: 'RAY', side: 0.35, d: 1.25, fov: 40},
	{t: T('T01') - 0.15, k: 'cu', who: 'TESSA', side: 0.4, fov: 40},
	{t: T('R02') - 0.15, k: 'ots', who: 'SAM', to: 'RAY', side: -0.3, fov: 42},
	{t: W('R02', 'door') - 0.15, k: 'cu', who: 'RAY', side: 0.15, d: 1.15, fov: 38, push: 0.06},
	{t: T('M01') - 0.15, k: 'cu', who: 'MILO', side: -0.35, fov: 40},
	{t: T('R03') - 0.1, k: 'look', pos: [-0.72, 1.5, 0.8], to: 'RAY', fov: 40}, // from Milo's side: Ray tells him, then goes
	// the door shuts; the kids in the dark
	{t: T('#door_shut') + 0.05, k: 'cam', pos: [-1.25, 1.42, 1.8], tgt: [-0.4, 0.95, 0.05], fov: 50},
	{t: T('J01') - 0.4, k: 'look', pos: [0.05, 1.28, -0.1], to: 'JADA', fov: 40}, // from Sam's side: she tells him
	{t: T('B01') - 0.2, k: 'cu', who: 'BEN', side: 0.35, fov: 42},
	{t: T('M02') - 0.15, k: 'look', pos: [0.35, 1.32, 0.95], to: 'MILO', fov: 40}, // Milo turned to Tessa: from past her shoulder, clear of her head
	// the flash: Pip is already on the couch, with a lantern that's somehow lit
	{t: T('#pip_flash'), k: 'look', pos: [1.28, 1.3, 0.42], to: 'PIP', fov: 46},
	{t: T('#pip_flash') + 1.35, k: 'cam', pos: [0.88, 1.32, 1.52], tgt: [-0.45, 1.0, 0.12], fov: 50},
	{t: T('M03') - 0.1, k: 'cu', who: 'MILO', side: 0.3, fov: 40},
	{t: T('P01') - 0.15, k: 'cu', who: 'PIP', side: 0.15, d: 1.05, fov: 38, push: 0.1},
	{t: T('P02') - 0.15, k: 'look', pos: [0.12, 1.25, -0.62], to: 'PIP', fov: 46}, // she comes in toward the lens (Sam not in the way)
	{t: T('T02') - 0.15, k: 'look', pos: [0.0, 1.45, -1.4], to: 'TESSA', fov: 44}, // fixed: the over-Pip shot started inside Sam's head and swung as Pip walked
	{t: T('P03') - 0.15, k: 'cu', who: 'PIP', side: -0.3, d: 1.0, fov: 40},
		// (S01 is Sam's inner voice: hold on Pip, the one nobody could say no to)

	
	// lining up on the rug (the master from the lake window)
	{t: T('T03') - 0.15, k: 'cam', pos: [-0.2, 1.55, -2.15], tgt: [-0.2, 0.5, 0.3], fov: 52},
	{t: T('P04') - 0.15, k: 'cu', who: 'PIP', side: 0.25, d: 1.1, fov: 40},
	{t: W('P04', 'whatever') - 0.1, k: 'cam', pos: [0.15, 0.72, -1.0], tgt: [-0.55, 0.72, 0.5], fov: 50, push: 0.06},
	{t: T('P05') - 0.15, k: 'cu', who: 'PIP', side: 0.0, d: 1.05, fov: 38, push: 0.12},
	// her small hands cup Sam's ear; drops of water fall
	{t: T('#cup_ear'), k: 'cam', pos: [-0.04, 0.9, -0.88], tgt: [0.76, 0.7, 0.04], fov: 40, push: 0.08},
		// Sam's inner voice: through his eyes, he turns to look at Pip and her small wet hands
	{t: T('S02') - 0.1, k: 'pov', to: 'PIP', fov: 56},
	// the chain, ear to ear
	{t: T('S03') - 0.55, k: 'two', who: 'SAM', b: 'TESSA', d: 0.95, fov: 42},
	{t: T('T04') - 0.55, k: 'two', who: 'TESSA', b: 'MILO', d: 0.95, fov: 42},
	{t: T('M04') - 0.55, k: 'two', who: 'MILO', b: 'JADA', d: 0.95, fov: 42},
	{t: T('J02') - 0.55, k: 'two', who: 'JADA', b: 'BEN', d: 0.95, fov: 42},
	{t: T('B02') - 0.2, k: 'cu', who: 'BEN', side: 0.3, fov: 40},
	{t: T('#thunder1'), k: 'cam', pos: [-0.2, 1.55, -2.15], tgt: [-0.2, 0.5, 0.3], fov: 52},
	{t: T('P07') - 0.1, k: 'cu', who: 'PIP', side: 0.2, d: 1.05, fov: 40},
	{t: T('M05') - 0.15, k: 'cu', who: 'MILO', side: 0.3, fov: 40},
	{t: T('T05') - 0.15, k: 'ots', who: 'MILO', to: 'TESSA', d: 0.5, side: 0.25, fov: 40}, // she says it to Milo: over his shoulder onto her face
	{t: T('J03') - 0.15, k: 'cu', who: 'JADA', side: 0.35, fov: 40},
	// every flashlight swings to YOU
	{t: T('#swing') - 0.05, k: 'pov', to: [0.0, 0.75, 0.15], fov: 50},
	{t: W('S04', 'passed') - 0.1, k: 'cu', who: 'SAM', side: 0.5, d: 1.1, fov: 40},
	{t: T('P08') - 0.1, k: 'cu', who: 'PIP', side: 0.1, d: 1.0, fov: 40, push: 0.08},
	// the gust: the window slams open, the lantern dies
	{t: T('#blowout'), k: 'cam', pos: [1.9, 1.75, -1.6], tgt: [-1.2, 0.7, 0.6], fov: 52},
	// pitch black... your own voice, right behind your ear
	{t: T('S05') - 0.6, k: 'cu', who: 'SAM', side: 0.15, d: 0.95, fov: 36, push: 0.12},
	{t: T('S06') - 0.15, k: 'look', pos: [1.45, 0.98, 0.6], to: 'SAM', fov: 42}, // he spins toward the voice: just off the lens
	// a match scrapes: Pip, two steps away, smiling
	{t: T('#relight') - 0.1, k: 'pov', to: 'PIP.chest', fov: 46},
	
	// CHOICE 1
	{t: T('#choice1'), k: 'cam', pos: [-0.2, 1.4, -1.9], tgt: [0.25, 0.75, 0.0], pos2: [-0.05, 1.3, -1.5], fov: 46},
	{t: T('#chose1'), k: 'cu', who: 'SAM', side: 0.2, d: 1.6, fov: 30, push: 0.08},
];
