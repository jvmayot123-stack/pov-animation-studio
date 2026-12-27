import {Shot} from './camera';
import {T} from './plan';

// =====================================================================
// PART 5 camera: the phone call (the four of them in an arc, Pip small at the lake window behind them), "there's
// no Pip" (the empty window), the photo, the lantern growing behind them, the chase in the lightning, the hiding
// behind the couch, the peek, the flare. Long-form holds; faster cuts only in the chase.
// =====================================================================
const W = (id: string, w: string, n = 0) => T(`w:${id}:${w}${n ? ':' + n : ''}`);
const F1 = 554.978;
const F3 = 564.466;
export const SHOTS5: Shot[] = [
	// from behind the huddle, over the side table: the four of them, and Pip at the lake window with her lantern
	{t: T('#part5'), k: 'cam', pos: [-0.9, 2.05, 2.2], tgt: [-0.2, 0.95, -0.9], fov: 50, push: 0.06},
	// "Jada, your phone. Now." / "It's at two percent." - the two of them, from the front
	{t: T('S28') - 0.2, k: 'cam', pos: [0.02, 1.36, -1.22], tgt: [0.0, 1.08, 0.14], fov: 44},
	// it rings: the phone in her hand, the screen lighting their faces
	{t: T('#dial') - 0.1, k: 'look', pos: [0.05, 1.8, -0.5], to: 'JADA.hand', fov: 50},
	// "Hey, kiddo!" all four, crowded round it
	{t: T('R04') - 0.05, k: 'cam', pos: [0.0, 1.42, -1.62], tgt: [0.0, 1.05, 0.18], fov: 50, push: 0.08},
	// "No. Milo's gone. We played Telephone and something-"
	{t: T('S29') - 0.15, k: 'look', pos: [0.08, 1.36, -1.08], to: 'SAM', fov: 42},
	// "You played WHAT? In the dark?" - from behind Pip, at the window, watching them
	{t: T('R05') - 0.1, k: 'look', pos: [-0.1, 1.3, -0.7], to: 'PIP', fov: 36},
	// "Sam, listen to me. Who's with you right now? Say every name."
	{t: W('R05', 'Sam') - 0.15, k: 'cam', pos: [0.0, 1.42, -1.62], tgt: [0.0, 1.05, 0.18], fov: 50, push: 0.1},
	// "Tessa... Jada... Ben... and-"
	{t: T('S30') - 0.15, k: 'look', pos: [-0.1, 1.36, -1.2], to: 'SAM', fov: 42},
	// "...Pip." her, at the window, smiling. The static: her lantern stutters and goes out
	{t: W('S30', 'Pip') - 0.12, k: 'look', pos: [0.12, 1.45, 0.85], to: 'PIP', fov: 30},
	// "Sam... there's no Pip."
	{t: T('R06') - 0.1, k: 'look', pos: [-0.1, 1.36, -1.2], to: 'SAM', fov: 40},
	// Tessa's torch swings to the window: nobody there
	{t: W('R06', 'Pip') + 0.05, k: 'cam', pos: [1.35, 1.55, 0.55], tgt: [-0.4, 1.0, -2.1], fov: 40},
	// "What? Little Pip. Our cousin. She's seven."
	{t: T('S31') - 0.15, k: 'look', pos: [0.08, 1.36, -1.08], to: 'SAM', fov: 42},
	// "I dropped off FIVE kids. You, Tessa, Milo, Jada and Ben."
	{t: T('R07') - 0.1, k: 'cam', pos: [0.0, 1.42, -1.62], tgt: [0.0, 1.05, 0.18], fov: 50, push: 0.1},
	// "There is no Pip in this family. ...Not anymore."
	{t: W('R07', 'There') - 0.2, k: 'look', pos: [-0.62, 1.36, -1.05], to: 'JADA', fov: 42},
	// "The girl in the old photo on the wall-" they turn round to it
	{t: W('R07', 'girl') - 0.35, k: 'look', pos: [0.08, 1.36, -1.08], to: 'SAM', fov: 46},
	// "...she went down to the lake in 1974 and never came back." the torch on the photo
	{t: W('R07', 'she') - 0.15, k: 'cam', pos: [1.05, 1.55, 1.05], pos2: [0.95, 1.58, 1.35], tgt: [0.55, 1.62, 2.47], fov: 44},
	// "Get away from her. Don't let her whisper to you-" their faces; the dark room behind them. The phone dies
	{t: W('R07', 'Get') - 0.2, k: 'cam', pos: [0.15, 1.6, 2.2], tgt: [0.0, 1.05, -0.2], fov: 52},
	// "Same raincoat. Same lantern." the photo, close
	{t: T('S32') - 0.3, k: 'cam', pos: [0.55, 1.62, 1.55], pos2: [0.55, 1.64, 1.95], tgt: [0.55, 1.62, 2.47], fov: 38},
	// "It was always right after Pip..."
	{t: T('J15') - 0.15, k: 'look', pos: [0.95, 1.35, -1.0], to: 'JADA', fov: 36},
	// warm light grows behind them... Pip
	{t: W('J15', 'Pip', 1) - 0.25, k: 'cam', pos: [0.15, 1.6, 2.2], tgt: [0.0, 1.05, -0.35], fov: 52, push: 0.06},
	// "Wanna play again?"
	{t: T('P17') - 0.25, k: 'look', pos: [1.0, 1.3, 0.05], to: 'PIP', fov: 36},
	// "Pip... who are you?"
	{t: T('T21') - 0.15, k: 'look', pos: [0.62, 1.4, -1.3], to: 'TESSA', fov: 42},
	// "I'm your cousin. I've always been your cousin."
	{t: T('P18') - 0.2, k: 'look', pos: [1.0, 1.36, 0.1], to: 'PIP', fov: 38},
	// "Obviously." (in Tessa's voice) - and the lantern goes out
	{t: T('T01@pipvoice') - 0.2, k: 'look', pos: [0.7, 1.22, 0.2], to: 'PIP', fov: 32},
	// in the dark, over their heads: the lightning - she's in the middle of the room... and again, halfway
	{t: T('#chase_out') + 0.22, k: 'cam', pos: [0.1, 1.95, 1.45], tgt: [0.0, 0.7, -1.0], fov: 54},
	// "Guys... help me... it's so cold down here..." under the floor: from the boards, up at them
	{t: T('M15') - 0.15, k: 'cam', pos: [0.05, 0.32, -1.15], tgt: [0.1, 1.12, 0.56], fov: 56},
	// the frames come off the wall
	{t: T('#chase_crash') - 0.08, k: 'cam', pos: [1.62, 1.5, 1.45], tgt: [0.7, 1.62, 2.47], fov: 52},
	// "Sam! Over here!" - from the hallway. Tessa holding his hand
	{t: T('T22') - 0.15, k: 'cam', pos: [1.9, 1.35, -0.75], tgt: [0.4, 1.15, 0.56], fov: 44},
	// he turns back: the lightning - she's right in front of him
	{t: F3 - 0.25, k: 'pov', to: 'PIP', fov: 52},
	// "I wanna go home!"
	{t: T('B08') - 0.2, k: 'look', pos: [-0.3, 1.3, -0.65], to: 'BEN', fov: 42},
	// round the end of the couch and down behind it
	{t: T('#hide') - 0.25, k: 'cam', pos: [0.75, 1.85, 1.15], tgt: [-0.3, 0.5, 2.05], fov: 54},
	// "Nobody breathe." Tessa, from over the couch
	{t: T('TA02') - 0.15, k: 'look', pos: [-0.85, 1.5, 1.3], to: 'TESSA', fov: 42},
	// "Ten... nine... eight... I can hear you breathing..." her small wet steps across the room
	{t: T('#count_steps') + 1.35, k: 'look', pos: [1.3, 0.55, -1.6], to: 'PIP.lap', fov: 44},
	// "Seven... six... five." the four of them behind the couch, from above
	{t: T('P20') - 0.2, k: 'cam', pos: [-0.35, 1.95, 1.2], tgt: [-0.35, 0.55, 2.02], fov: 50, push: 0.06},
	// "Five. That's a good number."
	{t: W('P20', 'Five', 1) - 0.2, k: 'look', pos: [-0.25, 1.55, 1.25], to: 'SAM', fov: 40},
	// he peeks over the back of the couch
	{t: T('#peek') + 0.05, k: 'look', pos: [-0.55, 1.3, -0.3], to: [-0.6, 1.08, 1.9], fov: 44},
	// what he sees: the dark room. The lightning: nobody
	{t: 586.343 - 0.2, k: 'pov', to: [-0.3, 0.75, -0.9], fov: 54},
	// back down. A breath. The light, right in front of him
	{t: T('#flare') - 1.3, k: 'look', pos: [0.42, 1.32, 2.35], to: [-0.6, 1.12, 1.68], fov: 50},
	// "One more game. Or I pick who's next." (choice 5 over her)
	{t: T('P21') - 0.15, k: 'pov', to: 'PIP', fov: 46},
	// "You chose: PLAY ONE LAST GAME"
	{t: T('#chose5'), k: 'look', pos: [0.42, 1.25, 2.3], to: 'SAM', fov: 40},
];
export const _F = {F1, F3};
