import * as THREE from 'three';
import {KidLook, KidPose, HandAim, handShape} from '../sign/Kid';
import {V3, addv, subv, scalev, lenv} from '../sign/kit';

// How a hand holds a phone or the flashlight. The prop's place and turn come from the hand itself
// (never aimed on its own), so it always sits in the fingers: the rig aims the hand, the prop follows.
export const TORCH_KID = 'TESSA';
export const TORCH_R = 0.017; // barrel radius (m)
export const TORCH_GRIP = 0.03; // from the barrel centre toward the tail, where the fist closes
const PHONE_W = 0.068;
const PHONE_L = 0.138;
const PHONE_T = 0.009;
const nrm = (v: V3): V3 => scalev(v, 1 / (lenv(v) || 1));
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const perp = (v: V3, d: V3): V3 => nrm(subv(v, scalev(d, dot(v, d))));

// the phone: upright, its bottom edge at the knuckles, the fingers flat up its back, the thumb on the side;
// the flash at the top stays clear of the fingers. Returns the phone centre and turn in hand space.
export const PHONE_FINGERS: number[] = [0.5, 0.84, 0.82, 0.8, 0.78];
export const phoneLocal = (look: KidLook, p: KidPose, side: 1 | -1, scale = 1): {c: V3; q: THREE.Quaternion} => {
	const {segs, H, sx} = handShape(look, p, side);
	const K = segs[3].a as V3; // middle finger: knuckle .. tip
	const T = segs[5].b as V3;
	const u = nrm(subv(T, K));
	let pp: V3 = [-u[1], u[0], 0];
	if (pp[0] * sx < 0) pp = scalev(pp, -1);
	pp = nrm(pp);
	const s = 1 / scale; // the phone is world sized, the hand is scaled with the body
	const c = addv(addv(K, scalev(u, (PHONE_L / 2 + 0.002) * s)), scalev(pp, H.fr + (PHONE_T / 2 + 0.0008) * s));
	// phone axes in hand space: y up its length (= along the fingers), z out of the screen (= pad side)
	const y = new THREE.Vector3(...u);
	const z = new THREE.Vector3(...pp);
	const x = new THREE.Vector3().crossVectors(y, z).normalize();
	const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
	return {c, q};
};
// the hand turn that points the phone's back (its flash) along `dir`: fingers up its back, palm to the holder;
// the phone leans with the forearm `fa` a little (less wrist bend), and the hand only goes most of the way
export const phoneAim = (dir: V3, fa: V3, side: 1 | -1, k = 0.8): HandAim => {
	const sx = -side;
	const f = perp(addv(scalev(fa, 0.5), [0, 1, 0]), dir);
	const X = scalev(dir, -sx);
	return {f, n: scalev(X, -side), k};
};
// the flashlight in a closed fist held low (arm angled down), beam out of the thumb side like a hammer:
// the hand turn that points it along `dir` with the least wrist bend from the forearm `fa`, palm inward
export const torchAim = (dir: V3, fa: V3, side: 1 | -1, k = 0.92): HandAim => {
	const f = perp(addv(fa, [0, -0.4, 0]), dir);
	const X = cross(scalev(f, -1), dir);
	return {f, n: scalev(X, -side), k};
};
export const PHONE_DIMS = {w: PHONE_W, l: PHONE_L, t: PHONE_T};
