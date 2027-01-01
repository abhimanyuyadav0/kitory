// The same names and values as the variables in the Brickory Figma file.
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const RAMPS = {
  blue: 'F2F7FF E2EEFF C5DDFE 9DC5FE 71A6F1 5087D3 3368B2 205397 123E79 082B59 041937',
  green: 'EBFBF4 DAF4E9 BAE7D4 8FD3B9 5FB999 369A7A 017C5D 05634A 014C38 003627 002015',
  brick: 'FFF4F0 FFE7DE FECFBC FBAD8F E78862 C8673F A7491F 8B3509 6D2500 4F1800 310B00',
  gray: 'F6F7F8 EBEDF0 D8DBDF BEC3C9 9FA5AD 81878F 646971 4F545B 3C4046 292D32 171A1D',
  red: 'FFF4F4 FFE6E6 FECCCD FEA8AA FF6F7A E14759 BD1F3D 9E062C 7B0120 590015 390009',
  amber: 'FFF5E9 FEEACE F6D5A8 EAB973 D59734 B2790D 8D5E00 714B03 573901 3F2700 261500',
  teal: 'EAFAFE D7F2FA B6E4F0 88CFE1 54B4CA 2695AC 03768A 065E6E 024855 00333D 001E25',
  plum: 'FFF3F9 FFE4F2 FBCAE5 F1A9D1 DB84B6 BC6398 9B467A 813263 66224D 4A1537 2D0A20',
};
const INK = { 50: 50, 100: 100, 200: 200, 300: 50, 400: 100, 500: 600, 600: 900, 700: 950, 800: 900, 900: 800, 950: 950 };

// role: [light, dark]
const ROLES = {
  'bg-page': ['gray-50', 'gray-950'],
  'bg-surface': ['white', 'gray-900'],
  'bg-raised': ['white', 'gray-800'],
  'bg-sunken': ['gray-100', 'gray-950'],
  'bg-hover': ['gray-100', 'gray-800'],
  'bg-disabled': ['gray-100', 'gray-800'],
  'bg-track': ['gray-200', 'gray-700'],
  'bg-inverse': ['gray-900', 'gray-100'],
  'bg-scrim': ['black', 'black'],
  'bg-brand': ['brand-600', 'brand-400'],
  'bg-brand-hover': ['brand-700', 'brand-300'],
  'bg-brand-soft': ['brand-100', 'brand-900'],
  'bg-danger': ['red-600', 'red-400'],
  'bg-danger-hover': ['red-700', 'red-300'],
  'bg-danger-soft': ['red-100', 'red-900'],
  'bg-success': ['green-600', 'green-400'],
  'bg-success-soft': ['green-100', 'green-900'],
  'bg-warning': ['amber-400', 'amber-400'],
  'bg-warning-soft': ['amber-100', 'amber-900'],
  'bg-info': ['teal-600', 'teal-400'],
  'bg-info-soft': ['teal-100', 'teal-900'],
  'text-default': ['gray-900', 'gray-50'],
  'text-muted': ['gray-700', 'gray-300'],
  'text-subtle': ['gray-600', 'gray-400'],
  'text-disabled': ['gray-500', 'gray-500'],
  'text-inverse': ['white', 'gray-900'],
  'text-on-brand': ['white', 'brand-950'],
  'text-on-danger': ['white', 'red-950'],
  'text-brand': ['brand-700', 'brand-300'],
  'text-success': ['green-800', 'green-200'],
  'text-warning': ['amber-800', 'amber-200'],
  'text-danger': ['red-700', 'red-200'],
  'text-info': ['teal-800', 'teal-200'],
  'border-default': ['gray-200', 'gray-700'],
  'border-strong': ['gray-500', 'gray-500'],
  'border-brand': ['brand-600', 'brand-400'],
  'border-danger': ['red-600', 'red-400'],
  'border-focus': ['brand-500', 'brand-300'],
  'chart-1': ['blue-600', 'blue-500'],
  'chart-2': ['green-500', 'green-500'],
  'chart-3': ['amber-500', 'amber-500'],
  'chart-4': ['plum-600', 'plum-500'],
};
const v = (n) => `var(--brickory-${n})`;
const line = (k, val) => `  --brickory-${k}: ${val};`;
const roles = (i) => Object.entries(ROLES).map(([k, p]) => line('color-' + k, v(p[i]))).join('\n');
const brand = (r) => STEPS.map((s) => line('brand-' + s, v(r === 'ink' ? 'gray-' + INK[s] : r + '-' + s))).join('\n');

/* Size/line height. In rem, so they follow the text size people set in their browser. */
const text = { display: [40, 48], 'title-large': [28, 36], 'title-medium': [22, 30], heading: [18, 26], body: [16, 24], small: [14, 20], caption: [13, 18] };

export function tokensCss() {
  const ramps = Object.entries(RAMPS)
    .map(([k, hex]) => hex.split(' ').map((h, i) => line(`${k}-${STEPS[i]}`, '#' + h)).join('\n'))
    .join('\n');
  // Roles are declared again wherever a theme or mode is set, so they pick up the nearest values.
  const any = '[data-brickory-theme], [data-brickory-mode]';
  return `/* Brickory tokens. Made by scripts/tokens.mjs, from the Figma variables. */
:root {
${ramps}
${line('white', '#FFFFFF')}
${line('black', '#0A0D12')}
${[0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64].map((x) => line('space-' + x, x ? x + 'px' : '0')).join('\n')}
${line('radius-none', '0')}
${line('radius-small', '6px')}
${line('radius-medium', '8px')}
${line('radius-large', '14px')}
${line('radius-full', '999px')}
${line('control-small', '32px')}
${line('control-medium', '40px')}
${line('control-large', '48px')}
${line('font-family', '"Anek Latin", system-ui, -apple-system, "Segoe UI", sans-serif')}
${line('shadow-small', '0 1px 2px rgb(10 13 18 / .08)')}
${line('shadow-medium', '0 2px 4px rgb(10 13 18 / .06), 0 6px 16px rgb(10 13 18 / .1)')}
${line('shadow-large', '0 4px 8px rgb(10 13 18 / .06), 0 18px 48px rgb(10 13 18 / .18)')}
${line('speed', '140ms')}
${Object.entries(text).map(([k, [f, l]]) => line('text-' + k, `${f / 16}rem/${l / 16}rem`)).join('\n')}
${line('popup-gap', '4px')}
${line('layer-popup', '1000')}
${line('layer-toast', '1100')}
}

:root, [data-brickory-theme="blue"] {
${brand('blue')}
}
[data-brickory-theme="green"] {
${brand('green')}
}
[data-brickory-theme="brick"] {
${brand('brick')}
}
[data-brickory-theme="ink"] {
${brand('ink')}
}

:root, ${any} {
  color-scheme: light;
${roles(0)}
}
[data-brickory-mode="dark"], [data-brickory-mode="dark"] [data-brickory-theme]:not([data-brickory-mode]) {
  color-scheme: dark;
${roles(1)}
}
@media (prefers-color-scheme: dark) {
  [data-brickory-mode="system"], [data-brickory-mode="system"] [data-brickory-theme]:not([data-brickory-mode]) {
    color-scheme: dark;
${roles(1).replace(/^/gm, '  ')}
  }
}
`;
}
