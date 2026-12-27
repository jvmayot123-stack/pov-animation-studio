import {Shot} from './camera';
import {T} from './plan';

// PART 2 shots
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
// the open closet door (about 1.35 rad): centre of the rules side, which faces the room (-x)
const DOOR_C: [number, number, number] = [2.41, 1.2, 2.23];
export const SHOTS2: Shot[] = [
	// PART 2 card over the circle
	{t: T('#part2'), k: 'cam', pos: [-0.2, 1.95, -2.2], tgt: [-0.2, 0.4, 0.25], fov: 52},
	{t: T('S07') - 0.15, k: 'look', pos: [0.08, 1.0, 1.16], to: 'SAM', fov: 40}, // he tells Tessa: from her side, clear of her head
	{t: T('T06') - 0.15, k: 'look', pos: [1.0, 1.6, -0.65], to: 'TESSA', fov: 44}, // she snaps at Sam and gets up: in front of her, above Sam's head
	// everybody swaps places: the master from the lake window
	{t: T('T06e') - 0.3, k: 'cam', pos: [-0.2, 2.0, -2.25], tgt: [-0.2, 0.4, 0.2], fov: 54},
	// the new line, ear to ear
	{t: T('T07') - 0.2, k: 'two', who: 'TESSA', b: 'JADA', d: 0.95, fov: 42},
	{t: T('J04') - 0.5, k: 'two', who: 'JADA', b: 'MILO', d: 0.95, fov: 42},
	{t: T('M06') - 0.5, k: 'two', who: 'MILO', b: 'PIP', d: 0.95, fov: 42},
	{t: T('P09') - 0.5, k: 'two', who: 'PIP', b: 'BEN', d: 1.15, fov: 40, push: 0.1},
	{t: T('B03') - 0.5, k: 'two', who: 'BEN', b: 'SAM', d: 0.95, fov: 42},
	{t: T('S08') - 0.2, k: 'cu', who: 'SAM', side: 0.1, d: 1.05, fov: 38, push: 0.1},
	{t: T('T08') - 0.15, k: 'cu', who: 'TESSA', side: 0.3, fov: 40},
	{t: T('P10') - 0.15, k: 'look', pos: [-0.35, 0.88, 0.15], to: 'PIP', fov: 44}, // Pip tells on Milo: in front of her, clear of the couch
	{t: T('M07') - 0.2, k: 'cu', who: 'MILO', side: 0.3, fov: 42},
	{t: T('J05') - 0.15, k: 'cu', who: 'JADA', side: 0.2, fov: 40, push: 0.08},
	// the closet door creaks open on its own
	{t: T('#closet_swing'), k: 'cam', pos: [1.4, 1.35, -0.6], tgt: [2.15, 1.0, 2.5], fov: 44, push: 0.1},
	{t: T('#closet_swing') + 1.35, k: 'look', pos: [1.0, 1.75, 0.2], to: 'JADA', fov: 50}, // "Guys... look at the closet door": high, over Milo's head, so he never covers her
	{t: T('#sweep') + 0.3, k: 'look', pos: [2.3, 1.7, -1.8], to: 'JADA', fov: 46}, // from the kitchen: she comes round the circle towards us, then on to the closet; nobody between
	// the rules, scratched into the inside of the door
	{t: T('J07') - 0.2, k: 'cam', pos: [1.45, 1.4, 2.38], tgt: [DOOR_C[0], 1.62, DOOR_C[2]], tgt2: [DOOR_C[0], 1.2, DOOR_C[2]], fov: 40, dur: 4.6},
	{t: W('J07', 'never', 1) - 1.6, k: 'cu', who: 'JADA', side: 0.25, d: 1.0, fov: 38},
	{t: W('J07', 'never', 1) - 0.1, k: 'cam', pos: [1.5, 1.2, 2.36], tgt: [DOOR_C[0], 0.98, DOOR_C[2]], fov: 38, push: 0.12},
	{t: T('M08') - 0.15, k: 'cu', who: 'MILO', side: -0.2, fov: 40},
	{t: T('T09') - 0.15, k: 'cu', who: 'TESSA', side: 0.25, fov: 40},
	{t: T('T09e') + 0.05, k: 'cu', who: 'BEN', side: 0.3, fov: 40},
	// scratched from the inside... and a name: P I P
	{t: W('B04', 'scratched') - 0.1, k: 'cam', pos: [1.62, 0.62, 2.32], tgt: [DOOR_C[0], 0.25, DOOR_C[2]], fov: 40, push: 0.12},
	{t: T('P11') - 0.15, k: 'cam', pos: [0.4, 0.98, -0.5], tgt: [0.12, 0.62, 0.56], fov: 44},
	// she goes off down the dark hall
	{t: T('#pip_leaves'), k: 'cam', pos: [4.45, 1.22, 1.08], tgt: [1.6, 0.82, 0.78], fov: 50},
	{t: T('T10') - 0.1, k: 'cu', who: 'TESSA', side: 0.4, fov: 40},
	// KNOCK KNOCK KNOCK
	{t: T('#knock1'), k: 'cam', pos: [0.7, 1.75, -0.9], tgt: [-1.1, 1.05, 2.6], fov: 44},
	{t: T('#knock1') + 1.6, k: 'cam', pos: [-1.22, 1.45, 2.08], tgt: [0.05, 0.95, 0.0], fov: 52},
	// ...everyone turns, slowly, to look at YOU
	{t: T('#turn') - 0.1, k: 'cam', pos: [1.6, 1.5, -0.95], tgt: [-0.35, 1.0, 0.45], fov: 48, push: 0.08},
	{t: T('S10') + 0.6, k: 'cu', who: 'SAM', side: 0.15, d: 1.1, fov: 38, push: 0.12},
	{t: T('M09') - 0.15, k: 'cu', who: 'MILO', side: 0.3, fov: 40},
	{t: T('S11') - 0.25, k: 'cu', who: 'SAM', side: 0.45, d: 1.2, fov: 42},
	{t: T('T11') - 0.15, k: 'cu', who: 'TESSA', side: 0.3, fov: 40},
	{t: T('J08') - 0.15, k: 'cu', who: 'JADA', side: -0.25, fov: 40},
	// Tessa creeps to the door
	{t: T('#creep'), k: 'look', pos: [-1.95, 1.55, -1.15], to: 'TESSA', fov: 46},
	{t: T('TA01') - 0.1, k: 'cam', pos: [-1.05, 1.36, 2.52], tgt: [-1.1, 1.1, 1.5], fov: 62, push: 0.06},
	{t: T('#wait_rain'), k: 'cam', pos: [-0.3, 1.6, 0.95], tgt: [-1.1, 1.15, 2.45], fov: 44, push: 0.12},
	{t: T('S12') - 0.15, k: 'cam', pos: [-0.72, 1.25, 1.6], tgt: [-1.1, 1.15, 2.55], fov: 46},
	{t: T('M10') - 0.15, k: 'cu', who: 'MILO', side: 0.2, fov: 40},
	{t: T('J09') - 0.15, k: 'cu', who: 'JADA', side: 0.3, fov: 40, push: 0.08},
	// the knob rattles
	{t: T('#rattle'), k: 'cam', pos: [-0.72, 1.05, 1.95], tgt: [-0.75, 1.0, 2.6], fov: 40},
	{t: T('S13') - 0.05, k: 'cam', pos: [-1.25, 1.5, 2.05], tgt: [0.05, 0.95, 0.0], fov: 52},
	// tap... tap... a small wet hand on the west window
	{t: T('#tap'), k: 'cam', pos: [-1.55, 1.42, 1.25], tgt: [-3.2, 1.38, 1.22], fov: 40, push: 0.14},
	{t: T('J10') - 0.15, k: 'cu', who: 'JADA', side: 0.3, fov: 40},
	// CHOICE 2
	{t: T('#choice2'), k: 'cam', pos: [-0.3, 1.6, -0.9], tgt: [-1.1, 1.05, 2.6], fov: 48},
	{t: T('#chose2'), k: 'cu', who: 'TESSA', side: 0.3, d: 1.4, fov: 32, push: 0.08},
];
