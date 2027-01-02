import type { CSSProperties, ReactNode } from 'react';
import { cx, parts, useProps, type PartProps } from './lib.js';

export type SmallChartPart = 'bar' | 'line' | 'dot' | 'empty';
export interface SmallChartProps extends PartProps<SmallChartPart> {
  /** What the chart shows, with the important numbers. It is all a screen reader gets. */
  label: string;
  /** `null` is a gap, not zero. */
  values: readonly (number | null)[];
  look?: 'bars' | 'line';
  /** The value that stands out: the last, the highest, or the one at this place. */
  mark?: 'last' | 'highest' | 'none' | number;
  /** Give many charts the same `max` to compare them. */
  max?: number;
  width?: number | string;
  height?: number;
  /** Any CSS colour in place of the main one. */
  color?: string;
  emptyText?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
const round = (n: number) => Math.round(n * 100) / 100;

/** A tiny chart inside a line, a table or a card. No state and no listeners, so hundreds stay quick. */
export function SmallChart(props: SmallChartProps) {
  const p = useProps('SmallChart', props);
  const { label, values, look = 'bars', mark = 'none', max, width = 126, height = 32, color, emptyText = 'No numbers yet', className, style } = p;
  const s = parts<SmallChartPart>('brickory-small-chart', p);
  const list = values.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
  const real = list.filter((v): v is number => v !== null);
  const own = { ...(color ? { '--_color': color } : undefined), ...style } as CSSProperties;
  if (!real.length) {
    const o = s('empty');
    return (
      <span className={cx('brickory-small-chart', className)} style={{ width, minHeight: height, ...own }} data-empty>
        <span className="brickory-spoken">{label}</span>
        <span {...o}>{emptyText}</span>
      </span>
    );
  }
  const W = typeof width === 'number' ? width : 126;
  const n = list.length;
  const high = real.reduce((a, b) => Math.max(a, b));
  const at = typeof mark === 'number' ? mark : mark === 'highest' ? list.indexOf(high) : mark === 'last' ? list.reduce<number>((a, v, i) => (v === null ? a : i), -1) : -1;
  const marked = list[at] != null;

  let shapes: ReactNode;
  if (look === 'bars') {
    const gap = W / n > 3 ? 2 : 0;
    const bar = Math.min(24, (W - gap * (n - 1)) / n);
    const top = max ?? high;
    let quiet = '', loud = '';
    list.forEach((v, i) => {
      if (v === null) return;
      /* Zero still shows as a thin line, so it does not look like a gap. */
      const h = Math.max(1, top > 0 ? Math.min(1, v / top) * height : 0);
      const r = Math.min(1, bar / 2, h / 2);
      const d = `M${round(i * (bar + gap))} ${height}v${round(r - h)}q0 ${-r} ${r} ${-r}h${round(bar - 2 * r)}q${r} 0 ${r} ${r}V${height}z`;
      if (marked && i !== at) quiet += d; else loud += d;
    });
    shapes = (
      <>
        {quiet && <path {...s('bar')} data-quiet d={quiet} />}
        {loud && <path {...s('bar')} d={loud} />}
      </>
    );
  } else {
    /* With `max`, every chart starts at zero, so that they can be compared. */
    const low = max === undefined ? real.reduce((a, b) => Math.min(a, b)) : 0;
    const top = max ?? high;
    const edge = 3;
    const X = (i: number) => round(n > 1 ? edge + (i * (W - 2 * edge)) / (n - 1) : W / 2);
    const Y = (v: number) => round(top > low ? height - edge - (Math.max(0, Math.min(1, (v - low) / (top - low)))) * (height - 2 * edge) : height / 2);
    let d = '', pen = false;
    list.forEach((v, i) => {
      if (v === null) { pen = false; return; }
      /* A value alone between two gaps still shows. */
      d += pen ? `L${X(i)} ${Y(v)}` : `M${X(i)} ${Y(v)}${list[i + 1] == null ? 'h0' : ''}`;
      pen = true;
    });
    shapes = (
      <>
        <path {...s('line')} d={d} vectorEffect="non-scaling-stroke" />
        {marked && <path {...s('dot')} d={`M${X(at)} ${Y(list[at]!)}h0`} vectorEffect="non-scaling-stroke" />}
      </>
    );
  }
  return (
    <svg className={cx('brickory-small-chart', className)} style={own} width={width} height={height} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" role="img" aria-label={label}>
      {shapes}
    </svg>
  );
}
