import {withPov} from './povpass';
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
import {Phone, Torch, Keyhole, UnderDoorLight, Seep, Match, SmallHand, Ripples, Splash, Steam, dirOf} from './props2';
import {RoomWater, Puddle, HallPrints, GasCan, Drips} from './p6props';
import {HouseSet} from './house';
import {C6_S, C6_T, C6_J, C6_B, C6_P, FB, tHand, tSplashL, tOutM, MILO_TUB} from './b6';
import {SHOTS6} from './shots6';
import {frameAt, Frame} from './blocking';
import {cameraAt, setShots, CamOut} from './camera';
import {Act, resolveTgt} from './rig';
import {KEYHOLE} from './stage';
import {T} from './plan';
import {SHOTS1} from './shots1';
import {SHOTS2} from './shots2';
import {SHOTS3} from './shots3';
import {SHOTS4} from './shots4';
import {SHOTS5} from './shots5';
import {TruckSet} from './truck';
import {MILO_PHONE_AT, MILO_RING, SEEP_AT} from './b4';

setShots(withPov([...SHOTS1, ...SHOTS2, ...SHOTS3, ...SHOTS4, ...SHOTS5, ...SHOTS6]));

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
				<group position={[c[0], 0.013, c[2]]}>
			<mesh rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + 0.8 * v} geometry={G.circle(0.62, 32)} material={mat('#04080b')} />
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
		out.push({who: key, p, q, lens, dir, on: f.n('phone.' + key), torch, dead: (key === 'BEN' && f.n('benLive') < 0.5) || f.n('dead.' + key) > 0.5, aimD: spec.at ? Math.hypot(tg[0] - lens[0], tg[1] - lens[1], tg[2] - lens[2]) : 3});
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
// Part 4: Milo's phone video. Played back, the scene runs again from the moment in the dark (the same lines, the
// same seconds), seen through his phone's lens: hand-held, his flashlight the only light. Then (matching the sound)
// he screams and sinks, SPLASH, the phone drops and spins on the boards, looks up at Pip... and a small wet hand
// reaches for the lens.
export const VID_S = T('#video');
export const VID_E = T('#video_splash e');
const VID_OFF = T('M14@vid') - T('M14');
const W14 = (w: string) => T(`w:M14:${w}`);
const VID_HOLD = W14('ahhhhh') - 0.1; // story state held while he screams
const VID_GONE = W14('ahhhhh') + 0.64; // story state once he's gone (lantern still out)
export const V_SPLASH = T('#video_splash') + 0.9;
const V_FALL = V_SPLASH + 0.25;
const V_LAND = V_FALL + 0.33;
export const V_HAND = T('#video_splash') + 2.35;
export const V_GLITCH = T('#video_splash') + 3.0;
const VID_FOV = 64;
const ss = (a: number, b: number, x: number) => {
	const u = clamp01((x - a) / (b - a));
	return u * u * (3 - 2 * u);
};
const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const norm3 = (a: V3): V3 => {
	const l = Math.hypot(a[0], a[1], a[2]) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
const vidStateT = (tIn: number) => (tIn >= V_SPLASH ? VID_GONE : Math.min(tIn - VID_OFF, VID_HOLD));
// where the phone ends up looking once it stops spinning: up at Pip
const pipFromPhone = (f: Frame) => {
	const p = f.ctx.acts.get('PIP');
	return p ? Math.atan2(p.pos[0] - MILO_PHONE_AT[0], p.pos[2] - MILO_PHONE_AT[2]) : 2.4;
};
const phoneCam = (f: Frame, held: Held[], tIn: number): CamOut => {
	const tv = tIn - VID_OFF; // live story time (the scene itself is held once he screams)
	const scream = ss(W14('ahhhhh') - 0.15, W14('ahhhhh') + 0.15, tv);
	if (tIn < V_SPLASH) {
		const m = held.find((h) => h.who === 'MILO');
		const milo = f.ctx.acts.get('MILO');
						// just ahead of his fingers, a touch to his right (the phone is in his right hand: his left arm stays out of the lens)
				const rt = milo ? rotY([-0.1, 0.04, 0], milo.pose.rotY ?? 0) : [0, 0, 0];
		const lens: V3 = m ? addv(addv(m.lens, scalev(m.dir, 0.07)), rt as V3) : milo ? addv(milo.pos, [0, 0.9, 0]) : [MILO_RING[0], 0.9, MILO_RING[2]];
		// aim: Pip's face, then down to her hand on his, then the boards going to water under him
		const face = resolveTgt(f.ctx, 'PIP');
		const hands = resolveTgt(f.ctx, 'PIP.hand');
		const fw = milo ? rotY([0, 0, 0.32], milo.pose.rotY ?? 0) : [0, 0, 0.3];
		const floor: V3 = [(milo?.pos[0] ?? MILO_RING[0]) + fw[0], 0, (milo?.pos[2] ?? MILO_RING[2]) + fw[2]];
		let aim = lerp3(face, hands, ss(W14('hand') - 0.35, W14('hand') + 0.25, tv));
		aim = lerp3(aim, floor, ss(W14('cold') + 0.05, W14('cold') + 0.6, tv));
				// screaming: the picture swings up off the black water to Pip standing over him, and back
		aim = lerp3(aim, [floor[0] * 0.5 + face[0] * 0.5, 0.35, floor[2] * 0.5 + face[2] * 0.5], scream);
				const k = 1 + 4 * scream; // hand-held, then thrashing (big but smooth: no frame-to-frame jumps)
		const w = (s1: number, s2: number, a: number) => nz(tIn * s1 * (1 + 0.35 * scream), s2) * a * k;
		// he sinks as he screams: the lens drops toward the water
		const sink = 0.25 * ss(W14('ahhhhh'), V_SPLASH - VID_OFF, tv);
		let p: V3 = [lens[0] + w(1.7, 1.1, 0.006), lens[1] - sink + w(2.1, 2.3, 0.005), lens[2] + w(1.5, 3.7, 0.006)];
		// never inside (or right up against) Pip's head
		const off: V3 = [p[0] - face[0], p[1] - face[1], p[2] - face[2]];
		const od = Math.hypot(off[0], off[1], off[2]);
		if (od < 0.4) p = addv(face, scalev(off, 0.4 / Math.max(od, 1e-3)));
		const d = norm3([aim[0] - p[0], aim[1] - p[1], aim[2] - p[2]]);
		return {
			pos: p,
			tgt: [p[0] + d[0] * 2 + w(1.3, 4.9, 0.06), p[1] + d[1] * 2 + w(1.6, 5.3, 0.05), p[2] + d[2] * 2 + w(1.2, 6.1, 0.06)],
			fov: VID_FOV,
			roll: w(0.9, 7.3, 0.035),
			idx: -1,
			pov: false,
		};
	}
	// SPLASH: the phone drops out of his hand, tumbling, and spins on the boards
	const end = pipFromPhone(f);
	const g = Math.max(0, tIn - V_FALL);
	const y = tIn < V_LAND ? Math.max(0.035, 0.6 - 4.9 * g * g) : 0.035 + Math.max(0, Math.sin((tIn - V_LAND) * 18) * 0.02 * Math.exp(-(tIn - V_LAND) * 9));
	const base: V3 = [MILO_PHONE_AT[0], y, MILO_PHONE_AT[2]];
	let dir: V3;
	let roll = 0;
	if (tIn < V_LAND) {
		const a = end - 6 + g * 11;
		const b = -0.6 + g * 7;
		dir = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
		roll = g * 5;
	} else {
		const v2 = tIn - V_LAND;
		const a = end - 5.2 * Math.exp(-2.3 * v2); // spinning, slowing to a stop facing Pip
		const b = 1.12 + 0.05 * Math.exp(-3 * v2) * Math.sin(v2 * 20);
		dir = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
	}
	return {pos: base, tgt: addv(base, scalev(norm3(dir), 2)), fov: VID_FOV, roll, idx: -1, pov: false};
};
// the small wet hand reaching down for the lens out of the dark (palm to the lens, fingers down the frame, the arm
// running back up and away into the black ceiling and out of frame)
const LensHand: React.FC<{c: CamOut; tIn: number}> = ({c, tIn}) => {
	const u = ss(V_HAND, V_GLITCH - 0.05, tIn);
	if (tIn < V_HAND) return null;
	const d = norm3([c.tgt[0] - c.pos[0], c.tgt[1] - c.pos[1], c.tgt[2] - c.pos[2]]);
	const dot = d[1];
	const up = norm3([-d[0] * dot, 1 - d[1] * dot, -d[2] * dot]);
			const dist = 0.55 - 0.33 * u;
	const p: V3 = [c.pos[0] + d[0] * dist + up[0] * 0.09 * (1 - u), c.pos[1] + d[1] * dist + up[1] * 0.09 * (1 - u), c.pos[2] + d[2] * dist + up[2] * 0.09 * (1 - u)];
		const dn: V3 = [-up[0], -up[1], -up[2]];
	const x = norm3([d[1] * dn[2] - d[2] * dn[1], d[2] * dn[0] - d[0] * dn[2], d[0] * dn[1] - d[1] * dn[0]]);
	const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(x), v(d), v(dn)));
	return (
		<group position={p} quaternion={q}>
									<SmallHand p={[0, 0, -0.03]} s={1.2} curl={0.12 + 0.25 * (1 - u)} col="#56707a" drips={false} />
			{/* the thin wet forearm, reaching down out of the dark (never a floating hand) */}
			<group position={[0, 0, -0.05]} rotation={[Math.atan2(0.75, 0.66), 0, 0]}>
				<Part g={G.capsule(0.019, 0.9, 8)} c="#56707a" p={[0, 0, -0.45]} r={[Math.PI / 2, 0, 0]} ink={0.003} />
			</group>
		</group>
	);
};
export const TelScene: React.FC<{t: number}> = ({t: tIn}) => {
	const {camera, size} = useThree();
	const cam3 = camera as THREE.PerspectiveCamera;
		const vid = tIn >= VID_S && tIn < VID_E;
	const t = vid ? tIn - VID_OFF : tIn; // animation time (in the video, the replayed moment)
	const f = frameAt(vid ? vidStateT(tIn) : t);
	const held = heldLights(f);
	let c = vid ? phoneCam(f, held, tIn) : cameraAt(f);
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
	// shut in the coat closet, the camera sees only what lights the closet (and from outside, a light shut in
	// there lights nothing); the two beams nearest the camera are the ones that light
	const closetShut = 1 - clamp01(f.n('door.closet') / 0.3);
	const camCloset = inCloset(c.pos);
	const closetK = camCloset ? closetShut : 0;
	const beams: Beam[] = held
		.filter((h) => h.on > 0.05 && !h.dead && (closetShut < 0.5 || inCloset(h.lens) === camCloset))
		.sort((a, b) => dist2(a.lens, c!.pos) - dist2(b.lens, c!.pos))
		.slice(0, 2)
				.map((h) => ({p: addv(h.lens, scalev(h.dir, 0.01)), at: addv(h.lens, scalev(h.dir, 3)), on: h.on * Math.min(1, Math.max(0.22, (h.aimD / 2.1) ** 2)) * (vid && h.who === 'MILO' ? 0.07 : 1)}));
		// the lit phone (not the torch) nearest the lens: its screen faces its holder, so the glow sits just behind it
	const scr = held
		.filter((h) => !h.torch && !h.dead && h.on > 0.05 && !(c!.pov && !c!.hands && h.who === 'SAM') && (closetShut < 0.5 || inCloset(h.lens) === camCloset))
		.sort((a, b) => dist2(a.p, c!.pos) - dist2(b.p, c!.pos))[0];
	const screenGlow: V3 | null = scr && dist2(scr.p, c.pos) < 9 ? addv(scr.p, scalev(scr.dir, -0.1)) : null;
	const L = f.lantern;
		// in the video the lantern is out: only his phone (and, on the boards, its screen) lights anything
	const vidDark = vid ? clamp01(1 - f.lantern.on) : 0;
	const dark = Math.max(f.n('dark'), vidDark);
			const vidScreen: V3 | null = vid && tIn >= V_LAND ? [c.pos[0] + 0.3, c.pos[1] + 0.02, c.pos[2] - 0.25] : null;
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
	// Part 4: Sam's memory of the drive up. Summer daylight in Uncle Ray's truck; the five of them, and no Pip
	if (f.scene === 'truck') {
		return (
			<>
				<color attach="background" args={['#bcdcf4']} />
				<fog attach="fog" args={['#dbe8f2', 30, 130]} />
				<TelLights day={1} />
				<TruckSet t={t} />
				<HeroCtx.Provider value>{f.acts.filter((a) => a.key !== 'PIP' && a.key !== 'PIPD').map(drawKid)}</HeroCtx.Provider>
				<Lens k={0.03} ca={0.012} vig={0.5} sat={0.92} lift={0.07} exposure={1.12} contrast={0.26} vigColor="#f3e7d2" shadowTint="#7a5a3a" shadowK={0.03} danger={0} />
			</>
		);
	}
	// the sting: Sam's house, the next day (summer daylight, the front door open, Mom on the porch)
	if (f.scene === 'house') {
		const pp = f.ctx.acts.get('PIP');
		return (
			<>
				<color attach="background" args={['#bcdcf4']} />
				<fog attach="fog" args={['#dbe8f2', 30, 130]} />
				<TelLights day={1} />
				<HouseSet door={f.n('houseDoor')} />
				<HeroCtx.Provider value>
					{f.acts.filter((a) => !(c!.pov && !c!.hands && a.key === 'SAM')).map((a) => drawKid(c!.pov && a.key === 'SAM' ? {...a, look: {...a.look, noHead: true}} : a))}
					<Lantern p={L.p} on={L.on} light={false} sway={L.sway} />
					{pp && !pp.hide ? <Drips p={[pp.pos[0], pp.pos[1], pp.pos[2]]} t={t} v={f.n('pipDrip')} hem={0.42} /> : null}
				</HeroCtx.Provider>
				<Lens k={c.pov ? 0.06 : 0.03} ca={0.012} vig={0.42 + 0.25 * f.fear} sat={1.02} lift={0.06} exposure={1.1} contrast={0.28} vigColor="#e9dcc4" shadowTint="#5a6a8a" shadowK={0.03} danger={f.n('danger') * 0.5} />
			</>
		);
	}
	// Part 6: the truck's headlights sweep across the cabin (from the east end of the drive round to the front door)
	const hk = f.n('head');
	const hs = f.n('headSweep');
	const head = hk > 0.01 ? {p: [13 - 7.5 * hs, 0.9, 9.5 - 1.5 * hs] as V3, at: [9.4 - 10.2 * hs, 1.15, 1.0 + 1.6 * hs] as V3, on: hk} : null;
	const ray = f.ctx.acts.get('RAY');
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
												screen={vidScreen ?? (vid || f.n('scrDim') > 0.5 ? null : screenGlow)}
				screenK={vidScreen ? 1.6 : 1}
				dim={vidDark}
				head={head}
				ember={f.n('emberK', 1)}
			/>
			<Cabin
				t={t}
				flash={f.flash}
				power={f.n('power')}
				ember={(1 - 0.6 * dark) * f.n('emberK', 1)}
				doors={{front: f.n('door.front'), back: f.n('door.back'), closet: f.n('door.closet'), bath: f.n('door.bath', 1.25), bed1: f.n('door.bed1'), bed2: f.n('door.bed2')}}
				frontShake={f.n('frontShake')}
				photoFall={[0, 1, 2, 3, 4, 5].map((i) => f.n('photo' + i))}
				photoTilt={[0, 1, 2, 3, 4, 5].map((i) => f.n('tilt' + i))}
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
				{f.acts.filter((a) => !(c!.pov && !c!.hands && a.key === 'SAM')).map((a) => drawKid(c!.pov && a.key === 'SAM' ? {...a, look: {...a.look, noHead: true}} : a))}
				<Lantern p={L.p} on={L.on} light={false} sway={L.sway} />
				{held.filter((h) => !(c!.pov && !c!.hands && h.who === 'SAM') && !(vid && h.who === 'MILO')).map((h) => (h.torch ? <Torch key={h.who} p={h.p} dir={h.dir} quat={h.q} on={h.on} cone={coneK(h, c!.pos)} /> : <Phone key={h.who} p={h.p} dir={h.dir} quat={h.q} light={h.on} dead={h.dead} screen={0.7} cone={coneK(h, c!.pos)} />))}
								{matchP ? <Match p={matchP} a={match} /> : null}
				{/* Milo's phone where he went under: face up on the boards, still recording */}
				{f.n('miloPhone') > 0.5 && !vid ? (
					<group position={[MILO_PHONE_AT[0], MILO_PHONE_AT[1], MILO_PHONE_AT[2]]} rotation={[0, 2.2 + 2.6 * (1 - Math.exp(-Math.max(0, t - MILO_DROP) / 0.7)), 0]}>
						<group rotation={[-Math.PI / 2, 0, 0]}>
							<Phone p={[0, 0, 0]} dir={[0, 0, 1]} quat={new THREE.Quaternion()} light={0} screen={0.95} />
						</group>
					</group>
				) : null}
								<FloorWater v={f.n('floorWater')} t={t} />
				{/* Part 6: the lake comes up through the floor; her puddle; the splashes; steam off the tub; the prints */}
				<RoomWater v={f.n('roomWater')} t={t} from={C6_P} rings={[C6_S, C6_T, C6_J, C6_B, C6_P]} />
				<Puddle p={C6_P} v={f.n('pipPuddle')} />
				<Splash p={[C6_P[0], 0.03, C6_P[2]]} u={(t - FB + 0.03) / 1.15} n={46} h={1.45} spread={1.0} />
				<Splash p={[8.62, 0.59, 0.62]} u={(t - tHand + 0.05) / 0.8} n={18} h={0.45} spread={0.3} ds={0.55} cr={0.4} col="#c4d8e4" />
				<Splash p={[8.76, 0.59, 1.02]} u={(t - tSplashL + 0.02) / 0.85} n={22} h={0.6} spread={0.3} ds={0.55} cr={0.4} col="#c4d8e4" />
				<Splash p={[MILO_TUB[0], 0.59, MILO_TUB[2]]} u={(t - tOutM + 0.02) / 0.95} n={34} h={0.8} spread={0.4} ds={0.55} cr={0.45} col="#c4d8e4" />
				<HallPrints n={f.n('hallPrints')} x0={6.55} x1={3.45} z={0.66} />
				{ray && !ray.hide && f.n('gasCan') > 0.5 ? <GasCan g={gripWorld(ray.look, ray.pos, ray.pose, -1, ray.scale)} yaw={ray.pose.rotY ?? 0} /> : null}
								{vid ? <LensHand c={c} tIn={tIn} /> : null}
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
			<Lens k={vid ? 0.12 : c.pov ? 0.07 : 0.03} ca={vid ? 0.07 : 0.015} vig={0.34 + 0.2 * f.fear} sat={1.14} lift={0.05} exposure={1.1 * (1 - 0.85 * f.n('black') * (1 - f.flash))} contrast={0.32} vigColor="#0e1428" shadowTint="#1c3a8a" shadowK={0.045 * (1 - 0.5 * dark)} danger={f.n('danger') * 0.5} />
		</>
	);
};
export const telDebug = (t: number) => {
	const f = frameAt(t);
	return {f, cam: cameraAt(f)};
};
