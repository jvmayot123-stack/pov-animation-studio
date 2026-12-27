import React from 'react';
import * as THREE from 'three';
import {Part} from '../sign/Kid';
import {G, mat} from '../sign/toon';
import {V3, hash, clamp01} from '../sign/kit';

// Part 6 props: the black lake water over the living-room floor, Pip's puddle, wet footprints down the hall,
// Uncle Ray's gas can, drips off Pip's raincoat. Every one a pure function of its inputs (no state).
const q = (v: number, n = 8) => Math.round(v * n) / n;

// black lake water up through the boards: it spreads out from under Pip until it covers the whole floor,
// with slow rings round each of them sitting in it (one unit disc, scaled: no per-frame geometry)
export const RoomWater: React.FC<{v: number; t: number; from: V3; rings: V3[]}> = ({v, t, from, rings}) => {
	if (v < 0.01) return null;
	const R = 0.15 + 5.6 * v * v * (3 - 2 * v);
	const y = 0.014 + 0.018 * v;
	return (
		<group>
			<mesh position={[from[0], y, from[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={R} geometry={G.circle(1, 72)} material={mat('#07121b', {sheen: true})} receiveShadow />
			{/* its spreading edge: a thin pale wet line */}
			{v < 0.98 ? <mesh position={[from[0], y + 0.002, from[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={R} geometry={G.torus(1, 0.004, Math.PI * 2, 72)} material={mat('#5d7890', {opacity: 0.75})} /> : null}
			{rings.map((p, j) => {
				const d = Math.hypot(p[0] - from[0], p[2] - from[2]);
				if (d > R - 0.2) return null;
				return [0, 1].map((i) => {
					const u = (t * 0.45 + i / 2 + hash(j * 3.3) * 0.5) % 1;
					const o = q(0.55 * (1 - u) * clamp01((R - d - 0.2) / 0.4));
					if (o <= 0) return null;
					return <mesh key={j + '_' + i} position={[p[0], y + 0.003, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={0.22 + u * 0.55} geometry={G.torus(1, 0.012, Math.PI * 2, 40)} material={mat('#4a6378', {opacity: o})} />;
				});
			})}
		</group>
	);
};

// a puddle of lake water where she was (spreads, then stays)
export const Puddle: React.FC<{p: V3; v: number; r?: number}> = ({p, v, r = 0.42}) => {
	if (v < 0.01) return null;
	const k = 0.3 + 0.7 * v;
	return (
		<group position={[p[0], 0.012, p[2]]}>
			<mesh rotation={[-Math.PI / 2, 0, 0.5]} scale={[1.25 * k * r, 0.85 * k * r, 1]} geometry={G.circle(1, 40)} material={mat('#0a141c', {sheen: true, opacity: 0.9})} />
			<mesh position={[0.32 * r, 0.001, 0.38 * r]} rotation={[-Math.PI / 2, 0, 0]} scale={0.34 * k * r} geometry={G.circle(1, 24)} material={mat('#0a141c', {sheen: true, opacity: 0.9})} />
			<mesh position={[-0.45 * r, 0.001, -0.25 * r]} rotation={[-Math.PI / 2, 0, 0]} scale={0.26 * k * r} geometry={G.circle(1, 24)} material={mat('#0a141c', {sheen: true, opacity: 0.9})} />
		</group>
	);
};

// small wet bare footprints appearing one by one down the hallway, away from the bathroom (n = 0..1 revealed)
export const HallPrints: React.FC<{n: number; x0: number; x1: number; z: number}> = ({n, x0, x1, z}) => {
	if (n < 0.01) return null;
	const N = 12;
	const m = mat('#557a92', {sheen: true, opacity: 0.9});
	return (
		<group>
			{Array.from({length: N}, (_, i) => {
				const u = i / (N - 1);
				if (u > n + 1e-6) return null;
				const x = x0 + (x1 - x0) * u;
				const sd = i % 2 ? 1 : -1;
				// heading -x (toward the living room): the toes point that way
				return (
					<group key={i} position={[x, 0.006, z + sd * 0.06]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} scale={0.78}>
						<mesh scale={[0.75, 1.3, 1]} geometry={G.circle(0.036, 14)} material={m} />
						<mesh position={[0, -0.06, 0]} scale={[0.8, 1, 1]} geometry={G.circle(0.024, 12)} material={m} />
						{[-0.022, -0.008, 0.006, 0.018].map((fx, j) => (
							<mesh key={j} position={[fx, 0.055 - j * 0.004, 0]} geometry={G.circle(0.008, 8)} material={m} />
						))}
					</group>
				);
			})}
		</group>
	);
};

// a red jerry can (the gas for the generator), hanging from the grip point g, turned with the body yaw
export const GasCan: React.FC<{g: V3; yaw: number}> = ({g, yaw}) => (
	<group position={g} rotation={[0, yaw, 0]}>
		<group position={[0, -0.2, 0]}>
			<Part g={G.rbox(0.13, 0.32, 0.3, 0.03, 3)} c="#c8332b" ink={0.005} />
			{/* the pressed X on each side */}
			{[1, -1].map((s) => (
				<group key={s} position={[s * 0.066, 0, 0]}>
					<Part g={G.box(0.006, 0.3, 0.02)} c="#a52722" r={[0.82, 0, 0]} ink={false} shadow={false} />
					<Part g={G.box(0.006, 0.3, 0.02)} c="#a52722" r={[-0.82, 0, 0]} ink={false} shadow={false} />
				</group>
			))}
			{/* the handle (in the fist), the spout and its cap */}
			<Part g={G.box(0.03, 0.04, 0.18)} c="#b02c25" p={[0, 0.18, -0.02]} ink={0.003} />
			<Part g={G.cyl(0.022, 0.022, 0.06, 10)} c="#b02c25" p={[0, 0.19, 0.12]} r={[0.5, 0, 0]} ink={0.003} />
			<Part g={G.cyl(0.026, 0.026, 0.02, 10)} c="#2a2a2e" p={[0, 0.22, 0.14]} r={[0.5, 0, 0]} ink={0.002} />
		</group>
	</group>
);

// lake water dripping off the hem of her coat onto the porch, and a little puddle growing under her
export const Drips: React.FC<{p: V3; t: number; v: number; hem?: number}> = ({p, t, v, hem = 0.5}) => {
	if (v < 0.01) return null;
	return (
		<group position={p}>
			{Array.from({length: 6}, (_, i) => {
				const ph = (t * 1.1 + hash(i * 2.7)) % 1;
				const a = hash(i * 5.1) * Math.PI * 2;
				const r = 0.1 + hash(i * 3.3) * 0.06;
				const y = hem * (1 - ph * ph);
				return <Part key={i} g={G.sphere(0.009, 6)} c="#9fbccc" p={[Math.cos(a) * r, y, Math.sin(a) * r]} s={[1, 1.6, 1]} ink={false} shadow={false} />;
			})}
			<mesh position={[0, 0.006, 0.04]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.22 * v, 0.16 * v, 1]} geometry={G.circle(1, 28)} material={mat('#2a3640', {sheen: true, opacity: 0.8})} />
		</group>
	);
};
export const _p6 = THREE;
