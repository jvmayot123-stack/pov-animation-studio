import * as THREE from 'three';
import {paint as paint1} from '../sign/paint';

// HD: every cabin texture is painted 2-4x bigger than its drawing units (crisp at 4K and in close-ups)
const HD: Record<string, number> = {"telPlanks": 4, "telLogV": 4, "telLogEnd": 4, "telStone": 3, "telRug": 2, "telPhoto1974": 2, "telRules3": 2, "telScratch": 2, "telTiles": 4, "telGlass": 2, "telSky2": 2};
const paint = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, rep: [number, number] = [1, 1]) => paint1(key, w, h, draw, rep, HD[key] ?? 2);

// Painted textures for Uncle Ray's lake cabin (deterministic, made once per tab, never changed later).
const shadeHex = (hex: string, k: number, r: () => number, j = 0.06) => {
	const c = new THREE.Color(hex);
	const f = k + (r() - 0.5) * 2 * j;
	return `rgb(${Math.round(Math.min(1, c.r * f) * 255)},${Math.round(Math.min(1, c.g * f) * 255)},${Math.round(Math.min(1, c.b * f) * 255)})`;
};
const grain = (c: CanvasRenderingContext2D, r: () => number, x: number, y: number, w: number, h: number, n: number, col: string, horiz = true) => {
	c.strokeStyle = col;
	for (let i = 0; i < n; i++) {
		c.globalAlpha = 0.18 + r() * 0.3;
		c.lineWidth = 0.8 + r() * 1.4;
		c.beginPath();
		if (horiz) {
			const yy = y + r() * h;
			c.moveTo(x, yy);
			c.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 6, x + w * 0.7, yy + (r() - 0.5) * 6, x + w, yy + (r() - 0.5) * 4);
		} else {
			const xx = x + r() * w;
			c.moveTo(xx, y);
			c.bezierCurveTo(xx + (r() - 0.5) * 6, y + h * 0.3, xx + (r() - 0.5) * 6, y + h * 0.7, xx + (r() - 0.5) * 4, y + h);
		}
		c.stroke();
	}
	c.globalAlpha = 1;
};
const knot = (c: CanvasRenderingContext2D, x: number, y: number, s: number, col: string) => {
	c.strokeStyle = col;
	c.lineWidth = 1.5;
	for (let k = 0; k < 3; k++) {
		c.globalAlpha = 0.5 - k * 0.12;
		c.beginPath();
		c.ellipse(x, y, s * (1 + k * 0.8), s * 0.45 * (1 + k * 0.8), 0, 0, Math.PI * 2);
		c.stroke();
	}
	c.globalAlpha = 1;
};

export const TT = {
	// floor planks running along x: 8 boards per tile, staggered butt joints, nail dots
	planks: (rep: [number, number]) =>
		paint('telPlanks', 512, 512, (c, r) => {
			const n = 8;
			const bh = 512 / n;
			for (let i = 0; i < n; i++) {
				const off = r() * 512;
				for (let s = -1; s < 2; s++) {
					const x0 = off + s * 360;
					c.fillStyle = shadeHex('#8a5d3b', 1, r, 0.1);
					c.fillRect(x0, i * bh, 360, bh);
					grain(c, r, x0, i * bh + 3, 360, bh - 6, 7, '#5e3b22');
					if (r() > 0.5) knot(c, x0 + 60 + r() * 240, i * bh + bh * 0.5, 4 + r() * 4, '#4a2c18');
					c.fillStyle = '#3e2615';
					c.fillRect(x0, i * bh, 3, bh);
					c.fillStyle = '#2e1c10';
					c.beginPath();
					c.arc(x0 + 9, i * bh + 10, 2, 0, Math.PI * 2);
					c.arc(x0 + 9, i * bh + bh - 10, 2, 0, Math.PI * 2);
					c.fill();
				}
				c.fillStyle = 'rgba(30,18,10,0.85)';
				c.fillRect(0, i * bh, 512, 3);
				c.fillStyle = 'rgba(255,220,180,0.08)';
				c.fillRect(0, i * bh + 3, 512, 3);
			}
		}, rep),
	// log faces wrapped round a cylinder: grain runs along the log (texture v = along the axis)
	log: (rep: [number, number]) =>
		paint('telLogV', 128, 512, (c, r) => {
			c.fillStyle = '#8f6239';
			c.fillRect(0, 0, 128, 512);
			for (let i = 0; i < 10; i++) {
				c.fillStyle = shadeHex('#8f6239', 1, r, 0.12);
				c.globalAlpha = 0.5;
				c.fillRect(r() * 128, 0, 6 + r() * 16, 512);
			}
			c.globalAlpha = 1;
			grain(c, r, 0, 0, 128, 512, 22, '#4f3019', false);
			for (let i = 0; i < 3; i++) {
				const x = r() * 128;
				const y = r() * 512;
				c.strokeStyle = '#3e2412';
				c.lineWidth = 1.5;
				for (let k = 0; k < 3; k++) {
					c.globalAlpha = 0.5 - k * 0.12;
					c.beginPath();
					c.ellipse(x, y, (4 + r() * 3) * 0.45 * (1 + k * 0.8), (4 + r() * 3) * (1 + k * 0.8), 0, 0, Math.PI * 2);
					c.stroke();
				}
				c.globalAlpha = 1;
			}
			c.strokeStyle = 'rgba(40,22,10,0.7)';
			c.lineWidth = 1.6;
			for (let i = 0; i < 3; i++) {
				const x = r() * 128;
				const y = r() * 400;
				c.beginPath();
				c.moveTo(x, y);
				c.lineTo(x + (r() - 0.5) * 6, y + 40 + r() * 80);
				c.stroke();
			}
		}, rep),
	// cut log end: growth rings
	logEnd: () =>
		paint('telLogEnd', 128, 128, (c, r) => {
			c.fillStyle = '#c99a63';
			c.fillRect(0, 0, 128, 128);
			for (let k = 9; k > 0; k--) {
				c.strokeStyle = k % 2 ? '#a87a48' : '#b88a55';
				c.lineWidth = 3;
				c.beginPath();
				c.arc(64 + (r() - 0.5) * 3, 64 + (r() - 0.5) * 3, k * 6.5, 0, Math.PI * 2);
				c.stroke();
			}
			c.strokeStyle = '#6a4424';
			c.lineWidth = 10;
			c.beginPath();
			c.arc(64, 64, 60, 0, Math.PI * 2);
			c.stroke();
			c.strokeStyle = 'rgba(70,40,20,0.8)';
			c.lineWidth = 2;
			c.beginPath();
			c.moveTo(64, 64);
			c.lineTo(110, 50);
			c.stroke();
		}),
	// vertical plank door / ceiling boards
	boards: (hex: string, n: number, rep: [number, number] = [1, 1]) =>
		paint(`telBoards${hex}${n}`, 256, 512, (c, r) => {
			const bw = 256 / n;
			for (let i = 0; i < n; i++) {
				c.fillStyle = shadeHex(hex, 1, r, 0.08);
				c.fillRect(i * bw, 0, bw, 512);
				grain(c, r, i * bw + 3, 0, bw - 6, 512, 6, 'rgba(50,30,15,0.9)', false);
				if (r() > 0.4) knot(c, i * bw + bw / 2, 60 + r() * 400, 3 + r() * 3, '#3e2412');
				c.fillStyle = 'rgba(25,15,8,0.85)';
				c.fillRect(i * bw, 0, 3, 512);
			}
		}, rep),
	// fireplace stones with dark mortar, soot towards the opening
	stone: (rep: [number, number]) =>
		paint('telStone', 512, 512, (c, r) => {
			c.fillStyle = '#3a3634';
			c.fillRect(0, 0, 512, 512);
			let y = 0;
			while (y < 512) {
				const h = 46 + r() * 30;
				let x = -r() * 60;
				while (x < 512) {
					const w = 60 + r() * 70;
					c.fillStyle = shadeHex(['#8d867c', '#7b746c', '#9a8f80', '#6f6a66'][Math.floor(r() * 4)], 1, r, 0.08);
					c.beginPath();
					const rr = 14;
					c.roundRect(x + 4, y + 4, w - 8, h - 8, rr);
					c.fill();
					c.fillStyle = 'rgba(255,255,255,0.08)';
					c.beginPath();
					c.roundRect(x + 8, y + 6, w - 20, (h - 8) * 0.35, rr * 0.6);
					c.fill();
					x += w;
				}
				y += h;
			}
		}, rep),
	// round braided rug: concentric bands of colour, drawn in a square (use on a circle)
	rug: () =>
		paint('telRug', 1024, 1024, (c, r) => {
			const cols = ['#9c2f2a', '#d9c7a0', '#24395e', '#c99a2e', '#6b2a3a', '#d9c7a0', '#2f5a4a'];
			c.fillStyle = '#7a2a24';
			c.fillRect(0, 0, 1024, 1024);
			const N = 30;
			for (let k = N; k > 0; k--) {
				const R = (k / N) * 510;
				c.fillStyle = cols[(k * 3 + Math.floor(k / 5)) % cols.length];
				c.beginPath();
				c.arc(512, 512, R, 0, Math.PI * 2);
				c.fill();
				// braid texture: little slanted dashes round each band
				c.strokeStyle = 'rgba(0,0,0,0.22)';
				c.lineWidth = 2;
				const m = Math.max(12, Math.round(R / 5));
				for (let j = 0; j < m; j++) {
					const a = (j / m) * Math.PI * 2;
					const r0 = R - 16;
					c.beginPath();
					c.moveTo(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0);
					c.lineTo(512 + Math.cos(a + 0.06) * (R - 2), 512 + Math.sin(a + 0.06) * (R - 2));
					c.stroke();
				}
			}
			for (let i = 0; i < 1500; i++) {
				c.fillStyle = r() > 0.5 ? 'rgba(255,240,220,0.08)' : 'rgba(0,0,0,0.08)';
				c.fillRect(r() * 1024, r() * 1024, 2, 2);
			}
		}),
	// LAKE CABIN 1974: a faded sepia snapshot; the only colour left is the yellow raincoat
	photo1974: () =>
		paint('telPhoto1974', 512, 640, (c, r) => {
			c.fillStyle = '#f1ead8';
			c.fillRect(0, 0, 512, 640);
			const X = 34;
			const Y = 34;
			const W = 444;
			const H = 470;
			const sky = c.createLinearGradient(0, Y, 0, Y + H);
			sky.addColorStop(0, '#c9b48e');
			sky.addColorStop(0.55, '#a48a64');
			sky.addColorStop(1, '#6e5a40');
			c.fillStyle = sky;
			c.fillRect(X, Y, W, H);
			// far shore and pines
			c.fillStyle = '#5c4a34';
			for (let i = 0; i < 26; i++) {
				const x = X + (i / 25) * W;
				const h = 40 + r() * 50;
				c.beginPath();
				c.moveTo(x - 14, Y + 250);
				c.lineTo(x, Y + 250 - h);
				c.lineTo(x + 14, Y + 250);
				c.fill();
			}
			// the lake
			c.fillStyle = '#7d6a50';
			c.fillRect(X, Y + 250, W, 120);
			c.strokeStyle = 'rgba(230,215,180,0.35)';
			for (let i = 0; i < 18; i++) {
				const y = Y + 260 + r() * 100;
				c.beginPath();
				c.moveTo(X + r() * W, y);
				c.lineTo(X + r() * W, y);
				c.stroke();
			}
			// the dock running out into the water
			c.fillStyle = '#4a3a28';
			c.beginPath();
			c.moveTo(X + 120, Y + H);
			c.lineTo(X + 330, Y + H);
			c.lineTo(X + 250, Y + 300);
			c.lineTo(X + 210, Y + 300);
			c.closePath();
			c.fill();
			c.strokeStyle = 'rgba(30,22,14,0.6)';
			for (let k = 0; k < 9; k++) {
				const t = k / 9;
				const y = Y + 300 + (H - 300) * t * t;
				const hw = 20 + 85 * t * t;
				c.beginPath();
				c.moveTo(X + 230 - hw, y);
				c.lineTo(X + 230 + hw, y);
				c.stroke();
			}
			// the girl on the dock: yellow raincoat, hood up, the lantern in her right hand
			const gx = X + 232;
			const gy = Y + 392;
			c.fillStyle = '#e8b81a';
			c.beginPath();
			c.moveTo(gx - 22, gy + 60);
			c.lineTo(gx + 22, gy + 60);
			c.lineTo(gx + 14, gy);
			c.lineTo(gx - 14, gy);
			c.closePath();
			c.fill();
			c.beginPath();
			c.arc(gx, gy - 8, 15, 0, Math.PI * 2);
			c.fill();
			c.fillStyle = '#d9c3a0';
			c.beginPath();
			c.arc(gx, gy - 6, 9, 0, Math.PI * 2);
			c.fill();
			c.fillStyle = '#2e241a';
			c.fillRect(gx - 4, gy - 8, 2, 2);
			c.fillRect(gx + 2, gy - 8, 2, 2);
			c.fillStyle = '#3a3028';
			c.fillRect(gx - 12, gy + 60, 8, 16);
			c.fillRect(gx + 4, gy + 60, 8, 16);
			// lantern
			c.fillStyle = '#5a2a20';
			c.fillRect(gx + 24, gy + 30, 10, 16);
			c.fillStyle = '#f3e0a0';
			c.fillRect(gx + 25, gy + 33, 8, 9);
			c.strokeStyle = '#2e241a';
			c.beginPath();
			c.moveTo(gx + 18, gy + 22);
			c.lineTo(gx + 29, gy + 30);
			c.stroke();
			// age: vignette, scratches, a fold line, a coffee ring
			const v = c.createRadialGradient(X + W / 2, Y + H / 2, 80, X + W / 2, Y + H / 2, 330);
			v.addColorStop(0, 'rgba(0,0,0,0)');
			v.addColorStop(1, 'rgba(60,40,20,0.55)');
			c.fillStyle = v;
			c.fillRect(X, Y, W, H);
			c.strokeStyle = 'rgba(255,250,235,0.5)';
			c.lineWidth = 1;
			for (let i = 0; i < 14; i++) {
				const x = X + r() * W;
				const y = Y + r() * H;
				c.beginPath();
				c.moveTo(x, y);
				c.lineTo(x + (r() - 0.5) * 40, y + r() * 60);
				c.stroke();
			}
			c.strokeStyle = 'rgba(255,250,235,0.45)';
			c.lineWidth = 2;
			c.beginPath();
			c.moveTo(X, Y + H * 0.62);
			c.lineTo(X + W, Y + H * 0.6);
			c.stroke();
			c.strokeStyle = 'rgba(120,80,40,0.35)';
			c.lineWidth = 5;
			c.beginPath();
			c.arc(X + W - 70, Y + 70, 44, 0.3, 5.6);
			c.stroke();
			// hand-written caption on the white border
			c.fillStyle = '#3a3a5a';
			c.font = 'italic 700 44px Georgia, serif';
			c.textAlign = 'center';
			c.fillText('LAKE CABIN  1974', 256, 586);
		}),
	// other family snapshots (sepia or faded colour), seeded per frame
	snapshot: (seed: number) =>
		paint(`telSnap${seed}`, 256, 300, (c, r) => {
			c.fillStyle = '#efe7d6';
			c.fillRect(0, 0, 256, 300);
			const sep = seed % 2 === 0;
			const bg = sep ? ['#b59a74', '#8e7656'] : ['#8fb0c4', '#6c8a5a'];
			c.fillStyle = bg[0];
			c.fillRect(16, 16, 224, 230);
			c.fillStyle = bg[1];
			c.fillRect(16, 150, 224, 96);
			const n = 1 + (seed % 3) + Math.floor(r() * 2);
			for (let i = 0; i < n; i++) {
				const x = 40 + (i + 0.5) * (180 / n) + (r() - 0.5) * 10;
				const h = 70 + r() * 50;
				c.fillStyle = sep ? shadeHex('#5a4630', 1, r, 0.15) : ['#b0413a', '#3a5a8a', '#d9a03a', '#5a8a4a'][Math.floor(r() * 4)];
				c.fillRect(x - 13, 230 - h, 26, h - 18);
				c.fillStyle = sep ? '#d6bf98' : '#e8c29a';
				c.beginPath();
				c.arc(x, 230 - h - 6, 12, 0, Math.PI * 2);
				c.fill();
			}
			const v = c.createRadialGradient(128, 130, 40, 128, 130, 170);
			v.addColorStop(0, 'rgba(0,0,0,0)');
			v.addColorStop(1, 'rgba(60,40,20,0.45)');
			c.fillStyle = v;
			c.fillRect(16, 16, 224, 230);
			c.fillStyle = '#4a4a60';
			c.font = 'italic 22px Georgia, serif';
			c.textAlign = 'center';
			c.fillText(['Ray & dad', 'summer 71', 'the dock', 'Mom 1980', 'fishing!', 'X-mas'][seed % 6], 128, 280);
		}),
	// closet door, the living-room side: three rules scratched into the dark wood
	rulesDoor: () =>
		paint('telRules3', 512, 1024, (c, r) => {
			const bw = 512 / 4;
			for (let i = 0; i < 4; i++) {
				c.fillStyle = shadeHex('#5a3a22', 1, r, 0.08);
				c.fillRect(i * bw, 0, bw, 1024);
				grain(c, r, i * bw + 4, 0, bw - 8, 1024, 9, 'rgba(30,18,8,0.9)', false);
				c.fillStyle = 'rgba(20,12,6,0.9)';
				c.fillRect(i * bw, 0, 4, 1024);
			}
			const lines = ['1. NEVER PLAY', 'TELEPHONE', 'IN THE DARK', '', '2. IT LEARNS', 'EVERY VOICE', 'THAT WHISPERS', '', '3. NEVER OPEN', 'THE DOOR FOR A', 'VOICE FROM', 'THE GAME'];
			c.textAlign = 'center';
			c.font = '700 46px "Courier New", monospace';
			lines.forEach((s, i) => {
				const y = 150 + i * 50;
				const jx = (r() - 0.5) * 8;
				c.save();
				c.translate(256 + jx, y);
				c.rotate((r() - 0.5) * 0.04);
				// scratched: a pale cut with a dark shadow edge
				c.fillStyle = 'rgba(20,10,4,0.9)';
				c.fillText(s, 2, 3);
				c.fillStyle = '#e3c9a0';
				c.fillText(s, 0, 0);
				c.restore();
			});
			// claw scratches all the way down the lower half (someone small, trying to get out)
			for (let g = 0; g < 12; g++) {
				const x0 = 50 + r() * 400;
				const y0 = 765 + r() * 50;
				const len = 70 + r() * 110;
				for (let f = 0; f < 4; f++) {
					const x = x0 + f * 10;
					c.strokeStyle = 'rgba(20,10,4,0.9)';
					c.lineWidth = 4;
					c.beginPath();
					c.moveTo(x + 1, y0 + 2);
					c.quadraticCurveTo(x + 6, y0 + len * 0.5, x + (r() - 0.5) * 10, y0 + len);
					c.stroke();
					c.strokeStyle = '#d8b88c';
					c.lineWidth = 2;
					c.beginPath();
					c.moveTo(x, y0);
					c.quadraticCurveTo(x + 5, y0 + len * 0.5, x + (r() - 0.5) * 10, y0 + len - 2);
					c.stroke();
				}
			}
			// and right at the bottom, small and wobbly: a name
			c.save();
			c.translate(256, 985);
			c.rotate(-0.03);
			c.font = '700 34px "Courier New", monospace';
			c.textAlign = 'center';
			c.fillStyle = 'rgba(20,10,4,0.9)';
			c.fillText('P  I  P', 2, 2);
			c.fillStyle = '#ecd3aa';
			c.fillText('P  I  P', 0, 0);
			c.restore();
		}),
	// closet door, the inside: claw scratches all the way down, and P I P carved small at the bottom
	scratchDoor: () =>
		paint('telScratch', 512, 1024, (c, r) => {
			const bw = 512 / 4;
			for (let i = 0; i < 4; i++) {
				c.fillStyle = shadeHex('#4e3220', 1, r, 0.08);
				c.fillRect(i * bw, 0, bw, 1024);
				grain(c, r, i * bw + 4, 0, bw - 8, 1024, 9, 'rgba(30,18,8,0.9)', false);
				c.fillStyle = 'rgba(20,12,6,0.9)';
				c.fillRect(i * bw, 0, 4, 1024);
			}
			for (let g = 0; g < 26; g++) {
				const x0 = 60 + r() * 380;
				const y0 = 380 + r() * 420;
				const len = 120 + r() * 220;
				for (let f = 0; f < 4; f++) {
					const x = x0 + f * 11;
					c.strokeStyle = 'rgba(20,10,4,0.9)';
					c.lineWidth = 4;
					c.beginPath();
					c.moveTo(x + 1, y0 + 2);
					c.quadraticCurveTo(x + 6, y0 + len * 0.5, x + (r() - 0.5) * 10, y0 + len);
					c.stroke();
					c.strokeStyle = '#d8b88c';
					c.lineWidth = 2;
					c.beginPath();
					c.moveTo(x, y0);
					c.quadraticCurveTo(x + 5, y0 + len * 0.5, x + (r() - 0.5) * 10, y0 + len - 2);
					c.stroke();
				}
			}
			c.save();
			c.translate(256, 975);
			c.font = '700 38px "Courier New", monospace';
			c.textAlign = 'center';
			c.fillStyle = 'rgba(20,10,4,0.9)';
			c.fillText('P I P', 2, 2);
			c.fillStyle = '#e8cfa6';
			c.fillText('P I P', 0, 0);
			c.restore();
		}),
	// small white bathroom tiles, worn grout
	tiles: (rep: [number, number]) =>
		paint('telTiles', 256, 256, (c, r) => {
			c.fillStyle = '#9aa39e';
			c.fillRect(0, 0, 256, 256);
			for (let i = 0; i < 8; i++)
				for (let j = 0; j < 8; j++) {
					c.fillStyle = shadeHex('#dfe6e2', 1, r, 0.04);
					c.fillRect(i * 32 + 2, j * 32 + 2, 28, 28);
				}
		}, rep),
	// rain running down a window
	glass: () =>
		paint('telGlass', 256, 512, (c, r) => {
			c.clearRect(0, 0, 256, 512);
			c.fillStyle = 'rgba(40,60,90,0.35)';
			c.fillRect(0, 0, 256, 512);
			for (let i = 0; i < 40; i++) {
				const x = r() * 256;
				let y = r() * 400;
				c.strokeStyle = 'rgba(200,220,255,0.5)';
				c.lineWidth = 1 + r() * 1.5;
				c.beginPath();
				c.moveTo(x, y);
				const len = 30 + r() * 120;
				c.lineTo(x + (r() - 0.5) * 6, y + len);
				c.stroke();
				y += len;
				c.fillStyle = 'rgba(220,235,255,0.6)';
				c.beginPath();
				c.arc(x, y, 2.4, 0, Math.PI * 2);
				c.fill();
			}
			for (let i = 0; i < 160; i++) {
				c.fillStyle = 'rgba(220,235,255,0.45)';
				c.beginPath();
				c.arc(r() * 256, r() * 512, 0.8 + r() * 1.6, 0, Math.PI * 2);
				c.fill();
			}
		}),
	// night storm sky over the lake
	nightSky: () =>
		paint('telSky2', 1024, 512, (c, r) => {
			const g = c.createLinearGradient(0, 0, 0, 512);
			g.addColorStop(0, '#101c3e');
			g.addColorStop(0.55, '#27407a');
			g.addColorStop(1, '#4a64a0');
			c.fillStyle = g;
			c.fillRect(0, 0, 1024, 512);
			// storm clouds: soft lighter blobs
			for (let i = 0; i < 46; i++) {
				const x = r() * 1024;
				const y = 50 + r() * 300;
				const gg = c.createRadialGradient(x, y, 0, x, y, 70 + r() * 150);
				gg.addColorStop(0, 'rgba(120,140,190,0.42)');
				gg.addColorStop(1, 'rgba(120,140,190,0)');
				c.fillStyle = gg;
				c.fillRect(0, 0, 1024, 512);
			}
			// the moon behind thin cloud (north, over the lake: u ~ 0.75)
			const mx = 770;
			const my = 150;
			const mg = c.createRadialGradient(mx, my, 0, mx, my, 120);
			mg.addColorStop(0, 'rgba(235,240,255,0.95)');
			mg.addColorStop(0.12, 'rgba(210,222,255,0.8)');
			mg.addColorStop(0.3, 'rgba(150,170,230,0.35)');
			mg.addColorStop(1, 'rgba(150,170,230,0)');
			c.fillStyle = mg;
			c.fillRect(0, 0, 1024, 512);
			for (let i = 0; i < 70; i++) {
				c.fillStyle = `rgba(230,236,255,${0.3 + r() * 0.5})`;
				c.fillRect(r() * 1024, r() * 200, 1.5, 1.5);
			}
		}),
};
