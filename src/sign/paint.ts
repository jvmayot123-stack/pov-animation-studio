import * as THREE from 'three';
import {GREY} from './toon';

// ---------------------------------------------------------------------------
// Painted canvas textures (deterministic: seeded PRNG, made once per tab, never mutated).
// Same idea as the long form's wallpaper / plank floors: flat toon colour + hand-painted detail.
// ---------------------------------------------------------------------------
const rng = (seed: number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};
const texCache = new Map<string, THREE.CanvasTexture>();
const baseCache = new Map<string, THREE.CanvasTexture>();
// ss > 1 paints the same picture on a bigger canvas (HD: the drawing code works in w x h units, scaled up), and
// every repeat of one key shares one canvas and one GPU texture (clones share the image).
export const paint = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, rep: [number, number] = [1, 1], ss = 1) => {
	const k = `${key}|${rep[0]}|${rep[1]}|${ss}`;
	const hit = texCache.get(k);
	if (hit) return hit;
	const bk = `${key}|${ss}`;
	let base = baseCache.get(bk);
	if (!base) {
		const cv = document.createElement('canvas');
		cv.width = Math.round(w * ss);
		cv.height = Math.round(h * ss);
		const c = cv.getContext('2d')!;
		if (ss !== 1) c.scale(ss, ss);
		draw(c, rng(key.split('').reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7)));
		base = new THREE.CanvasTexture(cv);
		base.colorSpace = THREE.SRGBColorSpace;
		base.wrapS = THREE.RepeatWrapping;
		base.wrapT = THREE.RepeatWrapping;
		base.anisotropy = ss > 1 ? 16 : 8;
		baseCache.set(bk, base);
	}
	const t = base.clone() as THREE.CanvasTexture;
	t.repeat.set(rep[0], rep[1]);
	texCache.set(k, t);
	return t;
};
const shadeHex = (hex: string, k: number, r: () => number, j = 0.06) => {
	const c = new THREE.Color(hex);
	const f = k + (r() - 0.5) * 2 * j;
	return `rgb(${Math.round(Math.min(1, c.r * f) * 255)},${Math.round(Math.min(1, c.g * f) * 255)},${Math.round(Math.min(1, c.b * f) * 255)})`;
};
const specks = (c: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, cols: string[], size: [number, number]) => {
	for (let i = 0; i < n; i++) {
		c.fillStyle = cols[Math.floor(r() * cols.length)];
		const s = size[0] + r() * (size[1] - size[0]);
		c.globalAlpha = 0.25 + r() * 0.45;
		c.fillRect(r() * w, r() * h, s, s);
	}
	c.globalAlpha = 1;
};

// ---- textures ----
export const T = {
	asphalt: (rep: [number, number]) =>
		paint('asphalt', 512, 512, (c, r) => {
			c.fillStyle = '#4d535d';
			c.fillRect(0, 0, 512, 512);
			// big soft wet patches
			for (let i = 0; i < 14; i++) {
				const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
				g.addColorStop(0, 'rgba(40,46,56,0.55)');
				g.addColorStop(1, 'rgba(40,46,56,0)');
				c.save();
				c.translate(r() * 512, r() * 512);
				c.scale(40 + r() * 110, 20 + r() * 50);
				c.fillStyle = g;
				c.beginPath();
				c.arc(0, 0, 1, 0, Math.PI * 2);
				c.fill();
				c.restore();
			}
			specks(c, r, 512, 512, 2600, ['#626a76', '#3c414a', '#6e7682', '#353a42'], [1, 3]);
			// tar seams
			c.strokeStyle = 'rgba(30,33,38,0.55)';
			c.lineWidth = 2;
			for (let i = 0; i < 5; i++) {
				c.beginPath();
				let x = r() * 512;
				let y = r() * 512;
				c.moveTo(x, y);
				for (let k = 0; k < 6; k++) {
					x += (r() - 0.5) * 70;
					y += (r() - 0.3) * 60;
					c.lineTo(x, y);
				}
				c.stroke();
			}
		}, rep),
	concrete: (rep: [number, number]) =>
		paint('concrete', 512, 512, (c, r) => {
			for (let i = 0; i < 2; i++)
				for (let j = 0; j < 2; j++) {
					c.fillStyle = shadeHex('#c4c7cb', 1, r, 0.035);
					c.fillRect(i * 256, j * 256, 256, 256);
				}
			specks(c, r, 512, 512, 1800, ['#aeb2b8', '#d4d7db', '#9ea3a9'], [1, 2.5]);
			c.strokeStyle = '#8f949b';
			c.lineWidth = 5;
			c.strokeRect(0, 0, 512, 512);
			c.beginPath();
			c.moveTo(256, 0);
			c.lineTo(256, 512);
			c.moveTo(0, 256);
			c.lineTo(512, 256);
			c.stroke();
			// a crack or two
			c.strokeStyle = 'rgba(110,114,120,0.8)';
			c.lineWidth = 1.5;
			for (let i = 0; i < 3; i++) {
				c.beginPath();
				let x = r() * 512;
				let y = r() * 512;
				c.moveTo(x, y);
				for (let k = 0; k < 5; k++) {
					x += (r() - 0.5) * 50;
					y += (r() - 0.5) * 50;
					c.lineTo(x, y);
				}
				c.stroke();
			}
		}, rep),
	brick: (rep: [number, number]) =>
		paint('brick', 512, 512, (c, r) => {
			c.fillStyle = '#d6cbbd';
			c.fillRect(0, 0, 512, 512);
			const bw = 64;
			const bh = 26;
			for (let row = 0; row < 512 / bh + 1; row++) {
				const off = row % 2 ? bw / 2 : 0;
				for (let col = -1; col < 512 / bw + 1; col++) {
					const x = col * bw + off + 2;
					const y = row * bh + 2;
					c.fillStyle = shadeHex('#a84b3a', 1, r, 0.09);
					c.fillRect(x, y, bw - 5, bh - 5);
					c.fillStyle = 'rgba(70,20,14,0.22)';
					c.fillRect(x, y + bh - 10, bw - 5, 5);
					c.fillStyle = 'rgba(255,210,190,0.12)';
					c.fillRect(x, y, bw - 5, 4);
				}
			}
			specks(c, r, 512, 512, 900, ['#7d3226', '#c46a55'], [1, 3]);
		}, rep),
	siding: (hex: string, rep: [number, number]) =>
		paint('siding' + hex, 256, 256, (c, r) => {
			const n = 8;
			for (let i = 0; i < n; i++) {
				c.fillStyle = shadeHex(hex, 1, r, 0.025);
				c.fillRect(0, (i * 256) / n, 256, 256 / n);
				c.fillStyle = 'rgba(0,0,0,0.16)';
				c.fillRect(0, ((i + 1) * 256) / n - 5, 256, 5);
				c.fillStyle = 'rgba(255,255,255,0.18)';
				c.fillRect(0, (i * 256) / n, 256, 3);
			}
		}, rep),
	shingles: (hex: string, rep: [number, number]) =>
		paint('shingle' + hex, 256, 256, (c, r) => {
			c.fillStyle = hex;
			c.fillRect(0, 0, 256, 256);
			const bw = 32;
			const bh = 21;
			for (let row = 0; row < 13; row++)
				for (let col = -1; col < 9; col++) {
					const x = col * bw + (row % 2 ? bw / 2 : 0);
					const y = row * bh;
					c.fillStyle = shadeHex(hex, 1, r, 0.1);
					c.fillRect(x + 1, y + 1, bw - 2, bh - 2);
					c.fillStyle = 'rgba(0,0,0,0.25)';
					c.fillRect(x, y + bh - 4, bw, 4);
				}
		}, rep),
	grass: (rep: [number, number]) =>
		paint('grass', 256, 256, (c, r) => {
			c.fillStyle = '#6a9a4e';
			c.fillRect(0, 0, 256, 256);
			for (let i = 0; i < 1400; i++) {
				c.strokeStyle = ['#5a8a42', '#7aac58', '#4f7d3c', '#86b863'][Math.floor(r() * 4)];
				c.lineWidth = 1.5;
				const x = r() * 256;
				const y = r() * 256;
				c.beginPath();
				c.moveTo(x, y);
				c.lineTo(x + (r() - 0.5) * 4, y - 4 - r() * 6);
				c.stroke();
			}
		}, rep),
	stripe: () =>
		paint('stripe', 256, 64, (c, r) => {
			c.fillStyle = '#f0f0ea';
			c.fillRect(0, 0, 256, 64);
			specks(c, r, 256, 64, 500, ['#c9ccd0', '#d9dbde', '#aeb2b8'], [1, 3]);
			// worn edges
			c.fillStyle = 'rgba(80,86,96,0.35)';
			for (let i = 0; i < 40; i++) c.fillRect(r() * 256, r() < 0.5 ? r() * 5 : 59 + r() * 5, 2 + r() * 8, 2 + r() * 3);
		}),
	// a lit window: warm room, curtains, a lamp glow
	window: (seed: string, warm = true) =>
		paint('win' + seed + warm, 128, 160, (c, r) => {
			const g = c.createLinearGradient(0, 0, 0, 160);
			g.addColorStop(0, warm ? '#f6d48a' : '#9fb4c8');
			g.addColorStop(1, warm ? '#d79a52' : '#6d8296');
			c.fillStyle = g;
			c.fillRect(0, 0, 128, 160);
			// curtains
			const cc = ['#b5484a', '#5a7fb8', '#7a9a5a', '#d8b65a', '#8a5aa0'][Math.floor(r() * 5)];
			c.fillStyle = cc;
			c.beginPath();
			c.moveTo(0, 0);
			c.lineTo(34, 0);
			c.quadraticCurveTo(20, 90, 30, 160);
			c.lineTo(0, 160);
			c.fill();
			c.beginPath();
			c.moveTo(128, 0);
			c.lineTo(94, 0);
			c.quadraticCurveTo(108, 90, 98, 160);
			c.lineTo(128, 160);
			c.fill();
			c.fillStyle = 'rgba(0,0,0,0.18)';
			for (let i = 0; i < 4; i++) c.fillRect(6 + i * 7, 0, 2, 160);
			for (let i = 0; i < 4; i++) c.fillRect(100 + i * 7, 0, 2, 160);
			if (r() > 0.4) {
				// a lamp
				c.fillStyle = '#fff2c0';
				c.beginPath();
				c.moveTo(56, 92);
				c.lineTo(72, 92);
				c.lineTo(78, 112);
				c.lineTo(50, 112);
				c.fill();
				c.fillStyle = '#5a4030';
				c.fillRect(62, 112, 4, 30);
			}
		}),
	classroom: (seed: string) =>
		paint('cls' + seed, 160, 120, (c, r) => {
			c.fillStyle = '#e8e2c8';
			c.fillRect(0, 0, 160, 120);
			c.fillStyle = '#2f5a44';
			c.fillRect(20, 30, 120, 50);
			c.fillStyle = 'rgba(255,255,255,0.5)';
			for (let i = 0; i < 4; i++) c.fillRect(30 + r() * 60, 40 + i * 9, 20 + r() * 40, 2);
			// blinds
			c.fillStyle = 'rgba(240,236,220,0.85)';
			const n = Math.floor(r() * 6);
			for (let i = 0; i < n; i++) c.fillRect(0, i * 6, 160, 4);
			c.fillStyle = '#f3c84a';
			c.beginPath();
			c.arc(130, 22, 5, 0, Math.PI * 2);
			c.fill();
		}),
	sky: () =>
		paint('sky', 64, 512, (c) => {
			const g = c.createLinearGradient(0, 0, 0, 512);
			g.addColorStop(0, '#8e9db0');
			g.addColorStop(0.55, '#b8c3cf');
			g.addColorStop(1, '#d8dde2');
			c.fillStyle = g;
			c.fillRect(0, 0, 64, 512);
		}),
	clouds: () =>
		paint('clouds', 1024, 256, (c, r) => {
			c.clearRect(0, 0, 1024, 256);
			for (let i = 0; i < 26; i++) {
				const x = r() * 1024;
				const y = 40 + r() * 150;
				const rad = 40 + r() * 70;
				const g = c.createRadialGradient(x, y, 0, x, y, rad);
				g.addColorStop(0, `rgba(${r() > 0.5 ? '200,206,214' : '160,170,184'},0.7)`);
				g.addColorStop(1, 'rgba(180,190,200,0)');
				c.fillStyle = g;
				c.beginPath();
				c.ellipse(x, y, rad * 2.2, rad, 0, 0, Math.PI * 2);
				c.fill();
			}
		}),
};

// toon material with a painted map (greyable like the rest of the world)
let ramp: THREE.DataTexture | null = null;
const rampTex = () => {
	if (ramp) return ramp;
	const N = 64;
	const d = new Uint8Array(N * 4);
	for (let i = 0; i < N; i++) {
		const x = i / (N - 1);
		const t = Math.min(1, Math.max(0, (x - 0.3) / 0.36));
		const v = Math.round(Math.min(1, 0.64 + 0.36 * t * t * (3 - 2 * t) + 0.03 * x) * 255);
		d.set([v, v, v, 255], i * 4);
	}
	ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat);
	ramp.minFilter = THREE.LinearFilter;
	ramp.magFilter = THREE.LinearFilter;
	ramp.needsUpdate = true;
	return ramp;
};
const mcache = new Map<string, THREE.Material>();
export const pmat = (key: string, map: THREE.Texture, o: {flat?: boolean; tint?: string; emissive?: number; keepColor?: boolean} = {}) => {
	const k = `${key}|${map.uuid}|${o.flat ? 1 : 0}|${o.tint ?? ''}|${o.emissive ?? 0}|${o.keepColor ? 1 : 0}`;
	const hit = mcache.get(k);
	if (hit) return hit;
	const m = o.flat
		? new THREE.MeshBasicMaterial({map, color: o.tint ?? '#ffffff', toneMapped: false})
		: new THREE.MeshToonMaterial({map, color: o.tint ?? '#ffffff', gradientMap: rampTex(), emissive: o.emissive ? new THREE.Color('#ffffff') : undefined, emissiveMap: o.emissive ? map : undefined, emissiveIntensity: o.emissive ?? 0});
	if (!o.keepColor) {
		m.onBeforeCompile = (sh) => {
			sh.uniforms.uGrey = GREY;
			sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uGrey;\nvoid main() {').replace(
				/}\s*$/,
				`  float gL = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(gL) * vec3(0.97, 0.99, 1.03), uGrey * 0.96);
}`,
			);
		};
		m.customProgramCacheKey = () => 'grey';
	}
	mcache.set(k, m);
	return m;
};
