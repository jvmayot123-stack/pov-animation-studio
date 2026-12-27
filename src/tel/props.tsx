import React from 'react';
import * as THREE from 'three';
import {Part} from '../sign/Kid';
import {G, mat} from '../sign/toon';
import {V3} from '../sign/kit';

// Pip's old hurricane lantern (the same one in the 1974 photo). Origin = the top of the wire bail,
// so it hangs straight down from the hand that holds it. `on` 0..1 dims the flame and the light.
export const LANTERN_TOP = 0.215;
export const Lantern: React.FC<{p: V3; on?: number; light?: boolean; sway?: number}> = ({p, on: on0 = 1, light = true, sway = 0}) => {
	const on = Math.round(on0 * 20) / 20; // quantised: the material cache stays bounded
	const metal = '#8e2b25';
	const dark = '#4a1814';
	const glow = on > 0.02;
	return (
		<group position={p} rotation={[sway * 0.6, 0, sway]}>
			<group position={[0, -LANTERN_TOP, 0]}>
				{/* base, fuel tank, glass globe with wire guards, chimney, cap and bail */}
				<Part g={G.cyl(0.042, 0.046, 0.022, 20)} c={dark} p={[0, 0.011, 0]} ink={0.004} />
				<Part g={G.cyl(0.038, 0.043, 0.032, 20)} c={metal} p={[0, 0.038, 0]} ink={0.004} sheen />
				<mesh position={[0, 0.098, 0]} scale={[1, 1.45, 1]} geometry={G.sphere(0.034, 20)} material={mat(glow ? '#ffe3a6' : '#c9c2b0', {emissive: glow ? 0.95 * on : 0, opacity: glow ? 1 : 0.7})} />
				<mesh position={[0, 0.09, 0]} geometry={G.cone(0.008, 0.026, 8)} material={mat('#fff1c8', {emissive: on})} />
				{[0, 1, 2, 3].map((i) => {
					const a = (i * Math.PI) / 2 + Math.PI / 4;
					return <Part key={i} g={G.capsule(0.0022, 0.1, 4)} c={dark} p={[Math.sin(a) * 0.041, 0.098, Math.cos(a) * 0.041]} ink={false} shadow={false} />;
				})}
				<Part g={G.cyl(0.024, 0.028, 0.022, 16)} c={metal} p={[0, 0.157, 0]} ink={0.004} sheen />
				<Part g={G.cone(0.04, 0.028, 18)} c={metal} p={[0, 0.182, 0]} ink={0.004} sheen />
				<Part g={G.torus(0.046, 0.0028, Math.PI, 16)} c="#3a3a40" p={[0, 0.17, 0]} ink={false} shadow={false} />
			</group>
			{light && glow ? <pointLight position={[0, -LANTERN_TOP + 0.1, 0]} color="#ffb35c" intensity={3.6 * on} distance={7} decay={2} /> : null}
		</group>
	);
};
export const _three = THREE;
