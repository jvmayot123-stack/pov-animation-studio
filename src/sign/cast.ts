import {KidLook} from './Kid';
import {hash} from './kit';

// the same kids as Parts 1-3, dressed for a rainy afternoon
export const LEO: KidLook = {skin: '#f6cfa8', hair: '#17171c', hairStyle: 'short', top: '#2f9a4a', turtle: true, pants: '#c8a77a', shoes: '#d8312c', soles: '#f6f6f2', backpack: '#34466a'};
export const MIA: KidLook = {skin: '#f2b98e', hair: '#a14a22', hairStyle: 'long', tie: '#f08ab8', brows: '#8a3a1a', top: '#17a3ad', stripe: '#f2f2ee', collar: '#f6efe0', pants: '#24345e', shoes: '#f2f2f0', soles: '#d9d9d6', backpack: '#f08ab8'};
export const AVA: KidLook = {skin: '#7e4b2c', hair: '#141418', hairStyle: 'bun', tie: '#f2c94c', top: '#f2733f', turtle: true, pants: '#3a5fa8', shoes: '#f2f2f0', backpack: '#7b4bb0', glasses: '#241a22'};
export const OWEN: KidLook = {skin: '#a8714a', hair: '#141418', hairStyle: 'buzz', top: '#3a5fbf', stripe: '#f4f2ea', collar: '#f6efe0', pants: '#8b8f98', shoes: '#1f2740', soles: '#e8e8e4', backpack: '#d23a2e'};
export const STILLWELL: KidLook = {skin: '#d9d3ca', hair: '#b9b7b4', brows: '#d6d1c9', hairStyle: 'oldbun', top: '#e9d82f', collar: '#f2f2ee', pants: '#1f2236', shoes: '#18181c', gloves: '#f4f4f1', glasses: '#e3cb84', bigEyes: 0.93, adult: true, old: true, vest: true, badges: true, whistle: true};

// the rest of the school: deterministic variety (no saturated reds: red stays red when the world goes grey)
const SKINS = ['#f2c9a6', '#e8b48e', '#c98d62', '#a8714a', '#7a4a2e', '#f6d8bf', '#d9a27a', '#8d5a3a'];
const HAIRS = ['#17171c', '#3a2618', '#6b4226', '#a8522a', '#d6b25e', '#2a1e16', '#14141a'];
const STYLES: KidLook['hairStyle'][] = ['short', 'bob', 'curly', 'buzz', 'bun', 'puffs', 'long', 'buzz', 'cap', 'short'];
const TOPS = ['#3c6fd1', '#2e9e8a', '#f0a830', '#7a52c4', '#3aa04c', '#e86fa6', '#4a5a78', '#f2d24a', '#5fb6e8', '#8a6a4a', '#c9d2dc', '#2f4f8f'];
const PANTS = ['#24345e', '#3a5fa8', '#55585e', '#2a2a30', '#8b8f98', '#6b5a48'];
const PACKS = ['#2f4f8f', '#7b4bb0', '#2e9e8a', '#f0a830', '#3a3a44', '#e86fa6', '#4a8a4a'];
export const extraLook = (i: number): KidLook => {
	const h = (k: number) => hash(i * 13.37 + k * 7.1);
	return {
		skin: SKINS[Math.floor(h(1) * SKINS.length)],
		hair: HAIRS[Math.floor(h(2) * HAIRS.length)],
		hairStyle: STYLES[Math.floor(h(3) * STYLES.length)],
		top: TOPS[Math.floor(h(4) * TOPS.length)],
		pants: PANTS[Math.floor(h(5) * PANTS.length)],
		shoes: h(6) > 0.5 ? '#f2f2f0' : '#2a2a30',
		backpack: h(7) > 0.25 ? PACKS[Math.floor(h(8) * PACKS.length)] : undefined,
		cap: TOPS[Math.floor(h(9) * TOPS.length)],
		hood: h(10) > 0.7,
		glasses: h(11) > 0.85 ? '#2a2a30' : undefined,
	};
};
