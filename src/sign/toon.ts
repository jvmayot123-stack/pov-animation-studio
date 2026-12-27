import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------------------
// toon materials + ink outlines.
// The frozen world goes grey: every "greyable" material mixes toward its luminance by GREY.value.
// Hero materials (the four kids + Mrs. Stillwell) and saturated reds never go grey.
// ---------------------------------------------------------------------------
export const GREY = {value: 0};
export const INK_FOCAL = {value: 1920 / (2 * Math.tan((50 * Math.PI) / 360))}; // css px per world unit at depth 1
// canvas size in css px: set it per composition (vertical Shorts 1080x1920, cast card 1920x1080)
export const INK_RES = {value: new THREE.Vector2(1080, 1920)};
const RES = INK_RES;

let gradTex: THREE.DataTexture | null = null;
// soft two-tone ramp (lit side / shadow side with a soft terminator), like the long-form look
const grad = () => {
	if (gradTex) return gradTex;
	const N = 64;
	const d = new Uint8Array(N * 4);
	for (let i = 0; i < N; i++) {
		const x = i / (N - 1);
		const t = Math.min(1, Math.max(0, (x - 0.3) / 0.36));
		const k = 0.6 + 0.4 * (t * t * (3 - 2 * t)) + 0.04 * x;
		const v = Math.round(Math.min(1, k) * 255);
		d.set([v, v, v, 255], i * 4);
	}
	gradTex = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
	gradTex.minFilter = THREE.LinearFilter;
	gradTex.magFilter = THREE.LinearFilter;
	gradTex.generateMipmaps = false;
	gradTex.needsUpdate = true;
	return gradTex;
};
const isRed = (c: THREE.Color) => {
	const hsl = {h: 0, s: 0, l: 0};
	c.getHSL(hsl);
	return (hsl.h < 0.035 || hsl.h > 0.955) && hsl.s > 0.55 && hsl.l > 0.2 && hsl.l < 0.75;
};
const cache = new Map<string, THREE.Material>();
export type MatOpt = {hero?: boolean; flat?: boolean; emissive?: number; opacity?: number; side?: THREE.Side; sheen?: boolean};
export const mat = (color: string, o: MatOpt = {}): THREE.Material => {
	const key = `${color}|${o.hero ? 1 : 0}|${o.flat ? 1 : 0}|${o.emissive ?? 0}|${o.opacity ?? 1}|${o.side ?? 0}|${o.sheen ? 1 : 0}`;
	const hit = cache.get(key);
	if (hit) return hit;
	const c = new THREE.Color(color);
	const greyable = !o.hero && !isRed(c);
	let m: THREE.Material;
	if (o.flat) {
		m = new THREE.MeshBasicMaterial({color: c, transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, depthWrite: (o.opacity ?? 1) >= 1});
	} else {
		m = new THREE.MeshToonMaterial({color: c, gradientMap: grad(), transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide});
		if (o.emissive) (m as THREE.MeshToonMaterial).emissive = c.clone().multiplyScalar(o.emissive);
	}
	// HD pass: a soft rim light on the hero cast (clean, readable body edges) and a toon "shine band"
	// on hair (a lighter ring across the top of the head, like the old videos' glossy hair)
	const rim = !!o.hero && !o.flat;
	const sheen = !!o.sheen && !o.flat;
	if (greyable || rim || sheen) {
		m.onBeforeCompile = (sh) => {
			if (greyable) sh.uniforms.uGrey = GREY;
			let tail = '';
			if (rim)
				tail += `  float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  float rimK = pow(1.0 - ndv, 3.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 1.22 + vec3(0.045, 0.05, 0.06), rimK * 0.55);
`;
			if (sheen)
				tail += `  vec3 nS = normalize(normal);
  float band = smoothstep(0.40, 0.47, nS.y) * (1.0 - smoothstep(0.64, 0.71, nS.y)) * (1.0 - smoothstep(0.5, 0.78, abs(nS.x)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 1.55 + vec3(0.12, 0.125, 0.15), band * 0.55);
`;
			if (greyable)
				tail += `  float gL = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(gL) * vec3(0.97, 0.99, 1.03), uGrey * 0.96);
`;
			sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, tail + '}');
			if (greyable) sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uGrey;\nvoid main() {');
		};
		m.customProgramCacheKey = () => `fx${greyable ? 1 : 0}${rim ? 1 : 0}${sheen ? 1 : 0}`;
	}
	cache.set(key, m);
	return m;
};

// ink: inverted hull pushed out along the normal in screen space (px, clamped by a world thickness)
const inkCache = new Map<string, THREE.ShaderMaterial>();
export const ink = (w = 0.012, minPx = 1.6, maxPx = 7, color = '#191b2a'): THREE.ShaderMaterial => {
	const key = `${w}|${minPx}|${maxPx}|${color}`;
	const hit = inkCache.get(key);
	if (hit) return hit;
	const m = new THREE.ShaderMaterial({
		uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {uW: {value: w}, uMin: {value: minPx}, uMax: {value: maxPx}, uColor: {value: new THREE.Color(color)}}]),
		vertexShader: `
uniform float uW; uniform float uMin; uniform float uMax; uniform float uFocal; uniform vec2 uRes;
#include <fog_pars_vertex>
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec4 clip = projectionMatrix * mv;
  vec3 nv = normalize(normalMatrix * normal);
  vec2 nc = (projectionMatrix * vec4(nv, 0.0)).xy;
  float l = length(nc);
  nc = l > 1e-5 ? nc / l : vec2(0.0);
  float px = clamp(uW * uFocal / max(0.05, -mv.z), uMin, uMax);
  clip.xy += nc * px * 2.0 / uRes * clip.w;
  gl_Position = clip;
  vec4 mvPosition = mv;
  #include <fog_vertex>
}`,
		fragmentShader: `
uniform vec3 uColor;
#include <fog_pars_fragment>
void main(){
  gl_FragColor = vec4(uColor, 1.0);
  #include <fog_fragment>
}`,
		side: THREE.BackSide,
		fog: true,
	});
	m.uniforms.uFocal = INK_FOCAL;
	m.uniforms.uRes = RES;
	inkCache.set(key, m);
	return m;
};

// geometry cache (bounded: keyed by rounded params)
const gcache = new Map<string, THREE.BufferGeometry>();
const g = (key: string, mk: () => THREE.BufferGeometry) => {
	const hit = gcache.get(key);
	if (hit) return hit;
	const x = mk();
	gcache.set(key, x);
	return x;
};
const r3 = (x: number) => Math.round(x * 1000) / 1000;
export const G = {
	sphere: (r: number, seg = 20) => g(`s${r3(r)}|${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75)))),
	cap: (r: number, seg = 20, theta = 0.5) => g(`c${r3(r)}|${seg}|${theta}`, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.6)), 0, Math.PI * 2, 0, Math.PI * theta)),
	capsule: (r: number, len: number, seg = 12) => g(`k${r3(r)}|${r3(len)}|${seg}`, () => new THREE.CapsuleGeometry(r, Math.max(0.001, len), Math.max(3, Math.round(seg / 3)), seg)),
	rbox: (w: number, h: number, d: number, rad = 0.02, seg = 3) => g(`b${r3(w)}|${r3(h)}|${r3(d)}|${r3(rad)}|${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(rad, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3))),
	box: (w: number, h: number, d: number) => g(`x${r3(w)}|${r3(h)}|${r3(d)}`, () => new THREE.BoxGeometry(w, h, d)),
	cyl: (rt: number, rb: number, h: number, seg = 16) => g(`y${r3(rt)}|${r3(rb)}|${r3(h)}|${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)),
	torus: (R: number, r: number, arc = Math.PI * 2, seg = 24) => g(`t${r3(R)}|${r3(r)}|${r3(arc)}|${seg}`, () => new THREE.TorusGeometry(R, r, 8, seg, arc)),
	cone: (r: number, h: number, seg = 10) => g(`o${r3(r)}|${r3(h)}|${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
	plane: (w: number, h: number) => g(`p${r3(w)}|${r3(h)}`, () => new THREE.PlaneGeometry(w, h)),
	circle: (r: number, seg = 24) => g(`ci${r3(r)}|${seg}`, () => new THREE.CircleGeometry(r, seg)),
	shape: (key: string, mk: () => THREE.BufferGeometry) => g(`sh${key}`, mk),
};
