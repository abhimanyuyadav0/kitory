import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon, cx, parts, useProps, type PartProps } from './lib.js';
import { IconButton } from './forms.js';
import { claim, fromControl, indexAt, isClaimed, lineTop, useMover, words, type MoveTextProps } from './drag.js';

export interface BoardColumn {
  id: string;
  title: string;
  note?: ReactNode;
  icon?: ReactNode;
  /** Only warns. Use `canMove` to stop a move. */
  limit?: number;
  /** Your own buttons in the header. */
  end?: ReactNode;
}
export interface BoardMove<T> {
  card: T;
  from: string;
  to: string;
  /** The place in the new column, counted without the moved card. */
  index: number;
}
export type BoardPart = 'column' | 'header' | 'title' | 'count' | 'cards' | 'card' | 'empty' | 'add' | 'line';

export interface BoardProps<T extends object = any> extends PartProps<BoardPart>, MoveTextProps {
  /** The spoken name of the board. */
  label: string;
  /** "columns" side by side, or "rows" one above the other. */
  look?: 'columns' | 'rows';
  columns: BoardColumn[];
  /** In order. Each needs `id` and `column`, or give `cardId` and `cardColumn`. */
  cards: T[];
  cardId?: (card: T) => string;
  cardColumn?: (card: T) => string;
  renderCard?: (card: T, state: { dragging: boolean }) => ReactNode;
  /** The name screen readers hear. */
  cardName?: (card: T) => string;
  /** Change your own data here. If you do nothing, the card goes back. */
  onMove?: (move: BoardMove<T>) => void;
  canMove?: (card: T, toColumnId: string) => boolean;
  onCardPress?: (card: T) => void;
  /** Leave out for no + button. */
  onAdd?: (columnId: string) => void;
  addLabel?: string;
  emptyText?: ReactNode;
  disabled?: boolean;
  countText?: (count: number, limit: number | undefined, look: 'columns' | 'rows') => string;
  /** Read after the count when it is over the limit. */
  overLimitText?: string;
  /** Shown on a column that does not take the card. */
  notHereText?: string;
  /** "2 of 5 in Done" */
  placeText?: (position: number, total: number, column: string) => string;
  className?: string;
  style?: CSSProperties;
}

/** Moves a card in a list of `{ id, column }` cards. Use it in `onMove`. */
export function moveCard<T extends { id: string; column: string }>(cards: T[], move: { card: { id: string }; to: string; index: number }): T[] {
  const card = cards.find((c) => c.id === move.card.id);
  if (!card) return cards;
  const rest = cards.filter((c) => c !== card);
  const there = rest.filter((c) => c.column === move.to);
  const at = there[move.index] ? rest.indexOf(there[move.index]) : there.length ? rest.indexOf(there[there.length - 1]) + 1 : rest.length;
  rest.splice(at, 0, { ...card, column: move.to });
  return rest;
}

interface Aim { id: string; to: string | null; index: number; top: number; denied: boolean }

export function Board<T extends object = any>(props: BoardProps<T>) {
  const p = useProps('Board', props) as BoardProps<T>;
  const {
    label, look = 'columns', columns, cards, renderCard, onCardPress, onAdd, addLabel = 'Add', emptyText = 'Nothing here yet', disabled,
    countText = (n: number, limit: number | undefined, l: 'columns' | 'rows') => (limit !== undefined && n > limit ? `${n} of ${limit}` : l === 'rows' ? `${n} ${n === 1 ? 'item' : 'items'}` : String(n)),
    overLimitText = 'Over the limit', notHereText = 'Cannot move here',
    placeText = (position: number, total: number, column: string) => `${position} of ${total} in ${column}`,
    className, style,
  } = p;
  const s = parts<BoardPart>('brickory-board', p);
  const uid = useId();
  const mover = useMover();
  const [aim, setAim] = useState<Aim | null>(null);
  const target = useRef<Aim | null>(null);
  const [tab, setTab] = useState<string>();
  const now = useRef(p);
  now.current = p;

  const idOf = (c: T) => now.current.cardId?.(c) ?? (c as { id: string }).id;
  const columnOf = (c: T) => now.current.cardColumn?.(c) ?? (c as { column: string }).column;
  const nameOf = (c: T) => now.current.cardName?.(c) ?? (c as { title?: string }).title ?? idOf(c);
  const titleOf = (id: string) => now.current.columns.find((c) => c.id === id)?.title ?? id;
  const inColumn = (id: string) => now.current.cards.filter((c) => columnOf(c) === id);
  const find = (id: string) => now.current.cards.find((c) => idOf(c) === id);
  const sel = (id: string) => `[data-board="${uid}"][data-card="${CSS.escape(id)}"]`;
  const element = (id: string) => mover.ref.current?.querySelector<HTMLElement>(sel(id));
  const listOf = (column: string) => mover.ref.current?.querySelector<HTMLElement>(`[data-cards="${uid}"][data-column="${CSS.escape(column)}"]`);
  const othersIn = (list: HTMLElement, id: string) => Array.from(list.querySelectorAll<HTMLElement>(`[data-board="${uid}"]`)).filter((e) => e.dataset.card !== id);
  const placeOf = (id: string, to: string, index: number) => placeText(index + 1, inColumn(to).filter((c) => idOf(c) !== id).length + 1, titleOf(to));

  const show = (a: Aim | null) => {
    target.current = a;
    setAim((old) => (old && a && old.id === a.id && old.to === a.to && old.index === a.index && old.top === a.top && old.denied === a.denied ? old : a));
  };
  /** Aims the moving card at a place, and says so when the place changes. */
  const aimAt = (id: string, to: string | null, index: number, talk: boolean) => {
    const card = find(id);
    if (!card) return;
    const old = target.current;
    if (to === null) return show({ id, to, index: 0, top: 0, denied: false });
    const denied = to !== columnOf(card) && now.current.canMove?.(card, to) === false;
    const list = listOf(to);
    const others = list ? othersIn(list, id) : [];
    const i = Math.max(0, Math.min(index, others.length));
    const changed = !old || old.to !== to || old.index !== i;
    show({ id, to, index: i, top: list ? lineTop(list, others, i) : 0, denied });
    const w = words(now.current);
    if (denied && old?.to !== to) mover.say(w.deniedText(nameOf(card), titleOf(to)));
    else if (!denied && talk && changed) mover.say(w.movingText(nameOf(card), placeOf(id, to, i)));
  };
  const finish = (id: string, dropped: boolean) => {
    const t = target.current;
    show(null);
    const card = find(id);
    if (!card) return;
    const w = words(now.current);
    if (!dropped || !t || t.to === null) return mover.say(w.cancelledText(nameOf(card)));
    if (t.denied) return mover.say(w.deniedText(nameOf(card), titleOf(t.to)));
    const from = columnOf(card);
    const was = inColumn(from).findIndex((c) => idOf(c) === id);
    mover.keep(sel(id));
    mover.say(w.droppedText(nameOf(card), placeOf(id, t.to, t.index)));
    setTab(id);
    if (t.to !== from || t.index !== was) now.current.onMove?.({ card, from, to: t.to, index: t.index });
  };
  const pickUp = (id: string) => {
    const card = find(id)!;
    const from = columnOf(card);
    const index = inColumn(from).findIndex((c) => idOf(c) === id);
    aimAt(id, from, index, false);
    mover.say(words(now.current).pickedText(nameOf(card), placeOf(id, from, index)));
  };

  const pointerAim = (id: string, x: number, y: number) => {
    const root = mover.ref.current!;
    const r = root.getBoundingClientRect();
    const rows = now.current.look === 'rows';
    if (x < r.left - 24 || x > r.right + 24 || y < r.top - 24 || y > r.bottom + 24) return aimAt(id, null, 0, true);
    let best: HTMLElement | null = null, far = Infinity;
    for (const col of root.querySelectorAll<HTMLElement>(`[data-column-of="${uid}"]`)) {
      const c = col.getBoundingClientRect();
      const d = rows ? Math.max(c.top - y, 0, y - c.bottom) : Math.max(c.left - x, 0, x - c.right);
      if (d < far) { far = d; best = col; }
    }
    const to = best?.dataset.column;
    if (to === undefined) return;
    const list = listOf(to)!;
    aimAt(id, to, indexAt(othersIn(list, id), y), true);
  };
  const down = (e: PointerEvent<HTMLDivElement>, id: string) => {
    if (isClaimed(e)) return;
    claim(e);
    const item = e.currentTarget;
    const handle = !!(e.target as Element).closest('[data-drag-handle]');
    if (disabled || (!handle && fromControl(e.target, item))) return;
    mover.press(e, { item, handle, start: () => pickUp(id), move: (x, y) => pointerAim(id, x, y), drop: () => finish(id, true), cancel: () => finish(id, false) });
  };

  const focusCard = (id: string) => { setTab(id); element(id)?.focus(); };
  const startKeys = (id: string) => {
    pickUp(id);
    const rows = now.current.look === 'rows';
    const step = (k: string) => {
      const t = target.current;
      if (!t || t.to === null) return;
      const cols = now.current.columns;
      const at = cols.findIndex((c) => c.id === t.to);
      const size = inColumn(t.to).filter((c) => idOf(c) !== id).length;
      let to = at, index = t.index;
      if (k === 'ArrowUp') { if (index > 0) index--; else if (rows && at > 0) { to--; index = Infinity; } } else if (k === 'ArrowDown') { if (index < size) index++; else if (rows && at < cols.length - 1) { to++; index = 0; } } else if (k === 'Home') index = 0;
      else if (k === 'End') index = size;
      else if (!rows) {
        const rtl = getComputedStyle(mover.ref.current!).direction === 'rtl';
        to = Math.max(0, Math.min(cols.length - 1, at + ((k === 'ArrowRight') !== rtl ? 1 : -1)));
      } else return;
      aimAt(id, cols[to].id, Math.min(index, inColumn(cols[to].id).filter((c) => idOf(c) !== id).length), true);
      requestAnimationFrame(() => listOf(cols[to].id)?.querySelector(':scope > [data-line]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    };
    mover.keys({
      key: (k) => { if (!/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(k.key)) return false; step(k.key); return true; },
      drop: () => finish(id, true),
      cancel: () => finish(id, false),
    });
  };
  const key = (e: KeyboardEvent<HTMLDivElement>, card: T) => {
    // Keys pressed in a field or button inside the card belong to it.
    if (e.target !== e.currentTarget || aim || e.altKey || e.ctrlKey || e.metaKey) return;
    const id = idOf(card);
    if (e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled && !e.repeat) startKeys(id);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onCardPress?.(card);
    } else if (/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(e.key)) {
      e.preventDefault();
      const column = columnOf(card);
      const list = inColumn(column);
      const i = list.findIndex((c) => idOf(c) === id);
      const at = columns.findIndex((c) => c.id === column);
      const nextColumn = (d: number) => {
        for (let k = at + d; k >= 0 && k < columns.length; k += d) { const l = inColumn(columns[k].id); if (l.length) return l; }
        return null;
      };
      let go: T | undefined;
      if (e.key === 'Home') go = list[0];
      else if (e.key === 'End') go = list[list.length - 1];
      else if (e.key === 'ArrowUp') go = list[i - 1] ?? (look === 'rows' ? nextColumn(-1)?.at(-1) : undefined);
      else if (e.key === 'ArrowDown') go = list[i + 1] ?? (look === 'rows' ? nextColumn(1)?.[0] : undefined);
      else if (look === 'columns') {
        const rtl = getComputedStyle(e.currentTarget).direction === 'rtl';
        const l = nextColumn((e.key === 'ArrowRight') !== rtl ? 1 : -1);
        go = l?.[Math.min(i, l.length - 1)];
      }
      if (go) focusCard(idOf(go));
    }
  };

  // One Tab stop for all cards: the one used last, or the first.
  const ordered = columns.flatMap((c) => cards.filter((x) => columnOf(x) === c.id));
  const stop = ordered.some((c) => idOf(c) === tab) ? tab : ordered[0] && idOf(ordered[0]);

  return (
    <div ref={mover.ref} className={cx('brickory-board', className)} style={style} data-look={look} data-dragging={aim ? true : undefined} role="group" aria-label={label}>
      <span id={uid + 'help'} className="brickory-spoken">{words(p).helpText}</span>
      <div className="brickory-board__columns">
        {columns.map((col) => {
          const list = cards.filter((c) => columnOf(c) === col.id);
          const full = col.limit !== undefined && list.length > col.limit;
          const over = aim?.to === col.id;
          return (
            <section key={col.id} {...s('column')} data-column-of={uid} data-column={col.id} data-over={(over && !aim.denied) || undefined} data-denied={(over && aim.denied) || undefined} data-full={full || undefined} aria-labelledby={`${uid}t-${col.id}`}>
              <div {...s('header')}>
                {col.icon != null && <span className="brickory-board__icon">{col.icon}</span>}
                <span {...s('title')} id={`${uid}t-${col.id}`} role="heading" aria-level={3}>{col.title}</span>
                <span {...s('count')}>{countText(list.length, col.limit, look)}{full && <span className="brickory-spoken">, {overLimitText}</span>}</span>
                {col.note != null && <span className="brickory-board__note">{col.note}</span>}
                <span className="brickory-board__space" />
                {col.end != null && <span className="brickory-board__end">{col.end}</span>}
                {onAdd && <IconButton size="small" {...s('add')} label={`${addLabel}: ${col.title}`} disabled={disabled} onClick={() => onAdd(col.id)}><Icon name="plus" /></IconButton>}
              </div>
              <div {...s('cards')} data-cards={uid} data-column={col.id} role={list.length ? 'list' : undefined}>
                {list.map((card) => {
                  const id = idOf(card);
                  const dragging = aim?.id === id;
                  const c = card as { title?: ReactNode; note?: ReactNode };
                  return (
                    <div key={id} {...s('card')} role="listitem" data-board={uid} data-card={id} data-dragging={dragging || undefined} data-press={onCardPress ? true : undefined} data-fixed={disabled || undefined}
                      tabIndex={id === stop ? 0 : -1} aria-describedby={disabled ? undefined : uid + 'help'}
                      onPointerDown={(e) => down(e, id)}
                      onKeyDown={(e) => key(e, card)}
                      onFocus={(e) => { if (e.target === e.currentTarget) setTab(id); }}
                      onClick={(e) => {
                        const t = e.target as Element;
                        if (fromControl(t, e.currentTarget) || (t.closest('[data-drag-item]') && e.currentTarget.contains(t.closest('[data-drag-item]')))) return;
                        onCardPress?.(card);
                      }}>
                      {look === 'rows' && !disabled && <span className="brickory-board__handle" data-drag-handle="" aria-hidden><Icon name="grip-vertical" /></span>}
                      <div className="brickory-board__content">
                        {renderCard ? renderCard(card, { dragging }) : <>
                          {c.title != null && <span className="brickory-board__card-title">{c.title}</span>}
                          {c.note != null && <span className="brickory-board__card-note">{c.note}</span>}
                        </>}
                      </div>
                    </div>
                  );
                })}
                {!list.length && <div {...s('empty')}>{emptyText}</div>}
                {over && !aim.denied && <div {...s('line')} data-line="" style={{ top: aim.top, ...p.styles?.line }} aria-hidden />}
              </div>
              {over && aim.denied && <div className="brickory-board__denied" aria-hidden><Icon name="lock" />{notHereText}</div>}
            </section>
          );
        })}
      </div>
      {mover.live}
    </div>
  );
}
