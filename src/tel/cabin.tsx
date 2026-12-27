import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Part, shade} from '../sign/Kid';
import {G, mat, ink} from '../sign/toon';
import {pmat} from '../sign/paint';
import {V3, hash, clamp01} from '../sign/kit';
import {TT} from './tex';

// ---------------------------------------------------------------------------------------------
// Uncle Ray's lake cabin. Metres; y up. Lake to the north (-z), the driveway to the south (+z).
//   living room   x -3.2..3.2  z -2.6..2.6  ceiling 2.75 (log walls, beams)
//   closet        x  1.6..2.6  z  2.6..3.7  (door in the south wall, opens into the living room)
//   hallway       x  3.2..7.0  z  0.1..1.3  ceiling 2.4 (plank walls, two bedroom doors)
//   bathroom      x  7.0..9.4  z -0.6..2.0  ceiling 2.4 (clawfoot tub on the east wall)
// Interior faces of the log walls sit 0.1 m inside the wall lines (the logs bulge into the room).
// ---------------------------------------------------------------------------------------------
export const CAB = {
	X0: -3.2,
	X1: 3.2,
	Z0: -2.6,
	Z1: 2.6,
	H: 2.75,
	HH: 2.4, // hallway / bathroom ceiling
	LOG: 0.15,
	// openings: [min, max] along the wall, [y0, y1]
	lakeWin: {x: [-1.0, 0.2] as [number, number], y: [0.9, 2.1] as [number, number]},
	backDoor: {x: [1.6, 2.5] as [number, number], y: [0, 2.1] as [number, number]},
	westWin: {z: [0.9, 1.7] as [number, number], y: [1.0, 1.9] as [number, number]},
	frontDoor: {x: [-1.6, -0.6] as [number, number], y: [0, 2.1] as [number, number]},
	closetDoor: {x: [1.7, 2.5] as [number, number], y: [0, 2.0] as [number, number]},
	kitWin: {z: [-2.1, -1.3] as [number, number], y: [1.2, 1.9] as [number, number]},
	hall: {z: [0.1, 1.3] as [number, number], y: [0, 2.2] as [number, number], x1: 7.0},
	fire: {z: [-1.4, 0.2] as [number, number]},
	photos: {x: [-0.2, 1.3] as [number, number], y: [1.2, 2.1] as [number, number]},
	bath: {x: [7.0, 9.4] as [number, number], z: [-0.6, 2.0] as [number, number], door: [0.25, 1.15] as [number, number]},
	closet: {x: [1.6, 2.6] as [number, number], z: [2.6, 3.7] as [number, number]},
	rug: [-0.2, 0, -0.3] as V3,
	rugR: 1.35,
	couch: [-0.2, 0, 1.28] as V3,
	tub: [8.78, 0, 0.75] as V3,
	lake: {shoreZ: -8.6, waterY: -0.55},
	dock: {x: 1.4, z0: -8.2, z1: -16.5, w: 1.3},
};

// ---------- small helpers ----------
const SET_INK = 0.006;
const setInk = (w = SET_INK) => ink(w * 1.9, 1.2, 5, '#120c08');
type TP = {g: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3; ink?: number | false; cast?: boolean};
const TPart: React.FC<TP> = ({g, m, p, r, s, ink: w = SET_INK, cast = true}) => (
	<group position={p} rotation={r} scale={s}>
		<mesh geometry={g} material={m} castShadow={cast} receiveShadow />
		{w ? <mesh geometry={g} material={setInk(w)} /> : null}
	</group>
);
const q2 = (x: number) => Math.max(0.5, Math.round(x * 2) / 2);
const logMat = (len: number) => pmat('telLog' + q2(len), TT.log([1, q2(len) / 1.6]));
const plankMat = (w: number, d: number) => pmat('telFloor' + q2(w) + 'x' + q2(d), TT.planks([q2(w) / 1.8, q2(d) / 1.8]));
const boardMat = (hex: string, n: number, w: number, h: number) => pmat(`telB${hex}${n}${q2(w)}${q2(h)}`, TT.boards(hex, n, [q2(w) / 1.0, q2(h) / 2.0]));
const glassMats = new Map<string, THREE.Material>();
const glassMat = (flash: number) => {
	const k = Math.round(clamp01(flash) * 8) / 8;
	const key = String(k);
	const hit = glassMats.get(key);
	if (hit) return hit;
	const m = new THREE.MeshBasicMaterial({map: TT.glass(), color: new THREE.Color('#9fb6d8').multiplyScalar(0.55 + 1.6 * k), transparent: true, opacity: 0.55 + 0.25 * k, depthWrite: false, toneMapped: false, side: THREE.DoubleSide});
	glassMats.set(key, m);
	return m;
};

// ---------- log walls ----------
type Hole = {a: number; b: number; y0: number; y1: number};
// a straight wall of horizontal logs along `axis` ('x' or 'z') at the wall line `at`; `out` = which side
// is outside (+1/-1). The logs bulge `LOG*0.67` into the room; a dark chinking slab fills the gaps behind.
const LogWall: React.FC<{axis: 'x' | 'z'; at: number; from: number; to: number; out: 1 | -1; h: number; holes?: Hole[]}> = ({axis, at, from, to, out, h, holes = []}) => {
	const R = CAB.LOG;
	const n = Math.round(h / (2 * R));
	const logs: React.ReactNode[] = [];
	const c = at + out * (R * 0.33);
	for (let i = 0; i < n; i++) {
		const y = R + i * 2 * R;
		// split [from, to] by every hole this log crosses
		let segs: [number, number][] = [[from, to]];
		for (const hl of holes) {
			if (y + R * 0.6 < hl.y0 || y - R * 0.6 > hl.y1) continue;
			const next: [number, number][] = [];
			for (const [a, b] of segs) {
				if (hl.b <= a || hl.a >= b) next.push([a, b]);
				else {
					if (hl.a > a) next.push([a, hl.a]);
					if (hl.b < b) next.push([hl.b, b]);
				}
			}
			segs = next;
		}
		segs.forEach(([a, b], j) => {
			const len = b - a;
			if (len < 0.05) return;
			const mid = (a + b) / 2;
			const sag = (hash(i * 7.3 + j + at * 3.1) - 0.5) * 0.012;
			const p: V3 = axis === 'x' ? [mid, y + sag, c] : [c, y + sag, mid];
			const r: V3 = axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0];
			logs.push(<TPart key={`${i}_${j}`} g={G.cyl(R, R, len, 18)} m={logMat(len)} p={p} r={r} ink={0.008} />);
		});
	}
	// chinking slab behind the logs (with the same holes cut out as separate panels)
	const th = 0.2;
	const sc = c;
	const panels: React.ReactNode[] = [];
	const chink = mat('#4a3a2c');
	const cuts = [...holes].sort((p, q) => p.a - q.a);
	let x = from;
	const panel = (a: number, b: number, y0: number, y1: number, k: string) => {
		if (b - a < 0.01 || y1 - y0 < 0.01) return;
		const p: V3 = axis === 'x' ? [(a + b) / 2, (y0 + y1) / 2, sc] : [sc, (y0 + y1) / 2, (a + b) / 2];
		const s: V3 = axis === 'x' ? [b - a, y1 - y0, th] : [th, y1 - y0, b - a];
		panels.push(<mesh key={k} position={p} scale={s} geometry={G.box(1, 1, 1)} material={chink} castShadow receiveShadow />);
	};
	cuts.forEach((hl, i) => {
		panel(x, hl.a, 0, h, 'p' + i);
		panel(hl.a, hl.b, 0, hl.y0, 'u' + i);
		panel(hl.a, hl.b, hl.y1, h, 'o' + i);
		x = hl.b;
	});
	panel(x, to, 0, h, 'pe');
	return (
		<group>
			{logs}
			{panels}
		</group>
	);
};

// ---------- openings: frames, windows, doors ----------
// a frame of four boards round an opening in a wall; `nrm` points into the room
const Frame: React.FC<{c: V3; w: number; h: number; axis: 'x' | 'z'; depth?: number; sill?: boolean; col?: string}> = ({c, w, h, axis, depth = 0.36, sill, col = '#6e4a2c'}) => {
	const b = 0.09;
	const m = mat(col);
	const items: [V3, V3][] = [
		[[0, h / 2 + b / 2, 0], [w + 2 * b, b, depth]],
		[[-(w / 2 + b / 2), 0, 0], [b, h, depth]],
		[[w / 2 + b / 2, 0, 0], [b, h, depth]],
	];
	if (sill) items.push([[0, -h / 2 - b / 2, 0.03], [w + 2 * b + 0.08, b * 0.8, depth + 0.08]]);
	return (
		<group position={c} rotation={[0, axis === 'z' ? Math.PI / 2 : 0, 0]}>
			{items.map(([p, s], i) => (
				<group key={i} position={p}>
					<mesh scale={s} geometry={G.box(1, 1, 1)} material={m} castShadow receiveShadow />
					<mesh scale={s} geometry={G.box(1, 1, 1)} material={setInk(0.006)} />
				</group>
			))}
		</group>
	);
};
// window: frame + sill + four panes (mullions) + rainy glass. The glass brightens with lightning.
const Window: React.FC<{c: V3; w: number; h: number; axis: 'x' | 'z'; flash: number; cross?: boolean; open?: number}> = ({c, w, h, axis, flash, cross = true, open = 0}) => (
	<group>
		<Frame c={c} w={w} h={h} axis={axis} sill />
		<group position={c} rotation={[0, axis === 'z' ? Math.PI / 2 : 0, 0]}>
			{/* the sash swings on its left edge (a gust can slam it open) */}
			<group position={[-w / 2, 0, 0]} rotation={[0, -open, 0]}>
				<group position={[w / 2, 0, 0]}>
					<mesh geometry={G.plane(w, h)} material={glassMat(flash)} renderOrder={2} />
					{cross ? (
						<>
							<Part g={G.box(0.045, h, 0.05)} c="#5e3e24" ink={0.004} />
							<Part g={G.box(w, 0.045, 0.05)} c="#5e3e24" ink={0.004} />
						</>
					) : null}
					{open > 0.01 ? (
						<>
							<Part g={G.box(0.04, h, 0.05)} c="#5e3e24" p={[-w / 2 + 0.02, 0, 0]} ink={0.004} />
							<Part g={G.box(0.04, h, 0.05)} c="#5e3e24" p={[w / 2 - 0.02, 0, 0]} ink={0.004} />
							<Part g={G.box(w, 0.04, 0.05)} c="#5e3e24" p={[0, h / 2 - 0.02, 0]} ink={0.004} />
							<Part g={G.box(w, 0.04, 0.05)} c="#5e3e24" p={[0, -h / 2 + 0.02, 0]} ink={0.004} />
						</>
					) : null}
				</group>
			</group>
		</group>
	</group>
);
// plank door hinged at one side. `open` in radians (+ swings into the room side given by `swing`).
export const Door: React.FC<{c: V3; w: number; h: number; axis: 'x' | 'z'; open?: number; hinge?: 1 | -1; swing?: 1 | -1; face?: THREE.Material; back?: THREE.Material; shake?: number; t?: number; keyhole?: boolean; plainFace?: boolean; decor?: React.ReactNode}> = ({
	c,
	w,
	h,
	axis,
	open = 0,
	hinge = -1,
	swing = 1,
	face,
	back,
	shake = 0,
	t = 0,
				keyhole = true,
	plainFace = false,
		decor,
}) => {
	const th = 0.05;
	const fm = face ?? boardMat('#6b4529', 4, w, h);
	const bm = back ?? fm;
	const jit = shake ? Math.sin(t * 47) * 0.004 * shake + Math.sin(t * 31 + 1) * 0.003 * shake : 0;
	return (
		<group>
			<Frame c={[c[0], c[1] + h / 2, c[2]]} w={w} h={h} axis={axis} depth={0.3} />
			<group position={c} rotation={[0, axis === 'z' ? Math.PI / 2 : 0, 0]}>
				{/* hinge line at x = hinge * w/2 */}
				<group position={[hinge * (w / 2), 0, 0]} rotation={[0, -hinge * swing * open + jit, 0]}>
					<group position={[-hinge * (w / 2), h / 2, 0]}>
						<mesh geometry={G.box(w - 0.01, h - 0.01, th)} material={mat('#4a2e1a')} castShadow receiveShadow />
						<mesh position={[0, 0, th / 2 + 0.001]} geometry={G.plane(w - 0.012, h - 0.012)} material={fm} />
						<mesh position={[0, 0, -th / 2 - 0.001]} rotation={[0, Math.PI, 0]} geometry={G.plane(w - 0.012, h - 0.012)} material={bm} />
												<mesh geometry={G.box(w - 0.01, h - 0.01, th)} material={setInk(0.006)} />
						{decor ? <group position={[0, 0, th / 2]}>{decor}</group> : null}
						{/* Z brace on both faces */}
						{(plainFace ? [-1] : [1, -1]).map((sd) => (
							<group key={sd} position={[0, 0, sd * (th / 2 + 0.012)]}>
								<Part g={G.box(w - 0.12, 0.1, 0.022)} c="#5a3a22" p={[0, h * 0.32, 0]} ink={0.004} />
								<Part g={G.box(w - 0.12, 0.1, 0.022)} c="#5a3a22" p={[0, -h * 0.32, 0]} ink={0.004} />
							</group>
						))}
						{/* knob, plate and keyhole on both sides */}
						{[1, -1].map((sd) => (
							<group key={'k' + sd} position={[hinge * -(w / 2 - 0.1), -h / 2 + 0.95, sd * (th / 2 + 0.03)]}>
								<Part g={G.rbox(0.06, 0.2, 0.012, 0.01, 2)} c="#3a3228" p={[0, -0.02, -sd * 0.018]} ink={0.003} sheen />
								<Part g={G.sphere(0.03, 14)} c="#b08a4a" p={[0, 0.03, 0]} ink={0.003} sheen />
								{keyhole ? (
									<>
										<mesh position={[0, -0.075, -sd * 0.011]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]} geometry={G.circle(0.009, 12)} material={mat('#050403', {flat: true})} />
																				<mesh position={[0, -0.09, -sd * 0.011]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]} geometry={G.plane(0.008, 0.022)} material={mat('#050403', {flat: true})} />
									</>
								) : null}
							</group>
						))}
					</group>
				</group>
			</group>
		</group>
	);
};

// ---------- furniture & props ----------
// a small child's hand: palm, four fingers and a thumb (decal in its own plane, +z out)
export const HandPrint: React.FC<{a: number; col?: string; s?: number}> = ({a, col = '#3a1d18', s: k = 1}) => {
	const o = Math.round(8 * 0.85 * a) / 8;
	const m = mat(col, {opacity: o});
	return (
		<group scale={k}>
			<mesh scale={[1, 1.15, 1]} geometry={G.circle(0.033, 16)} material={m} />
			{[-0.024, -0.008, 0.008, 0.024].map((fx, i) => (
				<mesh key={i} position={[fx, 0.05 + (i === 0 || i === 3 ? -0.006 : 0), 0]} scale={[0.55, 1.6, 1]} geometry={G.circle(0.011, 10)} material={m} />
			))}
			<mesh position={[-0.042, 0.0, 0]} rotation={[0, 0, 0.8]} scale={[0.55, 1.5, 1]} geometry={G.circle(0.011, 10)} material={m} />
		</group>
	);
};
// wet bare footprints: small, alternating left/right, from the back door to the rug; `n` 0..1 reveals them in order
export const PRINT_PATH: V3[] = [
	[2.05, 0, -2.45],
	[1.75, 0, -1.9],
	[1.25, 0, -1.4],
	[0.7, 0, -1.05],
	[0.15, 0, -0.75],
	[-0.2, 0, -0.5],
];
const pathAt = (u: number): [V3, number] => {
	const P = PRINT_PATH;
	const segs = P.length - 1;
	const x = Math.min(segs - 1e-6, Math.max(0, u * segs));
	const i = Math.floor(x);
	const f = x - i;
	const a = P[i];
	const b = P[i + 1];
	return [[a[0] + (b[0] - a[0]) * f, 0, a[2] + (b[2] - a[2]) * f], Math.atan2(b[0] - a[0], b[2] - a[2])];
};
// outside: small wet prints coming UP from the lake, across the grass and the back steps to the door
const OUT_PATH: V3[] = [
		[1.45, -0.02, -8.3],
	[1.6, -0.02, -6.6],
	[1.95, -0.02, -5.0],
	[2.0, -0.02, -3.92],
	[2.05, 0.06, -3.6],
	[2.05, 0.06, -2.95],
];
export const OutPrints: React.FC<{a: number}> = ({a}) => {
	if (a < 0.01) return null;
	const N = 22;
	const m = mat('#52667a', {sheen: true, opacity: Math.round(8 * 0.9 * a) / 8});
	const segs = OUT_PATH.length - 1;
	return (
		<group>
			{Array.from({length: N}, (_, i) => {
				const x = (i / (N - 1)) * segs - 1e-6;
				const k = Math.max(0, Math.floor(x));
				const f = x - k;
				const A = OUT_PATH[k];
				const B = OUT_PATH[Math.min(segs, k + 1)];
				const p: V3 = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
				const ang = Math.atan2(B[0] - A[0], B[2] - A[2]);
				const sd = i % 2 ? 1 : -1;
				return (
					<group key={i} position={[p[0] + Math.cos(ang) * 0.06 * sd, p[1] + 0.012, p[2] - Math.sin(ang) * 0.06 * sd]} rotation={[-Math.PI / 2, 0, ang + Math.PI]}>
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
export const FootPrints: React.FC<{n: number; puddle?: number}> = ({n, puddle = 0}) => {
	const N = 15;
	const m = mat('#3c4a56', {sheen: true, opacity: 0.85}); // wet: a cool sheen, so they read on the dark boards
	return (
		<group>
			{Array.from({length: N}, (_, i) => {
				const u = i / (N - 1);
				if (u > n + 1e-6) return null;
				const [p, a] = pathAt(u);
				const sd = i % 2 ? 1 : -1;
				const ox = Math.cos(a) * 0.06 * sd;
				const oz = -Math.sin(a) * 0.06 * sd;
				return (
					<group key={i} position={[p[0] + ox, 0.008, p[2] + oz]} rotation={[-Math.PI / 2, 0, a + Math.PI]}>
						<mesh scale={[0.75, 1.3, 1]} geometry={G.circle(0.036, 14)} material={m} />
						<mesh position={[0, -0.06, 0]} scale={[0.8, 1, 1]} geometry={G.circle(0.024, 12)} material={m} />
						{[-0.022, -0.008, 0.006, 0.018].map((fx, j) => (
							<mesh key={j} position={[fx, 0.055 - j * 0.004, 0]} geometry={G.circle(0.008, 8)} material={m} />
						))}
					</group>
				);
			})}
			{puddle > 0.01 ? (
				<mesh position={[-0.2, 0.011, -0.45]} rotation={[-Math.PI / 2, 0, 0.4]} scale={[1.3 * puddle, 0.8 * puddle, 1]} geometry={G.circle(0.28, 28)} material={mat('#0b1014', {sheen: true, opacity: 0.85})} />
			) : null}
		</group>
	);
};
const Couch: React.FC<{p: V3; rotY: number; handprint?: number}> = ({p, rotY, handprint = 0}) => {
	const fab = '#6a3b33';
	const L = 2.0;
	return (
		<group position={p} rotation={[0, rotY, 0]}>
			<Part g={G.rbox(L, 0.3, 0.86, 0.06, 3)} c={shade(fab, 0.8)} p={[0, 0.23, 0]} ink={0.008} />
			{[-1, 0, 1].map((i) => (
				<Part key={i} g={G.rbox(L / 3 - 0.03, 0.17, 0.66, 0.07, 3)} c={fab} p={[i * (L / 3), 0.46, 0.07]} ink={0.008} />
			))}
			<Part g={G.rbox(L, 0.62, 0.22, 0.09, 3)} c={shade(fab, 0.9)} p={[0, 0.66, -0.33]} r={[-0.08, 0, 0]} ink={0.008} />
			{[-1, 0, 1].map((i) => (
				<Part key={'b' + i} g={G.rbox(L / 3 - 0.05, 0.42, 0.16, 0.08, 3)} c={fab} p={[i * (L / 3), 0.72, -0.2]} r={[-0.12, 0, 0]} ink={0.007} />
			))}
			{[1, -1].map((sd) => (
				<Part key={'a' + sd} g={G.rbox(0.2, 0.42, 0.86, 0.08, 3)} c={shade(fab, 0.86)} p={[sd * (L / 2 + 0.06), 0.5, 0]} ink={0.008} />
			))}
			{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => (
				<Part key={'f' + i} g={G.cyl(0.03, 0.025, 0.08, 8)} c="#2e1c10" p={[a * (L / 2 + 0.02), 0.04, b * 0.36]} ink={0.003} />
			))}
			{/* a knitted throw over one arm and a lumpy pillow */}
			<Part g={G.rbox(0.5, 0.05, 0.8, 0.02, 2)} c="#c9a04a" p={[-(L / 2 + 0.06), 0.73, 0.02]} r={[0, 0, 0.08]} ink={0.004} />
			<Part g={G.rbox(0.36, 0.3, 0.14, 0.07, 3)} c="#d9c7a0" p={[L / 2 - 0.3, 0.68, -0.08]} r={[-0.2, 0.3, 0.1]} ink={0.005} />
			{/* the wet little handprint left on the back cushion after the vote */}
			{handprint > 0.01 ? (
				<group position={[0.35, 0.978, -0.36]} rotation={[-Math.PI / 2, 0, 0.3]}>
					<mesh scale={[1, 1.15, 1]} geometry={G.circle(0.033, 16)} material={mat('#3a1d18', {opacity: Math.round(8 * 0.8 * handprint) / 8})} />
					{[-0.024, -0.008, 0.008, 0.024].map((fx, i) => (
						<mesh key={i} position={[fx, 0.05 + (i === 0 || i === 3 ? -0.006 : 0), 0]} scale={[0.55, 1.6, 1]} geometry={G.circle(0.011, 10)} material={mat('#3a1d18', {opacity: Math.round(8 * 0.8 * handprint) / 8})} />
					))}
					<mesh position={[-0.042, 0.0, 0]} rotation={[0, 0, 0.8]} scale={[0.55, 1.5, 1]} geometry={G.circle(0.011, 10)} material={mat('#3a1d18', {opacity: Math.round(8 * 0.8 * handprint) / 8})} />
				</group>
			) : null}
		</group>
	);
};
const Armchair: React.FC<{p: V3; rotY: number}> = ({p, rotY}) => {
	const fab = '#3f5a4a';
	return (
		<group position={p} rotation={[0, rotY, 0]}>
			<Part g={G.rbox(0.8, 0.32, 0.8, 0.06, 3)} c={shade(fab, 0.8)} p={[0, 0.24, 0]} ink={0.008} />
			<Part g={G.rbox(0.62, 0.15, 0.62, 0.06, 3)} c={fab} p={[0, 0.47, 0.06]} ink={0.007} />
			<Part g={G.rbox(0.8, 0.7, 0.2, 0.08, 3)} c={shade(fab, 0.9)} p={[0, 0.72, -0.3]} r={[-0.1, 0, 0]} ink={0.008} />
			{[1, -1].map((sd) => (
				<Part key={sd} g={G.rbox(0.14, 0.36, 0.8, 0.06, 3)} c={shade(fab, 0.86)} p={[sd * 0.4, 0.52, 0]} ink={0.007} />
			))}
		</group>
	);
};
const SideTable: React.FC<{p: V3; lampOn: number}> = ({p, lampOn}) => (
	<group position={p}>
		<Part g={G.rbox(0.48, 0.05, 0.48, 0.015, 2)} c="#6e4a2c" p={[0, 0.58, 0]} ink={0.005} />
		{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => (
			<Part key={i} g={G.box(0.04, 0.56, 0.04)} c="#5a3a22" p={[a * 0.2, 0.28, b * 0.2]} ink={0.003} />
		))}
		<Part g={G.box(0.42, 0.03, 0.42)} c="#5a3a22" p={[0, 0.16, 0]} ink={0.003} />
		{/* the dead lamp: base, stem and a cream shade (lights up when the power comes back) */}
		<Part g={G.cyl(0.07, 0.09, 0.05, 16)} c="#3a3228" p={[0, 0.63, 0]} ink={0.003} sheen />
		<Part g={G.cyl(0.012, 0.012, 0.3, 8)} c="#b08a4a" p={[0, 0.8, 0]} ink={false} />
		<mesh position={[0, 0.98, 0]} geometry={G.cyl(0.1, 0.17, 0.2, 20)} material={lampOn > 0.5 ? mat('#ffe9bf', {emissive: 0.9}) : mat('#8f8672')} />
		<mesh position={[0, 0.98, 0]} geometry={G.cyl(0.1, 0.17, 0.2, 20)} material={setInk(0.004)} />
		{/* a paperback and a mug */}
		<Part g={G.box(0.15, 0.03, 0.21)} c="#2a5a8a" p={[-0.1, 0.62, 0.08]} r={[0, 0.4, 0]} ink={0.003} />
		<Part g={G.cyl(0.035, 0.035, 0.08, 12)} c="#d9d4c8" p={[0.13, 0.64, -0.1]} ink={0.003} />
	</group>
);
const Bookshelf: React.FC<{p: V3; rotY: number}> = ({p, rotY}) => {
	const books: React.ReactNode[] = [];
	const cols = ['#8a2a24', '#2a4a7a', '#c9a04a', '#3a6a4a', '#6a3a6a', '#d9d4c8', '#4a3a2a'];
	for (let s = 0; s < 4; s++) {
		let x = -0.36;
		let k = 0;
		while (x < 0.34) {
			const w = 0.03 + hash(s * 31 + k) * 0.035;
			const h = 0.2 + hash(s * 17 + k * 3) * 0.12;
			const lean = hash(s * 7 + k * 11) > 0.9 ? 0.2 : 0;
			books.push(<Part key={`${s}_${k}`} g={G.box(w, h, 0.2)} c={cols[(s * 3 + k) % cols.length]} p={[x + w / 2, 0.08 + s * 0.42 + h / 2 + 0.02, 0]} r={[0, 0, lean]} ink={0.003} shadow={false} />);
			x += w + 0.004;
			k++;
		}
	}
	return (
		<group position={p} rotation={[0, rotY, 0]}>
			<Part g={G.box(0.84, 1.8, 0.04)} c="#5a3a22" p={[0, 0.9, -0.13]} ink={0.005} />
			{[1, -1].map((sd) => (
				<Part key={sd} g={G.box(0.04, 1.8, 0.3)} c="#6e4a2c" p={[sd * 0.4, 0.9, 0]} ink={0.005} />
			))}
			{[0, 1, 2, 3, 4].map((i) => (
				<Part key={'s' + i} g={G.box(0.8, 0.03, 0.3)} c="#6e4a2c" p={[0, 0.06 + i * 0.42, 0]} ink={0.004} />
			))}
			{books}
		</group>
	);
};
const Fireplace: React.FC<{t: number; ember: number}> = ({t, ember}) => {
	const z0 = CAB.fire.z[0];
	const z1 = CAB.fire.z[1];
	const zc = (z0 + z1) / 2;
	const W = z1 - z0;
	const x = CAB.X0 + 0.02;
	const stone = pmat('telStoneM', TT.stone([W / 1.2, 1]));
	const stoneTall = pmat('telStoneT', TT.stone([0.9 / 1.2, 1.3]));
	const glow = 0.55 + 0.25 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.7 + 1);
	return (
		<group>
			{/* firebox block with the dark opening, hearth slab, mantel, chimney breast */}
			{[
				[[x + 0.3, 0.55, z0 + 0.17], [0.6, 1.1, 0.34]],
				[[x + 0.3, 0.55, z1 - 0.17], [0.6, 1.1, 0.34]],
				[[x + 0.3, 0.98, zc], [0.6, 0.24, W - 0.68]],
			].map(([p, s], i) => (
				<group key={i} position={p as V3}>
					<mesh scale={s as V3} geometry={G.box(1, 1, 1)} material={stone} castShadow receiveShadow />
					<mesh scale={s as V3} geometry={G.box(1, 1, 1)} material={setInk(0.006)} />
				</group>
			))}
			<mesh position={[x + 0.12, 0.43, zc]} scale={[0.24, 0.86, W - 0.68]} geometry={G.box(1, 1, 1)} material={mat('#141010')} />
			<TPart g={G.box(0.5, 0.08, W + 0.2)} m={pmat('telHearth', TT.stone([1, 0.3]))} p={[x + 0.85, 0.04, zc]} ink={0.006} />
			<Part g={G.rbox(0.28, 0.12, W + 0.24, 0.02, 2)} c="#5a3a22" p={[x + 0.44, 1.16, zc]} ink={0.006} />
			<TPart g={G.box(0.5, CAB.H - 1.22, 0.9)} m={stoneTall} p={[x + 0.25, 1.22 + (CAB.H - 1.22) / 2, zc]} ink={0.006} />
			{/* mantel things: a stopped clock, two candle stubs, a jar of matches */}
			<Part g={G.rbox(0.12, 0.2, 0.2, 0.03, 2)} c="#6e4a2c" p={[x + 0.44, 1.32, zc - 0.25]} ink={0.004} />
			{/* the clock face (it reads as a clock, not a pale disc): brass rim, hour ticks, hands stopped at 3:33 */}
			<group position={[x + 0.51, 1.34, zc - 0.25]} rotation={[0, Math.PI / 2, 0]}>
				<mesh geometry={G.circle(0.065, 24)} material={mat('#d8c9a8')} />
				<Part g={G.torus(0.066, 0.008, Math.PI * 2, 28)} c="#8a6a34" ink={0.003} shadow={false} />
				{Array.from({length: 12}, (_, i) => {
					const th = (i / 12) * Math.PI * 2;
					const r = 0.052;
					return <mesh key={i} position={[Math.sin(th) * r, Math.cos(th) * r, 0.002]} rotation={[0, 0, -th]} geometry={G.box(i % 3 ? 0.003 : 0.005, i % 3 ? 0.009 : 0.014, 0.002)} material={mat('#2a2018', {flat: true})} />;
				})}
				{[
					[((3 + 33 / 60) / 12) * Math.PI * 2, 0.032, 0.007],
					[(33 / 60) * Math.PI * 2, 0.048, 0.0045],
				].map(([th, L, w], i) => (
					<mesh key={'h' + i} position={[Math.sin(th) * L * 0.4, Math.cos(th) * L * 0.4, 0.004 + i * 0.001]} rotation={[0, 0, -th]} geometry={G.box(w, L, 0.002)} material={mat('#1c1612', {flat: true})} />
				))}
				<mesh position={[0, 0, 0.0065]} geometry={G.circle(0.006, 12)} material={mat('#8a6a34', {flat: true})} />
			</group>
			{[0.25, 0.45].map((dz, i) => (
				<Part key={i} g={G.cyl(0.022, 0.024, 0.09 - i * 0.03, 10)} c="#efe6d0" p={[x + 0.44, 1.27 - i * 0.015, zc + dz]} ink={0.003} />
			))}
			<Part g={G.cyl(0.035, 0.035, 0.1, 12)} c="#bcd0d8" p={[x + 0.44, 1.27, zc + 0.05]} ink={0.003} />
			{/* the grate: half-burnt logs and red embers */}
			<Part g={G.cyl(0.05, 0.05, 0.6, 10)} c="#2a1a10" p={[x + 0.22, 0.12, zc]} r={[Math.PI / 2, 0, 0.1]} ink={0.004} />
			<Part g={G.cyl(0.045, 0.045, 0.55, 10)} c="#22140c" p={[x + 0.3, 0.2, zc + 0.04]} r={[Math.PI / 2, 0.3, 0]} ink={0.004} />
			{Array.from({length: 14}, (_, i) => (
				<mesh key={i} position={[x + 0.18 + hash(i * 3.3) * 0.2, 0.07 + hash(i * 1.7) * 0.06, zc - 0.25 + hash(i * 5.1) * 0.5]} geometry={G.sphere(0.018 + hash(i) * 0.014, 8)} material={mat(i % 3 ? '#ff5a1a' : '#ffb03a', {emissive: Math.round(ember * glow * 8) / 8})} />
			))}
		</group>
	);
};
const Kitchen: React.FC = () => {
	const x1 = CAB.X1 - 0.12;
	const z0 = CAB.Z0 + 0.1;
	const z1 = -1.0;
	const L = z1 - z0;
	const zc = (z0 + z1) / 2;
	return (
		<group>
			{/* base cabinets, worktop, sink with a hand pump-style faucet, upper shelf with jars */}
			<Part g={G.box(0.58, 0.86, L)} c="#5f7a6a" p={[x1 - 0.29, 0.43, zc]} ink={0.006} />
			{[0, 1, 2].map((i) => (
				<group key={i}>
					<Part g={G.rbox(0.02, 0.62, L / 3 - 0.06, 0.008, 2)} c="#6f8a7a" p={[x1 - 0.585, 0.46, z0 + (i + 0.5) * (L / 3)]} ink={0.003} />
					<Part g={G.sphere(0.018, 8)} c="#b08a4a" p={[x1 - 0.6, 0.66, z0 + (i + 0.5) * (L / 3) + 0.14]} ink={0.002} />
				</group>
			))}
			<Part g={G.box(0.64, 0.05, L + 0.04)} c="#c9bfa8" p={[x1 - 0.31, 0.885, zc]} ink={0.005} />
			<mesh position={[x1 - 0.3, 0.912, -1.7]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(0.4, 0.5)} material={mat('#3a3e42')} />
			<Part g={G.cyl(0.015, 0.015, 0.28, 8)} c="#9aa0a6" p={[x1 - 0.1, 1.04, -1.7]} ink={0.003} sheen />
			<Part g={G.cyl(0.012, 0.012, 0.18, 8)} c="#9aa0a6" p={[x1 - 0.18, 1.17, -1.7]} r={[0, 0, Math.PI / 2]} ink={0.003} sheen />
			<Part g={G.box(0.24, 0.03, L * 0.7)} c="#6e4a2c" p={[x1 - 0.12, 2.14, zc + 0.1]} ink={0.004} />
			{[0, 1, 2, 3, 4].map((i) => (
				<Part key={'j' + i} g={G.cyl(0.04, 0.04, 0.12 + (i % 2) * 0.04, 12)} c={['#c98a3a', '#8aa04a', '#d9d4c8', '#a83a2a', '#c9a04a'][i]} p={[x1 - 0.12, 2.22 + (i % 2) * 0.02, zc - 0.4 + i * 0.2]} ink={0.003} shadow={false} />
			))}
			{/* the old round fridge, dead */}
			<Part g={G.rbox(0.62, 1.55, 0.62, 0.12, 4)} c="#e6e1d2" p={[x1 - 0.32, 0.78, -0.62]} ink={0.008} />
			<Part g={G.rbox(0.03, 0.3, 0.05, 0.01, 2)} c="#9aa0a6" p={[x1 - 0.64, 1.05, -0.4]} ink={0.003} sheen />
		</group>
	);
};
const PhotoWall: React.FC<{fall?: number[]; tilt?: number[]}> = ({fall = [], tilt = []}) => {
	const z = CAB.Z1 - 0.11;
	const items: {x: number; y: number; w: number; h: number; tex: THREE.Texture; key: string; col: string}[] = [
		{x: 0.55, y: 1.66, w: 0.38, h: 0.47, tex: TT.photo1974(), key: 'p74', col: '#3a2416'},
		{x: 0.06, y: 1.85, w: 0.24, h: 0.28, tex: TT.snapshot(1), key: 's1', col: '#7a5a3a'},
		{x: 0.08, y: 1.47, w: 0.22, h: 0.26, tex: TT.snapshot(2), key: 's2', col: '#2a2a2a'},
		{x: 1.03, y: 1.88, w: 0.24, h: 0.28, tex: TT.snapshot(3), key: 's3', col: '#5a3a22'},
		{x: 1.02, y: 1.48, w: 0.26, h: 0.3, tex: TT.snapshot(4), key: 's4', col: '#8a6a3a'},
		{x: -0.32, y: 1.68, w: 0.2, h: 0.24, tex: TT.snapshot(5), key: 's5', col: '#3a2416'},
	];
	return (
		<group>
			{items.map((it, i) => {
				const f = clamp01(fall[i] ?? 0);
				const tl = clamp01(tilt[i] ?? 0);
				// a crash: the frame jumps off its nail, drops down the wall and lands on its bottom edge, leaning back
				// against the logs (it stays against the wall, out of the way behind the couch)
				const lean = 0.22;
				const yF = ((it.h + 0.05) / 2) * Math.cos(lean) + 0.012;
				const u = f * f;
				const bounce = f > 0.92 ? Math.sin(((f - 0.92) / 0.08) * Math.PI) * 0.02 : 0;
				const y = it.y + (yF - it.y) * u + bounce;
				const zz = z - 0.09 * Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.5);
				// knocked on its nail: it hangs crooked and swings a little (tl: how hard it was knocked)
				const crook = (hash(i * 5) - 0.5) * 0.06 + (hash(i * 11) > 0.5 ? 1 : -1) * tl * 0.32 + f * 0.25 * (hash(i * 7) - 0.5);
				return (
					<group key={it.key} position={[it.x + f * 0.05 * (hash(i * 3) - 0.5), y, zz]} rotation={[lean * f, 0, crook]}>
						<Part g={G.box(it.w + 0.05, it.h + 0.05, 0.025)} c={it.col} p={[0, 0, 0]} ink={0.004} />
						<mesh position={[0, 0, -0.0135]} rotation={[0, Math.PI, 0]} geometry={G.plane(it.w, it.h)} material={pmat('telPh' + it.key, it.tex)} />
					</group>
				);
			})}
		</group>
	);
};
const CoatHooks: React.FC = () => {
	const z = CAB.Z1 - 0.12;
	return (
		<group>
			<Part g={G.box(0.9, 0.08, 0.03)} c="#5a3a22" p={[-2.35, 1.72, z]} ink={0.004} />
			{[-2.65, -2.35, -2.05].map((x, i) => (
				<group key={i}>
					<Part g={G.cyl(0.012, 0.012, 0.08, 6)} c="#2a2a2a" p={[x, 1.72, z - 0.05]} r={[Math.PI / 2, 0, 0]} ink={false} />
					{i !== 1 ? <><Part g={G.torus(0.025, 0.006, Math.PI * 2, 10)} c="#2a2a2a" p={[x, 1.66, z - 0.1]} ink={false} shadow={false} /><Part g={G.capsule(0.13, 0.55, 10)} c={i ? '#3a4a6a' : '#7a3a2a'} p={[x, 1.33, z - 0.12]} s={[1, 1, 0.55]} ink={0.006} /></> : null}
				</group>
			))}
			{/* Uncle Ray's rain boots */}
			{[0, 1].map((i) => (
				<Part key={'bt' + i} g={G.rbox(0.11, 0.32, 0.26, 0.04, 2)} c="#2a3a2a" p={[-2.45 + i * 0.14, 0.16, z - 0.18]} ink={0.004} />
			))}
		</group>
	);
};

// ---------- closet, hallway, bathroom ----------
// small-finger scratches all the way down the inside of the closet door, and at the very bottom a carved name.
// Local door space: origin at the door's middle, +z out of the face (into the closet), y up.
const ClosetScratches: React.FC<{h: number}> = ({h}) => {
	const dark = mat('#1a0f08');
	const lip = mat('#5a4430');
	const lipP = mat('#8a6a46'); // the carved letters' cut edges catch more light, so the name reads
	const z = 0.004;
	const out: React.ReactNode[] = [];
	// clusters of 3-4 strokes: [x, y top (from the floor), length, angle]
	const sets: [number, number, number, number][] = [
		[-0.22, 1.12, 0.42, 0.06],
		[0.05, 1.0, 0.5, -0.04],
		[-0.05, 0.62, 0.38, 0.1],
		[0.2, 0.78, 0.46, -0.08],
		[-0.25, 0.5, 0.3, -0.05],
		[0.12, 0.42, 0.28, 0.07],
		[-0.12, 0.3, 0.22, 0.03],
	];
	sets.forEach(([x, top, len, a], si) => {
		const n = si % 2 ? 3 : 4;
		for (let j = 0; j < n; j++) {
			const l = len * (0.8 + 0.3 * hash(si * 7 + j));
			const cx = x + j * 0.018 + Math.sin(a) * l * 0.5;
			const cy = -h / 2 + top - l / 2 + (hash(si * 3 + j) - 0.5) * 0.02;
			out.push(
				<group key={`s${si}_${j}`} position={[cx, cy, z]} rotation={[0, 0, a + (hash(si + j * 5) - 0.5) * 0.05]}>
					<mesh position={[0.0016, 0, -0.0005]} geometry={G.plane(0.0022, l * 1.01)} material={lip} />
					<mesh geometry={G.plane(0.0035, l)} material={dark} />
				</group>,
			);
		}
	});
	// "PIP", carved small near the floor: [x, y, w, hgt] strokes in metres
	const L = 0.06;
	const k = 0.0065;
	const P = (x0: number): [number, number, number, number][] => [
		[x0, 0, k, L],
		[x0, L - k, 0.032, k],
		[x0 + 0.032 - k, L / 2, k, L / 2],
		[x0, L / 2, 0.032, k],
	];
	const strokes = [...P(-0.07), [0.0, 0, k, L] as [number, number, number, number], ...P(0.03)];
	strokes.forEach(([sx, sy, sw, sh], i) => {
		const cx = sx + sw / 2 - 0.02;
		const cy = -h / 2 + 0.1 + sy + sh / 2;
		out.push(
			<group key={'p' + i} position={[cx, cy, z]}>
								<mesh position={[0.0015, -0.0015, -0.0005]} geometry={G.plane(sw + 0.002, sh + 0.002)} material={lipP} />
				<mesh geometry={G.plane(sw, sh)} material={dark} />
			</group>,
		);
	});
	return <group>{out}</group>;
};
// the wet hand's pose in the closet: palm up and turned a little toward the west (so the phone light falls on it and
// the camera through the cut-away wall sees it), fingers reaching toward Sam's foot (+z), wrist down in the water
const HAND_Q = new THREE.Quaternion().setFromRotationMatrix(
	new THREE.Matrix4().makeBasis(new THREE.Vector3(-0.783, -0.396, 0.482).normalize(), new THREE.Vector3(0.43, 0.22, 0.88).normalize(), new THREE.Vector3(-0.45, 0.89, 0).normalize()),
);
// a small, grey-blue child's hand, wet: palm + four fingers + thumb, fingers along +y, palm facing +z
const WetHand: React.FC<{curl?: number}> = ({curl = 0.2}) => (
	<group>
		<Part g={G.rbox(0.055, 0.06, 0.02, 0.008, 2)} c="#a9bcc2" p={[0, 0, 0]} ink={0.004} />
		{[-0.0195, -0.0065, 0.0065, 0.0195].map((fx, i) => {
			const l = [0.034, 0.042, 0.04, 0.032][i];
			return (
				<group key={i} position={[fx, 0.03, 0]} rotation={[-curl * (0.6 + i * 0.1), 0, (fx > 0 ? -1 : 1) * 0.06]}>
					<Part g={G.capsule(0.0062, l, 8)} c="#a9bcc2" p={[0, l / 2 + 0.004, 0]} ink={0.003} />
					<Part g={G.sphere(0.004, 6)} c="#5d6e72" p={[0, l + 0.007, 0.004]} ink={false} />
				</group>
			);
		})}
		<group position={[0.03, -0.006, 0.004]} rotation={[0, 0, -0.9]}>
			<Part g={G.capsule(0.0068, 0.026, 8)} c="#a9bcc2" p={[0, 0.016, 0]} ink={0.003} />
		</group>
		{/* drips */}
		{[0, 1, 2].map((i) => (
			<Part key={'d' + i} g={G.sphere(0.0035, 6)} c="#3a4a50" p={[-0.02 + i * 0.02, -0.035 - i * 0.006, 0.004]} s={[1, 1.6, 1]} ink={false} />
		))}
	</group>
);
const Closet: React.FC<{open: number; t: number; hand?: number; shake?: number; cut?: boolean}> = ({open, t, hand = 0, shake = 0, cut = false}) => {
	const [x0, x1] = CAB.closet.x;
	const [, z1] = CAB.closet.z;
	const H = CAB.HH;
	const wall = boardMat('#5a3a22', 5, 1.2, H);
	return (
		<group>
			{/* side and back walls (boards), floor, ceiling, a shelf with boxes, coats on a rail */}
						{/* (the west wall is cut away while the camera looks in from that side) */}
			{!cut ? <TPart g={G.box(0.08, H, z1 - CAB.Z1 + 0.1)} m={wall} p={[x0 - 0.04, H / 2, (CAB.Z1 + z1) / 2]} ink={false} /> : null}
			<TPart g={G.box(0.08, H, z1 - CAB.Z1 + 0.1)} m={wall} p={[x1 + 0.04, H / 2, (CAB.Z1 + z1) / 2]} ink={false} />
			<TPart g={G.box(x1 - x0 + 0.16, H, 0.08)} m={wall} p={[(x0 + x1) / 2, H / 2, z1 + 0.04]} ink={false} />
			<mesh position={[(x0 + x1) / 2, H + 0.02, (CAB.Z1 + z1) / 2]} scale={[x1 - x0 + 0.2, 0.04, z1 - CAB.Z1 + 0.2]} geometry={G.box(1, 1, 1)} material={mat('#3a2616')} />
			<Part g={G.box(x1 - x0, 0.03, 0.35)} c="#6e4a2c" p={[(x0 + x1) / 2, 1.75, z1 - 0.2]} ink={0.004} />
			<Part g={G.rbox(0.35, 0.22, 0.3, 0.01, 1)} c="#b08a5a" p={[x0 + 0.25, 1.88, z1 - 0.2]} ink={0.004} />
			<Part g={G.rbox(0.3, 0.16, 0.28, 0.01, 1)} c="#9a7a4a" p={[x1 - 0.25, 1.85, z1 - 0.2]} ink={0.004} />
			<Part g={G.cyl(0.012, 0.012, x1 - x0, 8)} c="#7a7a7a" p={[(x0 + x1) / 2, 1.62, z1 - 0.32]} r={[0, 0, Math.PI / 2]} ink={false} />
			{[0, 1, 2].map((i) => (
				<Part key={i} g={G.capsule(0.14, 0.62, 10)} c={['#4a5a3a', '#6a2a2a', '#3a3a4a'][i]} p={[x0 + 0.22 + i * 0.28, 1.15, z1 - 0.32 + Math.sin(t * 0.4 + i) * 0.004]} s={[1, 1, 0.5]} ink={0.006} />
			))}
			<Part g={G.cyl(0.012, 0.012, 1.3, 8)} c="#a88a5a" p={[x1 - 0.12, 0.66, z1 - 0.1]} r={[0.12, 0, -0.1]} ink={0.003} />
			<Part g={G.cone(0.1, 0.24, 10)} c="#c9a04a" p={[x1 - 0.06, 0.12, z1 - 0.18]} r={[Math.PI, 0, 0]} ink={0.004} />
						<Door c={[(CAB.closetDoor.x[0] + CAB.closetDoor.x[1]) / 2, 0, CAB.Z1 + 0.02]} w={CAB.closetDoor.x[1] - CAB.closetDoor.x[0]} h={CAB.closetDoor.y[1]} axis="x" open={open} hinge={1} swing={1} face={pmat('telInsideM', TT.rulesDoor())} back={boardMat('#6b4529', 4, 0.8, 2.0)} plainFace decor={<ClosetScratches h={CAB.closetDoor.y[1]} />} shake={shake} t={t} />
			{/* the hand: up out of the water by the feet, fingers reaching toward the door (Part 4) */}
			{hand > 0.01 ? (
																<group position={[x0 + 0.3, -0.05 + 0.09 * hand, CAB.Z1 + 0.22]} quaternion={HAND_Q} scale={1.3}>
					<WetHand curl={0.15 + 0.45 * hand} />
				</group>
			) : null}
		</group>
	);
};
const Hallway: React.FC<{bed1: number; bed2: number; bathOpen: number}> = ({bed1, bed2, bathOpen}) => {
	const [z0, z1] = CAB.hall.z;
	const x0 = CAB.X1;
	const x1 = CAB.hall.x1;
	const H = CAB.HH;
	const L = x1 - x0;
	const wall = boardMat('#7a5232', 6, L, H);
	const holesN = [{a: 4.3, b: 5.1}];
	const holesS = [{a: 5.6, b: 6.4}];
	const seg = (z: number, holes: {a: number; b: number}[], key: string) => {
		const out: React.ReactNode[] = [];
		let x = x0 + 0.1;
		holes.forEach((h, i) => {
			out.push(<TPart key={key + i} g={G.box(h.a - x, H, 0.08)} m={wall} p={[(x + h.a) / 2, H / 2, z]} ink={false} />);
			out.push(<TPart key={key + 'u' + i} g={G.box(h.b - h.a, H - 2.0, 0.08)} m={wall} p={[(h.a + h.b) / 2, 2.0 + (H - 2.0) / 2, z]} ink={false} />);
			x = h.b;
		});
		out.push(<TPart key={key + 'e'} g={G.box(x1 - x, H, 0.08)} m={wall} p={[(x + x1) / 2, H / 2, z]} ink={false} />);
		return out;
	};
	return (
		<group>
			{seg(z0 - 0.04, holesN, 'n')}
			{seg(z1 + 0.04, holesS, 's')}
			<mesh position={[(x0 + x1) / 2, H + 0.02, (z0 + z1) / 2]} scale={[L, 0.04, z1 - z0 + 0.2]} geometry={G.box(1, 1, 1)} material={boardMat('#6a4428', 8, L, 1.2)} />
			<Part g={G.box(L, 0.1, 0.03)} c="#5a3a22" p={[(x0 + x1) / 2, 0.05, z0 + 0.015]} ink={0.003} />
			<Part g={G.box(L, 0.1, 0.03)} c="#5a3a22" p={[(x0 + x1) / 2, 0.05, z1 - 0.015]} ink={0.003} />
			{[[4.7, z0 - 0.9], [6.0, z1 + 0.9]].map(([bx, bz], i) => (
				<mesh key={'br' + i} position={[bx, H / 2, bz]} scale={[1.8, H, 1.7]} geometry={G.box(1, 1, 1)} material={mat('#100c0a', {side: THREE.BackSide})} />
			))}
			<Door c={[4.7, 0, z0 - 0.04]} w={0.8} h={2.0} axis="x" open={bed1} hinge={-1} swing={1} />
			<Door c={[6.0, 0, z1 + 0.04]} w={0.8} h={2.0} axis="x" open={bed2} hinge={1} swing={-1} />
			{/* a little framed sampler and a hook with a towel */}
			<Part g={G.box(0.3, 0.36, 0.02)} c="#5a3a22" p={[5.6, 1.5, z0 + 0.02]} ink={0.004} />
			<mesh position={[5.6, 1.5, z0 + 0.032]} geometry={G.plane(0.24, 0.3)} material={mat('#e9dfc6')} />
			{/* bathroom doorway frame at the end */}
			<Door c={[x1, 0, (CAB.bath.door[0] + CAB.bath.door[1]) / 2]} w={CAB.bath.door[1] - CAB.bath.door[0]} h={2.0} axis="z" open={bathOpen * 1.2} hinge={-1} swing={1} />
			<TPart g={G.box(0.12, H, CAB.bath.door[0] - CAB.bath.z[0] + 0.08)} m={wall} p={[x1, H / 2, (CAB.bath.z[0] + CAB.bath.door[0]) / 2 - 0.04]} ink={false} />
			<TPart g={G.box(0.12, H, CAB.bath.z[1] - CAB.bath.door[1] + 0.08)} m={wall} p={[x1, H / 2, (CAB.bath.door[1] + CAB.bath.z[1]) / 2 + 0.04]} ink={false} />
			<TPart g={G.box(0.12, H - 2.0, CAB.bath.door[1] - CAB.bath.door[0])} m={wall} p={[x1, 2.0 + (H - 2.0) / 2, (CAB.bath.door[0] + CAB.bath.door[1]) / 2]} ink={false} />
		</group>
	);
};
export const TUB_TOP = 0.62;
const Bathroom: React.FC<{water: number; flash: number; bubble: number; t: number}> = ({water, flash, bubble, t}) => {
	const [x0, x1] = CAB.bath.x;
	const [z0, z1] = CAB.bath.z;
	const H = CAB.HH;
	const tile = pmat('telTileM', TT.tiles([3, 1]));
	const upper = boardMat('#b9a98a', 8, 2.6, 1.2);
	const wallN = (z: number, key: string) => (
		<group key={key}>
			<TPart g={G.box(x1 - x0, 1.2, 0.08)} m={tile} p={[(x0 + x1) / 2, 0.6, z]} ink={false} />
			<TPart g={G.box(x1 - x0, H - 1.2, 0.08)} m={upper} p={[(x0 + x1) / 2, 1.2 + (H - 1.2) / 2, z]} ink={false} />
		</group>
	);
	const tub = CAB.tub;
	const TL = 1.6;
	const TW = 0.78;
	return (
		<group>
			{wallN(z0 - 0.04, 'n')}
			{wallN(z1 + 0.04, 's')}
			<TPart g={G.box(0.08, 1.2, z1 - z0)} m={tile} p={[x1 + 0.04, 0.6, (z0 + z1) / 2]} ink={false} />
			<TPart g={G.box(0.08, H - 1.2, z1 - z0)} m={upper} p={[x1 + 0.04, 1.2 + (H - 1.2) / 2, (z0 + z1) / 2]} ink={false} />
			<mesh position={[(x0 + x1) / 2, H + 0.02, (z0 + z1) / 2]} scale={[x1 - x0 + 0.2, 0.04, z1 - z0 + 0.2]} geometry={G.box(1, 1, 1)} material={mat('#cfc6b0')} />
			<mesh position={[(x0 + x1) / 2, 0.003, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(x1 - x0, z1 - z0)} material={pmat('telBathFloor', TT.tiles([4, 4]))} receiveShadow />
			{/* clawfoot tub: rounded white shell, a dark rim, four brass feet, faucet on the far end */}
			<group position={tub}>
				<Part g={G.rbox(TW, 0.2, TL, 0.09, 4)} c="#f1efe8" p={[0, 0.22, 0]} ink={0.008} sheen />
				{[1, -1].map((sd) => (
					<Part key={'tw' + sd} g={G.rbox(0.07, TUB_TOP - 0.15, TL, 0.035, 3)} c="#f1efe8" p={[sd * (TW / 2 - 0.035), 0.15 + (TUB_TOP - 0.15) / 2, 0]} ink={0.007} sheen />
				))}
				{[1, -1].map((sd) => (
					<Part key={'te' + sd} g={G.rbox(TW, TUB_TOP - 0.15, 0.08, 0.04, 3)} c="#f1efe8" p={[0, 0.15 + (TUB_TOP - 0.15) / 2, sd * (TL / 2 - 0.04)]} ink={0.007} sheen />
				))}
				<mesh position={[0, 0.325, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(TW - 0.14, TL - 0.16)} material={mat('#cfd3cf')} />
				{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => (
					<Part key={i} g={G.sphere(0.05, 10)} c="#b08a4a" p={[a * (TW / 2 - 0.1), 0.06, b * (TL / 2 - 0.18)]} s={[1, 1.4, 1]} ink={0.004} sheen />
				))}
				<Part g={G.cyl(0.016, 0.016, 0.2, 8)} c="#c9b07a" p={[0, 0.72, -TL / 2 + 0.03]} ink={0.003} sheen />
				<Part g={G.torus(0.07, 0.014, Math.PI, 12)} c="#c9b07a" p={[0, 0.82, -TL / 2 + 0.1]} r={[0, Math.PI / 2, 0]} ink={0.003} sheen />
				<Part g={G.cyl(0.018, 0.012, 0.05, 8)} c="#c9b07a" p={[0, 0.79, -TL / 2 + 0.17]} ink={0.003} sheen />
				{[1, -1].map((sd) => (
					<group key={'tp' + sd}>
						<Part g={G.cyl(0.012, 0.012, 0.08, 8)} c="#c9b07a" p={[sd * 0.12, 0.67, -TL / 2 + 0.03]} ink={0.003} sheen />
						<Part g={G.cyl(0.03, 0.03, 0.02, 10)} c="#e8e2d2" p={[sd * 0.12, 0.72, -TL / 2 + 0.03]} ink={0.003} />
					</group>
				))}
				{/* black lake water filling the tub, bubbling (Part 6) */}
				{water > 0.01 ? (
					<group>
						<mesh position={[0, 0.2 + water * (TUB_TOP - 0.24), 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(TW - 0.08, TL - 0.08)} material={mat('#06090c', {sheen: true})} />
						{bubble > 0.01
							? Array.from({length: 10}, (_, i) => {
									const u = (t * (0.9 + hash(i) * 0.8) + hash(i * 3)) % 1;
									return <Part key={i} g={G.sphere(0.02 + hash(i * 7) * 0.025, 8)} c="#1a2228" p={[(hash(i * 5) - 0.5) * (TW - 0.2), 0.21 + water * (TUB_TOP - 0.24), (hash(i * 9) - 0.5) * (TL - 0.3)]} s={[1, 0.6 * (1 - u) * bubble, 1]} ink={0.002} shadow={false} />;
								})
							: null}
					</group>
				) : null}
			</group>
			{/* pedestal sink, mirror (dark: the power is off), toilet, a small window */}
			<Part g={G.cyl(0.06, 0.09, 0.78, 12)} c="#f1efe8" p={[7.7, 0.39, z0 + 0.25]} ink={0.005} />
			<Part g={G.rbox(0.5, 0.12, 0.4, 0.05, 3)} c="#f1efe8" p={[7.7, 0.84, z0 + 0.25]} ink={0.006} sheen />
			<Part g={G.rbox(0.48, 0.62, 0.03, 0.02, 2)} c="#6e4a2c" p={[7.7, 1.5, z0 + 0.015]} ink={0.005} />
			<mesh position={[7.7, 1.5, z0 + 0.032]} geometry={G.plane(0.4, 0.54)} material={mat('#2a3440', {sheen: true})} />
			<Part g={G.rbox(0.38, 0.4, 0.5, 0.12, 3)} c="#f1efe8" p={[8.4, 0.2, z0 + 0.32]} ink={0.006} />
			<Part g={G.rbox(0.4, 0.4, 0.16, 0.04, 2)} c="#f1efe8" p={[8.4, 0.6, z0 + 0.1]} ink={0.006} />
			<Window c={[8.1, 1.7, z1 + 0.0]} w={0.5} h={0.45} axis="x" flash={flash} cross={false} />
		</group>
	);
};

// ---------- outside: ground, porch, lake, dock, pines ----------
const Pine: React.FC<{p: V3; s: number}> = ({p, s}) => (
	<group position={p} scale={s}>
		<Part g={G.cyl(0.08, 0.12, 1.0, 8)} c="#3a2a1e" p={[0, 0.5, 0]} ink={0.006} shadow={false} />
		{[0, 1, 2, 3].map((i) => (
			<Part key={i} g={G.cone(1.1 - i * 0.24, 1.3, 10)} c={i % 2 ? '#1e3a2e' : '#24443a'} p={[0, 1.2 + i * 0.75, 0]} ink={0.012} shadow={false} />
		))}
	</group>
);
const gableGeo = () =>
	G.shape('telGable', () => {
		const sh = new THREE.Shape();
		sh.moveTo(-2.9, 0);
		sh.lineTo(2.9, 0);
		sh.lineTo(0, 1.6);
		sh.closePath();
		const g = new THREE.ExtrudeGeometry(sh, {depth: 0.24, bevelEnabled: false});
		g.translate(0, 0, -0.12);
		return g;
	});
export const Exterior: React.FC<{t: number; flash: number; glow?: number}> = ({t, flash, glow = 1}) => {
	const sky = useMemo(() => new THREE.MeshBasicMaterial({map: TT.nightSky(), side: THREE.BackSide, toneMapped: false, fog: false}), []);
	sky.color.setScalar(0.95 + 1.6 * flash); // set every frame: a pure function of `flash`
	const D = CAB.dock;
	const L = CAB.lake;
	const planks: React.ReactNode[] = [];
	for (let i = 0; i < Math.round((D.z0 - D.z1) / 0.2); i++) {
		const z = D.z0 - 0.1 - i * 0.2;
		const missing = i === 23 || i === 31;
		if (missing) continue;
		planks.push(<Part key={i} g={G.box(D.w, 0.05, 0.18)} c={i % 3 ? '#5a4a38' : '#4e4030'} p={[D.x + (hash(i) - 0.5) * 0.02, 0.05 + (hash(i * 3) - 0.5) * 0.01, z]} r={[0, (hash(i * 7) - 0.5) * 0.02, 0]} ink={0.004} shadow={false} />);
	}
	const pines: React.ReactNode[] = [];
	for (let i = 0; i < 46; i++) {
		const a = hash(i * 2.7) * Math.PI * 2;
		const rr = 11 + hash(i * 5.3) * 14;
		const x = Math.cos(a) * rr + 3;
		const z = Math.sin(a) * rr * 0.8;
				if (z < L.shoreZ - 1 && Math.abs(x - D.x) < 30) continue; // not in the lake
		if (z < -1 && z > L.shoreZ - 2 && Math.abs(x - D.x) < 3.2) continue; // keep the view from the back door to the dock clear
		pines.push(<Pine key={i} p={[x, 0, z]} s={1.4 + hash(i * 9) * 1.2} />);
	}
	// the far shore: a ring of pines across the water
	for (let i = 0; i < 30; i++) {
		pines.push(<Pine key={'f' + i} p={[-30 + i * 2.2 + hash(i) * 1.5, L.waterY, -42 - hash(i * 3) * 6]} s={2.2 + hash(i * 4) * 1.4} />);
	}
	return (
		<group>
			<mesh geometry={G.sphere(80, 24)} material={sky} />
			{/* warm lantern glow in the windows, seen only from outside (one-sided planes facing out) */}
			{glow > 0.02
				? [
						{c: [(CAB.lakeWin.x[0] + CAB.lakeWin.x[1]) / 2, (CAB.lakeWin.y[0] + CAB.lakeWin.y[1]) / 2, CAB.Z0 + 0.06] as V3, w: CAB.lakeWin.x[1] - CAB.lakeWin.x[0], h: CAB.lakeWin.y[1] - CAB.lakeWin.y[0], ry: Math.PI},
						{c: [CAB.X0 + 0.06, (CAB.westWin.y[0] + CAB.westWin.y[1]) / 2, (CAB.westWin.z[0] + CAB.westWin.z[1]) / 2] as V3, w: CAB.westWin.z[1] - CAB.westWin.z[0], h: CAB.westWin.y[1] - CAB.westWin.y[0], ry: -Math.PI / 2},
						{c: [CAB.X1 - 0.06, (CAB.kitWin.y[0] + CAB.kitWin.y[1]) / 2, (CAB.kitWin.z[0] + CAB.kitWin.z[1]) / 2] as V3, w: CAB.kitWin.z[1] - CAB.kitWin.z[0], h: CAB.kitWin.y[1] - CAB.kitWin.y[0], ry: Math.PI / 2},
					].map((wv, i) => <mesh key={'wg' + i} position={wv.c} rotation={[0, wv.ry, 0]} geometry={G.plane(wv.w, wv.h)} material={mat('#ffb45e', {flat: true, opacity: Math.round(glow * 0.8 * 10) / 10})} />)
				: null}
			{/* ground: dark wet grass, a slope down to the water's edge */}
			<mesh position={[3, -0.02, 6]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(80, 30)} material={mat('#24321f')} receiveShadow />
			<mesh position={[3, -0.3, L.shoreZ + 3.2]} rotation={[-Math.PI / 2 + 0.09, 0, 0]} geometry={G.plane(80, 6.6)} material={mat('#2a3322')} receiveShadow />
						<mesh position={[3, L.waterY, -40]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(120, 64)} material={mat('#0e1a27', {sheen: true})} />
						{/* the far shore: dark ground under the far pines (without it the sky showed through below their branches) */}
						<mesh position={[3, L.waterY + 0.02, -66]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(150, 44)} material={mat('#0b130f')} />
			{/* and a dark wooded hillside behind them, so no sky shows between the trunks */}
			<mesh position={[3, L.waterY + 3.2, -53]} geometry={G.plane(150, 6.4)} material={mat('#0b130f')} />
			{/* the water's edge (a faint wet line) and a broken moon path across the lake, so the water reads at night */}
			<mesh position={[3, L.waterY + 0.025, L.shoreZ - 0.05]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(80, 0.18)} material={mat('#41566a', {flat: true, opacity: 0.7})} />
			{Array.from({length: 34}, (_, i) => {
				const z = L.shoreZ - 2.2 - i * 0.95 - hash(i * 4.1) * 0.5;
				const far = -z;
				const w = (0.6 + hash(i * 2.3) * 1.4) * (0.5 + far * 0.04);
				// slow shimmer (well under 1 Hz: no strobing)
				const a = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 1.7)) * (1 - i / 44);
				return <mesh key={'mp' + i} position={[D.x + 2.3 + far * 0.04 + (hash(i * 6.7) - 0.5) * (0.4 + far * 0.03), L.waterY + 0.03 + far * 0.0015, z]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(w, 0.2 + far * 0.07)} material={mat('#a9c2df', {flat: true, opacity: Math.round(a * 8) / 8})} />;
			})}
			{/* rain rings on the water near the dock */}
			{Array.from({length: 18}, (_, i) => {
				const u = (t * 1.3 + hash(i * 1.9)) % 1;
				return <mesh key={i} position={[D.x - 3 + hash(i * 3.1) * 6, L.waterY + 0.005, D.z0 - 1 - hash(i * 7.3) * 7]} rotation={[-Math.PI / 2, 0, 0]} scale={0.05 + u * 0.25} geometry={G.torus(1, 0.04, Math.PI * 2, 16)} material={mat('#3a4a5a', {opacity: 0.6 * (1 - u)})} />;
			})}
			{/* the old dock on its posts */}
			{planks}
			{[0, 1, 2, 3, 4, 5].map((i) =>
				[1, -1].map((sd) => <Part key={`${i}${sd}`} g={G.cyl(0.07, 0.07, 1.2, 8)} c="#3a2e22" p={[D.x + sd * (D.w / 2 - 0.05), -0.45, D.z0 - 0.3 - i * ((D.z0 - D.z1 - 0.6) / 5)]} ink={0.004} shadow={false} />),
			)}
			{/* back steps down to the grass */}
			{[0, 1, 2].map((i) => (
				<Part key={'st' + i} g={G.box(1.2, 0.06, 0.3)} c="#4e4030" p={[2.05, 0.03 - i * 0.0, CAB.Z0 - 0.45 - i * 0.3]} ink={0.004} />
			))}
			{pines}
			{/* gable roof over the main room (ridge along x), a lower roof over the hallway wing, the chimney */}
			{[1, -1].map((sd) => (
				<Part key={'rf' + sd} g={G.box(7.2, 0.14, 3.55)} c="#2e2a28" p={[0, CAB.H + 0.95, sd * 1.55]} r={[sd * 0.5, 0, 0]} ink={0.01} />
			))}
			{[CAB.X0 - 0.12, CAB.X1 + 0.12].map((x, i) => (
				<mesh key={'gb' + i} position={[x, CAB.H, 0]} rotation={[0, Math.PI / 2, 0]} geometry={gableGeo()} material={mat('#5e4128')} castShadow />
			))}
			<Part g={G.box(6.5, 0.12, 3.4)} c="#2e2a28" p={[6.35, CAB.HH + 0.42, 0.7]} r={[0.12, 0, 0]} ink={0.01} />
			<TPart g={G.box(0.7, 1.6, 0.9)} m={pmat('telStoneC', TT.stone([0.6, 1.2]))} p={[CAB.X0 - 0.1, CAB.H + 1.0, -0.6]} ink={0.008} />
			<LogWall axis="x" at={-0.7} from={3.2} to={9.6} out={-1} h={CAB.HH + 0.2} />
			<LogWall axis="x" at={2.1} from={3.2} to={9.6} out={1} h={CAB.HH + 0.2} />
			<LogWall axis="z" at={9.5} from={-0.7} to={2.1} out={1} h={CAB.HH + 0.2} />
			{/* front porch with a roof on posts */}
			<Part g={G.box(4.6, 0.12, 1.8)} c="#5a4a38" p={[-1.0, 0.06, CAB.Z1 + 1.12]} ink={0.006} />
			{[-3.1, -1.0, 1.1].map((x, i) => (
				<Part key={'pp' + i} g={G.box(0.14, 2.4, 0.14)} c="#4a3a28" p={[x, 1.2, CAB.Z1 + 1.9]} ink={0.005} />
			))}
			<Part g={G.box(4.8, 0.1, 2.1)} c="#2e2a28" p={[-1.0, 2.48, CAB.Z1 + 1.0]} r={[-0.12, 0, 0]} ink={0.008} />
		</group>
	);
};

// ---------- the whole cabin ----------
export type CabinProps = {
	t: number;
	flash?: number; // lightning 0..1
	power?: number; // 0 = dark, 1 = lamps on (end of Part 6)
	ember?: number;
	doors?: {front?: number; back?: number; closet?: number; bath?: number; bed1?: number; bed2?: number};
	frontShake?: number;
	photoFall?: number[];
	photoTilt?: number[];
	handprint?: number;
	winHand?: number; // the small wet handprint on the west window (Part 2)
	westOpen?: number; // the west window blown open (radians)
	prints?: number; // wet footprints from the back door to the rug, 0..1 revealed
		puddle?: number;
	printsOut?: number; // wet prints outside, from the lake up to the back steps
		tubWater?: number;
	tubBubble?: number;
			closetHand?: number;
	closetShake?: number;
	closetCut?: boolean;
	exterior?: boolean;
	winGlow?: number; // lantern light in the windows seen from outside
};
export const Cabin: React.FC<CabinProps> = ({t, flash = 0, power = 0, ember = 1, doors = {}, frontShake = 0, photoFall, photoTilt, handprint = 0, winHand = 0, westOpen = 0, prints = 0, puddle = 0, printsOut = 0, tubWater = 0, tubBubble = 0, closetHand = 0, closetShake = 0, closetCut = false, exterior = true, winGlow = 1}) => {
	const H = CAB.H;
	const {X0, X1, Z0, Z1} = CAB;
	const holesN: Hole[] = [
		{a: CAB.lakeWin.x[0] - 0.09, b: CAB.lakeWin.x[1] + 0.09, y0: CAB.lakeWin.y[0] - 0.09, y1: CAB.lakeWin.y[1] + 0.09},
		{a: CAB.backDoor.x[0] - 0.09, b: CAB.backDoor.x[1] + 0.09, y0: -1, y1: CAB.backDoor.y[1] + 0.09},
	];
	const holesS: Hole[] = [
		{a: CAB.frontDoor.x[0] - 0.09, b: CAB.frontDoor.x[1] + 0.09, y0: -1, y1: CAB.frontDoor.y[1] + 0.09},
		{a: CAB.closetDoor.x[0] - 0.09, b: CAB.closetDoor.x[1] + 0.09, y0: -1, y1: CAB.closetDoor.y[1] + 0.09},
	];
	const holesW: Hole[] = [{a: CAB.westWin.z[0] - 0.09, b: CAB.westWin.z[1] + 0.09, y0: CAB.westWin.y[0] - 0.09, y1: CAB.westWin.y[1] + 0.09}];
	const holesE: Hole[] = [
		{a: CAB.kitWin.z[0] - 0.09, b: CAB.kitWin.z[1] + 0.09, y0: CAB.kitWin.y[0] - 0.09, y1: CAB.kitWin.y[1] + 0.09},
		{a: CAB.hall.z[0], b: CAB.hall.z[1], y0: -1, y1: CAB.hall.y[1]},
	];
	const ceil = boardMat('#7a5232', 10, X1 - X0, 2);
	return (
		<group>
			{/* floor for the whole cabin */}
			<mesh position={[3.1, -0.03, 0.55]} geometry={G.box(12.8, 0.06, 6.5)} material={plankMat(12.8, 6.5)} receiveShadow />
			{/* the rug */}
			<mesh position={[CAB.rug[0], 0.006, CAB.rug[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.84, 1]} geometry={G.circle(CAB.rugR, 64)} material={pmat('telRugM', TT.rug())} receiveShadow />
			{/* walls */}
			<LogWall axis="x" at={Z0} from={X0 - 0.15} to={X1 + 0.15} out={-1} h={H} holes={holesN} />
			<LogWall axis="x" at={Z1} from={X0 - 0.15} to={X1 + 0.15} out={1} h={H} holes={holesS} />
			<LogWall axis="z" at={X0} from={Z0} to={Z1} out={-1} h={H} holes={holesW} />
			<LogWall axis="z" at={X1} from={Z0} to={Z1} out={1} h={H} holes={holesE} />
			{/* ceiling boards and three log beams */}
			<mesh position={[0, H + 0.04, 0]} scale={[X1 - X0 + 0.4, 0.08, Z1 - Z0 + 0.4]} geometry={G.box(1, 1, 1)} material={ceil} />
			{[-1.6, 0, 1.6].map((x, i) => (
				<TPart key={i} g={G.cyl(0.13, 0.13, Z1 - Z0, 16)} m={logMat(Z1 - Z0)} p={[x, H - 0.12, 0]} r={[Math.PI / 2, 0, 0]} ink={0.008} />
			))}
			{/* the hanging ceiling lamp (dark until the power comes back) */}
			<Part g={G.cyl(0.006, 0.006, 0.5, 6)} c="#2a2a2a" p={[-0.2, H - 0.25, -0.3]} ink={false} />
			<mesh position={[-0.2, H - 0.58, -0.3]} geometry={G.cone(0.24, 0.18, 20)} material={mat('#3a4a3a')} />
			<mesh position={[-0.2, H - 0.66, -0.3]} geometry={G.sphere(0.06, 12)} material={mat('#fff2cc', {emissive: power > 0.5 ? 1 : 0})} />
			{/* openings */}
			<Window c={[(CAB.lakeWin.x[0] + CAB.lakeWin.x[1]) / 2, (CAB.lakeWin.y[0] + CAB.lakeWin.y[1]) / 2, Z0 - 0.02]} w={CAB.lakeWin.x[1] - CAB.lakeWin.x[0]} h={CAB.lakeWin.y[1] - CAB.lakeWin.y[0]} axis="x" flash={flash} />
			<Window c={[X0 - 0.02, (CAB.westWin.y[0] + CAB.westWin.y[1]) / 2, (CAB.westWin.z[0] + CAB.westWin.z[1]) / 2]} w={CAB.westWin.z[1] - CAB.westWin.z[0]} h={CAB.westWin.y[1] - CAB.westWin.y[0]} axis="z" flash={flash} open={westOpen} />
			<Window c={[X1 + 0.02, (CAB.kitWin.y[0] + CAB.kitWin.y[1]) / 2, (CAB.kitWin.z[0] + CAB.kitWin.z[1]) / 2]} w={CAB.kitWin.z[1] - CAB.kitWin.z[0]} h={CAB.kitWin.y[1] - CAB.kitWin.y[0]} axis="z" flash={flash} />
			<Door c={[(CAB.backDoor.x[0] + CAB.backDoor.x[1]) / 2, 0, Z0 - 0.02]} w={CAB.backDoor.x[1] - CAB.backDoor.x[0]} h={CAB.backDoor.y[1]} axis="x" open={doors.back ?? 0} hinge={1} swing={-1} t={t} />
			<Door c={[(CAB.frontDoor.x[0] + CAB.frontDoor.x[1]) / 2, 0, Z1 + 0.02]} w={CAB.frontDoor.x[1] - CAB.frontDoor.x[0]} h={CAB.frontDoor.y[1]} axis="x" open={doors.front ?? 0} hinge={-1} swing={1} shake={frontShake} t={t} />
			<Frame c={[X1 + 0.02, CAB.hall.y[1] / 2, (CAB.hall.z[0] + CAB.hall.z[1]) / 2]} w={CAB.hall.z[1] - CAB.hall.z[0]} h={CAB.hall.y[1]} axis="z" depth={0.34} />
			{/* rooms and furniture */}
			<Fireplace t={t} ember={ember} />
			<Kitchen />
			<PhotoWall fall={photoFall} tilt={photoTilt} />
			<CoatHooks />
			<Couch p={CAB.couch} rotY={Math.PI} handprint={handprint} />
			{winHand > 0.01 ? (
				<group position={[X0 - 0.03, CAB.westWin.y[0] + 0.32, 1.2]} rotation={[0, Math.PI / 2, 0.15]}>
					<HandPrint a={winHand} col="#d8e6ee" />
				</group>
			) : null}
						{prints > 0.01 || puddle > 0.01 ? <FootPrints n={prints} puddle={puddle} /> : null}
			{exterior ? <OutPrints a={printsOut} /> : null}
			<Armchair p={[-2.35, 0, 1.05]} rotY={Math.PI * 0.78} />
			<SideTable p={[1.3, 0, 1.35]} lampOn={power} />
			<Bookshelf p={[0.95, 0, Z0 + 0.25]} rotY={0} />
						<Closet open={doors.closet ?? 0} t={t} hand={closetHand} shake={closetShake} cut={closetCut} />
			<Hallway bed1={doors.bed1 ?? 0} bed2={doors.bed2 ?? 0} bathOpen={doors.bath ?? 1.3} />
			<Bathroom water={tubWater} flash={flash} bubble={tubBubble} t={t} />
			{exterior ? <Exterior t={t} flash={flash} glow={winGlow} /> : null}
		</group>
	);
};
