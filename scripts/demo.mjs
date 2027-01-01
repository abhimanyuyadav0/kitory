import { build } from 'esbuild';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const js = await build({ entryPoints: ['demo/demo.tsx'], bundle: true, minify: true, write: false, jsx: 'automatic', target: 'es2020', format: 'iife', define: { 'process.env.NODE_ENV': '"production"' } });
const font = readFileSync('node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-wght-normal.woff2').toString('base64');
const code = js.outputFiles[0].text.replaceAll('</script', '<\\/script');
const page = (css) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brickory for React</title>
<style>@font-face{font-family:"Anek Latin";font-weight:100 800;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}</style>
<style>${readFileSync('dist/' + css, 'utf8')}</style><style>${readFileSync('demo/demo.css', 'utf8')}</style></head><body><div id="app"></div><script>${code}</script></body></html>`;
writeFileSync('demo/Brickory demo.html', page('styles.css'));
writeFileSync('test/demo-layer.html', page('styles.layer.css').replace('* { box-sizing: border-box; margin: 0; padding: 0; }', '@layer reset { * { box-sizing: border-box; margin: 0; padding: 0; } }').replace('<style>@layer', '<style>@layer reset;@layer'));
/* A second page for the browser checks, with React's own warnings turned on. */
const harness = await build({ entryPoints: ['test/harness.tsx'], bundle: true, write: false, jsx: 'automatic', target: 'es2020', format: 'iife', define: { 'process.env.NODE_ENV': '"development"' } });
const checks = harness.outputFiles[0].text.replaceAll('</script', '<\\/script');
for (const [name, css] of [['harness.html', 'styles.css'], ['harness-layer.html', 'styles.layer.css']]) {
  const reset = css === 'styles.css' ? '* { box-sizing: border-box; margin: 0; padding: 0; }' : '@layer reset { * { box-sizing: border-box; margin: 0; padding: 0; } }';
  const first = css === 'styles.css' ? '' : '<style>@layer reset;</style>';
  writeFileSync('test/' + name, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checks</title>${first}<style>${readFileSync('dist/' + css, 'utf8')}</style><style>${reset} .h-page { min-height: 100vh; padding: 16px; } .h-def { text-transform: uppercase; } .h-cn { text-decoration-line: underline; } .h-one { background: rgb(9, 9, 9); }</style></head><body><div id="app"></div><script>${checks}</script></body></html>`);
}
console.log('Built demo/Brickory demo.html');
if (!process.env.CI) {
  const file = resolve('demo/Brickory demo.html');
  const [cmd, args] = process.platform === 'darwin' ? ['open', [file]] : process.platform === 'win32' ? ['explorer', [file]] : ['xdg-open', [file]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => console.log(`Could not open a browser. Open this file yourself: ${file}`)).unref();
}
