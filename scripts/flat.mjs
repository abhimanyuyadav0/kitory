/**
 * Gives every selector the weight of exactly one class, so one class of yours is always enough to win.
 * `.brickory-a[data-x] .brickory-b:hover::before` becomes
 * `.brickory-b:where(.brickory-a[data-x] .brickory-b:hover)::before`.
 */
const split = (s, at) => {
  const out = [''];
  let deep = 0, q = '';
  for (const c of s) {
    if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c;
    else if (c === '(' || c === '[') deep++;
    else if (c === ')' || c === ']') deep--;
    if (c === at && !deep && !q) out.push(''); else out[out.length - 1] += c;
  }
  return out;
};
export function flatSelector(sel) {
  const [, main, pseudo = ''] = sel.trim().match(/^(.*?)(::[\w-]+)?$/s);
  const last = split(main.replace(/\s*>\s*/g, ' > '), ' ').at(-1);
  const subject = last.match(/^\.[\w-]+/)?.[0] ?? last.match(/^[a-z]\w*/)?.[0] ?? '';
  if (subject === main) return sel.trim();
  const alone = subject && split(main, ' ').length === 1;
  return alone ? `${subject}:where(${main.slice(subject.length)})${pseudo}` : `${subject}:where(${main})${pseudo}`;
}
export function flat(css, weightless = false) {
  let keyframes = 0, depth = 0;
  const clean = css.replace(/\/\*[\s\S]*?\*\/\s*/g, '');
  return clean.replace(/([^{};]*)([{};])/g, (all, head, end) => {
    if (end === '}') { depth--; if (keyframes && depth < keyframes) keyframes = 0; return all; }
    if (end === ';') return all;
    depth++;
    const t = head.trim();
    if (t.startsWith('@')) { if (/^@(-webkit-)?keyframes/.test(t)) keyframes = depth; return all; }
    if (keyframes) return all;
    const lead = head.match(/^\s*/)[0];
    return lead + split(t, ',').map((s) => (weightless ? `:where(${s.trim()})` : flatSelector(s))).join(',\n' + lead.replace(/\n/g, '')) + ' {';
  });
}
