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

const long = 'Plan for the visit on Tuesday morning with everyone from both offices and their guests.pdf';
function Files() {
  const [state, set] = useState<N.FileState>('uploading');
  const [gone, drop] = useState<string[]>([]);
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 360 }}>
      <N.FileItem name="Office tour.mp4" size={8000000} state="waiting" onRemove={() => note('remove', 'tour')} />
      <N.FileItem name="Front page.png" size={6100000} state="uploading" progress={0.6} onRemove={() => note('remove', 'front')} />
      <N.FileItem name="Unknown.bin" size={1000} state="uploading" />
      <N.FileItem name="Plan.pdf" size={240000} />
      <N.FileItem name="Price list.pdf" size={999} error="Could not upload. Check your internet." onRetry={() => note('retry')} onSave={() => note('save')} onRemove={() => note('remove', 'price')} />
      <N.FileItem name="Bill 1182.pdf" size={0} href="#bill" onSave={() => note('save', 'bill')} />
      <N.FileItem name={long} size={86000} onPress={() => note('open')} />
      <N.FileItem name="Photo.jpg" preview="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
      <N.FileItem name="Changing.txt" size={5000} state={state} progress={state === 'uploading' ? 0.5 : undefined} />
      <button type="button" onClick={() => set('ready')}>Finish</button>
      <button type="button" onClick={() => set('error')}>Break</button>
      <N.List aria-label="Files">
        {['a.txt', 'b.txt', 'c.txt'].filter((n) => !gone.includes(n)).map((n) => <N.FileItem key={n} name={n} size={2000} onRemove={() => drop((g) => [...g, n])} />)}
      </N.List>
    </div>
  );
}

const persons = Array.from({ length: 30 }, (_, i) => 'Person ' + (i + 1));
function Split() {
  const [id, set] = useState<string | null>(q.get('open'));
  const box = Number(q.get('box') ?? 0);
  return (
    <div style={{ height: 500, width: box || undefined }}>
      <N.SplitView label="People" open={id != null} onBack={() => set(null)} backLabel="People" side={(q.get('side') as 'left') ?? 'left'} look="card"
        resizable={!q.get('fixed')} narrowBelow={Number(q.get('below') ?? 720)} onListWidthChange={(px) => note('width', px)}
        empty={<N.EmptyState title="Nobody chosen">Choose a person.</N.EmptyState>}
        list={<><input aria-label="Find" /><N.List>{persons.map((n) => <N.ListItem key={n} title={n} note="Team" chosen={id === n} onPress={() => set(n)} />)}</N.List></>}>
        <h2>{id}</h2><button type="button">Change</button>
      </N.SplitView>
    </div>
  );
}

const work = [{ name: 'Design', value: 46 }, { name: 'Sales', value: 28 }, { name: 'Support', value: 18 }, { name: 'Delivery', value: 8 }];
const named = (parts: string[], values: number[]) => parts.map((name, i) => ({ name, value: values[i] }));
function Stacked() {
  const hours = (v: number, s: number) => `${v} hours, ${s}%`;
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 560, paddingTop: 60 }}>
      <div id="main"><N.StackedBar title="Where the time went" note="This month, 100 hours" parts={work} format={hours} onPartPress={(p) => note('part', p.name)} /></div>
      <div id="thirds"><N.StackedBar title="Thirds" parts={named(['a', 'b', 'c'], [1, 1, 1])} /></div>
      <div id="tiny"><N.StackedBar look="small" label="Tiny" parts={named(['big', 'tiny'], [100000, 1])} /></div>
      <div id="rest"><N.StackedBar title="Space" total={100} restLabel="Free" parts={named(['Used', 'Bad'], [25, -4])} /></div>
      <div id="zero"><N.StackedBar title="None" parts={named(['a', 'b'], [0, NaN])} emptyText="Nothing yet" /></div>
      <div id="many"><N.Card title="Inside a card"><N.StackedBar card={false} parts={named(['a', 'b', 'c', 'd', 'e', 'f'], [1, 2, 3, 1, 2, 3])} /></N.Card></div>
    </div>
  );
}
const Charts = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 300 }}>
    {([['one', { values: [5] }], ['gap', { values: [3, 5, null, 2, 4] }], ['zero', { values: [0, 0, 0] }], ['none', { values: [] }], ['nulls', { values: [null, null] }],
      ['last', { values: [1, 9, 3, null], mark: 'last' as const }], ['highest', { values: [1, 9, 3], mark: 'highest' as const }], ['first', { values: [1, 9, 3], mark: 0 }], ['nomark', { values: [1, 9, 3], mark: 'none' as const }],
      ['line', { values: [3, 5, null, 2, 4], look: 'line' as const, mark: 'last' as const }], ['lineone', { values: [4], look: 'line' as const }], ['flat', { values: [2, 2, 2], look: 'line' as const }],
      ['wide', { values: [1, 5, 2, 8], look: 'line' as const, mark: 'highest' as const, width: '100%' }], ['half', { values: [5], max: 10 }]] as const).map(([k, p]) => <div key={k} id={k}><N.SmallChart label={'Chart ' + k} {...p} /></div>)}
  </div>
);
const Many = () => <table><tbody>{Array.from({ length: 200 }, (_, i) => <tr key={i}><td><N.SmallChart label={'Shop ' + i} values={[i % 7, 3, 5, 8, 2, 6, 4, 9, 1, 7]} mark="last" /></td></tr>)}</tbody></table>;

const ChangedNew = () => (
  <N.BrickoryProvider defaults={{ TagField: { classNames: { count: 'h-def' } }, FileItem: { classNames: { note: 'h-def' } }, SplitView: { classNames: { details: 'h-def' } }, StackedBar: { classNames: { name: 'h-def' } }, SmallChart: { classNames: { bar: 'h-def' } } }}>
    <div style={{ maxWidth: 400, display: 'grid', gap: 12 }}>
      <N.TagField label="T" value={['a', 'b@c']} max={5} check={notFull} classNames={{ tag: 'h-one', label: 'h-cn' }} styles={{ control: spaced }} />
      <N.FileItem name="a.pdf" size={2} state="uploading" progress={0.5} classNames={{ name: 'h-cn', bar: 'h-one' }} styles={{ words: spaced }} />
      <div style={{ height: 120 }}><N.SplitView label="S" list={<span>List</span>} narrowBelow={100} classNames={{ list: 'h-cn', details: 'h-one' }} styles={{ line: spaced }} /></div>
      <N.StackedBar title="S" parts={[{ name: 'x', value: 1 }, { name: 'y', value: 1 }]} classNames={{ value: 'h-cn', part: 'h-one' }} styles={{ title: spaced }} />
      <N.SmallChart label="c" values={[1, 2, 3]} mark="last" classNames={{ bar: 'h-cn' }} />
      <N.SmallChart label="d" values={[1, 2, 3]} look="line" mark="last" styles={{ line: spaced }} classNames={{ dot: 'h-cn' }} />
    </div>
  </N.BrickoryProvider>
);

const show: Record<string, () => React.ReactNode> = {
  changednew: () => <ChangedNew />,
  stacked: () => <Stacked />, small: () => <Charts />, many: () => <Many />,
  split: () => <Split />,
  lines: () => <N.List><N.ListItem title="Plain" onPress={() => {}} /><N.ListItem title="Not" chosen={false} onPress={() => {}} /><N.ListItem title="Yes" chosen href="#x" /></N.List>,
  files: () => <Files />,
  sizes: () => <pre>{[0, 999, 1000, 240000, 6100000, 999999, 1500000000].map(N.formatSize).join('|')}</pre>,
  tags: () => <TagForm />,
  board: () => <Board look="columns" />, rows: () => <Board look="rows" />, list: () => <><List handle="start" /><List handle="none" prefix="whole " /></>,
  calendar: () => <Calendar />, timeline: () => <Timeline />, chart: () => <Chart />, changed: () => <Changed />, dialog: () => <InDialog />,
  long: () => <><div style={{ height: 300, overflow: 'auto' }} id="scroller"><List handle="start" /><div style={{ height: 600 }} /></div><div style={{ height: 1500 }} /></>,
};
createRoot(document.getElementById('app')!).render(
  <N.BrickoryProvider theme={q.get('theme') ?? 'blue'} mode={(q.get('mode') ?? 'light') as N.Mode} className="h-page">{show[q.get('show') ?? 'board']()}</N.BrickoryProvider>,
);
