import React from 'react';
import {Part, shade} from '../sign/Kid';
import {G, mat} from '../sign/toon';
import {V3, hash} from '../sign/kit';

// ---------------------------------------------------------------------------------------------
// The sting: Sam's house, the next day. A small suburban house in summer daylight: pale blue clapboard, white trim,
// a porch three steps up, the front door open. The front wall's outside face is the plane z = 0 and the house faces
// +z (the street); the porch deck runs from the wall to z = 1.7 at y = HOUSE.deck. Metres, y up, the lawn at y 0.
// ---------------------------------------------------------------------------------------------
export const HOUSE = {
	deck: 0.45, // porch floor (stand on it with y = 0.45)
	doorX: [-0.5, 0.5] as [number, number],
	doorTop: 2.55,
	porchZ: 1.7,
	steps: 2,
	stepD: 0.22,
	wallH: 3.3,
	wallX: [-4.2, 4.2] as [number, number],
};
const siding = '#a9cbe2';
const trim = '#f7f4ec';
const deckC = '#b9a68a';
const roofC = '#5b5f6e';
const lawn = '#6eaa4c';

// one run of clapboard between x0 and x1 (from y0 to y1): the wall and the board lines
const Clap: React.FC<{x0: number; x1: number; y0: number; y1: number}> = ({x0, x1, y0, y1}) => {
	const w = x1 - x0;
	const h = y1 - y0;
	const n = Math.floor(h / 0.17);
	return (
		<group>
			<Part g={G.box(w, h, 0.16)} c={siding} p={[(x0 + x1) / 2, (y0 + y1) / 2, -0.08]} ink={0.006} />
			{Array.from({length: n}, (_, i) => (
				<Part key={i} g={G.box(w, 0.018, 0.012)} c={shade(siding, 0.78)} p={[(x0 + x1) / 2, y0 + 0.17 * (i + 1) - 0.01, 0.004]} ink={false} shadow={false} />
			))}
		</group>
	);
};
// a window with white trim, four panes and two shutters
const Win: React.FC<{x: number; y: number; w?: number; h?: number}> = ({x, y, w = 1.0, h = 1.25}) => (
	<group position={[x, y, 0]}>
		<Part g={G.box(w, h, 0.02)} c="#2f4a66" p={[0, 0, 0.012]} ink={false} sheen />
		{/* a pale curtain inside */}
		<Part g={G.box(w * 0.36, h * 0.92, 0.01)} c="#efe6d2" p={[-w * 0.3, 0, 0.004]} ink={false} shadow={false} />
		<Part g={G.box(w + 0.16, 0.09, 0.06)} c={trim} p={[0, h / 2 + 0.045, 0.03]} ink={0.005} />
		<Part g={G.box(w + 0.22, 0.07, 0.12)} c={trim} p={[0, -h / 2 - 0.035, 0.05]} ink={0.005} />
		<Part g={G.box(0.08, h, 0.05)} c={trim} p={[-w / 2 - 0.04, 0, 0.025]} ink={0.005} />
		<Part g={G.box(0.08, h, 0.05)} c={trim} p={[w / 2 + 0.04, 0, 0.025]} ink={0.005} />
		<Part g={G.box(0.04, h, 0.03)} c={trim} p={[0, 0, 0.03]} ink={false} />
		<Part g={G.box(w, 0.04, 0.03)} c={trim} p={[0, 0, 0.03]} ink={false} />
		{[-1, 1].map((s) => (
			<group key={s} position={[s * (w / 2 + 0.3), 0, 0.03]}>
				<Part g={G.box(0.4, h + 0.1, 0.04)} c="#3d5f7e" ink={0.005} />
				{Array.from({length: 7}, (_, i) => (
					<Part key={i} g={G.box(0.32, 0.025, 0.012)} c={shade('#3d5f7e', 0.72)} p={[0, -h / 2 + 0.12 + i * ((h - 0.14) / 6), 0.024]} ink={false} shadow={false} />
				))}
			</group>
		))}
	</group>
);
const Bush: React.FC<{p: V3; s?: number; c?: string}> = ({p, s = 1, c = '#4f8a3c'}) => (
	<group position={p} scale={s}>
		<Part g={G.sphere(0.42, 14)} c={c} p={[0, 0.32, 0]} s={[1.2, 0.85, 1]} ink={0.008} />
		<Part g={G.sphere(0.3, 12)} c={shade(c, 1.12)} p={[0.32, 0.26, 0.08]} ink={0.007} />
		<Part g={G.sphere(0.28, 12)} c={shade(c, 0.92)} p={[-0.34, 0.24, 0.05]} ink={0.007} />
	</group>
);
const Flowers: React.FC<{x0: number; x1: number; z: number}> = ({x0, x1, z}) => (
	<group>
		<Part g={G.box(x1 - x0, 0.06, 0.5)} c="#5a3e2a" p={[(x0 + x1) / 2, 0.03, z]} ink={0.004} />
		{Array.from({length: Math.round((x1 - x0) / 0.18)}, (_, i) => {
			const x = x0 + 0.09 + i * 0.18;
			const c = ['#f2c14e', '#e8667a', '#f4f0e8', '#b57be0'][Math.floor(hash(i * 3.1) * 4)];
			return (
				<group key={i} position={[x, 0.06, z + (hash(i * 7.3) - 0.5) * 0.3]}>
					<Part g={G.cyl(0.008, 0.008, 0.18, 5)} c="#3f7a33" p={[0, 0.09, 0]} ink={false} shadow={false} />
					<Part g={G.sphere(0.045, 8)} c={c} p={[0, 0.2, 0]} ink={0.003} />
				</group>
			);
		})}
	</group>
);
const Tree: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<Part g={G.cyl(0.14, 0.2, 2.4, 10)} c="#6b4a32" p={[0, 1.2, 0]} ink={0.008} />
		<Part g={G.sphere(1.3, 16)} c="#4c8a3a" p={[0, 3.0, 0]} ink={0.012} />
		<Part g={G.sphere(0.9, 14)} c="#5a9c44" p={[0.8, 2.7, 0.3]} ink={0.01} />
		<Part g={G.sphere(0.85, 14)} c="#447f34" p={[-0.8, 2.6, -0.2]} ink={0.01} />
	</group>
);
// a picket fence along x at z, with a gate gap at the path
const Fence: React.FC<{z: number; x0: number; x1: number; gap: [number, number]}> = ({z, x0, x1, gap}) => {
	const n = Math.round((x1 - x0) / 0.16);
	return (
		<group>
			{Array.from({length: n}, (_, i) => {
				const x = x0 + i * 0.16;
				if (x > gap[0] && x < gap[1]) return null;
				return <Part key={i} g={G.box(0.08, 0.85, 0.025)} c={trim} p={[x, 0.425, z]} ink={0.004} />;
			})}
			{[0.25, 0.65].map((y) => (
				<group key={y}>
					<Part g={G.box(gap[0] - x0, 0.06, 0.03)} c={trim} p={[(x0 + gap[0]) / 2, y, z - 0.03]} ink={0.004} />
					<Part g={G.box(x1 - gap[1], 0.06, 0.03)} c={trim} p={[(gap[1] + x1) / 2, y, z - 0.03]} ink={0.004} />
				</group>
			))}
		</group>
	);
};

export const HouseSet: React.FC<{door?: number}> = ({door = 1.25}) => {
	const H = HOUSE;
	const [dx0, dx1] = H.doorX;
	const [wx0, wx1] = H.wallX;
	return (
		<group>
			{/* lawn, the path up to the steps, the street beyond the fence */}
			<mesh position={[0, -0.002, 6]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(60, 40)} material={mat(lawn)} receiveShadow />
			<Part g={G.box(1.1, 0.03, 6.4)} c="#cfc8ba" p={[0, 0.015, H.porchZ + H.steps * H.stepD + 3.2]} ink={0.004} />
			{Array.from({length: 9}, (_, i) => (
				<Part key={'pj' + i} g={G.box(1.1, 0.032, 0.012)} c={shade('#cfc8ba', 0.8)} p={[0, 0.016, H.porchZ + H.steps * H.stepD + 0.7 * (i + 1)]} ink={false} shadow={false} />
			))}
			<mesh position={[0, 0.004, 13.5]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(60, 6)} material={mat('#5d5f66')} receiveShadow />
			{/* the house: clapboard round the door, the windows, the trim, the roof */}
			<Clap x0={wx0} x1={dx0} y0={0} y1={H.wallH} />
			<Clap x0={dx1} x1={wx1} y0={0} y1={H.wallH} />
			<Clap x0={dx0} x1={dx1} y0={H.doorTop} y1={H.wallH} />
			<Part g={G.box(wx1 - wx0 + 0.1, 0.45, 0.2)} c="#8c8a86" p={[0, 0.225, -0.05]} ink={0.006} />
			{[wx0, wx1].map((x) => (
				<Part key={x} g={G.box(0.14, H.wallH, 0.2)} c={trim} p={[x, H.wallH / 2, 0.0]} ink={0.006} />
			))}
			<Win x={-2.4} y={1.85} />
			<Win x={2.4} y={1.85} />
			{/* the door frame, the open door (swung in), the hall behind it */}
			<Part g={G.box(0.1, H.doorTop - H.deck + 0.1, 0.22)} c={trim} p={[dx0 - 0.05, (H.doorTop + H.deck) / 2, 0]} ink={0.006} />
			<Part g={G.box(0.1, H.doorTop - H.deck + 0.1, 0.22)} c={trim} p={[dx1 + 0.05, (H.doorTop + H.deck) / 2, 0]} ink={0.006} />
			<Part g={G.box(dx1 - dx0 + 0.3, 0.12, 0.24)} c={trim} p={[0, H.doorTop + 0.06, 0]} ink={0.006} />
			<group position={[dx0 + 0.02, H.deck, -0.12]} rotation={[0, door, 0]}>
				<Part g={G.box(dx1 - dx0 - 0.04, H.doorTop - H.deck - 0.02, 0.05)} c="#c8463c" p={[(dx1 - dx0) / 2, (H.doorTop - H.deck) / 2, 0]} ink={0.006} />
				{[0.55, 1.45].map((y) => (
					<Part key={y} g={G.box(0.7, 0.6, 0.012)} c={shade('#c8463c', 0.85)} p={[(dx1 - dx0) / 2, y, 0.03]} ink={0.003} shadow={false} />
				))}
				<Part g={G.sphere(0.035, 10)} c="#d9b25a" p={[dx1 - dx0 - 0.12, 1.0, 0.06]} ink={0.003} />
			</group>
			{/* the hall: warm walls, a runner, a little table with a lamp and a picture */}
			<group position={[0, H.deck, -1.6]}>
				<Part g={G.box(2.6, 0.04, 3.2)} c="#8a6a4a" p={[0, -0.02, 0]} ink={false} />
				<Part g={G.box(0.8, 0.012, 2.6)} c="#9c3c3c" p={[0, 0.006, 0.1]} ink={false} shadow={false} />
				<Part g={G.box(2.6, 2.6, 0.05)} c="#e9d9b6" p={[0, 1.3, -1.6]} ink={0.005} />
				<Part g={G.box(0.05, 2.6, 3.2)} c="#e3d1aa" p={[-1.3, 1.3, 0]} ink={0.005} />
				<Part g={G.box(0.05, 2.6, 3.2)} c="#e3d1aa" p={[1.3, 1.3, 0]} ink={0.005} />
				<Part g={G.box(2.6, 0.05, 3.2)} c="#f3ead8" p={[0, 2.6, 0]} ink={false} />
				<Part g={G.box(0.9, 0.06, 0.36)} c="#6b4a32" p={[0.55, 0.78, -1.38]} ink={0.005} />
				<Part g={G.box(0.84, 0.75, 0.3)} c={shade('#6b4a32', 0.8)} p={[0.55, 0.38, -1.38]} ink={0.005} />
				<Part g={G.cyl(0.05, 0.07, 0.3, 10)} c="#d9c9a0" p={[0.8, 0.96, -1.38]} ink={0.004} />
				<Part g={G.cone(0.16, 0.2, 14)} c="#f4e6c4" p={[0.8, 1.2, -1.38]} ink={0.004} />
				<Part g={G.box(0.5, 0.38, 0.03)} c="#3a2a20" p={[0.4, 1.6, -1.56]} ink={0.004} />
				<Part g={G.box(0.42, 0.3, 0.01)} c="#7fb3d8" p={[0.4, 1.6, -1.54]} ink={false} shadow={false} />
				{/* a coat rack with a small yellow raincoat on it */}
				<Part g={G.cyl(0.025, 0.025, 1.75, 8)} c="#5a3e2a" p={[-0.95, 0.875, -1.25]} ink={0.004} />
				<Part g={G.cyl(0.18, 0.2, 0.04, 12)} c="#5a3e2a" p={[-0.95, 0.02, -1.25]} ink={0.004} />
				<Part g={G.capsule(0.13, 0.4, 10)} c="#f2c230" p={[-0.95, 1.35, -1.1]} ink={0.005} />
			</group>
			<pointLight position={[0.3, H.deck + 2.2, -1.4]} color="#ffd9a0" intensity={1.6} distance={4} decay={2} />
			{/* the porch: deck, skirt, steps, posts, rails, roof */}
			<Part g={G.box(4.2, 0.08, H.porchZ)} c={deckC} p={[0, H.deck - 0.04, H.porchZ / 2]} ink={0.006} />
			{Array.from({length: 22}, (_, i) => (
				<Part key={'db' + i} g={G.box(0.008, 0.004, H.porchZ - 0.04)} c={shade(deckC, 0.7)} p={[-2.05 + i * 0.195, H.deck + 0.002, H.porchZ / 2]} ink={false} shadow={false} />
			))}
			<Part g={G.box(4.2, H.deck - 0.08, 0.04)} c={trim} p={[0, (H.deck - 0.08) / 2, H.porchZ - 0.02]} ink={0.005} />
			{Array.from({length: H.steps}, (_, i) => {
				const top = H.deck - (i + 1) * (H.deck / (H.steps + 1));
				return <Part key={'st' + i} g={G.box(1.3, top, H.stepD)} c={deckC} p={[0, top / 2, H.porchZ + H.stepD * (i + 0.5)]} ink={0.006} />;
			})}
			{[-1.95, 1.95].map((x) => (
				<Part key={'po' + x} g={G.box(0.13, 2.55, 0.13)} c={trim} p={[x, H.deck + 1.275, H.porchZ - 0.12]} ink={0.006} />
			))}
			{[-1, 1].map((s) => (
				<group key={'rl' + s}>
					{/* front rails each side of the steps */}
					<Part g={G.box(1.28, 0.06, 0.07)} c={trim} p={[s * 1.31, H.deck + 0.88, H.porchZ - 0.12]} ink={0.005} />
					{Array.from({length: 9}, (_, i) => (
						<Part key={i} g={G.box(0.04, 0.8, 0.04)} c={trim} p={[s * (0.75 + i * 0.135), H.deck + 0.42, H.porchZ - 0.12]} ink={0.003} />
					))}
					{/* side rails back to the wall */}
					<Part g={G.box(0.07, 0.06, H.porchZ - 0.2)} c={trim} p={[s * 1.95, H.deck + 0.88, (H.porchZ - 0.2) / 2]} ink={0.005} />
					{Array.from({length: 10}, (_, i) => (
						<Part key={'sb' + i} g={G.box(0.04, 0.8, 0.04)} c={trim} p={[s * 1.95, H.deck + 0.42, 0.1 + i * 0.14]} ink={0.003} />
					))}
				</group>
			))}
			<Part g={G.box(4.5, 0.1, H.porchZ + 0.35)} c={trim} p={[0, H.deck + 2.6, (H.porchZ + 0.35) / 2 - 0.05]} r={[0.06, 0, 0]} ink={0.007} />
			<Part g={G.box(4.6, 0.06, H.porchZ + 0.45)} c={roofC} p={[0, H.deck + 2.7, (H.porchZ + 0.45) / 2 - 0.05]} r={[0.06, 0, 0]} ink={0.007} />
			{/* the main roof, over the front */}
			<Part g={G.box(wx1 - wx0 + 0.6, 0.16, 4.2)} c={roofC} p={[0, H.wallH + 1.05, -1.4]} r={[-0.5, 0, 0]} ink={0.01} />
			<Part g={G.box(wx1 - wx0 + 0.3, 2.2, 3.0)} c={siding} p={[0, H.wallH + 0.6, -2.2]} ink={false} />
			{/* porch dressing: a mat, a planter, a porch light, a bench */}
			<Part g={G.box(0.8, 0.012, 0.5)} c="#7a5a3a" p={[0, H.deck + 0.006, 0.42]} ink={0.003} shadow={false} />
			<group position={[1.35, H.deck, 0.4]}>
				<Part g={G.cyl(0.2, 0.15, 0.36, 14)} c="#b8643c" p={[0, 0.18, 0]} ink={0.005} />
				<Part g={G.sphere(0.28, 12)} c="#4f8a3c" p={[0, 0.48, 0]} ink={0.006} />
				<Part g={G.sphere(0.06, 8)} c="#e8667a" p={[0.12, 0.66, 0.15]} ink={0.003} />
			</group>
			<group position={[-1.3, H.deck, 0.32]}>
				<Part g={G.box(0.9, 0.06, 0.38)} c="#e9e3d6" p={[0, 0.44, 0]} ink={0.005} />
				<Part g={G.box(0.9, 0.42, 0.05)} c="#e9e3d6" p={[0, 0.7, -0.17]} ink={0.005} />
				{[-0.4, 0.4].map((x) => (
					<Part key={x} g={G.box(0.05, 0.44, 0.34)} c="#e9e3d6" p={[x, 0.22, 0]} ink={0.004} />
				))}
			</group>
			<group position={[0.8, 2.15, 0.08]}>
				<Part g={G.box(0.12, 0.2, 0.05)} c="#2a2a30" ink={0.004} />
				<Part g={G.cyl(0.06, 0.07, 0.18, 10)} c="#f4e6c4" p={[0, -0.02, 0.08]} ink={0.003} />
			</group>
			{/* beds and bushes along the front, a tree, the fence, the mailbox */}
			<Bush p={[-3.0, 0, 0.55]} s={1.1} />
			<Bush p={[3.1, 0, 0.6]} s={1.05} c="#4a8238" />
			<Flowers x0={-3.9} x1={-2.1} z={1.25} />
			<Flowers x0={2.1} x1={3.9} z={1.25} />
			<Tree p={[-5.6, 0, 5.2]} s={1.1} />
			<Tree p={[6.4, 0, 3.0]} s={0.95} />
			<Fence z={9.6} x0={-9} x1={9} gap={[-0.7, 0.7]} />
			<group position={[1.5, 0, 9.0]}>
				<Part g={G.box(0.08, 1.05, 0.08)} c="#6b4a32" p={[0, 0.525, 0]} ink={0.004} />
				<Part g={G.rbox(0.22, 0.24, 0.45, 0.08, 3)} c="#3a6fa8" p={[0, 1.15, 0]} ink={0.005} />
				<Part g={G.box(0.02, 0.14, 0.04)} c="#e23a3a" p={[0.12, 1.25, -0.08]} ink={0.002} />
			</group>
			{/* the neighbours, either side */}
			{[-1, 1].map((s) => (
				<group key={'nb' + s} position={[s * 11.5, 0, -1.0]}>
					<Part g={G.box(6, 3.4, 6)} c={s < 0 ? '#e8d8b0' : '#cfd8c4'} p={[0, 1.7, -3]} ink={0.01} />
					<Part g={G.box(6.6, 0.16, 4.6)} c={roofC} p={[0, 4.3, -2.0]} r={[-0.5, 0, 0]} ink={0.01} />
					<Part g={G.box(1.1, 1.2, 0.04)} c="#2f4a66" p={[-s * 1.4, 1.9, 0.01]} ink={0.004} sheen />
					<Part g={G.box(1.1, 1.2, 0.04)} c="#2f4a66" p={[s * 1.4, 1.9, 0.01]} ink={0.004} sheen />
				</group>
			))}
		</group>
	);
};
