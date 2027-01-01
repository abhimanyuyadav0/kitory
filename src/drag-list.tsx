import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon, cx, parts, useProps, type PartProps } from './lib.js';
import { claim, fromControl, isClaimed, lineTop, useMover, words, type MoveTextProps } from './drag.js';

export type DragListPart = 'item' | 'handle' | 'content' | 'line';
export interface DragListProps<T = any> extends PartProps<DragListPart>, MoveTextProps {
  /** The spoken name of the list. */
  label: string;
  items: T[];
  itemId: (item: T) => string;
  /** The name screen readers hear. */
  itemName: (item: T) => string;
  renderItem?: (item: T, state: { index: number; dragging: boolean }) => ReactNode;
  /** Change your own data here. If you do nothing, the item goes back. */
  onReorder?: (next: T[], move: { item: T; from: number; to: number }) => void;
  /** Fixed items keep their exact place. */
  isFixed?: (item: T) => boolean;
  /** Where the handle is. With "none" the whole line moves. */
  handle?: 'start' | 'end' | 'none';
  disabled?: boolean;
  /** The spoken name of a handle. */
  handleLabel?: (name: string) => string;
  /** Read for a fixed item. */
  fixedText?: string;
  /** "2 of 5" */
  placeText?: (position: number, total: number) => string;
  className?: string;
  style?: CSSProperties;
}

/** Moves one item among the places that are not fixed. */
function reorder<T>(items: T[], from: number, to: number, fixed: (item: T) => boolean) {
  const slots = items.map((_, i) => i).filter((i) => i === from || !fixed(items[i]));
  const moving = slots.map((i) => items[i]);
  const [x] = moving.splice(slots.indexOf(from), 1);
  moving.splice(slots.indexOf(to), 0, x);
  const next = items.slice();
  slots.forEach((slot, k) => { next[slot] = moving[k]; });
  return next;
}

interface Aim { id: string; to: number; top: number }

export function DragList<T = any>(props: DragListProps<T>) {
  const p = useProps('DragList', props) as DragListProps<T>;
  const {
    label, items, itemId, renderItem, handle = 'start', disabled, handleLabel = (n: string) => `Move ${n}`, fixedText = 'Fixed',
    placeText = (position: number, total: number) => `${position} of ${total}`, className, style,
  } = p;
  const s = parts<DragListPart>('brickory-drag-list', p);
  const uid = useId();
  const mover = useMover();
  const [aim, setAim] = useState<Aim | null>(null);
  const target = useRef<Aim | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const now = useRef(p);
  now.current = p;
  const outside = useRef(false);

  const indexOf = (id: string) => now.current.items.findIndex((x) => now.current.itemId(x) === id);
  const fixed = (x: T) => !!now.current.isFixed?.(x);
  const sel = (id: string) => `[data-list="${uid}"][data-id="${CSS.escape(id)}"]`;
  const focusSel = (id: string) => (handle === 'none' ? sel(id) : `${sel(id)} > [data-drag-handle]`);
  const rows = () => Array.from(list.current!.querySelectorAll<HTMLElement>(`[data-list="${uid}"]`));
  /** The places an item can go to. */
  const places = (from: number) => now.current.items.map((_, i) => i).filter((i) => i === from || !fixed(now.current.items[i]));

  const show = (a: Aim | null) => {
    target.current = a;
    setAim((old) => (old && a && old.id === a.id && old.to === a.to && old.top === a.top ? old : a));
  };
  const aimAt = (id: string, to: number, talk: boolean) => {
    const from = indexOf(id);
    if (from < 0) return;
    const others = rows().filter((_, i) => i !== from);
    // Without the moved item, "after item `to`" is index `to`, and so is "before item `to`".
    const top = lineTop(list.current!, others, to);
    const changed = target.current?.to !== to;
    show({ id, to, top });
    if (talk && changed) mover.say(words(now.current).movingText(now.current.itemName(now.current.items[from]), placeText(to + 1, now.current.items.length)));
  };
  const finish = (id: string, dropped: boolean) => {
    const t = target.current;
    show(null);
    const from = indexOf(id);
    if (from < 0) return;
    const { items: all, itemName } = now.current;
    const w = words(now.current);
    if (!dropped || !t || outside.current) return mover.say(w.cancelledText(itemName(all[from])));
    mover.keep(focusSel(id));
    mover.say(w.droppedText(itemName(all[from]), placeText(t.to + 1, all.length)));
    if (t.to !== from) now.current.onReorder?.(reorder(all, from, t.to, fixed), { item: all[from], from, to: t.to });
  };
  const pickUp = (id: string) => {
    const from = indexOf(id);
    outside.current = false;
    aimAt(id, from, false);
    mover.say(words(now.current).pickedText(now.current.itemName(now.current.items[from]), placeText(from + 1, now.current.items.length)));
  };
  const pointerAim = (id: string, x: number, y: number) => {
    const r = list.current!.getBoundingClientRect();
    outside.current = x < r.left - 48 || x > r.right + 48 || y < r.top - 48 || y > r.bottom + 48;
    const from = indexOf(id);
    let to = from;
    const all = rows();
    for (const i of places(from)) {
      const b = all[i].getBoundingClientRect();
      const middle = b.top + b.height / 2;
      if (i > from && y > middle) to = i;
      if (i < from && y < middle) { to = i; break; }
    }
    aimAt(id, to, true);
  };
  const down = (e: PointerEvent<HTMLElement>, item: T) => {
    if (isClaimed(e)) return;
    claim(e);
    const row = e.currentTarget;
    const onHandle = !!(e.target as Element).closest('[data-drag-handle]');
    if (disabled || fixed(item)) return;
    if (handle === 'none' ? fromControl(e.target, row) : !onHandle) return;
    const id = itemId(item);
    mover.press(e, { item: row, handle: onHandle, start: () => pickUp(id), move: (x, y) => pointerAim(id, x, y), drop: () => finish(id, true), cancel: () => finish(id, false) });
  };
  const key = (e: KeyboardEvent, item: T) => {
    if (e.target !== e.currentTarget || aim || e.key !== ' ' || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (disabled || fixed(item) || e.repeat) return;
    const id = itemId(item);
    pickUp(id);
    mover.keys({
      key: (k) => {
        if (!/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(k.key)) return false;
        const t = target.current;
        if (!t) return true;
        const can = places(indexOf(id));
        const at = can.indexOf(t.to);
        const next = k.key === 'Home' ? 0 : k.key === 'End' ? can.length - 1 : k.key === 'ArrowUp' || k.key === 'ArrowLeft' ? at - 1 : at + 1;
        aimAt(id, can[Math.max(0, Math.min(can.length - 1, next))], true);
        requestAnimationFrame(() => list.current?.querySelector(':scope > [data-line]')?.scrollIntoView({ block: 'nearest' }));
        return true;
      },
      drop: () => finish(id, true),
      cancel: () => finish(id, false),
    });
  };

  return (
    <div ref={mover.ref} className={cx('brickory-drag-list', className)} style={style} data-handle={handle} data-dragging={aim ? true : undefined} data-disabled={disabled || undefined}>
      <span id={uid + 'help'} className="brickory-spoken">{words(p).helpText}</span>
      <div ref={list} className="brickory-drag-list__items" role="list" aria-label={label}>
        {items.map((item, index) => {
          const id = itemId(item);
          const stuck = fixed(item);
          const dragging = aim?.id === id;
          const whole = handle === 'none' && !stuck && !disabled;
          const grip = handle !== 'none' && (
            stuck || disabled
              ? <span {...s('handle')} data-empty="" aria-hidden />
              : <button type="button" {...s('handle')} data-drag-handle="" aria-label={handleLabel(p.itemName(item))} aria-describedby={uid + 'help'} onKeyDown={(e) => key(e, item)}><Icon name="grip-vertical" /></button>
          );
          return (
            <div key={id} {...s('item')} role="listitem" data-drag-item="" data-list={uid} data-id={id} data-dragging={dragging || undefined} data-fixed={stuck || undefined}
              tabIndex={whole ? 0 : undefined} aria-describedby={whole ? uid + 'help' : undefined} onPointerDown={(e) => down(e, item)} onKeyDown={whole ? (e) => key(e, item) : undefined}>
              {handle === 'start' && grip}
              <div {...s('content')}>{renderItem ? renderItem(item, { index, dragging }) : p.itemName(item)}</div>
              {stuck && <span className="brickory-spoken">{fixedText}</span>}
              {handle === 'end' && grip}
            </div>
          );
        })}
        {aim && <div {...s('line')} data-line="" style={{ top: aim.top, ...p.styles?.line }} aria-hidden />}
      </div>
      {mover.live}
    </div>
  );
}
