// renders each unique subtitle frame once as a see-through 4K PNG (skips ones already made)
// usage: [COMP=TelOverlay] node scripts/tel_caps_render.mjs <bundleDir> <caps.json> <outDir> [part] [parts]
import {openBrowser, selectComposition, renderStill} from '@remotion/renderer';
import {readFileSync, existsSync, renameSync} from 'fs';
const [serveUrl, json, outDir, part = '0', parts = '1'] = process.argv.slice(2);
const {reps} = JSON.parse(readFileSync(json, 'utf8'));
const BX = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const browser = await openBrowser('chrome', {browserExecutable: BX, chromiumOptions: {gl: 'angle'}});
const composition = await selectComposition({serveUrl, id: process.env.COMP || 'TelCaps', puppeteerInstance: browser, browserExecutable: BX});
let n = 0;
const t0 = Date.now();
for (let i = +part; i < reps.length; i += +parts) {
	const [, f] = reps[i];
	const out = `${outDir}/s${String(f).padStart(5, '0')}.png`;
	if (existsSync(out)) continue;
	await renderStill({composition, serveUrl, output: out + '.tmp.png', frame: f, imageFormat: 'png', scale: 2, puppeteerInstance: browser, browserExecutable: BX, overwrite: true, logLevel: 'error'});
	renameSync(out + '.tmp.png', out);
	if (++n % 200 === 0) console.log(part, n, ((Date.now() - t0) / n / 1000).toFixed(2), 's/still');
}
await browser.close({silent: true});
console.log('done part', part, n);
