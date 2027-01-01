import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon, cx, parts, useControlled, useProps, type PartProps } from './lib.js';
import { fromISO, toISO } from './dates.js';
import { addDays, addMonths, daysBetween, monthLength, weekStartOf } from './days.js';
import { claim, isClaimed, useMover, words, type MoveTextProps } from './drag.js';

export interface TimelineWork {
  id: string;
  title: string;
  note?: ReactNode;
  /** "2027-01-11". Without dates there is a row and no bar. */
  start?: string;
  /** The last day, and it is included. */
  end?: string;
  /** 0 to 1 */
  progress?: number;
  icon?: ReactNode;
  /** Any CSS colour. */
  color?: string;
}
export interface TimelineMark { date: string; label: string }
export type TimelineScale = 'weeks' | 'months' | 'quarters';
export type ProjectTimelinePart = 'header' | 'name' | 'row' | 'track' | 'bar' | 'progress' | 'handle' | 'mark' | 'today' | 'scale';

export interface ProjectTimelineProps<T extends TimelineWork = TimelineWork> extends PartProps<ProjectTimelinePart>, MoveTextProps {
  /** The spoken name of the timeline. */
  label: string;
  items: T[];
  marks?: TimelineMark[];
  scale?: TimelineScale;
  defaultScale?: TimelineScale;
  onScaleChange?: (scale: TimelineScale) => void;
  /** Shows buttons for the three scales. */
  showScale?: boolean;
  /** First and last day shown. Worked out from the items when left out. */
  from?: string;
  to?: string;
  /** The real day when left out. */
  today?: string;
  onItemPress?: (item: T) => void;
  /** Give this to let people move bars and pull their ends. */
  onItemChange?: (item: T, dates: { start: string; end: string }) => void;
  canChangeItem?: (item: T, dates: { start: string; end: string }) => boolean;
  /** 0 is Sunday, 1 is Monday. */
  weekStart?: number;
  locale?: string;
  scaleLabel?: string;
  scaleNames?: Partial<Record<TimelineScale, string>>;
  quarterText?: (quarter: number, year: number) => string;
  todayText?: string;
  noDatesText?: string;
  progressText?: (percent: number) => string;
  rangeText?: (first: string, last: string) => string;
  className?: string;
  style?: CSSProperties;
}

const quarterOf = (month: string) => `${month.slice(0, 4)}-${String(Math.floor((Number(month.slice(5)) - 1) / 3) * 3 + 1).padStart(2, '0')}`;
const lastOf = (month: string) => `${month}-${monthLength(month)}`;
const endOf = (i: TimelineWork) => (i.start && i.end && i.end > i.start ? i.end : i.start);
type Edge = 'move' | 'start' | 'end';
interface Aim { id: string; edge: Edge; start: string; end: string; denied: boolean }

/** The first and last day to show, on whole weeks, months or quarters. */
function range(days: string[], scale: TimelineScale, weekStart: number): [string, string] {
  if (!days.length) return ['2000-01-01', '2000-01-01'];
  const sorted = [...days].sort();
  const a = sorted[0], b = sorted[sorted.length - 1];
  if (scale === 'weeks') {
    const from = weekStartOf(a, weekStart);
    const to = addDays(weekStartOf(b, weekStart), 13);
    return [from, daysBetween(from, to) < 83 ? addDays(from, 83) : to];
  }
  if (scale === 'months') {
    const from = a.slice(0, 7);
    const least = addMonths(from, 5);
    return [from + '-01', lastOf(b.slice(0, 7) > least ? b.slice(0, 7) : least)];
  }
  const from = quarterOf(a.slice(0, 7));
  const least = addMonths(from, 11), want = addMonths(quarterOf(b.slice(0, 7)), 2);
  return [from + '-01', lastOf(want > least ? want : least)];
}

export function ProjectTimeline<T extends TimelineWork = TimelineWork>(props: ProjectTimelineProps<T>) {
  const p = useProps('ProjectTimeline', props) as ProjectTimelineProps<T>;
  const {
    label, items, marks = [], scale: scaleProp, defaultScale = 'weeks', onScaleChange, showScale, from: fromProp, to: toProp, today: todayProp, onItemPress, onItemChange,
    weekStart = 1, locale = 'en-IN', scaleLabel = 'Scale', scaleNames, quarterText = (q: number, y: number) => `Q${q} ${y}`, todayText = 'Today', noDatesText = 'No dates',
    progressText = (n: number) => `${n}% done`, rangeText = (a: string, b: string) => `${a} to ${b}`, className, style,
  } = p;
  const s = parts<ProjectTimelinePart>('brickory-project-timeline', p);
  const uid = useId();
  const mover = useMover();
  const [scale, setScale] = useControlled<TimelineScale>(scaleProp, defaultScale, onScaleChange);
  const [real, setReal] = useState<string | null>(null);
  useEffect(() => { setReal(toISO(new Date())); }, []);
  const today = todayProp ?? real;
  const names = { weeks: 'Weeks', months: 'Months', quarters: 'Quarters', ...scaleNames };

  const all = [...items.flatMap((i) => (i.start ? [i.start, endOf(i)!] : [])), ...marks.map((m) => m.date)];
  const auto = range(all.length ? all : today ? [today] : [], scale, weekStart);
  const from = fromProp ?? auto[0];
  const to = toProp ?? (auto[1] > from ? auto[1] : addDays(from, 83));
  const days = Math.max(1, daysBetween(from, to) + 1);
  const ready = from !== '2000-01-01';
  const left = (day: string) => (daysBetween(from, day) / days) * 100 + '%';
  const width = (a: string, b: string) => ((daysBetween(a, b) + 1) / days) * 100 + '%';

  const fmt = useMemo(() => ({
    full: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
    short: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }),
    month: new Intl.DateTimeFormat(locale, { month: 'long' }),
    monthYear: new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }),
  }), [locale]);
  const dates = (a: string, b: string) => (a === b ? fmt.full.format(fromISO(a)) : rangeText(fmt.full.format(fromISO(a)), fmt.full.format(fromISO(b))));

  const ticks: { day: string; text: string }[] = [];
  if (ready) {
    if (scale === 'weeks') {
      for (let d = weekStartOf(from, weekStart); d <= to; d = addDays(d, 7)) ticks.push({ day: d, text: !ticks.length || Number(d.slice(8)) <= 7 ? fmt.short.format(fromISO(d)) : String(Number(d.slice(8))) });
    } else {
      const step = scale === 'months' ? 1 : 3;
      for (let m = scale === 'months' ? from.slice(0, 7) : quarterOf(from.slice(0, 7)); m + '-01' <= to; m = addMonths(m, step)) {
        const q = (Number(m.slice(5)) - 1) / 3 + 1;
        const newYear = from.slice(0, 4) !== to.slice(0, 4) && (!ticks.length || m.slice(5) === '01');
        ticks.push({ day: m + '-01', text: scale === 'quarters' ? quarterText(q, Number(m.slice(0, 4))) : (newYear ? fmt.monthYear : fmt.month).format(fromISO(m + '-01')) });
      }
    }
  }
  const tickLeft = (d: string) => left(d < from ? from : d);

  /* Start with today in view, and again when the scale changes. */
  const scroller = useRef<HTMLDivElement>(null);
  const seen = useRef('');
  useEffect(() => {
    const box = scroller.current;
    if (!box || !ready || !today || seen.current === scale) return;
    seen.current = scale;
    const head = box.querySelector<HTMLElement>('[data-corner]');
    const track = box.querySelector<HTMLElement>('[data-dates]');
    if (!head || !track) return;
    const x = (daysBetween(from, today < from ? from : today > to ? to : today) / days) * track.offsetWidth;
    box.scrollLeft = Math.max(0, x - (box.clientWidth - head.offsetWidth) / 3);
  }, [scale, ready, today, from, to, days]);

  /* ---------- changing ---------- */
  const [aim, setAim] = useState<Aim | null>(null);
  const target = useRef<Aim | null>(null);
  const now = useRef(p);
  now.current = p;
  const find = (id: string) => now.current.items.find((i) => i.id === id);
  const sel = (id: string) => `[data-timeline="${uid}"][data-id="${CSS.escape(id)}"]`;
  const show = (a: Aim | null) => {
    target.current = a;
    setAim((old) => (old && a && old.id === a.id && old.start === a.start && old.end === a.end && old.denied === a.denied ? old : a));
  };
  const may = (item: T, start: string, end: string) => (start === item.start && end === endOf(item)) || now.current.canChangeItem?.(item, { start, end }) !== false;
  /** The new dates after moving one edge, or the whole bar, by `n` days. Never shorter than one day. */
  const shifted = (start: string, end: string, edge: Edge, n: number): [string, string] => {
    if (edge === 'move') return [addDays(start, n), addDays(end, n)];
    if (edge === 'start') { const d = addDays(start, n); return [d > end ? end : d, end]; }
    const d = addDays(end, n);
    return [start, d < start ? start : d];
  };
  const aimAt = (id: string, edge: Edge, start: string, end: string, talk: boolean) => {
    const item = find(id);
    if (!item) return;
    const old = target.current;
    const denied = !may(item, start, end);
    show({ id, edge, start, end, denied });
    if (!talk || (old && old.start === start && old.end === end)) return;
    const w = words(now.current);
    mover.say((denied ? w.deniedText : w.movingText)(item.title, dates(start, end)));
  };
  const change = (item: T, start: string, end: string) => {
    mover.keep(sel(item.id));
    mover.say(words(now.current).droppedText(item.title, dates(start, end)));
    if (start !== item.start || end !== endOf(item)) now.current.onItemChange?.(item, { start, end });
  };
  const finish = (id: string, dropped: boolean) => {
    const t = target.current;
    show(null);
    const item = find(id);
    if (!item) return;
    const w = words(now.current);
    if (!dropped || !t) return mover.say(w.cancelledText(item.title));
    if (t.denied) return mover.say(w.deniedText(item.title, dates(t.start, t.end)));
    change(item, t.start, t.end);
  };
  const pickUp = (item: T, edge: Edge) => {
    aimAt(item.id, edge, item.start!, endOf(item)!, false);
    mover.say(words(now.current).pickedText(item.title, dates(item.start!, endOf(item)!)));
  };
  const down = (e: PointerEvent<HTMLElement>, item: T) => {
    if (isClaimed(e)) return;
    claim(e);
    if (!onItemChange) return;
    const bar = e.currentTarget;
    const pulled = (e.target as Element).closest<HTMLElement>('[data-end]');
    const edge = (pulled?.dataset.end as Edge | undefined) ?? 'move';
    const track = bar.parentElement!;
    const first = e.clientX - track.getBoundingClientRect().left;
    const start = item.start!, end = endOf(item)!;
    mover.press(e, {
      item: bar,
      handle: !!pulled,
      copy: false,
      covered: scroller.current?.querySelector<HTMLElement>('[data-corner]')?.offsetWidth,
      start: () => pickUp(item, edge),
      move: (x) => {
        const r = track.getBoundingClientRect();
        const rtl = getComputedStyle(track).direction === 'rtl';
        const n = Math.round(((x - r.left - first) / r.width) * days) * (rtl ? -1 : 1);
        aimAt(item.id, edge, ...shifted(start, end, edge, n), true);
      },
      drop: () => finish(item.id, true),
      cancel: () => finish(item.id, false),
    });
  };
  const key = (e: KeyboardEvent, item: T) => {
    if (aim || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const bars = Array.from(mover.ref.current!.querySelectorAll<HTMLElement>(`[data-timeline="${uid}"][data-id]`));
      bars[bars.indexOf(e.currentTarget as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1)]?.focus();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      onItemPress?.(item);
      return;
    }
    if (!onItemChange) return;
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
    const step = (k: string) => (k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0) * (rtl ? -1 : 1);
    if (step(e.key)) {
      e.preventDefault();
      const next = shifted(item.start!, endOf(item)!, e.shiftKey ? 'end' : 'move', step(e.key));
      if (may(item, ...next)) change(item, ...next);
      else mover.say(words(p).deniedText(item.title, dates(...next)));
    } else if (e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      pickUp(item, 'move');
      mover.keys({
        key: (k) => {
          const t = target.current;
          if (!step(k.key) || !t) return false;
          const edge: Edge = k.shiftKey ? 'end' : 'move';
          aimAt(item.id, edge, ...shifted(t.start, t.end, edge, step(k.key)), true);
          return true;
        },
        drop: () => finish(item.id, true),
        cancel: () => finish(item.id, false),
      });
    }
  };

  const short = scale === 'weeks' ? 3 : scale === 'months' ? 7 : 18;
  return (
    <div ref={mover.ref} className={cx('brickory-project-timeline', className)} style={{ '--_days': days, ...style } as CSSProperties} role="group" aria-label={label} data-scale={scale} data-dragging={aim ? true : undefined}>
      <span id={uid + 'help'} className="brickory-spoken">{words(p).helpText}</span>
      {showScale && (
        <div {...s('scale')} role="group" aria-label={scaleLabel}>
          {(['weeks', 'months', 'quarters'] as const).map((x) => <button key={x} type="button" aria-pressed={x === scale} onClick={() => setScale(x)}>{names[x]}</button>)}
        </div>
      )}
      <div ref={scroller} className="brickory-project-timeline__scroll" tabIndex={-1}>
        <div className="brickory-project-timeline__grid">
          <div {...s('header')}>
            <div className="brickory-project-timeline__corner" data-corner="" />
            <div className="brickory-project-timeline__dates" data-dates="">
              {ticks.map((t) => <span key={t.day} className="brickory-project-timeline__tick" style={{ insetInlineStart: tickLeft(t.day) }}>{t.text}</span>)}
            </div>
          </div>
          <div className="brickory-project-timeline__body">
            <div className="brickory-project-timeline__lines" aria-hidden>
              {ticks.filter((t) => t.day > from).map((t) => <i key={t.day} style={{ insetInlineStart: left(t.day) }} />)}
            </div>
            <div role="list">
              {items.map((item) => {
                const start = item.start, end = endOf(item);
                const percent = item.progress === undefined ? null : Math.round(Math.max(0, Math.min(1, item.progress)) * 100);
                const name = start ? [item.title, dates(start, end!), percent === null ? '' : progressText(percent)].filter(Boolean).join(', ') : item.title;
                const usable = !!onItemChange || !!onItemPress;
                const Bar = (usable ? 'button' : 'div') as 'button';
                const Name = (onItemPress ? 'button' : 'div') as 'button';
                const moving = aim?.id === item.id ? aim : null;
                const color = item.color ? ({ '--_color': item.color } as CSSProperties) : undefined;
                const fill = percent === null ? null : <span {...s('progress')} style={{ width: percent + '%', ...p.styles?.progress }} />;
                return (
                  <div key={item.id} {...s('row')} role="listitem" data-empty={!start || undefined}>
                    <Name {...s('name')} {...(onItemPress ? { type: 'button' as const, 'data-press': true, onClick: () => onItemPress(item) } : {})} title={item.title}>
                      {item.icon != null && <span className="brickory-project-timeline__icon">{item.icon}</span>}
                      <span className="brickory-project-timeline__text">
                        <span className="brickory-project-timeline__title">{item.title}</span>
                        {item.note != null && <span className="brickory-project-timeline__note">{item.note}</span>}
                      </span>
                    </Name>
                    <div {...s('track')}>
                      {!start && <span className="brickory-spoken">{noDatesText}</span>}
                      {start && ready && (
                        <Bar {...s('bar')} {...(usable ? { type: 'button' as const, 'data-press': true, 'aria-label': name, 'aria-describedby': onItemChange ? uid + 'help' : undefined, onClick: () => onItemPress?.(item), onKeyDown: (e: KeyboardEvent) => key(e, item) } : { role: 'img', 'aria-label': name })}
                          data-timeline={uid} data-id={item.id} data-dragging={moving ? true : undefined} data-movable={onItemChange ? true : undefined} data-short={daysBetween(start, end!) + 1 < short || undefined} data-own={item.color ? true : undefined}
                          style={{ insetInlineStart: left(start), width: width(start, end!), ...color, ...p.styles?.bar }}
                          onPointerDown={(e: PointerEvent<HTMLElement>) => down(e, item)}>
                          {fill}
                          {onItemChange && <>
                            <span {...s('handle')} data-end="start" aria-hidden />
                            <span {...s('handle')} data-end="end" aria-hidden />
                          </>}
                        </Bar>
                      )}
                      {moving && (
                        <>
                          <div className={cx('brickory-project-timeline__bar brickory-project-timeline__preview', p.classNames?.bar)} data-own={item.color ? true : undefined} data-denied={moving.denied || undefined} style={{ insetInlineStart: left(moving.start), width: width(moving.start, moving.end), ...color, ...p.styles?.bar }} aria-hidden>
                            {fill}
                            {moving.denied && <Icon name="lock" />}
                          </div>
                          <div className="brickory-project-timeline__tip" style={{ insetInlineStart: left(moving.start) }} aria-hidden>{dates(moving.start, moving.end)}</div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="brickory-project-timeline__foot" data-marks={marks.length ? true : undefined}><div /><div /></div>
            <div className="brickory-project-timeline__marks">
              {ready && marks.filter((m) => m.date >= from && m.date <= to).map((m) => (
                <div key={m.date + m.label} {...s('mark')} style={{ insetInlineStart: left(m.date), ...p.styles?.mark }}>
                  <span>{m.label}<span className="brickory-spoken">, {fmt.full.format(fromISO(m.date))}</span></span>
                </div>
              ))}
              {ready && today && today >= from && today <= to && (
                <div {...s('today')} style={{ insetInlineStart: left(today), ...p.styles?.today }}><span className="brickory-spoken">{todayText}, {fmt.full.format(fromISO(today))}</span></div>
              )}
            </div>
          </div>
        </div>
      </div>
      {mover.live}
    </div>
  );
}
