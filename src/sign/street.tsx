import React, {useContext} from 'react';
import * as THREE from 'three';
import {G, mat} from './toon';
import {Part, HeroCtx} from './Kid';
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

// ---- buildings, trees, cars ----
const Tree: React.FC<{p: V3; s?: number; seed?: number}> = ({p, s = 1, seed = 0}) => (
	<group position={p} scale={s}>
		<Part g={G.cyl(0.12, 0.16, 2.2, 8)} c="#6b4a33" p={[0, 1.1, 0]} ink={0.02} />
		<Part g={G.sphere(1.3, 14)} c={seed % 2 ? '#3f7a44' : '#4b8a4c'} p={[0, 3.0, 0]} s={[1, 0.92, 1]} ink={0.03} />
		<Part g={G.sphere(0.85, 12)} c={seed % 2 ? '#4b8a4c' : '#3f7a44'} p={[0.7, 2.6, 0.3]} ink={0.025} />
	</group>
);
const Car: React.FC<{p: V3; c: string; yaw?: number}> = ({p, c, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.rbox(4.0, 0.7, 1.75, 0.22, 3)} c={c} p={[0, 0.62, 0]} ink={0.02} />
		<Part g={G.rbox(2.2, 0.62, 1.6, 0.2, 3)} c={c} p={[-0.2, 1.22, 0]} ink={0.02} />
		<Part g={G.rbox(2.05, 0.46, 1.62, 0.12, 2)} c="#3a4656" p={[-0.2, 1.24, 0]} ink={false} />
		{[-1.3, 1.3].map((x) => [-0.82, 0.82].map((z) => <Part key={`${x}${z}`} g={G.cyl(0.36, 0.36, 0.26, 14)} c="#1e2024" p={[x, 0.36, z]} r={[Math.PI / 2, 0, 0]} ink={0.012} />))}
		<Part g={G.rbox(0.08, 0.16, 0.36, 0.03, 1)} c="#fff3c4" p={[2.0, 0.72, 0.55]} ink={false} />
		<Part g={G.rbox(0.08, 0.16, 0.36, 0.03, 1)} c="#fff3c4" p={[2.0, 0.72, -0.55]} ink={false} />
		<Part g={G.rbox(0.06, 0.14, 0.3, 0.03, 1)} c="#c2262b" p={[-2.0, 0.74, 0.6]} ink={false} />
		<Part g={G.rbox(0.06, 0.14, 0.3, 0.03, 1)} c="#c2262b" p={[-2.0, 0.74, -0.6]} ink={false} />
	</group>
);
const House: React.FC<{p: V3; c: string; roof: string; w?: number; yaw?: number}> = ({p, c, roof, w = 7, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.box(w, 3.6, 6)} c={c} p={[0, 1.8, 0]} ink={0.03} />
		<group position={[0, 3.6, 0]}>
			<Part g={G.shape(`roof${w}`, () => {
				const s = new THREE.Shape();
				s.moveTo(-w / 2 - 0.4, 0);
				s.lineTo(w / 2 + 0.4, 0);
				s.lineTo(0, 2.3);
				s.closePath();
				const geo = new THREE.ExtrudeGeometry(s, {depth: 6.6, bevelEnabled: false});
				geo.translate(0, 0, -3.3);
				return geo;
			})} c={roof} ink={0.03} />
		</group>
		{[-w * 0.3, w * 0.3].map((x) => (
			<group key={x}>
				<Part g={G.box(1.1, 1.2, 0.06)} c="#f7e7a8" p={[x, 2.0, -3.01]} ink={0.02} />
				<Part g={G.box(1.3, 0.1, 0.12)} c="#ffffff" p={[x, 1.38, -3.02]} ink={0.01} />
			</group>
		))}
		<Part g={G.box(1.0, 2.0, 0.08)} c="#6d4a36" p={[0, 1.0, -3.02]} ink={0.02} />
	</group>
);
const School: React.FC = () => (
	<group position={[0, 0, SCHOOL_Z + 4.2]}>
		{/* brick building */}
		<Part g={G.box(30, 6.5, 8)} c="#9c4a3c" p={[0, 3.25 + ST.curb, -4]} ink={0.03} />
		<Part g={G.box(30.4, 0.5, 8.4)} c="#d9d2c4" p={[0, 6.6 + ST.curb, -4]} ink={0.02} />
		{[-12, -8, -4, 4, 8, 12].map((x) =>
			[1.9, 4.6].map((y) => (
				<group key={`${x}${y}`}>
					<Part g={G.box(2.2, 1.5, 0.08)} c="#cfe1ea" p={[x, y + ST.curb, 0.02]} ink={0.02} />
					<Part g={G.box(2.4, 0.12, 0.16)} c="#e8e2d4" p={[x, y - 0.8 + ST.curb, 0.04]} ink={0.01} />
				</group>
			)),
		)}
		{/* entrance */}
		<Part g={G.box(4.2, 3.0, 0.2)} c="#e8e2d4" p={[0, 1.5 + ST.curb, 0.06]} ink={0.02} />
		<Part g={G.box(1.6, 2.4, 0.1)} c="#3b5d8a" p={[-0.85, 1.2 + ST.curb, 0.18]} ink={0.015} />
		<Part g={G.box(1.6, 2.4, 0.1)} c="#3b5d8a" p={[0.85, 1.2 + ST.curb, 0.18]} ink={0.015} />
		<mesh position={[0, 4.4 + ST.curb, 0.17]} geometry={G.plane(7.2, 1.12)} material={texMaterial('school', schoolTex())} />
		{/* flagpole */}
		<Part g={G.cyl(0.05, 0.06, 8, 8)} c="#c8ccd2" p={[6, 4 + ST.curb, 2.5]} ink={0.01} />
	</group>
);
// chain-link fence along the school sidewalk with an open gate at the crosswalk
const Fence: React.FC<{z: number}> = ({z}) => (
	<group>
		{[
			[-16, -2.6],
			[2.6, 16],
		].map(([a, b], i) => (
			<group key={i}>
				<mesh position={[(a + b) / 2, ST.curb + 0.75, z]}>
					<planeGeometry args={[b - a, 1.5]} />
					<meshBasicMaterial color="#5c636c" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
				</mesh>
				{Array.from({length: Math.round((b - a) / 2.4) + 1}, (_, k) => (
					<Part key={k} g={G.cyl(0.03, 0.03, 1.6, 6)} c="#8a9098" p={[a + k * ((b - a) / Math.round((b - a) / 2.4)), ST.curb + 0.8, z]} ink={0.008} />
				))}
				<Part g={G.cyl(0.02, 0.02, b - a, 6)} c="#8a9098" p={[(a + b) / 2, ST.curb + 1.55, z]} r={[0, 0, Math.PI / 2]} ink={0.006} />
			</group>
		))}
	</group>
);
const XingSign: React.FC<{p: V3; yaw?: number}> = ({p, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.cyl(0.03, 0.03, 2.4, 8)} c="#9aa0a8" p={[0, 1.2, 0]} ink={0.008} />
		<Part g={G.box(0.5, 0.5, 0.03)} c="#f4d31c" p={[0, 2.4, 0.03]} r={[0, 0, Math.PI / 4]} ink={0.012} />
		<Part g={G.capsule(0.03, 0.12, 6)} c="#1b1b1b" p={[0, 2.42, 0.05]} ink={false} />
		<Part g={G.sphere(0.035, 8)} c="#1b1b1b" p={[0, 2.55, 0.05]} ink={false} />
	</group>
);
const Lamp: React.FC<{p: V3; yaw?: number}> = ({p, yaw = 0}) => (
	<group position={p} rotation={[0, yaw, 0]}>
		<Part g={G.cyl(0.06, 0.08, 4.6, 8)} c="#5c636c" p={[0, 2.3, 0]} ink={0.012} />
		<Part g={G.cyl(0.04, 0.04, 1.1, 6)} c="#5c636c" p={[0, 4.55, 0.5]} r={[Math.PI / 2, 0, 0]} ink={0.01} />
		<Part g={G.rbox(0.36, 0.14, 0.5, 0.05, 2)} c="#3a3f46" p={[0, 4.5, 1.05]} ink={0.01} />
	</group>
);

// ---- the whole street ----
export const Street: React.FC<{t: number; raining?: number}> = ({t, raining = 1}) => {
	const hero = useContext(HeroCtx);
	const C = ST.curb;
	void hero;
	return (
		<group>
			{/* road */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow geometry={G.plane(120, 7.0)} material={mat('#4f545c')} />
			{/* wet sheen strips + puddles */}
			{(
				[
					[-3.2, -1.6, 0.9, 0.45],
					[2.6, 1.9, 1.2, 0.5],
					[-0.4, 2.9, 0.7, 0.3],
					[4.8, -2.4, 1.4, 0.55],
					[-6.5, 0.8, 1.6, 0.6],
				] as [number, number, number, number][]
			).map(([x, z, a, b], i) => (
				<mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.003, z]} scale={[a, b, 1]} geometry={G.circle(1, 24)} material={mat('#3f444c')} receiveShadow />
			))}
			{/* centre lines (outside the crosswalk) */}
			{[-1, 1].map((s) => (
				<group key={s}>
					{[-0.07, 0.07].map((dz) => (
						<mesh key={dz} rotation={[-Math.PI / 2, 0, 0]} position={[s * 31, 0.004, dz]} geometry={G.plane(58, 0.08)} material={mat('#e8c232')} receiveShadow />
					))}
				</group>
			))}
			{/* stop lines */}
			{[-1, 1].map((s) => (
				<mesh key={'sl' + s} rotation={[-Math.PI / 2, 0, 0]} position={[s * 2.3, 0.004, s * -1.75]} geometry={G.plane(0.3, 3.4)} material={mat('#efefea')} receiveShadow />
			))}
			{/* crosswalk stripes */}
			{STRIPES.map((z, i) => (
				<mesh key={'st' + i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, z]} geometry={G.plane(ST.cwX * 2, 0.3)} material={mat('#f1f1ec')} receiveShadow />
			))}
			{/* curbs + sidewalks */}
			{[-1, 1].map((s) => (
				<group key={'sw' + s}>
					<Part g={G.box(120, C, 0.16)} c="#b9bcc0" p={[0, C / 2, s * (ST.roadZ + 0.08)]} ink={0.008} />
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C, s * (ST.roadZ + 2.25)]} receiveShadow geometry={G.plane(120, 4.2)} material={mat('#c9ccd0')} />
					{/* slab joints */}
					{Array.from({length: 30}, (_, k) => (
						<mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[-29 + k * 2, C + 0.002, s * (ST.roadZ + 2.25)]} geometry={G.plane(0.03, 4.2)} material={mat('#a9adb2')} />
					))}
					{/* grass verge beyond */}
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C - 0.001, s * (ST.roadZ + 4.35 + 6)]} receiveShadow geometry={G.plane(120, 12)} material={mat('#6f9a55')} />
				</group>
			))}
			{/* school-side forecourt (where the whole school waits) */}
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, C + 0.001, -9.6]} receiveShadow geometry={G.plane(30, 4.0)} material={mat('#c3c6ca')} />
			<Fence z={-7.75} />
			<School />
			{/* far side: houses, hedges */}
			<House p={[-9, C, 13]} c="#e3d3b0" roof="#6b4637" yaw={Math.PI} />
			<House p={[1.5, C, 14]} c="#a9c4a0" roof="#5b4a40" w={8} yaw={Math.PI} />
			<House p={[12, C, 13]} c="#d9c6c0" roof="#4f5560" yaw={Math.PI} />
			{[-12, -4.5, 4.5, 12].map((x, i) => (
				<Part key={'h' + i} g={G.rbox(5, 0.9, 0.9, 0.3, 2)} c="#4c7d47" p={[x, C + 0.45, 7.6]} ink={0.02} />
			))}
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
				<Tree key={'t' + i} p={[x, C, z]} s={0.95 + 0.1 * hash(i)} seed={i} />
			))}
			<XingSign p={[-2.3, C, -4.0]} />
			<XingSign p={[2.3, C, 4.0]} yaw={Math.PI} />
			<Lamp p={[-4.0, C, 4.3]} yaw={Math.PI} />
			<Lamp p={[9.0, C, -4.3]} />
			{/* parked cars */}
			<Car p={[-7.2, 0, 2.55]} c="#7d8792" />
			<Car p={[-12.5, 0, 2.55]} c="#3e5a7a" />
			<Car p={[7.5, 0, 2.55]} c="#8c8f6a" yaw={Math.PI} />
			<Car p={[-9.5, 0, -2.55]} c="#a7a9ad" />
			<Car p={[10.5, 0, -2.55]} c="#5a4f63" yaw={Math.PI} />
			{raining > 0 ? null : null}
			{t < -999 ? <group /> : null}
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
				const r = 0.03 + ph * 0.09;
				return <mesh key={i} position={[p[0] + dir[0] * ph * 0.35, p[1] + dir[1] * ph * 0.35 + ph * 0.05, p[2] + dir[2] * ph * 0.35]} geometry={G.sphere(1, 10)} scale={r} material={mat('#f0f4f8', {flat: true, opacity: 0.45 * on * (1 - ph)})} />;
			})}
		</group>
	);
};
export const lerpN = lerp;
