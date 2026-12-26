import type React from 'react';
import type {KidLook, KidPose} from './Kid';
import type {V3} from './kit';

export type Actor = {key: string; look: KidLook; pose: KidPose; pos: V3; scale?: number};
export type Frame = {
	t: number;
	actors: Actor[];
	heroKeys: string[];
	tg: Record<string, V3>;
	extra?: React.ReactNode;
	heroExtra?: React.ReactNode;
	crowdNode?: React.ReactNode;
	grey: number;
	rainT: number;
	frozen: boolean;
};
export type Shot = {
	t: number;
	k: 'look' | 'cam' | 'pov' | 'cu' | 'face' | 'track';
	pos?: V3;
	pos2?: V3;
	tgt?: V3;
	tgt2?: V3;
	to?: string;
	who?: string;
	side?: number;
	d?: number;
	dy?: number;
	off?: V3;
	fov?: number;
	fov2?: number;
	dur?: number;
	keep?: boolean;
	shake?: number;
	roll?: number;
	world?: boolean;
	lids?: boolean;
};
