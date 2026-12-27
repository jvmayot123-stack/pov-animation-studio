import React from 'react';
import {getInputProps} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Kid, HeroCtx, gripWorld, handPoint, handQuat, Part} from '../sign/Kid';
import {TORCH_KID, TORCH_GRIP, phoneLocal} from './hold';
import {V3, v, nz, clamp01, addv, scalev, rotY} from '../sign/kit';
import {Lens} from '../sign/post';
import {Rain} from '../sign/street';
import {INK_FOCAL, INK_RES, G, mat} from '../sign/toon';
import {Cabin, CAB} from './cabin';
import {Lantern} from './props';
import {TelLights, Beam} from './lights';
import {Phone, Torch, Keyhole, UnderDoorLight, Seep, Match, SmallHand, Ripples, dirOf} from './props2';
import {frameAt, Frame} from './blocking';
import {cameraAt, setShots} from './camera';
import {Act, resolveTgt} from './rig';
import {KEYHOLE} from './stage';
import {T} from './plan';
import {SHOTS1} from './shots1';
import {SHOTS2} from './shots2';
import {SHOTS3} from './shots3';
import {SHOTS4} from './shots4';
import {MILO_PHONE_AT, MILO_RING, SEEP_AT} from './b4';

setShots([...SHOTS1, ...SHOTS2, ...SHOTS3, ...SHOTS4]);

// =====================================================================
// One frame of the film: the set, the cast, props in their hands, the light, the lens.
// =====================================================================
const PHONE_KIDS = ['TESSA', 'SAM', 'JADA', 'MILO', 'BEN'];
const MILO_DROP = T('w:M14:ahhhhh') + 0.6;
// the boards round Milo turn to black lake water (Part 4): a spreading pool with slow rings
const FloorWater: React.FC<{v: number; t: number}> = ({v, t}) => {
	if (v < 0.01) return null;
	const c = MILO_RING;
	return (
		<group position={[c[0], 0.006, c[2]]}>
			<mesh rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + 0.8 * v} geometry={G.circle(0.62, 32)} material={mat('#04080b', {sheen: true})} />
			{[0, 1, 2].map((i) => {
				const u = (t * 0.6 + i / 3) % 1;
				return <mesh key={i} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={(0.1 + 0.5 * u) * v} geometry={G.torus(1, 0.02, Math.PI * 2, 32)} material={mat('#2a3a46', {opacity: Math.round(8 * 0.6 * (1 - u)) / 8})} />;
			})}
		</group>
	);
};
type Held = {who: string; p: V3; q: THREE.Quaternion; lens: V3; dir: V3; on: number; torch: boolean; dead: boolean; aimD: number};
const heldLights = (f: Frame): Held[] => {
	const out: Held[] = [];
	for (const key of PHONE_KIDS) {
		const a = f.ctx.acts.get(key);
		if (!a || a.hide) continue;
		const spec = a.armR;
		if (!spec || spec.k !== 'phone') continue;
				// the prop sits where the hand really is, turned with it (never aimed on its own)
		const hq = handQuat(a.look, a.pose, -1);
		const torch = key === TORCH_KID;
		let p: V3;
		let q: THREE.Quaternion;
		let lens: V3;
		let dir: V3;
		if (torch) {
			const g = gripWorld(a.look, a.pos, a.pose, -1, a.scale);
						// beam out of the thumb side (hand +z); the torch's own -z is its beam, so turn it round
			const z = new THREE.Vector3(0, 0, 1).applyQuaternion(hq);
			dir = [z.x, z.y, z.z];
			p = addv(g, scalev(dir, TORCH_GRIP));
			q = hq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
			lens = addv(p, scalev(dir, 0.115));
		} else {
			const pl = phoneLocal(a.look, a.pose, -1, a.scale);
			p = handPoint(a.look, a.pos, a.pose, -1, pl.c, a.scale);
			q = hq.clone().multiply(pl.q);
			const b = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
			dir = [b.x, b.y, b.z];
			const fl = new THREE.Vector3(0.018, 0.05, -0.006).applyQuaternion(q);
			lens = addv(p, [fl.x, fl.y, fl.z]);
		}
		const tg = spec.at ? resolveTgt(f.ctx, spec.at, lens) : addv(lens, scalev(dir, 3));
		out.push({who: key, p, q, lens, dir, on: f.n('phone.' + key), torch, dead: key === 'BEN' && f.n('benLive') < 0.5, aimD: spec.at ? Math.hypot(tg[0] - lens[0], tg[1] - lens[1], tg[2] - lens[2]) : 3});
	}
	return out;
};
// (the slot just west of the closet counts: the camera looks in there through the cut-away wall)
const westOfCloset = (p: V3) => p[0] > 0.5 && p[0] < CAB.closet.x[0] - 0.02 && p[2] > CAB.Z1 + 0.05 && p[2] < CAB.closet.z[1] + 0.05;
const inCloset = (p: V3) => westOfCloset(p) || p[0] > CAB.closet.x[0] - 0.02 && p[0] < CAB.closet.x[1] + 0.02 && p[2] > CAB.Z1 + 0.05 && p[2] < CAB.closet.z[1] + 0.05;
// a beam's soft cone reads as a solid pale lampshade when the lens is in or right beside it: fade it out there
const coneK = (h: Held, cam: V3) => {
	const L = h.torch ? 2.6 : 2.2;
	const w = subv3(cam, h.lens);
	const u = Math.max(0, Math.min(L, w[0] * h.dir[0] + w[1] * h.dir[1] + w[2] * h.dir[2]));
	const off = Math.sqrt(Math.max(0, dist2(cam, h.lens) - u * u));
	const rad = 0.08 + (u / L) * (h.torch ? 0.55 : 0.5); // the cone's radius at that depth
	const k = clamp01((off - rad - 0.15) / 0.6) * clamp01((Math.sqrt(dist2(cam, h.lens)) - 0.6) / 0.8);
	return Math.round(k * 10) / 10;
};
const subv3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dist2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const inside = (p: V3) => (p[0] > CAB.X0 - 0.2 && p[0] < CAB.X1 + 0.2 && p[2] > CAB.Z0 - 0.2 && p[2] < CAB.Z1 + 0.2) || (p[0] > CAB.X1 && p[0] < 9.6 && p[2] > -0.75 && p[2] < 2.15) || (p[0] > 1.5 && p[0] < 2.7 && p[2] > CAB.Z1 && p[2] < 3.8);

// behind the couch back, west half (where the wet handprint is left on the cushion)
const GHOST: V3 = [-0.55, 1.24, 1.84];
const JOLTS: [number, number, number][] = [
	[T('#co_door') + 0.05, 0.012, 0.5],
	[T('#door_shut') - 0.02, 0.008, 0.35],
	[T('#pip_flash') + 0.05, 0.01, 0.4],
	[T('#blowout') + 0.08, 0.016, 0.5],
];
export const TelScene: React.FC<{t: number}> = ({t}) => {
	const {camera, size} = useThree();
	const cam3 = camera as THREE.PerspectiveCamera;
	const f = frameAt(t);
	let c = cameraAt(f);
	const dbg = (getInputProps() as {cam?: string}).cam;
	if (dbg) {
		const n = dbg.split(',').map(Number);
		c = {pos: [n[0], n[1], n[2]], tgt: [n[3], n[4], n[5]], fov: n[6] ?? 50, idx: 0, pov: false};
	}
	if (!c || f.scene === 'black') return <color attach="background" args={['#000000']} />;
	const pos = v(c.pos);
	const tgt = v(c.tgt);
	let sh = 0;
	let shy = 0;
	for (const [at, amp, dur] of JOLTS) {
		const d = t - at;
		if (d > 0 && d < dur) {
			const e = (1 - d / dur) ** 1.5;
			sh += Math.sin(d * 31) * amp * e;
			shy += Math.sin(d * 25 + 1.3) * amp * 0.6 * e;
		}
	}
	pos.x += sh;
	tgt.x += sh * 1.5;
	pos.y += shy;
	tgt.y += shy * 1.5;
	cam3.position.copy(pos);
	cam3.up.set(0, 1, 0);
	cam3.lookAt(tgt);
	if (c.roll) cam3.rotateZ(c.roll);
	cam3.fov = c.fov;
	cam3.near = 0.02;
	cam3.far = 160;
	cam3.updateProjectionMatrix();
	cam3.updateMatrixWorld();
	INK_FOCAL.value = size.height / (2 * Math.tan((c.fov * Math.PI) / 360));
	INK_RES.value.set(size.width, size.height);
		const camIn = inside(c.pos) || westOfCloset(c.pos);
	// props in hands, and which two lights actually light the room
		const held = heldLights(f);
	// shut in the coat closet, the camera sees only what lights the closet (and from outside, a light shut in
	// there lights nothing); the two beams nearest the camera are the ones that light
	const closetShut = 1 - clamp01(f.n('door.closet') / 0.3);
	const camCloset = inCloset(c.pos);
	const closetK = camCloset ? closetShut : 0;
	const beams: Beam[] = held
		.filter((h) => h.on > 0.05 && !h.dead && (closetShut < 0.5 || inCloset(h.lens) === camCloset))
		.sort((a, b) => dist2(a.lens, c!.pos) - dist2(b.lens, c!.pos))
		.slice(0, 2)
		.map((h) => ({p: addv(h.lens, scalev(h.dir, 0.01)), at: addv(h.lens, scalev(h.dir, 3)), on: h.on * Math.min(1, Math.max(0.22, (h.aimD / 2.1) ** 2))}));
		// the lit phone (not the torch) nearest the lens: its screen faces its holder, so the glow sits just behind it
	const scr = held
		.filter((h) => !h.torch && !h.dead && h.on > 0.05 && !(c!.pov && h.who === 'SAM') && (closetShut < 0.5 || inCloset(h.lens) === camCloset))
		.sort((a, b) => dist2(a.p, c!.pos) - dist2(b.p, c!.pos))[0];
	const screenGlow: V3 | null = scr && dist2(scr.p, c.pos) < 9 ? addv(scr.p, scalev(scr.dir, -0.1)) : null;
	const L = f.lantern;
	const dark = f.n('dark');
	const match = f.n('match');
	const pip = f.ctx.acts.get('PIP');
	const matchP: V3 | null = match > 0.02 && pip ? gripWorld(pip.look, pip.pos, pip.pose, 1, pip.scale) : null;
	const keyGlow = f.n('keyGlow');
	const eye = f.n('eye');
	const seep = f.n('seep');
		const noHands = f.n('noHands') > 0.5;
	const drawKid = (a: Act) => <Kid key={a.key} look={noHands && a.key === 'PIP' ? {...a.look, noHands: true} : a.look} pose={a.pose} position={a.pos} scale={a.scale} />;
	// Part 3: a 4th small pale hand raised from behind the couch (rises out of hiding, sinks back down)
	const gh = f.n('ghostHand');
	return (
		<>
			<color attach="background" args={[camIn ? '#05070c' : '#1a2850']} />
			<fog attach="fog" args={camIn ? ['#0a0f1c', 22, 95] : ['#1e2e56', 22, 110]} />
			<TelLights
				flash={f.flash}
				power={f.n('power')}
				lantern={L.on > 0.01 || match > 0.02 ? L.light : null}
				lanternOn={Math.max(L.on, match * 0.3)}
				lanternK={L.k}
				beams={beams}
				ext={camIn ? 0 : 1}
								moonK={1 - 0.72 * dark}
								closet={closetK}
				doorGlow={f.n('keyGlow')}
				screen={screenGlow}
			/>
			<Cabin
				t={t}
				flash={f.flash}
				power={f.n('power')}
				ember={1 - 0.6 * dark}
				doors={{front: f.n('door.front'), back: f.n('door.back'), closet: f.n('door.closet'), bath: f.n('door.bath', 1.25), bed1: f.n('door.bed1'), bed2: f.n('door.bed2')}}
				frontShake={f.n('frontShake')}
				westOpen={f.n('westOpen')}
				winHand={f.n('winHand')}
				prints={f.n('prints')}
								puddle={f.n('puddle')}
				printsOut={f.n('printsOut')}
				handprint={f.n('handprint')}
				tubWater={f.n('tubWater')}
								tubBubble={f.n('tubBubble')}
																closetShake={f.n('closetShake')}
				closetCut={westOfCloset(c.pos)}
				closetHand={f.n('wetHand')}
				
				winGlow={L.on}
			/>
			<HeroCtx.Provider value>
				{f.acts.filter((a) => !(c!.pov && a.key === 'SAM')).map(drawKid)}
				<Lantern p={L.p} on={L.on} light={false} sway={L.sway} />
				{held.filter((h) => !(c!.pov && h.who === 'SAM')).map((h) => (h.torch ? <Torch key={h.who} p={h.p} dir={h.dir} quat={h.q} on={h.on} cone={coneK(h, c!.pos)} /> : <Phone key={h.who} p={h.p} dir={h.dir} quat={h.q} light={h.on} dead={h.dead} screen={0.7} cone={coneK(h, c!.pos)} />))}
								{matchP ? <Match p={matchP} a={match} /> : null}
				{/* Milo's phone where he went under: face up on the boards, still recording */}
				{f.n('miloPhone') > 0.5 ? (
					<group position={[MILO_PHONE_AT[0], MILO_PHONE_AT[1], MILO_PHONE_AT[2]]} rotation={[0, 2.2 + 2.6 * (1 - Math.exp(-Math.max(0, t - MILO_DROP) / 0.7)), 0]}>
						<group rotation={[-Math.PI / 2, 0, 0]}>
							<Phone p={[0, 0, 0]} dir={[0, 0, 1]} quat={new THREE.Quaternion()} light={0} screen={0.95} />
						</group>
					</group>
				) : null}
				<FloorWater v={f.n('floorWater')} t={t} />
			</HeroCtx.Provider>
						{gh > 0.01 ? (
				<group position={[GHOST[0], GHOST[1] - 0.5 * (1 - gh), GHOST[2]]} rotation={[-0.12, 0, 0.06]}>
					<SmallHand p={[0, 0, 0]} rot={[-Math.PI / 2, Math.PI, 0]} s={1.15} curl={0.08} />
					<Part g={G.capsule(0.019, 0.5, 8)} c="#b9c9cf" p={[0, -0.28, 0.004]} ink={0.003} />
				</group>
			) : null}
			{keyGlow > 0.01 || eye > 0.01 ? (
				<group position={[KEYHOLE[0], KEYHOLE[1], KEYHOLE[2] + 0.006]}>
					<Keyhole glow={keyGlow} eye={eye} look={nz(t * 0.4, 3) * 0.6} t={t} />
				</group>
			) : null}
			{keyGlow > 0.01 ? <UnderDoorLight p={[2.1, 0.004, CAB.Z1 + 0.07]} w={0.78} a={keyGlow} /> : null}
			{seep > 0.01
				? // black water up between the closet boards: from the front-left corner toward Sam's feet (it stays inside the walls)
				  ([
						[SEEP_AT[0], SEEP_AT[2], 0.15, 0],
						[SEEP_AT[0] + 0.14, SEEP_AT[2] + 0.1, 0.22, 0.25],
						[SEEP_AT[0] + 0.34, SEEP_AT[2] + 0.16, 0.25, 0.5],
					] as [number, number, number, number][]).map(([x, z, r, d], i) => {
						const u = clamp01((seep - d) / 0.5);
												const rr = r * (1 - (1 - u) ** 2);
						return u > 0.01 ? (
							<group key={'sp' + i}>
								<Seep p={[x, 0.001 * i, z]} r={rr} sx={1.1} col="#102330" />
								<mesh position={[x, 0.004 + 0.001 * i, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[rr * 1.1, rr, rr * 0.25]} geometry={G.torus(1, 0.018, Math.PI * 2, 40)} material={mat('#4f6f86', {opacity: 0.6})} />
							</group>
						) : null;
					})
				: null}
			{seep > 0.05 ? <Ripples p={[SEEP_AT[0] + 0.1, 0.004, SEEP_AT[2] + 0.06]} t={t} n={2} R={0.14} a={clamp01(seep * 1.5) * 0.6} /> : null}
			{!camIn ? <Rain cam={c.pos} rt={t} frozen={false} amt={0.9} minDist={0.6} /> : null}
			<Lens k={c.pov ? 0.1 : 0.06} vig={0.34 + 0.2 * f.fear} sat={1.14} lift={0.05} exposure={1.1} contrast={0.32} vigColor="#0e1428" shadowTint="#1c3a8a" shadowK={0.045 * (1 - 0.5 * dark)} danger={f.n('danger') * 0.5} />
		</>
	);
};
export const telDebug = (t: number) => {
	const f = frameAt(t);
	return {f, cam: cameraAt(f)};
};
