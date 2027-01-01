/* Draws the planning parts with renderToString in the time zone in TZ, and writes test/ssr.html for the browser to take over. */
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const common = { bundle: true, write: false, jsx: 'automatic', target: 'es2020', logLevel: 'error' };
const server = await build({ ...common, platform: 'node', format: 'cjs', stdin: { resolveDir: 'test', loader: 'tsx', contents: "import { renderToString } from 'react-dom/server'; import { Page } from './ssr-page'; module.exports = renderToString(<Page />);" } });
const module_ = { exports: '' };
new Function('require', 'module', server.outputFiles[0].text)(createRequire(import.meta.url), module_);
const html = module_.exports;
const client = await build({ ...common, format: 'iife', define: { 'process.env.NODE_ENV': '"development"' }, stdin: { resolveDir: 'test', loader: 'tsx', contents: "import { hydrateRoot } from 'react-dom/client'; import { Page } from './ssr-page'; hydrateRoot(document.getElementById('app')!, <Page />, { onRecoverableError: (e) => console.error(String(e)) });" } });
writeFileSync('test/ssr.html', `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><div id="app">${html}</div><script>${client.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></body></html>`);
process.stdout.write(JSON.stringify({ offset: new Date(2027, 0, 1).getTimezoneOffset(), html }));
