/* A small page for the browser checks. ?show=board picks a part. ?apply=0 means the project changes nothing. */
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as N from '../src/index';

const q = new URLSearchParams(location.search);
const apply = q.get('apply') !== '0';
const log: unknown[][] = [];
(window as unknown as { log: unknown[][] }).log = log;
const note = (...x: unknown[]) => { log.push(x); };

type Card = { id: string; column: string; title: string; note?: string };
const startCards: Card[] = [
  { id: 'a', column: 'todo', title: 'Alpha' }, { id: 'b', column: 'todo', title: 'Beta' }, { id: 'c', column: 'todo', title: 'Gamma', note: 'Cannot be done' },
  { id: 'd', column: 'doing', title: 'Delta' }, { id: 'e', column: 'doing', title: 'Epsilon' },
];
const columns = [{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'In progress', limit: 2 }, { id: 'done', title: 'Done' }];

function Inner() {
  const [items, set] = useState(['One', 'Two', 'Three']);
  return <N.DragList label="Inner list" items={items} itemId={(x) => x} itemName={(x) => x} onReorder={(next) => { note('inner', next.join()); set(next); }} />;
}
function Board({ look }: { look: 'columns' | 'rows' }) {
  const [cards, set] = useState(startCards);
  return (
    <N.Board label="Work" look={look} columns={columns} cards={cards} canMove={(c, to) => !(c.id === 'c' && to === 'done')}
      onMove={(m) => { note('move', m.card.id, m.from, m.to, m.index); if (apply) set((all) => N.moveCard(all, m)); }}
      onCardPress={(c) => note('press', c.id)} onAdd={(c) => note('add', c)}
      renderCard={(c) => <div className="h-card"><span>{c.title}</span>{c.id === 'b' && <button type="button" onClick={() => note('inside', c.id)}>Inside</button>}{c.id === 'e' && <Inner />}</div>} />
  );
}

const names = ['Form', 'Lead', 'Dates', 'Money', 'Head'];
function List({ handle, prefix = '' }: { handle: 'start' | 'none'; prefix?: string }) {
  const [items, set] = useState(names);
  return (
    <N.DragList label={prefix + 'Steps'} handle={handle} items={items} itemId={(x) => x} itemName={(x) => x} isFixed={(x) => x === 'Dates'}
      renderItem={(x) => <span>{x}{x === 'Lead' && <input aria-label="Days" defaultValue="2" />}</span>}
      onReorder={(next, m) => { note(prefix + 'order', next.join(), m.from, m.to); if (apply) set(next); }} />
  );
}

const startEvents: N.CalendarItem[] = [
  { id: 'train', title: 'Training', start: '2027-01-08', end: '2027-01-12', tone: 'success' },
  { id: 'visit', title: 'Visit', start: '2027-01-06', time: '10:00' },
  ...['One', 'Two', 'Three', 'Four', 'Five'].map((t, i) => ({ id: 'm' + i, title: t, start: '2027-01-20', time: `1${i}:00` })),
];
function Calendar() {
  const [events, set] = useState(startEvents);
  const [month, setMonth] = useState(q.get('month') ?? '2027-01');
  return (
    <N.EventCalendar label="Team" events={events} month={month} onMonthChange={setMonth} view={(q.get('view') as 'auto') ?? 'auto'}
      onEventPress={(e) => note('event', e.id)} onDayPress={(d) => note('day', d)} canMoveEvent={(e, d) => !(e.id === 'visit' && d.start === '2027-01-27')}
      onEventMove={(e, d) => { note('moveEvent', e.id, d.start, d.end); if (apply) set((all) => all.map((x) => (x.id === e.id ? { ...x, ...d } : x))); }} />
  );
}

const startWork: N.TimelineWork[] = [
  { id: 'a', title: 'Find a place with a very long name that cannot fit', start: '2027-01-11', end: '2027-01-24', progress: 0.5 },
  { id: 'b', title: 'Visit', start: '2027-01-18' },
  { id: 'c', title: 'Later' },
];
function Timeline() {
  const [items, set] = useState(startWork);
  return (
    <N.ProjectTimeline label="Plan" items={items} showScale from="2027-01-04" to="2027-03-28" today="2027-01-20" defaultScale={(q.get('scale') as N.TimelineScale) ?? 'weeks'}
      marks={[{ date: '2027-02-05', label: 'Tickets' }]} onItemPress={(i) => note('item', i.id)} canChangeItem={(_, d) => d.end <= '2027-03-01'}
      onItemChange={q.get('ro') ? undefined : (i, d) => { note('change', i.id, d.start, d.end); if (apply) set((all) => all.map((x) => (x.id === i.id ? { ...x, ...d } : x))); }} />
  );
}

const Chart = () => (
  <>
    <N.HorizontalBarChart title="Open" rows={[{ name: 'Low', value: 2 }, { name: 'None', value: 0 }, { name: 'High', value: 8 }]} onRowPress={(r) => note('row', r.name)} />
    <N.HorizontalBarChart title="Empty" rows={[]} emptyText="No rows" />
    <N.HorizontalBarChart title="Single" rows={[{ name: 'A very long name of a team that has to go over two lines and then some more', value: 3 }]} max={6} />
  </>
);

const spaced = { letterSpacing: '3px' };
const Changed = () => (
  <N.BrickoryProvider defaults={{ Board: { classNames: { title: 'h-def' } }, DragList: { classNames: { content: 'h-def' } }, EventCalendar: { classNames: { title: 'h-def' } }, ProjectTimeline: { classNames: { name: 'h-def' } }, HorizontalBarChart: { classNames: { name: 'h-def' } } }}>
    <N.Board label="Changed board" columns={columns} cards={startCards} classNames={{ count: 'h-cn' }} styles={{ header: spaced }} />
    <N.Board label="Changed rows" look="rows" columns={columns} cards={startCards} classNames={{ card: 'h-one' }} />
    <N.DragList label="Changed list" items={['x', 'y']} itemId={(x) => x} itemName={(x) => x} classNames={{ item: 'h-cn' }} styles={{ handle: spaced }} />
    <N.EventCalendar label="Changed calendar" events={startEvents} month="2027-01" view="month" onEventMove={() => {}} classNames={{ weekday: 'h-cn', event: 'h-one' }} styles={{ number: spaced }} />
    <N.ProjectTimeline label="Changed plan" items={startWork} from="2027-01-04" to="2027-03-28" onItemChange={() => {}} classNames={{ bar: 'h-cn' }} styles={{ row: spaced }} />
    <N.HorizontalBarChart title="Changed chart" rows={[{ name: 'A', value: 1 }]} onRowPress={() => {}} classNames={{ value: 'h-cn', row: 'h-one' }} styles={{ title: spaced }} />
  </N.BrickoryProvider>
);

function InDialog() {
  const [open, set] = useState(true);
  return <N.Dialog open={open} onClose={() => { note('closed'); set(false); }} title="Order"><List handle="start" /></N.Dialog>;
}

const notFull = (v: string) => (v.includes('@') && !v.includes('.') ? `“${v}” is not a full address` : undefined);
const known = [{ value: 'u1', label: 'Arjun Rao', note: 'Team lead' }, 'Tara Menon', 'Dev Patel'];
function Tags({ label = 'People', start = [] as string[], ...p }: Partial<N.TagFieldProps> & { start?: string[] }) {
  const [v, set] = useState(start);
  return <N.TagField label={label} suggestions={known} check={notFull} {...p} value={v} onChange={(next) => { note(label, next.join('|')); set(next); }} />;
}
function FromServer() {
  const [found, set] = useState<string[]>([]);
  const [loading, busy] = useState(false);
  return <Tags label="Server" suggestions={found} loading={loading} onSearch={(t) => { note('search', t); busy(true); setTimeout(() => { set([t + ' one', t + ' two']); busy(false); }, 120); }} />;
}
function TagForm() {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 360 }}>
      <form onSubmit={(e) => { e.preventDefault(); note('sent', new FormData(e.currentTarget).getAll('people').join('|')); }}>
        <Tags name="people" placeholder="Name or email" help="Press Enter after each one" />
        <button type="submit">Send</button>
      </form>
      <Tags label="Limited" max={3} start={['a']} />
      <Tags label="Listed" onlySuggestions />
      <FromServer />
      <Tags label="Off" disabled start={['Arjun']} />
      <Tags label="Read" readOnly start={['Arjun', 'a-very-long-single-word-that-goes-on-and-on-and-on-past-the-edge@example.org']} />
      <N.Button onClick={() => setOpen(true)}>Open dialog</N.Button>
      <N.Dialog open={open} onClose={() => { note('closed'); setOpen(false); }} title="Invite"><Tags label="Inside" /></N.Dialog>
      <N.Tag invalid onRemove={() => {}}>Wrong one</N.Tag>
    </div>
  );
}

const show: Record<string, () => React.ReactNode> = {
  tags: () => <TagForm />,
  board: () => <Board look="columns" />, rows: () => <Board look="rows" />, list: () => <><List handle="start" /><List handle="none" prefix="whole " /></>,
  calendar: () => <Calendar />, timeline: () => <Timeline />, chart: () => <Chart />, changed: () => <Changed />, dialog: () => <InDialog />,
  long: () => <><div style={{ height: 300, overflow: 'auto' }} id="scroller"><List handle="start" /><div style={{ height: 600 }} /></div><div style={{ height: 1500 }} /></>,
};
createRoot(document.getElementById('app')!).render(
  <N.BrickoryProvider theme={q.get('theme') ?? 'blue'} mode={(q.get('mode') ?? 'light') as N.Mode} className="h-page">{show[q.get('show') ?? 'board']()}</N.BrickoryProvider>,
);
