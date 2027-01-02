/*
 * Run after a build and before publishing. Fails when what the README promises is not in `dist`,
 * or when this version has no entry in the CHANGELOG.
 * `node scripts/check-package.mjs some/other/dist` checks another folder.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const dist = resolve(process.argv[2] ?? 'dist');
const problems = [];

/* The names in the table under "## Components", written as `Name`. */
const readme = readFileSync('README.md', 'utf8');
const table = readme.split(/^## Components$/m)[1]?.split(/^#{2,3} /m)[0] ?? '';
const names = [...new Set([...table.matchAll(/^\|[^|]*\|(.*)\|\s*$/gm)].flatMap((row) => [...row[1].matchAll(/`(\w+)`/g)].map((m) => m[1])))];
if (!names.length) problems.push('README.md has no component table under "## Components".');

const missing = (where, has) => {
  const out = names.filter((n) => !has.has(n));
  if (out.length) problems.push(`${where} does not export: ${out.join(', ')}`);
};
for (const file of ['index.js', 'index.cjs', 'index.d.ts']) {
  if (!existsSync(join(dist, file))) problems.push(`${join(dist, file)} is not there. Run: npm run build`);
}
if (!problems.length) {
  try {
    missing('dist/index.js', new Set(Object.keys(await import(pathToFileURL(join(dist, 'index.js')).href))));
    missing('dist/index.cjs', new Set(Object.keys(createRequire(import.meta.url)(join(dist, 'index.cjs')))));
  } catch (e) {
    problems.push(`dist could not be loaded: ${e.message}`);
  }
  /* The types: ask TypeScript, so a missing .d.ts file behind `export * from` is also found. */
  const entry = join(dist, 'index.d.ts');
  const program = ts.createProgram([entry], { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true, noEmit: true });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entry);
  const symbol = source && checker.getSymbolAtLocation(source);
  missing('The types (dist/index.d.ts)', new Set(symbol ? checker.getExportsOfModule(symbol).map((s) => s.name) : []));
}

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
if (!new RegExp(`^## ${version.replaceAll('.', '\\.')}\\s*$`, 'm').test(readFileSync('CHANGELOG.md', 'utf8')))
  problems.push(`CHANGELOG.md has no entry "## ${version}", the version in package.json.`);

if (problems.length) {
  console.error('The package is not ready to publish:\n' + problems.map((p) => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log(`Package ${version} is complete: ${names.length} names from the README are in both builds and in the types.`);
