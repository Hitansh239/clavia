/* ── Projects (28 Nov): legal's own pieces of work that run for weeks or months — a deal, a dispute, a
   repapering programme, a regulation to get ready for. The list first, like Intake and Obligations; what sits
   inside a project is still to be defined, so a row opens its facts for now.
   PRJ_V2 false brings back the older Projects list (chats, vaults, playbooks and requests in a project). ── */
const PRJ_V2 = true;
const PRJ_SEED_V = 2;

const PRJ_TYPES = ['Transaction', 'Litigation', 'Regulatory', 'Contract programme', 'Commercial', 'Corporate', 'Policy', 'Investigation'];
const PRJ_LEADS = ['Roger Bennett', 'Grace Coleman', 'Matt Rivera', 'Elena Petrova', 'James Whitfield'];
/* who in the business the work is for */
const PRJ_OWNERS = [
  { name: 'Sarah Lin', role: 'VP Finance & Controller', unit: 'Finance' }, { name: 'Nadia Hussain', role: 'Chief Revenue Officer', unit: 'Sales' },
  { name: 'Leo Park', role: 'Head of Product', unit: 'Product' }, { name: 'Meera Nair', role: 'Head of IT Security', unit: 'IT' },
  { name: 'Rachel Okafor', role: 'Head of Procurement', unit: 'Procurement' }, { name: 'Dev Anand', role: 'VP Finance', unit: 'Finance' },
  { name: 'Priya Shah', role: 'Partnerships Manager', unit: 'Partnerships' }, { name: 'Hannah Lee', role: 'Marketing Manager', unit: 'Marketing' },
  { name: 'Sofia Marin', role: 'Account Executive', unit: 'Sales' },
];
const prjOwner = (n) => PRJ_OWNERS.find(o => o.name === n) || { name: n, role: '', unit: '' };
const PRJ_PRI = { high: { label: 'High', n: 3 }, medium: { label: 'Medium', n: 2 }, low: { label: 'Low', n: 1 } };

MX_ST.prj = {
  planning:  { label: 'Planning',  color: '#9A968E', svg: MX_RING },
  active:    { label: 'Active',    color: '#C28A1E', svg: MX_HALF },
  hold:      { label: 'On hold',   color: '#7C8AA0', svg: MX_PAUSE },
  done:      { label: 'Completed', color: '#3A8457', svg: MX_DONE },
  cancelled: { label: 'Cancelled', color: '#B5B0A7', svg: MX_CANCEL },
};
const PRJ_ORDER = { planning: 1, active: 0, hold: 2, done: 3, cancelled: 4 };

/* [id, name, type, status, lead, owner, priority, start, target, team, counterparty, budget, updated] */
const PRJ_SEED = [
  ['PRJ-214', 'Northwind acquisition: due diligence and SPA', 'Transaction', 'active', 'Grace Coleman', 'Sarah Lin', 'high', '2026-09-22', '2027-01-29', ['Roger Bennett', 'Matt Rivera'], 'Northwind Software Ltd', '£180,000', '2026-11-28T08:40'],
  ['PRJ-213', 'ICT supplier contracts: DORA register and repapering', 'Contract programme', 'active', 'Matt Rivera', 'Meera Nair', 'high', '2026-09-14', '2027-01-15', ['Elena Petrova'], '', '£40,000', '2026-11-27T16:05'],
  ['PRJ-212', 'Corvane Retail: claim for unpaid licence fees', 'Litigation', 'active', 'Roger Bennett', 'Nadia Hussain', 'high', '2026-08-03', '2027-02-12', ['James Whitfield'], 'Corvane Retail Ltd', '£95,000', '2026-11-26T11:20'],
  ['PRJ-211', 'Customer DPAs: move to the 2026 template', 'Contract programme', 'active', 'Grace Coleman', 'Nadia Hussain', 'medium', '2026-10-20', '2026-12-18', ['Elena Petrova'], '', '', '2026-11-27T09:15'],
  ['PRJ-210', 'Expense claims review after a whistleblower report', 'Investigation', 'active', 'Roger Bennett', 'Sarah Lin', 'high', '2026-11-10', '2026-12-04', [], '', '£25,000', '2026-11-28T07:55'],
  ['PRJ-209', 'Gulf expansion: UAE entity and reseller agreements', 'Corporate', 'active', 'Grace Coleman', 'Priya Shah', 'medium', '2026-10-01', '2027-01-08', ['James Whitfield'], 'Gulf Systems LLC', '£30,000', '2026-11-25T14:30'],
  ['PRJ-208', 'EU AI Act readiness for the Lumen platform', 'Regulatory', 'planning', 'Grace Coleman', 'Leo Park', 'medium', '2026-12-01', '2027-06-30', ['Matt Rivera'], '', '', '2026-11-24T10:10'],
  ['PRJ-207', 'Annual filings and board minutes: UK and US entities', 'Corporate', 'active', 'James Whitfield', 'Dev Anand', 'low', '2026-11-03', '2026-12-15', [], '', '', '2026-11-21T15:45'],
  ['PRJ-206', 'Supplier code of conduct rollout', 'Policy', 'hold', 'Matt Rivera', 'Rachel Okafor', 'low', '2026-09-01', '2027-02-26', [], '', '', '2026-11-12T12:00'],
  ['PRJ-205', 'Open-source licence audit of the platform', 'Regulatory', 'planning', 'Elena Petrova', 'Leo Park', 'medium', '2026-12-08', '2027-01-22', [], '', '', '2026-11-20T09:30'],
  ['PRJ-204', 'Cobalt Systems renewal: price and liability cap', 'Commercial', 'done', 'Grace Coleman', 'Rachel Okafor', 'medium', '2026-09-22', '2026-11-14', ['Matt Rivera'], 'Cobalt Systems Ltd', '', '2026-11-14T17:20'],
  ['PRJ-203', 'Website privacy notice and cookie banner update', 'Policy', 'done', 'Elena Petrova', 'Hannah Lee', 'low', '2026-10-05', '2026-11-07', [], '', '', '2026-11-07T11:05'],
];

function prjData() {
  const d = mxData();
  if (d.prjV !== PRJ_SEED_V || !Array.isArray(d.prj)) {
    d.prj = PRJ_SEED.map(([id, name, type, status, lead, owner, pri, start, target, team, cp, budget, updated]) =>
      ({ id, name, type, status, lead, owner, pri, start, target, team, cp, budget, updated: new Date(updated).toISOString(), ...prjInside(id) }));
    d.prjNext = 215; d.prjV = PRJ_SEED_V; save();
  }
  return d;
}
const prjOpenish = (p) => p.status !== 'done' && p.status !== 'cancelled';
const prjDays = (iso) => { const t = new Date(iso + 'T12:00'), n = new Date(); n.setHours(12, 0, 0, 0); return Math.round((t - n) / 864e5); };
const prjDate = (iso) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const prjPri = (k) => h('span', { class: 'ob-risk prj-pri', 'data-k': k }, h('span', { class: 'ob-risk-ic', html: OB_BARS(PRJ_PRI[k].n) }), PRJ_PRI[k].label);
const PRJ_DUE = ['Overdue', 'This week', 'Next 30 days', 'Later'];
const prjDueBucket = (p) => { const n = prjDays(p.target); return n < 0 ? 'Overdue' : n <= 7 ? 'This week' : n <= 30 ? 'Next 30 days' : 'Later'; };

function projectsV2View() {
  const d = prjData();
  const p = MX.projects.open && d.prj.find(x => x.id === MX.projects.open);
  if (MX.projects.open && !p) MX.projects.open = null;
  return p ? prjPage(p) : prjList();
}

function prjList() {
  const d = prjData();
  const st = MX.projects.list;
  if (!st.prjV) { st.tab = 'active'; st.sort = { key: 'target', dir: 1 }; st.prjV = 1; }
  const mine = (p) => p.lead === USER.name || (p.team || []).includes(USER.name);
  const TABS = [{ k: 'active', label: 'Active', in: prjOpenish },
    { k: 'mine', label: 'My Projects', in: (p) => prjOpenish(p) && mine(p) },
    { k: 'soon', label: 'Due in 30 Days', in: (p) => prjOpenish(p) && prjDays(p.target) <= 30 }];
  const face = (v) => v ? mxFace(v, 'pb-av mx-fpop-av') : null;
  const stMark = (v) => { const k = Object.keys(MX_ST.prj).find(k => MX_ST.prj[k].label === v); return k ? h('span', { class: 'mx-st-mi mx-fpop-st', style: `color:${MX_ST.prj[k].color}`, html: MX_ST.prj[k].svg }) : null; };
  const priMark = (v) => { const k = Object.keys(PRJ_PRI).find(k => PRJ_PRI[k].label === v); return k ? h('span', { class: 'ob-risk ob-risk--mark', 'data-k': k, html: OB_BARS(PRJ_PRI[k].n) }) : null; };
  const FILTERS = [
    { key: 'status', label: 'Status', of: (p) => MX_ST.prj[p.status].label, order: (v) => Object.values(MX_ST.prj).map(s => s.label).indexOf(v), mark: stMark,
      /* a finished one only shows under All, so choosing it moves the view there */
      test: (v, p) => { if ((v === 'Completed' || v === 'Cancelled') && st.tab !== 'all') st.tab = 'all'; return MX_ST.prj[p.status].label === v; } },
    { key: 'lead', label: 'Lead', of: (p) => p.lead, mark: face, label_of: (v) => v === USER.name ? `${v} (You)` : v, order: (v) => v === USER.name ? -1 : PRJ_LEADS.indexOf(v) },
    { key: 'type', label: 'Type', of: (p) => p.type, order: (v) => PRJ_TYPES.indexOf(v) },
    { key: 'pri', label: 'Priority', of: (p) => PRJ_PRI[p.pri].label, order: (v) => ['High', 'Medium', 'Low'].indexOf(v), mark: priMark },
    { key: 'target', label: 'Target', fixed: PRJ_DUE, order: (v) => PRJ_DUE.indexOf(v), of: prjDueBucket },
    { key: 'owner', label: 'Business Owner', of: (p) => p.owner, mark: face },
    { key: 'unit', label: 'Business Unit', of: (p) => prjOwner(p.owner).unit },
  ];
  const none = () => h('span', { class: 'mx-none' }, '—');
  const COLS = [
    { key: 'name', label: 'Project', track: 'minmax(220px, 3fr)', cell: (p) => h('span', { class: 'pb-row-name' }, p.name) },
    { key: 'type', label: 'Type', track: 'minmax(110px, 1fr)', cell: (p) => h('span', { class: 'prj-type' }, p.type) },
    { key: 'status', label: 'Status', track: 'minmax(104px, 1fr)', cell: (p) => mxStatusBtn('prj', p, () => setTimeout(t.paint, 420)) },
    { key: 'lead', label: 'Lead', track: 'minmax(140px, 1.2fr)', cell: (p) => h('span', { class: 'mx-dlg' }, mxFace(p.lead, 'pb-av mx-sb-av'), p.lead) },
    { key: 'owner', label: 'Business Owner', track: 'minmax(140px, 1.2fr)', cell: (p) => h('span', { class: 'mx-dlg', 'data-tip': prjOwner(p.owner).role }, mxFace(p.owner, 'pb-av mx-sb-av'), p.owner) },
    { key: 'pri', label: 'Priority', track: 'minmax(80px, .8fr)', cell: (p) => prjPri(p.pri) },
    { key: 'target', label: 'Target Date', track: 'minmax(96px, .9fr)', cell: (p) => mxDue(p.target + 'T17:00', !prjOpenish(p)) },
    { key: 'updated', label: 'Updated', off: true, track: 'minmax(84px, .8fr)', cell: (p) => h('span', { class: 'mx-created' }, pbWhen(p.updated)) },
    { key: 'id', label: 'Project #', off: true, track: '84px', cell: (p) => h('span', { class: 'mx-req-id' }, p.id) },
    { key: 'cp', label: 'Counterparty', off: true, track: 'minmax(130px, 1fr)', cell: (p) => p.cp || none() },
    { key: 'unit', label: 'Business Unit', off: true, track: 'minmax(96px, .8fr)', cell: (p) => prjOwner(p.owner).unit || none() },
    { key: 'team', label: 'Team', off: true, track: 'minmax(90px, .8fr)', cell: (p) => (p.team || []).length
      ? h('span', { class: 'prj-team', 'data-tip': p.team.join(', ') }, ...p.team.map(n => mxFace(n, 'pb-av prj-team-av'))) : none() },
    { key: 'start', label: 'Started', off: true, track: 'minmax(84px, .8fr)', cell: (p) => h('span', { class: 'mx-created' }, new Date(p.start + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })) },
    { key: 'budget', label: 'Outside Counsel Budget', off: true, num: true, track: 'minmax(110px, .9fr)', cell: (p) => p.budget || none() },
  ];
  const t = mxTable({
    label: 'Projects', st, allLabel: 'All', allLast: true,
    empty: 'No active projects. Everything legal is running has finished.',
    grid: '', columns: COLS, columnsKey: 'projects',
    tabs: TABS, tabOf: () => 'active',
    drops: ['status', 'lead', 'type', 'pri', 'target'], more: ['owner', 'unit'],
    items: () => d.prj,
    text: (p) => [p.id, p.name, p.type, p.lead, p.owner, p.cp, prjOwner(p.owner).unit, ...(p.team || [])].join(' '),
    filters: FILTERS,
    groups: [
      { key: 'type', label: 'Type', of: (p) => p.type, order: (v) => PRJ_TYPES.indexOf(v) },
      { key: 'status', label: 'Status', of: (p) => p.status, order: (v) => PRJ_ORDER[v], label_of: (v) => MX_ST.prj[v].label,
        mark: (v) => h('span', { class: 'mx-st-mi ob-grp-st', style: `color:${MX_ST.prj[v].color}`, html: MX_ST.prj[v].svg }) },
      { key: 'lead', label: 'Lead', of: (p) => p.lead, order: (v) => v === USER.name ? -1 : 0, mark: (v) => mxFace(v, 'pb-av ob-grp-av') },
      { key: 'pri', label: 'Priority', of: (p) => p.pri, order: (v) => ({ high: 0, medium: 1, low: 2 })[v], label_of: (v) => PRJ_PRI[v].label,
        mark: (v) => h('span', { class: 'ob-risk ob-risk--mark', 'data-k': v, html: OB_BARS(PRJ_PRI[v].n) }) },
      { key: 'unit', label: 'Business Unit', of: (p) => prjOwner(p.owner).unit },
    ],
    val: (p, k) => k === 'target' ? p.target : k === 'start' ? p.start : k === 'updated' ? p.updated : k === 'status' ? PRJ_ORDER[p.status]
      : k === 'pri' ? ({ high: 0, medium: 1, low: 2 })[p.pri] : k === 'unit' ? prjOwner(p.owner).unit.toLowerCase()
      : k === 'team' ? (p.team || []).length : k === 'budget' ? Number(String(p.budget || '0').replace(/[^\d]/g, '')) : String(p[k] || '~').toLowerCase(),
    open: (p) => mxOpen('projects', p.id),
    menu: (p, row) => [
      { label: 'Open', icon: 'files', run: () => mxOpen('projects', p.id) },
      prjOpenish(p) ? { label: 'Mark as Completed', icon: 'use', run: () => { const was = p.status; p.status = 'done'; p.updated = new Date().toISOString(); save(); t.paint();
        pbToast(`${p.name} is completed`, { label: 'Undo', run: () => { p.status = was; save(); t.paint(); } }); } } : null,
      { rule: true },
      { label: 'Delete', icon: 'trash', danger: true, run: () => mxRemove(d.prj, p, row, 'project', (back) => back && t.paint()) },
    ],
  });
  t.el.classList.add('prj-list');
  return mxListPage('Projects', mxCta('New Project', () => prjNewForm(t)), t.el);
}

/* a new project: the facts that place it in the list; what goes inside comes later */
function prjNewForm(t) {
  const d = prjData();
  const dim = h('div', { class: 'pb-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.mx-ap, .menu')) { e.stopPropagation(); close(); } };
  const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  const v = { type: 'Transaction', lead: USER.name, owner: null, pri: 'medium' };
  const field = (label, input) => h('div', { class: 'ob-f' }, h('span', { class: 'ob-f-l' }, label), input);
  const chev = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
  /* a person field: the photo and name, chosen from a short list */
  const person = (key, people, empty) => {
    const b = h('button', { class: 'ob-f-in ob-f-pick', type: 'button', 'aria-haspopup': 'menu' });
    const paint = () => b.replaceChildren(h('span', { class: 'ob-f-pick-v' }, ...(v[key] ? [mxFace(v[key], 'pb-av ob-f-av'), v[key]] : [h('span', { class: 'ob-faint' }, empty)])),
      h('span', { class: 'ob-f-pick-c', html: chev }));
    b.onclick = (e) => { e.stopPropagation(); pbWaysMenu(b, 'prj-pp', people.map(p => ({ key: p.name, name: p.name + (p.name === USER.name ? ' (You)' : ''), desc: p.role, on: p.name === v[key],
      icon: () => mxFace(p.name, 'pb-av') })), (k) => { v[key] = k; paint(); }, { keyboard: e.detail === 0, small: true }); };
    paint();
    return b;
  };
  const name = h('input', { class: 'ob-f-in', type: 'text', placeholder: 'e.g. Halden Logistics acquisition: due diligence' });
  const type = obPickField(v.type, PRJ_TYPES.map(x => ({ value: x, label: x })), (x) => { v.type = x; });
  const lead = person('lead', PRJ_LEADS.map(n => ({ name: n, role: (OB_PEOPLE.find(p => p.name === n) || {}).role || 'Counsel' })), 'Choose a lead');
  const owner = person('owner', PRJ_OWNERS, 'Who in the business it is for');
  const pri = obPickField(v.pri, Object.entries(PRJ_PRI).map(([k, r]) => ({ value: k, label: r.label })), (x) => { v.pri = x; }, (x) => prjPri(x));
  const plus = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  const target = h('input', { class: 'ob-f-in', type: 'date', value: plus(60) });
  const msg = h('p', { class: 'ob-f-msg', hidden: true });
  const create = () => {
    const say = !name.value.trim() ? 'Give the project a name.' : !v.owner ? 'Choose who in the business it is for.' : '';
    if (say) { msg.textContent = say; msg.hidden = false; (!name.value.trim() ? name : owner).focus(); return; }
    const p = { id: `PRJ-${d.prjNext++}`, name: name.value.trim(), type: v.type, status: 'planning', lead: v.lead, owner: v.owner, pri: v.pri,
      start: plus(0), target: target.value || plus(60), team: [], cp: '', budget: '', updated: new Date().toISOString(), ...prjInside(null) };
    d.prj.unshift(p); save();
    close(); MX.flash = p.id; if (!['active', 'all'].includes(MX.projects.list.tab)) MX.projects.list.tab = 'active';
    /* a new project opens on its own page, ready for the first question */
    mxOpen('projects', p.id);
    pbToast(`${p.id} created`, { label: 'Undo', run: () => { d.prj = d.prj.filter(x => x !== p); save(); mxClose('projects'); go('projects'); } });
  };
  dim.append(h('div', { class: 'pb-dlg ob-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'New project' },
    h('h2', { class: 'pb-dlg-t' }, 'New project'),
    field('Name', name), msg,
    h('div', { class: 'ob-f-grid' }, field('Type', type), field('Priority', pri), field('Lead', lead), field('Business owner', owner), field('Target date', target)),
    h('footer', { class: 'pb-confirm-foot' },
      h('button', { class: 'pb-btn', type: 'button', onclick: close }, 'Cancel'),
      h('button', { class: 'pb-btn pb-btn--primary', type: 'button', onclick: create }, 'Create Project'))));
  document.body.append(dim);
  addEventListener('keydown', onKey, true);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') create(); });
  requestAnimationFrame(() => name.focus());
}


/* ── inside a project (28 Nov): the name, an ask box, then Chats · Artifacts · Review Tables · Settings.
   Chats open as ordinary chats; a question asked here starts one and files it under the project.
   The seeded projects reuse chats, artifacts, review tables and vaults that already exist in the demo. ── */
defineArtifact({
  id: 'doc-nw-board', kind: 'doc', ext: 'docx',
  name: 'Northwind — contract risks for the board',
  sub: 'PRJ-214 · board paper',
  versions: [{ name: 'Board summary', when: '29 Sep · 12:15', by: 'Clavia', blocks: [
    { t: 'h1', v: 'Northwind acquisition — contract risks' },
    { t: 'meta', v: 'For the board · PRJ-214 · from the Northwind data room, as disclosed on 28 September' },
    { t: 'p', v: 'Three contract risks, largest first. Each one is quoted from the data room; page references are to the disclosed copies.' },
    { t: 'h2', v: '1. Harbor Retail can walk away' },
    { t: 'p', v: 'Northwind’s largest customer, at £1.9m a year, may terminate within 60 days of becoming aware of a change of control (MSA clause 18.2, page 27). The contract runs to 31 March 2028.' },
    { t: 'quote', v: 'If Supplier undergoes a Change of Control, Customer may terminate this Agreement by written notice given within sixty (60) days of becoming aware of it.' },
    { t: 'p', v: 'Recommendation: make Harbor’s written waiver a condition of completion, or price the risk into the SPA.' },
    { t: 'h2', v: '2. Share options vest in full on a sale' },
    { t: 'p', v: 'The employee share scheme rules accelerate vesting in full on a change of control. The cost falls on completion and should be in the price.' },
    { t: 'h2', v: '3. Three copyleft components in the product' },
    { t: 'p', v: 'The open-source licence register lists three components under copyleft licences. Ask the sellers for a warranty and a plan to replace them.' },
    { t: 'quote', v: 'Internal. Prepared for the board; not for the sellers.' },
  ] }],
});

const PRJ_INSIDE = {
  'PRJ-214': {
    description: 'Legal diligence on Northwind’s material contracts, and the share purchase agreement for the deal.',
    instructions: 'We are the buyer. Read Northwind’s contracts from the buyer’s side: flag anything that lets the other party end, change or block a contract when we take control, and anything that costs us money after completion.\nQuote the clause and page for every point. Keep answers short; the board reads the summaries.',
    memory: ['Lumen is buying all the shares of Northwind Software Ltd. It is a share sale, so contracts move with the company unless they say otherwise.',
      'Harbor Retail is Northwind’s largest customer, at £1.9m a year.',
      'The data room is in SharePoint. Grace adds documents there; read them from there, not from email attachments.',
      'The board wants risks ordered by money at stake, largest first.',
      'Signing target is 29 January 2027.'],
    vault: 'northwind-dataroom', tables: ['northwind'], arts: ['doc-nw-board'],
    chats: [{ ses: 'ses-northwind', by: 'Roger Bennett' },
      { id: 'nw-c2', title: 'Draft the diligence summary for the board', by: 'Grace Coleman', when: '2026-09-29T12:15', art: 'doc-nw-board',
        q: 'Draft a one-page diligence summary of the contract risks for the board.',
        a: 'Done. The summary is three risks in order of size: Harbor’s right to walk away on a change of control, accelerated vesting under the share scheme, and three copyleft components in the product.\n\nI would lead with Harbor. It is Northwind’s largest contract, at £1.9m a year, and the right to terminate lasts 60 days from when Harbor becomes aware of the sale.' },
      { id: 'nw-c1', title: 'Which contracts have change-of-control clauses?', by: 'Grace Coleman', when: '2026-09-28T19:00',
        q: 'Which of Northwind’s contracts have change-of-control clauses?',
        a: 'Two of the seven in the data room.\n\n- **Harbor Retail:** the customer may terminate within 60 days of an acquisition (clause 18.2, page 27). It is Northwind’s largest contract, worth £1.9m a year.\n- **Employee share scheme:** options vest in full on a sale.\n\nThe Brightline hosting agreement has no change-of-control clause, and its liability is capped at 12 months of fees.' }],
  },
  'PRJ-213': {
    description: 'Get every ICT supplier contract into the DORA register, and onto paper that meets it as each one renews.',
    instructions: 'Check supplier contracts against the supplier playbook. For each one, say when it renews, the last day to give notice, and whether it has the audit, exit and incident terms the register needs.',
    memory: ['Brightline Hosting renews on 14 January 2027. The notice date has passed.', 'Meera Nair owns the register; send her the gaps, not the full table.'],
    vault: 'suppliers-2026', tables: ['supplier-renewals'], arts: [],
    chats: [{ ses: 'ses-suppliers', by: 'Matt Rivera' }],
  },
  'PRJ-211': {
    description: 'Move every customer onto the 2026 Data Processing Addendum, holding the breach-notice and audit positions in the DPA playbook.',
    instructions: 'Use the DPA playbook. Never agree breach notice shorter than 72 hours. Say which customers are still on old paper.',
    memory: ['Harbor Retail and Brightwell both asked for breach notice under 72 hours.', 'One on-site audit a year on 30 days’ notice is within the playbook fallback.'],
    vault: 'customer-dpas', tables: ['customer-dpas'], arts: ['playbook-dpa', 'doc-bw-fiona'],
    chats: [{ ses: 'ses-breach', by: 'Roger Bennett' }, { ses: 'ses-bw', by: 'Roger Bennett' }],
  },
  'PRJ-209': {
    description: 'Set up the UAE entity and sign the first reseller agreements in the Gulf.',
    instructions: 'Draft reseller paper under English law with DIFC courts unless the reseller insists otherwise. Flag anything that needs a local agent or a trade licence.',
    memory: [], vault: null, tables: [], arts: [], chats: [],
  },
};
function prjInside(id) {
  const x = (id && PRJ_INSIDE[id]) || {};
  return { description: x.description || '', instructions: x.instructions || '', memory: [...(x.memory || [])],
    vault: x.vault || null, tables: [...(x.tables || [])], arts: [...(x.arts || [])], files: [],
    chats: (x.chats || []).map(c => ({ ...c })) };
}
/* the composer's project picker lists the real projects */
setTimeout(() => { try { if (typeof PROJECT_LIST !== 'undefined') PROJECT_LIST.splice(0, PROJECT_LIST.length, ...prjData().prj.filter(prjOpenish).map(p => p.name)); } catch (e) {} }, 0);

/* "12m", "3h", "1d" on a seeded chat, as a time */
const prjAgo = (meta) => { const m = /^(\d+)([mhd])$/.exec(meta || ''); if (!m) return new Date().toISOString();
  return new Date(Date.now() - (+m[1]) * { m: 6e4, h: 36e5, d: 864e5 }[m[2]]).toISOString(); };
function prjChatInfo(c) {
  if (c.ses) { const s = SESSIONS.find(x => x.id === c.ses); return s ? { title: s.label, when: c.when || prjAgo(s.meta), by: c.by } : null; }
  return { title: c.title, when: c.when, by: c.by };
}
function prjOpenChat(p, c) {
  if (c.ses) { const s = SESSIONS.find(x => x.id === c.ses); if (s) { thread = null; openSession(s); } return; }
  if (c.live && LIVE[c.live]) { thread = LIVE[c.live]; threadScroll = null; go('thread'); return; }
  if (c.a) return openSession({ id: `prj-${p.id}-${c.id}`, label: c.title, artifact: c.art || null,
    people: [{ name: c.by, online: true, owner: true }],
    messages: [{ role: 'user', text: c.q }, { role: 'bot', answer: c.a, artifact: c.art || null, steps: prjSteps(p) }] });
  /* a chat started here in an earlier visit: ask it again */
  prjAsk(p, c.q, c);
}
/* what a seeded project chat read: the project's vault, where it has one */
function prjSteps(p) {
  const v = p.vault && mxVault(p.vault);
  return v ? [{ source: SOURCES[v.source] ? v.source : 'read', query: `Read ${v.name}`, count: `${v.files.length} files` }] : [];
}
/* a question asked in the project starts an ordinary chat, filed under the project */
function prjAsk(p, text, again) {
  startThread(text);
  const c = again || { id: 'c' + Date.now().toString(36), by: USER.name, q: text };
  Object.assign(c, { live: thread.id, title: thread.title, when: new Date().toISOString() });
  if (!again) p.chats.unshift(c);
  thread.project = p.id;
  p.updated = c.when; save();
}
const prjArt = (id) => (typeof lcArt === 'function' ? lcArt(id) : ARTIFACTS[id]) || null;
/* what the project's chats made, then what was added to it */
function prjArts(p) {
  const made = p.chats.filter(c => c.live && LIVE[c.live]).flatMap(c => LIVE[c.live].messages.map(m => m.artifact).filter(Boolean));
  return [...new Set([...made, ...p.arts])].map(prjArt).filter(a => a && a.kind !== 'rtable');
}
const PRJ_X = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>';
const PRJ_KIND = { doc: 'Document', sheet: 'Spreadsheet', deck: 'Presentation', app: 'Interactive', mail: 'Email', playbook: 'Playbook', template: 'Template' };
function prjArtMark(a) {
  if (KIND_ICON[a.kind]) return h('span', { class: 'prj-art-ic', html: `<svg viewBox="0 0 24 24">${KIND_ICON[a.kind]}</svg>` });
  return h('span', { class: 'prj-art-ic prj-art-ic--line' }, icon(a.kind === 'playbook' ? 'playbooks' : 'templates', 'ico'));
}

function prjPage(p) {
  const d = prjData();
  const ps = (MX.projects.items[p.id] ||= {});
  let tab = ps.tab || 'chats';
  const touch = () => { p.updated = new Date().toISOString(); save(); };

  /* the name and the line under it are typed where they sit */
  const title = h('input', { class: 'prj-title', value: p.name, 'aria-label': 'Project name', placeholder: 'Untitled project',
    oninput: (e) => { p.name = e.target.value; touch(); } });
  const desc = h('textarea', { class: 'prj-desc', rows: '1', placeholder: 'Add a description', 'aria-label': 'Description',
    oninput: (e) => { p.description = e.target.value; fit(); touch(); } });
  desc.value = p.description || '';
  const fit = () => { desc.style.height = 'auto'; desc.style.height = desc.scrollHeight + 'px'; };
  requestAnimationFrame(fit);

  const more = h('button', { class: 'br-dots', type: 'button', 'aria-label': 'More', 'data-tip': 'More', html: PB_SVG.dots || '⋯',
    onclick: (e) => { e.stopPropagation(); menu(more, [
      prjOpenish(p) ? { label: 'Mark as Completed', icon: 'use', run: () => { const was = p.status; p.status = 'done'; touch(); repaint();
        pbToast(`${p.name} is completed`, { label: 'Undo', run: () => { p.status = was; save(); repaint(); } }); } }
        : { label: 'Reopen', icon: 'retry', run: () => { p.status = 'active'; touch(); repaint(); } },
      { rule: true },
      { label: 'Delete Project', icon: 'trash', danger: true, run: () => pbConfirm({ title: `Delete ${p.name}?`,
        lead: 'The project and its list of chats go. The chats, artifacts, review tables and Repository files stay where they are.', action: 'Delete',
        run: () => { const i = d.prj.indexOf(p); d.prj.splice(i, 1); save(); mxClose('projects'); go('projects');
          pbToast(`Deleted “${p.name}”`, { label: 'Undo', run: () => { d.prj.splice(i, 0, p); save(); mxOpen('projects', p.id); } }); } }) },
    ]); } });
  const repaint = () => { mxOpen('projects', p.id); };

  const facts = h('div', { class: 'mx-sub prj-sub' }, mxStatusBtn('prj', p, () => touch()),
    h('span', { class: 'mx-dot mx-sub-p' }, mxFace(p.lead, 'pb-av'), p.lead),
    h('span', { class: 'mx-dot' }, p.type),
    h('span', { class: 'mx-dot' }, 'Target ', prjDate(p.target)));

  /* the same ask box as New Chat, shorter; what is asked here is filed under the project */
  const ask = h('div', { class: 'ask prj-ask', html: '<textarea rows="1" aria-label="Ask about this project" placeholder="Ask anything about this project…"></textarea>'
    + '<div class="askbar"><button class="send" type="button" disabled aria-label="Send">' + ARROW + '</button></div>' });
  queueMicrotask(() => {
    if (!ask.isConnected) return;
    initComposer(ask, { agents: typeof agentPicks === 'function' ? agentPicks() : [], skills: typeof SKILL_LIST !== 'undefined' ? SKILL_LIST : [],
      projects: PROJECT_LIST, onSend: (text) => prjAsk(p, text) });
  });

  const TABS = [['chats', 'Chats'], ['arts', 'Artifacts'], ['tables', 'Review Tables'], ['settings', 'Settings']];
  const ink = h('span', { class: 'br-ink', 'aria-hidden': 'true' });
  const tabBtns = TABS.map(([k, label]) => h('button', { class: 'br-tab', type: 'button', role: 'tab', 'data-k': k, 'aria-selected': String(k === tab),
    onclick: () => { tab = ps.tab = k; tabBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.k === k))); placeInk(); paintBody(); } }, label));
  const tabs = h('div', { class: 'br-tabs prj-tabs', role: 'tablist' }, ...tabBtns, ink);
  const placeInk = () => { const on = tabBtns.find(b => b.dataset.k === tab); if (on?.offsetWidth) { ink.style.setProperty('--w', on.offsetWidth + 'px'); ink.style.setProperty('--x', on.offsetLeft + 'px'); } };
  requestAnimationFrame(placeInk);
  const body = h('div', { class: 'prj-body' });

  const row = (mark, main, sub, right, open, acts) => {
    const r = h('div', { class: 'prj-row', role: 'button', tabindex: '0', onclick: open, onkeydown: (e) => { if (e.key === 'Enter') open(); } },
      mark, h('span', { class: 'prj-row-t' }, h('span', { class: 'prj-row-n' }, main), sub ? h('span', { class: 'prj-row-s' }, sub) : null),
      h('span', { class: 'prj-row-r' }, ...[].concat(right || [])),
      acts ? h('button', { class: 'prj-row-x', type: 'button', 'aria-label': 'More', 'data-tip': 'More', html: PB_SVG.dots || '⋯',
        onclick: (e) => { e.stopPropagation(); menu(e.currentTarget, acts()); } }) : h('span', { class: 'prj-row-x is-none' }));
    return r;
  };
  const empty = (text) => h('p', { class: 'prj-empty' }, text);
  /* take something off the project, with a way back */
  const unlist = (list, item, what) => { const i = list.indexOf(item); list.splice(i, 1); touch(); paintBody();
    pbToast(`Removed “${what}” from the project`, { label: 'Undo', run: () => { list.splice(i, 0, item); save(); paintBody(); } }); };

  const chatsTab = () => {
    const xs = p.chats.map(c => ({ c, i: prjChatInfo(c) })).filter(x => x.i).sort((a, b) => new Date(b.i.when) - new Date(a.i.when));
    if (!xs.length) return [empty('No chats yet. Ask something above to start the first one.')];
    return [h('div', { class: 'prj-list' }, ...xs.map(({ c, i }) => row(
      h('span', { class: 'mx-tile mx-tile--chat prj-row-mark', html: MX_ASK_IC }), i.title, null,
      [mxFace(i.by, 'pb-av prj-row-av'), h('span', { class: 'prj-row-when' }, pbWhen(i.when))],
      () => prjOpenChat(p, c),
      () => [{ label: 'Open', icon: 'files', run: () => prjOpenChat(p, c) }, { rule: true },
        { label: 'Remove from Project', icon: 'unlink', run: () => unlist(p.chats, c, i.title) }])))];
  };

  const artsTab = () => {
    const xs = prjArts(p);
    if (!xs.length) return [empty('Documents, playbooks and other artifacts made in this project’s chats show here.')];
    return [h('div', { class: 'prj-list' }, ...xs.map(a => row(prjArtMark(a), a.name, PRJ_KIND[a.kind] || 'Artifact',
      [h('span', { class: 'prj-row-when' }, a.versions?.length ? (a.versions[a.versions.length - 1].when || '').split(' · ')[0] : '')],
      () => { location.hash = 'artifact/' + a.id; },
      p.arts.includes(a.id) ? () => [{ label: 'Open', icon: 'files', run: () => { location.hash = 'artifact/' + a.id; } }, { rule: true },
        { label: 'Remove from Project', icon: 'unlink', run: () => unlist(p.arts, a.id, a.name) }] : null)))];
  };

  const tablesTab = () => {
    const xs = p.tables.map(id => rtFind(id)).filter(Boolean);
    const add = h('button', { class: 'btn prj-add', type: 'button', onclick: () => mxPick({ title: 'Add a Review Table', sub: p.name,
      groups: [{ items: rtData().filter(t => !p.tables.includes(t.id)).map(t => ({ id: t.id, label: t.name, sub: `${t.docs.length} documents` })) }],
      onDone: (ids) => { p.tables.push(...ids); touch(); paintBody(); } }) }, icon('plus', 'ico ico-14'), 'Add Review Table');
    return [h('div', { class: 'prj-tab-head' }, add),
      xs.length ? h('div', { class: 'prj-list' }, ...xs.map(t => row(h('span', { class: 'prj-art-ic prj-art-ic--line' }, icon('tables', 'ico')), t.name,
        `${t.docs.length} documents · ${t.cols.length} columns`,
        [pbStatus(t.status), h('span', { class: 'prj-row-when' }, pbWhen(t.updated))],
        () => rtView(t),
        () => [{ label: 'Open', icon: 'files', run: () => rtView(t) }, { rule: true },
          { label: 'Remove from Project', icon: 'unlink', run: () => unlist(p.tables, t.id, t.name) }])))
        : empty('Add a review table to read the same questions across this project’s documents.')];
  };

  const card = (name, act, ...kids) => h('section', { class: 'prj-card' }, h('header', { class: 'prj-card-h' }, h('h3', {}, name), act || null), ...kids);
  const settingsTab = () => {
    /* instructions: read as text, edited in place */
    const ins = h('div', { class: 'prj-ins' });
    const paintIns = (editing) => {
      if (!editing) return ins.replaceChildren(p.instructions ? h('p', { class: 'prj-ins-t' }, p.instructions) : h('p', { class: 'prj-card-e' }, 'Tell Clavia how to work in this project: whose side we are on, what to flag, how to answer.'));
      const ta = h('textarea', { class: 'prj-ins-in', rows: '5', placeholder: 'e.g. We are the buyer. Quote the clause and page for every point.' });
      ta.value = p.instructions;
      ins.replaceChildren(ta, h('div', { class: 'prj-ins-foot' },
        h('button', { class: 'pb-btn', type: 'button', onclick: () => paintIns(false) }, 'Cancel'),
        h('button', { class: 'pb-btn pb-btn--primary', type: 'button', onclick: () => { p.instructions = ta.value.trim(); touch(); paintIns(false); paintEdit(); pbToast('Instructions saved'); } }, 'Save')));
      requestAnimationFrame(() => ta.focus());
    };
    const editBtn = h('button', { class: 'btn prj-card-btn', type: 'button', onclick: () => paintIns(true) });
    const paintEdit = () => editBtn.replaceChildren(...(p.instructions ? ['Edit'] : [icon('plus', 'ico ico-14'), 'Add']));
    paintIns(false); paintEdit();

    /* memory: what Clavia has learned here, each line can be forgotten or added by hand */
    const mem = h('div', { class: 'prj-mem' });
    const paintMem = () => mem.replaceChildren(...(p.memory.length ? p.memory.map((m, i) => h('div', { class: 'prj-mem-r' },
      h('span', { class: 'prj-mem-t' }, m),
      h('button', { class: 'prj-row-x', type: 'button', 'aria-label': 'Forget', 'data-tip': 'Forget', html: PRJ_X,
        onclick: () => { p.memory.splice(i, 1); touch(); paintMem(); pbToast('Forgotten', { label: 'Undo', run: () => { p.memory.splice(i, 0, m); save(); paintMem(); } }); } })))
      : [h('p', { class: 'prj-card-e' }, 'Clavia keeps what it learns about this project here after a few chats.')]));
    paintMem();
    const memAdd = h('button', { class: 'btn prj-card-btn', type: 'button', onclick: () => {
      const inp = h('input', { class: 'prj-mem-in', type: 'text', placeholder: 'Something Clavia should remember' });
      const done = (keep) => { if (keep && inp.value.trim()) { p.memory.push(inp.value.trim()); touch(); } paintMem(); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(true); if (e.key === 'Escape') done(false); });
      inp.addEventListener('blur', () => done(true));
      mem.append(inp); inp.focus(); } }, icon('plus', 'ico ico-14'), 'Add');

    /* files: the linked vault, then what was added here */
    const v = p.vault && mxVault(p.vault);
    const fileIn = h('input', { type: 'file', multiple: true, hidden: true, onchange: (e) => addFiles([...e.target.files]) });
    const addFiles = (fs) => { if (!fs.length) return; const now = new Date().toISOString();
      fs.forEach(f => p.files.unshift({ id: 'pf' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: f.name, size: f.size, by: USER.name, added: now }));
      touch(); paintBody(); pbToast(fs.length === 1 ? `Added ${fs[0].name}` : `Added ${fs.length} files`); };
    const size = (n) => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
    const fileRow = (f, own) => h('div', { class: 'prj-file' }, mxTile('file', mxExt(f.name)),
      h('span', { class: 'prj-row-t' }, h('span', { class: 'prj-row-n' }, f.name), h('span', { class: 'prj-row-s' }, own ? size(f.size) : [f.kind, f.size].filter(Boolean).join(' · '))),
      h('span', { class: 'prj-row-when' }, pbWhen(f.added)),
      own ? h('button', { class: 'prj-row-x', type: 'button', 'aria-label': 'Remove', 'data-tip': 'Remove', html: PRJ_X,
        onclick: () => unlist(p.files, f, f.name) }) : h('span', { class: 'prj-row-x is-none' }));
    const drop = h('button', { class: 'prj-drop', type: 'button', onclick: () => fileIn.click() },
      h('span', { class: 'prj-drop-ic', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 14v4.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V14"/></svg>' }),
      h('span', {}, 'Add PDFs, documents or other text to reference in this project'));
    ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, () => drop.classList.remove('is-over')));
    drop.addEventListener('drop', (e) => { e.preventDefault(); addFiles([...(e.dataTransfer?.files || [])]); });
    const files = h('div', { class: 'prj-files' },
      v ? h('div', { class: 'prj-vault', role: 'button', tabindex: '0', onclick: () => mxOpen('vault', v.id) },
        mxTile('vault'), h('span', { class: 'prj-row-t' }, h('span', { class: 'prj-row-n' }, v.name), h('span', { class: 'prj-row-s' }, `Repository · ${v.files.length} files`)),
        h('span', { class: 'prj-row-when' }, 'Open')) : null,
      ...p.files.map(f => fileRow(f, true)),
      ...(v ? v.files.map(f => fileRow({ ...f, kind: f.kind }, false)) : []),
      !v && !p.files.length ? drop : null, fileIn);
    const fileAdd = h('button', { class: 'btn prj-card-btn', type: 'button', onclick: () => fileIn.click() }, icon('plus', 'ico ico-14'), 'Add Files');

    /* the facts the list shows, in one place */
    const prop = (label, val) => h('div', { class: 'ob-prop' }, h('span', { class: 'ob-prop-l' }, label), h('span', { class: 'ob-prop-v' }, val));
    const who = (n, sub) => h('span', { class: 'mx-dlg' }, mxFace(n, 'pb-av mx-sb-av'), n, sub ? h('span', { class: 'ob-prop-sub prj-rel' }, sub) : null);
    const details = h('div', { class: 'ob-props' },
      prop('Lead', who(p.lead)), prop('Business owner', who(p.owner, prjOwner(p.owner).role)),
      prop('Team', p.team.length ? h('span', { class: 'prj-team-list' }, ...p.team.map(n => who(n))) : h('span', { class: 'ob-faint' }, 'Just the lead')),
      prop('Priority', prjPri(p.pri)), prop('Target date', prjDate(p.target)), prop('Started', prjDate(p.start)),
      p.cp ? prop('Counterparty', p.cp) : null, prop('Business unit', prjOwner(p.owner).unit || '—'),
      p.budget ? prop('Budget', h('span', {}, p.budget, h('span', { class: 'ob-prop-sub prj-rel' }, 'outside counsel'))) : null);

    return [card('Instructions', editBtn, ins), card('Memory', memAdd, mem), card('Files', v || p.files.length ? fileAdd : null, files), card('Details', null, details)];
  };

  const paintBody = () => body.replaceChildren(...({ chats: chatsTab, arts: artsTab, tables: tablesTab, settings: settingsTab })[tab]());
  paintBody();

  return h('div', { class: 'pb mx prj-page' },
    h('div', { class: 'prj-col' },
      h('div', { class: 'prj-top' }, h('button', { class: 'mx-back', type: 'button', onclick: () => { mxClose('projects'); go('projects'); } },
        h('span', { class: 'mx-back-ar', html: PB_SVG.chev }), 'Projects'), more),
      title, desc, facts, ask, tabs, body));
}
