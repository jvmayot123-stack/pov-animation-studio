import React from 'react';
import * as THREE from 'three';
import {Part} from '../sign/Kid';
import {G, mat} from '../sign/toon';
import {V3, hash, clamp01, lenv, scalev, addv} from '../sign/kit';

// Hand props and effects for Telephone: phones and a flashlight with soft light cones, a small cold hand,
// the keyhole (lantern light / an eye), lake water seeping, ripples, splashes and steam.
const q = (v: number, n = 10) => Math.round(clamp01(v) * n) / n;
// a rotation whose -z axis points along `dir` with y as close to `up` as possible
export const aimQuat = (dir: V3, up: V3 = [0, 1, 0]): THREE.Quaternion => {
	const z = new THREE.Vector3(-dir[0], -dir[1], -dir[2]).normalize();
	const u = new THREE.Vector3(...up);
	if (Math.abs(z.dot(u)) > 0.98) u.set(0, 0, 1);
	const x = new THREE.Vector3().crossVectors(u, z).normalize();
	const y = new THREE.Vector3().crossVectors(z, x);
	return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
// soft cone of light (no lighting, just the visible beam in the dusty air), brightest at the lens
const beamMats = new Map<number, THREE.ShaderMaterial>();
const beamMat = (a: number) => {
	const k = Math.round(clamp01(a) * 12) / 12;
	const hit = beamMats.get(k);
	if (hit) return hit;
	const m = new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide,
		uniforms: {uA: {value: k}},
		vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vD = length(mv.xyz); gl_Position = projectionMatrix * mv; }`,
		fragmentShader: `uniform float uA; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vD; void main(){ float along = pow(vUv.y, 1.6); float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); float near = smoothstep(0.55, 1.6, vD); float bk = gl_FrontFacing ? 1.0 : 0.35; gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * uA * along * edge * near * bk * 0.15, 1.0); }`,
	});
	beamMats.set(k, m);
	return m;
};
export const BeamCone: React.FC<{p: V3; dir: V3; len?: number; r?: number; a?: number}> = ({p, dir, len = 2.4, r = 0.55, a = 1}) => {
	if (a < 0.02) return null;
	const qq = aimQuat(dir);
	// cone apex at +y/2; rotate so +y points back toward the lens and the open end goes along dir
	return (
		<group position={p} quaternion={qq}>
			<mesh position={[0, 0, -len / 2]} rotation={[-Math.PI / 2, 0, 0]} geometry={G.cone(r, len, 24)} material={beamMat(a)} renderOrder={5} />
		</group>
	);
};
// a phone held up with its flashlight on: the back faces along `dir`
export const Phone: React.FC<{p: V3; dir: V3; quat?: THREE.Quaternion; light?: number; screen?: number; dead?: boolean; cone?: number}> = ({p, dir, quat, light = 1, screen = 0.6, dead, cone = 1}) => {
	const qq = quat ?? aimQuat(dir);
	const l = dead ? 0 : q(light);
	return (
		<group position={p} quaternion={qq}>
			{/* the phone stands on its long edge in the hand: long axis up (y) */}
			<Part g={G.rbox(0.068, 0.138, 0.009, 0.008, 2)} c="#1c1e24" ink={0.002} />
			<mesh position={[0, 0, 0.0052]} geometry={G.plane(0.06, 0.128)} material={mat(dead ? '#0c0d10' : '#9cc4ff', {flat: true, emissive: 1, opacity: dead ? 1 : 0.35 + 0.65 * q(screen)})} />
			<mesh position={[0.018, 0.05, -0.0052]} rotation={[0, Math.PI, 0]} geometry={G.circle(0.006, 10)} material={mat(l > 0 ? '#ffffff' : '#30343a', {flat: true})} />
			{l > 0 ? <BeamCone p={[0.018, 0.05, -0.006]} dir={[0, 0, -1]} a={l * cone} len={2.2} r={0.5} /> : null}
		</group>
	);
};
// Uncle Ray's old flashlight (Tessa carries it)
export const Torch: React.FC<{p: V3; dir: V3; quat?: THREE.Quaternion; on?: number; cone?: number}> = ({p, dir, quat, on = 1, cone = 1}) => {
	const qq = quat ?? aimQuat(dir);
	const l = q(on);
	return (
		<group position={p} quaternion={qq}>
			<Part g={G.cyl(0.017, 0.017, 0.15, 12)} c="#2a3a5a" r={[Math.PI / 2, 0, 0]} ink={0.002} sheen />
			<Part g={G.cyl(0.026, 0.019, 0.045, 14)} c="#8e9aa6" p={[0, 0, -0.09]} r={[Math.PI / 2, 0, 0]} ink={0.002} sheen />
			<mesh position={[0, 0, -0.1135]} rotation={[0, Math.PI, 0]} geometry={G.circle(0.022, 16)} material={mat(l > 0 ? '#fffbe8' : '#3a3a3a', {flat: true})} />
			{l > 0 ? <BeamCone p={[0, 0, -0.115]} dir={[0, 0, -1]} a={l * cone} len={2.6} r={0.55} /> : null}
		</group>
	);
};
// a small child's hand, pale and wet (palm down, fingers along +z); `curl` 0 flat .. 1 gripping
export const SmallHand: React.FC<{p: V3; rot?: V3; s?: number; curl?: number; col?: string; drips?: boolean}> = ({p, rot = [0, 0, 0], s = 1, curl = 0.2, col = '#b9c9cf', drips = true}) => (
	<group position={p} rotation={[rot[0], rot[1], rot[2], 'YXZ']} scale={s}>
		<Part g={G.rbox(0.052, 0.018, 0.058, 0.009, 2)} c={col} ink={0.003} />
		{[-0.019, -0.006, 0.007, 0.019].map((x, i) => {
			const L = [0.03, 0.036, 0.034, 0.027][i];
			return (
				<group key={i} position={[x, 0, 0.028]} rotation={[curl * 0.9, 0, (x * 4) / 0.1]}>
					<Part g={G.capsule(0.0062, L, 6)} c={col} p={[0, 0, L / 2]} r={[Math.PI / 2, 0, 0]} ink={0.002} />
					<group position={[0, 0, L]} rotation={[curl * 1.1, 0, 0]}>
						<Part g={G.capsule(0.0058, L * 0.6, 6)} c={col} p={[0, 0, L * 0.3]} r={[Math.PI / 2, 0, 0]} ink={0.002} />
					</group>
				</group>
			);
		})}
		<group position={[0.027, 0, 0.004]} rotation={[0, 0.7, 0]}>
			<Part g={G.capsule(0.0068, 0.028, 6)} c={col} p={[0, 0, 0.016]} r={[Math.PI / 2, 0, 0]} ink={0.002} />
		</group>
		{/* drips */}
				{(drips ? [0, 1] : []).map((i) => (
			<Part key={i} g={G.sphere(0.004, 6)} c="#d8f0ff" p={[-0.012 + i * 0.024, -0.012, 0.01 + i * 0.02]} s={[0.8, 1.4, 0.8]} ink={false} shadow={false} />
		))}
	</group>
);
// the closet keyhole from inside: dark, glowing with lantern light, or an eye pressed against it.
// Origin = the keyhole on the inside face of the closet door; +z points into the closet.
export const Keyhole: React.FC<{glow: number; eye: number; look?: number; t: number}> = ({glow, eye, look = 0, t}) => {
	const g = q(glow);
	return (
		<group>
			<mesh position={[0, 0.006, 0.0006]} geometry={G.circle(0.0105, 16)} material={mat(g > 0 ? '#ffb45e' : '#050403', {flat: true, emissive: 1, opacity: 1})} />
			<mesh position={[0, -0.009, 0.0006]} geometry={G.plane(0.009, 0.024)} material={mat(g > 0 ? '#ffb45e' : '#050403', {flat: true})} />
			{eye > 0.01 ? (
				<group position={[0, 0.004, 0.0012]} scale={q(eye) * 1 + 0.001}>
					{/* the eye, seen through the hole: wet white, a pale grey-green iris, a tiny pupil (no blinking) */}
					<mesh geometry={G.circle(0.0098, 20)} material={mat('#dfe6e2', {flat: true})} />
					<mesh position={[0.0025 * look + 0.0006 * Math.sin(t * 2.3), -0.0006, 0.0003]} geometry={G.circle(0.0052, 20)} material={mat('#6f8a84', {flat: true})} />
					<mesh position={[0.0025 * look + 0.0006 * Math.sin(t * 2.3), -0.0006, 0.0006]} geometry={G.circle(0.0018, 14)} material={mat('#050505', {flat: true})} />
					<mesh position={[0.0015 * look - 0.0012, 0.0015, 0.0009]} geometry={G.circle(0.0011, 10)} material={mat('#ffffff', {flat: true})} />
				</group>
			) : null}
		</group>
	);
};
// a thin line of warm light under a door (the inside of the closet), width w
export const UnderDoorLight: React.FC<{p: V3; w: number; a: number}> = ({p, w, a}) =>
	a > 0.02 ? <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} geometry={G.plane(w, 0.05)} material={mat('#ffb45e', {flat: true, opacity: q(a * 0.85)})} /> : null;
// black lake water spreading over the floor (a glossy dark puddle)
export const Seep: React.FC<{p: V3; r: number; sx?: number; rotY?: number; col?: string}> = ({p, r, sx = 1, rotY = 0, col = '#0a1016'}) =>
	r > 0.01 ? <mesh position={[p[0], p[1] + 0.004, p[2]]} rotation={[-Math.PI / 2, 0, rotY]} scale={[sx, 1, 1]} geometry={G.circle(r, 32)} material={mat(col, {sheen: true})} /> : null;
// expanding rings on water (or on the floor that has turned to water)
export const Ripples: React.FC<{p: V3; t: number; n?: number; R?: number; a?: number}> = ({p, t, n = 4, R = 0.9, a = 1}) => (
	<group position={p}>
		{Array.from({length: n}, (_, i) => {
			const u = (t * 0.7 + i / n) % 1;
			const o = q(a * (1 - u) * 0.8, 8);
			if (o <= 0) return null;
			return <mesh key={i} position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.05 + u * R} geometry={G.torus(1, 0.03, Math.PI * 2, 40)} material={mat('#8fb0c8', {opacity: o})} />;
		})}
	</group>
);
// a splash: droplets thrown up and falling back (u = 0..1 over its life)
export const Splash: React.FC<{p: V3; u: number; n?: number; h?: number; spread?: number; ds?: number; cr?: number; col?: string}> = ({p, u, n = 26, h = 1.1, spread = 0.7, ds = 1, cr = 1, col = '#a9c6d8'}) => {
	if (u <= 0 || u >= 1) return null;
	const tt = u * 1.1;
	return (
		<group position={p}>
			{Array.from({length: n}, (_, i) => {
				const a = hash(i * 3.1) * Math.PI * 2;
				const v = (0.4 + hash(i * 7.7) * 0.6) * spread;
				const up = (0.6 + hash(i * 5.3) * 0.6) * h * 4.2;
				const y = up * tt - 4.9 * tt * tt;
				if (y < -0.02) return null;
				const s = (0.018 + hash(i * 1.3) * 0.025) * ds;
				return <Part key={i} g={G.sphere(s, 8)} c={col} p={[Math.cos(a) * v * tt * 2, y, Math.sin(a) * v * tt * 2]} s={[1, 1.5, 1]} ink={0.002} shadow={false} />;
			})}
			{/* the crown at the surface */}
			<mesh position={[0, 0.02, 0]} scale={[(0.4 + u * 1.2) * cr, Math.max(0.01, 0.35 * (1 - u)) * Math.sqrt(cr), (0.4 + u * 1.2) * cr]} geometry={G.cyl(0.22, 0.3, 0.3, 24)} material={mat('#9ab8cc', {opacity: q(0.7 * (1 - u), 8)})} />
		</group>
	);
};
// steam puffs rising (u = 0..1)
export const Steam: React.FC<{p: V3; u: number; n?: number}> = ({p, u, n = 12}) => {
	if (u <= 0 || u >= 1) return null;
	return (
		<group position={p}>
			{Array.from({length: n}, (_, i) => {
				const d = clamp01(u * 1.4 - hash(i) * 0.4);
				if (d <= 0) return null;
				const a = hash(i * 2.2) * Math.PI * 2;
				const r = 0.06 + d * 0.2 * hash(i * 4.4);
				const s = 0.04 + d * 0.1;
				return <mesh key={i} position={[Math.cos(a) * r, 0.05 + d * (0.45 + hash(i * 6.6) * 0.35), Math.sin(a) * r]} scale={[s, s * 1.4, s]} geometry={G.sphere(1, 12)} material={mat('#e8eef2', {opacity: q(0.24 * (1 - d) * Math.min(1, d * 4), 8)})} />;
			})}
		</group>
	);
};
// a struck match: a tiny bright flame
export const Match: React.FC<{p: V3; a: number}> = ({p, a}) =>
	a > 0.02 ? (
		<group position={p}>
			<Part g={G.cyl(0.0025, 0.0025, 0.05, 6)} c="#e8d8b0" p={[0, -0.02, 0]} r={[0, 0, 0.5]} ink={false} />
			<mesh position={[-0.012, 0.006, 0]} scale={[1, 1.6, 1]} geometry={G.sphere(0.009, 10)} material={mat('#ffd27a', {flat: true, emissive: 1, opacity: q(a)})} />
		</group>
	) : null;
export const dirOf = (a: V3, b: V3): V3 => {
	const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
	const l = lenv(d) || 1;
	return scalev(d, 1 / l);
};
export const _p2 = addv;
