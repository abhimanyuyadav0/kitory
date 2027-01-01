/*
 * Moving things by mouse, pen, touch and keyboard. Used inside the package only.
 * A component says where something would land. This file does everything else.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

/** The words a component says while something is moved. */
export interface MoveTextProps {
  /** How to move by keyboard. Read when an item gets focus. */
  helpText?: string;
  pickedText?: (name: string, place: string) => string;
  movingText?: (name: string, place: string) => string;
  droppedText?: (name: string, place: string) => string;
  cancelledText?: (name: string) => string;
  deniedText?: (name: string, place: string) => string;
}
export const moveWords: Required<MoveTextProps> = {
  helpText: 'Press Space to pick up, the arrow keys to move, Space or Enter to drop, Escape to cancel.',
  pickedText: (name, place) => `Picked up ${name}, ${place}.`,
  movingText: (name, place) => `${name}, ${place}.`,
  droppedText: (name, place) => `Dropped ${name}, ${place}.`,
  cancelledText: (name) => `Move cancelled. ${name} is back in its place.`,
  deniedText: (name, place) => `${name} cannot move to ${place}.`,
};
/** The words from the props, or the English ones. */
export function words(p: MoveTextProps): Required<MoveTextProps> {
  const out = { ...moveWords } as Record<string, unknown>;
  for (const k in moveWords) if (p[k as keyof MoveTextProps] !== undefined) out[k] = p[k as keyof MoveTextProps];
  return out as unknown as Required<MoveTextProps>;
}

export interface Press {
  /** What is moved. It is copied, and the copy follows the pointer. */
  item: HTMLElement;
  /** The press is on a drag handle, so a finger does not have to wait. */
  handle?: boolean;
  /** Set to false when the component draws the moving thing itself. */
  copy?: boolean;
  /** Space at the left of a scrolling box that is covered by a fixed column. */
  covered?: number;
  start: () => void;
  move: (x: number, y: number) => void;
  drop: () => void;
  cancel: () => void;
}
export interface KeyMove {
  /** Return true when the key moved the item. */
  key: (e: KeyboardEvent) => boolean;
  drop: () => void;
  cancel: () => void;
}

const CONTROL = 'button,a[href],input,select,textarea,label,summary,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="slider"],[role="switch"],[role="checkbox"],[role="combobox"],[data-no-drag]';
/** True when a press starts on a button, link or field inside the item. */
export const fromControl = (target: EventTarget, item: Element) => {
  const c = (target as Element).closest?.(CONTROL);
  return !!c && c !== item && item.contains(c);
};

/* A press belongs to the innermost movable thing, so a list inside a card does not move the card. */
const claimed = new WeakSet<Event>();
export const isClaimed = (e: ReactPointerEvent) => claimed.has(e.nativeEvent);
export const claim = (e: ReactPointerEvent) => { claimed.add(e.nativeEvent); };

/** Only one thing moves at a time. */
let active: { cancel: () => void; owner: object; moving: () => boolean } | null = null;

/** Stops the press event that a browser sends after a drag. */
function swallowClick() {
  const stop = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
  window.addEventListener('click', stop, true);
  setTimeout(() => window.removeEventListener('click', stop, true), 40);
}

function makeCopy(item: HTMLElement, root: HTMLElement) {
  const r = item.getBoundingClientRect();
  const box = document.createElement('div');
  box.className = 'brickory-drag-ghost';
  box.setAttribute('aria-hidden', 'true');
  box.setAttribute('inert', '');
  const copy = item.cloneNode(true) as HTMLElement;
  for (const e of [copy, ...Array.from(copy.querySelectorAll<HTMLElement>('*'))]) {
    // Repeated ids confuse labels, and a copied radio with the same name would take the choice away.
    for (const a of Array.from(e.attributes)) if (a.name === 'id' || a.name === 'name' || a.name === 'tabindex' || a.name.startsWith('data-drag')) e.removeAttribute(a.name);
  }
  Object.assign(copy.style, { boxSizing: 'border-box', width: '100%', height: '100%', margin: '0' });
  box.appendChild(copy);
  const look = getComputedStyle(item);
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', font: look.font });
  root.appendChild(box);
  // The browser's top layer is above everything, also above an open dialog.
  if (box.showPopover) { box.setAttribute('popover', 'manual'); box.showPopover(); }
  return box;
}

/** Scrolls every box near the pointer, and the window, when the pointer is close to an edge. */
function scrollNear(x: number, y: number, item: HTMLElement, covered: number) {
  const EDGE = 48;
  const speed = (d: number) => Math.ceil(Math.min(1, Math.max(0, (EDGE - d) / EDGE)) * 14);
  const all = new Set<Element>();
  for (let n = document.elementFromPoint(x, y); n; n = n.parentElement) all.add(n);
  for (let n: Element | null = item; n; n = n.parentElement) all.add(n);
  let moved = false;
  for (const e of all) {
    if (e === document.body || e === document.documentElement) continue;
    const down = e.scrollHeight > e.clientHeight + 1, across = e.scrollWidth > e.clientWidth + 1;
    if (!down && !across) continue;
    const css = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    if (x < r.left - EDGE || x > r.right + EDGE || y < r.top - EDGE || y > r.bottom + EDGE) continue;
    const left = e.scrollLeft, top = e.scrollTop;
    if (down && /auto|scroll/.test(css.overflowY)) e.scrollTop += y < r.top + EDGE ? -speed(y - r.top) : y > r.bottom - EDGE ? speed(r.bottom - y) : 0;
    if (across && /auto|scroll/.test(css.overflowX)) e.scrollLeft += x < r.left + covered + EDGE ? -speed(x - r.left - covered) : x > r.right - EDGE ? speed(r.right - x) : 0;
    moved ||= left !== e.scrollLeft || top !== e.scrollTop;
  }
  const W = document.documentElement.clientWidth, H = window.innerHeight;
  const wx = window.scrollX, wy = window.scrollY;
  const dx = x < EDGE / 2 ? -speed(x) : x > W - EDGE / 2 ? speed(W - x) : 0;
  const dy = y < EDGE ? -speed(y) : y > H - EDGE ? speed(H - y) : 0;
  if (dx || dy) window.scrollBy(dx, dy);
  return moved || wx !== window.scrollX || wy !== window.scrollY;
}

function startPress(e: ReactPointerEvent, o: Press, root: HTMLElement, owner: object) {
  if (e.button !== 0 || !e.isPrimary || active?.moving()) return;
  // A press that never got its release must not block the next one.
  active?.cancel();
  const id = e.pointerId, touch = e.pointerType === 'touch';
  const x0 = e.clientX, y0 = e.clientY;
  let x = x0, y = y0, away = false, started = false, over = false, frame = 0, box: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const off: (() => void)[] = [];
  const on = (type: string, fn: (e: any) => void) => {
    window.addEventListener(type, fn, true);
    off.push(() => window.removeEventListener(type, fn, true));
  };
  const end = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    box?.remove();
    off.forEach((f) => f());
    if (started) root.removeAttribute('data-moving');
    active = null;
  };
  const abort = () => {
    const was = started;
    end();
    if (was) o.cancel();
  };
  const follow = () => { if (box) box.style.transform = `translate(${x - x0}px, ${y - y0}px)`; };
  const tick = () => {
    if (over) return;
    // Only after a real move, so picking up something near an edge does not scroll at once.
    away ||= Math.hypot(x - x0, y - y0) > 20;
    if (away && scrollNear(x, y, o.item, o.covered ?? 0)) o.move(x, y);
    frame = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (over || !o.item.isConnected) return end();
    started = true;
    window.getSelection()?.removeAllRanges();
    if (o.copy !== false) box = makeCopy(o.item, root);
    root.setAttribute('data-moving', '');
    o.start();
    follow();
    o.move(x, y);
    frame = requestAnimationFrame(tick);
  };
  on('pointermove', (m: PointerEvent) => {
    if (m.pointerId !== id) return;
    // The button was let go somewhere that did not tell us.
    if (!touch && m.buttons === 0) return abort();
    x = m.clientX; y = m.clientY;
    if (!started) {
      const far = Math.hypot(x - x0, y - y0);
      // A finger that moves before the wait is over wants to scroll.
      if (touch && !o.handle) { if (far > 8) end(); return; }
      if (far < (touch ? 2 : 5)) return;
      return begin();
    }
    follow();
    o.move(x, y);
  });
  on('pointerup', (u: PointerEvent) => {
    if (u.pointerId !== id) return;
    const was = started;
    end();
    if (!was) return;
    swallowClick();
    o.move(u.clientX, u.clientY);
    o.drop();
  });
  on('pointercancel', (c: PointerEvent) => { if (c.pointerId === id) abort(); });
  on('blur', (b: FocusEvent) => { if (b.target === window) abort(); });
  on('keydown', (k: KeyboardEvent) => {
    if (k.key !== 'Escape' || !started) return;
    k.preventDefault();
    k.stopPropagation();
    abort();
    // The button is still down, and letting go must not press anything.
    const up = () => { window.removeEventListener('pointerup', up, true); swallowClick(); };
    window.addEventListener('pointerup', up, true);
  });
  on('selectstart', (s: Event) => s.preventDefault());
  on('dragstart', (s: Event) => s.preventDefault());
  if (touch) {
    on('contextmenu', (c: Event) => c.preventDefault());
    if (!o.handle) timer = setTimeout(begin, 250);
  }
  active = { cancel: abort, owner, moving: () => started };
}

function startKeys(o: KeyMove, owner: object) {
  active?.cancel();
  const off: (() => void)[] = [];
  const on = (type: string, fn: (e: any) => void) => {
    window.addEventListener(type, fn, true);
    off.push(() => window.removeEventListener(type, fn, true));
  };
  const end = () => { off.forEach((f) => f()); active = null; };
  const abort = () => { end(); o.cancel(); };
  const stop = (k: KeyboardEvent) => { k.preventDefault(); k.stopPropagation(); };
  on('keydown', (k: KeyboardEvent) => {
    if (k.key === 'Escape') { stop(k); abort(); } else if (k.key === ' ' || k.key === 'Enter') {
      stop(k);
      if (k.repeat) return;
      end();
      // Letting go of Space on a button would press it.
      const up = (u: KeyboardEvent) => { window.removeEventListener('keyup', up, true); if (u.key === ' ') u.preventDefault(); };
      window.addEventListener('keyup', up, true);
      o.drop();
    } else if (k.key === 'Tab') abort();
    else if (o.key(k)) stop(k);
  });
  on('keyup', (k: KeyboardEvent) => { if (k.key === ' ') k.preventDefault(); });
  on('pointerdown', abort);
  on('blur', (b: FocusEvent) => { if (b.target === window) abort(); });
  active = { cancel: abort, owner, moving: () => false };
}

const useBrowserEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Everything one component needs to move its items. Put `ref` on its root and render `live` inside. */
export function useMover() {
  const ref = useRef<HTMLDivElement>(null);
  const owner = useRef({}).current;
  const [said, setSaid] = useState('');
  const want = useRef<string | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const block = (e: Event) => { if (active?.owner === owner && active.moving() && e.cancelable) e.preventDefault(); };
    const elsewhere = (e: Event) => { if (want.current && !(e.target as Element).matches(want.current)) want.current = null; };
    // Added before any touch starts, or the browser will not let a drag stop the page from scrolling.
    root.addEventListener('touchmove', block, { passive: false });
    document.addEventListener('focusin', elsewhere);
    // A press anywhere means the person has moved on.
    const forget = () => { want.current = null; };
    document.addEventListener('pointerdown', forget, true);
    return () => {
      if (active?.owner === owner) active.cancel();
      root.removeEventListener('touchmove', block);
      document.removeEventListener('focusin', elsewhere);
      document.removeEventListener('pointerdown', forget, true);
    };
  }, [owner]);
  // An item that moves to another list is drawn again and loses focus. Give it back.
  useBrowserEffect(() => {
    if (!want.current) return;
    const e = ref.current?.querySelector<HTMLElement>(want.current);
    const now = document.activeElement;
    if (e && e !== now && (!now || now === document.body || now.tagName === 'DIALOG')) e.focus();
  });
  const say = useCallback((text: string) => setSaid((old) => (old === text ? text + ' ' : text)), []);
  return {
    ref,
    say,
    keep: (selector: string) => { want.current = selector; },
    press: (e: ReactPointerEvent, o: Press) => { if (ref.current) startPress(e, o, ref.current, owner); },
    keys: (o: KeyMove) => startKeys(o, owner),
    live: <div className="brickory-spoken" aria-live="assertive" aria-atomic="true">{said}</div>,
  };
}

/** Where a drop line goes inside a scrolling list, before item `index` of `others`. */
export function lineTop(list: HTMLElement, others: HTMLElement[], index: number) {
  if (!others.length) return 0;
  const css = getComputedStyle(list);
  const gap = parseFloat(css.rowGap) || 0;
  const before = others[index];
  const last = others[others.length - 1];
  const y = before ? before.offsetTop - gap / 2 : last.offsetTop + last.offsetHeight + gap / 2;
  // In a box that scrolls, the line must not stick out, or the box grows and starts to scroll.
  const end = css.overflowY === 'visible' ? Infinity : last.offsetTop + last.offsetHeight + (parseFloat(css.paddingBottom) || 0) - 3;
  return Math.max(0, Math.min(y - 1.5, end));
}
/** How many of `others` have their middle above `y`. */
export const indexAt = (others: HTMLElement[], y: number) => others.filter((e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2 < y; }).length;
