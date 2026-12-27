import {KidLook} from '../sign/Kid';

// NEVER PLAY TELEPHONE IN THE DARK: six cousins at Uncle Ray's lake cabin, plus Uncle Ray and Mom.
// Pip's yellow raincoat is the only yellow in the film, so the eye always finds her.
// the Telephone cast's eyes are smaller than the house default (they read too big in this film)
const EYE_K = 0.82;
export const SAM: KidLook = {eyeK: EYE_K, iris: '#6a4426', skin: '#eab892', hair: '#3a2618', hairStyle: 'short', top: '#2f4f8f', hood: true, collar: '#f4f2ec', pants: '#55585e', shoes: '#f2f2f0', soles: '#d9d9d6'};
export const TESSA: KidLook = {eyeK: EYE_K, iris: '#4f7a46', skin: '#f2c9a6', hair: '#6b4226', hairStyle: 'long', tie: '#f6efe0', brows: '#5a3420', top: '#d9483f', stripe: '#f2f2ee', collar: '#f6efe0', pants: '#24345e', shoes: '#f2f2f0', soles: '#d9d9d6'};
export const MILO: KidLook = {eyeK: EYE_K, iris: '#3f78b8', skin: '#f6d8bf', hair: '#a8522a', hairStyle: 'spiky', brows: '#8a3a1a', freckles: true, top: '#7a52c4', turtle: true, pants: '#3a5fa8', shoes: '#2a2a30', soles: '#e8e8e4'};
export const JADA: KidLook = {eyeK: EYE_K, iris: '#3a2416', skin: '#7a4a2e', hair: '#141418', hairStyle: 'puffs', tie: '#f2c94c', top: '#2e9e8a', collar: '#f6efe0', pants: '#4a3a5a', shoes: '#f2f2f0', soles: '#d9d9d6', glasses: '#2a2a30'};
export const BEN: KidLook = {eyeK: EYE_K, iris: '#7a6a3a', skin: '#c98d62', hair: '#17171c', hairStyle: 'cap', cap: '#3a4a6a', top: '#5a6a78', turtle: true, pants: '#2a2a30', shoes: '#4a3424', soles: '#d9d0c0'};
export const PIP: KidLook = {eyeK: EYE_K, iris: '#1c1418', skin: '#f4d6c2', hair: '#2a1e16', hairStyle: 'bob', blush: true, top: '#dba812', raincoat: true, hoodUp: true, drips: true, pants: '#3a3a44', shoes: '#f2c11d', soles: '#c99a14'};
// what the window shows for one lightning flash
export const PIP_DROWNED: KidLook = {...PIP, skin: '#9fb2b6', hair: '#141418', top: '#b39b3c', shoes: '#b39b3c', blush: false, drowned: true};
export const RAY: KidLook = {eyeK: EYE_K, iris: '#5a7088', skin: '#d9a27a', hair: '#77706a', brows: '#4e4944', wrinkles: true, hairStyle: 'short', top: '#8a3a2e', buttons: '#f2e8d8', collar: '#2a2a30', pants: '#3a4a6a', shoes: '#4a3424', soles: '#2a1e16', adult: true};
export const MOM: KidLook = {eyeK: EYE_K, iris: '#5a4026', skin: '#f2c9a6', hair: '#6b4226', hairStyle: 'long', top: '#5fb6e8', buttons: '#f6efe0', collar: '#f6efe0', pants: '#24345e', shoes: '#2a2a30', adult: true};
// body scale: Pip is small (7), Tessa is the oldest (14)
export const SCALE: Record<string, number> = {SAM: 1, TESSA: 1.07, MILO: 1, JADA: 0.98, BEN: 0.97, PIP: 0.8, RAY: 1, MOM: 1};
