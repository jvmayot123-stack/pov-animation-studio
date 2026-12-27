import React from 'react';
import {getInputProps} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {Kid, HeroCtx, gripWorld, handPoint, handQuat, Part} from '../sign/Kid';
import {TORCH_KID, TORCH_GRIP, phoneLocal} from './hold';
import {V3, v, nz, clamp01, addv, scalev, rotY} from '../sign/kit';
import {Lens} from '../sign/post';
import {Rain} from '../sign/street';
import {INK_FOCAL, INK_RES, G} from '../sign/toon';
import {Cabin, CAB} from './cabin';
import {Lantern} from './props';
import {TelLights, Beam} from './lights';
import {Phone, Torch, Keyhole, UnderDoorLight, Seep, Match, SmallHand, dirOf} from './props2';
import {frameAt, Frame} from './blocking';
import {cameraAt, setShots} from './camera';
import {Act, resolveTgt} from './rig';
import {KEYHOLE} from './stage';
import {T} from './plan';
import {SHOTS1} from './shots1';
import {SHOTS2} from './shots2';
import {SHOTS3} from './shots3';

setShots([...SHOTS1, ...SHOTS2, ...SHOTS3]);

// =====================================================================
// One frame of the film: the set, the cast, props in their hands, the light, the lens.
// =====================================================================
const PHONE_KIDS = ['TESSA', 'SAM', 'JADA', 'MILO', 'BEN'];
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
		out.push({who: key, p, q, lens, dir, on: f.n('phone.' + key), torch, dead: key === 'BEN', aimD: spec.at ? Math.hypot(tg[0] - lens[0], tg[1] - lens[1], tg[2] - lens[2]) : 3});
	}
	return out;
};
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
	const camIn = inside(c.pos);
	// props in hands, and which two lights actually light the room
	const held = heldLights(f);
	const beams: Beam[] = held
		.filter((h) => h.on > 0.05 && !h.dead)
		.slice(0, 2)
		.map((h) => ({p: addv(h.lens, scalev(h.dir, 0.01)), at: addv(h.lens, scalev(h.dir, 3)), on: h.on * Math.min(1, Math.max(0.22, (h.aimD / 2.1) ** 2))}));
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
				closetSeep={f.n('seep')}
				closetHand={f.n('wetHand')}
				keyEye={f.n('keyEye')}
				winGlow={L.on}
			/>
			<HeroCtx.Provider value>
				{f.acts.filter((a) => !(c!.pov && a.key === 'SAM')).map(drawKid)}
				<Lantern p={L.p} on={L.on} light={false} sway={L.sway} />
				{held.filter((h) => !(c!.pov && h.who === 'SAM')).map((h) => (h.torch ? <Torch key={h.who} p={h.p} dir={h.dir} quat={h.q} on={h.on} /> : <Phone key={h.who} p={h.p} dir={h.dir} quat={h.q} light={h.on} dead={h.dead} screen={0.7} />))}
				{matchP ? <Match p={matchP} a={match} /> : null}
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
			{seep > 0.01 ? <Seep p={[2.1, 0, CAB.Z1 + 0.25]} r={0.42 * clamp01(seep)} sx={1.5} /> : null}
			{!camIn ? <Rain cam={c.pos} rt={t} frozen={false} amt={0.9} minDist={0.6} /> : null}
			<Lens k={c.pov ? 0.1 : 0.06} vig={0.34 + 0.2 * f.fear} sat={1.14} lift={0.05} exposure={1.1} contrast={0.32} vigColor="#0e1428" shadowTint="#1c3a8a" shadowK={0.045 * (1 - 0.5 * dark)} danger={f.n('danger') * 0.5} />
		</>
	);
};
export const telDebug = (t: number) => {
	const f = frameAt(t);
	return {f, cam: cameraAt(f)};
};
