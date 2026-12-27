import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Part, shade} from '../sign/Kid';
import {G, mat} from '../sign/toon';
import {V3, hash} from '../sign/kit';
import {TRUCK, truckSeat} from './truckpos';

// ---------------------------------------------------------------------------------------------
// Sam's memory of the drive up: Uncle Ray's truck in summer daylight, five kids squished on the back bench.
// Built facing -z, then turned round (the whole set sits in a half-turned group) so in the world it drives toward
// +z and the daylight sun (from +z) comes through the windscreen onto the kids' faces. Metres, y up, cab floor y 0.
// The bench copies the cabin couch exactly (cushion top 0.545, the same depth), so a kid who sits on the
// couch with y = 0.545 sits on this bench the same way: no floating, no sinking.
// ---------------------------------------------------------------------------------------------
export {TRUCK, truckSeat};

const vinyl = '#9a7350';
const panel = '#6f7f8c';
const liner = '#d9d2c3';
const body = '#b9493b';

// the back bench (built facing -z: local +z is behind the sitters). Sitter roots at local z +0.55; the cushion's
// front edge 0.24 ahead of them (under the thighs, the knees just over it), the backrest just behind their coats.
const Bench: React.FC = () => {
	const L = 2.0 * TRUCK.W - 0.04;
	const top = TRUCK.cushion;
	return (
		<group>
			<Part g={G.box(L, top - 0.1, 0.6)} c={shade(vinyl, 0.62)} p={[0, (top - 0.1) / 2, 0.6]} ink={0.006} />
			<Part g={G.rbox(L, 0.12, 0.56, 0.05, 3)} c={vinyl} p={[0, top - 0.06, 0.59]} ink={0.006} />
			{[-0.705, -0.235, 0.235, 0.705].map((x, i) => (
				<Part key={'s' + i} g={G.box(0.012, 0.004, 0.5)} c={shade(vinyl, 0.6)} p={[x, top + 0.002, 0.6]} ink={false} shadow={false} />
			))}
			{/* the backrest: a cushion just behind the coats, the shell behind it */}
			<Part g={G.rbox(L, 0.6, 0.14, 0.06, 3)} c={vinyl} p={[0, top + 0.3, 0.8]} r={[0.1, 0, 0]} ink={0.006} />
			{[-0.705, -0.235, 0.235, 0.705].map((x, i) => (
				<Part key={'b' + i} g={G.box(0.012, 0.52, 0.004)} c={shade(vinyl, 0.6)} p={[x, top + 0.3, 0.728]} r={[0.1, 0, 0]} ink={false} shadow={false} />
			))}
			<Part g={G.box(L, 0.7, 0.06)} c={shade(vinyl, 0.7)} p={[0, top + 0.28, 0.9]} r={[0.1, 0, 0]} ink={0.006} />
		</group>
	);
};

// a front bucket seat (faces -z); the camera sees its back from behind
const FrontSeat: React.FC<{x: number}> = ({x}) => {
	const top = TRUCK.cushion;
	return (
		<group position={[x, 0, -0.5]}>
			<Part g={G.rbox(0.54, 0.12, 0.5, 0.05, 3)} c={vinyl} p={[0, top - 0.06, -0.02]} ink={0.006} />
			<Part g={G.box(0.4, top - 0.12, 0.4)} c={shade(panel, 0.5)} p={[0, (top - 0.12) / 2, 0]} ink={0.005} />
			<Part g={G.rbox(0.54, 0.56, 0.14, 0.06, 3)} c={shade(vinyl, 0.92)} p={[0, top + 0.27, 0.26]} r={[0.12, 0, 0]} ink={0.006} />
			{[-0.13, 0, 0.13].map((dx) => (
				<Part key={dx} g={G.box(0.01, 0.48, 0.004)} c={shade(vinyl, 0.62)} p={[dx, top + 0.27, 0.332]} r={[0.12, 0, 0]} ink={false} shadow={false} />
			))}
		</group>
	);
};

const Pine: React.FC<{p: V3; s: number}> = ({p, s}) => (
	<group position={p} scale={s}>
		<Part g={G.cyl(0.08, 0.12, 1.0, 7)} c="#5a4030" p={[0, 0.5, 0]} ink={0.006} shadow={false} />
		{[0, 1, 2, 3].map((i) => (
			<Part key={i} g={G.cone(1.05 - i * 0.22, 1.25, 9)} c={i % 2 ? '#3f7a4a' : '#4a8a52'} p={[0, 1.2 + i * 0.72, 0]} ink={0.01} shadow={false} />
		))}
	</group>
);

// the whole memory set; `t` drives the road and trees streaming past (a pure function of t)
export const TruckSet: React.FC<{t: number}> = ({t}) => {
	const sky = useMemo(() => new THREE.MeshBasicMaterial({color: '#a8d2f2', side: THREE.BackSide, toneMapped: false, fog: false}), []);
	const glass = mat('#dff0ff', {flat: true, opacity: 0.12, side: THREE.DoubleSide});
	const W = TRUCK.W;
	const R = TRUCK.roof;
	const run = t * TRUCK.speed;
	const wrap = (z0: number, span: number) => ((((z0 + run) % span) + span) % span) - span / 2;
	// pines on both sides at irregular gaps (no regular beat), the nearest 4.5 m out
	const trees: React.ReactNode[] = [];
	for (let i = 0; i < 44; i++) {
		const side = i % 2 ? 1 : -1;
		const x = side * (4.5 + hash(i * 3.1) * 9);
		const z = wrap(i * 3.7 + hash(i * 7.3) * 3, 164);
		trees.push(<Pine key={i} p={[x, -0.55, z]} s={1.3 + hash(i * 5.7) * 1.1} />);
	}
	const dashes: React.ReactNode[] = [];
	for (let i = 0; i < 16; i++) {
		dashes.push(<mesh key={i} position={[0, -0.535, wrap(i * 6, 96)]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(0.12, 2.4)} material={mat('#e8d27a', {flat: true})} />);
	}
	// sliding window glass on both sides + the back window and the windscreen
	const winY0 = 0.76;
	const winY1 = 1.3;
	const BZ = 1.02; // the back wall (local z, behind the bench)
		return (
		<group rotation={[0, Math.PI, 0]}>
			<mesh geometry={G.sphere(90, 24)} material={sky} />
						{/* the sun ahead of the truck (local -z = the world's +z, where the daylight key comes from) */}
			<mesh position={[30, 26, -70]} geometry={G.circle(4.5, 24)} rotation={[0, -Math.PI * 0.18, 0]} material={mat('#fff6d8', {flat: true})} />
			{/* the world outside: the road under the truck, grass, far hills */}
			<mesh position={[0, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(5.2, 200)} material={mat('#5a5a60')} receiveShadow />
			<mesh position={[0, -0.56, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(200, 200)} material={mat('#7ea35a')} receiveShadow />
			{dashes}
			{[-1, 1].map((sd) => (
				<mesh key={'h' + sd} position={[sd * 60, -2, 0]} scale={[1, 0.35, 3]} geometry={G.sphere(30, 20)} material={mat('#5f8f5a')} />
			))}
			{trees}

			{/* ---------- the cab ---------- */}
			{/* floor mat and the hump */}
			<Part g={G.box(2 * W, 0.04, 2.5)} c="#2e2f33" p={[0, -0.02, -0.1]} ink={0.005} />
			<Part g={G.rbox(0.3, 0.12, 1.6, 0.04, 3)} c="#26272b" p={[0, 0.06, -0.35]} ink={0.005} />
			<Bench />
			<FrontSeat x={-0.6} />
			<FrontSeat x={0.6} />
			{/* back wall under the rear window, and the rear window frame */}
			<Part g={G.box(2 * W, winY0 + 0.1, 0.06)} c={panel} p={[0, (winY0 + 0.1) / 2, BZ + 0.03]} ink={0.006} />
			<Part g={G.box(2 * W, R - winY1 + 0.04, 0.06)} c={liner} p={[0, (R + winY1) / 2, BZ + 0.03]} ink={0.006} shadow={false} />
			{[-1, 1].map((sd) => (
				<Part key={'rp' + sd} g={G.box(0.36, winY1 - winY0 - 0.1, 0.06)} c={liner} p={[sd * (W - 0.18), (winY0 + winY1) / 2 + 0.05, BZ + 0.03]} ink={0.006} shadow={false} />
			))}
			<mesh position={[0, (winY0 + winY1) / 2 + 0.05, BZ + 0.02]} geometry={G.plane(2 * W - 0.72, winY1 - winY0 - 0.1)} material={glass} />
			{/* side walls: door panels with an armrest and handle, glass above, pillars */}
			{[-1, 1].map((sd) => (
				<group key={'sw' + sd}>
					<Part g={G.box(0.06, winY0, 2.6)} c={panel} p={[sd * (W + 0.03), winY0 / 2, -0.1]} ink={0.006} />
					<Part g={G.rbox(0.08, 0.07, 0.5, 0.025, 3)} c={shade(panel, 0.75)} p={[sd * (W - 0.03), 0.52, 0.45]} ink={0.005} />
					<Part g={G.rbox(0.08, 0.07, 0.5, 0.025, 3)} c={shade(panel, 0.75)} p={[sd * (W - 0.03), 0.52, -0.55]} ink={0.005} />
					<Part g={G.box(0.03, 0.05, 0.14)} c="#c8ccd0" p={[sd * (W - 0.01), 0.64, 0.1]} ink={0.004} />
					<Part g={G.box(0.03, 0.05, 0.14)} c="#c8ccd0" p={[sd * (W - 0.01), 0.64, -0.85]} ink={0.004} />
					{/* window frames: B-pillar, C-pillar, the sill and the top rail */}
					<Part g={G.box(0.07, 0.04, 2.6)} c={shade(panel, 0.6)} p={[sd * (W + 0.02), winY0, -0.1]} ink={0.005} shadow={false} />
					<Part g={G.box(0.07, R - winY1, 2.6)} c={liner} p={[sd * (W + 0.02), (R + winY1) / 2, -0.1]} ink={0.005} shadow={false} />
					<Part g={G.box(0.07, winY1 - winY0, 0.12)} c={liner} p={[sd * (W + 0.02), (winY0 + winY1) / 2, -0.12]} ink={0.005} shadow={false} />
					<Part g={G.box(0.07, winY1 - winY0, 0.12)} c={liner} p={[sd * (W + 0.02), (winY0 + winY1) / 2, BZ - 0.04]} ink={0.005} shadow={false} />
					<mesh position={[sd * (W + 0.02), (winY0 + winY1) / 2, 0.43]} rotation={[0, Math.PI / 2, 0]} geometry={G.plane(1.0, winY1 - winY0)} material={glass} />
					<mesh position={[sd * (W + 0.02), (winY0 + winY1) / 2, -0.75]} rotation={[0, Math.PI / 2, 0]} geometry={G.plane(1.15, winY1 - winY0)} material={glass} />
				</group>
			))}
			{/* the headliner (no shadow: the summer sun reaches the kids) and a dome light */}
			<Part g={G.box(2 * W + 0.1, 0.05, 2.7)} c={liner} p={[0, R + 0.02, -0.1]} ink={0.006} shadow={false} />
			<Part g={G.rbox(0.22, 0.03, 0.1, 0.012, 2)} c="#f4efe2" p={[0, R - 0.02, 0.15]} ink={0.004} shadow={false} />
			{/* dashboard, gauges, steering wheel, the windscreen and the mirror with a little pine air freshener */}
			<Part g={G.rbox(2 * W, 0.3, 0.5, 0.06, 3)} c="#3d4248" p={[0, 0.66, -1.3]} ink={0.006} />
			<Part g={G.box(2 * W, 0.5, 0.06)} c={shade(panel, 0.55)} p={[0, 0.27, -1.2]} ink={0.005} />
			{[-0.72, -0.48].map((x) => (
				<Part key={x} g={G.cyl(0.07, 0.07, 0.02, 18)} c="#e9e4d6" p={[x, 0.77, -1.11]} r={[Math.PI / 2 - 0.4, 0, 0]} ink={0.004} shadow={false} />
			))}
			<group position={[-0.6, 0.76, -0.97]} rotation={[-0.45, 0, 0]}>
				<Part g={G.torus(0.17, 0.018, Math.PI * 2, 32)} c="#262729" ink={0.005} />
				<Part g={G.cyl(0.045, 0.045, 0.04, 14)} c="#3a3b3e" r={[Math.PI / 2, 0, 0]} ink={0.004} />
				<Part g={G.box(0.32, 0.024, 0.016)} c="#262729" ink={0.004} />
			</group>
			<Part g={G.cyl(0.02, 0.025, 0.28, 8)} c="#2a2b2e" p={[-0.6, 0.66, -1.09]} r={[-0.45 + Math.PI / 2, 0, 0]} ink={0.004} />
			<mesh position={[0, 1.15, -1.4]} rotation={[-0.62, 0, 0]} geometry={G.plane(2 * W - 0.1, 0.8)} material={glass} />
			{[-1, 1].map((sd) => (
				<Part key={'ap' + sd} g={G.box(0.08, 0.76, 0.08)} c={liner} p={[sd * (W - 0.04), 1.15, -1.4]} r={[-0.62, 0, 0]} ink={0.005} shadow={false} />
			))}
			<Part g={G.rbox(0.24, 0.07, 0.03, 0.02, 3)} c="#2a2b2e" p={[0, R - 0.1, -1.12]} ink={0.004} shadow={false} />
			<group position={[0.02, R - 0.15, -1.1]} rotation={[0, 0, 0.12 * Math.sin(t * 2.4)]}>
				<Part g={G.cyl(0.002, 0.002, 0.08, 4)} c="#f0f0f0" p={[0, -0.04, 0]} ink={false} shadow={false} />
				<Part g={G.cone(0.03, 0.08, 6)} c="#3fa25a" p={[0, -0.12, 0]} ink={0.003} shadow={false} />
			</group>
			{/* the hood, and through the back window the truck bed: the lake trip packed in it */}
			<Part g={G.rbox(2 * W + 0.12, 0.3, 1.5, 0.08, 3)} c={body} p={[0, 0.62, -2.3]} ink={0.008} />
			<Part g={G.box(2 * W + 0.14, 0.62, 0.08)} c={body} p={[0, 0.48, 3.0]} ink={0.008} />
			{[-1, 1].map((sd) => (
				<Part key={'bs' + sd} g={G.box(0.08, 0.62, 1.9)} c={body} p={[sd * (W + 0.03), 0.48, 2.05]} ink={0.008} />
			))}
			<Part g={G.box(2 * W, 0.05, 1.9)} c="#3b3c40" p={[0, 0.2, 2.05]} ink={0.006} />
			<Part g={G.rbox(0.62, 0.36, 0.4, 0.04, 3)} c="#2f78c4" p={[-0.4, 0.4, 1.75]} ink={0.006} />
			<Part g={G.box(0.64, 0.06, 0.42)} c="#f2f2ee" p={[-0.4, 0.6, 1.75]} ink={0.005} />
			<Part g={G.capsule(0.13, 0.5, 10)} c="#d9842f" p={[0.45, 0.38, 2.2]} r={[0, 0, Math.PI / 2]} ink={0.006} />
			<Part g={G.capsule(0.12, 0.45, 10)} c="#5e8a3f" p={[0.4, 0.38, 1.75]} r={[0, 0, Math.PI / 2]} ink={0.006} />
			{[-0.1, 0.02].map((x, i) => (
				<Part key={'rod' + i} g={G.cyl(0.006, 0.01, 1.9, 6)} c="#2b2b2b" p={[x, 0.75, 2.2]} r={[0.42, 0, 0.08 * (i ? 1 : -1)]} ink={false} shadow={false} />
			))}
		</group>
	);
};
