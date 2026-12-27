import {Shot} from './camera';
import {T} from './plan';
import {CAB} from './cabin';
import {KEYHOLE} from './stage';

// PART 4 shots ("Only Five Left"). Inside the closet the camera mostly sits just west of it, where the closet's
// side wall is cut away (TelScene hides it while the lens is there), so Sam can be seen whole from about a metre.
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const DZ = CAB.Z1 + 0.046; // the closet door's inside face
const tShut = T('#closet_shut');
const tOut = 405.6;
const tEye = T('#eye');
// over Sam's right shoulder from the back corner of the closet (by the coats), looking at the door
const OVER: Shot = {t: 0, k: 'cam', pos: [2.42, 1.5, 3.21], tgt: [1.98, 1.0, DZ], fov: 50};
// Sam in profile through the cut-away west wall
const SIDE: Shot = {t: 0, k: 'cam', pos: [1.02, 1.3, 3.0], tgt: [2.15, 1.12, 2.95], fov: 42};

// looking out through the keyhole (the mask is drawn by TelStory over these windows)
export const KEYHOLE_VIEWS: [number, number][] = [[W('T19', 'pip') + 0.45, tOut + 0.55]];
export const SHOTS4: Shot[] = [
	// PART 4 card: the room, the closet door standing open on the right
	{t: T('#part4'), k: 'cam', pos: [-1.9, 1.75, -1.65], tgt: [1.2, 1.0, 1.35], fov: 50},
	// "Fine. Lock me in." he goes to it (past Jada, who steps out of his way)
	{t: T('S20') - 0.1, k: 'look', pos: [1.3, 1.55, -1.25], to: 'SAM', fov: 46},
	{t: W('S20', 'if') - 0.15, k: 'look', pos: [2.35, 1.45, 0.72], to: 'SAM', fov: 40},
	// "...then you'll know it's not me." backing in; Tessa follows him over
	{t: W('S20', 'then') - 0.15, k: 'cam', pos: [2.25, 1.5, 0.5], tgt: [1.9, 1.1, 2.6], fov: 46},
	// "Deal." from inside, over his shoulder: the door swings shut on her
	{...OVER, t: T('T18') - 0.15, tgt: [1.85, 1.15, 1.75], fov: 50},
	// his phone light comes on: the door, scratched from the inside
	{...SIDE, t: tShut + 1.35},
	// "The scratches went all the way down..."
	{t: T('S21') - 0.1, k: 'pov', to: [2.04, 1.05, DZ], fov: 54},
	{...SIDE, t: W('S21', 'like') - 0.15, pos: [0.95, 1.35, 2.95], tgt: [2.0, 1.0, 2.85], tgt2: [2.0, 0.62, 2.8], fov: 46},
	// the light stutters
	{...SIDE, t: T('#phone_flicker') - 0.1, pos: [1.0, 1.25, 3.0], fov: 40},
	// "At the very bottom..." he crouches
	{...SIDE, t: T('S22') - 0.2, pos: [1.02, 0.95, 2.95], tgt: [2.0, 0.6, 2.85], fov: 44},
	// "...someone had carved a name. P. I. P."
	{t: W('S22', 'someone') - 0.15, k: 'cam', pos: [1.75, 0.24, 2.77], tgt: [2.075, 0.13, DZ], fov: 36, push: 0.12},
	// black water up through the boards, toward his feet
	{...SIDE, t: T('#water') - 0.05, pos: [1.0, 1.08, 3.0], tgt: [1.95, 0.42, 3.05], fov: 54},
	// "Something just touched my foot." (low, on the water)
	{...SIDE, t: T('S23') - 0.7, pos: [1.34, 0.32, 2.9], tgt: [1.98, 0.08, 2.94], fov: 40},
	// he's up against the coats
	{...SIDE, t: T('S23e') - 0.75, tgt: [2.2, 1.15, 3.0]},
	// voices through the door: another round. He goes down to the keyhole...
	// ...and looks out: the ring round the lantern, Pip going to Milo, a whisper
	// (the lens sits a little above the real hole so the view clears the couch back)
	{t: KEYHOLE_VIEWS[0][0], k: 'cam', pos: [KEYHOLE[0], 1.08, CAB.Z1 - 0.03], tgt: [-0.95, 1.0, -0.82], fov: 30},
	// the dark: "Wait... why is your hand so cold?" a scream
	{...SIDE, t: KEYHOLE_VIEWS[0][1], pos: [1.05, 1.05, 2.9], tgt: [1.85, 0.85, 2.95], fov: 46},
	// the light comes back... and something looks in at him
	{t: tEye + 0.05, k: 'pov', to: [KEYHOLE[0], KEYHOLE[1] + 0.004, KEYHOLE[2]], fov: 24},
	// "Your turn, Sam. Pass it on."
	{...SIDE, t: T('P15') + 0.05, pos: [1.0, 1.25, 3.0], tgt: [2.05, 1.0, 2.95], fov: 46, push: 0.08},
	// "Only five left." (the keyhole, lit again, from where he cowers)
	{t: W('P15', 'five') - 0.25, k: 'pov', to: [KEYHOLE[0], KEYHOLE[1] + 0.004, KEYHOLE[2]], fov: 30},
	// "Tessa! TESSA! Let me out!" the door shaking in its frame; Tessa runs to it, he bursts out toward us
	{t: T('S24') - 0.1, k: 'cam', pos: [2.3, 1.5, 0.5], tgt: [2.0, 1.0, 2.6], fov: 46},
	// "Where's Milo?"
	{t: T('S25') - 0.15, k: 'look', pos: [1.5, 1.45, 0.45], to: 'SAM', fov: 42},
	// "The lantern went out... and when it came back..."
		{t: T('T20') - 0.1, k: 'look', pos: [2.42, 1.5, 1.0], to: 'TESSA', fov: 40}, // over Sam's shoulder
	// "...he was just gone." Milo's phone, face up on the boards where he stood
	{t: W('T20', 'he') - 0.2, k: 'cam', pos: [-1.5, 0.85, -1.3], tgt: [-1.0, 0.1, -0.72], fov: 40, push: 0.1},
	// "See? Now we're the right number." (lantern up by her face; the lightning)
	{t: T('P16') - 0.2, k: 'look', pos: [0.35, 1.2, 0.4], to: 'PIP', fov: 40},
	// "The right number?"
	{t: T('J12') - 0.1, k: 'look', pos: [0.15, 1.4, -0.15], to: 'JADA', fov: 42},
	// "Wait... why were we ever six?" all of them, and Pip backing away with the light
	{t: W('J12', 'why') - 0.15, k: 'cam', pos: [1.12, 1.45, 1.2], tgt: [-0.1, 1.0, -0.4], fov: 50, push: 0.05}, // Jada 3/4 front (her lips read), Pip backing off facing us, Ben to the phone behind
	// Ben picks up Milo's phone
		{t: T('#phone_pick') - 0.2, k: 'cam', pos: [-1.78, 1.15, -1.58], tgt: [-0.95, 0.4, -0.62], fov: 50},
	// "Milo's phone. It was recording."
			{t: T('B06') - 0.1, k: 'look', pos: [-0.6, 0.98, -1.38], to: 'BEN', fov: 44}, // low and in front: he's looking down at the screen
	// "Play it." over Ben's shoulder, the screen and the faces round it
			{t: T('J13') - 0.15, k: 'cam', pos: [-1.25, 1.9, 0.15], tgt: [-0.72, 0.8, -0.72], fov: 46},
];
