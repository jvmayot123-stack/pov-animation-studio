import {continueRender, delayRender} from 'remotion';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/special-elite/400.css';

// canvas textures need the fonts loaded first: hold the render until they are
let started = false;
export const useFonts = () => {
	if (started || typeof document === 'undefined') return;
	started = true;
	const h = delayRender('fonts');
	Promise.all([document.fonts.load('700 100px Fredoka'), document.fonts.load('600 100px Fredoka'), document.fonts.load('400 40px "Special Elite"')])
		.then(() => continueRender(h))
		.catch(() => continueRender(h));
};
