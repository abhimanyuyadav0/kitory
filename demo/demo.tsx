import { useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import * as N from '../src/index';
const { Button, IconButton, Icon, Badge, Avatar } = N;

const faces = ['Meera Nair', 'Arjun Rao', 'Sana Khan', 'Dev Patel', 'Isha Bose', 'Kabir Jain'];
const I = Icon;

function Group({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className="d-group"><h2>{title}</h2>{children}</section>;
}
const Row = ({ name, children, stack }: { name: string; children: ReactNode; stack?: boolean }) => <div className="d-row"><h3>{name}</h3><div className={stack ? 'd-stack' : 'd-line'}>{children}</div></div>;

function Lab({ set }: { set: (v: { tokens: Record<string, string>; css: string }) => void }) {
  const [c, setC] = useState('#7A1F5C');
  const [r, setR] = useState(8);
  const [h, setH] = useState(40);
  const [on, setOn] = useState(false);
  const tokens = { 'color-bg-brand': c, 'color-bg-brand-hover': `color-mix(in srgb, ${c} 85%, black)`, 'color-text-on-brand': '#FFFFFF', 'color-border-brand': c, 'radius-medium': r + 'px', 'control-medium': h + 'px' };
  const css = `.brickory-root {\n${Object.entries(tokens).map(([k, v]) => `  --brickory-${k}: ${v};`).join('\n')}\n}`;
  const push = (o: boolean, t = tokens) => set({ tokens: o ? t : {}, css });
  return (
    <div className="d-lab">
      <div className="d-stack">
        <N.Switch label="Use my changes on this page" checked={on} onChange={(e) => { setOn(e.target.checked); push(e.target.checked); }} />
        <label className="d-colour">Main colour <input type="color" value={c} onChange={(e) => { setC(e.target.value); push(on, { ...tokens, 'color-bg-brand': e.target.value, 'color-bg-brand-hover': `color-mix(in srgb, ${e.target.value} 85%, black)`, 'color-border-brand': e.target.value }); }} /></label>
        <N.Slider label="Corner radius" min={0} max={20} value={r} format={(n) => n + 'px'} onChange={(n) => { setR(n); push(on, { ...tokens, 'radius-medium': n + 'px' }); }} />
        <N.Slider label="Control height" min={32} max={56} value={h} format={(n) => n + 'px'} onChange={(n) => { setH(n); push(on, { ...tokens, 'control-medium': n + 'px' }); }} />
      </div>
      <pre aria-label="CSS for your project">{css}</pre>
    </div>
  );
}

const full = (v: string) => (v.includes('@') && !v.includes('.') ? `“${v}” is not a full address` : undefined);
function Invite() {
  const [people, set] = useState(['u1', 'ravi@lotus']);
  const toast = N.useToast();
  return (
    <form className="d-grid" onSubmit={(e) => { e.preventDefault(); const problem = N.firstProblem(people, full); toast.show(problem ?? `Invited ${people.length}`, { tone: problem ? 'danger' : 'success' }); }}>
      <div className="d-stack">
        <N.TagField label="Invite to the event" value={people} onChange={set} check={full} max={10} name="guests" placeholder="Name or email" help="Press Enter after each one"
          suggestions={[{ value: 'u1', label: 'Arjun Rao', note: 'Team lead' }, { value: 'u2', label: 'Meera Nair', note: 'Product designer' }, 'Tara Menon', 'Dev Patel']} />
        <div className="d-line"><Button type="submit" size="small">Send invites</Button></div>
      </div>
      <N.TagField label="Topics" defaultValue={['Venue', 'Food']} placeholder="Add a topic" help="Anything you type becomes a tag" />
    </form>
  );
}
function Files() {
  const [files, set] = useState([
    { id: '1', name: 'Plan for the visit on Tuesday with everyone from both offices.pdf', size: 240000, state: 'ready' as N.FileState, progress: undefined as number | undefined },
    { id: '2', name: 'Front page.png', size: 6100000, state: 'uploading' as N.FileState, progress: 0.6 },
    { id: '3', name: 'Price list.pdf', size: 86000, state: 'error' as N.FileState, progress: undefined },
  ]);
  const remove = (id: string) => set((all) => all.filter((f) => f.id !== id));
  return (
    <div className="d-grid">
      {files.map((f) => (
        <N.FileItem key={f.id} name={f.name} size={f.size} state={f.state} progress={f.progress} error={f.state === 'error' ? 'Could not upload. Check your internet.' : undefined}
          onRemove={() => remove(f.id)} onRetry={f.state === 'error' ? () => set((all) => all.map((x) => (x.id === f.id ? { ...x, state: 'uploading', progress: 0.1 } : x))) : undefined}
          onSave={f.state === 'ready' ? () => {} : undefined} />
      ))}
    </div>
  );
}
const team = [
  { name: 'Meera Nair', role: 'Product designer', town: 'Pune' }, { name: 'Arjun Rao', role: 'Team lead', town: 'Bengaluru' },
  { name: 'Tara Menon', role: 'Office manager', town: 'Kochi' }, { name: 'Dev Patel', role: 'Support', town: 'Delhi' },
];
function Directory() {
  const [id, set] = useState<string | null>(null);
  const one = team.find((x) => x.name === id);
  return (
    <div className="d-split">
      <N.SplitView label="Team" look="card" resizable open={!!one} onBack={() => set(null)} backLabel="Team"
        empty={<N.EmptyState title="Nobody chosen">Choose a person to see more.</N.EmptyState>}
        list={<N.List>{team.map((x) => <N.ListItem key={x.name} start={<Avatar name={x.name} decorative />} title={x.name} note={x.role} chosen={x.name === id} onPress={() => set(x.name)} />)}</N.List>}>
        {one && <N.Person name={one.name} role={`${one.role}, ${one.town}`} />}
      </N.SplitView>
    </div>
  );
}
const shops = [
  { name: 'Market Road', today: 23, days: [10, 14, 12, null, 22, 8, 16, 19, 21, 6, 26, 23] },
  { name: 'Lake View', today: 15, days: [18, 17, 19, 16, 14, 15, 12, 13, 16, 14, 13, 15] },
  { name: 'Old Town', today: 9, days: [2, 3, 5, 4, 6, 8, 7, 9, 8, 10, 11, 9] },
];
function Shops() {
  const say = (x: (typeof shops)[number]) => { const n = x.days.filter((d): d is number => d !== null); return `${x.name}, last ${x.days.length} days. Lowest ${Math.min(...n)}, highest ${Math.max(...n)}, today ${x.today}.`; };
  return (
    <N.Card title="Shops" message="People each day">
      <N.Table caption="People in each shop" rows={shops} rowKey={(r) => r.name}
        columns={[{ key: 'name', header: 'Shop' }, { key: 'today', header: 'Today', align: 'end' }, { key: 'days', header: '12 days', cell: (r) => <N.SmallChart label={say(r)} values={r.days} mark="last" max={30} width={96} /> },
          { key: 'trend', header: 'Trend', cell: (r) => <N.SmallChart label={say(r)} values={r.days} look="line" mark="last" width={72} height={24} /> }]} />
    </N.Card>
  );
}

function Demo({ setLab }: { setLab: (v: { tokens: Record<string, string>; css: string }) => void }) {
  const toast = N.useToast();
  const [open, setOpen] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [page, setPage] = useState(4);
  const [plan, setPlan] = useState('team');
  const [stars, setStars] = useState(4);
  const [rows, setRows] = useState<string[]>([]);
  const [nav, setNav] = useState('Home');
  const [tags, setTags] = useState(['Design']);
  const close = () => setOpen(null);
  const people = [
    { name: 'Meera Nair', team: 'Design', days: 12, status: 'Approved' },
    { name: 'Arjun Rao', team: 'Sales', days: 4, status: 'Waiting' },
    { name: 'Sana Khan', team: 'Support', days: 19, status: 'Declined' },
  ];
  return (
    <>
      <Group id="change" title="Change the look">
        <p className="d-note">Turn this on and the whole page follows. The CSS beside it is what you would paste in your own project.</p>
        <Lab set={setLab} />
      </Group>

      <Group id="buttons" title="Buttons">
        <Row name="Kinds"><Button id="b-primary">Save changes</Button><Button kind="secondary">Cancel</Button><Button kind="soft">Add note</Button><Button kind="quiet">Skip</Button><Button kind="danger">Delete</Button></Row>
        <Row name="Sizes"><Button size="small">Small</Button><Button>Medium</Button><Button size="large">Large</Button></Row>
        <Row name="With icons, loading, off"><Button start={<I name="plus" />}>Add person</Button><Button end={<I name="arrow-right" />} kind="secondary">Next</Button><Button loading>Save changes</Button><Button disabled>Save changes</Button><Button href="#buttons" kind="secondary">A link</Button></Row>
        <Row name="Icon buttons"><N.Tooltip label="Edit details"><IconButton label="Edit"><I name="pencil" /></IconButton></N.Tooltip><IconButton label="Search" kind="secondary"><I name="search" /></IconButton><IconButton label="Add" kind="primary"><I name="plus" /></IconButton></Row>
      </Group>

      <Group id="forms" title="Forms">
        <div className="d-grid">
          <N.TextField label="Full name" placeholder="Meera Nair" help="As on your ID card" required />
          <N.TextField label="Work email" defaultValue="meera@" error="Add the part after @" />
          <N.PasswordField label="Password" defaultValue="mango-tree-9" strength={3} strengthText="Strong password" />
          <N.NumberField label="People" defaultValue={12} min={1} max={50} />
          <N.Select label="Country" placeholder="Choose a country" options={['India', 'Nepal', 'Sri Lanka']} />
          <N.SearchSelect id="city" label="City" placeholder="Search cities" options={['Bengaluru', 'Bhopal', 'Chennai', 'Delhi', 'Hyderabad', 'Kochi', 'Kolkata', 'Mumbai', 'Pune']} />
          <N.SearchSelect label="Teams" multiple defaultValue={['Design', 'Sales']} options={['Design', 'Engineering', 'Finance', 'Sales', 'Support']} />
          <N.DatePicker id="join" label="Joining date" placeholder="14 Jan 2027" defaultValue="2027-01-14" />
          <N.TimePicker id="time" label="Start time" defaultValue="09:30" />
          <N.TextField label="Off" value="Cannot be changed" disabled readOnly />
          <N.TextArea label="Reason" placeholder="A short reason" rows={3} />
          <N.FileUpload hint="PDF or JPG, up to 5 MB" onFiles={(f) => toast.show(`Added ${f[0].name}`, { tone: 'success' })} />
        </div>
        <Row name="Choices"><N.Checkbox label="Send me an email" help="Once a week" defaultChecked /><N.Checkbox label="Some chosen" mixed /><N.Radio name="r" label="Monthly" defaultChecked /><N.Radio name="r" label="Yearly" /><N.Switch label="Dark sidebar" defaultChecked /></Row>
        <Invite />
        <Files />
        <Row name="Code"><N.CodeInput label="Code from your email" value={code} onChange={setCode} onComplete={() => toast.show('Code is complete', { tone: 'success' })} /></Row>
        <div className="d-grid"><N.Slider label="Volume" defaultValue={40} /><N.Slider label="Salary" defaultValue={[20, 65]} format={(n) => `₹${n}k`} /></div>
        <Row name="Tags">{['Design', 'Sales', 'Remote'].map((t) => <N.Tag key={t} chosen={tags.includes(t)} onPress={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</N.Tag>)}<N.Tag onRemove={() => {}}>Pune</N.Tag></Row>
        <Row name="Calendar"><div className="d-box"><N.Calendar defaultValue="2027-01-14" /></div><div className="d-box"><N.Calendar range defaultValue={['2027-01-12', '2027-01-20']} /></div></Row>
      </Group>

      <Group id="feedback" title="Messages and progress">
        <Row name="Badges">{(['neutral', 'brand', 'info', 'success', 'warning', 'danger'] as const).map((t) => <Badge key={t} tone={t}>{t[0].toUpperCase() + t.slice(1)}</Badge>)}</Row>
        <div className="d-stack">
          <N.Alert title="Payslips come out on Friday">Check your bank details before then.</N.Alert>
          <N.Alert tone="success" title="Leave approved" onClose={() => {}} />
          <N.Alert tone="warning" title="Two people have no PAN number" actions={<Button size="small" kind="secondary">Add now</Button>} />
          <N.Alert tone="danger" title="We could not save this">Check your internet and try again.</N.Alert>
        </div>
        <Row name="Toasts"><Button kind="secondary" onClick={() => toast.show('Leave sent to Arjun', { action: { label: 'Undo', onPress: () => {} } })}>Plain</Button><Button kind="secondary" onClick={() => toast.show('Changes saved', { tone: 'success' })}>Success</Button><Button kind="secondary" onClick={() => toast.show('Could not send', { tone: 'danger' })}>Problem</Button></Row>
        <div className="d-grid"><N.ProgressBar label="Uploading photos" value={64} /><N.ProgressBar label="Setup" value={5} max={5} format={(a, b) => `${a} of ${b}`} /></div>
        <Row name="Loading"><N.Spinner size="small" /><N.Spinner /><N.Spinner size="large" /><N.Skeleton shape="circle" /><N.Skeleton width={220} /></Row>
        <div className="d-grid"><div className="d-box"><N.EmptyState title="No leave yet" action={<Button size="small">Ask for leave</Button>}>Your requests will show here.</N.EmptyState></div><div className="d-box"><N.EmptyState kind="offline" title="No internet" action={<Button size="small" kind="secondary">Try again</Button>}>Check your connection.</N.EmptyState></div></div>
      </Group>

      <Group id="windows" title="Dialogs, panels and menus">
        <Row name="Windows">{[['dialog', 'Dialog'], ['confirm', 'Delete question'], ['panel', 'Side panel'], ['left', 'Left panel'], ['sheet', 'Bottom sheet'], ['command', 'Search menu']].map(([k, t]) => <Button key={k} id={'open-' + k} kind="secondary" onClick={() => setOpen(k)}>{t}</Button>)}</Row>
        <Row name="Small ones">
          <N.Menu trigger={<Button kind="secondary" id="menu" end={<I name="chevron-down" />}>Options</Button>} items={[{ heading: 'This person' }, { label: 'Edit', icon: <I name="pencil" />, onPress: () => toast.show('Edit pressed') }, { label: 'Move', icon: <I name="folder" />, disabled: true }, '-', { label: 'Remove', icon: <I name="x" />, danger: true, onPress: () => setOpen('confirm') }]} />
          <N.Popover title="Leave left" trigger={<Button kind="secondary">Popover</Button>}>You have 12 days until March.</N.Popover>
        </Row>
        <N.Dialog open={open === 'dialog'} onClose={close} title="Ask for leave" message="Arjun will get this request." footer={<><Button kind="secondary" onClick={close}>Cancel</Button><Button onClick={() => { close(); toast.show('Request sent', { tone: 'success' }); }}>Send request</Button></>}>
          <div className="d-stack"><N.Select label="Type" options={['Casual', 'Sick']} /><N.DatePicker label="First day" defaultValue="2027-01-14" /><N.SearchSelect label="Cover person" options={faces} placeholder="Search people" /></div>
        </N.Dialog>
        <N.ConfirmDialog open={open === 'confirm'} onClose={close} title="Remove Sana Khan?" message="She will lose access today. Her records stay." kind="danger" confirmLabel="Remove" onConfirm={() => new Promise<void>((r) => setTimeout(() => { close(); r(); }, 500))} />
        <N.SidePanel open={open === 'panel'} onClose={close} title="Filters" footer={<Button onClick={close}>Show results</Button>}><div className="d-stack"><N.TextField label="Name" /><N.Checkbox label="Only my team" /></div></N.SidePanel>
        <N.SidePanel side="left" size="small" open={open === 'left'} onClose={close} title="Menu"><N.NavItem icon={<I name="user" />} active>People</N.NavItem><N.NavItem icon={<I name="folder" />}>Files</N.NavItem></N.SidePanel>
        <N.BottomSheet open={open === 'sheet'} onClose={close} title="Share"><N.List><N.ListItem title="Copy link" onPress={close} /><N.ListItem title="Send by email" onPress={close} /></N.List></N.BottomSheet>
        <N.CommandMenu open={open === 'command'} onOpenChange={(o) => setOpen(o ? 'command' : null)} commands={[{ id: '1', label: 'Ask for leave', group: 'Actions', icon: <I name="calendar" />, onPress: () => toast.show('Ask for leave') }, { id: '2', label: 'Add a person', group: 'Actions', icon: <I name="plus" />, onPress: () => toast.show('Add a person') }, { id: '3', label: 'Files', group: 'Pages', icon: <I name="folder" />, onPress: () => {} }]} />
      </Group>

      <Group id="navigation" title="Navigation">
        <div className="d-app">
          {(['page', 'dark'] as const).map((look, i) => (
            <N.Sidebar key={look} look={look} narrow={i === 1} logo={<span className="d-logo">B</span>} name="Brickory" aria-label={'Example ' + look}
              top={<N.Menu trigger={<N.CompanySwitcher name="Lotus Foods" note="42 people" />} items={[{ label: 'Lotus Foods' }, { label: 'Kite Studio' }]} />}
              bottom={<N.NavItem icon={<I name="lock" />}>Settings</N.NavItem>} person={<N.Person name="Meera Nair" role="HR lead" size="small" />}>
              <N.NavItem icon={<I name="folder" />} active={nav === 'Home'} onClick={() => setNav('Home')}>Home</N.NavItem>
              <N.NavItem icon={<I name="calendar" />} count={3} active={nav === 'Leave'} onClick={() => setNav('Leave')}>Leave</N.NavItem>
              <N.NavGroup icon={<I name="user" />} label="People" defaultOpen><N.NavItem active={nav === 'All'} onClick={() => setNav('All')}>All people</N.NavItem><N.NavItem>Teams</N.NavItem></N.NavGroup>
            </N.Sidebar>
          ))}
          <div className="d-app-main">
            <N.TopBar name={nav} actions={<><IconButton label="Search"><I name="search" /></IconButton><Avatar name="Meera Nair" size="small" /></>} />
            <N.TopBar look="dark" name="Dark" links={[{ label: 'Home', active: true, href: '#navigation' }, { label: 'People', href: '#navigation' }]} />
            <div className="d-stack d-pad">
              <N.Breadcrumb items={[{ label: 'People', href: '#navigation' }, { label: 'Design', href: '#navigation' }, { label: 'Meera Nair' }]} />
              <N.Tabs aria-label="Person" items={[{ id: 'a', label: 'About', content: 'Name, email and phone.' }, { id: 'b', label: 'Leave', count: 3, content: 'Three requests.' }, { id: 'c', label: 'Files', content: 'No files yet.' }]} />
              <N.Tabs look="pills" aria-label="Time" items={[{ id: 'd', label: 'Day' }, { id: 'w', label: 'Week' }, { id: 'm', label: 'Month' }]} />
              <N.Steps steps={['Company', 'People', 'Pay']} current={1} />
              <N.Pagination page={page} pages={12} onChange={setPage} />
              <N.Pagination look="short" page={page} pages={12} onChange={setPage} />
            </div>
            <N.TabBar value="home" items={[{ id: 'home', label: 'Home', icon: <I name="folder" /> }, { id: 'leave', label: 'Leave', icon: <I name="calendar" />, count: 2 }, { id: 'me', label: 'Me', icon: <I name="user" /> }]} />
          </div>
        </div>
      </Group>

      <Group id="data" title="People, cards and tables">
        <Row name="Avatars">{(['small', 'medium', 'large', 'extra-large'] as const).map((s, i) => <Avatar key={s} name={faces[i]} size={s} status={(['online', 'away', 'busy', 'offline'] as const)[i]} />)}<Avatar name="Lotus Foods" shape="square" size="large" /><Avatar /><N.AvatarGroup people={faces.map((name) => ({ name }))} /><N.AvatarUpload name="Dev Patel" onFile={() => toast.show('Photo added')} /></Row>
        <div className="d-grid">
          <N.Card title="Payroll" message="Runs on the last Friday" icon={<I name="calendar" />} footer={<Button size="small" kind="secondary">Open</Button>} />
          <N.Card title="Documents" message="8 letters are ready" icon={<I name="folder" />} onPress={() => toast.show('Card pressed')} />
          <N.NumberCard label="People" value="248" note="12 more than May" change="up" />
          <N.NumberCard label="Problems" value="7" note="3 more than May" change="up" goodWhen="down" />
        </div>
        <N.ChoiceCards label="Plan" value={plan} onChange={setPlan} options={[{ value: 'solo', title: 'Solo', message: 'For one person' }, { value: 'team', title: 'Team', message: 'Up to 50 people' }]} />
        <div className="d-grid"><N.PriceCard plan="Starter" price="₹0" every="a month" points={['Up to 5 people', 'Leave and holidays']} /><N.PriceCard plan="Growth" price="₹99" every="a person each month" points={['Any number of people', 'Pay and letters']} suggested /></div>
        <N.Table caption="Leave requests" stackOnPhone rows={people} rowKey={(r) => r.name} chosen={rows} onChosenChange={setRows}
          columns={[{ key: 'name', header: 'Name', cell: (r) => <N.Person name={r.name} role={r.team} size="small" />, sort: (a, b) => a.name.localeCompare(b.name) }, { key: 'days', header: 'Days', align: 'end', sort: (a, b) => a.days - b.days }, { key: 'status', header: 'Status', cell: (r) => <Badge tone={r.status === 'Approved' ? 'success' : r.status === 'Waiting' ? 'warning' : 'danger'}>{r.status}</Badge> }]} />
        <div className="d-grid">
          <div className="d-box"><N.List><N.ListItem start={<Avatar name="Sana Khan" />} title="Sana Khan" note="Support" onPress={() => {}} /><N.ListItem start={<Avatar name="Dev Patel" />} title="Dev Patel" note="Design" end="Today" /></N.List></div>
          <N.Accordion defaultOpen={['1']} items={[{ id: '1', title: 'When do I get paid?', content: 'On the last Friday of each month.' }, { id: '2', title: 'Can I change my bank?', content: 'Yes, before the 20th.' }]} />
          <N.Timeline items={[{ title: 'Applied', note: '2 January' }, { title: 'Interview', note: 'Tomorrow, 11:00 am', state: 'now' }, { title: 'Offer', state: 'next' }]} />
          <N.StarRating value={stars} onChange={setStars} />
        </div>
        <Directory />
      </Group>

      <Group id="charts" title="Charts">
        <div className="d-grid">
          <N.BarChart title="People joined" labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} series={[{ name: 'Joined', values: [12, 18, 9, 24, 31, 27] }]} />
          <N.LineChart title="Joined and left" labels={['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']} series={[{ name: 'Joined', values: [12, 18, 9, 24, 31, 27] }, { name: 'Left', values: [4, 6, 5, 9, 7, 11] }]} />
          <N.DonutChart title="People by team" parts={[{ name: 'Design', value: 42 }, { name: 'Sales', value: 78 }, { name: 'Support', value: 64 }, { name: 'Other', value: 30 }]} centerNote="people" />
          <N.HorizontalBarChart title="Open work by person" note="All teams" rows={['Meera Nair', 'Arjun Rao', 'Sana Khan', 'Dev Patel'].map((name, i) => ({ name, value: [7, 4, 5, 6][i], start: <Avatar name={name} size="small" decorative /> }))} />
          <N.StackedBar title="Where the time went" note="This month, 100 hours" parts={[{ name: 'Design', value: 46 }, { name: 'Sales', value: 28 }, { name: 'Support', value: 18 }, { name: 'Delivery', value: 8 }]} format={(v, share) => `${v} hours, ${share}%`} />
          <Shops />
        </div>
      </Group>

      <Planning />

      <Group id="override" title="One place, changed five ways">
        <p className="d-note">The same button each time. Nothing here uses !important.</p>
        <Row name="As it comes"><Button className="t-plain">Save changes</Button></Row>
        <Row name="Your class"><Button className="my-button t-class">Save changes</Button></Row>
        <Row name="A variable on one button"><Button className="t-var" style={{ '--brickory-button-radius': '999px', '--brickory-button-primary-bg': '#0F6B4F', '--brickory-button-primary-text': '#fff' }}>Save changes</Button></Row>
        <Row name="Only the label"><Button className="t-part" classNames={{ label: 'my-label' }} styles={{ start: { opacity: 0.6 } }} start={<I name="check" />}>Save changes</Button></Row>
        <Row name="Everything inside a box"><div className="my-box"><Button className="t-box">Save changes</Button><Badge tone="brand">New</Badge><N.Switch label="On" defaultChecked /></div></Row>
        <Row name="Your own theme, sizes and icons"><N.BrickoryProvider theme="mine" defaults={{ Button: { size: 'large' } }} icons={{ check: <b>✓</b> }}><div className="d-line"><Button className="t-theme" start={<I name="check" />}>Save changes</Button><N.Checkbox label="Chosen" defaultChecked /></div></N.BrickoryProvider></Row>
      </Group>
    </>
  );
}

type Work = { id: string; column: string; title: string; note?: string; tag?: 'Design' | 'Food' | 'Music'; who: string };
const work: Work[] = [
  { id: 'cards', column: 'todo', title: 'Print name cards', tag: 'Design', who: 'Arjun Rao' },
  { id: 'band', column: 'todo', title: 'Call the band', note: 'Ask for an evening slot', tag: 'Music', who: 'Dev Patel' },
  { id: 'venue', column: 'doing', title: 'Book the venue', note: 'For 120 people', tag: 'Design', who: 'Meera Nair' },
  { id: 'invites', column: 'doing', title: 'Send the invites', tag: 'Design', who: 'Meera Nair' },
  { id: 'food', column: 'check', title: 'Choose the food', note: 'Two menus left', tag: 'Food', who: 'Sana Khan' },
  { id: 'seats', column: 'check', title: 'Plan the seats', tag: 'Design', who: 'Isha Bose' },
];
const tones = { Design: 'info', Food: 'success', Music: 'warning' } as const;
const WorkCard = ({ c }: { c: Work }) => (
  <div className="d-card">
    <strong>{c.title}</strong>
    {c.note && <span className="d-card-note">{c.note}</span>}
    <span className="d-card-foot">{c.tag && <Badge tone={tones[c.tag]}>{c.tag}</Badge>}<Avatar name={c.who} size="small" /></span>
  </div>
);

function Planning() {
  const toast = N.useToast();
  const [cards, setCards] = useState(work);
  const [rows, setRows] = useState<Work[]>(() => work.slice(0, 5).map((c, i) => ({ ...c, column: i < 3 ? 'week' : 'later' })));
  const [steps, setSteps] = useState([
    { id: 'form', title: 'Form is complete', time: 'Always first', locked: true },
    { id: 'lead', title: 'Team lead says yes', time: '1 day' },
    { id: 'dates', title: 'HR checks the dates', time: '2 days' },
    { id: 'money', title: 'Finance agrees', time: '1 day' },
  ]);
  const [events, setEvents] = useState<N.CalendarItem[]>([
    { id: 'ny', title: 'New Year', start: '2027-01-01', tone: 'neutral' },
    { id: 'meera', title: 'Meera on leave', start: '2027-01-04', end: '2027-01-08' },
    { id: 'visit', title: 'Team visit', start: '2027-01-06', time: '10:00', tone: 'info' },
    { id: 'train', title: 'Training week', start: '2027-01-12', end: '2027-01-14', tone: 'success' },
    { id: 'rent', title: 'Rent is due', start: '2027-01-14', tone: 'warning' },
    { id: 'bank', title: 'Call with the bank', start: '2027-01-14', time: '15:30', tone: 'info' },
    { id: 'lunch', title: 'Team lunch', start: '2027-01-14', time: '13:00', color: '#9b467a' },
    { id: 'sana', title: 'Sana on leave', start: '2027-01-18', end: '2027-01-19' },
    { id: 'launch', title: 'Product launch', start: '2027-01-20', tone: 'danger' },
    { id: 'stock', title: 'Stock count', start: '2027-01-28', end: '2027-01-29', tone: 'info' },
  ]);
  const [plan, setPlan] = useState<N.TimelineWork[]>([
    { id: 'plan', title: 'Plan the event', note: 'Done', start: '2027-01-04', end: '2027-01-17', progress: 1, icon: <Avatar name="Meera Nair" size="small" /> },
    { id: 'place', title: 'Find a place', note: '6 of 11 done', start: '2027-01-11', end: '2027-02-14', progress: 0.55, icon: <Avatar name="Arjun Rao" size="small" /> },
    { id: 'invite', title: 'Invite people', note: '5 of 9 done', start: '2027-01-18', end: '2027-02-21', progress: 0.55, icon: <Avatar name="Sana Khan" size="small" /> },
    { id: 'food', title: 'Food and music', note: 'Not started', start: '2027-02-08', end: '2027-03-07', progress: 0, icon: <Avatar name="Dev Patel" size="small" /> },
    { id: 'day', title: 'The event', note: 'Not started', start: '2027-03-08', end: '2027-03-21', progress: 0, icon: <Avatar name="Isha Bose" size="small" /> },
    { id: 'thanks', title: 'Thank everyone', note: 'No dates yet', icon: <Avatar name="Kabir Jain" size="small" /> },
  ]);
  return (
    <Group id="planning" title="Planning">
      <p className="d-note">Move things with a mouse, a finger or the keyboard: Space picks up, the arrow keys move, Space drops.</p>
      <Row name="Board">
        <N.Board label="Event plan" className="d-wide" cards={cards} cardName={(c) => c.title} renderCard={(c) => <WorkCard c={c} />}
          columns={[{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'In progress', limit: 3 }, { id: 'check', title: 'Check' }, { id: 'done', title: 'Done' }]}
          onMove={(m) => setCards((all) => N.moveCard(all, m))} canMove={(c, to) => !(to === 'done' && c.id === 'band')}
          onCardPress={(c) => toast.show(c.title)} onAdd={(column) => setCards((all) => [...all, { id: 'new' + all.length, column, title: 'New card', who: 'Kabir Jain' }])} />
      </Row>
      <Row name="Board in rows">
        <N.Board label="What comes next" className="d-wide d-rows" look="rows" cards={rows} cardName={(c) => c.title} renderCard={(c) => <WorkCard c={c} />}
          columns={[{ id: 'week', title: 'This week' }, { id: 'later', title: 'Later' }]} onMove={(m) => setRows((all) => N.moveCard(all, m))} />
      </Row>
      <Row name="Drag list">
        <N.DragList label="Approval steps" className="d-narrow" items={steps} itemId={(x) => x.id} itemName={(x) => x.title} isFixed={(x) => !!x.locked} onReorder={setSteps}
          renderItem={(x) => <span className="d-step">{x.title}<small>{x.time}</small></span>} />
      </Row>
      <Row name="Event calendar">
        <N.EventCalendar label="Team calendar" defaultMonth="2027-01" events={events} actions={<Button size="small">Add event</Button>}
          onEventPress={(e) => toast.show(e.title)} onDayPress={(day) => toast.show('Add on ' + day)}
          onEventMove={(e, d) => setEvents((all) => all.map((x) => (x.id === e.id ? { ...x, ...d } : x)))} />
      </Row>
      <Row name="Project timeline">
        <N.ProjectTimeline label="Event plan" items={plan} showScale marks={[{ date: '2027-02-05', label: 'Tickets open' }, { date: '2027-03-19', label: 'Event day' }]} today="2027-01-20"
          onItemPress={(i) => toast.show(i.title)} onItemChange={(i, d) => setPlan((all) => all.map((x) => (x.id === i.id ? { ...x, ...d } : x)))} />
      </Row>
    </Group>
  );
}

const PAGES = [['change', 'Change the look'], ['buttons', 'Buttons'], ['forms', 'Forms'], ['feedback', 'Messages'], ['windows', 'Dialogs and menus'], ['navigation', 'Navigation'], ['data', 'People and cards'], ['charts', 'Charts'], ['planning', 'Planning'], ['override', 'Five ways to change']];
function App() {
  const q = new URLSearchParams(location.search);
  const [theme, setTheme] = useState(q.get('theme') ?? 'blue');
  const [mode, setMode] = useState(q.get('mode') ?? 'light');
  const [lab, setLab] = useState<{ tokens: Record<string, string> }>({ tokens: {} });
  const [menu, setMenu] = useState(false);
  return (
    <N.BrickoryProvider theme={theme} mode={mode as N.Mode} tokens={lab.tokens} className="d-page">
      <N.ToastProvider>
        <N.Sidebar className="d-side" logo={<span className="d-logo">B</span>} name="Brickory" phone={{ open: menu, onClose: () => setMenu(false) }}>
          {PAGES.map(([id, t]) => <N.NavItem key={id} href={'#' + id}>{t}</N.NavItem>)}
        </N.Sidebar>
        <div className="d-main">
          <N.TopBar className="d-top" sticky onMenu={() => setMenu(true)} actions={<>
            <N.Select aria-label="Theme" size="small" value={theme} onChange={(e) => setTheme(e.target.value)} options={[{ value: 'blue', label: 'Blue' }, { value: 'green', label: 'Green' }, { value: 'brick', label: 'Brick' }, { value: 'ink', label: 'Ink' }]} />
            <N.Switch label="Dark" checked={mode === 'dark'} onChange={(e) => setMode(e.target.checked ? 'dark' : 'light')} /></>} />
          <main><h1>Brickory for React</h1><p className="d-note">Every component in the package, working. Change the theme or turn on dark at the top.</p><Demo setLab={setLab} /></main>
        </div>
      </N.ToastProvider>
    </N.BrickoryProvider>
  );
}
createRoot(document.getElementById('app')!).render(<App />);
