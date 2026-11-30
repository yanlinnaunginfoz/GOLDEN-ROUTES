import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)];
const inline = scripts.filter(([, attrs]) => !/\\bsrc\\s*=/.test(attrs));
if (!inline.length) throw new Error('No inline scripts found in index.html');
for (let i = 0; i < inline.length; i++) {
  try { new Script(inline[i][2], { filename: 'index.html inline script #' + (i + 1) }); }
  catch (err) { console.error(err); process.exitCode = 1; }
}
if (!process.exitCode) console.log('Syntax OK: ' + inline.length + ' inline script(s) checked.');
