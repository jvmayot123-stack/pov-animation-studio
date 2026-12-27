import React, {useContext} from 'react';
import * as THREE from 'three';
import {G, mat, ink} from './toon';
import {T, pmat} from './paint';
import {Part, shade} from './Kid';
import {V3, hash, clamp01, lerp} from './kit';

// ===========================================================================
// The street outside Pinewood Middle: x runs along the road, z across it.
// Road z in [-3.5, 3.5]; the school is at -z. Curb top = 0.14. Crosswalk x in [-1.7, 1.7].
// ===========================================================================
export const ST = {curb: 0.14, roadZ: 3.5, cwX: 1.7};
export const STRIPES = Array.from({length: 11}, (_, i) => -3.09 + 0.58 * i);
export const GAP_I = 7;
export const GAP_Z = STRIPES[GAP_I]; // "stripe 31": Jayden is under it
export const SCHOOL_Z = -19.4;

// ---- text textures (made once, deterministic) ----
const texCache = new Map<string, THREE.Texture>();
const textTex = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
	const hit = texCache.get(key);
	if (hit) return hit;
	const cv = document.createElement('canvas');
	cv.width = w;
	cv.height = h;
	const c = cv.getContext('2d')!;
	draw(c);
	const t = new THREE.CanvasTexture(cv);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	texCache.set(key, t);
	return t;
};
const texMat = new Map<string, THREE.Material>();
const texMaterial = (key: string, t: THREE.Texture, transparent = false) => {
	const hit = texMat.get(key);
	if (hit) return hit;
	const m = new THREE.MeshBasicMaterial({map: t, transparent, toneMapped: false});
	texMat.set(key, m);
	return m;
};
const stopTex = () =>
	textTex('stop', 512, 512, (c) => {
		c.clearRect(0, 0, 512, 512);
		c.fillStyle = '#ffffff';
		c.font = '700 150px Fredoka, Arial, sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillText('STOP', 256, 268);
	});
const schoolTex = () =>
	textTex('school', 1024, 160, (c) => {
		c.fillStyle = '#f3efe2';
		c.fillRect(0, 0, 1024, 160);
		c.strokeStyle = '#1c2a44';
		c.lineWidth = 14;
		c.strokeRect(7, 7, 1010, 146);
		c.fillStyle = '#1c2a44';
		c.font = '700 96px Fredoka, Arial, sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillText('PINEWOOD MIDDLE SCHOOL', 512, 86);
	});
const badgeTex = () =>
	textTex('badge', 256, 256, (c) => {
		const g = c.createRadialGradient(110, 100, 20, 128, 128, 128);
		g.addColorStop(0, '#ffe58a');
		g.addColorStop(1, '#c9961a');
		c.fillStyle = g;
		c.beginPath();
		c.arc(128, 128, 124, 0, Math.PI * 2);
		c.fill();
		c.strokeStyle = '#7a5a0c';
		c.lineWidth = 8;
		c.stroke();
		c.fillStyle = '#d82020';
		c.beginPath();
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
			c.lineTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52);
		}
		c.closePath();
		c.fill();
		c.fillStyle = '#fff';
		c.font = '700 30px Fredoka, Arial, sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillText('STOP', 128, 130);
		c.fillStyle = '#6a4a08';
		c.font = '700 26px Fredoka, Arial, sans-serif';
		c.fillText('SAFETY', 128, 48);
		c.fillText('PATROL', 128, 212);
	});

// ---- the STOP sign on its pole (held or planted). p = bottom of the pole ----
export const StopSign: React.FC<{p: V3; yaw?: number; tilt?: number; roll?: number; pole?: number}> = ({p, yaw = 0, tilt = 0, roll = 0, pole = 1.55}) => {
	const R = 0.25;
	return (
		<group position={p} rotation={new THREE.Euler(tilt, yaw, roll, 'YXZ')}>
			<Part g={G.cyl(0.018, 0.018, pole, 10)} c="#9aa0a8" p={[0, pole / 2, 0]} ink={0.008} />
			<group position={[0, pole + R * 0.9, 0.025]}>
				<Part g={G.cyl(R, R, 0.02, 8)} c="#f4f4f0" r={[Math.PI / 2, Math.PI / 8, 0]} ink={0.012} order="XYZ" />
				<Part g={G.cyl(R * 0.9, R * 0.9, 0.024, 8)} c="#e0141c" r={[Math.PI / 2, Math.PI / 8, 0]} ink={false} />
				<mesh position={[0, 0, 0.0135]} geometry={G.plane(R * 1.7, R * 1.7)} material={texMaterial('stop', stopTex(), true)} />
				<mesh position={[0, 0, -0.0135]} rotation={[0, Math.PI, 0]} geometry={G.circle(R * 0.9, 8)} material={mat('#b8bcc4')} />
			</group>
		</group>
	);
};
export const SIGN_TOP = 1.55 + 0.25 * 0.9;

export const Badge: React.FC<{p: V3; r?: V3; s?: number}> = ({p, r = [0, 0, 0], s = 1}) => (
	<group position={p} rotation={r} scale={s}>
		<Part g={G.cyl(0.045, 0.045, 0.008, 20)} c="#c9961a" r={[Math.PI / 2, 0, 0]} ink={0.004} shadow={false} />
		<mesh position={[0, 0, 0.0045]} geometry={G.circle(0.044, 24)} material={texMaterial('badge', badgeTex())} />
		<mesh position={[0, 0, -0.0045]} rotation={[0, Math.PI, 0]} geometry={G.circle(0.044, 24)} material={texMaterial('badge', badgeTex())} />
	</group>
);

export const Umbrella: React.FC<{p: V3; c: string; tilt?: number; yaw?: number}> = ({p, c, tilt = 0, yaw = 0}) => (
	<group position={p} rotation={new THREE.Euler(tilt, yaw, 0, 'YXZ')}>
		<Part g={G.cyl(0.008, 0.008, 0.85, 6)} c="#2a2a2e" p={[0, 0.42, 0]} ink={false} />
		<Part g={G.cap(0.5, 12, 0.32)} c={c} p={[0, 0.6, 0]} s={[1, 0.62, 1]} ink={0.01} />
		<Part g={G.sphere(0.02, 6)} c="#2a2a2e" p={[0, 0.92, 0]} ink={false} />
	</group>
);

// ---- the stripe paint that moves: Jayden's face, his knocking hands, the bump ----
const PAINT = '#f1f1ec';
export const FaceBulge: React.FC<{p: V3; k: number; talk?: number; yaw?: number}> = ({p, k, talk = 0, yaw = 0}) => {
	if (k <= 0.01) return null;
	return (
		<group position={p} rotation={[0, yaw, 0]} scale={[1, k, 1]}>
			<Part g={G.sphere(0.14, 20)} c={PAINT} s={[1, 0.42, 1.25]} ink={0.008} />
			{/* brow ridge, nose, cheeks pushing up through the paint */}
			<Part g={G.sphere(0.05, 10)} c={PAINT} p={[0, 0.045, 0.02]} s={[2.2, 0.5, 0.6]} ink={false} />
			<Part g={G.sphere(0.03, 10)} c={PAINT} p={[0, 0.06, -0.035]} s={[0.8, 1, 1.3]} ink={0.004} />
			<Part g={G.sphere(0.03, 8)} c="#c9cbc8" p={[-0.045, 0.05, 0.035]} s={[1, 0.4, 0.8]} ink={false} />
			<Part g={G.sphere(0.03, 8)} c="#c9cbc8" p={[0.045, 0.05, 0.035]} s={[1, 0.4, 0.8]} ink={false} />
			{/* the mouth opens when he talks */}
			<Part g={G.sphere(0.03, 10)} c="#5a5c60" p={[0, 0.045, -0.1]} s={[1.1, 0.4 + 0.5 * clamp01(talk), 0.6 + 0.5 * clamp01(talk)]} ink={false} />
		</group>
	);
};
export const HandBulge: React.FC<{p: V3; yaw?: number; k: number; s?: number; spread?: number}> = ({p, yaw = 0, k, s = 1, spread = 0.3}) => {
	if (k <= 0.01) return null;
	return (
		<group position={p} rotation={[0, yaw, 0]} scale={[s, k * s, s]}>
			<Part g={G.sphere(0.06, 14)} c={PAINT} s={[1, 0.5, 1.15]} ink={0.006} />
			{[-1.5, -0.5, 0.5, 1.5].map((i) => (
				<Part key={i} g={G.capsule(0.014, 0.06, 6)} c={PAINT} p={[i * 0.025 * (1 + spread), 0.012, 0.085 + Math.abs(i) * -0.006]} r={[Math.PI / 2, 0, i * 0.12 * spread]} s={[1, 1, 0.6]} ink={0.004} />
			))}
			<Part g={G.capsule(0.014, 0.04, 6)} c={PAINT} p={[0.07, 0.01, 0.02]} r={[Math.PI / 2, 0, -0.9]} s={[1, 1, 0.6]} ink={0.004} />
		</group>
	);
};
export const PaintBump: React.FC<{p: V3; k: number; s?: number; yaw?: number}> = ({p, k, s = 1, yaw = 0}) =>
	k <= 0.01 ? null : (
		<group position={p} rotation={[0, yaw, 0]} scale={[s, k * s, s]}>
			<Part g={G.sphere(0.08, 14)} c={PAINT} s={[1.6, 0.45, 1]} ink={0.006} />
		</group>
	);
// rings + droplets when a hand knocks up from under the paint
export const Spray: React.FC<{p: V3; t: number; n?: number; seed?: number; s?: number}> = ({p, t, n = 10, seed = 1, s = 1}) => {
	if (t < 0 || t > 0.6) return null;
	const u = t / 0.6;
	return (
		<group position={p} scale={s}>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={0.05 + u * 0.4}>
				<ringGeometry args={[0.8, 1, 32]} />
				<meshBasicMaterial color="#e8eef4" transparent opacity={0.7 * (1 - u)} depthWrite={false} />
			</mesh>
			{Array.from({length: n}, (_, i) => {
				const a = hash(seed * 31 + i) * Math.PI * 2;
				const sp = 0.6 + hash(seed * 17 + i) * 0.9;
				const r = sp * t;
				const y = 1.6 * sp * t - 4.9 * t * t;
				return y < 0 ? null : <Part key={i} g={G.sphere(0.012, 6)} c="#dfe8f2" p={[Math.cos(a) * r * 0.5, y, Math.sin(a) * r * 0.5]} ink={false} shadow={false} />;
			})}
		</group>
	);
};

// ---- buildings, trees, cars, props (painted like the long form's sets) ----
const Tree: React.FC<{p: V3; s?: number; seed?: number}> = ({p, s = 1, seed = 0}) => {
	const g1 = seed % 2 ? '#3f7a44' : '#4b8a4c';
	const g2 = seed % 2 ? '#4f9150' : '#3c7240';
	const blobs: [number, number, number, number][] = [
		[0, 3.0, 0, 1.25],
		[0.8, 2.6, 0.35, 0.85],
		[-0.75, 2.7, -0.2, 0.9],
		[0.2, 3.7, -0.2, 0.85],
		[-0.3, 2.4, 0.7, 0.75],
		[0.4, 2.5, -0.75, 0.75],
	];
	return (
		<group position={p} scale={s} rotation={[0, seed * 1.3, 0]}>
			<Part g={G.cyl(0.13, 0.19, 2.4, 9)} c="#6b4a33" p={[0, 1.2, 0]} ink={0.02} />
			<Part g={G.cyl(0.06, 0.08, 0.9, 7)} c="#6b4a33" p={[0.35, 2.0, 0]} r={[0, 0, -0.7]} ink={0.015} />
			{blobs.map(([x, y, z, r], i) => (
				<Part key={i} g={G.sphere(r, 14)} c={i % 2 ? g2 : g1} p={[x, y, z]} ink={0.028} />
			))}
		</group>
	);
};
const Pine: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
	<group position={p} scale={s}>
		<Part g={G.cyl(0.12, 0.15, 1.2, 7)} c="#5a3e2c" p={[0, 0.6, 0]} ink={0.02} />
		{[0, 1, 2].map((i) => (
			<Part key={i} g={G.cone(1.3 - i * 0.32, 1.7, 10)} c={i % 2 ? '#2f5e3c' : '#386b44'} p={[0, 1.6 + i * 0.95, 0]} ink={0.03} />
		))}
	</group>
);
const Bush: React.FC<{p: V3; w?: number; c?: string}> = ({p, w = 2, c = '#4c7d47'}) => (
	<group position={p}>
		{Array.from({length: Math.max(2, Math.round(w / 0.55))}, (_, i) => {
			const n = Math.max(2, Math.round(w / 0.55));
			return <Part key={i} g={G.sphere(0.42 + 0.08 * hash(i + w), 12)} c={i % 2 ? c : '#3f6e3c'} p={[-w / 2 + (i + 0.5) * (w / n), 0.35, (hash(i * 3 + w) - 0.5) * 0.2]} s={[1, 0.85, 0.9]} ink={0.02} />;
		})}
	</group>
);
const Car: React.FC<{p: V3; c: string; yaw?: number}> = ({p, c, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.rbox(4.0, 0.72, 1.78, 0.26, 4)} c={c} p={[0, 0.64, 0]} ink={0.022} />
		<Part g={G.rbox(2.25, 0.66, 1.62, 0.24, 4)} c={c} p={[-0.25, 1.24, 0]} ink={0.022} />
		{/* windows */}
		<Part g={G.rbox(2.1, 0.48, 1.64, 0.14, 2)} c="#45566b" p={[-0.25, 1.27, 0]} ink={0.012} />
		<Part g={G.box(0.08, 0.5, 1.66)} c={c} p={[-0.3, 1.27, 0]} ink={false} />
		{/* reflections */}
		<Part g={G.box(0.5, 0.05, 1.66)} c="#8fa3b8" p={[0.3, 1.38, 0]} r={[0, 0, -0.6]} ink={false} />
		{[-1.3, 1.3].map((x) =>
			[-0.84, 0.84].map((z) => (
				<group key={`${x}${z}`} position={[x, 0.37, z]}>
					<Part g={G.cyl(0.37, 0.37, 0.26, 18)} c="#1e2024" r={[Math.PI / 2, 0, 0]} ink={0.014} />
					<Part g={G.cyl(0.2, 0.2, 0.28, 12)} c="#b9bec6" r={[Math.PI / 2, 0, 0]} ink={false} />
				</group>
			)),
		)}
		<Part g={G.rbox(0.08, 0.18, 0.4, 0.04, 1)} c="#fff6cf" p={[2.0, 0.74, 0.55]} ink={0.006} />
		<Part g={G.rbox(0.08, 0.18, 0.4, 0.04, 1)} c="#fff6cf" p={[2.0, 0.74, -0.55]} ink={0.006} />
		<Part g={G.rbox(0.06, 0.16, 0.34, 0.03, 1)} c="#c2262b" p={[-2.0, 0.76, 0.6]} ink={0.006} />
		<Part g={G.rbox(0.06, 0.16, 0.34, 0.03, 1)} c="#c2262b" p={[-2.0, 0.76, -0.6]} ink={0.006} />
		<Part g={G.rbox(0.12, 0.12, 1.9, 0.05, 1)} c="#8d929a" p={[2.02, 0.42, 0]} ink={0.008} />
		<Part g={G.rbox(0.12, 0.12, 1.9, 0.05, 1)} c="#8d929a" p={[-2.02, 0.42, 0]} ink={0.008} />
	</group>
);
const Bus: React.FC<{p: V3; yaw?: number}> = ({p, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.rbox(9.5, 2.3, 2.4, 0.3, 4)} c="#f2b928" p={[0, 1.65, 0]} ink={0.025} />
		<Part g={G.rbox(1.8, 1.2, 2.3, 0.3, 3)} c="#f2b928" p={[5.4, 1.1, 0]} ink={0.025} />
		{[-1, 1].map((sd) => (
			<group key={sd}>
				<Part g={G.box(9.0, 0.1, 0.02)} c="#1d1d20" p={[0, 1.3, sd * 1.21]} ink={false} />
				<Part g={G.box(9.0, 0.1, 0.02)} c="#1d1d20" p={[0, 1.55, sd * 1.21]} ink={false} />
				{Array.from({length: 8}, (_, i) => (
					<Part key={i} g={G.rbox(0.9, 0.7, 0.04, 0.06, 1)} c="#3e4e62" p={[-4.0 + i * 1.08, 2.25, sd * 1.2]} ink={0.008} />
				))}
			</group>
		))}
		<Part g={G.rbox(0.05, 0.9, 2.1, 0.06, 1)} c="#3e4e62" p={[4.76, 2.15, 0]} ink={0.01} />
		{[-3, 3.2, 5.4].map((x) =>
			[-1.15, 1.15].map((z) => <Part key={`${x}${z}`} g={G.cyl(0.5, 0.5, 0.32, 18)} c="#1e2024" p={[x, 0.5, z]} r={[Math.PI / 2, 0, 0]} ink={0.015} />),
		)}
		<Part g={G.rbox(0.1, 0.5, 0.5, 0.05, 1)} c="#d12a2a" p={[-4.78, 2.4, 0.8]} ink={0.008} />
	</group>
);
const Window: React.FC<{p: V3; w: number; h: number; tex: THREE.Texture; frame?: string; yaw?: number; shutters?: string}> = ({p, w, h, tex, frame = '#f4f1ea', yaw = 0, shutters}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<mesh geometry={G.plane(w, h)} material={pmat('win', tex, {emissive: 0.55})} position={[0, 0, 0.01]} />
		<Part g={G.box(w + 0.16, 0.1, 0.1)} c={frame} p={[0, h / 2 + 0.03, 0.04]} ink={0.01} />
		<Part g={G.box(w + 0.26, 0.1, 0.16)} c={frame} p={[0, -h / 2 - 0.03, 0.06]} ink={0.01} />
		<Part g={G.box(0.08, h, 0.08)} c={frame} p={[-w / 2 - 0.03, 0, 0.04]} ink={0.008} />
		<Part g={G.box(0.08, h, 0.08)} c={frame} p={[w / 2 + 0.03, 0, 0.04]} ink={0.008} />
		<Part g={G.box(0.05, h, 0.05)} c={frame} p={[0, 0, 0.04]} ink={false} />
		<Part g={G.box(w, 0.05, 0.05)} c={frame} p={[0, h * 0.05, 0.04]} ink={false} />
		{shutters
			? [-1, 1].map((sd) => <Part key={sd} g={G.box(w * 0.42, h + 0.1, 0.05)} c={shutters} p={[sd * (w / 2 + w * 0.25), 0, 0.03]} ink={0.01} />)
			: null}
	</group>
);
const roofGeo = (w: number, D: number) =>
	G.shape(`roof${w}|${D}`, () => {
		const sh = new THREE.Shape();
		sh.moveTo(-w / 2 - 0.45, 0);
		sh.lineTo(w / 2 + 0.45, 0);
		sh.lineTo(0, 2.3);
		sh.closePath();
		const geo = new THREE.ExtrudeGeometry(sh, {depth: D + 0.7, bevelEnabled: false});
		geo.translate(0, 0, -(D + 0.7) / 2);
		return geo;
	});
const House: React.FC<{p: V3; c: string; roof: string; w?: number; yaw?: number; seed?: number; shutters?: string}> = ({p, c, roof, w = 7, yaw = 0, seed = 0, shutters = '#3d5670'}) => {
	const D = 6;
	return (
		<group position={p} rotation={[0, yaw, 0]}>
			<mesh position={[0, 1.8, 0]} geometry={G.box(w, 3.6, D)} material={pmat('siding', T.siding(c, [w / 2.4, 1.5]))} castShadow receiveShadow />
			<mesh geometry={G.box(w, 3.6, D)} position={[0, 1.8, 0]} material={ink(0.03, 1.6, 6)} />
			<group position={[0, 3.6, 0]}>
				<mesh geometry={roofGeo(w, D)} material={pmat('roof', T.shingles(roof, [0.35, 0.35]))} castShadow />
				<mesh geometry={roofGeo(w, D)} material={ink(0.03, 1.6, 6)} />
				<Part g={G.box(0.6, 1.4, 0.6)} c="#8a4a3a" p={[w * 0.28, 1.6, 0.8]} ink={0.02} />
			</group>
			{/* front (faces -z, toward the street) */}
			{[-w * 0.3, w * 0.3].map((x, i) => (
				<Window key={x} p={[x, 2.05, -D / 2 - 0.01]} w={1.1} h={1.25} tex={T.window(`h${seed}${i}`)} yaw={Math.PI} shutters={shutters} />
			))}
			<Part g={G.box(1.05, 2.1, 0.08)} c="#7a3b2e" p={[0, 1.05, -D / 2 - 0.03]} ink={0.02} />
			<Part g={G.sphere(0.05, 8)} c="#e8c25a" p={[0.35, 1.0, -D / 2 - 0.1]} ink={false} />
			{/* porch */}
			<Part g={G.box(3.0, 0.25, 1.6)} c="#cfc6b8" p={[0, 0.12, -D / 2 - 0.8]} ink={0.015} />
			<Part g={G.box(3.3, 0.14, 1.9)} c={shade(roof, 1.1)} p={[0, 2.6, -D / 2 - 0.85]} ink={0.015} />
			{[-1.4, 1.4].map((x) => (
				<Part key={x} g={G.cyl(0.08, 0.08, 2.4, 8)} c="#f2efe8" p={[x, 1.35, -D / 2 - 1.55]} ink={0.012} />
			))}
		</group>
	);
};
const School: React.FC = () => {
	const C = ST.curb;
	const F = SCHOOL_Z + 4.2; // front face z
	return (
		<group>
			{/* brick building */}
			<mesh position={[0, 3.25 + C, F - 4]} geometry={G.box(30, 6.5, 8)} material={pmat('brick', T.brick([30 / 3.2, 6.5 / 3.2]))} castShadow receiveShadow />
			<mesh position={[0, 3.25 + C, F - 4]} geometry={G.box(30, 6.5, 8)} material={ink(0.03, 1.6, 6)} />
			<Part g={G.box(30.4, 0.45, 8.4)} c="#e3ddd0" p={[0, 6.6 + C, F - 4]} ink={0.02} />
			<Part g={G.box(30.2, 0.25, 0.2)} c="#e3ddd0" p={[0, 3.3 + C, F + 0.05]} ink={0.012} />
			{[-12, -8, -4, 4, 8, 12].map((x, i) =>
				[1.9, 4.75].map((y, j) => <Window key={`${x}${y}`} p={[x, y + C, F + 0.02]} w={2.3} h={1.5} tex={T.classroom(`c${i}${j}`)} frame="#ece6d8" />),
			)}
			{/* entrance block + canopy + doors + steps */}
			<Part g={G.box(5.0, 4.2, 0.6)} c="#e3ddd0" p={[0, 2.1 + C, F + 0.2]} ink={0.02} />
			<Part g={G.box(6.0, 0.25, 2.2)} c="#2f4d7a" p={[0, 3.3 + C, F + 1.3]} ink={0.02} />
			{[-2.7, 2.7].map((x) => (
				<Part key={x} g={G.cyl(0.1, 0.1, 3.2, 10)} c="#e8e4dc" p={[x, 1.65 + C, F + 2.25]} ink={0.012} />
			))}
			{[-0.85, 0.85].map((x) => (
				<group key={x}>
					<Part g={G.box(1.6, 2.5, 0.1)} c="#3b5d8a" p={[x, 1.25 + C, F + 0.52]} ink={0.015} />
					<Part g={G.box(1.2, 1.4, 0.04)} c="#9cc0d8" p={[x, 1.55 + C, F + 0.58]} ink={false} />
					<Part g={G.box(0.5, 0.06, 0.06)} c="#c9ced6" p={[x - Math.sign(x) * 0.4, 1.15 + C, F + 0.62]} ink={false} />
				</group>
			))}
			{[0, 1, 2].map((i) => (
				<Part key={'s' + i} g={G.box(6 - i * 0.4, 0.14, 0.45)} c="#c9c4b8" p={[0, C + 0.07 + i * 0.14 - 0.42, F + 2.6 - i * 0.4]} ink={0.01} />
			))}
			<mesh position={[0, 4.15 + C, F + 0.52]} geometry={G.plane(4.7, 0.74)} material={texMaterial('school', schoolTex())} />
			{/* bushes along the front */}
			<Bush p={[-9, C, F + 0.9]} w={8} />
			<Bush p={[9, C, F + 0.9]} w={8} />
			{/* flagpole with a plain blue school pennant */}
			<Part g={G.cyl(0.05, 0.06, 8, 8)} c="#c8ccd2" p={[6, 4 + C, F + 3.5]} ink={0.01} />
			<Part g={G.box(1.4, 0.8, 0.02)} c="#2f5bd0" p={[6.72, 7.4 + C, F + 3.5]} ink={0.008} />
		</group>
	);
};
// chain-link fence along the school sidewalk with an open gate at the crosswalk
const fenceTex = () =>
	textTex('fence', 128, 128, (c) => {
		c.clearRect(0, 0, 128, 128);
		c.strokeStyle = '#8b939c';
		c.lineWidth = 3;
		for (let i = -128; i < 256; i += 32) {
			c.beginPath();
			c.moveTo(i, 0);
			c.lineTo(i + 128, 128);
			c.stroke();
			c.beginPath();
			c.moveTo(i + 128, 0);
			c.lineTo(i, 128);
			c.stroke();
		}
	});
const fenceMat = new Map<string, THREE.Material>();
const Fence: React.FC<{z: number}> = ({z}) => (
	<group>
		{[
			[-16, -2.6],
			[2.6, 16],
		].map(([a, b], i) => {
			const key = `${a}${b}`;
			let m = fenceMat.get(key);
			if (!m) {
				const t = fenceTex().clone();
				t.wrapS = THREE.RepeatWrapping;
				t.wrapT = THREE.RepeatWrapping;
				t.repeat.set((b - a) / 0.45, 1.5 / 0.45);
				t.needsUpdate = true;
				m = new THREE.MeshBasicMaterial({map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.3});
				fenceMat.set(key, m);
			}
			const n = Math.round((b - a) / 2.4);
			return (
				<group key={i}>
					<mesh position={[(a + b) / 2, ST.curb + 0.75, z]} geometry={G.plane(b - a, 1.5)} material={m} />
					{Array.from({length: n + 1}, (_, k) => (
						<Part key={k} g={G.cyl(0.035, 0.035, 1.6, 8)} c="#8a9098" p={[a + k * ((b - a) / n), ST.curb + 0.8, z]} ink={0.008} />
					))}
					<Part g={G.cyl(0.025, 0.025, b - a, 6)} c="#8a9098" p={[(a + b) / 2, ST.curb + 1.55, z]} r={[0, 0, Math.PI / 2]} ink={0.006} />
				</group>
			);
		})}
	</group>
);
const XingSign: React.FC<{p: V3; yaw?: number}> = ({p, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.cyl(0.03, 0.03, 2.4, 8)} c="#9aa0a8" p={[0, 1.2, 0]} ink={0.008} />
		<Part g={G.box(0.5, 0.5, 0.03)} c="#e8e43a" p={[0, 2.4, 0.03]} r={[0, 0, Math.PI / 4]} ink={0.012} />
		<Part g={G.capsule(0.03, 0.12, 6)} c="#1b1b1b" p={[-0.06, 2.4, 0.05]} r={[0, 0, 0.2]} ink={false} />
		<Part g={G.sphere(0.035, 8)} c="#1b1b1b" p={[-0.08, 2.53, 0.05]} ink={false} />
		<Part g={G.capsule(0.025, 0.1, 6)} c="#1b1b1b" p={[0.07, 2.37, 0.05]} r={[0, 0, -0.2]} ink={false} />
		<Part g={G.sphere(0.03, 8)} c="#1b1b1b" p={[0.09, 2.48, 0.05]} ink={false} />
		<Part g={G.box(0.5, 0.2, 0.03)} c="#e8e43a" p={[0, 1.95, 0.03]} ink={0.008} />
	</group>
);
const Lamp: React.FC<{p: V3; yaw?: number}> = ({p, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.cyl(0.06, 0.09, 4.6, 8)} c="#5c636c" p={[0, 2.3, 0]} ink={0.012} />
		<Part g={G.cyl(0.04, 0.04, 1.1, 6)} c="#5c636c" p={[0, 4.55, 0.5]} r={[Math.PI / 2, 0, 0]} ink={0.01} />
		<Part g={G.rbox(0.36, 0.14, 0.5, 0.05, 2)} c="#3a3f46" p={[0, 4.5, 1.05]} ink={0.01} />
		<Part g={G.box(0.28, 0.02, 0.4)} c="#fff1c2" p={[0, 4.42, 1.05]} ink={false} flat />
	</group>
);
const Hydrant: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Part g={G.cyl(0.12, 0.14, 0.5, 12)} c="#d42a22" p={[0, 0.25, 0]} ink={0.01} />
		<Part g={G.sphere(0.13, 12)} c="#d42a22" p={[0, 0.52, 0]} ink={0.01} />
		<Part g={G.cyl(0.05, 0.05, 0.36, 8)} c="#d42a22" p={[0, 0.34, 0]} r={[0, 0, Math.PI / 2]} ink={0.008} />
		<Part g={G.cyl(0.04, 0.04, 0.06, 8)} c="#e8c25a" p={[0, 0.66, 0]} ink={false} />
	</group>
);
const Mailbox: React.FC<{p: V3; c?: string}> = ({p, c = '#2c5aa8'}) => (
	<group position={p}>
		<Part g={G.cyl(0.04, 0.04, 1.0, 6)} c="#6b4a33" p={[0, 0.5, 0]} ink={0.008} />
		<Part g={G.rbox(0.25, 0.25, 0.5, 0.1, 3)} c={c} p={[0, 1.1, 0]} ink={0.01} />
		<Part g={G.box(0.03, 0.14, 0.06)} c="#d42a22" p={[0.14, 1.2, 0.1]} ink={false} />
	</group>
);
const Bin: React.FC<{p: V3; c?: string}> = ({p, c = '#3f6e4a'}) => (
	<group position={p}>
		<Part g={G.cyl(0.26, 0.22, 0.9, 12)} c={c} p={[0, 0.45, 0]} ink={0.012} />
		<Part g={G.cyl(0.29, 0.29, 0.07, 12)} c={shade(c, 0.85)} p={[0, 0.93, 0]} ink={0.01} />
	</group>
);
const SchoolZone: React.FC<{p: V3; yaw?: number}> = ({p, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.cyl(0.03, 0.03, 2.6, 8)} c="#9aa0a8" p={[0, 1.3, 0]} ink={0.008} />
		<mesh position={[0, 2.35, 0.03]} geometry={G.plane(0.6, 0.6)} material={texMaterial('szone', szoneTex(), true)} />
		<mesh position={[0, 1.8, 0.03]} geometry={G.plane(0.5, 0.42)} material={texMaterial('speed', speedTex())} />
	</group>
);
const szoneTex = () =>
	textTex('szone', 256, 256, (c) => {
		c.clearRect(0, 0, 256, 256);
		c.fillStyle = '#e8e43a';
		c.strokeStyle = '#1b1b1b';
		c.lineWidth = 10;
		c.beginPath();
		c.moveTo(128, 8);
		c.lineTo(248, 100);
		c.lineTo(248, 248);
		c.lineTo(8, 248);
		c.lineTo(8, 100);
		c.closePath();
		c.fill();
		c.stroke();
		c.fillStyle = '#1b1b1b';
		c.font = '700 46px Fredoka, Arial, sans-serif';
		c.textAlign = 'center';
		c.fillText('SCHOOL', 128, 160);
		c.fillText('ZONE', 128, 212);
	});
const speedTex = () =>
	textTex('speed', 256, 216, (c) => {
		c.fillStyle = '#f4f4f0';
		c.fillRect(0, 0, 256, 216);
		c.strokeStyle = '#1b1b1b';
		c.lineWidth = 10;
		c.strokeRect(5, 5, 246, 206);
		c.fillStyle = '#1b1b1b';
		c.font = '700 40px Fredoka, Arial, sans-serif';
		c.textAlign = 'center';
		c.fillText('SPEED LIMIT', 128, 60);
		c.font = '700 120px Fredoka, Arial, sans-serif';
		c.fillText('20', 128, 185);
	});
const roadTextTex = () =>
	textTex('roadtext', 512, 160, (c) => {
		c.clearRect(0, 0, 512, 160);
		c.fillStyle = 'rgba(240,240,234,0.9)';
		c.font = '700 140px Fredoka, Arial, sans-serif';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.fillText('SCHOOL', 256, 86);
	});
// power poles with sagging wires (thick enough not to shimmer)
const Pole: React.FC<{p: V3}> = ({p}) => (
	<group position={p}>
		<Part g={G.cyl(0.11, 0.13, 8, 8)} c="#6b5040" p={[0, 4, 0]} ink={0.015} />
		<Part g={G.box(1.6, 0.1, 0.1)} c="#6b5040" p={[0, 7.4, 0]} ink={0.01} />
	</group>
);
const Wire: React.FC<{a: V3; b: V3; sag?: number}> = ({a, b, sag = 0.5}) => {
	const pts = Array.from({length: 13}, (_, i) => {
		const t = i / 12;
		return new THREE.Vector3(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t));
	});
	const geo = G.shape(`wire${a.join()}${b.join()}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 5, false));
	return <mesh geometry={geo} material={mat('#2a2c30')} />;
};

// ---- sky: overcast gradient dome + soft cloud bands + a far tree line ----
const Sky: React.FC = () => (
	<group>
		<mesh geometry={G.sphere(80, 24)} material={pmat('sky', T.sky(), {flat: true})} scale={[1, 1, 1]} rotation={[0, 0, 0]}>
			{null}
		</mesh>
	</group>
);

// ---- the whole street ----
export const Street: React.FC<{t: number; raining?: number}> = ({t, raining = 1}) => {
	const C = ST.curb;
	void t;
	void raining;
	return (
		<group>
			<Sky />
			{/* road */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={G.plane(120, 7.0)} material={pmat('asphalt', T.asphalt([120 / 4.5, 7 / 4.5]))} />
			{/* puddles reflecting the sky */}
			{(
				[
					[-3.2, -1.6, 0.9, 0.45],
					[2.6, 1.9, 1.2, 0.5],
					[-0.4, 2.95, 0.7, 0.3],
					[4.8, -2.4, 1.4, 0.55],
					[-6.5, 0.8, 1.6, 0.6],
					[1.2, -3.05, 0.6, 0.25],
				] as [number, number, number, number][]
			).map(([x, z, a, b], i) => (
				<group key={i} position={[x, 0.004, z]}>
					<mesh rotation={[-Math.PI / 2, 0, 0]} scale={[a, b, 1]} geometry={G.circle(1, 28)} material={mat('#8796aa')} receiveShadow />
					<mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[a * 0.15, 0.001, 0]} scale={[a * 0.5, b * 0.12, 1]} geometry={G.circle(1, 16)} material={mat('#c3ceda', {flat: true})} />
				</group>
			))}
			{/* centre lines (outside the crosswalk) */}
			{[-1, 1].map((s) => (
				<group key={s}>
					{[-0.07, 0.07].map((dz) => (
						<mesh key={dz} rotation={[-Math.PI / 2, 0, 0]} position={[s * 31.2, 0.004, dz]} geometry={G.plane(58, 0.08)} material={mat('#e8c232')} receiveShadow />
					))}
				</group>
			))}
			{/* stop lines + SCHOOL painted on the approach lanes */}
			{[-1, 1].map((s) => (
				<group key={'sl' + s}>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[s * 2.3, 0.004, s * -1.75]} geometry={G.plane(0.3, 3.4)} material={mat('#efefea')} receiveShadow />
					<mesh rotation={[-Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]} position={[s * 5.2, 0.005, s * -1.75]} geometry={G.plane(2.8, 0.9)} material={texMaterial('roadtext', roadTextTex(), true)} />
				</group>
			))}
			{/* crosswalk stripes (worn paint) */}
			{STRIPES.map((z, i) => (
				<mesh key={'st' + i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, z]} geometry={G.plane(ST.cwX * 2, 0.3)} material={pmat('stripe', T.stripe())} receiveShadow />
			))}
			{/* curbs + sidewalks + grass */}
			{[-1, 1].map((s) => (
				<group key={'sw' + s}>
					<Part g={G.box(120, C, 0.18)} c="#b9bcc0" p={[0, C / 2, s * (ST.roadZ + 0.09)]} ink={0.008} />
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C, s * (ST.roadZ + 2.25)]} receiveShadow geometry={G.plane(120, 4.2)} material={pmat('concrete', T.concrete([120 / 2.8, 4.2 / 2.8]))} />
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C - 0.002, s * (ST.roadZ + 4.35 + 8)]} receiveShadow geometry={G.plane(120, 16)} material={pmat('grass', T.grass([40, 5]))} />
				</group>
			))}
			{/* school-side forecourt (where the whole school waits) */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C + 0.001, -9.6]} receiveShadow geometry={G.plane(30, 4.0)} material={pmat('concrete', T.concrete([30 / 2.8, 4 / 2.8]))} />
			<Fence z={-7.75} />
			<School />
			<Bus p={[-12.5, 0, -2.2]} />
			{/* far side: houses, hedges, mailboxes */}
			<House p={[-9, C, 13]} c="#e6d6b4" roof="#6b4637" yaw={Math.PI} seed={1} shutters="#3d5670" />
			<House p={[1.5, C, 14]} c="#a9c4a0" roof="#5b4a40" w={8} yaw={Math.PI} seed={2} shutters="#f2efe8" />
			<House p={[12, C, 13]} c="#d9c6c0" roof="#4f5560" yaw={Math.PI} seed={3} shutters="#7a3b2e" />
			<House p={[-20, C, 13.5]} c="#c8d4e0" roof="#59463e" yaw={Math.PI} seed={4} />
			{[-12, -4.5, 4.5, 12].map((x, i) => (
				<Bush key={'h' + i} p={[x, C, 7.8]} w={4.4} />
			))}
			<Mailbox p={[-7.7, C, 6.0]} />
			<Mailbox p={[3.0, C, 6.0]} c="#3a3a40" />
			<Mailbox p={[13.4, C, 6.0]} c="#7a3b2e" />
			{/* trees */}
			{(
				[
					[-6, -6.6],
					[6.5, -6.6],
					[-13, -6.6],
					[13, -6.6],
					[-5.2, 6.4],
					[5.4, 6.6],
					[-14, 6.4],
					[15, 6.5],
				] as [number, number][]
			).map(([x, z], i) => (
				<Tree key={'t' + i} p={[x, C, z]} s={0.95 + 0.12 * hash(i)} seed={i} />
			))}
			{[-26, -19, 19, 26, -30, 30].map((x, i) => (
				<Pine key={'p' + i} p={[x, C, -14 - (i % 2) * 3]} s={1.4 + 0.3 * hash(i + 9)} />
			))}
			{[-24, -16, -8, 0, 8, 16, 24].map((x, i) => (
				<Pine key={'q' + i} p={[x + 2, C, 24]} s={1.6 + 0.4 * hash(i + 3)} />
			))}
			<XingSign p={[-2.3, C, -4.0]} />
			<XingSign p={[2.3, C, 4.0]} yaw={Math.PI} />
			<SchoolZone p={[-7.5, C, -3.95]} />
			<SchoolZone p={[7.5, C, 3.95]} yaw={Math.PI} />
			<Lamp p={[-4.0, C, 4.3]} yaw={Math.PI} />
			<Lamp p={[9.0, C, -4.3]} />
			<Hydrant p={[3.6, C, 4.15]} />
			<Hydrant p={[-10.5, C, -4.1]} />
			<Bin p={[4.4, C, -4.2]} />
			<Bin p={[-3.6, C, 4.3]} c="#3a4f7a" />
			{/* power line along the far sidewalk */}
			{[-24, -8, 8, 24].map((x) => (
				<Pole key={'pl' + x} p={[x, C, 5.7]} />
			))}
			{[
				[-24, -8],
				[-8, 8],
				[8, 24],
			].map(([a, b]) =>
				[-0.6, 0.6].map((dx) => <Wire key={`${a}${dx}`} a={[a + dx, C + 7.45, 5.7]} b={[b + dx, C + 7.45, 5.7]} sag={0.45} />),
			)}
			{/* parked cars */}
			<Car p={[-7.2, 0, 2.55]} c="#7d8792" />
			<Car p={[7.5, 0, 2.55]} c="#8c8f6a" yaw={Math.PI} />
			<Car p={[13.0, 0, 2.55]} c="#3e5a7a" yaw={Math.PI} />
			<Car p={[10.5, 0, -2.55]} c="#5a4f63" yaw={Math.PI} />
		</group>
	);
};
// ---- rain: streaks around the action; when the world freezes the drops hang in the air ----
const RAIN_N = 1800;
let rainMesh: THREE.InstancedMesh | null = null;
const rainObj = () => {
	if (rainMesh) return rainMesh;
	const geo = new THREE.BoxGeometry(0.006, 1, 0.006);
	const m = new THREE.MeshBasicMaterial({color: '#e4ecf6', transparent: true, opacity: 0.55, depthWrite: false});
	rainMesh = new THREE.InstancedMesh(geo, m, RAIN_N);
	rainMesh.frustumCulled = false;
	return rainMesh;
};
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
export const Rain: React.FC<{cam: V3; rt: number; frozen: boolean; amt?: number; minDist?: number}> = ({cam, rt, frozen, amt = 1, minDist = 0.9}) => {
	const mesh = rainObj();
	const n = Math.round(RAIN_N * amt);
	const H = 7;
	tmpQ.setFromEuler(new THREE.Euler(0, 0, 0.12));
	for (let i = 0; i < RAIN_N; i++) {
		const bx = -9 + hash(i * 3.1 + 1) * 18;
		const bz = -9 + hash(i * 7.7 + 2) * 18;
		const by = hash(i * 1.3 + 5) * H;
		const sp = 7.5 + hash(i * 2.9) * 2.5;
		const y = (((by - rt * sp) % H) + H) % H;
		const x = bx - y * 0.0 + (((rt * sp) / H) % 1) * 0;
		const len = frozen ? 0.05 : 0.26;
		const d = Math.hypot(x - cam[0], y - cam[1], bz - cam[2]);
		const k = i < n && (minDist <= 0 || d > minDist) ? 1 : 0;
		tmpP.set(x, y, bz);
		tmpS.set(k, len * k, k);
		tmpM.compose(tmpP, tmpQ, tmpS);
		mesh.setMatrixAt(i, tmpM);
	}
	mesh.instanceMatrix.needsUpdate = true;
	return <primitive object={mesh} />;
};
// breath puffs in the cold (her breath)
export const Puffs: React.FC<{p: V3; t: number; dir: V3; on: number}> = ({p, t, dir, on}) => {
	if (on <= 0.01) return null;
	return (
		<group>
			{[0, 1, 2].map((i) => {
				const ph = ((t * 0.9 + i / 3) % 1 + 1) % 1;
				const r = 0.02 + ph * 0.055;
				return <mesh key={i} position={[p[0] + dir[0] * ph * 0.35, p[1] + dir[1] * ph * 0.35 + ph * 0.05, p[2] + dir[2] * ph * 0.35]} geometry={G.sphere(1, 10)} scale={r} material={mat('#f0f4f8', {flat: true, opacity: 0.45 * on * (1 - ph)})} />;
			})}
		</group>
	);
};
export const lerpN = lerp;
