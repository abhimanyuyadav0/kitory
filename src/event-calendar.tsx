import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon, cx, parts, useControlled, useProps, type PartProps } from './lib.js';
import { Button, IconButton } from './forms.js';
import { Popover } from './overlays.js';
import { fromISO, toISO } from './dates.js';
import { addDays, addMonths, daysBetween, monthLength, weekStartOf } from './days.js';
import { claim, isClaimed, useMover, words, type MoveTextProps } from './drag.js';

export type EventTone = 'brand' | 'info' | 'success' | 'warning' | 'danger' | 'neutral';
export interface CalendarItem {
  id: string;
  title: string;
  /** "2027-01-12" */
  start: string;
  /** The last day, and it is included. Leave out for one day. */
  end?: string;
  /** "10:00" */
  time?: string;
  tone?: EventTone;
  /** Any CSS colour. Wins over `tone`. */
  color?: string;
}
export type EventCalendarPart = 'header' | 'title' | 'weekday' | 'week' | 'day' | 'number' | 'event' | 'more' | 'list';

export interface EventCalendarProps<T extends CalendarItem = CalendarItem> extends PartProps<EventCalendarPart>, MoveTextProps {
  /** The spoken name of the calendar. */
  label: string;
  events: T[];
  /** "2027-01" */
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  onEventPress?: (event: T) => void;
  onDayPress?: (day: string) => void;
  /** Give this to let people move events. Change your own data here. */
  onEventMove?: (event: T, dates: { start: string; end: string }) => void;
  canMoveEvent?: (event: T, dates: { start: string; end: string }) => boolean;
  renderEvent?: (event: T) => ReactNode;
  maxPerDay?: number;
  /** 0 is Sunday, 1 is Monday. */
  weekStart?: number;
  locale?: string;
  /** "auto" shows a list when the calendar is narrower than 560px. */
  view?: 'auto' | 'month' | 'list';
  actions?: ReactNode;
  previousLabel?: string;
  nextLabel?: string;
  todayLabel?: string;
  closeLabel?: string;
  /** Shown in the list when the month has no events. */
  emptyText?: ReactNode;
  moreText?: (n: number) => string;
  /** "until 14 January" in the list. */
  untilText?: (date: string) => string;
  /** Between the first and last day in spoken names. */
  rangeText?: (first: string, last: string) => string;
  className?: string;
  style?: CSSProperties;
}

const lastDay = (e: CalendarItem) => (e.end && e.end > e.start ? e.end : e.start);
const onDay = (e: CalendarItem, day: string) => e.start <= day && lastDay(e) >= day;
/** Long events first, then by day and time. */
const order = (a: CalendarItem, b: CalendarItem) =>
  daysBetween(b.start, lastDay(b)) - daysBetween(a.start, lastDay(a)) || a.start.localeCompare(b.start) || (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title);

interface Aim { id: string; start: string; end: string; denied: boolean }

export function EventCalendar<T extends CalendarItem = CalendarItem>(props: EventCalendarProps<T>) {
  const p = useProps('EventCalendar', props) as EventCalendarProps<T>;
  const {
    label, events, month: monthProp, defaultMonth, onMonthChange, onEventPress, onDayPress, onEventMove, renderEvent, maxPerDay = 3, weekStart = 1, locale = 'en-IN', view = 'auto', actions,
    previousLabel = 'Previous month', nextLabel = 'Next month', todayLabel = 'Today', closeLabel = 'Close', emptyText = 'No events this month',
    moreText = (n: number) => `+${n} more`, untilText = (d: string) => `until ${d}`, rangeText = (a: string, b: string) => `${a} to ${b}`, className, style,
  } = p;
  const s = parts<EventCalendarPart>('brickory-event-calendar', p);
  const uid = useId();
  const mover = useMover();
  const [chosen, setMonth] = useControlled<string>(monthProp, defaultMonth ?? '', onMonthChange);
  // Today and the width are read in the browser only, so server and browser draw the same first page.
  const [today, setToday] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => { setToday(toISO(new Date())); }, []);
  const month = chosen || today?.slice(0, 7) || '';
  useEffect(() => {
    const root = mover.ref.current;
    if (!root) return;
    const watch = new ResizeObserver(([e]) => { if (e.contentRect.width) setNarrow(e.contentRect.width < 560); });
    watch.observe(root);
    return () => watch.disconnect();
  }, [mover.ref]);
  const list = view === 'list' || (view === 'auto' && narrow);

  const fmt = useMemo(() => ({
    month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    week: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
    short: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }),
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    full: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }),
  }), [locale]);
  const dates = (start: string, end: string) => (start === end ? fmt.full.format(fromISO(start)) : rangeText(fmt.full.format(fromISO(start)), fmt.full.format(fromISO(end))));
  const spoken = (e: T) => [e.title, dates(e.start, lastDay(e)), e.time].filter(Boolean).join(', ');

  const weeks = useMemo(() => {
    if (!month) return [];
    const first = month + '-01';
    const from = weekStartOf(first, weekStart);
    const count = Math.ceil((daysBetween(from, first) + monthLength(month)) / 7);
    return Array.from({ length: count }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(from, w * 7 + d)));
  }, [month, weekStart]);

  /* ---------- moving ---------- */
  const [aim, setAim] = useState<Aim | null>(null);
  const target = useRef<Aim | null>(null);
  const now = useRef(p);
  now.current = p;
  const find = (id: string) => now.current.events.find((e) => e.id === id);
  const sel = (id: string) => `[data-calendar="${uid}"][data-id="${CSS.escape(id)}"]`;
  const movable = !!onEventMove && !list;
  const show = (a: Aim | null) => {
    target.current = a;
    setAim((old) => (old && a && old.id === a.id && old.start === a.start && old.denied === a.denied ? old : a));
  };
  const aimAt = (id: string, start: string, talk: boolean) => {
    const event = find(id);
    if (!event) return;
    const end = addDays(start, daysBetween(event.start, lastDay(event)));
    const changed = target.current?.start !== start;
    const denied = start !== event.start && now.current.canMoveEvent?.(event, { start, end }) === false;
    show({ id, start, end, denied });
    if (!changed || !talk) return;
    const w = words(now.current);
    mover.say((denied ? w.deniedText : w.movingText)(event.title, dates(start, end)));
  };
  const finish = (id: string, dropped: boolean) => {
    const t = target.current;
    show(null);
    const event = find(id);
    if (!event) return;
    const w = words(now.current);
    if (!dropped || !t) return mover.say(w.cancelledText(event.title));
    if (t.denied) return mover.say(w.deniedText(event.title, dates(t.start, t.end)));
    mover.keep(sel(id));
    mover.say(w.droppedText(event.title, dates(t.start, t.end)));
    if (t.start !== event.start) now.current.onEventMove?.(event, { start: t.start, end: t.end });
  };
  const pickUp = (id: string) => {
    const event = find(id)!;
    aimAt(id, event.start, false);
    mover.say(words(now.current).pickedText(event.title, dates(event.start, lastDay(event))));
  };
  const dayAt = (x: number, y: number) => {
    for (const w of mover.ref.current!.querySelectorAll<HTMLElement>(`[data-week="${uid}"]`)) {
      const r = w.getBoundingClientRect();
      if (y < r.top || y >= r.bottom || x < r.left || x >= r.right) continue;
      const col = Math.max(0, Math.min(6, Math.floor(((x - r.left) / r.width) * 7)));
      return addDays(w.dataset.first!, getComputedStyle(w).direction === 'rtl' ? 6 - col : col);
    }
    return null;
  };
  const down = (e: PointerEvent<HTMLElement>, event: T) => {
    if (isClaimed(e)) return;
    claim(e);
    if (!movable) return;
    const item = e.currentTarget;
    const id = event.id;
    // The day of the event that was grabbed stays under the pointer.
    const grabbed = dayAt(e.clientX, e.clientY) ?? event.start;
    const offset = daysBetween(event.start, grabbed);
    let outside = false;
    mover.press(e, {
      item,
      start: () => pickUp(id),
      move: (x, y) => {
        const day = dayAt(x, y);
        outside = !day;
        if (day) aimAt(id, addDays(day, -offset), true);
      },
      drop: () => finish(id, !outside),
      cancel: () => finish(id, false),
    });
  };
  const eventKey = (e: KeyboardEvent, event: T) => {
    if (!movable || aim || e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    const id = event.id;
    const back = month;
    pickUp(id);
    mover.keys({
      key: (k) => {
        const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
        if (!(k.key in step)) return false;
        const t = target.current;
        if (!t) return true;
        const rtl = getComputedStyle(mover.ref.current!).direction === 'rtl';
        const start = addDays(t.start, rtl && Math.abs(step[k.key]) === 1 ? -step[k.key] : step[k.key]);
        aimAt(id, start, true);
        setMonth(start.slice(0, 7));
        return true;
      },
      drop: () => { const to = target.current; finish(id, true); if (!to || to.denied) setMonth(back); },
      cancel: () => { finish(id, false); setMonth(back); },
    });
  };

  /* ---------- days by keyboard ---------- */
  const [cursor, setCursor] = useState('');
  const moveFocus = useRef(false);
  const first = month + '-01';
  const at = cursor.slice(0, 7) === month ? cursor : today?.slice(0, 7) === month ? today : first;
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    mover.ref.current?.querySelector<HTMLElement>(`[data-calendar="${uid}"][data-date="${cursor}"]`)?.focus();
  });
  const dayKey = (e: KeyboardEvent, day: string) => {
    const into = daysBetween(weekStartOf(day, weekStart), day);
    const shift = (n: number) => { const m = addMonths(day.slice(0, 7), n); return `${m}-${String(Math.min(Number(day.slice(8)), monthLength(m))).padStart(2, '0')}`; };
    const step: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1), ArrowRight: () => addDays(day, 1), ArrowUp: () => addDays(day, -7), ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -into), End: () => addDays(day, 6 - into), PageUp: () => shift(-1), PageDown: () => shift(1),
    };
    if (!step[e.key]) return;
    e.preventDefault();
    const to = step[e.key]();
    moveFocus.current = true;
    setCursor(to);
    if (to.slice(0, 7) !== month) setMonth(to.slice(0, 7));
  };

  /* ---------- drawing ---------- */
  const content = (e: T) => (renderEvent ? renderEvent(e) : <>{e.time && <span className="brickory-event-calendar__time">{e.time}</span>}<span className="brickory-event-calendar__name">{e.title}</span></>);
  const chip = (e: T, o: { move?: boolean; before?: boolean; after?: boolean; extra?: string; close?: () => void } = {}) => {
    const pressable = !!onEventPress || (!!o.move && movable);
    const El = (pressable ? 'button' : 'div') as 'button';
    return (
      <El {...s('event')} {...(pressable ? { type: 'button' as const, 'data-press': true, 'aria-label': [spoken(e), o.extra].filter(Boolean).join(', '), 'aria-describedby': o.move && movable ? uid + 'help' : undefined } : {})}
        data-tone={e.color ? 'own' : (e.tone ?? 'brand')} data-calendar={uid} data-id={o.close ? undefined : e.id} data-movable={(o.move && movable) || undefined}
        data-dragging={(o.move && aim?.id === e.id) || undefined} data-before={o.before || undefined} data-after={o.after || undefined}
        style={{ ...(e.color ? ({ '--_color': e.color } as CSSProperties) : undefined), ...p.styles?.event }}
        onPointerDown={o.move ? (ev: PointerEvent<HTMLElement>) => down(ev, e) : undefined}
        onKeyDown={o.move ? (ev: KeyboardEvent) => eventKey(ev, e) : undefined}
        onClick={() => { o.close?.(); onEventPress?.(e); }}>
        <span className="brickory-event-calendar__content" aria-hidden={pressable ? undefined : true}>{content(e)}</span>
        {!pressable && <span className="brickory-spoken">{spoken(e)}</span>}
      </El>
    );
  };

  const week = (days: string[]) => {
    const from = days[0], to = days[6];
    const here = events.filter((e) => e.start <= to && lastDay(e) >= from).sort(order);
    const lanes: boolean[][] = [];
    const placed = here.map((e) => {
      const a = Math.max(0, daysBetween(from, e.start)), b = Math.min(6, daysBetween(from, lastDay(e)));
      let lane = 0;
      while (lanes[lane]?.slice(a, b + 1).some(Boolean)) lane++;
      lanes[lane] ??= Array(7).fill(false);
      lanes[lane].fill(true, a, b + 1);
      return { e, a, b, lane };
    });
    return (
      <div key={from} {...s('week')} data-week={uid} data-first={from}>
        {days.map((d, i) => {
          const El = (onDayPress ? 'button' : 'div') as 'button';
          const over = aim && aim.start <= d && aim.end >= d;
          return (
            <El key={d} {...s('day')} {...(onDayPress ? { type: 'button' as const, 'data-press': true, tabIndex: d === at ? 0 : -1, 'aria-label': fmt.long.format(fromISO(d)), onClick: () => onDayPress(d), onKeyDown: (e: KeyboardEvent) => dayKey(e, d), onFocus: () => setCursor(d) } : {})}
              style={{ gridColumn: i + 1, ...p.styles?.day }} data-calendar={uid} data-date={d} data-today={d === today || undefined} data-outside={d.slice(0, 7) !== month || undefined}
              data-over={(over && !aim.denied) || undefined} data-denied={(over && aim.denied) || undefined} aria-current={d === today ? 'date' : undefined}>
              <span {...s('number')}>{Number(d.slice(8))}</span>
              {over && aim.denied && d === (aim.start > from ? aim.start : from) && <Icon name="lock" className="brickory-event-calendar__lock" />}
            </El>
          );
        })}
        {placed.filter((x) => x.lane < maxPerDay).map(({ e, a, b, lane }) => (
          <div key={e.id} className="brickory-event-calendar__slot" style={{ gridColumn: `${a + 1} / ${b + 2}`, gridRow: lane + 2 }}>
            {chip(e, { move: true, before: e.start < from, after: lastDay(e) > to })}
          </div>
        ))}
        {days.map((d, i) => {
          const hidden = placed.filter((x) => x.lane >= maxPerDay && x.a <= i && x.b >= i).length;
          if (!hidden) return null;
          const all = here.filter((e) => onDay(e, d));
          return (
            <div key={d} className="brickory-event-calendar__slot" data-more="" style={{ gridColumn: i + 1, gridRow: maxPerDay + 2 }}>
              <Popover title={fmt.long.format(fromISO(d))} closeLabel={closeLabel} trigger={<button type="button" {...s('more')} aria-label={`${moreText(hidden)}, ${fmt.long.format(fromISO(d))}`}>{moreText(hidden)}</button>}>
                {(close) => <div className="brickory-event-calendar__all">{all.map((e) => <div key={e.id}>{chip(e, { close })}</div>)}</div>}
              </Popover>
            </div>
          );
        })}
      </div>
    );
  };

  const agenda = () => {
    const last = month + '-' + monthLength(month);
    const here = events.filter((e) => e.start <= last && lastDay(e) >= first).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? '') || order(a, b));
    // An event over more days is written once, on its first day in this month.
    const days = [...new Set(here.map((e) => (e.start < first ? first : e.start)))].sort();
    return (
      <div {...s('list')}>
        {days.map((d) => (
          <div key={d} className="brickory-event-calendar__row" data-today={d === today || undefined}>
            <div className="brickory-event-calendar__date">
              <span {...s('number')}>{Number(d.slice(8))}</span>
              <span {...s('weekday')}>{fmt.week.format(fromISO(d))}</span>
            </div>
            <ul aria-label={fmt.long.format(fromISO(d))}>
              {here.filter((e) => (e.start < first ? first : e.start) === d).map((e) => {
                const until = lastDay(e) > d ? untilText(fmt.short.format(fromISO(lastDay(e)))) : '';
                const withUntil = until && !renderEvent ? { ...e, title: `${e.title}, ${until}` } : e;
                return <li key={e.id}>{chip(withUntil)}</li>;
              })}
            </ul>
          </div>
        ))}
        {!days.length && <div className="brickory-event-calendar__empty">{emptyText}</div>}
      </div>
    );
  };

  const go = (n: number) => { if (month) setMonth(addMonths(month, n)); };
  return (
    <div ref={mover.ref} className={cx('brickory-event-calendar', className)} style={{ '--_lanes': maxPerDay, ...style } as CSSProperties} role="group" aria-label={label} data-view={list ? 'list' : 'month'} data-dragging={aim ? true : undefined}>
      <span id={uid + 'help'} className="brickory-spoken">{words(p).helpText}</span>
      <div {...s('header')}>
        <IconButton size="small" label={previousLabel} onClick={() => go(-1)}><Icon name="chevron-left" /></IconButton>
        <div {...s('title')} aria-live="polite">{month && fmt.month.format(fromISO(first))}</div>
        <IconButton size="small" label={nextLabel} onClick={() => go(1)}><Icon name="chevron-right" /></IconButton>
        <div className="brickory-event-calendar__actions">
          <Button size="small" kind="secondary" onClick={() => setMonth(toISO(new Date()).slice(0, 7))}>{todayLabel}</Button>
          {actions}
        </div>
      </div>
      {list ? month && agenda() : (
        <div className="brickory-event-calendar__month">
          <div className="brickory-event-calendar__weekdays" aria-hidden>
            {weeks[0]?.map((d) => <span key={d} {...s('weekday')}>{fmt.week.format(fromISO(d))}</span>)}
          </div>
          {weeks.map(week)}
        </div>
      )}
      {mover.live}
    </div>
  );
}
