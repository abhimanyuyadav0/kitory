/* The five planning parts, drawn by a server and then taken over by a browser. */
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
    </N.BrickoryProvider>
  );
}
