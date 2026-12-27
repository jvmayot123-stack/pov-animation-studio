import {V3} from '../sign/kit';
import {CAB} from './cabin';

// named places in Uncle Ray's cabin (metres; +z = south / the front door, -z = north / the lake)
export const ARC_C: V3 = [-0.2, 0, -0.55];
// six seats in an arc on the south half of the rug, facing its middle; seat 0 is at +x (screen-left from the lake side)
export const seat = (i: number, r = 1.15): V3 => {
	const a = ((80 - i * 32) * Math.PI) / 180;
	return [ARC_C[0] + Math.sin(a) * r, 0, ARC_C[2] + Math.cos(a) * r];
};
export const LAN_MID: V3 = [-0.2, 0, -0.42]; // where the lantern sits during the games
export const DOOR_IN: V3 = [-1.1, 0, 2.2];
export const DOOR_OUT: V3 = [-1.1, 0, 3.5];
export const DOOR_FACE: V3 = [-1.1, 1.2, CAB.Z1]; // the front door itself
export const COUCH_PIP: V3 = [0.47, 0, 1.18]; // east cushion of the couch (sit there with y = 0.545)
export const COUCH_Y = 0.545;
export const PHOTO74: V3 = [0.55, 1.66, CAB.Z1 - 0.13];
export const CLOSET_DOOR: V3 = [2.1, 1.0, CAB.Z1];
export const CLOSET_IN: V3 = [2.08, 0, 3.08]; // standing inside the closet
export const KEYHOLE: V3 = [1.8, 0.875, CAB.Z1 + 0.02 + 0.025 + 0.012]; // on the inside face
export const BACK_DOOR: V3 = [2.05, 1.0, CAB.Z0];
export const BACK_IN: V3 = [2.05, 0, -2.05];
export const WEST_WIN: V3 = [CAB.X0, 1.45, 1.3];
export const LAKE_WIN: V3 = [-0.4, 1.45, CAB.Z0];
export const HALL0: V3 = [3.6, 0, 0.7];
export const HALL1: V3 = [6.8, 0, 0.7];
export const BATH_IN: V3 = [7.7, 0, 1.2];
export const TUB_C: V3 = [8.78, 0, 0.75];
// behind the couch (between its back and the south wall): four hiding spots
export const BEHIND = (i: number): V3 => [-0.95 + i * 0.5, 0, 2.08];
