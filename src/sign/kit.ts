import * as THREE from 'three';

// small math kit: every function is pure (frames must be a pure function of time)
export type V3 = [number, number, number];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const ease = (t: number) => {
	const x = clamp01(t);
	return x * x * (3 - 2 * x);
};
export const easeIO = (t: number) => {
	const x = clamp01(t);
	return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeIn = (t: number) => Math.pow(clamp01(t), 2.2);
// 0 -> 1 starting at s, over d seconds
export const ramp = (t: number, s: number, d: number) => ease((t - s) / Math.max(1e-4, d));
// a window that fades in at s and out at e (fade f)
export const win = (t: number, s: number, e: number, f = 0.2) => ramp(t, s - f * 0.5, f) * (1 - ramp(t, e - f * 0.5, f));
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const addv = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subv = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scalev = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const lenv = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist2 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);
export const wrapPi = (a: number) => {
	let x = a;
	while (x > Math.PI) x -= Math.PI * 2;
	while (x < -Math.PI) x += Math.PI * 2;
	return x;
};
// yaw that makes a character at `from` face `to` (characters face +z at yaw 0)
export const faceTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
export const rotY = (p: V3, a: number): V3 => {
	const c = Math.cos(a);
	const s = Math.sin(a);
	return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};
export const rotX = (p: V3, a: number): V3 => {
	const c = Math.cos(a);
	const s = Math.sin(a);
	return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};
export const rotZ = (p: V3, a: number): V3 => {
	const c = Math.cos(a);
	const s = Math.sin(a);
	return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
};
// deterministic hash + smooth noise
export const hash = (n: number) => {
	const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};
export const nz = (t: number, seed: number) =>
	Math.sin(t * 1.0 + seed * 12.9898) * 0.5 + Math.sin(t * 2.31 + seed * 7.13) * 0.3 + Math.sin(t * 4.73 + seed * 3.31) * 0.2;
// monotone piecewise-linear lookup with eased segments: keys [[t, value], ...]
export const keys = (t: number, k: [number, number][], e: (x: number) => number = ease) => {
	if (t <= k[0][0]) return k[0][1];
	for (let i = 0; i < k.length - 1; i++) {
		const [t0, a] = k[i];
		const [t1, b] = k[i + 1];
		if (t <= t1) return lerp(a, b, e((t - t0) / Math.max(1e-4, t1 - t0)));
	}
	return k[k.length - 1][1];
};
export const keys3 = (t: number, k: [number, V3][], e: (x: number) => number = ease): V3 => {
	if (t <= k[0][0]) return k[0][1];
	for (let i = 0; i < k.length - 1; i++) {
		const [t0, a] = k[i];
		const [t1, b] = k[i + 1];
		if (t <= t1) return lerp3(a, b, e((t - t0) / Math.max(1e-4, t1 - t0)));
	}
	return k[k.length - 1][1];
};
// monotone cubic (Fritsch-Carlson) through [t, value] keys: smooth speed, no overshoot
export const mono = (pts: [number, number][]) => {
	const n = pts.length;
	const xs = pts.map((p) => p[0]);
	const ys = pts.map((p) => p[1]);
	const d: number[] = [];
	for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
	const m: number[] = [d[0]];
	for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
	m.push(d[n - 2]);
	for (let i = 0; i < n - 1; i++) {
		if (d[i] === 0) {
			m[i] = 0;
			m[i + 1] = 0;
			continue;
		}
		const a = m[i] / d[i];
		const b = m[i + 1] / d[i];
		const s = a * a + b * b;
		if (s > 9) {
			const tt = 3 / Math.sqrt(s);
			m[i] = tt * a * d[i];
			m[i + 1] = tt * b * d[i];
		}
	}
	return (x: number) => {
		if (x <= xs[0]) return ys[0];
		if (x >= xs[n - 1]) return ys[n - 1];
		let i = 0;
		while (x > xs[i + 1]) i++;
		const h = xs[i + 1] - xs[i];
		const tt = (x - xs[i]) / h;
		const t2 = tt * tt;
		const t3 = t2 * tt;
		return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + tt) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
	};
};
