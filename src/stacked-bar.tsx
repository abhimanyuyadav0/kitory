import { useState, type CSSProperties, type ReactNode } from 'react';
import { cx, moveFocus, parts, useProps, type PartProps } from './lib.js';

export interface BarPart {
  name: string;
  value: number;
  /** Any CSS colour. Leave it out for the tested colours. */
  color?: string;
}
export type StackedBarPart = 'title' | 'note' | 'track' | 'part' | 'names' | 'row' | 'name' | 'value';
export interface StackedBarProps<T extends BarPart = BarPart> extends PartProps<StackedBarPart> {
  title?: ReactNode;
  note?: ReactNode;
  parts: T[];
  /** What a full bar stands for. The sum of the parts when left out. */
  total?: number;
  /** Names what is left when `total` is larger than the sum. */
  restLabel?: string;
  format?: (value: number, share: number) => string;
  /** "words" is a card with names and numbers. "small" is only the bar. */
  look?: 'words' | 'small';
  /** What the bar shows, for screen readers. Needed with `look="small"`. */
  label?: string;
  onPartPress?: (part: T) => void;
  emptyText?: string;
  /** Turn off the card around `look="words"`, for use inside another `Card`. */
  card?: boolean;
  className?: string;
  style?: CSSProperties;
}

const amount = (n: number) => (n > 0 && Number.isFinite(n) ? n : 0);
/* Whole percents that add up to exactly 100: round down, then give what is left to the largest remainders. */
const shares = (values: number[], total: number) => {
  if (!total) return values.map(() => 0);
  const exact = values.map((v) => (v * 100) / total);
  const out = exact.map(Math.floor);
  const order = exact.map((v, i) => i).sort((a, b) => exact[b] - out[b] - (exact[a] - out[a]) || a - b);
  for (let k = 0, left = 100 - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k]]++;
  return out;
};
const colour = (i: number, own?: string) => own ?? `var(--brickory-color-chart-${(i % 4) + 1})`;

/** One bar in parts that add up to a whole. */
export function StackedBar<T extends BarPart = BarPart>(props: StackedBarProps<T>) {
  const p = useProps('StackedBar', props) as StackedBarProps<T>;
  const {
    title, note, restLabel, format = (v: number, share: number) => `${v.toLocaleString('en-IN')}, ${share}%`, look = 'words', label, onPartPress,
    emptyText = 'Nothing to show yet', card = true, className, style,
  } = p;
  const list = p.parts;
  const s = parts<StackedBarPart>('brickory-stacked-bar', p);
  const values = list.map((x) => amount(x.value));
  const sum = values.reduce((a, b) => a + b, 0);
  const total = Math.max(amount(p.total ?? 0), sum);
  const rest = total - sum;
  const share = shares([...values, rest], total);
  const said = list.map((x, i) => `${x.name} ${format(values[i], share[i])}`);
  if (restLabel && rest > 0) said.push(`${restLabel} ${format(rest, share[list.length])}`);
  const words = total ? said.join('; ') : emptyText;

  const [hint, setHint] = useState<{ i: number; x: number; at: 'start' | 'middle' | 'end' } | null>(null);
  const [tab, setTab] = useState(0);
  const show = (i: number, el: HTMLElement) => {
    const x = el.offsetLeft + el.offsetWidth / 2;
    const w = el.offsetParent?.clientWidth || 1;
    setHint({ i, x, at: x < w * 0.25 ? 'start' : x > w * 0.75 ? 'end' : 'middle' });
  };
  const drawn = list.map((_, i) => i).filter((i) => values[i] > 0);
  const tabbed = drawn.includes(tab) ? tab : drawn[0];

  const bar = (
    <div className="brickory-stacked-bar__bar" onPointerLeave={() => setHint(null)}>
      <div {...s('track')} data-empty={!total || undefined} {...(onPartPress ? { role: 'group', 'aria-label': label ?? (typeof title === 'string' ? title : undefined), onKeyDown: (e) => { moveFocus(e, 'button', 'x'); } } : { 'aria-hidden': true })}>
        {drawn.map((i) => {
          const El = (onPartPress ? 'button' : 'span') as 'button';
          const own = s('part');
          return (
            <El key={i} {...own} style={{ flexGrow: (values[i] / total) * 100, '--_color': colour(i, list[i].color), ...own.style } as CSSProperties} data-again={i >= 4 || undefined}
              {...(onPartPress ? { type: 'button' as const, tabIndex: i === tabbed ? 0 : -1, 'aria-label': `${list[i].name}, ${format(values[i], share[i])}`, onFocus: (e) => { setTab(i); show(i, e.currentTarget); }, onBlur: () => setHint(null) } : {})}
              onPointerEnter={(e) => show(i, e.currentTarget)}
              onClick={(e) => { show(i, e.currentTarget); onPartPress?.(list[i]); }} />
          );
        })}
        {rest > 0 && <span className="brickory-stacked-bar__rest" style={{ flexGrow: (rest / total) * 100 }} />}
      </div>
      {hint && values[hint.i] > 0 && (
        <div className="brickory-chart__hint brickory-stacked-bar__hint" role="status" data-at={hint.at} style={{ left: hint.x }}>
          <span>{list[hint.i].name}</span><strong>{format(values[hint.i], share[hint.i])}</strong>
        </div>
      )}
    </div>
  );

  if (look === 'small') {
    return (
      <div className={cx('brickory-stacked-bar', className)} style={style} data-look="small">
        <span className="brickory-spoken">{label ? `${label}: ${words}` : words}</span>
        {bar}
      </div>
    );
  }
  const head = (part: 'title' | 'note', of: ReactNode) => { const o = s(part, `brickory-chart__${part}`); return of != null && <span {...o}>{of}</span>; };
  const row = (key: string | number, name: string, value: string, swatch: CSSProperties, extra: { again?: boolean; rest?: boolean }) => (
    <li key={key} {...s('row')}>
      <span {...s('name')}><i className="brickory-stacked-bar__swatch" style={swatch} data-again={extra.again || undefined} data-rest={extra.rest || undefined} aria-hidden />{name}</span>
      <strong {...s('value')}>{value}</strong>
    </li>
  );
  return (
    <figure className={cx('brickory-stacked-bar brickory-chart', card && 'brickory-card', className)} style={style} data-look="words" data-plain={!card || undefined} aria-label={label}>
      {(title != null || note != null) && <figcaption className="brickory-chart__header">{head('title', title)}{head('note', note)}</figcaption>}
      {bar}
      {total ? (
        <ul {...s('names', 'brickory-chart__parts')}>
          {list.map((x, i) => row(i, x.name, format(values[i], share[i]), { '--_color': colour(i, x.color) } as CSSProperties, { again: i >= 4 }))}
          {restLabel && rest > 0 && row('rest', restLabel, format(rest, share[list.length]), {}, { rest: true })}
        </ul>
      ) : <div className="brickory-stacked-bar__empty">{emptyText}</div>}
    </figure>
  );
}
