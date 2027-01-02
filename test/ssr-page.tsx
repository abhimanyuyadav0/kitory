/* The newer parts, drawn by a server and then taken over by a browser. */
import * as N from '../src/index';

export function Page() {
  const days: N.CalendarItem[] = [{ id: '1', title: 'Training', start: '2027-01-31', end: '2027-02-02' }, { id: '2', title: 'Visit', start: '2027-01-01', time: '00:00' }];
  return (
    <N.BrickoryProvider>
      <N.Board label="Board" columns={[{ id: 'a', title: 'To do' }]} cards={[{ id: '1', column: 'a', title: 'Card' }]} />
      <N.DragList label="List" items={['One', 'Two']} itemId={(x) => x} itemName={(x) => x} />
      <N.EventCalendar label="Calendar" events={days} month="2027-01" onDayPress={() => {}} />
      <N.ProjectTimeline label="Timeline" items={[{ id: '1', title: 'Work', start: '2027-01-01', end: '2027-03-31', progress: 0.5 }]} marks={[{ date: '2027-02-01', label: 'Mark' }]} onItemChange={() => {}} />
      <N.HorizontalBarChart title="Chart" rows={[{ name: 'A', value: 1 }]} />
      <N.TagField label="People" defaultValue={['a', 'b@c']} suggestions={['x']} check={(v) => (v.includes('@') ? 'Wrong' : undefined)} max={5} name="people" />
      <N.List><N.FileItem name="a.pdf" size={2400} state="uploading" progress={0.5} onRemove={() => {}} /></N.List>
      <N.SplitView label="Split" list={<span>List</span>} open narrowBelow={500}><span>Details</span></N.SplitView>
      <N.SplitView label="Split two" list={<span>List</span>} empty="Nothing" resizable />
      <N.StackedBar title="Stacked" parts={[{ name: 'A', value: 1 }, { name: 'B', value: 2 }]} onPartPress={() => {}} />
      <N.SmallChart label="Small" values={[1, null, 3]} mark="highest" />
      <N.SmallChart label="Line" values={[1, 2, 3]} look="line" mark="last" width="100%" />
    </N.BrickoryProvider>
  );
}
