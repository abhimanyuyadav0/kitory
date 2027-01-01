import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx, parts, useProps, type PartProps } from './lib.js';

type ChartPart = 'header' | 'title' | 'note' | 'legend' | 'plot' | 'hint';
export interface Series { name: string; values: (number | null)[]; /** Any CSS colour. Leave out for the tested colours. */ color?: string }
interface Base extends PartProps<ChartPart> {
  title: string;
  note?: ReactNode;
  height?: number;
  format?: (n: number) => string;
  /** Adds a button that shows the same numbers as a table. */
  tableLabel?: string;
  className?: string;
  style?: CSSProperties;
}
const colour = (i: number, one: boolean, own?: string) => own ?? (one ? 'var(--brickory-chart-one, var(--brickory-color-bg-brand))' : `var(--brickory-color-chart-${(i % 4) + 1})`);
/** A round number at or above the largest value. */
export const niceMax = (n: number) => {
  if (n <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= n * 0.999)!;
};
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(480);
  useEffect(() => {
    if (!ref.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.max(160, e.contentRect.width)));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}
function Frame({ kind, title, note, legend, children, table, tableLabel = 'Show as table', className, style, classNames, styles }: Omit<Base, 'format' | 'height'> & { kind: string; legend?: { name: string; color: string }[]; children: ReactNode; table: { head: string[]; rows: string[][] } }) {
  const s = parts<ChartPart>('brickory-chart', { classNames, styles });
  return (
    <figure className={cx('brickory-chart brickory-card', className)} style={style} data-chart={kind}>
      <figcaption {...s('header')}><span {...s('title')}>{title}</span>{note != null && <span {...s('note')}>{note}</span>}</figcaption>
      {legend && <div {...s('legend')}>{legend.map((l) => <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>)}</div>}
      {children}
      <details className="brickory-chart__table"><summary>{tableLabel}</summary><table><thead><tr>{table.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></details>
    </figure>
  );
}
export interface XYChartProps extends Base { labels: string[]; series: Series[]; max?: number }

function XY({ kind, ...p }: XYChartProps & { kind: 'bar' | 'line' }) {
  const { title, labels, series, height = 200, format = (n: number) => n.toLocaleString('en-IN'), max, classNames, styles } = p;
  const [ref, w] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const id = useId();
  const s = parts<ChartPart>('brickory-chart', { classNames, styles });
  const one = series.length === 1;
  const top = max ?? niceMax(Math.max(0, ...series.flatMap((x) => x.values.map((v) => v ?? 0))));
  const ticks = [0, top / 2, top];
  const left = Math.max(...ticks.map((t) => format(t).length)) * 7.5 + 10;
  const t0 = 22, h = height, step = (w - left) / Math.max(1, labels.length);
  const X = (i: number) => left + step * i + step / 2;
  const Y = (v: number) => t0 + h - (v / top) * h;
  const every = Math.ceil((Math.max(...labels.map((l) => l.length)) * 7 + 10) / step);
  const cols = series.map((x, i) => colour(i, one, x.color));
  const best = one ? series[0].values.reduce<number>((b, v, i, a) => ((v ?? -1) > (a[b] ?? -1) ? i : b), 0) : -1;
  const bw = Math.min(24, (step * 0.7 - (series.length - 1) * 2) / series.length);
  const lineLabel = kind === 'line' && at === null;
  return (
    <Frame {...p} kind={kind} legend={one ? undefined : series.map((x, i) => ({ name: x.name, color: cols[i] }))} table={{ head: ['', ...series.map((x) => x.name)], rows: labels.map((l, i) => [l, ...series.map((x) => (x.values[i] == null ? '–' : format(x.values[i]!)))]) }}>
      <div ref={ref} {...s('plot')} tabIndex={0} role="group" aria-label={`${title}. ${labels.length} points. Use the arrow keys.`} aria-describedby={at !== null ? id : undefined}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(labels.length - 1, Math.floor((e.clientX - r.left - left) / step)))); }}
        onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(labels.length - 1, (at ?? (d > 0 ? -1 : labels.length)) + d))); } }}>
        <svg width={w} height={h + t0 + 26} aria-hidden>
          {ticks.map((t) => <g key={t}><line className="brickory-chart__grid" x1={left} x2={w} y1={Y(t)} y2={Y(t)} /><text className="brickory-chart__tick" x={0} y={Y(t) + 4}>{format(t)}</text></g>)}
          {labels.map((l, i) => i % every === 0 && <text key={i} className="brickory-chart__tick" x={X(i)} y={t0 + h + 20} textAnchor="middle">{l}</text>)}
          {kind === 'line' && at !== null && <line className="brickory-chart__cross" x1={X(at)} x2={X(at)} y1={t0} y2={t0 + h} />}
          {kind === 'bar' && series.map((x, k) => x.values.map((v, i) => {
            if (!v) return null;
            const bx = X(i) - (bw * series.length + 2 * (series.length - 1)) / 2 + k * (bw + 2), y = Y(v), r = Math.min(4, bw / 2, t0 + h - y);
            return <path key={k + '-' + i} className="brickory-chart__bar" data-dim={(at !== null && at !== i) || undefined} style={{ fill: cols[k] }} d={`M${bx} ${t0 + h}V${y + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${t0 + h}z`} />;
          }))}
          {kind === 'bar' && one && at === null && series[0].values[best] ? <text className="brickory-chart__value" x={X(best)} y={Y(series[0].values[best]!) - 6} textAnchor="middle">{format(series[0].values[best]!)}</text> : null}
          {kind === 'line' && series.map((x, k) => {
            let pen = 'M';
            const d = x.values.map((v, i) => { if (v == null) { pen = 'M'; return ''; } const c = `${pen}${X(i)} ${Y(v)}`; pen = 'L'; return c; }).join('');
            const last = x.values.reduce<number>((b, v, i) => (v != null ? i : b), 0);
            const dot = at ?? last;
            return <g key={k}><path className="brickory-chart__line" style={{ stroke: cols[k] }} d={d} />{x.values[dot] != null && <circle className="brickory-chart__dot" style={{ fill: cols[k] }} cx={X(dot)} cy={Y(x.values[dot]!)} r={5} />}{lineLabel && x.values[last] != null && <text className="brickory-chart__value" x={X(last)} y={Y(x.values[last]!) - 12} textAnchor="middle">{format(x.values[last]!)}</text>}</g>;
          })}
        </svg>
        {at !== null && (
          <div id={id} role="status" {...s('hint')} style={{ left: X(at), ...styles?.hint }} data-flip={X(at) > w * 0.65 || undefined}>
            <span>{labels[at]}</span>
            {series.map((x, i) => <strong key={i}>{!one && <i style={{ background: cols[i] }} />}{!one && x.name + ' '}{x.values[at] == null ? '–' : format(x.values[at]!)}</strong>)}
          </div>
        )}
      </div>
    </Frame>
  );
}
export const BarChart = (props: XYChartProps) => <XY {...useProps('BarChart', props)} kind="bar" />;
export const LineChart = (props: XYChartProps) => <XY {...useProps('LineChart', props)} kind="line" />;

export interface DonutChartProps extends Base {
  /** At most 4. Join the rest into "Other". */
  parts: { name: string; value: number; color?: string }[];
  center?: ReactNode;
  centerNote?: ReactNode;
}
export function DonutChart(props: DonutChartProps) {
  const { parts: list, center, centerNote, height = 200, format = (n: number) => n.toLocaleString('en-IN'), ...p } = useProps('DonutChart', props);
  const [at, setAt] = useState<number | null>(null);
  const sum = list.reduce((a, b) => a + b.value, 0) || 1;
  const R = 42, len = 2 * Math.PI * R;
  let from = 0;
  const pct = (v: number) => Math.round((v / sum) * 100) + '%';
  return (
    <Frame {...p} kind="donut" table={{ head: ['', 'Value', 'Share'], rows: list.map((x) => [x.name, format(x.value), pct(x.value)]) }}>
      <div className="brickory-chart__donut">
        <div className="brickory-chart__ring" style={{ width: height, height }}>
          <svg viewBox="0 0 100 100" role="img" aria-label={list.map((x) => `${x.name} ${pct(x.value)}`).join(', ')}>
            {list.map((x, i) => {
              const l = (x.value / sum) * len, o = from;
              from += l;
              return <circle key={x.name} className="brickory-chart__bar" data-dim={(at !== null && at !== i) || undefined} cx={50} cy={50} r={R} fill="none" strokeWidth={14} style={{ stroke: colour(i, false, x.color) }} strokeDasharray={`${Math.max(0, l - (list.length > 1 ? 1 : 0))} ${len}`} strokeDashoffset={-o} transform="rotate(-90 50 50)" onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} />;
            })}
          </svg>
          <div className="brickory-chart__center"><strong>{at !== null ? pct(list[at].value) : (center ?? format(sum))}</strong><span>{at !== null ? list[at].name : centerNote}</span></div>
        </div>
        <ul className="brickory-chart__parts">{list.map((x, i) => <li key={x.name} onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)}><span><i style={{ background: colour(i, false, x.color) }} />{x.name}</span><strong>{format(x.value)}, {pct(x.value)}</strong></li>)}</ul>
      </div>
    </Frame>
  );
}

export interface BarRow {
  name: string;
  value: number;
  /** Shown before the name, such as an `Avatar`. */
  start?: ReactNode;
  /** Any CSS colour for this bar only. */
  color?: string;
}
export type HorizontalBarPart = 'header' | 'title' | 'note' | 'rows' | 'row' | 'name' | 'bar' | 'value';
export interface HorizontalBarChartProps<T extends BarRow = BarRow> extends PartProps<HorizontalBarPart> {
  title: string;
  note?: ReactNode;
  rows: T[];
  sort?: 'largest' | 'smallest' | 'none';
  /** The value of a full bar. The largest value when left out. */
  max?: number;
  format?: (n: number) => string;
  onRowPress?: (row: T) => void;
  emptyText?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
/** Compares named things with bars going sideways. Every bar starts at zero. */
export function HorizontalBarChart<T extends BarRow = BarRow>(props: HorizontalBarChartProps<T>) {
  const p = useProps('HorizontalBarChart', props) as HorizontalBarChartProps<T>;
  const { title, note, rows, sort = 'largest', max, format = (n: number) => n.toLocaleString('en-IN'), onRowPress, emptyText = 'Nothing to show yet', className, style } = p;
  const head = parts<HorizontalBarPart>('brickory-chart', p);
  const s = parts<HorizontalBarPart>('brickory-horizontal-bar-chart', p);
  const list = sort === 'none' ? rows : [...rows].sort((a, b) => (sort === 'largest' ? b.value - a.value : a.value - b.value));
  const top = max ?? Math.max(0, ...rows.map((r) => r.value));
  const El = (onRowPress ? 'button' : 'div') as 'button';
  return (
    <figure className={cx('brickory-chart brickory-card brickory-horizontal-bar-chart', className)} style={style} data-chart="horizontal-bar">
      <figcaption {...head('header')}><span {...head('title')}>{title}</span>{note != null && <span {...head('note')}>{note}</span>}</figcaption>
      {list.length ? (
        <ul {...s('rows')}>
          {list.map((r, i) => (
            <li key={r.name + i}>
              <El {...s('row')} {...(onRowPress ? { type: 'button' as const, 'data-press': true, onClick: () => onRowPress(r) } : {})}>
                <span {...s('name')}>{r.start}<span className="brickory-horizontal-bar-chart__text">{r.name}</span></span>
                <span className="brickory-horizontal-bar-chart__track" aria-hidden>
                  <span {...s('bar')} data-zero={!(r.value > 0) || undefined} style={{ width: (top > 0 ? Math.max(0, Math.min(1, r.value / top)) : 0) * 100 + '%', ...(r.color ? { background: r.color } : undefined), ...p.styles?.bar }} />
                </span>
                <span {...s('value')}>{format(r.value)}</span>
              </El>
            </li>
          ))}
        </ul>
      ) : <div className="brickory-horizontal-bar-chart__empty">{emptyText}</div>}
    </figure>
  );
}
