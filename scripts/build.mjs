import { build } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tokensCss } from './tokens.mjs';
import { flat } from './flat.mjs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/css/layer', { recursive: true });

const common = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  external: ['react', 'react-dom', 'react/jsx-runtime'],
  jsx: 'automatic',
  target: 'es2020',
  banner: { js: '"use client";' },
};
await build({ ...common, format: 'esm', outfile: 'dist/index.js' });
await build({ ...common, format: 'cjs', outfile: 'dist/index.cjs' });

/* Tokens weigh nothing, so your `:root { --brickory-…: … }` wins in any order. */
const css = [['tokens', 'brickory.tokens', flat(tokensCss(), true)]];
for (const f of readdirSync('styles').filter((f) => f.endsWith('.css')).sort()) {
  const name = f.replace(/^\d+-|\.css$/g, '');
  css.push([name, name === 'base' ? 'brickory.base' : 'brickory.components', flat(readFileSync('styles/' + f, 'utf8'))]);
}
const order = '@layer brickory.tokens, brickory.base, brickory.components;\n';
const layer = ([, l, body]) => `@layer ${l} {\n${body}}\n`;
for (const c of css) {
  writeFileSync(`dist/css/${c[0]}.css`, c[2]);
  writeFileSync(`dist/css/layer/${c[0]}.css`, order + layer(c));
}
writeFileSync('dist/styles.css', css.map((c) => c[2]).join('\n'));
writeFileSync('dist/styles.layer.css', order + css.map(layer).join(''));
console.log('built', css.length, 'css files');
