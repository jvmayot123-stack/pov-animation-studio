import {V3} from '../sign/kit';
import {Key} from './rig';

// shared shapes for the per-part blocking files
export type LanternK = {t: number; holder?: string | null; side?: 1 | -1; pos?: V3; on?: number; d?: number; k?: number};
export type NumK = {t: number; k: string; v: number; d?: number};
export type SceneK = {t: number; s: 'cabin' | 'black' | 'truck' | 'house'};
export type PartData = {
	keys: Record<string, Key[]>;
	lantern?: LanternK[];
	nums?: NumK[]; // cabin + lights + mood numbers: door.front, door.back, door.closet, door.bath, westOpen, frontShake, winHand, prints, puddle, handprint, tubWater, tubBubble, power, fear, danger, phone.SAM, phone.JADA ...
	scenes?: SceneK[];
	startles?: {t: number; who?: string[]; k?: number}[];
};
// an instant jump to a new place (only ever at a cut)
export const jump = (t: number, pos: V3, k: Omit<Key, 't' | 'pos' | 'dur'> = {}): Key => ({t, pos, dur: 0.001, ...k});
