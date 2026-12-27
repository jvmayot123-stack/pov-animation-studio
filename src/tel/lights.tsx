import React from 'react';
import * as THREE from 'three';
import {CAB} from './cabin';
import {V3} from '../sign/kit';

// The cabin light rig. Cool blue moonlight fills everything (night is luminous ultramarine, never
// murky black), and warm practicals are the keys: Pip's lantern, the embers, phone flashlights, and
// the lamps when the power comes back. The number of lights never changes between frames (a change
// would recompile every shader mid-shot); unused lights just go to intensity 0.
export type Beam = {p: V3; at: V3; on: number};
export type RigProps = {
	flash?: number; // lightning 0..1
	power?: number; // 0 dark .. 1 lamps on
	lantern?: V3 | null; // where the lantern's flame is (world)
	lanternOn?: number;
	lanternK?: number; // brightness multiplier (Part 5: the lantern "grows")
	ember?: number;
	beams?: Beam[]; // up to two phone flashlights
	ext?: number; // 1 = the camera is outside: stronger moon
	day?: number; // 1 = daylight scene (the truck, Sam's front door)
		moonK?: number; // overall moon multiplier
		closet?: number; // 1 = the camera is shut inside the coat closet: only what is in there lights it
	screen?: V3 | null; // the lit phone screen nearest the lens: a faint cool glow up into its holder's face
		doorGlow?: number; // lantern light coming in under the closet door (and through the keyhole)
	dim?: number; // a true blackout (Part 4's phone video): moon, sky fill and window light nearly gone
	screenK?: number; // a stronger phone-screen glow (the phone lying face up on the boards)
	head?: Beam | null; // Part 6: Uncle Ray's truck headlights, from outside
};
const q = (v: number, n = 40) => Math.round(v * n) / n;
const Spot: React.FC<{b?: Beam; color: string}> = ({b, color}) => {
	const on = b ? q(b.on, 400) : 0;
	const p = b?.p ?? [0, -50, 0];
		const at = b?.at ?? [0, -51, 0];
	// up close a torch would burn a face to white: ease it down when the thing it points at is near
	const dd = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]);
	const near = Math.min(1, Math.max(0.22, (dd / 2.0) ** 2));
	return (
		<spotLight
			ref={(l) => {
				if (l) {
					l.target.position.set(at[0], at[1], at[2]);
					l.target.updateMatrixWorld();
				}
			}}
			position={p}
			color={color}
			intensity={1.6 * on * q(near, 20)}
			angle={0.48}
			penumbra={0.7}
			distance={9}
			decay={2}
		/>
	);
};
export const TelLights: React.FC<RigProps> = ({flash = 0, power = 0, lantern = null, lanternOn = 1, lanternK = 1, ember = 1, beams = [], ext = 0, day = 0, moonK = 1, closet = 0, doorGlow = 0, screen = null, dim = 0, screenK = 1, head = null}) => {
	const f = q(flash);
	const pw = q(power, 20);
		const night = 1 - day;
	const cl = q(closet, 20);
				const amb = (1 - 0.62 * cl) * (1 - 0.8 * q(dim, 20));
		const moon = (0.9 + 0.9 * ext) * moonK * night * (1 - 0.7 * q(dim, 20));
	const lp: V3 = lantern ?? [0, -50, 0];
	const lOn = lantern ? q(lanternOn * lanternK) : 0;
	const fz = (CAB.fire.z[0] + CAB.fire.z[1]) / 2;
	return (
		<>
			{/* cool fill: the blue of a moonlit room (shadows go ultramarine, not grey) */}
			<ambientLight color={day ? '#c9d6ec' : '#3d5290'} intensity={(night * (0.34 + 0.35 * pw) + day * 0.9) * amb} />
			<hemisphereLight args={[day ? '#bcd4f4' : '#6d8ed8', day ? '#6a5a40' : '#3a2a22', (night * (0.44 + 0.3 * pw) + day * 1.3) * amb]} />
			{/* the moon (and the lightning) over the lake, north; it reaches inside through the windows */}
			<directionalLight
				ref={(l) => {
					if (l) {
						l.target.position.set(1, 0, 0);
						l.target.updateMatrixWorld();
						l.shadow.camera.updateProjectionMatrix();
					}
				}}
				position={day ? [-8, 14, 6] : [4, 9, -12]}
				color={day ? '#fff1d8' : f > 0.05 ? '#e4eeff' : '#9db8f2'}
				intensity={day * 2.6 + moon + night * 6 * f}
				castShadow
				shadow-mapSize={[2048, 2048]}
				shadow-camera-left={-12}
				shadow-camera-right={12}
				shadow-camera-top={12}
				shadow-camera-bottom={-12}
				shadow-camera-far={48}
				shadow-bias={-0.0005}
				shadow-normalBias={0.03}
			/>
			{/* blue spill just inside the lake window and the west window: a cool rim on the kids */}
			<pointLight position={[-0.4, 1.7, CAB.Z0 + 0.5]} color="#7d9be6" intensity={night * (8 + 18 * f) * (1 - 0.75 * q(dim, 20))} distance={7.5} decay={2} />
			<pointLight position={[CAB.X0 + 0.5, 1.6, 1.3]} color="#7d9be6" intensity={night * (3.5 + 9 * f) * (1 - 0.75 * q(dim, 20))} distance={5} decay={2} />
			{/* hallway and bathroom: moonlight from the little bathroom window, so they read */}
			<pointLight position={[5.0, 2.2, 0.7]} color="#86a0e0" intensity={night * (2.6 + 6 * f) + pw * 3} distance={5.5} decay={2} />
			<pointLight position={[8.1, 1.9, 1.55]} color="#8ea8e8" intensity={night * (3.4 + 10 * f) + pw * 3} distance={5} decay={2} />
			{/* inside the coat closet: a faint fill so the POV through the keyhole isn't pitch black */}
						<pointLight position={[2.1, 2.1, 3.3]} color="#6f86c8" intensity={night * (0.9 + 0.2 * cl)} distance={2.6} decay={2} />
			{/* the lantern's light under the closet door, seen from inside */}
			<pointLight position={[2.1, 0.02, CAB.Z1 + 0.38]} color="#ffb45e" intensity={q(doorGlow) * cl * 0.08} distance={0.9} decay={2} />
			{/* the embers in the fireplace */}
			<pointLight position={[CAB.X0 + 0.5, 0.35, fz]} color="#ff6a2a" intensity={night * 1.8 * ember * (1 - cl)} distance={5} decay={2} />
			{/* Pip's lantern: the warm key of the whole film */}
			<pointLight position={lp} color="#ffb45e" intensity={3.0 * lOn * (1 - cl)} distance={9} decay={1.25} />
			{/* the ceiling lamp when the power comes back */}
			<pointLight position={[-0.2, CAB.H - 0.7, -0.3]} color="#ffe2b0" intensity={pw * 10} distance={12} decay={2} />
						{/* a phone screen's glow on the face of whoever holds it (always present, so the light count never changes) */}
			<pointLight position={screen ?? [0, -60, 0]} color="#b4cdf0" intensity={screen ? 0.32 * screenK : 0} distance={0.9 * Math.sqrt(screenK)} decay={2} />
			{/* two phone flashlights */}
			<Spot b={beams[0]} color="#eef4ff" />
			<Spot b={beams[1]} color="#eef4ff" />
			{/* the truck's headlights (always present, so the light count never changes) */}
			<spotLight
				ref={(l) => {
					if (l) {
						const at = head?.at ?? [0, -61, 0];
						l.target.position.set(at[0], at[1], at[2]);
						l.target.updateMatrixWorld();
					}
				}}
				position={head?.p ?? [0, -60, 0]}
				color="#fff1d2"
				intensity={head ? 55 * q(head.on, 40) : 0}
				angle={0.32}
				penumbra={0.55}
				distance={30}
				decay={2}
			/>
		</>
	);
};
export const _t = THREE;
