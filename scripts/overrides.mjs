/* Writes OVERRIDES.md: the guide, then a list of every variable, read from the CSS itself. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tokensCss } from './tokens.mjs';
const found = new Map();
for (const f of readdirSync('styles')) {
  const css = readFileSync('styles/' + f, 'utf8');
  for (let i = css.indexOf('var(--brickory-'); i >= 0; i = css.indexOf('var(--brickory-', i + 1)) {
    let d = 0, j = i + 3;
    do { if (css[j] === '(') d++; if (css[j] === ')') d--; j++; } while (d);
    const [, k, back] = css.slice(i + 4, j - 1).match(/^(--brickory-[\w-]+)(?:,\s*([\s\S]*))?$/);
    if (back && !found.has(k)) found.set(k, back.replace(/var\((--brickory-[\w-]+)\)/g, '$1').replace(/var\(--_[\w-]+\)/g, 'set by the kind'));
  }
}
const groups = {};
for (const [k, v] of [...found].sort()) {
  if (k === '--brickory-icon-size') continue;
  const two = k.match(/^--brickory-(icon-button|nav-item|top-bar|tab-bar|list-item|side-panel|bottom-sheet|file-upload|code-input|number-card|choice-card|company-switcher|drag-list|event-calendar|project-timeline|horizontal-bar-chart|tag-field|file-item|split-view|stacked-bar|small-chart)-/);
  const g = two?.[1] ?? k.split('-')[3];
  (groups[g] ??= []).push(`| \`${k}\` | \`${v}\` |`);
}
const small = Object.entries(groups);
const roles = [...new Set([...tokensCss().matchAll(/--brickory-color-[\w-]+/g)].map((m) => m[0]))];
const guide = readFileSync('scripts/overrides.md', 'utf8');
writeFileSync('OVERRIDES.md', guide.replace('{{ROLES}}', roles.map((r) => '`' + r.slice("--brickory-color-".length) + '`').join(' ')).replace('{{COUNT}}', String(found.size))
  .replace('{{VARS}}', small.map(([g, r]) => `### ${g[0].toUpperCase() + g.slice(1).replaceAll('-', ' ')}\n\n| Variable | If you leave it out |\n| --- | --- |\n${r.join('\n')}`).join('\n\n')));
console.log('OVERRIDES.md:', found.size, 'component variables');
