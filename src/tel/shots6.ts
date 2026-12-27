import {Shot} from './camera';
import {T} from './plan';
import {FB, tHand, tSplashL, tOutM, tHead, tPrints, tNext} from './b6';

// =====================================================================
// PART 6 camera: the circle on the rug (the lake window behind the camera, the five of them round the lantern),
// the whisper going round, the water, her burst; the run down the hall, the tub (from across it, faces to the
// lens), Ray, the count-off (his eyes going along them), the footprints; then Sam's front door in daylight.
// Long-form holds, faster cuts only for the burst and the rescue.
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const SAM_CU = {k: 'look' as const, pos: [0.05, 1.06, -1.02] as [number, number, number], to: 'SAM', fov: 40};
const PIP_CU = {k: 'look' as const, pos: [-0.52, 0.92, -0.62] as [number, number, number], to: 'PIP', fov: 34};
const TUB_X = {k: 'cam' as const, pos: [9.27, 1.18, 0.76] as [number, number, number], tgt: [8.2, 0.95, 0.76] as [number, number, number], fov: 62};
const RAY_CU = {k: 'look' as const, pos: [8.35, 1.5, 0.42] as [number, number, number], to: 'RAY', fov: 32};
// the count-off, from where Ray stands: his eyes go along them, one head at a time
const CO: [number, number, number] = [7.27, 1.6, 0.7];
const HT: [number, number, number] = [7.63, 1.3, 1.64], HJ: [number, number, number] = [8.01, 1.2, 1.27], HB: [number, number, number] = [8.16, 1.18, 0.72];
const HM: [number, number, number] = [7.95, 1.22, 0.24], HS: [number, number, number] = [7.53, 1.22, 0.05];
const SAM_H = {k: 'look' as const, pos: [0.12, 1.4, 1.35] as [number, number, number], to: 'SAM', fov: 38};
const MOM_H = {k: 'look' as const, pos: [0.5, 1.42, 2.2] as [number, number, number], to: 'MOM', fov: 36};
export const SHOTS6: Shot[] = [
	// the card, over the circle from the lake side: five of them round the lantern
	{t: T('#part6'), k: 'cam', pos: [-0.2, 2.1, -2.3], tgt: [-0.2, 0.45, -0.1], fov: 50, push: 0.06},
	// (thinking) "It loved the game. It never broke the rules."
	{t: T('S33') - 0.1, ...SAM_CU, push: 0.08},
	// "Pip always said: whatever you hear, you pass it on."
	{t: W('S33', 'Pip') - 0.15, ...PIP_CU},
	// "The first one can say anything..." low, across the lantern: all five
	{t: W('S33', 'first') - 0.35, k: 'cam', pos: [-0.2, 0.55, -1.95], tgt: [-0.2, 0.55, 0.05], fov: 58, push: 0.05},
	// "...but the last one has to say exactly what they heard. Out loud."
	{t: W('S33', 'But') - 0.1, k: 'look', pos: [0.12, 1.0, -1.25], to: 'SAM', fov: 34, push: 0.1},
	// "Okay, Pip. One last game. But I pick the line." (from Pip's side)
	{t: T('S34') - 0.15, k: 'look', pos: [-0.72, 0.98, -0.6], to: 'SAM', fov: 34},
	// "Okay!"
	{t: T('P22') - 0.12, ...PIP_CU},
	// "I go first. Then Tessa, Jada, Ben... and Pip goes last." the whole circle
	{t: T('S35') - 0.12, k: 'cam', pos: [-1.1, 1.6, -2.15], tgt: [0.0, 0.55, 0.1], fov: 50},
	// "...Last?" / "No. I always go first."
	{t: T('P23') - 0.15, k: 'look', pos: [-0.6, 0.9, -0.62], to: 'PIP', fov: 30, push: 0.1},
	// "Your rules, Pip. No changing it."
	{t: T('S36') - 0.15, ...SAM_CU},
	// "That's the rule. Whatever you hear, you pass it on. You said it." over Pip's shoulder
	{t: T('S37') - 0.12, k: 'cam', pos: [-1.78, 1.15, -0.6], tgt: [0.6, 0.75, -0.3], fov: 42},
	// "...Okay."
	{t: T('P25') - 0.12, ...PIP_CU},
	// the black water comes up through the boards, from under her
	{t: T('#water_rise') + 0.05, k: 'cam', pos: [0.35, 0.28, -1.75], tgt: [-0.7, 0.12, -0.25], fov: 52},
	// the whisper: Sam to Tessa
	{t: T('S38') - 0.55, k: 'cam', pos: [-0.15, 1.05, -0.85], tgt: [0.72, 0.82, 0.0], fov: 40},
	// Tessa to Jada
	{t: T('T23') - 0.5, k: 'cam', pos: [0.15, 1.05, -0.6], tgt: [0.17, 0.8, 0.47], fov: 42},
	// Jada to Ben
	{t: T('J16') - 0.5, k: 'cam', pos: [-0.5, 1.05, -0.65], tgt: [-0.57, 0.8, 0.47], fov: 42},
	// Ben to Pip
	{t: T('B09') - 0.5, k: 'cam', pos: [0.0, 1.0, -0.3], tgt: [-1.14, 0.75, 0.0], fov: 40},
	// her cold hand clamps onto his wrist
	{t: W('B09', 'real') - 0.05, k: 'cam', pos: [-0.6, 0.55, -0.1], tgt: [-1.16, 0.33, 0.02], fov: 40},
	// ...he says it anyway
	{t: W('B09', 'Give') - 0.2, k: 'cam', pos: [-0.5, 0.9, -0.05], tgt: [-1.2, 0.7, -0.14], fov: 42},
	// the lantern flickers
	{t: T('#flicker') - 0.05, k: 'cam', pos: [-0.2, 1.7, -2.2], tgt: [-0.2, 0.5, -0.1], fov: 46},
	// "That's... not... fair..." (low)
	{t: T('P26') - 0.12, k: 'look', pos: [-0.62, 0.62, -0.78], to: 'PIP', fov: 40},
	// "Say it! Out loud! That's the game!"
	{t: T('S39') - 0.12, ...SAM_CU},
	// she stands up (from low)
	{t: T('P27') - 0.12, k: 'look', pos: [-0.3, 0.45, -0.55], to: 'PIP', fov: 46},
	// "Give... Milo... BACK!"
	{t: W('P27', 'Give') - 0.15, k: 'look', pos: [-0.72, 1.0, -0.42], to: 'PIP', fov: 32, push: 0.12},
	// for one flicker: her real face
	{t: FB - 0.38, k: 'look', pos: [-0.68, 1.02, -0.44], to: 'PIPD', fov: 30},
	// she bursts into lake water
	{t: FB - 0.02, k: 'cam', pos: [0.6, 1.5, -1.9], tgt: [-1.1, 0.6, -0.2], fov: 52},
	// the lights come back on: the puddle, her cold lantern
	{t: FB + 1.4, k: 'cam', pos: [-0.2, 1.75, -2.25], tgt: [-0.45, 0.4, -0.1], fov: 50},
	// Sam... then the splash, down the hall
	{t: T('#bath_run') - 0.35, ...SAM_CU},
	// they get up and run for the hallway
	{t: T('#bath_run') + 0.7, k: 'cam', pos: [3.05, 1.6, 1.2], tgt: [0.2, 0.6, 0.15], fov: 52},
	// down the hall, into the bathroom (from inside it, past the tub)
	{t: T('#bath_run') + 2.6, k: 'cam', pos: [3.0, 1.55, 1.15], tgt: [7.2, 1.05, 0.65], fov: 46},
	// the tub: black water, bubbling... a hand
	{t: tHand - 0.75, k: 'cam', pos: [8.78, 1.45, 1.76], tgt: [8.68, 0.62, 0.62], fov: 46},
	// "Grab his hand! PULL!" / "I've got him!" from across the tub: their faces
	{t: T('S40') - 0.1, ...TUB_X, push: 0.08},
	// "He's slipping! I can't hold him!"
	{t: T('TA03') - 0.12, k: 'look', pos: [9.27, 1.02, 1.42], to: 'TESSA', fov: 40},
	// "Something's still holding him!"
	{t: T('J17') - 0.12, k: 'look', pos: [8.52, 1.3, 0.02], to: 'JADA', fov: 36},
	// Ben steps up with her lantern
	{t: T('#ben_step') - 0.1, k: 'look', pos: [9.2, 1.45, 1.85], to: 'BEN', fov: 44},
	// "Game's over, Pip! LET HIM GO!"
	{t: T('B10') - 0.12, k: 'look', pos: [8.9, 0.98, 1.0], to: 'BEN', fov: 36},
	// he throws it in
	{t: T('#throw') - 0.05, k: 'cam', pos: [9.2, 1.7, -0.45], tgt: [8.4, 0.75, 1.0], fov: 54},
	// it hits the water: hiss, steam
	{t: tSplashL - 0.25, k: 'cam', pos: [8.75, 1.95, 0.5], tgt: [8.76, 0.55, 1.0], fov: 44},
	// they pull...
	{t: tSplashL + 1.3, ...TUB_X},
	// Milo comes up out of the black water
	{t: tOutM - 0.05, k: 'cam', pos: [7.3, 1.9, 0.75], tgt: [8.7, 0.85, 0.75], fov: 56},
	// "Guys?! It pulled me down! There was a whole lake under there!"
	{t: T('M16') - 0.15, k: 'look', pos: [7.74, 1.55, 0.82], to: 'MILO', fov: 36},
	// "Milo!"
	{t: T('T25') - 0.15, k: 'cam', pos: [8.4, 1.5, -0.38], tgt: [8.42, 1.2, 0.95], fov: 46},
	// headlights through the window
	{t: tHead - 0.02, k: 'cam', pos: [7.3, 1.7, -0.4], tgt: [8.35, 1.05, 1.15], fov: 54},
	// Uncle Ray runs in with the gas can
	{t: tHead + 1.68, k: 'cam', pos: [6.9, 1.5, 0.3], tgt: [3.0, 1.0, 0.75], fov: 46},
	// "Count off. Now." (over their heads)
	{t: T('R08') - 0.2, ...RAY_CU, fov: 34},
	// "One." "Two." "Three." "Four." "Five." his eyes along them
	{t: T('T26') - 0.3, k: 'cam', pos: CO, tgt: HT, fov: 50},
	{t: T('J18') - 0.55, k: 'cam', pos: CO, tgt: HT, tgt2: HJ, arc: true, fov: 50, dur: 0.6},
	{t: T('B11') - 0.55, k: 'cam', pos: CO, tgt: HJ, tgt2: HB, arc: true, fov: 50, dur: 0.6},
	{t: T('M17') - 0.55, k: 'cam', pos: CO, tgt: HB, tgt2: HM, arc: true, fov: 50, dur: 0.6},
	{t: T('S41') - 0.55, k: 'cam', pos: CO, tgt: HM, tgt2: HS, arc: true, fov: 50, dur: 0.6},
	// nobody says six
	{t: T('#silence6') - 0.02, k: 'cam', pos: [9.2, 1.75, -0.45], tgt: [7.4, 1.0, 1.0], fov: 54},
	// "Five. Good. Nobody ever plays Telephone in this cabin again."
	{t: T('R09') - 0.15, ...RAY_CU},
	// "Uncle Ray... who was Pip?"
	{t: T('S42') - 0.15, k: 'look', pos: [7.16, 1.4, 0.36], to: 'SAM', fov: 44},
	// "My big sister. She loved that game more than anything."
	{t: T('R10') - 0.15, ...RAY_CU, push: 0.1},
	// "...my dad scratched the rules into that closet door"
	{t: W('R10', 'scratched') - 0.2, k: 'cam', pos: [1.45, 1.4, 2.38], tgt: [2.41, 1.62, 2.23], fov: 42, push: 0.08},
	// "so nobody would ever play it again."
	{t: W('R10', 'so') - 0.15, k: 'look', pos: [5.7, 1.55, 0.95], to: 'RAY', fov: 36},
	// "So... she's gone now. Right?"
	{t: T('M18') - 0.15, k: 'look', pos: [7.3, 1.42, 0.55], to: 'MILO', fov: 36},
	// wet footprints, one by one, down the hall
	{t: tPrints - 0.02, k: 'cam', pos: [7.25, 0.42, 1.0], tgt: [4.0, 0.15, 0.68], fov: 46},
	// "...Let's go home."
	{t: T('R11') - 0.15, ...RAY_CU},
	// THE NEXT DAY: Sam's house, from the street
	{t: tNext + 1.5, k: 'cam', pos: [-1.2, 1.5, 8.6], tgt: [0.0, 1.4, 0.8], fov: 46},
	// "Sam! You're home! How was the cabin?"
	{t: T('MO01') - 0.2, k: 'look', pos: [0.95, 1.55, 3.4], to: 'MOM', fov: 28},
	// "...Long story."
	{t: T('S43') - 0.15, ...SAM_H},
	// "Well, guess what?"
	{t: T('MO02') - 0.15, ...MOM_H},
	// "Pip's staying with us this week! Isn't that fun?" (on Sam)
	{t: W('MO02', 'Pip') - 0.1, ...SAM_H},
	// "...Mom. Who's Pip?"
	{t: T('S44') - 0.15, ...SAM_H, fov: 32, push: 0.1},
	// "Your little cousin, silly. Pip!"
	{t: T('MO03') - 0.15, ...MOM_H},
	// she steps out from behind Mom
	{t: T('#pip_steps') - 0.1, k: 'cam', pos: [0.08, 1.25, 3.3], tgt: [0.25, 1.35, 0.3], fov: 40},
	// "Wanna play Telephone?"
	{t: T('P28') - 0.3, k: 'look', pos: [0.42, 1.3, 1.35], to: 'PIP', fov: 34, push: 0.12},
];
