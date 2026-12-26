/* ── Obligations import at scale, 7 Dec ────────────────────────────────
   ("this pop-up doesn't scale when we have 50+ contracts … how do we make this asynchronous and easy to review")
   - More than OBI_AT files in Upload Signed Contracts start an import instead of reading in the dialog. The dialog
     closes at once; the list opens on To Check, grouped by contract.
   - The contracts are read in the background, three at a time. One quiet row at the top of the list says how far it
     has got; each contract's group appears as it is read. You can leave the page; the reading carries on.
   - When it ends: a toast with the totals and Review. The To Check list keeps the row with the totals (× to dismiss)
     and, after the groups, the contracts with nothing new and the ones that couldn't be read (Try Again).
   - Review in the list: a box on every row and on every group, and the bulk bar: Looks Right, Change Owner, Remove.
     Due date (No date), Owner (Unassigned) and Risk (High) filters find the rows that need a person.
   - On an obligation's page, Looks Right moves to the next one to check; ↑ and ↓ move between them.
   The Vault has 48 more signed contracts not read yet (scripted, below) so a demo can read 50 at once:
   Add Obligations → Upload Signed Contracts → Add From → Vault → Select All → Add → Read 50 Contracts.
   OBI_ON = false: every upload reads in the dialog as before. */
const OBI_ON = true;
const OBI_AT = 0;   // more files than this start an import in the background (0: every upload; 5 brings back the in-dialog review for small uploads)

/* ── 48 more signed contracts in the Vault (scripted) ── */
const OBI_CPS = ['Aldermoor Logistics', 'Bexley Health Partners', 'Carrow Freight', 'Dunmore Insurance Services', 'Elstree Media Group', 'Fenwick Labs',
  'Glenrock Energy', 'Hartwell Retail', 'Ivybridge Telecom', 'Juniper Payroll', 'Kestrel Aviation', 'Larchfield Foods', 'Merrion Capital', 'Netherby Systems',
  'Oakhurst Property', 'Pembroke Analytics', 'Quayside Shipping', 'Redcliffe Software', 'Saltmarsh Utilities', 'Thornbury Pharma', 'Upton Data Centres',
  'Westbrook Learning', 'Yarrow Biotech', 'Ashgrove Recruitment', 'Brackley Motors', 'Calloway Security', 'Denholm Engineering', 'Everly Travel',
  'Foxley Print', 'Greystone Hotels', 'Holloway Construction', 'Inchmore Water', 'Kingsmead Facilities', 'Lowther Chemicals', 'Orchard Payments',
  'Penrose Telecoms', 'Ravensworth Bank', 'Selby Packaging', 'Tamworth Care', 'Underwood Fleet', 'Valemount Pensions', 'Whitcombe Cloud',
  'Abbotsford Media', 'Birchwood Clinics', 'Coldharbour Mobility', 'Drayton Robotics', 'Eastleigh Foods', 'Farrow Marine'];
const OBI_OWNERS = ['Grace Coleman', 'Dev Anand', 'Meera Nair', 'Matt Rivera', 'Rachel Okafor', null];
/* each kind of contract: its name, and the clauses that set obligations, each with the obligation it sets */
const OBI_KINDS = [
  { short: 'Master Subscription Agreement', kind: 'Customer agreement', clauses: [
    { no: '3.1', head: 'Term and renewal', text: (c) => `This Agreement runs for two (2) years from ${c.startL} and then renews for twelve (12) months at a time unless either party gives ninety (90) days’ written notice.`,
      ob: { title: (c) => `Give notice if we will not renew with ${c.cp}`, type: 'Renewal', by: 'us', due: (c) => obiRenewNotice(c.start, 24, 90), risk: 'medium', why: 'Renews for 12 months if no one acts' } },
    { no: '4.2', head: 'Fees', text: (c) => `${c.cp} will pay each annual invoice within thirty (30) days of the invoice date.`,
      ob: { title: (c) => `${c.cp} pays the yearly subscription invoice`, type: 'Payment', by: 'them', every: 'Yearly', due: (c) => obiNext(c.start, 12, 30), risk: 'low', owner: 'Finance Team', why: 'Late payment holds up the year’s revenue' } },
    { no: '6.3', head: 'Service reports', text: () => 'The Provider will send the Customer a service report within ten (10) Business Days after the end of each quarter.',
      ob: { title: (c) => `Send ${c.cp} the quarterly service report`, type: 'Service levels', by: 'us', every: 'Quarterly', due: () => '2027-01-15', risk: 'low', why: 'A missed report is a breach of clause 6.3' } },
    { no: '12.2', head: 'Insurance', text: () => 'The Provider will maintain cyber insurance of at least £5,000,000 and send a certificate on each renewal.',
      ob: { title: (c) => `Send ${c.cp} our insurance certificate`, type: 'Insurance', by: 'us', every: 'Yearly', due: (c) => obiNext(c.start, 12, 0), risk: 'medium', why: 'The customer can withhold payment until it arrives' } },
  ] },
  { short: 'Services Agreement', kind: 'Supplier agreement', us: 'Client', clauses: [
    { no: '3.1', head: 'Term and renewal', text: (c) => `This Agreement runs for three (3) years from ${c.startL} and then renews for twelve (12) months unless the Client gives sixty (60) days’ notice.`,
      ob: { title: (c) => `Decide whether to renew ${c.cp}`, type: 'Renewal', by: 'us', due: (c) => obiRenewNotice(c.start, 36, 60), risk: 'high', why: 'Renews for 12 months at the current price if no one acts' } },
    { no: '4.1', head: 'Payment', text: (c) => `The Client will pay each monthly invoice from ${c.cp} within thirty (30) days.`,
      ob: { title: (c) => `Pay ${c.cp}’s monthly invoice`, type: 'Payment', by: 'us', every: 'Monthly', due: () => '2026-12-31', risk: 'low', owner: 'Finance Team', why: 'Interest runs on late invoices' } },
    { no: '11.1', head: 'Insurance', text: (c) => `${c.cp} will maintain public liability insurance of at least £5,000,000 and send the Client its certificate each year.`,
      ob: { title: (c) => `Get ${c.cp}’s insurance certificate`, type: 'Insurance', by: 'them', every: 'Yearly', due: (c) => obiNext(c.start, 12, 0), risk: 'medium', why: 'We carry the risk if their cover has lapsed' } },
    { no: '14.1', head: 'Exit', text: (c) => `When this Agreement ends, ${c.cp} will return or delete all Client Data within thirty (30) days.`,
      ob: { title: (c) => `${c.cp} returns our data when the agreement ends`, type: 'Data protection', by: 'them', when: '30 days after the agreement ends', risk: 'high', why: 'Our data stays with a former supplier' } },
  ] },
  { short: 'Data Processing Addendum', kind: 'Customer agreement', clauses: [
    { no: '6.1', head: 'Personal data breaches', text: () => 'The Processor will notify the Controller without undue delay, and in any event within forty-eight (48) hours, after becoming aware of a Personal Data Breach.',
      ob: { title: (c) => `Tell ${c.cp} of a personal data breach within 48 hours`, type: 'Data protection', by: 'us', when: 'Within 48 hours of a breach', risk: 'high', why: 'A late notice can put the customer in breach of GDPR' } },
    { no: '5.2', head: 'Subprocessors', text: () => 'The Processor will give the Controller thirty (30) days’ notice before adding or replacing a subprocessor.',
      ob: { title: (c) => `Give ${c.cp} 30 days’ notice of a new subprocessor`, type: 'Data protection', by: 'us', when: 'Before each new subprocessor', risk: 'medium', why: 'The customer can object and end the service' } },
    { no: '8.1', head: 'Audits', text: () => 'The Processor will allow one audit each year on thirty (30) days’ written notice.',
      ob: { title: (c) => `Support ${c.cp}’s yearly audit`, type: 'Compliance', by: 'us', every: 'Yearly', due: (c) => obiNext(c.start, 12, 60), risk: 'low', why: 'Refusing an audit is a breach of clause 8.1' } },
  ] },
  { short: 'Mutual Non-Disclosure Agreement', kind: 'NDA', clauses: [
    { no: '6.1', head: 'Duration', text: (c) => `Each party’s obligations under this Agreement last for three (3) years from ${c.startL}.`,
      ob: { title: (c) => `Keep ${c.cp}’s information confidential`, type: 'Confidentiality', by: 'us', due: (c) => obiAddM(c.start, 36), risk: 'low', why: 'A disclosure is a breach for three years' } },
    { no: '7.1', head: 'Return or destruction', text: () => 'Within fourteen (14) days of a written request, each party will return or destroy the other’s Confidential Information.',
      ob: { title: (c) => `Return or destroy ${c.cp}’s information on request`, type: 'Confidentiality', by: 'us', when: 'Within 14 days of a request', risk: 'medium', why: 'Keeping it after a request is a breach' } },
  ] },
  { short: 'Reseller Agreement', kind: 'Partner agreement', clauses: [
    { no: '6.1', head: 'Sales reports', text: (c) => `${c.cp} will send a report of its sales within fifteen (15) days after the end of each quarter.`,
      ob: { title: (c) => `Get ${c.cp}’s quarterly sales report`, type: 'Compliance', by: 'them', every: 'Quarterly', due: () => '2027-01-15', risk: 'low', why: 'Commission can’t be checked without it' } },
    { no: '3.1', head: 'Minimum commitment', text: (c) => `${c.cp} will order at least £150,000 of subscriptions in each Contract Year.`,
      ob: { title: (c) => `${c.cp} meets its yearly minimum order`, type: 'Payment', by: 'them', every: 'Yearly', due: (c) => obiNext(c.start, 12, 0), risk: 'medium', why: 'A shortfall lets us end exclusivity' } },
    { no: '14.2', head: 'Anti-bribery', text: (c) => `Each year ${c.cp} will send a certificate, signed by an officer, confirming it has complied with anti-bribery laws.`,
      ob: { title: (c) => `Get ${c.cp}’s anti-bribery certificate`, type: 'Compliance', by: 'them', every: 'Yearly', due: (c) => obiNext(c.start, 12, 30), risk: 'medium', why: 'Required by our own anti-bribery policy' } },
  ] },
];
/* per clause: the words that set the obligation (marked in the clause), and how its date is worked out (shown under the date) */
const obiDM = (iso) => new Date(iso + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).replace('Sept', 'Sep');
const obiDL = (iso) => obDate(iso, true);
const OBI_EXTRA = {
  'Master Subscription Agreement|3.1': { quote: 'ninety (90) days’ written notice', how: (c, o) => `Renews on ${obiDL(obiAddM(o.due, 0, 90))}, and notice is due 90 days before` },
  'Master Subscription Agreement|4.2': { quote: 'within thirty (30) days of the invoice date', how: (c) => `Invoiced each year on ${obiDM(c.start)} and paid within 30 days` },
  'Master Subscription Agreement|6.3': { quote: 'within ten (10) Business Days after the end of each quarter', how: () => 'Ten business days after the quarter ends on 31 Dec' },
  'Master Subscription Agreement|12.2': { quote: 'send a certificate on each renewal', how: (c) => `On each renewal, every ${obiDM(c.start)}` },
  'Services Agreement|3.1': { quote: 'sixty (60) days’ notice', how: (c, o) => `Renews on ${obiDL(obiAddM(o.due, 0, 60))}, and notice is due 60 days before` },
  'Services Agreement|4.1': { quote: 'within thirty (30) days', how: () => 'December’s invoice, paid within 30 days' },
  'Services Agreement|11.1': { quote: 'send the Client its certificate each year', how: (c) => `Each year on ${obiDM(c.start)}` },
  'Services Agreement|14.1': { quote: 'return or delete all Client Data within thirty (30) days' },
  'Data Processing Addendum|6.1': { quote: 'within forty-eight (48) hours' },
  'Data Processing Addendum|5.2': { quote: 'thirty (30) days’ notice before adding or replacing a subprocessor' },
  'Data Processing Addendum|8.1': { quote: 'one audit each year on thirty (30) days’ written notice', how: (c) => `Each year, 60 days after ${obiDM(c.start)}, when the audit window opens` },
  'Mutual Non-Disclosure Agreement|6.1': { quote: 'last for three (3) years', how: (c) => `Three years from ${c.startL}` },
  'Mutual Non-Disclosure Agreement|7.1': { quote: 'return or destroy the other’s Confidential Information' },
  'Reseller Agreement|6.1': { quote: 'within fifteen (15) days after the end of each quarter', how: () => 'Fifteen days after the quarter ends on 31 Dec' },
  'Reseller Agreement|3.1': { quote: 'at least £150,000 of subscriptions in each Contract Year', how: (c) => `The contract year ends each ${obiDM(c.start)}` },
  'Reseller Agreement|14.2': { quote: 'send a certificate, signed by an officer', how: (c) => `Each year, 30 days after ${obiDM(c.start)}` },
};
const obiAddM = (iso, m, days = 0) => { const d = new Date(iso + 'T12:00'); d.setMonth(d.getMonth() + m); d.setDate(d.getDate() + days); return obIso(d); };
/* the next date on or after today, stepping from the start */
const obiNext = (iso, step, days) => { let k = 0, d; do { d = obiAddM(iso, step * ++k, days); } while (d < obToday() && k < 40); return d; };
const obiRenewNotice = (iso, term, notice) => { let end = obiAddM(iso, term); while (obiAddM(end, 0, -notice) < obToday()) end = obiAddM(end, 12); return obiAddM(end, 0, -notice); };

const OBI_VAULT = OBI_CPS.map((cp, i) => {
  const K = OBI_KINDS[i % OBI_KINDS.length];
  const start = obIso(new Date(2023 + (i % 4), (i * 5) % 12, 1 + (i * 7) % 27));
  const c = { cp, start, startL: new Date(start + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) };
  /* most contracts set 2 to 4 obligations; every ninth sets none we track; two are scans that can't be read the first time */
  const pick = i % 9 === 4 ? [] : K.clauses.filter((_, k) => k < 2 + (i % 3));
  const id = 'vx-' + (i + 1);
  const obs = pick.map((cl, k) => ({ id: `OB-${3000 + i * 10 + k}`, cl }));
  return {
    id, name: `${cp} – ${K.short}`, short: K.short, kind: K.kind, us: K.us, party: `${cp} Ltd`, cp,
    signed: new Date(start + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep'),
    file: `${cp} – ${K.short} – Executed.pdf`, scan: i === 11 || i === 30,
    clauses: K.clauses.map(cl => obC(cl.no, cl.head, cl.text(c), obs.filter(x => x.cl === cl).map(x => x.id))),
    obi: obs.map(({ id: oid, cl }) => { const b = cl.ob;
      const o = { id: oid, title: b.title(c), contract: id, clause: cl.no, type: b.type, by: b.by, owner: b.owner || OBI_OWNERS[(i + cl.no.length) % OBI_OWNERS.length],
        risk: b.risk, status: 'open', act: 'manual', check: true, why: b.why, summary: cl.text(c) };
      if (b.due) o.due = b.due(c); else o.when = b.when;
      if (b.every) o.every = b.every;
      const x = OBI_EXTRA[`${K.short}|${cl.no}`];
      if (x?.quote) o.quote = x.quote;
      if (x?.how && o.due) o.how = x.how(c, o);
      return o; }),
  };
});
if (OBI_ON && typeof OB_PENDING !== 'undefined') OB_PENDING.push(...OBI_VAULT);

/* ── the import: files in, read three at a time in the background ──
   7 Dec, second pass ("you are replacing the current UI … it has to be some other screen"): an import has its own
   page, Obligations › Import · <date>. Nothing reaches the Obligations list until it is added from that page.
   OBI_LIST = true puts back the first pass, where the import ran on the list itself (To Check, a progress row,
   Couldn't Read and Nothing New sections, Looks Right in the bulk bar). */
const OBI_LIST = false;
const OBI = { timer: null, t: null, page: null, head: null, sel: {}, picked: {}, q: {} };
const obiAll = () => { const d = obData(); if (d.imp) { delete d.imp; } return (d.imps ||= []); };
const obiGet = (id) => obiAll().find(m => m.id === id) || null;
const obiLive = (m) => m.files.some(f => f.st !== 'done');
const obiCur = () => { const a = obiAll(); return a.find(obiLive) || a[a.length - 1] || null; };
const obiRunning = () => obiAll().some(obiLive);
const obiFound = (m = obiCur()) => m ? m.files.reduce((s, f) => s + (f.n || 0), 0) : 0;
const obiAdded = (m) => m.files.reduce((s, f) => s + (f.added?.length || 0), 0);
const obiWhen = (m) => { const t = new Date(m.at); return `${t.getDate()} ${t.toLocaleDateString('en-GB', { month: 'short' }).replace('Sept', 'Sep')}, ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };
const obiOpen = (id) => mxOpen('obligations', id);
function obiMap(f, taken) {
  const d = obData(), low = f.name.toLowerCase();
  const free = OB_PENDING.filter(c => !d.read.includes(c.id) && !taken.has(c.id));
  const named = (c) => low.includes(c.cp.toLowerCase().split(' ')[0]);
  let c;
  /* edge cases (8 Dec): the same file twice in one import, and a contract another import has already read */
  if (f.twin) return { c: null, k: 'twin' };
  const read = OB_PENDING.find(x => x.file === f.name && d.read.includes(x.id));
  if (read) {
    const held = obiAll().find(m => m.files.some(y => y !== f && y.c === read.id && y.k === 'new' && !y.added));
    return held ? { c: read.id, k: 'elsewhere', other: held.id } : { c: read.id, k: 'have' };
  }
  if ((c = free.find(x => x.file === f.name))) return { c: c.id, k: 'new' };
  if ((c = OB_CONTRACTS.find(x => x.file === f.name))) return { c: c.id, k: 'have' };
  if ((c = free.find(named))) return { c: c.id, k: 'new' };
  if ((c = OB_CONTRACTS.find(named))) return { c: c.id, k: 'have' };
  if ((c = free[0])) return { c: c.id, k: 'new' };
  return { c: null, k: 'none' };
}
function obiStart(files) {
  const m = { id: 'IMP-' + Date.now().toString(36), at: new Date().toISOString(), by: USER.name,
    files: files.map((f, i) => ({ i, name: f.name, src: f.src, st: 'queued', ...(files.findIndex(x => x.name === f.name) < i ? { twin: true } : {}) })) };
  obiAll().push(m); save();
  /* you stay where you are; on the Obligations list only the header changes (Imports appears) */
  if (state.view === 'obligations' && !MX.obligations.open) go('obligations');
  obiDock();   // the panel in the corner says how far it has got (8 Dec, like Google Drive's upload panel)
  obiRun();
}
function obiRun() {
  clearTimeout(OBI.timer);
  const m = obiAll().find(obiLive); if (!m) return;
  const d = obData();
  const busy = m.files.filter(f => f.st === 'reading');
  for (const f of m.files.filter(f => f.st === 'queued').slice(0, Math.max(0, 3 - busy.length))) f.st = 'reading';
  save(); obiPaint();
  OBI.timer = setTimeout(() => {
    if (!obiAll().includes(m)) return obiRun();   // discarded while reading
    const now = m.files.filter(f => f.st === 'reading');
    /* the ones that started first are done next, up to two a tick */
    for (const f of now.slice(0, 1 + Math.round(Math.random()))) {
      const taken = new Set(obiAll().flatMap(x => x.files).filter(x => x.c && x !== f).map(x => x.c));
      Object.assign(f, obiMap(f, taken));
      const c = f.c && obContract(f.c);
      if (f.k === 'new' && c?.scan && !f.retry) { f.k = 'fail'; f.n = 0; }
      else if (f.k === 'new') {
        /* found, not added: the obligations wait on the import's page until someone adds them */
        f.obs = structuredClone(c.obi || OB_PENDING_OBS.filter(o => o.contract === c.id)).map(o => { delete o.check; return o; });
        f.off = []; d.read.push(c.id);
        f.n = f.obs.length; if (!f.n) f.k = 'empty';
      } else f.n = 0;
      f.st = 'done';
    }
    save();
    const ended = !obiLive(m);
    obiPaint();
    if (ended) obiDone(m);
    if (obiRunning()) obiRun();
  }, 320 + Math.round(Math.random() * 320));
}
function obiDone(m) {
  /* the corner panel turns to the totals with Review; it opens again if it was closed */
  if (m.dock) m.dock.shut = false;
  save(); obiDock();
}
/* repaint what is on screen: the import's page, or the Imports button on the list */
function obiPaint() {
  if (OBI.page?.isConnected) OBI.page.paint();
  if (OBI.head?.isConnected) OBI.head.paint();
  obiDock();
  if (OBI_LIST && state.view === 'obligations' && !MX.obligations.open && OBI.t?.el?.isConnected) { OBI.t.el.classList.add('obi-live'); OBI.t.paint(); }
}
/* groups on To Check follow the order the contracts were read (first pass, OBI_LIST) */
function obiOrder(name) {
  const m = obiCur(); if (!m) return 0;
  const c = [...OB_CONTRACTS, ...OB_PENDING].find(x => x.name === name);
  const i = c ? m.files.findIndex(f => f.c === c.id) : -1;
  return i < 0 ? -1 : i;
}
/* a reload mid-import carries on where it was */
setTimeout(() => { try { if (OBI_ON && obiRunning()) obiRun(); if (OBI_ON) obiDock(); } catch {} }, 1200);
addEventListener('hashchange', () => setTimeout(() => { try { if (OBI_ON) obiDock(); } catch {} }));

/* ── the panel in the bottom right corner while contracts are read (8 Dec: "like Google Drive … which can be minimised")
   One import at a time, the latest not closed. Its header folds it to one line; × shows once the reading is done.
   Each contract says where it is; one that has something to review opens on the import's page. Hidden on that page. */
const OBI_MIN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
function obiDock() {
  const m = obiAll().slice().reverse().find(x => !x.dock?.shut);
  let el = document.querySelector('.obi-dock');
  const onPage = m && state.view === 'obligations' && MX.obligations.open === m.id;
  if (!OBI_ON || !m || onPage) { el?.remove(); return; }
  m.dock ||= { min: false, shut: false };
  const fresh = !el;
  if (fresh) el = h('div', { class: 'obi-dock', role: 'region', 'aria-label': 'Contracts being read' });
  const run = obiLive(m), done = m.files.filter(f => f.st === 'done').length, n = obiFound(m), bad = m.files.filter(f => f.k === 'fail').length;
  const fold = () => { m.dock.min = !m.dock.min; save(); obiDock(); };
  const y = el.querySelector('.obi-dock-list')?.scrollTop || 0;
  const right = (f) => f.st === 'queued' ? h('span', { class: 'obi-dock-wait', 'aria-label': 'Waiting' })
    : f.st === 'reading' ? h('span', { class: 'oba-spin' })
    : f.k === 'fail' ? h('span', { class: 'obi-dock-s is-bad' }, 'Couldn’t read')
    : f.k === 'new' ? h('span', { class: 'obi-dock-s' }, `${f.n} found`, h('span', { class: 'obi-dock-tick', html: OBA_TICK }))
    : h('span', { class: 'obi-dock-s' }, f.k === 'have' ? 'Already tracked' : f.k === 'elsewhere' ? 'In another import' : f.k === 'twin' ? 'Listed twice' : f.k === 'empty' ? 'None found' : 'Not matched');
  const openAt = (f) => { OBI.sel[m.id] = f.i; OBI.picked[m.id] = true; obiOpen(m.id); };
  el.classList.toggle('is-min', !!m.dock.min);
  el.replaceChildren(...[
    h('div', { class: 'obi-dock-h', role: 'button', tabindex: '0', 'aria-expanded': String(!m.dock.min), onclick: fold,
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fold(); } } },
      h('span', { class: 'obi-dock-t' }, run ? `${m.files.some(f => f.st !== 'queued') ? 'Reading' : 'Waiting to read'} ${mxPlural(m.files.length, 'contract')}` : `${mxPlural(m.files.length, 'contract')} read`),
      h('button', { class: 'pbv-icon obi-dock-b', type: 'button', 'aria-label': m.dock.min ? 'Expand' : 'Minimise', 'data-tip': m.dock.min ? 'Expand' : 'Minimise', html: OBI_MIN,
        onclick: (e) => { e.stopPropagation(); fold(); } }),
      run ? null : h('button', { class: 'pbv-icon obi-dock-b', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: OBA_X,
        onclick: (e) => { e.stopPropagation(); m.dock.shut = true; save(); el.classList.add('is-leaving'); setTimeout(() => obiDock(), 160); } })),
    h('div', { class: 'obi-dock-sum' },
      h('span', { class: 'obi-dock-sum-t' }, run ? `${done} of ${m.files.length} done · ${mxPlural(n, 'obligation')} found` : [`${mxPlural(n, 'obligation')} found`, bad ? `${bad} couldn’t be read` : null].filter(Boolean).join(' · ')),
      h('button', { class: 'obi-dock-go', type: 'button', onclick: () => obiOpen(m.id) }, 'Review')),
    run ? h('span', { class: 'obi-bar obi-dock-bar' }, h('i', { style: `width:${Math.round(done / m.files.length * 100)}%` })) : null,
    m.dock.min ? null : h('div', { class: 'obi-dock-list' }, ...m.files.map(f => {
      const c = f.st === 'done' && f.c ? obContract(f.c) : null, go = f.st === 'done' && f.k === 'new' && !f.added;
      return h(go ? 'button' : 'div', { class: 'obi-dock-f' + (go ? ' is-go' : ''), ...(go ? { type: 'button', onclick: () => openAt(f) } : {}) },
        h('img', { src: obFileArt(f.name), alt: '' }),
        h('span', { class: 'obi-dock-n' }, c ? c.cp : f.name.replace(/\.[a-z0-9]{2,4}$/i, '')),
        right(f));
    }))].filter(Boolean));
  if (fresh) document.body.append(el);
  const list = el.querySelector('.obi-dock-list'); if (list) list.scrollTop = y;
}

/* ── Imports, beside Add Obligations: shown once there is an import; a spinner while one is reading ── */
function obiHeadBtn() {
  if (!obiAll().length) return null;
  const b = h('button', { class: 'btn obi-head', type: 'button', 'aria-haspopup': 'menu',
    onclick: (e) => { e.stopPropagation();
      const list = obiAll().slice().reverse();
      menu(b, list.map(m => ({ label: `${obiWhen(m)} · ${mxPlural(m.files.length, 'contract')} · ${obiLive(m) ? 'Reading' : `${obiAdded(m)} of ${obiFound(m)} added`}`, run: () => obiOpen(m.id) })));
      if (openMenu) openMenu.style.minWidth = '300px'; } });
  b.paint = () => b.replaceChildren(...(obiRunning() ? [h('span', { class: 'oba-spin' })] : []), 'Imports');
  b.paint();
  OBI.head = b;
  return b;
}
if (OBI_ON) {
  const obiBaseHead = obHeadCtas;
  obHeadCtas = function (t) { const el = obiBaseHead(t); const b = obiHeadBtn(); if (b) el.insertBefore(b, el.lastChild); return el; };
  const obiBaseView = obligationsView;
  obligationsView = function () { const o = MX.obligations.open; return typeof o === 'string' && /^IMP-/.test(o) ? obiPage(o) : obiBaseView(); };
}

/* ── the import's page: its contracts on the left, the one picked on the right, Add in the footer ── */
const OBI_IC = {
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 12h16"/></svg>',
};
/* the words in a clause that set the obligation: the seed's own (o.quote), else the part of the binding sentence with a
   number of days, hours or months in it, else the binding sentence */
function obiMark(text, o) {
  let q = o.quote && text.includes(o.quote) ? o.quote : null;
  if (!q) { const sent = obBinding(text, o); q = (sent.match(/[^,.;]*\(\d+\)[^,.;]*/) || [sent])[0].trim(); }
  const i = text.indexOf(q);
  return i < 0 ? [text] : [text.slice(0, i), h('mark', {}, q), text.slice(i + q.length)];
}
const OBI_SECTS = [['review', 'To Review'], ['reading', 'Reading'], ['fail', 'Couldn’t Read'], ['added', 'Added'], ['left', 'Left Out'], ['none', 'Nothing New']];
const obiSect = (f) => f.st !== 'done' ? 'reading' : f.k === 'fail' ? 'fail' : f.added ? 'added' : f.k === 'new' ? (f.skip ? 'left' : 'review') : 'none';
const OBI_BOX = (on, part) => h('span', { class: 'mx-tpk-box' + (on || part ? ' is-on' : ''), html: on ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.3 2.8 2.8 6.2-6.4"/></svg>'
  : part ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4.5 8h7"/></svg>' : '' });
function obiPage(id) {
  const m = obiGet(id);
  if (!m) return obMissing(id);
  if (typeof pbToastEl !== 'undefined' && pbToastEl) { pbToastEl.remove(); pbToastEl = null; }
  const d = obData();
  const openRow = new Set();
  const ctOf = (f) => f.c ? obContract(f.c) : null;
  const plain = (n) => n.replace(/\.[a-z0-9]{2,4}$/i, '');
  const nameOf = (f) => { const c = ctOf(f); return f.st === 'done' && c ? c.cp : plain(f.name); };
  const subOf = (f) => { const c = ctOf(f); return f.k === 'twin' ? 'Listed twice' : f.st === 'done' && c ? c.short : f.st === 'queued' ? 'Waiting' : f.st === 'reading' ? 'Reading' : 'Not matched'; };
  const visible = () => { const q = (OBI.q[id] || '').toLowerCase().trim();
    return q ? m.files.filter(f => [f.name, ctOf(f)?.cp, ctOf(f)?.short].join(' ').toLowerCase().includes(q)) : m.files; };
  const ordered = () => { const v = visible(); return OBI_SECTS.flatMap(([k]) => v.filter(f => obiSect(f) === k)); };
  /* the contract on the right: the one you picked, else the first to review */
  const current = () => {
    const picked = m.files[OBI.sel[id]];
    if (picked && OBI.picked[id]) return picked;
    return m.files.find(f => obiSect(f) === 'review') || picked || m.files[0];
  };
  const pick = (f) => { OBI.sel[id] = f.i; OBI.picked[id] = true; openRow.clear(); paint(); mainIn.scrollTop = 0; };

  /* ── head ── */
  const more = h('button', { class: 'br-dots', type: 'button', 'aria-label': 'More actions', 'data-tip': 'More Actions', html: PB_SVG.dots,
    onclick: (e) => { e.stopPropagation(); mxGlyphs(); menu(more, [{ label: 'Discard Import', icon: 'trash', danger: true, run: discard }]); } });
  const sub = h('div', { class: 'mx-sub obi-sub' });
  const head = [h('button', { class: 'mx-back', type: 'button', onclick: () => { mxClose('obligations'); go('obligations'); } }, h('span', { class: 'mx-back-ar', html: PB_SVG.chev }), OB_NAME),
    h('header', { class: 'mx-head' }, h('div', { class: 'mx-head-main' }, h('h1', { class: 'mx-title obi-title' }, `Import of ${mxPlural(m.files.length, 'Contract')}`)), h('div', { class: 'mx-head-acts' }, more)),
    sub];
  const paintSub = () => {
    const run = obiLive(m), done = m.files.filter(f => f.st === 'done').length, n = obiFound(m), added = obiAdded(m);
    const ahead = run && !m.files.some(f => f.st !== 'queued') ? obiAll().find(x => x !== m && obiLive(x)) : null;
    if (ahead) { sub.hidden = false; return sub.replaceChildren(h('span', {}, `Waiting for the import of ${obiWhen(ahead)} to finish`)); }
    sub.replaceChildren(...(run
      ? [h('span', {}, obiWhen(m)), h('span', { class: 'mx-dot obi-sub-run' }, h('span', { class: 'oba-spin' }), `${done} of ${m.files.length} read`), h('span', { class: 'mx-dot' }, `${mxPlural(n, 'obligation')} found`),
        h('span', { class: 'obi-bar' }, h('i', { style: `width:${Math.round(done / m.files.length * 100)}%` }))]
      : []));   /* once read, no line under the title (8 Dec: "remove this") */
    sub.hidden = !run;
  };

  /* ── left: the contracts, by where they are ── */
  const find = h('input', { class: 'obi-find-in', type: 'search', placeholder: 'Search contracts', 'aria-label': 'Search contracts', value: OBI.q[id] || '',
    oninput: (e) => { OBI.q[id] = e.target.value; paintSide(); } });
  const sideList = h('div', { class: 'obi-side-list' });
  const side = h('div', { class: 'obi-side' }, h('label', { class: 'obi-find' }, h('span', { class: 'obi-find-ic', html: HX_S('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>') }), find), sideList);
  const rightOf = (f) => {
    const s = obiSect(f);
    if (s === 'reading') return f.st === 'reading' ? h('span', { class: 'oba-spin' }) : null;
    if (s === 'review') return h('span', { class: 'obi-ct-r' }, `${f.obs.length - f.off.length} of ${f.obs.length}`);
    if (s === 'added') return h('span', { class: 'obi-ct-r is-yes', html: OBA_TICK });
    return null;
  };
  const paintSide = () => {
    const y = sideList.scrollTop, cur = current(), v = visible();
    sideList.replaceChildren(...OBI_SECTS.flatMap(([k, label]) => {
      const fs = v.filter(f => obiSect(f) === k);
      if (!fs.length) return [];
      return [h('div', { class: 'obi-sec' }, h('span', {}, label), h('span', {}, String(fs.length))),
        ...fs.map(f => h('button', { class: 'obi-ct' + (f === cur ? ' is-on' : ''), type: 'button', 'aria-current': String(f === cur), onclick: () => pick(f) },
          h('img', { class: 'obi-ct-ic', src: obFileArt(f.name), alt: '' }),
          h('span', { class: 'obi-ct-t' }, h('span', { class: 'obi-ct-n' }, nameOf(f)), h('span', { class: 'obi-ct-s' }, subOf(f))),
          rightOf(f)))];
    }));
    if (!v.length) sideList.append(h('p', { class: 'obi-none' }, 'No contracts match'));
    sideList.scrollTop = y;
  };

  /* ── right: the contract's obligations, each ticked, with the clause it comes from ── */
  /* the right column: the contract's band stays put, its obligations scroll under it */
  const mainHead = h('div', { class: 'obi-main-band' }), mainIn = h('div', { class: 'obi-main-in' });
  const main = h('div', { class: 'obi-main' }, mainHead, mainIn);
  const chip = (label, run) => { const b = h('button', { class: 'obi-chip', type: 'button', onclick: (e) => { e.stopPropagation(); run(b); } }, ...label, h('span', { class: 'oba-pick-c', html: OBA_CHEV })); return b; };
  const obRow = (f, o, live) => {
    const on = live ? true : !f.off.includes(o.id), open = openRow.has(o.id), cl = obClause(o);
    const meta = [o.due ? `Due ${obDate(o.due, true)}` : (o.when || null), o.owner || 'Unassigned', cl ? `Clause ${obNoText(cl.no)} · ${cl.head}` : null].filter(Boolean);
    const box = live ? null : h('button', { class: 'oba-rv-box', type: 'button', role: 'checkbox', 'aria-checked': String(on), 'aria-label': (on ? 'Leave out ' : 'Include ') + o.title,
      onclick: (e) => { e.stopPropagation(); on ? f.off.push(o.id) : f.off.splice(f.off.indexOf(o.id), 1); save(); paint(); } }, OBI_BOX(on));
    return h('div', { class: 'oba-rv obi-rv' + (on ? '' : ' is-off') + (open ? ' is-open' : '') },
      h('div', { class: 'oba-rv-h', role: 'button', tabindex: '0', 'aria-expanded': String(open),
        onclick: () => { if (live) return obOpen(o.id); open ? openRow.delete(o.id) : openRow.add(o.id); paint(); },
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
        box,
        h('span', { class: 'oba-rv-t' }, h('span', { class: 'oba-rv-n' }, obTypeIc(o.type), o.title), h('span', { class: 'oba-rv-m' }, meta.join(' · '))),
        live ? h('span', { class: 'obi-open', 'aria-hidden': 'true', html: PB_SVG.chev }) : h('span', { class: 'oba-rv-c', html: OBA_CHEV })),
      open && !live ? record(f, o, cl) : null);
  };
  /* an open row (8 Dec, "does this expanded state do the justice?"): the clause on the left with only the words that set
     the obligation marked, and Open in Contract; on the right everything that was read, each changeable where it is */
  const set = (o, k, v) => { if (v == null || v === '') delete o[k]; else o[k] = v; save(); paint(); };
  const val = (content, run, label) => h('button', { class: 'obi-v', type: 'button', 'aria-haspopup': 'menu', 'aria-label': label,
    onclick: (e) => { e.stopPropagation(); run(e.currentTarget); } }, h('span', { class: 'obi-v-t' }, ...[].concat(content)), h('span', { class: 'obi-v-c', html: OBA_CHEV }));
  const pickFrom = (b, items) => { mxGlyphs?.(); menu(b, items); if (openMenu) openMenu.style.minWidth = Math.max(180, b.offsetWidth) + 'px'; };
  const record = (f, o, cl) => {
    const c = ctOf(f);
    const field = (label, control, under) => h('div', { class: 'obi-rec-r' }, h('span', { class: 'obi-rec-l' }, label), h('div', { class: 'obi-rec-c' }, control, under ? h('span', { class: 'obi-rec-u' }, under) : null));
    const title = h('textarea', { class: 'obi-in obi-in-t', rows: '1', 'aria-label': 'Obligation',
      onclick: (e) => e.stopPropagation(),
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } if (e.key === 'Escape') { e.target.value = o.title; e.target.blur(); } },
      onblur: (e) => { const v = e.target.value.trim(); if (v && v !== o.title) set(o, 'title', v); else e.target.value = o.title; } });
    title.value = o.title;
    const date = h('input', { class: 'obi-in obi-in-date', type: 'date', value: o.due || '', 'aria-label': 'Due date',
      onclick: (e) => e.stopPropagation(),
      onchange: (e) => { if (e.target.value) { delete o.when; delete o.how; set(o, 'due', e.target.value); } } });
    const due = o.due || o.setDate ? date
      : h('span', { class: 'obi-when' }, h('span', {}, o.when || 'No date'), h('button', { class: 'obi-link', type: 'button', onclick: (e) => { e.stopPropagation(); o.setDate = true; paint(); } }, 'Set a Date'));
    const parties = [['us', OB_ORG.name], ['them', c?.cp || 'Counterparty']];
    return h('div', { class: 'obi-rec', onclick: (e) => e.stopPropagation() },
      h('div', { class: 'obi-rec-cl' },
        cl ? h('div', { class: 'obi-rec-cl-h' }, h('span', {}, `Clause ${obNoText(cl.no)} · ${cl.head}`),
          h('button', { class: 'obi-link', type: 'button', onclick: (e) => { e.stopPropagation(); docAt = { f, no: cl.no }; paint(); } }, 'Open in Contract')) : null,
        cl ? h('p', { class: 'obi-rec-q' }, ...obiMark(cl.text, o)) : h('p', { class: 'obi-rec-q is-none' }, 'No clause was recorded for this obligation.')),
      h('div', { class: 'obi-rec-f' },
        field('Obligation', title),
        field('Type', val([obTypeIc(o.type), o.type], (b) => pickFrom(b, OB_TYPES.map(t => ({ label: t, tick: t === o.type, run: () => set(o, 'type', t) }))), 'Type')),
        field(o.every ? 'First Due' : 'Due', due, o.due ? o.how : null),
        field('Repeats', val(o.every || 'One time', (b) => pickFrom(b, [null, 'Monthly', 'Quarterly', 'Yearly'].map(x => ({ label: x || 'One time', tick: (o.every || null) === x, run: () => set(o, 'every', x) }))), 'Repeats')),
        field('Responsible', val(o.by === 'them' ? parties[1][1] : parties[0][1], (b) => pickFrom(b, parties.map(([k, l]) => ({ label: l, tick: (o.by || 'us') === k, run: () => set(o, 'by', k) }))), 'Responsible party')),
        field('Owner', val(o.owner ? [obFace(o.owner, 'pb-av obi-v-av'), o.owner] : [h('span', { class: 'obi-faint' }, 'Unassigned')], (b) => obPeoplePick(b, o.owner, (nm) => set(o, 'owner', nm)), 'Owner')),
        field('Risk', val([h('span', { class: 'ob-risk ob-risk--mark', 'data-k': o.risk, html: OB_BARS(OB_RISK[o.risk].n) }), OB_RISK[o.risk].label],
          (b) => pickFrom(b, Object.keys(OB_RISK).map(k => ({ label: OB_RISK[k].label, tick: k === o.risk, run: () => set(o, 'risk', k) }))), 'Risk'))));
  };
  /* the whole signed contract in the right column, at the clause */
  let docAt = null;
  const paintDoc = (f) => {
    const c = ctOf(f);
    mainHead.replaceChildren(h('div', { class: 'obi-doc-bar' },
      h('button', { class: 'mx-back obi-doc-back', type: 'button', onclick: () => { docAt = null; paint(); } }, h('span', { class: 'mx-back-ar', html: PB_SVG.chev }), 'Obligations'),
      h('span', { class: 'obi-doc-n' }, c.name)));
    const page = h('div', { class: 'doc-page ob-doc obi-doc' },
      h('h1', { class: 'doc-h1' }, c.short),
      h('p', { class: 'doc-meta' }, `${OB_ORG.name} and ${c.party} · signed ${c.signed}`),
      ...obFullDoc(c).map(b => b.t === 'h2' ? h('h2', { class: 'doc-h2' }, b.v)
        : h('p', { class: 'doc-p ob-cl' + (b.c.no === docAt.no ? ' ob-hit' : '') }, /[.]/.test(b.c.no) ? h('b', { class: 'ob-cl-n' }, `${obNoText(b.c.no)} ${b.c.head}. `) : null, b.c.text)));
    mainIn.classList.add('is-doc');
    mainIn.replaceChildren(page);
    requestAnimationFrame(() => { const hit = page.querySelector('.ob-hit'); if (hit) mainIn.scrollTop += hit.getBoundingClientRect().top - mainIn.getBoundingClientRect().top - 96; });
  };
  const paintMain = () => {
    const f = current(); if (!f) { mainHead.replaceChildren(); return mainIn.replaceChildren(); }
    if (docAt && docAt.f === f && ctOf(f)) return paintDoc(f);
    docAt = null; mainIn.classList.remove('is-doc');
    const y = mainIn.scrollTop, s = obiSect(f), c = ctOf(f);
    const top = h('div', { class: 'obi-main-h' },
      h('img', { class: 'obi-main-ic', src: obFileArt(f.name), alt: '' }),
      h('div', { class: 'obi-main-t' }, h('h2', {}, f.st === 'done' && c ? c.name : plain(f.name)),
        h('span', {}, [f.st === 'done' && c ? `Signed ${c.signed}` : null, f.name].filter(Boolean).join(' · '))));
    let body;
    /* a contract with nothing to review: the empty state Obligations already uses (icon, one line, one action) */
    const empty = (ic, head, line, act) => [h('div', { class: 'ob-empty obi-empty' },
      h('span', { class: 'ob-empty-ic' + (ic === 'spin' ? ' is-spin' : ''), html: ic === 'spin' ? '' : ic }, ic === 'spin' ? h('span', { class: 'oba-spin' }) : null),
      h('b', {}, head), h('p', {}, line), act || null)];
    const tracked = f.c ? obAll().filter(o => o.contract === f.c).length : 0;
    if (s === 'reading') body = empty('spin', f.st === 'reading' ? 'Reading this contract' : 'Waiting to be read', 'Its obligations will be listed here, each with the clause it comes from.');
    else if (s === 'fail') body = empty(OBI_IC.scan, 'Couldn’t read this file', 'It is a scanned image with no text layer. Upload a text PDF or Word copy, or try again.',
      h('button', { class: 'btn', type: 'button', onclick: () => { Object.assign(f, { st: 'queued', retry: true }); delete f.k; delete f.c; save(); OBI.picked[id] = true; OBI.sel[id] = f.i; obiRun(); } }, 'Try Again'));
    else if (s === 'none' && f.k === 'have') body = empty(OBA_TICK, 'Already on the list', `${mxPlural(tracked, 'obligation')} from this contract ${tracked === 1 ? 'is' : 'are'} tracked. Nothing new was found.`,
      h('button', { class: 'btn', type: 'button', onclick: () => { const first = obAll().find(o => o.contract === f.c); if (first) obOpen(first.id); } }, 'View Obligations'));
    else if (s === 'none' && f.k === 'empty') body = empty(OBI_IC.doc, 'No obligations found', 'No clause in this contract sets a date, payment, notice or duty to track.',
      h('button', { class: 'btn', type: 'button', onclick: () => obAddManual({ paint: () => { if (OBI.page?.isConnected) OBI.page.paint(); } }, f.c) }, 'Add Manually'));
    else if (s === 'none' && f.k === 'elsewhere') body = empty(OBI_IC.doc, 'Already in another import', `It was read in the import of ${obiWhen(obiGet(f.other) || m)}, and its obligations are waiting there to be added.`,
      obiGet(f.other) ? h('button', { class: 'btn', type: 'button', onclick: () => { OBI.picked[f.other] = true; OBI.sel[f.other] = obiGet(f.other).files.find(y => y.c === f.c)?.i ?? 0; obiOpen(f.other); } }, 'Open That Import') : null);
    else if (s === 'none' && f.k === 'twin') body = empty(OBI_IC.doc, 'Listed twice', 'This file is in the import more than once. Its obligations are under the first copy.');
    else if (s === 'left') body = empty(OBI_IC.doc, 'Left out', `None of its ${mxPlural(f.obs.length, 'obligation')} were added.`,
      h('button', { class: 'btn', type: 'button', onclick: () => { delete f.skip; f.off = []; save(); OBI.picked[id] = true; OBI.sel[id] = f.i; paint(); } }, 'Review Again'));
    else if (s === 'none') body = empty(OBI_IC.doc, 'Not a signed contract in the Repository', 'This file didn’t match any signed contract, so it wasn’t read for obligations.');
    else if (s === 'added' && !f.added.some(oid => obFind(oid))) body = empty(OBA_TICK, 'Removed from the list', `The ${mxPlural(f.added.length, 'obligation')} added from this contract ${f.added.length === 1 ? 'has' : 'have'} been removed since.`);
    else if (s === 'added') body = [h('div', { class: 'obi-all' }, h('span', { class: 'oba-st-ic is-yes', html: OBA_TICK }), `${mxPlural(f.added.length, 'obligation')} added to the list`),
      ...f.added.map(oid => obFind(oid)).filter(Boolean).map(o => obRow(f, o, true))];
    else {
      const n = f.obs.length - f.off.length, all = n === f.obs.length;
      body = [h('div', { class: 'obi-all' },
        h('button', { class: 'oba-rv-box', type: 'button', role: 'checkbox', 'aria-checked': all ? 'true' : n ? 'mixed' : 'false', 'aria-label': all ? 'Leave all out' : 'Include all',
          onclick: () => { f.off = all ? f.obs.map(o => o.id) : []; save(); paint(); } }, OBI_BOX(all, n && !all)),
        `${n} of ${mxPlural(f.obs.length, 'obligation')} selected`),
        ...f.obs.map(o => obRow(f, o, false))];
    }
    const bar = body[0]?.classList?.contains('obi-all') ? body.shift() : null;
    mainHead.replaceChildren(...[top, bar].filter(Boolean));
    mainIn.replaceChildren(...body);
    mainIn.scrollTop = y;
  };

  /* ── footer: Add takes every ticked obligation across the contracts still to review ── */
  const foot = h('div', { class: 'obi-foot' });
  const toAdd = () => m.files.filter(f => obiSect(f) === 'review');
  const leave = () => { mxClose('obligations'); go('obligations'); };
  const paintFoot = () => {
    const fs = toAdd(), n = fs.reduce((s, f) => s + f.obs.length - f.off.length, 0), all = fs.reduce((s, f) => s + f.obs.length, 0);
    const cts = fs.filter(f => f.obs.length > f.off.length).length, none = fs.length - cts;
    foot.replaceChildren(
      h('span', { class: 'obi-foot-l' }, fs.length ? `${n} of ${mxPlural(all, 'obligation')} selected · ${mxPlural(cts, 'contract')}${none ? ` · ${none} left out` : ''}` : obiLive(m) ? 'Contracts appear here as they are read' : 'Nothing left to review'),
      ...(fs.length || obiLive(m)
        ? [h('button', { class: 'btn btn-quiet', type: 'button', onclick: leave }, 'Cancel'),
          h('button', { class: 'btn btn--primary', type: 'button', disabled: !n, onclick: n ? add : undefined }, n > 1 ? `Add ${n} Obligations` : n ? 'Add Obligation' : 'Add Obligations')]
        : [h('button', { class: 'btn btn--primary', type: 'button', onclick: leave }, 'Done')]));
  };
  const add = () => {
    const done = [], skipped = [];
    for (const f of toAdd()) {
      const got = f.obs.filter(o => !f.off.includes(o.id)).map(o => { const x = structuredClone(o); delete x.setDate; return x; });
      if (!got.length) { f.skip = true; skipped.push(f); continue; }
      d.items.push(...got); f.added = got.map(o => o.id); done.push([f, got]);
      got.forEach(o => { obLog(o, null, `found this in the executed agreement, ${obRef(o.clause)}`); obLog(o, USER.name, `checked this against ${obRef(o.clause)}`); });
    }
    save(); OBI.picked[id] = false; openRow.clear(); paint();
    const n = done.reduce((s, [, g]) => s + g.length, 0);
    pbToast(`${mxPlural(n, 'obligation')} added`, { label: 'Undo', run: () => {
      done.forEach(([f, got]) => { d.items = d.items.filter(o => !got.includes(o)); delete f.added; });
      skipped.forEach(f => { delete f.skip; });
      save(); if (OBI.page?.isConnected) paint(); } });
  };
  const discard = () => {
    const at = obiAll().indexOf(m), back = m.files.filter(f => f.k === 'new' && !f.added && f.c).map(f => f.c);
    obiAll().splice(at, 1); d.read = d.read.filter(x => !back.includes(x)); save();
    mxClose('obligations'); go('obligations');
    pbToast('Import discarded', { label: 'Undo', run: () => { obiAll().splice(at, 0, m); d.read.push(...back); save(); obiOpen(m.id); if (obiLive(m)) obiRun(); } });
  };

  const paint = () => { paintSub(); paintSide(); paintMain(); paintFoot(); };
  /* one card holds the contracts, the review and the footer, so nothing sits loose on the page (8 Dec: "floating") */
  const page = h('div', { class: 'pb mx mx-page obi-page' }, ...head, h('div', { class: 'obi-card' }, h('div', { class: 'obi-body' }, side, main), foot));
  page.paint = paint;
  OBI.page = page;
  paint();
  /* ↑ and ↓ move between the contracts */
  const onK = (e) => {
    if (!page.isConnected) return removeEventListener('keydown', onK);
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) || e.target.closest?.('input, textarea, [contenteditable]') || document.querySelector('.pb-dim, .menu')) return;
    const list = ordered(), i = list.indexOf(current());
    const next = list[Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next && next !== current()) { e.preventDefault(); pick(next); sideList.querySelector('.obi-ct.is-on')?.scrollIntoView({ block: 'nearest' }); }
  };
  addEventListener('keydown', onK);
  return page;
}

/* ── the list: a row with the progress, and the contracts with nothing to check ── */
const OBI_DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/></svg>';
function obiLead(st) {
  const m = obiCur();
  if (!OBI_ON || !m) return null;
  const run = obiRunning(), done = m.files.filter(f => f.st === 'done').length, n = obiFound(m);
  if (!run && (m.seen || st.tab !== 'check')) return null;
  const pct = Math.round(done / m.files.length * 100);
  const none = m.files.filter(f => ['have', 'empty', 'none'].includes(f.k)).length, bad = m.files.filter(f => f.k === 'fail').length;
  return h('div', { class: 'obi-lead' + (run ? ' is-run' : '') },
    run ? h('span', { class: 'oba-spin' }) : h('span', { class: 'oba-st-ic', html: OBA_TICK }),
    h('span', { class: 'obi-lead-t' }, run
      ? [h('b', {}, `Reading ${mxPlural(m.files.length, 'contract')}`), ` · ${done} done · ${mxPlural(n, 'obligation')} found so far`]
      : [h('b', {}, `Read ${mxPlural(m.files.length, 'contract')}`), ` · ${mxPlural(n, 'obligation')} found`, none ? ` · ${none} with nothing new` : '', bad ? ` · ${bad} couldn’t be read` : '']),
    run ? h('span', { class: 'obi-bar' }, h('i', { style: `width:${pct}%` })) : null,
    run ? h('span', { class: 'obi-lead-s' }, 'Carries on if you leave this page')
      : h('button', { class: 'pbv-icon obi-lead-x', type: 'button', 'aria-label': 'Dismiss', 'data-tip': 'Dismiss', html: OBA_X, onclick: (e) => { e.stopPropagation(); m.seen = true; save(); obiPaint(); } }));
}
function obiTail(st) {
  const m = obiCur();
  if (!OBI_ON || !m || st.tab !== 'check' || m.seen) return null;
  const none = m.files.filter(f => f.st === 'done' && ['have', 'empty', 'none'].includes(f.k)), bad = m.files.filter(f => f.st === 'done' && f.k === 'fail');
  if (!none.length && !bad.length) return null;
  st.folded ||= {};
  const sec = (key, label, list, right) => {
    const shut = st.folded['obi:' + key] ?? key === 'none';
    return [h('button', { class: 'pb-grp obi-grp' + (shut ? ' is-shut' : ''), type: 'button', 'aria-expanded': String(!shut), onclick: () => { st.folded['obi:' + key] = !shut; obiPaint(); } },
      h('span', { class: 'pb-grp-c', html: MX_RF ? RF_I.gchev : PB_SVG.chev }), h('span', { class: 'pb-grp-t' }, label), h('span', { class: 'pb-grp-n' }, String(list.length))),
      ...(shut ? [] : list.map(f => { const c = f.c && obContract(f.c);
        return h('div', { class: 'obi-row' }, h('img', { class: 'obi-row-ic', src: obFileArt(f.name), alt: '' }),
          h('span', { class: 'obi-row-n' }, c ? c.name : f.name.replace(/\.[a-z0-9]{2,4}$/i, '')),
          h('span', { class: 'obi-row-s' }, right(f, c))); }))];
  };
  return h('div', { class: 'obi-tail' },
    ...(bad.length ? sec('fail', 'Couldn’t Read', bad, (f) => [h('span', {}, 'Scanned image with no text layer'),
      h('button', { class: 'btn obi-retry', type: 'button', onclick: (e) => { e.stopPropagation(); f.st = 'queued'; f.retry = true; delete f.k; delete f.c; m.seen = false; save(); obiRun(); obiPaint(); } }, 'Try Again')]) : []),
    ...(none.length ? sec('none', 'Nothing New', none, (f, c) => f.k === 'have' ? `${mxPlural(obAll().filter(o => o.contract === c.id).length, 'obligation')} already tracked`
      : f.k === 'empty' ? 'No obligations in this contract' : 'Didn’t match a signed contract') : []));
}
/* bulk, on To Check: Looks Right, Change Owner (and Remove, from the row menu) */
function obiBulk(items, done, t) {
  if (MX.obligations.list.tab !== 'check') return [];
  const ok = h('button', { class: 'rf-bulk-b', type: 'button', onclick: () => {
    const was = items.filter(o => o.check);
    was.forEach(o => { o.check = false; obLog(o, USER.name, `checked this against ${obRef(o.clause)}`); });
    save(); done();
    if (!obAll().some(o => o.check)) MX.obligations.list.tab = 'open';
    pbToast(`${mxPlural(was.length, 'obligation')} checked`, { label: 'Undo', run: () => { was.forEach(o => { o.check = true; }); save(); MX.obligations.list.tab = 'check'; t.paint(); } });
  } }, 'Looks Right');
  const own = h('button', { class: 'rf-bulk-b', type: 'button', onclick: (e) => { e.stopPropagation();
    obPeoplePick(own, null, (nm) => {
      const was = items.map(o => [o, o.owner]);
      items.forEach(o => { o.owner = nm; obLog(o, USER.name, nm ? `gave this to ${nm}` : 'took the owner off this'); });
      save(); done();
      pbToast(`${mxPlural(items.length, 'obligation')} given to ${nm || 'no one'}`, { label: 'Undo', run: () => { was.forEach(([o, w]) => { o.owner = w; }); save(); t.paint(); } });
    }); } }, 'Change Owner');
  return [ok, own];
}

/* the upload dialog hands over to the import: see the Read button in obUpload (obligations-add.js) */
