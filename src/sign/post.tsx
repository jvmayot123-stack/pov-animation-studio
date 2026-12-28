import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useFrame, useThree} from '@react-three/fiber';
import {getInputProps} from 'remotion';

// ---------------------------------------------------------------------------
// The long-form lens: the scene renders into an MSAA target, then one full-screen pass adds
// barrel (fisheye) distortion, a little colour fringing at the edges, a coloured vignette,
// a danger edge (red), and the linear -> sRGB conversion.
// Everything is set from props every frame: pure function of the frame (no per-tab state).
// ---------------------------------------------------------------------------
export type LensProps = {
	k?: number; // barrel strength (0.16 ~ the long form)
	ca?: number; // chromatic fringe at the edges
	vig?: number; // vignette strength
	vigColor?: string;
	danger?: number; // red edge 0..1
	dangerColor?: string;
	lift?: number; // shadow lift
	sat?: number; // saturation multiplier
	exposure?: number;
	contrast?: number;
	shadowTint?: string; // colour pushed into the shadows (warm/cool split), off by default
	shadowK?: number;
};
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform vec2 uAspect; uniform float uK; uniform float uCA; uniform float uVig; uniform vec3 uVigC;
uniform float uDanger; uniform vec3 uDangerC; uniform float uLift; uniform float uSat; uniform float uExp; uniform float uCon; uniform vec3 uShC; uniform float uShK;
vec2 warp(vec2 uv, float k){
  vec2 p = (uv - 0.5) * uAspect;
  float r2 = dot(p, p);
  float rc2 = dot(0.5 * uAspect, 0.5 * uAspect);
  vec2 q = p * (1.0 + k * r2) / (1.0 + k * rc2);
  return q / uAspect + 0.5;
}
vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec2 p = (vUv - 0.5) * uAspect;
  float r = length(p) / length(0.5 * uAspect);
  float fr = uCA * r * r;
  vec3 col;
  col.r = texture2D(tDiffuse, warp(vUv, uK * (1.0 + fr))).r;
  col.g = texture2D(tDiffuse, warp(vUv, uK)).g;
  col.b = texture2D(tDiffuse, warp(vUv, uK * (1.0 - fr))).b;
  col *= uExp;
  float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(l), col, uSat), 0.0);
  col = col + uLift * (1.0 - col) * 0.06;
  float sh = 1.0 - smoothstep(0.0, 0.45, l);
  col = col + uShC * sh * uShK;
  vec3 sc = clamp(col, 0.0, 1.0);
  col = mix(col, sc * sc * (3.0 - 2.0 * sc), uCon);
  // vignette: darkened, tinted corners
  float v = smoothstep(0.42, 1.08, r);
  col = mix(col, col * uVigC, v * uVig);
  // danger: a red glow creeping in from the edges
  vec2 e = abs(vUv - 0.5) * 2.0;
  float edge = max(smoothstep(0.55, 1.0, e.x), smoothstep(0.7, 1.0, e.y));
  edge = max(edge, smoothstep(0.6, 1.1, r));
  col = mix(col, uDangerC * (0.35 + 0.65 * l + 0.25), edge * uDanger * 0.85);
  gl_FragColor = vec4(toSRGB(col), 1.0);
}`;

export const Lens: React.FC<LensProps> = (pr) => {
	const {gl, scene, camera} = useThree();
	const res = useMemo(() => {
		// MSAA samples: 4 by default; a render can pass --props '{"msaa":N}' (4K is already sharp, fewer samples render faster)
		const ms = Number((getInputProps() as {msaa?: number}).msaa ?? 4);
		const rt = new THREE.WebGLRenderTarget(4, 4, {samples: ms, type: THREE.HalfFloatType, depthBuffer: true});
		const m = new THREE.ShaderMaterial({
			vertexShader: VS,
			fragmentShader: FS,
			depthTest: false,
			depthWrite: false,
			uniforms: {
				tDiffuse: {value: rt.texture},
				uAspect: {value: new THREE.Vector2(1, 1)},
				uK: {value: 0},
				uCA: {value: 0},
				uVig: {value: 0},
				uVigC: {value: new THREE.Color()},
				uDanger: {value: 0},
				uDangerC: {value: new THREE.Color()},
				uLift: {value: 0},
				uSat: {value: 1},
				uExp: {value: 1},
				uCon: {value: 0},
				uShC: {value: new THREE.Color()},
				uShK: {value: 0},
			},
		});
		const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
		quad.frustumCulled = false;
		const s = new THREE.Scene();
		s.add(quad);
		const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
		return {rt, m, s, cam};
	}, []);
	useFrame(() => {
		const size = gl.getDrawingBufferSize(new THREE.Vector2());
		if (res.rt.width !== size.x || res.rt.height !== size.y) res.rt.setSize(size.x, size.y);
		const u = res.m.uniforms;
		const asp = size.x / size.y;
		u.uAspect.value.set(asp >= 1 ? 1 : asp, asp >= 1 ? 1 / asp : 1);
		u.uK.value = pr.k ?? 0.16;
		u.uCA.value = pr.ca ?? 0.06;
		u.uVig.value = pr.vig ?? 0.55;
		u.uVigC.value.set(pr.vigColor ?? '#2a2236');
		u.uDanger.value = pr.danger ?? 0;
		u.uDangerC.value.set(pr.dangerColor ?? '#b01218');
		u.uLift.value = pr.lift ?? 0.3;
		u.uCon.value = pr.contrast ?? 0.22;
		u.uSat.value = pr.sat ?? 1.06;
		u.uExp.value = pr.exposure ?? 1.06;
		u.uShC.value.set(pr.shadowTint ?? '#000000');
		u.uShK.value = pr.shadowK ?? 0;
		gl.setRenderTarget(res.rt);
		gl.clear();
		gl.render(scene, camera);
		gl.setRenderTarget(null);
		gl.render(res.s, res.cam);
	}, 1);
	return null;
};
