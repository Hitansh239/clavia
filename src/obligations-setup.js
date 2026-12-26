/* ==================================================================
   Obligations › Setup, in Settings (1 Dec 2026)
   Clavia does not lift every line of a contract into Obligations. Legal
   says what counts, in two places:
     Tracking rules  what to look for (in plain words, with an example
                     clause if wanted), which signed contracts it applies
                     to (the Routing rules condition builder, with contract
                     fields), and which of the obligation's fields to fill.
                     (3 Dec: Check before tracking removed; a test panel
                     on the right of the rule page.)
     Obligation types  the defaults every find of that type gets: owner
                     and backup, risk, reminders, escalation when late,
                     sign-off before Met, and whether Met needs evidence.
   Benchmarked on the 1 Dec teardown: Ironclad (types with a default
   assignee and backup), Icertis (an obligation library with owner and
   approver), Agiloft (question sets per contract type with set output
   fields and a review state), GC AI (plain-language terms, field types,
   which documents they apply to), LinkSquares (a term from an example
   clause). Past them: the conditions, a live test on a real contract with
   the sentence marked, and what each rule finds today.
   OBS_ON false takes the Obligations group out of Settings.
================================================================== */

const OBS_ON = true;
const OBS_V = 3;
const OBS_TYPES_ON = false;
/* 4 Dec: the rule page in the shared Clavia prototype's layout (Direction D: titled sections, switches, boxed rows). false brings back the 3 Dec page */
const OBS_D = true;   /* 3 Dec: "Delete this": the Obligation types page is out of Settings; its code stays behind this switch */   /* 3 Dec: What to record maps to the obligation's own fields; Check before tracking removed */

/* ── what a rule can look at: facts about the signed contract ── */
const obsDoc = (c) => /Master Subscription/.test(c.short) ? 'MSA' : /Data Processing/.test(c.short) ? 'DPA' : /NDA/.test(c.short) ? 'NDA'
  : /Statement of Work|SOW/.test(c.short) ? 'SOW' : /lease/i.test(c.short) ? 'Lease' : /Reseller/.test(c.short) ? 'Reseller agreement' : 'Services agreement';
const obsVal = (c) => Number(String(c.value || '').replace(/[^\d]/g, '')) || 0;
const OBS_F = {
  doc:   { label: 'Contract type', kind: 'pick', ops: ['is', 'not'], options: () => ['MSA', 'DPA', 'NDA', 'SOW', 'Services agreement', 'Reseller agreement', 'Lease'], fact: (c) => obsDoc(c) },
  kind:  { label: 'Contract kind', kind: 'pick', ops: ['is', 'not'], options: () => ['Customer agreement', 'Supplier agreement', 'Partner agreement', 'NDA', 'Lease'], fact: (c) => c.kind },
  value: { label: 'Contract value', kind: 'num', ops: ['gt', 'lt'], fact: (c) => obsVal(c) },
  cp:    { label: 'Counterparty', kind: 'text', ops: ['has', 'nothas'], fact: (c) => c.cp.toLowerCase() },
  pdata: { label: 'Involves personal data', kind: 'bool', ai: true, ops: ['yes', 'no'],
           fact: (c) => /Data Processing|Payroll/.test(c.short) || c.clauses.some(x => /personal data|customer data|data protection/i.test(`${x.head} ${x.text}`)) },
};
function obsFitsOne(x, c) {
  const F = OBS_F[x.f], v = F.fact(c), vs = x.v || [];
  if (x.o === 'is') return !vs.length || vs.includes(v);
  if (x.o === 'not') return !vs.includes(v);
  if (x.o === 'gt') return v > (x.v || 0);
  if (x.o === 'lt') return v < (x.v || 0);
  if (x.o === 'has') return !vs.length || vs.some(w => v.includes(w.toLowerCase()));
  if (x.o === 'nothas') return !vs.some(w => v.includes(w.toLowerCase()));
  if (x.o === 'yes') return !!v;
  if (x.o === 'no') return !v;
  return true;
}
const obsFits = (g, c) => !g.items.length || (g.op === 'all' ? g.items.every(it => it.items ? obsFits(it, c) : obsFitsOne(it, c)) : g.items.some(it => it.items ? obsFits(it, c) : obsFitsOne(it, c)));
function obsSayOne(x) {
  const F = OBS_F[x.f];
  if (F.kind === 'bool') return x.o === 'yes' ? F.label : 'Doesn’t ' + F.label.replace(/^Involves/, 'involve');
  const v = F.kind === 'num' ? rrMoney(x.v) : (x.v || []).join(' or ') || 'anything';
  return [F.label, RR_OP[x.o], v].join(' ');
}
/* why one contract fails a condition, in its own facts: "it is a Lease, and the rule needs a DPA" */
function obsWhySay(x, c) {
  const F = OBS_F[x.f], v = F.fact(c);
  if (F.kind === 'bool') return x.o === 'yes' ? `the contract doesn’t ${F.label.replace(/^Involves/, 'involve').toLowerCase()}` : `the contract ${F.label.toLowerCase()}`;
  if (F.kind === 'num') return `its value is ${v ? rrMoney(v) : 'not stated'}, and the rule needs ${RR_OP[x.o]} ${rrMoney(x.v)}`;
  if (F.kind === 'pick') return `the ${F.label.toLowerCase()} is ${v}, and the rule ${x.o === 'not' ? 'leaves out' : 'needs'} ${(x.v || []).join(' or ')}`;
  return `the ${F.label.toLowerCase()} ${x.o === 'has' ? 'doesn’t contain' : 'contains'} ${(x.v || []).join(' or ')}`;
}
/* a rule's Extraction Rules in the list: always, never, or its contract types */
const obsScopeSay = (r) => r.cond.items.length ? r.cond.items.map(x => obsSayOne(x)).join(' and ') : 'All contracts';
const obsSay = (g) => !g.items.length ? 'All contracts' : g.items.map(it => it.items ? `(${obsSay(it)})` : obsSayOne(it)).join(g.op === 'all' ? ' and ' : ' or ');
/* the first condition a contract fails, to say why a rule doesn't apply */
const obsWhyNot = (g, c) => g.items.find(it => !(it.items ? obsFits(it, c) : obsFitsOne(it, c)));

/* ── what a rule records about each find ── */
/* the properties a rule extracts for each find (3 Dec): Ironclad's standard obligation properties (Due date, Trigger,
   Responsible party) and Amount, in Ironclad's wording */
/* [key, label, what it holds, icon]: the Obligations table's columns that are read from the clause, by the table's names (3 Dec);
   Type, Owner, Risk and Status come from the rule itself, and Obligation, Contract and Counterparty from the source */
const OBS_PROP_SAY = false;   /* descriptions off again (3 Dec) */
/* the kind of value each property holds, shown at the right of its row (3 Dec) */
const OBS_REC_KIND = { due: 'Date', by: 'Party', every: 'Schedule', amount: 'Money' };
/* a row's ⋯: always visible, opens its menu */
/* 4 Dec: a row whose only action is Remove gets a ×, as conditions do */
const obsX = (tip, run) => h('button', { class: 'obs-ib obs-rlx obs-rx', type: 'button', 'data-tip': 'Remove', 'aria-label': tip, html: OBS_SVG.x, onclick: (e) => { e.stopPropagation(); run(); } });
const obsMore = (tip, items) => { const b = h('button', { class: 'obs-ib obs-more', type: 'button', 'data-tip': 'More', 'aria-label': tip, 'aria-haspopup': 'menu', html: OBS_D ? OBS_SVG.dots : MI(GLYPHS.dots),
  onclick: (e) => { e.stopPropagation(); menu(b, items); } }); return b; };   /* back on (3 Dec): rows are icon, name, a line of description, hairlines between */   /* 3 Dec: "remove descriptions for now"; the lines stay in OBS_REC behind this switch */
const OBS_REC = [['due', 'Due date', 'The date the obligation must be met by', () => GLYPHS.calendar], ['by', 'Responsible Party', 'Your company or the counterparty', () => GLYPHS.person],
  ['every', 'Trigger', 'One time, recurring, conditional or perpetual', () => OB_EVERY_IC.repeat], ['amount', 'Amount', 'Any sum to be paid or credited', () => OB_TYPE_IC.Payment]];
const OBS_REMIND = ['90, 30 and 7 days before', '30 and 7 days before', '14 and 3 days before', '7 days before', 'No reminders'];
const OBS_ESC = ['Never', '1 day late, tell Roger Bennett', '2 days late, tell Roger Bennett', '5 days late, tell Roger Bennett'];
const OBS_SIGN = { none: 'Not needed', high: 'High risk only', all: 'Always' };

/* ── the seed: the rules behind today's obligations, and each type's defaults ── */
const obsAll = (...doc) => ({ op: 'all', items: [{ f: 'doc', o: 'is', v: doc }] });
const OBS_SEED_RULES = [
  { name: 'Notice to stop a renewal', type: 'Renewal', match: 'renew|notice to end|terminat', rec: ['due', 'notice', 'method', 'missed'],
    ask: 'The last day either side can give notice so the contract does not renew, how much notice is needed and how it must be given.',
    cond: obsAll('MSA', 'Services agreement', 'Reseller agreement') },
  { name: 'Lease breaks', type: 'Renewal', match: 'break|lease', rec: ['due', 'notice', 'method', 'missed'],
    ask: 'Any date we can end the lease early, the notice the landlord must receive and any condition the break depends on, such as rent paid up to date.',
    cond: obsAll('Lease') },
  { name: 'Invoices and fees', type: 'Payment', match: 'pay|invoice|fee|rent|retainer', rec: ['due', 'amount', 'every', 'by', 'missed'],
    ask: 'When each invoice, fee or rent payment is due, who pays whom, how much, and what happens if it is late, such as interest or a right to suspend.',
    cond: { op: 'all', items: [] } },
  { name: 'Price changes and caps', type: 'Pricing', match: 'price|increase|minimum', rec: ['due', 'notice', 'amount', 'by'],
    ask: 'Any right to change prices: when it can be used, the notice needed, any cap on the increase, and any right to object or end the contract.',
    cond: obsAll('MSA', 'Services agreement', 'Reseller agreement') },
  { name: 'Most favoured customer', type: 'Pricing', match: 'lower price', rec: ['by', 'missed'],
    ask: 'A promise that we will offer this customer any lower price we give another customer for the same thing.',
    cond: obsAll('MSA') },
  { name: 'Security incident and breach notice', type: 'Data protection', match: 'incident|breach', rec: ['notice', 'method', 'by', 'missed'],
    ask: 'How fast either side must report a security incident or personal data breach, to whom, and what the report must contain.',
    cond: obsAll('MSA', 'DPA', 'Services agreement') },
  { name: 'Subprocessor changes', type: 'Data protection', match: 'subprocessor', rec: ['notice', 'method', 'by'],
    ask: 'Notice that must be given before adding or replacing a subprocessor, and any right to object.', cond: obsAll('DPA') },
  { name: 'Data return and deletion', type: 'Data protection', match: 'delet|return|keep .* data', rec: ['due', 'by', 'evidence'],
    ask: 'What must happen to personal or customer data when the contract ends, by when, and whether deletion must be certified.',
    cond: obsAll('MSA', 'DPA', 'Services agreement') },
  { name: 'Confidential information', type: 'Confidentiality', match: 'confidential|destroy', rec: ['due', 'by', 'evidence'],
    ask: 'Duties to keep information confidential, and to return or destroy it when talks end or on request.', cond: obsAll('NDA') },
  { name: 'Service levels and credits', type: 'Service levels', match: 'uptime|available|credit|service', rec: ['every', 'by', 'amount', 'missed'],
    ask: 'Each service level with its measure and period, the credit or remedy if it is missed, and any report that proves it.',
    cond: obsAll('MSA', 'Services agreement') },
  { name: 'Reports owed', type: 'Service levels', match: 'report|review|audit', rec: ['due', 'every', 'by', 'evidence'],
    ask: 'Any report, review or audit one side must deliver to the other, how often, and by when.', cond: { op: 'all', items: [] } },
  { name: 'Security reports and attestations', type: 'Compliance', match: 'soc 2|attestation|penetration|audit', rec: ['due', 'every', 'evidence'],
    ask: 'Security reports, certifications or attestations we must send a customer, how often, and what period they must cover.',
    cond: obsAll('MSA') },
  { name: 'Insurance certificates', type: 'Insurance', match: 'insurance', rec: ['due', 'every', 'amount', 'by', 'evidence', 'missed'],
    ask: 'Insurance either side must hold, the minimum cover, and any certificate that must be sent each year.', cond: { op: 'all', items: [] } },
  { name: 'Exclusivity and non-solicitation', type: 'Restrictions', match: 'appoint|hire|engage|key people', rec: ['due', 'by', 'missed'],
    ask: 'Anything either side has agreed not to do, such as hiring staff, appointing another reseller or agency, or changing key people, and for how long.',
    cond: { op: 'all', items: [] } },
  { name: 'Milestone acceptance', type: 'Acceptance', match: 'accept|onboard|milestone', rec: ['due', 'by', 'missed'],
    ask: 'Deadlines to accept or reject a delivered milestone, and what happens if we do not respond in time.', cond: obsAll('SOW', 'MSA') },
  { name: 'Anti-bribery certificates', type: 'Compliance', match: 'bribery', rec: ['due', 'every', 'evidence'], on: false,
    ask: 'A duty for a supplier to certify each year that it complies with anti-bribery laws, such as the Bribery Act 2010. Record when the certificate is due, how often it is sent, and what it must cover.', cond: obsAll('Services agreement') },
];
const OBS_SEED_TYPES = {
  'Renewal':         { owner: 'Legal Team', backup: 'Roger Bennett', risk: 'high', remind: '90, 30 and 7 days before', esc: '1 day late, tell Roger Bennett', sign: 'all', signer: 'Roger Bennett', evidence: true },
  'Payment':         { owner: 'Finance Team', backup: 'Dev Anand', risk: 'medium', remind: '7 days before', esc: '5 days late, tell Roger Bennett', sign: 'none', evidence: true },
  'Data protection': { owner: 'Security Team', backup: 'Meera Nair', risk: 'high', remind: '30 and 7 days before', esc: '1 day late, tell Roger Bennett', sign: 'high', signer: 'Roger Bennett', evidence: true },
  'Confidentiality': { owner: 'Legal Team', backup: 'Grace Coleman', risk: 'medium', remind: '14 and 3 days before', esc: '2 days late, tell Roger Bennett', sign: 'none', evidence: true },
  'Service levels':  { owner: 'Security Team', backup: 'Meera Nair', risk: 'medium', remind: '7 days before', esc: '2 days late, tell Roger Bennett', sign: 'none', evidence: false },
  'Compliance':      { owner: 'Security Team', backup: 'Meera Nair', risk: 'medium', remind: '30 and 7 days before', esc: '2 days late, tell Roger Bennett', sign: 'high', signer: 'Roger Bennett', evidence: true },
  'Insurance':       { owner: 'Procurement Team', backup: 'Rachel Okafor', risk: 'medium', remind: '30 and 7 days before', esc: '5 days late, tell Roger Bennett', sign: 'none', evidence: true },
  'Pricing':         { owner: 'Legal Team', backup: 'Grace Coleman', risk: 'medium', remind: '30 and 7 days before', esc: '2 days late, tell Roger Bennett', sign: 'high', signer: 'Roger Bennett', evidence: false },
  'Restrictions':    { owner: 'Legal Team', backup: 'Grace Coleman', risk: 'high', remind: 'No reminders', esc: 'Never', sign: 'none', evidence: false },
  'Acceptance':      { owner: 'Legal Team', backup: 'Matt Rivera', risk: 'medium', remind: '14 and 3 days before', esc: '1 day late, tell Roger Bennett', sign: 'none', evidence: true },
};
function obsData() {
  const d = mxData();
  if (!d.obs || d.obsV !== OBS_V) {
    const at = '2026-11-18T10:20:00';
    d.obs = { rules: OBS_SEED_RULES.map((r, i) => { const x = { id: 'or' + (i + 1), on: true, by: i % 3 ? 'Grace Coleman' : 'Roger Bennett', updated: at, example: '', ...structuredClone(r) };
      const had = new Set(x.rec); if (had.has('notice')) had.add('due');   // a notice period becomes the Due it sets
      x.rec = OBS_REC.map(([k]) => k).filter(k => had.has(k)); if (!x.rec.length) x.rec = ['due']; return x; }),
      types: structuredClone(OBS_SEED_TYPES) };
    d.obsV = OBS_V; save();
  }
  /* 4 Dec: a seeded rule whose instructions were left empty gets its written instructions back */
  d.obs.rules.forEach(r => { if (!(r.ask || '').trim()) { const sd = OBS_SEED_RULES.find(x => x.name === r.name); if (sd && sd.ask) r.ask = sd.ask; } });
  return d.obs;
}
const obsType = (t) => obsData().types[t] ||= { owner: null, risk: 'medium', remind: '7 days before', esc: 'Never', sign: 'none', evidence: false };

/* what a rule finds today, among the obligations Clavia has read */
function obsFinds(r) {
  const re = new RegExp(r.match || '.', 'i');
  return obAll().filter(o => !o.pending && o.type === r.type && o.contract && obsFits(r.cond, obContract(o.contract))
    && re.test(`${o.title} ${obClause(o)?.head || ''}`));
}
const obsContracts = (r) => OB_CONTRACTS.filter(c => obsFits(r.cond, c));
const obsTypeMark = (t, name) => h('span', { class: 'obs-tmk' + (name ? ' is-name' : '') }, obTypeIc(t), h('span', {}, t));
const obsGo = (k) => stGo(k);

/* ── Obligation Rules: the list ── */
/* a rule's priority: its own, else its type's, else Low (as the rule page shows it) */
const obsPrio = (x) => x.risk || (x.type ? obsType(x.type).risk : 'low');
/* who created a rule (kept apart from by, which Save moves to whoever saved last), and when it was last changed;
   seeded rules all carry one seed time, so each gets its own day back from it until someone saves it */
const obsMadeBy = (x) => x.createdBy || x.by;
const obsModified = (x) => { if (x.updated !== '2026-11-18T10:20:00') return x.updated;
  const n = +String(x.id).replace(/\D/g, '') || 0, d = new Date('2026-12-02T16:40:00'); d.setDate(d.getDate() - ((n * 5) % 23)); d.setHours(9 + (n * 3) % 8, (n * 17) % 60);
  return d.toISOString().slice(0, 19); };
function obsRulesPage() {
  const D = obsData();
  const add = () => { const r = { id: 'or' + Date.now().toString(36), name: '', type: '', risk: 'low', owner: null, remind: [], ask: '', example: '', cond: { op: 'all', items: [] }, rec: ['due'],
    on: true, by: USER.name, createdBy: USER.name, updated: mxNow(), draft: true };
    D.rules.unshift(r); save(); obsGo('ob-rules/' + r.id); };
  return st2List({ key: 'obr', title: 'Obligation Rules', label: 'Obligation Rules', noun: 'Obligation Rule', items: () => D.rules.filter(r => !r.draft),
    cta: mxCta('New Rule', add), open: (x) => obsGo('ob-rules/' + x.id),
    view: { all: 'All rules', tabs: [{ k: 'on', label: 'Active' }, { k: 'off', label: 'Paused' }], of: (x) => x.on ? 'on' : 'off' },
    cols: [
      { key: 'name', label: 'Rule', track: 'minmax(190px, 1.4fr)', cell: (x) => h('span', { class: 'pb-row-name' + (x.on ? '' : ' is-off') }, x.name || 'Untitled rule'), v: (x) => x.name },
      /* Status (4 Dec, replaces the On switch): Active or Paused with the standard status marks, changed from the row */
      { key: 'status', label: 'Status', track: 'minmax(120px, .6fr)', cell: (x) => obsStatusCell(x), v: (x) => x.on ? 0 : 1 },
      { key: 'type', label: 'Type', track: 'minmax(140px, .9fr)', cell: (x) => obsTypeMark(x.type), v: (x) => OB_TYPES.indexOf(x.type) },
      { key: 'risk', label: 'Priority', track: 'minmax(100px, .5fr)', cell: (x) => { const k = obsPrio(x); return h('span', { class: 'ob-risk', 'data-k': k }, h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[k].n) }), OB_RISK[k].label); },
        v: (x) => OB_ORDER.risk[obsPrio(x)] },
      /* Extraction Rules column removed (3 Dec); who made the rule and when it last changed instead */
      { key: 'made', label: 'Created By', track: 'minmax(150px, 1fr)', cls: 'pb-td-owner', cell: (x) => mxPerson(obsMadeBy(x)), v: (x) => obsMadeBy(x) },
      { key: 'updated', label: 'Modified On', desc: true, cls: 'pb-td-when', track: 'minmax(120px, .8fr)', cell: (x) => pbWhen(obsModified(x)), v: (x) => obsModified(x) },
    ],
    groups: [{ key: 'status', label: 'Status', of: (x) => x.on ? 'Active' : 'Paused', order: (v) => v === 'Active' ? 0 : 1, mark: (v) => obsStatusMark(v === 'Active') },
      { key: 'type', label: 'Type', of: (x) => x.type, order: (v) => OB_TYPES.indexOf(v), mark: (v) => obTypeIc(v) }],
    menu: (x) => [
      { label: 'Edit', icon: 'rename', run: () => obsGo('ob-rules/' + x.id) },
      { label: 'Run on signed contracts', icon: 'retry', run: () => obsRun(x) },
      { label: 'Duplicate', icon: 'copy', run: () => { const c = { ...structuredClone(x), id: 'or' + Date.now().toString(36), name: x.name + ' (copy)', on: false };
        D.rules.splice(D.rules.indexOf(x) + 1, 0, c); save(); MX.flash = c.id; st2Paint?.(); } },
      { rule: true },
      { label: 'Delete', icon: 'trash', danger: true, run: () => { const i = D.rules.indexOf(x); D.rules.splice(i, 1); save(); st2Paint?.();
        pbToast(`${x.name} deleted`, { label: 'Undo', run: () => { D.rules.splice(i, 0, x); save(); st2Paint?.(); } }); } },
    ] });
}
/* a rule's status (4 Dec): the playbooks' status circles, a tick for Active, pause bars for Paused */
/* the colour sits on the svg, so the mark is green or amber in the list and in the menu alike (4 Dec: "paused can be yellow") */
const OBS_ST_SVG = { on: PB_STATUS.live.svg.replace('<svg ', '<svg style="color:#3A8457" '),
  off: '<svg style="color:#C28A1E" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="currentColor"/><path d="M6.6 5.9v4.2M9.4 5.9v4.2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>' };
const obsStatusMark = (on) => h('span', { class: 'pb-st', 'data-st': on ? 'live' : 'archived' }, h('span', { class: 'pb-st-ic', html: OBS_ST_SVG[on ? 'on' : 'off'] }));
function obsStatusCell(x) {
  const b = h('button', { class: 'obs-stb', type: 'button', 'aria-haspopup': 'menu', 'aria-label': 'Change status' },
    h('span', { class: 'pb-st', 'data-st': x.on ? 'live' : 'archived' }, h('span', { class: 'pb-st-ic', html: OBS_ST_SVG[x.on ? 'on' : 'off'] }), x.on ? 'Active' : 'Paused'));
  b.onclick = (e) => { e.stopPropagation();
    menu(b, [[true, 'Active'], [false, 'Paused']].map(([on, label]) => ({ label, html: OBS_ST_SVG[on ? 'on' : 'off'], tick: x.on === on,
      run: () => { if (x.on === on) return; const was = x.on; x.on = on; x.updated = mxNow(); save(); st2Paint?.();
        pbToast(`${x.name} ${on ? 'active' : 'paused'}`, { label: 'Undo', run: () => { x.on = was; save(); st2Paint?.(); } }); } })));
    /* under the button, its left edge on the button's, not hanging off to the left */
    const m = document.querySelector('body > .menu:last-of-type'); if (m) { m.classList.add('obs-stm'); m.style.left = Math.max(12, b.getBoundingClientRect().left) + 'px'; } };
  return b;
}
/* a run over the signed contracts the rule applies to: scripted, and said so in the toast; anything new waits in To Check */
const obsRun = (r) => { const n = obsContracts(r).length; pbToast(`Reading ${mxPlural(n, 'signed contract')} for “${r.name}”. Anything new goes to To Check.`); };

/* ── one rule, on its own page (3 Dec, redesigned in Clavia design 2.0) ──
   One column of fields in the order Legal thinks it: Name, Type, What to look for, Which contracts, What to record.
   Which contracts starts at All contracts; Some contracts opens the conditions. What to record is the obligation's own
   fields by the names they carry on an obligation. Check before tracking is gone. The test sits in a quiet panel on
   the right: upload a contract or pick one from the Vault, and what the rule finds shows as cards with the clause.
   Benchmarked on LegalOn (preview on the right of the form, rerun, another file), PandaDoc (found / nothing found),
   Workday Evisort (scope filters, one instructions box), Ironclad (picks from existing properties only). */
const OBS_SVG = {
  /* 4 Dec: the prototype's own glyphs for the reminder rows */
  tm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3.5 18.5a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6.5a2.75 2.75 0 0 1 0 5.5M17.5 18.5a5 5 0 0 0-2.5-4.3"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="none"><circle cx="6" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="18" cy="12" r=".9" fill="currentColor"/></svg>',
  tick: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3.8 8.3 2.7 2.7 5.7-5.9"/></svg>',
  chev: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>',
  plus: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>',
  x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 15v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15"/></svg>',
  search: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>',
  improve: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16.5V11a5 5 0 0 1 10 0v5.5l1.5 1.5h-13zM10.5 20.5h3"/></svg>',
  retry: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.6"/><path d="M13 3v2.6h-2.6"/></svg>',
};

/* a dropdown's menu runs the width of its field, edge to edge (3 Dec) */
const obsFit = (anchor) => { const m = openMenu; if (!m) return; const r = anchor.getBoundingClientRect();
  Object.assign(m.style, { boxSizing: 'border-box', width: r.width + 'px', minWidth: r.width + 'px', maxWidth: r.width + 'px', left: r.left + 'px' }); };

function obsRulePage(id) {
  const D = obsData(); obsProps();
  const rule = D.rules.find(x => x.id === id);
  if (!rule) return obsRulesPage();
  const f = structuredClone(rule);
  f.rec = (f.rec || []).filter(k => OBS_REC.some(([x]) => x === k));
  f.cond.items = f.cond.items.flatMap(it => it.items ? it.items : [it]);   // one level: groups are gone (3 Dec)
  if (!f.remind) f.remind = f.type ? obsRemindSeed(obsType(f.type)) : [];
  f.remind.forEach(r => { r.to = OBS_TO_OLD[r.to] || r.to || '@a'; });
  f.backfill = !!rule.draft;   // run on the contracts already signed: ticked for a new rule
  let dirty = !!rule.draft;
  /* the name is the page title, edited in place (3 Dec: "keep the name itself editable"), as in the prompt editor */
  const title = h('input', { class: 'obs-title obs-nm', value: f.name, placeholder: 'Name', 'aria-label': 'Name', spellcheck: 'false',
    oninput: (e) => { f.name = e.target.value; touch(); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } });
  const save1 = h('button', { class: 'obs-btn is-primary', type: 'button', onclick: () => {
    const run = f.backfill && f.on;
    Object.assign(rule, f, { by: USER.name, updated: mxNow() }); delete rule.draft; delete rule.check; delete rule.backfill; save();
    f.backfill = false; back.paint(); dirty = false; sync();
    run ? obsRun(rule) : pbToast(`${rule.name} published`); } }, 'Publish');   /* 4 Dec: arrow removed; Save renamed Publish */
  const leave = () => { if (rule.draft) { D.rules.splice(D.rules.indexOf(rule), 1); save(); } obsGo('ob-rules'); };
  const test = OBS_TEST2 ? obsTestPanel2(f) : obsTestPanel(f);
  const testBtn = h('button', { class: 'obs-test-btn', type: 'button', ...(OBS_TEST2 ? {} : { 'aria-haspopup': 'menu' }), onclick: (e) => { e.stopPropagation(); OBS_TEST2 ? test.open() : test.choose(testBtn); } },
    h('span', { html: MI('<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>') }), 'Test Rule');   /* 4 Dec: Lucide flask (conical) replaces the play circle */   /* 4 Dec: 'Test Rule'; text with the play mark the Agents builder uses (3 Dec) */
  const sync = () => { save1.disabled = !dirty || !f.name.trim() || !f.type || !f.ask.trim(); const n = obsContracts(f).length;
    count.textContent = `Matches ${n} of ${OB_CONTRACTS.length} signed contracts`; back.say(n); test.changed(); };
  const touch = () => { dirty = true; sync(); };
  const field = (label, ...control) => h('div', { class: 'obs-f' }, h('div', { class: 'obs-l' }, ...[].concat(label)), ...control.filter(Boolean));
  const sec = (head, ...body) => h('section', { class: 'obs-sec' }, head ? h('h2', { class: 'obs-sec-h' }, ...[].concat(head)) : null, ...body);
  const grow = (el) => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
  const ddInner = (el, ...text) => el.replaceChildren(h('span', { class: 'obs-dd-t' }, ...text), h('span', { class: 'obs-dd-c', html: OBS_SVG.chev }));

  /* type: the ten obligation types, in the menu the obligation itself uses */
  const typeBtn = h('button', { class: 'obs-dd', type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => {
    e.stopPropagation();
    pbWaysMenu(typeBtn, 'obs-type', OB_TYPES.map(t => ({ key: t, name: t, on: t === f.type, icon: () => obTypeIc(t) })), (t) => {
      if (t === f.type) return; const first = !f.type; f.type = t; paintType();
      if (first && !f.owner) { f.owner = obsType(t).owner || null; paintOwner(); }   // the type's defaults fill what is still empty
      if (first && !f.remind.length) { f.remind = obsRemindSeed(obsType(t)); paintRem(); }
      touch(); }, { keyboard: e.detail === 0, small: true }); obsFit(typeBtn); } });
  const paintType = () => typeBtn.replaceChildren(h('span', { class: 'obs-dd-t' }, ...(f.type ? [obTypeIc(f.type), f.type] : [h('span', { class: 'obs-dd-ph' }, 'Choose a type')])),
    h('span', { class: 'obs-dd-c', html: OBS_SVG.chev }));   /* a new rule starts with no type (3 Dec) */
  paintType();

  /* priority: High, Medium or Low, in the bars the obligation's Risk uses; each find gets it */
  f.risk ||= f.type ? obsType(f.type).risk : 'low';
  const prioBtn = h('button', { class: 'obs-dd', type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => {
    e.stopPropagation();
    pbWaysMenu(prioBtn, 'obs-prio', Object.entries(OB_RISK).map(([k, r]) => ({ key: k, name: r.label, on: k === f.risk,
      icon: () => h('span', { class: 'ob-risk ob-risk--mark', 'data-k': k, html: OB_BARS(r.n) }) })), (k) => {
      if (k === f.risk) return; f.risk = k; paintPrio(); touch(); }, { keyboard: e.detail === 0, small: true }); obsFit(prioBtn); } });
  const paintPrio = () => prioBtn.replaceChildren(h('span', { class: 'obs-dd-t' },
    h('span', { class: 'ob-risk', 'data-k': f.risk }, h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[f.risk].n) }), OB_RISK[f.risk].label)),
    h('span', { class: 'obs-dd-c', html: OBS_SVG.chev }));
  paintPrio();

  /* default assignee: a person or a team, from the picker obligations use */
  if (f.owner === undefined) f.owner = f.type ? obsType(f.type).owner || null : null;
  const ownerBtn = h('button', { class: 'obs-dd', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: (e) => {
    e.stopPropagation();
    obPeoplePick(ownerBtn, f.owner, (n) => { f.owner = n; paintOwner(); paintRem(); touch(); });
    const pop = document.querySelector('.mx-ap'), r = ownerBtn.getBoundingClientRect();
    if (pop) Object.assign(pop.style, { boxSizing: 'border-box', width: r.width + 'px', minWidth: r.width + 'px', maxWidth: r.width + 'px', left: r.left + 'px' }); } });
  const paintOwner = () => ownerBtn.replaceChildren(h('span', { class: 'obs-dd-t' },
    ...(f.owner ? [OBS_D && obIsTeam(f.owner) ? h('span', { class: 'obs-tm', 'aria-hidden': 'true', html: OBS_SVG.tm }) : obFace(f.owner, 'pb-av obs-av'), f.owner] : [h('span', { class: 'mx-fpop-none pb-av obs-av' }), h('span', { class: 'obs-dd-ph' }, 'Unassigned')])),
    h('span', { class: 'obs-dd-c', html: OBS_SVG.chev }));
  paintOwner();

  /* Extraction Instructions: one box; Write with AI at its foot, as in the prompt editor (3 Dec); an example clause in a band below */
  const ask = h('textarea', { class: 'obs-pb-t', rows: 1, placeholder: OBS_D ? 'e.g. The last day to give notice of non-renewal' : 'Describe the clause and what it makes someone do, as you would to a colleague.',
    oninput: (e) => { f.ask = e.target.value; grow(e.target); touch(); if (!pillOpen) drawAI(false); } });
  ask.value = f.ask;
  const ex = h('textarea', { class: 'obs-pb-t', rows: 2, placeholder: 'Paste a clause this rule should find', oninput: (e) => { f.example = e.target.value; grow(e.target); touch(); } });
  ex.value = f.example || '';
  const exBox = h('div', { class: 'obs-pb-ex', hidden: !f.example },
    h('div', { class: 'obs-pb-h' }, h('span', {}, 'Example clause'),
      h('button', { class: 'obs-ib', type: 'button', 'data-tip': 'Remove Example', 'aria-label': 'Remove example', html: OBS_SVG.x,
        onclick: () => { f.example = ''; ex.value = ''; exBox.hidden = true; drawAI(false); grow(ask); touch(); } })), ex);
  const ai = h('div', { class: 'obs-ai' });
  let pillOpen = false;
  const drawAI = (open) => {
    pillOpen = open; const has = !!ask.value.trim(), q = has ? 'What should change?' : 'What should this rule find?';
    if (open) {
      const inp = h('input', { placeholder: q, 'aria-label': q, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); runAI(inp.value); } if (e.key === 'Escape') { e.stopPropagation(); drawAI(false); } } });
      ai.replaceChildren(h('div', { class: 'obs-ai-pill' }, inp, h('button', { class: 'obs-ai-go', type: 'button', 'aria-label': 'Run', html: OBS_SVG.send, onclick: () => runAI(inp.value) })));
      inp.focus();
    } else {
      ai.replaceChildren(h('button', { class: 'obs-ai-b', type: 'button', onclick: (e) => { e.stopPropagation(); drawAI(true); } }, h('span', { html: OBS_SVG.improve }), has ? 'Edit with AI' : 'Write with AI'),
        ...(exBox.hidden ? [h('button', { class: 'obs-ai-b', type: 'button', onclick: () => { exBox.hidden = false; drawAI(false); grow(ask); ex.focus(); } }, h('span', { html: OBS_SVG.plus }), 'Example clause')] : []));
    }
  };
  const runAI = (v) => {
    if (!v.trim()) { const p = ai.querySelector('.obs-ai-pill'); p.classList.remove('is-shake'); void p.offsetWidth; p.classList.add('is-shake'); return; }
    const has = !!ask.value.trim(), out = has ? obsEditAsk(ask.value, v) : obsWriteAsk(v, f);
    if (out === ask.value.trim()) { const p = ai.querySelector('.obs-ai-pill'); p.classList.remove('is-shake'); void p.offsetWidth; p.classList.add('is-shake'); return; }
    ai.replaceChildren(h('span', { class: 'obs-ai-run' }, h('span', { class: 'obs-ai-busy', html: OBS_SVG.improve }), 'Rewriting'));
    setTimeout(() => {
      const was = ask.value; ask.value = f.ask = out; grow(ask); touch();
      ask.classList.remove('is-wash'); void ask.offsetWidth; ask.classList.add('is-wash');
      if (!f.name.trim() && !has) title.placeholder = v.trim().replace(/[.]+$/, '').replace(/^./, x => x.toUpperCase());
      drawAI(false);
      pbToast(has ? 'Instructions updated' : 'Instructions written', { label: 'Undo', run: () => { ask.value = f.ask = was; grow(ask); touch(); drawAI(false); } });
    }, 1100);
  };
  drawAI(false);
  const pbIn = h('div', { class: 'obs-pb-in', onclick: (e) => { if (e.target === pbIn) ask.focus(); } }, ask, h('div', { class: 'obs-pb-bar' }, ai));
  const pb = h('div', { class: 'obs-pb obs-unit' }, pbIn, exBox);

  /* properties (3 Dec, round 2): the ones the rule extracts, one a row with the icon of their kind and a × to remove;
     Add property picks from the rest. No checkboxes. */
  const recCard = h('div', { class: 'obs-props obs-card' });
  const recN = h('span', { class: 'obs-n' }), remN = h('span', { class: 'obs-n' });   /* counts beside the list headings (3 Dec, structured) */
  const rec = h('div', { class: 'obs-list-w' });   /* the card holds the rows; Add property sits under it, outside (3 Dec) */   /* one card, rows inside, Add property in its footer (3 Dec: "looking hanging") */
  /* empty (3 Dec): one dashed box, a + and the action centred */
  const emptyRow = (ic, label, run) => { const b = h('button', { class: 'obs-empty-r', type: 'button', onclick: (e) => { e.stopPropagation(); run(b); } },
    h('span', { class: 'obs-empty-p', html: OBS_SVG.plus }), h('span', { class: 'obs-empty-t' }, label)); return b; };   /* centred + and the action (3 Dec: "like this", Add Evidence) */
  const propMenu = (anchor) => {
    menu(anchor, OBS_REC.filter(([k]) => !f.rec.includes(k)).map(([k, l, , ic]) => ({ label: l, html: MI(ic()),
      run: () => { f.rec = OBS_REC.map(([x]) => x).filter(x => x === k || f.rec.includes(x)); paintRec(); touch(); } })));
    if (openMenu) { openMenu.classList.add('obs-pmenu'); openMenu.style.left = anchor.getBoundingClientRect().left + 'px'; } };
  const propAdd = h('button', { class: 'obs-add', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); propMenu(propAdd); } },
    h('span', { html: OBS_SVG.plus }), 'Add property');
  const propNone = emptyRow(ST2_IC.form, 'Add property', propMenu);
  const paintRec = () => {
    recN.textContent = f.rec.length;
    if (OBS_D) recCard.replaceChildren(...OBS_REC.filter(([k]) => f.rec.includes(k)).map(([k, label, , ic]) => h('div', { class: 'obs-rr one' },
      h('div', { class: 'obs-dd obs-dd-st' }, h('span', { class: 'obs-dd-t' }, h('span', { class: 'obs-dd-ic', html: MI(ic()) }), label)),
      obsX(`Remove ${label}`, () => { f.rec = f.rec.filter(y => y !== k); paintRec(); touch(); }))));
    else recCard.replaceChildren(...OBS_REC.filter(([k]) => f.rec.includes(k)).map(([k, label, say, ic]) => h('div', { class: 'obs-prop' },
      h('span', { class: 'obs-prop-ic', html: MI(ic()) }), h('span', { class: 'obs-prop-n' }, h('b', {}, label), OBS_PROP_SAY ? h('span', {}, say) : null),
      h('span', { class: 'obs-row-sp' }),   /* the kind of value removed (3 Dec) */
      obsX(`Remove ${label}`, () => { f.rec = f.rec.filter(y => y !== k); paintRec(); touch(); }))));
    /* Add property sits at the right of the heading, not under the list (3 Dec: "looking floating") */
    recCard.hidden = !f.rec.length; propAdd.hidden = !f.rec.length || f.rec.length >= OBS_REC.length;
    rec.replaceChildren(...(f.rec.length ? [recCard] : [propNone]));
  };
  paintRec();

  /* Extraction Rules (3 Dec: "either all or let users define through filters"): All contracts, or filters in the
     Add filter pattern of the review tables (chips with a value and a ×). No Never: a rule is switched off in the list. */
  const count = h('span', { class: 'obs-count' });
  let some = f.cond.items.length > 0;
  /* two tabs (3 Dec: "All contracts and Specific contracts"); Specific opens with its first filter, Contract type, ready to pick */
  const setSome = (v) => {
    if (v === some) return; some = v;
    if (!some) f.cond = { op: 'all', items: [] };
    else if (!f.cond.items.length) f.cond.items.push(obsCond('doc'));
    paintScope(); touch();
    /* the values list no longer opens by itself (3 Dec: "don't open this by default") */
  };
  /* two tiles with their own identity (3 Dec), in the shape of the request form's Our templates / Their paper */
  /* two plain radios (3 Dec, round 3: "too overwhelming", keep it simple); the tiles are gone */
  /* rows like Other Settings, one above the other (3 Dec): the choice mark, the name, a line under it; the conditions open under Specific */
  const radio = (v, t, say) => h('button', { class: 'obs-radio', type: 'button', role: 'radio', onclick: (e) => { e.stopPropagation(); setSome(v); } },
    h('span', { class: 'obs-radio-o', html: OBS_SVG.tick }), h('span', { class: 'obs-prop-n' }, h('b', {}, t), h('span', {}, say)));
  const scopeBtn = h('div', { class: 'obs-radios obs-radios-l', role: 'radiogroup', 'aria-label': 'Extraction Rules' },
    radio(false, 'All contracts', 'Every signed contract in the Repository'), radio(true, 'Specific contracts', 'Only signed contracts that meet the conditions below'));
  /* the conditions (3 Dec: "the filter has to be like this"): the review tables' filter card, inline. Where / And, field,
     operator, value, ×; Add condition in the footer band. No Apply: the page's Save keeps it. */
  const flts = h('div', { class: 'obs-rl' });
  const sel = (cls, content, open) => { const b = h('button', { class: 'obs-rls ' + cls, type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); open(b); } },
    h('span', { class: 'obs-rls-t' }, content), h('span', { class: 'obs-rls-c', html: OBS_SVG.chev })); return b; };
  const condRow = (x, i) => {
    const F = OBS_F[x.f], changed = () => { paintScope(); touch(); };
    const field = sel('', obsFLabel(x.f), (a) => { menu(a, Object.keys(OBS_F).map(k => ({ label: obsFLabel(k), tick: k === x.f,
      run: () => { if (k === x.f) return; Object.assign(x, obsCond(k)); changed(); if (OBS_F[k].kind === 'pick') setTimeout(() => flts.querySelectorAll('.obs-rlr')[i]?.querySelector('.obs-rl-v')?.click(), 0); } }))); obsFit(a); });
    const op = sel('', obsOpLabel(x), (a) => { menu(a, F.ops.map(o => ({ label: obsOpLabel({ ...x, o }), tick: o === x.o, run: () => { x.o = o; changed(); } }))); obsFit(a); });
    let val;
    /* the values: the first, then +N for the rest (4 Dec, as in the shared prototype) */
    const vSay = (v) => !v.length ? h('span', { class: 'obs-rl-ph' }, 'Choose values') : OBS_D && v.length > 1 ? h('span', { class: 'obs-rl-vv' }, h('span', {}, v[0]), h('i', { class: 'obs-more-n' }, '+' + (v.length - 1))) : v.join(', ');
    if (F.kind === 'pick') val = sel('obs-rl-v', vSay(x.v || []),
      (a) => { rrMulti(a, F.options(), x.v || [], (v) => { x.v = v; a.querySelector('.obs-rls-t').replaceChildren(vSay(v)); touch(); }); obsFit(a); });
    else if (F.kind === 'num') val = h('input', { class: 'obs-rl-in', inputmode: 'numeric', placeholder: 'Type an amount', value: x.v ? rrMoney(x.v) : '',
      oninput: (e) => { x.v = +e.target.value.replace(/[^0-9]/g, '') || 0; touch(); }, onblur: (e) => { e.target.value = x.v ? rrMoney(x.v) : ''; } });
    else if (F.kind === 'text') val = h('input', { class: 'obs-rl-in', placeholder: 'Type a value', value: (x.v || []).join(', '),
      oninput: (e) => { x.v = e.target.value.split(',').map(y => y.trim()).filter(Boolean); touch(); } });
    else val = h('span');
    return h('div', { class: 'obs-rlr' }, h('span', { class: 'obs-rlw' }, i ? 'And' : 'Where'), field, op, val,
      h('button', { class: 'obs-ib obs-rlx', type: 'button', 'data-tip': 'Remove', 'aria-label': 'Remove condition', html: OBS_SVG.x,
        onclick: () => { f.cond.items = f.cond.items.filter(y => y !== x); if (!f.cond.items.length) some = false; changed(); } }));
  };
  const addC = h('button', { class: 'obs-add', type: 'button', onclick: (e) => { e.stopPropagation();
    const k = Object.keys(OBS_F).find(k => !f.cond.items.some(y => y.f === k)) || 'doc';
    f.cond.items.push(obsCond(k)); paintScope(); touch(); } }, h('span', { html: OBS_SVG.plus }), 'Add condition');
  const paintScope = () => { [...scopeBtn.children].forEach((b, i) => b.setAttribute('aria-checked', String(!!i === some))); flts.hidden = !some;
    flts.replaceChildren(h('div', { class: 'obs-rlb' }, ...f.cond.items.map(condRow)), h('div', { class: 'obs-rlf' }, addC)   /* 4 Dec: "Remove" the match count */); };
  paintScope();

  /* run on existing contracts (3 Dec): a tick under the scope; Save starts the run (scripted) */
  /* Other Settings (3 Dec): tick rows in one card. Require evidence is stored on the rule (f.evidence). */
  const tickRow = (key, label, say) => { const b = h('button', { class: 'obs-rec-i obs-back', type: 'button', role: 'checkbox', onclick: () => { f[key] = !f[key]; b.paint(); touch(); } },
      OBS_D ? h('span', { class: 'obs-sw' }) : h('span', { class: 'obs-ck', html: OBS_SVG.tick }), h('span', { class: 'obs-prop-n' }, h('b', {}, label), h('span', {}, say)));
    b.say = () => {}; b.paint = () => b.setAttribute('aria-checked', String(!!f[key])); b.paint(); return b; };
  const back = tickRow('backfill', 'Run on existing contracts in the Repository', 'When you save, read the signed contracts already in the Repository, not only new ones');
  f.evidence = !!f.evidence;
  const proof = tickRow('evidence', 'Require evidence to complete', 'An obligation can be marked complete only with a file or note attached');
  f.skipExpired = !!f.skipExpired;
  const skip = tickRow('skipExpired', 'Skip expired contracts', 'Leave out contracts whose term has ended');
  const opts = h('div', { class: 'obs-opts obs-card' }, back, skip, proof);

  /* reminders (3 Dec): one row each, when and to whom; add and remove */
  const remCard = h('div', { class: 'obs-rem obs-card' });
  const rem = h('div', { class: 'obs-list-w' });
  const addRem = () => {
    const next = OBS_WHEN.map(([d]) => d).find(d => !f.remind.some(r => r.d === d)); if (next === undefined) return;
    f.remind.push({ d: next, to: '@a' }); f.remind.sort((a, b) => a.d - b.d); paintRem(); touch(); };
  const remAdd = h('button', { class: 'obs-add', type: 'button', onclick: addRem }, h('span', { html: OBS_SVG.plus }), 'Add reminder');
  const remNone = emptyRow(ST2_IC.bell, 'Add reminder', addRem);
  const paintRem = () => {
    const rows = f.remind.map((r) => {
      /* one row each (3 Dec, round 2): the timing and the recipient as inline text you click to change, not boxed dropdowns */
      const inl = (cls, text, items) => { const b = h('button', { class: 'obs-inl ' + cls, type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); menu(b, items()); } },
        h('span', {}, text), h('span', { class: 'obs-inl-c', html: OBS_SVG.chev })); return b; };
      const when = inl('obs-rem-when', OBS_WHEN.find(([d]) => d === r.d)[1], () => OBS_WHEN.filter(([d]) => d === r.d || !f.remind.some(y => y.d === d)).map(([d, l]) => ({ label: l, tick: d === r.d,
        run: () => { r.d = d; f.remind.sort((a, b) => a.d - b.d); paintRem(); touch(); } })));
      /* to whom: the assignee, a person or a team, in the picker obligations use (3 Dec: "single list like we have everywhere") */
      const to = h('button', { class: 'obs-inl obs-rem-to', type: 'button', 'aria-haspopup': 'dialog', onclick: (e) => { e.stopPropagation();
        obPeoplePick(to, r.to, (v) => { r.to = v; paintRem(); touch(); }, { lead: { label: 'Assignee', value: '@a' }, ph: 'Send to a person or team…' }); } },
        ...(r.to === '@a' ? (f.owner ? [obFace(f.owner, 'pb-av obs-rem-av')] : []) : [obFace(r.to, 'pb-av obs-rem-av')]), h('span', {}, r.to === '@a' ? 'Assignee' : r.to), h('span', { class: 'obs-inl-c', html: OBS_SVG.chev }));
      const k = r.d < 0 ? 'before' : r.d === 0 ? 'on' : 'late';
      if (OBS_D) {
        const whenB = h('button', { class: 'obs-dd', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation();
          menu(whenB, OBS_WHEN.filter(([d]) => d === r.d || !f.remind.some(y => y.d === d)).map(([d, l]) => ({ label: l, tick: d === r.d,
            run: () => { r.d = d; f.remind.sort((a, b) => a.d - b.d); paintRem(); touch(); } }))); obsFit(whenB); } },
          h('span', { class: 'obs-dd-t' }, h('span', { class: 'obs-dd-ic' + (k === 'late' ? ' is-late' : ''), html: OBS_SVG.bell }), OBS_WHEN.find(([d]) => d === r.d)[1]), h('span', { class: 'obs-dd-c', html: OBS_SVG.chev }));
        const toB = h('button', { class: 'obs-dd', type: 'button', 'aria-haspopup': 'dialog', onclick: (e) => { e.stopPropagation();
          obPeoplePick(toB, r.to, (v) => { r.to = v; paintRem(); touch(); }, { lead: { label: 'Assignee', value: '@a' }, ph: 'Send to a person or team…' }); } },
          h('span', { class: 'obs-dd-t' }, r.to === '@a' ? h('span', { class: 'obs-tm obs-tm-a', 'aria-hidden': 'true', html: MI(GLYPHS.person) }) : obIsTeam(r.to) ? h('span', { class: 'obs-tm', 'aria-hidden': 'true', html: OBS_SVG.tm }) : obFace(r.to, 'pb-av obs-av'), r.to === '@a' ? 'Assignee' : r.to),   /* 4 Dec: Assignee and teams show the prototype's grey team tile */
          h('span', { class: 'obs-dd-c', html: OBS_SVG.chev }));
        return h('div', { class: 'obs-rr' }, whenB, toB,
          obsX('Remove reminder', () => { f.remind = f.remind.filter(y => y !== r); paintRem(); touch(); }));
      }
      return h('div', { class: 'obs-rem-r', 'data-k': k, 'data-d': r.d }, h('span', { class: 'obs-prop-ic obs-rem-tile', html: OBS_SVG.bell }),
        h('span', { class: 'obs-rem-tx' }, when, h('span', { class: 'obs-rem-sub' }, to)), h('span', { class: 'obs-rem-sep' }),
        h('span', { class: 'obs-row-sp' }),
        obsX('Remove reminder', () => { f.remind = f.remind.filter(y => y !== r); paintRem(); touch(); }));
    });
    /* plain rows like the properties (3 Dec, round 3: "reminders are looking bad"); the timeline is gone, overdue ones get a red bell */
    remN.textContent = f.remind.length; remCard.replaceChildren(...rows); remAdd.hidden = !f.remind.length || f.remind.length >= OBS_WHEN.length;
    rem.replaceChildren(...(f.remind.length ? [remCard] : [remNone]));
  };
  paintRem();

  /* Additional Settings (3 Dec): Default Assignee, Reminders and Other Settings behind one heading, closed when the page opens */
  const advanced = (...kids) => {
    const body = h('div', { class: 'obs-adv-b', hidden: true }, ...kids);
    const btn = h('button', { class: 'obs-adv-h', type: 'button', 'aria-expanded': 'false', onclick: () => {
      const open = body.hidden; body.hidden = !open; btn.setAttribute('aria-expanded', String(open)); } },
      h('span', {}, 'Additional Settings'), h('span', { class: 'obs-adv-c', html: OBS_SVG.chev }));
    return h('div', { class: 'obs-adv' }, btn, body);
  };
  /* Direction D sections: title and a line on the left, the fields on the right */
  const dsec = (t, say, ...body) => h('section', { class: 'obs-dsec' }, h('div', { class: 'obs-dl' }, h('h3', {}, t), h('p', {}, say)), h('div', { class: 'obs-dr' }, ...body));
  const dfield = (label, ...control) => h('div', { class: 'obs-df' }, h('div', { class: 'obs-dlbl' }, ...[].concat(label)), ...control.filter(Boolean));
  sync();
  requestAnimationFrame(() => { grow(ask); if (f.example) grow(ex); });
  /* the box is measured again once its column has its final width and the font has loaded (4 Dec) */
  new ResizeObserver(() => { grow(ask); if (!exBox.hidden) grow(ex); }).observe(pbIn);
  document.fonts?.ready.then(() => { grow(ask); if (!exBox.hidden) grow(ex); });
  const page = h('div', { class: 'pb obs-page' + (OBS_D ? ' obs-d' : '') },
    h('div', { class: 'obs-main' }, h('div', { class: 'obs-col' },
      h('button', { class: 'mx-back', type: 'button', onclick: leave }, h('span', { class: 'mx-back-ar', html: PB_SVG.chev }), 'Obligation Rules'),
      h('header', { class: 'obs-head' }, title),
      OBS_D ? h('div', { class: 'obs-form obs-form-d' },
        dsec('Obligation', 'The kind of obligation this rule finds, and its priority.', h('div', { class: 'obs-pair' }, dfield('Obligation Type', typeBtn), dfield('Priority', prioBtn))),
        dsec('Extraction Instructions', 'Describe the clause to find and what it requires. The rule reads each contract against this text.', pb),
        dsec('Additional Properties', 'Details recorded with each obligation the rule finds.', h('div', { class: 'obs-df' }, rec, propAdd)   /* 4 Dec: Add property under the last row; label and count removed */),
        dsec('Extraction Rules', 'The signed contracts this rule reads.', h('div', { class: 'obs-f obs-f-rules' }, scopeBtn, flts)),
        dsec('Assignees & Reminders', 'Who owns each obligation found, and who is reminded before it is due.', h('div', { class: 'obs-fl' }, dfield('Default Assignee', ownerBtn),
          dfield('Reminders', rem, remAdd)   /* 4 Dec: Add reminder under the last row */)),
        dsec('Other Settings', 'How the rule runs and when an obligation can be marked complete.', opts))
      : h('div', { class: 'obs-form' },
        sec(null,   /* no heading on the first section (3 Dec: "Remove this title") */
          h('div', { class: 'obs-pair' }, field('Obligation Type', typeBtn), field('Priority', prioBtn)),
          field('Extraction Instructions', pb),
          field([h('span', {}, 'Additional Properties to Extract'), recN, propAdd], rec),
          /* Extraction Rules right after the properties, as a field like the rest (3 Dec) */
          h('div', { class: 'obs-f obs-f-rules' }, h('div', { class: 'obs-l' }, 'Extraction Rules'), scopeBtn, flts),
          /* assignee and reminders sit in the main flow, no section of their own (3 Dec: "don't create a separate section") */
          advanced(
            field('Default Assignee', ownerBtn),   /* full width (3 Dec) */
            field([h('span', {}, 'Reminders'), remN, remAdd], rem),
            h('div', { class: 'obs-f obs-f-back' }, h('div', { class: 'obs-l' }, 'Other Settings'), opts))))),   /* its own row at the end, not part of Extraction Rules (3 Dec) */
      h('footer', { class: 'obs-foot' }, h('div', { class: 'obs-foot-in' }, testBtn,
        h('div', { class: 'obs-ctas' }, h('button', { class: 'obs-btn', type: 'button', onclick: leave }, 'Cancel'), save1)))),
    test.el);
  test.onOpen = (on) => page.classList.toggle('has-test', on);
  return page;
}

/* ── Extraction Rules conditions: a fresh condition per field, and the words its field and operator show ── */
const obsCond = (k) => { const F = OBS_F[k]; return { f: k, o: F.ops[0], v: F.kind === 'num' ? 50000 : F.kind === 'bool' ? undefined : [] }; };
const obsFLabel = (k) => k === 'pdata' ? 'Personal data' : OBS_F[k].label;
const obsOpLabel = (x) => x.f === 'pdata' ? (x.o === 'yes' ? 'is involved' : 'is not involved') : RR_OP[x.o];

/* ── reminders: when, and to whom ── */
const OBS_WHEN = [[-90, '90 days before due date'], [-60, '60 days before due date'], [-30, '30 days before due date'], [-14, '14 days before due date'],
  [-7, '7 days before due date'], [-3, '3 days before due date'], [-1, '1 day before due date'], [0, 'On the due date'],
  [1, '1 day overdue'], [3, '3 days overdue'], [7, '7 days overdue']];
const OBS_TO_OLD = { a: '@a', al: 'Legal Team', ar: 'Roger Bennett' };   /* reminders now go to the assignee, a person or a team (3 Dec) */
/* a type's reminder and escalation defaults, as rows */
const obsRemindSeed = (t) => [...String(t.remind || '').matchAll(/\d+/g)].map(m => ({ d: -Number(m[0]), to: '@a' }))
  .concat(/(\d+) days? late/.test(t.esc || '') ? [{ d: Number(RegExp.$1) >= 7 ? 7 : Number(RegExp.$1) >= 3 ? 3 : 1, to: (t.esc.match(/tell (.+)$/) || [])[1] || '@a' }] : [])
  .filter(r => OBS_WHEN.some(([d]) => d === r.d)).sort((a, b) => a.d - b.d);

/* ── Write with AI: scripted, as in the prompt editor. A new set of instructions from a short ask; an edit from a request ── */
function obsWriteAsk(v, f) {
  const d = v.trim().replace(/[.]+$/, '');
  const what = d.charAt(0).toLowerCase() + d.slice(1);
  const props = { due: 'the date it is due, or the event and number of days it counts from', every: 'whether it happens once, repeats or depends on an event',
    by: 'which side must do it', amount: 'any amount of money involved' };
  const take = f.rec.map(k => props[k]).filter(Boolean);
  return [`Find clauses about ${what}.`,
    'Extract an obligation only where the clause says a party must, shall or will do something. Leave out rights that a party may choose to use.',
    take.length ? `For each one, record ${take.length > 1 ? take.slice(0, -1).join(', ') + ' and ' + take.at(-1) : take[0]}.` : '',
    'If an amendment or order form changes the clause, use the latest signed wording.'].filter(Boolean).join(' ');
}
function obsEditAsk(b, v) {
  const lo = v.toLowerCase(), ss = b.match(/[^.]+\.(\s|$)/g) || [b];
  let o;
  if (/short|concise|tighter|brief/.test(lo)) o = ss.slice(0, Math.max(2, Math.ceil(ss.length / 2))).join('');
  else if (/plain|simple/.test(lo)) o = b + ' Use plain English.';
  else if (/amend|order form|latest/.test(lo)) o = b + ' If an amendment or order form changes the clause, use the latest signed wording.';
  else if (/right|may\b|optional/.test(lo)) o = b + ' Leave out rights that a party may choose to use.';
  else { const s = v.trim().replace(/[.]+$/, ''); o = `${b.trim()} ${s.charAt(0).toUpperCase() + s.slice(1)}.`; }
  return o.replace(/\s+/g, ' ').trim();
}

/* ── Test Extraction, one step away (3 Dec: "don't need this open always … the vault selection can be one step away").
   The header's Test Extraction opens two ways in: Upload a Contract, or Choose from Vault (a searchable picker under the
   button). The panel opens at the right only once there is a contract, and closes with its ×.
   Upload is a demo: the file is not read; it is matched to the signed contract whose counterparty its name carries,
   else the first contract the rule covers. Vault contracts are the signed contracts Obligations already reads. */
function obsTestPanel(f) {
  let src = null, phase = 'idle', ran = null, timer = 0;
  const api = { onOpen: null };
  const sig = () => JSON.stringify([f.type, f.ask, f.example, f.on, f.cond, f.rec]);
  const input = h('input', { type: 'file', accept: '.pdf,.doc,.docx', hidden: true, onchange: (e) => { const fl = e.target.files[0]; e.target.value = ''; if (fl) fromUpload(fl); } });
  const body = h('div', { class: 'obs-side-b' });
  const again = h('button', { class: 'obs-rerun', type: 'button', hidden: true, onclick: () => run() }, h('span', { html: OBS_SVG.retry }), 'Run Again');
  const shut = h('button', { class: 'obs-ib', type: 'button', 'data-tip': 'Close', 'aria-label': 'Close test', html: OBS_SVG.x,
    onclick: () => { clearTimeout(timer); src = null; phase = 'idle'; el.hidden = true; api.onOpen?.(false); } });
  const el = h('aside', { class: 'obs-side', 'aria-label': 'Test Extraction', hidden: true }, input,
    h('div', { class: 'obs-side-h' }, h('span', { class: 'obs-side-t' }, 'Test Extraction'), h('span', { class: 'obs-side-a' }, again, shut)), body);
  const run = () => { phase = 'reading'; ran = sig(); paint(); clearTimeout(timer); timer = setTimeout(() => { phase = 'done'; paint(); }, 1100); };
  const pick = (c, upload) => { src = { c, upload }; if (el.hidden) { el.hidden = false; api.onOpen?.(true); } run(); };
  const fromUpload = (file) => {
    const n = file.name.toLowerCase();
    const c = OB_CONTRACTS.find(x => n.includes(x.cp.toLowerCase().split(' ')[0])) || obsContracts(f).find(x => obsFinds(f).some(o => o.contract === x.id)) || obsContracts(f)[0] || OB_CONTRACTS[0];
    pick(c, file.name);
  };
  const fileRow = (c, name, ...end) => h('span', { class: 'obs-vrow-x' }, h('span', { class: 'obs-vrow-n' }, name), h('span', { class: 'obs-vrow-s' }, `${c.cp} · ${c.signed}`));

  /* the Vault, one step away: a search and the signed contracts, under the button that asked for it */
  const vault = (anchor) => {
    closeMenu();
    let q = '';
    const list = h('div', { class: 'obs-vp-list' });
    const paintList = () => {
      const s = q.trim().toLowerCase();
      const cs = OB_CONTRACTS.filter(c => !s || `${c.name} ${c.cp}`.toLowerCase().includes(s));
      list.replaceChildren(...(cs.length ? cs.map(c => h('button', { class: 'obs-vrow', type: 'button', onclick: () => { closeMenu(); pick(c); } },
        h('img', { class: 'obs-vrow-ic', src: obFileArt(c.file), alt: '' }), fileRow(c, c.short)))
        : [h('p', { class: 'obs-empty' }, 'No signed contract matches.')]));
    };
    paintList();
    const inp = h('input', { placeholder: 'Search the Repository', 'aria-label': 'Search the Repository', oninput: (e) => { q = e.target.value; paintList(); },
      onkeydown: (e) => { if (e.key === 'Enter') list.querySelector('button')?.click(); } });
    const pop = h('div', { class: 'menu obs-vp', role: 'dialog', 'aria-label': 'Choose from Repository' }, h('label', { class: 'obs-search' }, h('span', { html: OBS_SVG.search }), inp), list);
    pop.addEventListener('click', (e) => e.stopPropagation());
    document.body.append(pop); openMenu = pop;
    const r = anchor.getBoundingClientRect();
    pop.style.top = (r.bottom + 6) + 'px';
    pop.style.left = Math.max(12, Math.min(r.right - pop.offsetWidth, innerWidth - pop.offsetWidth - 12)) + 'px';
    pop.classList.add('opening');
    inp.focus();
  };
  api.choose = (anchor) => { menu(anchor, [
    { label: 'Upload a Contract', ...(OBS_D ? { html: OBS_SVG.up } : { icon: 'upload' }), run: () => input.click() },
    { label: 'Choose from Repository', icon: 'files', run: () => setTimeout(() => vault(anchor), 0) },
  ]);
    /* the menu starts at the button's left edge, as in the shared prototype (4 Dec) */
    if (OBS_D && openMenu) { openMenu.classList.add('obs-pmenu'); openMenu.style.left = (anchor.getBoundingClientRect().left - 9) + 'px'; } };

  const card = (o, c) => {
    const cl = c.clauses.find(x => x.no === o.clause);
    const val = {
      due: o.due ? obLong(o.due) : o.when || null,
      every: obTrigger(o),
      by: o.by === 'us' ? OB_ORG.name : c.cp,
      amount: o.amount || null,
      missed: o.why ? o.why.replace(/^\d+ days? late:\s*/, '').replace(/^./, x => x.toUpperCase()) : null,
    };
    const lab = Object.fromEntries(OBS_REC.map(([k, l]) => [k, l]));
    return h('div', { class: 'obs-card' },
      h('div', { class: 'obs-card-b' },
        h('div', { class: 'obs-card-t' }, o.title),
        f.rec.length ? h('dl', { class: 'obs-kv' }, ...f.rec.flatMap(k => [h('dt', {}, lab[k]), h('dd', { class: val[k] ? '' : 'is-none' }, val[k] || 'Not stated')])) : null),
      cl ? h('div', { class: 'obs-cite' }, h('div', { class: 'obs-cite-h' }, `${obNoText(cl.no)} · ${cl.head}`), h('p', { class: 'obs-cite-p' }, ...obHilite(cl.text, o))) : null);
  };
  const note = (head, say) => h('div', { class: 'obs-note' }, h('div', { class: 'obs-note-h' }, h('span', { class: 'obs-dot' }), head), h('p', {}, say));

  const resultView = () => {
    const c = src.c;
    const change = h('button', { class: 'obs-rerun', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); api.choose(change); } }, 'Change');
    const chip = h('div', { class: 'obs-file' }, h('img', { class: 'obs-vrow-ic', src: obFileArt(src.upload || c.file), alt: '' }), fileRow(c, src.upload || c.short),
      phase === 'reading' ? h('span', { class: 'obs-spin' }) : change);
    if (phase === 'reading') return [chip, h('div', { class: 'obs-card obs-sk' }, h('div', { class: 'obs-card-b' }, h('i', {}), h('i', {}), h('i', {}), h('i', {})))];
    if (!f.on) return [chip, note('Not extracted', 'The rule is off.')];
    if (!obsFits(f.cond, c)) return [chip, note('Doesn’t apply', obsWhySay(obsWhyNot(f.cond, c), c).replace(/^./, x => x.toUpperCase()) + '.')];
    const got = obsFinds(f).filter(o => o.contract === c.id);
    if (!got.length) return [chip, note('Nothing extracted', 'The rule covers this contract, and no clause in it matches.')];
    return [chip, h('div', { class: 'obs-side-l' }, mxPlural(got.length, 'obligation') + ' extracted'), h('div', { class: 'obs-cards' }, ...got.map(o => card(o, c)))];
  };

  const mark = () => { const stale = phase === 'done' && ran !== sig(); again.hidden = !stale; body.classList.toggle('is-stale', stale); };
  const paint = () => { mark(); body.replaceChildren(...(src ? resultView() : [])); };
  api.el = el;
  api.changed = mark;
  return api;
}

/* ── Test, 4 Dec ("on clicking Test we should open up the right pane"): Test opens the pane straight away.
   Add one or many signed contracts the way "Extract from Signed Contracts" takes them (drop zone, Choose Files,
   Add From: Vault, DocuSign, SharePoint, iManage), see them listed, Run Test, and each contract is read in turn.
   What the rule finds shows under its contract, each with its source: the contract, the clause number and
   heading, and the clause text with the words that set the obligation marked. The reading is scripted: a
   contract from Vault is read as itself; a file from your computer or an app is matched to a signed contract
   by the counterparty in its name, or else to one the rule covers. ── */
const OBS_TEST2 = true;
const OBS_T2_AUTO = false;
const OBS_T2_FLOW = true;   // 4 Dec: add files, press Run Test, every file loads at once, results land one by one; most files find something (scripted); New Test starts over   // 4 Dec: picking files runs the test at once; New Test starts over. false: add, then Run Test, then Add more   // false: Test goes back to the one-contract menu and pane of 3 Dec (obsTestPanel)
/* a written clause for a rule whose kind of obligation no seeded contract has yet, so its test still shows a find */
const OBS_T2_SYNTH = [
  { re: /brib|corrupt/i, make: (c) => {
    const quote = `deliver to ${OB_ORG.name} a certificate, signed by one of its officers, confirming that it has complied with all applicable anti-bribery and anti-corruption laws`;
    const cl = { no: '14.3', head: 'Anti-bribery', text: `Within thirty (30) days after each anniversary of the Effective Date, ${c.cp} will ${quote} during the previous twelve (12) months.` };
    return { id: 'T-' + c.id, title: `Get ${c.cp}’s yearly anti-bribery certificate`, contract: c.id, clause: '14.3', cl, quote, type: 'Compliance', by: 'them', every: 'Yearly', when: '30 days after each anniversary' };
  } },
];
const OBS_T2_SRC = [['vault', 'Repository'], ['docusign', 'DocuSign'], ['sharepoint', 'SharePoint'], ['imanage', 'iManage']];
function obsTestPanel2(f) {
  const api = { onOpen: null };
  let docs = [], n = 0, timers = [], ranSig = null;
  const sig = () => JSON.stringify([f.type, f.ask, f.example, f.on, f.cond, f.rec]);
  const busy = () => docs.some(d => d.st === 'reading' || d.st === 'queued');
  const stop = () => { timers.forEach(clearTimeout); timers = []; };

  /* which signed contract a file is read as */
  const mapC = (name) => {
    const low = name.toLowerCase();
    const hit = OB_CONTRACTS.find(c => c.file === name) || OB_CONTRACTS.find(c => low.includes(c.cp.toLowerCase().split(' ')[0]));
    if (hit) return hit;
    const pool = [...obsContracts(f), ...OB_CONTRACTS].filter((c, i, a) => a.indexOf(c) === i);
    const used = new Set(docs.map(d => d.c.id));
    return pool.find(c => !used.has(c.id)) || pool[docs.length % pool.length];
  };
  /* the scripted reading for a demo: what the rule would find in any signed contract (its conditions aside), so most
     files find something; every third file of a set finds nothing. A rule with no seeded clause gets one written for it. */
  const demoAll = () => {
    const re = new RegExp(f.match || '.', 'i');
    const real = obAll().filter(o => !o.pending && o.type === f.type && o.contract && re.test(`${o.title} ${obClause(o)?.head || ''}`));
    if (real.length) return real;
    const sy = OBS_T2_SYNTH.find(x => x.re.test(`${f.name} ${f.match || ''}`));
    return sy ? OB_CONTRACTS.slice(0, 6).map(c => sy.make(c)) : obAll().filter(o => !o.pending && o.type === f.type && o.contract);
  };
  const demoFinds = (c) => demoAll().filter(o => o.contract === c.id);
  const demoC = (i) => {
    const hit = [...new Set(demoAll().map(o => o.contract))].map(obContract).filter(Boolean);
    const miss = OB_CONTRACTS.filter(c => !hit.includes(c));
    return (i % 3 === 2 && miss.length) ? miss[Math.floor(i / 3) % miss.length] : hit.length ? hit[(i - Math.floor(i / 3)) % hit.length] : OB_CONTRACTS[i % OB_CONTRACTS.length];
  };
  const add = (files) => {
    let dup = 0, bad = 0;
    if (OBS_T2_AUTO && files.length) { stop(); docs = []; }   /* new files are a new test */
    if (OBS_T2_FLOW && files.length && docs.some(d => d.st === 'done')) { stop(); docs = []; ranSig = null; }
    for (const fl of files) {
      if (docs.some(d => d.name === fl.name)) { dup++; continue; }
      if (!/\.(docx?|pdf)$/i.test(fl.name)) { bad++; continue; }
      docs.push({ id: 't' + (++n), name: fl.name, src: fl.src, c: OBS_T2_FLOW ? demoC(docs.length) : mapC(fl.name), st: 'ready' });
    }
    if (bad) pbToast(bad === 1 ? 'Only Word or PDF files can be added' : `${bad} files weren’t Word or PDF`);
    else if (dup) pbToast(dup === 1 ? 'That contract is already here' : `${dup} contracts were already here`);
    if (OBS_T2_AUTO && docs.length) return run();
    paint();
  };
  const newTest = () => { stop(); docs = []; ranSig = null; paint(); };
  const input = h('input', { type: 'file', multiple: true, hidden: true, accept: '.pdf,.doc,.docx',
    onchange: (e) => { add([...e.target.files].map(fl => ({ name: fl.name, src: 'computer' }))); e.target.value = ''; } });
  const choose = () => input.click();
  const fromSource = (id) => {
    if (id === 'vault') return mxPick({ title: 'From Repository', sub: 'Choose signed contracts', action: 'Add',
      groups: [{ label: 'Signed contracts', items: OB_CONTRACTS.map(c => ({ id: c.file, label: c.short, sub: `${c.cp} · ${c.signed}` })) }],
      onDone: (names) => add(names.map(nm => ({ name: nm, src: 'vault' }))) });
    sourcePicker(id, (names) => add(names.map(nm => ({ name: nm, src: id }))));
  };
  const srcItems = (withComputer) => {
    const [v, ...apps] = OBS_T2_SRC;
    return [
      ...(withComputer ? [{ label: 'From Computer', html: OBS_SVG.up, run: choose }, { rule: true }] : []),
      { label: v[1], html: TPN_VAULT_IC, run: () => fromSource(v[0]) }, ...(withComputer ? [] : [{ rule: true }]),
      ...apps.map(([id, label]) => ({ label, html: pbBrand(id, 16), run: () => fromSource(id) }))];
  };
  const srcMenu = (b, withComputer) => { menu(b, srcItems(withComputer));
    if (openMenu) { openMenu.style.left = b.getBoundingClientRect().left + 'px'; openMenu.style.zIndex = 200; } };

  /* reading: one contract after another, so the wait is visible */
  const run = () => {
    if (!docs.length) return;
    stop(); ranSig = sig();
    if (OBS_T2_FLOW) {
      docs.forEach(d => { d.st = 'reading'; });
      docs.forEach((d, i) => timers.push(setTimeout(() => { d.st = 'done'; d.res = result(d.c); paint(); }, 1500 + i * 650)));
      return paint();
    }
    docs.forEach(d => { d.st = 'queued'; });
    docs.forEach((d, i) => {
      timers.push(setTimeout(() => { d.st = 'reading'; paint(); }, i * 900));
      timers.push(setTimeout(() => { d.st = 'done'; d.res = result(d.c); paint(); }, i * 900 + 1300));
    });
    paint();
  };
  const result = (c) => {
    if (OBS_T2_FLOW) { const got = demoFinds(c); return got.length ? { k: 'found', got } : { k: 'none', say: 'No clause in this contract matches the rule.' }; }
    if (!f.on && !OBS_T2_AUTO) return { k: 'off', say: 'The rule is off.' };   /* 4 Dec: a test shows what the rule would find, on or off */
    if (!obsFits(f.cond, c)) return { k: 'skip', say: obsWhySay(obsWhyNot(f.cond, c), c).replace(/^./, x => x.toUpperCase()) + '.' };
    const got = obsFinds(f).filter(o => o.contract === c.id);
    return got.length ? { k: 'found', got } : { k: 'none', say: 'The rule covers this contract, and no clause in it matches.' };
  };

  const shut = h('button', { class: 'obs-ib', type: 'button', 'data-tip': 'Close', 'aria-label': 'Close test', html: OBS_SVG.x,
    onclick: () => { stop(); docs.forEach(d => { if (d.st !== 'done') d.st = 'ready'; }); el.hidden = true; api.onOpen?.(false); } });
  const body = h('div', { class: 'obs-side-b obs-t2-b' });
  const foot = h('div', { class: 'obs-t2-foot' });
  const el = h('aside', { class: 'obs-side obs-t2', 'aria-label': 'Test', hidden: true }, input,
    h('div', { class: 'obs-side-h' }, h('span', { class: 'obs-side-t' }, 'Test Rule'), h('span', { class: 'obs-side-a' }, shut)), body, foot);
  /* a file dropped anywhere on the pane is added */
  el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('is-over'); });
  el.addEventListener('dragleave', (e) => { if (!e.relatedTarget || !el.contains(e.relatedTarget)) el.classList.remove('is-over'); });
  el.addEventListener('drop', (e) => { e.preventDefault(); el.classList.remove('is-over'); add([...(e.dataTransfer?.files || [])].map(fl => ({ name: fl.name, src: 'computer' }))); });

  const ICON_UP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 14.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/></svg>';
  const zone = () => {
    const fromB = h('button', { class: 'btn', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); srcMenu(fromB, false); } }, 'Add From',
      h('span', { class: 'tpn-c', html: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 10 5 5 5-5"/></svg>' }));
    return h('div', { class: 'tpn-zone obs-t2-zone', role: 'button', tabindex: '0', onclick: choose, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } } },
      h('span', { class: 'tpn-fan', 'aria-hidden': 'true' },
        h('span', { class: 'tpn-page is-l' }, h('i'), h('i'), h('i'), h('b', { class: 'is-pdf' }, 'PDF')),
        h('span', { class: 'tpn-page is-r' }, h('i'), h('i'), h('i'), h('b', {}, 'DOC')),
        h('span', { class: 'tpn-zone-ic', html: ICON_UP })),
      h('span', { class: 'tpn-zone-t' }, 'Drop signed contracts here'),
      h('span', { class: 'tpn-acts' }, h('button', { class: 'btn', type: 'button', onclick: (e) => { e.stopPropagation(); choose(); } }, 'Choose Files'), fromB));
  };

  const card = (o, c) => {
    const cl = o.cl || c.clauses.find(x => x.no === o.clause);
    const val = {
      due: o.due ? obLong(o.due) : o.when || null,
      every: obTrigger(o),
      by: o.by === 'us' ? OB_ORG.name : c.cp,
      amount: o.amount || null,
      missed: o.why ? o.why.replace(/^\d+ days? late:\s*/, '').replace(/^./, x => x.toUpperCase()) : null,
    };
    const lab = Object.fromEntries(OBS_REC.map(([k, l]) => [k, l]));
    return h('div', { class: 'obs-card obs-t2-card' },
      h('div', { class: 'obs-card-b' },
        h('div', { class: 'obs-card-t' }, o.title),
        f.rec.length ? h('dl', { class: 'obs-kv' }, ...f.rec.flatMap(k => [h('dt', {}, lab[k]), h('dd', { class: val[k] ? '' : 'is-none' }, val[k] || 'Not stated')])) : null),
      cl ? h('div', { class: 'obs-cite obs-t2-cite' },
        h('div', { class: 'obs-t2-src' }, h('img', { class: 'obs-t2-src-ic', src: obFileArt(c.file), alt: '' }),
          h('span', { class: 'obs-t2-src-n' }, c.short), h('span', { class: 'obs-t2-src-c' }, `Clause ${obNoText(cl.no)} · ${cl.head}`)),
        h('p', { class: 'obs-cite-p' }, ...obHilite(cl.text, o))) : null);
  };

  const statusOf = (d) => {
    if (d.st === 'queued') return h('span', { class: 'obs-t2-st is-wait' }, 'Waiting');
    if (d.st === 'reading') return h('span', { class: 'obs-t2-st' }, h('span', { class: 'obs-spin' }), 'Reading');
    if (d.st === 'done' && OBS_T2_FLOW) {   /* 4 Dec: yes or no as a filled circle: a tick when the rule finds something, a cross when not */
      const yes = d.res.k === 'found', say = yes ? mxPlural(d.res.got.length, 'obligation') + ' found' : 'No obligation found';
      return h('span', { class: 'obs-t2-yn ' + (yes ? 'is-yes' : 'is-no'), role: 'img', 'aria-label': say, 'data-tip': say,
        html: yes ? OBS_ST_SVG.on : '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="currentColor"/><path d="m5.9 5.9 4.2 4.2M10.1 5.9l-4.2 4.2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>' });
    }
    if (d.st === 'done') {
      const r = d.res;
      return h('span', { class: 'obs-t2-st is-' + r.k }, r.k === 'found' ? mxPlural(r.got.length, 'obligation') : r.k === 'skip' ? 'Doesn’t apply' : r.k === 'off' ? 'Rule off' : OBS_T2_FLOW ? '0 obligations' : 'Nothing found');
    }
    return h('button', { class: 'obs-ib obs-t2-x', type: 'button', 'aria-label': 'Remove ' + d.name, 'data-tip': 'Remove', html: OBS_SVG.x,
      onclick: (e) => { e.stopPropagation(); docs = docs.filter(x => x !== d); paint(); } });
  };
  const docRow = (d) => {
    const shown = d.src === 'vault' ? d.c.short : d.name.replace(/\.[a-z0-9]{2,4}$/i, '');
    const srcName = d.src && d.src !== 'computer' ? ((OBS_T2_SRC.find(([id]) => id === d.src) || [])[1] || d.src) : null;
    const from = srcName ? h('span', { class: 'tpn-tile-src', 'data-tip': 'From ' + srcName, html: d.src === 'vault' ? TPN_VAULT_IC : pbBrand(d.src, 10) }) : null;
    const head = h('div', { class: 'obs-t2-row' },
      h('span', { class: 'obs-t2-tile' }, h('img', { src: obFileArt(d.name), alt: '' }), from),
      h('span', { class: 'obs-t2-row-t' }, h('span', { class: 'obs-t2-row-n' }, shown), h('span', { class: 'obs-t2-row-s' }, `${d.c.cp} · Signed ${d.c.signed}`)),
      statusOf(d));
    const out = [head];
    if (d.st === 'reading' && !OBS_T2_FLOW) out.push(h('div', { class: 'obs-card obs-sk obs-t2-sk' }, h('div', { class: 'obs-card-b' }, h('i'), h('i'), h('i'), h('i'))));
    if (d.st === 'done' && d.res.k === 'found') out.push(h('div', { class: 'obs-cards obs-t2-cards' }, ...d.res.got.map(o => card(o, d.c))));
    if (d.st === 'done' && d.res.k !== 'found' && !OBS_T2_FLOW) out.push(h('p', { class: 'obs-t2-why' }, d.res.say));
    return h('div', { class: 'obs-t2-doc' + (d.st === 'done' ? ' is-done' : '') }, ...out);
  };

  const paint = () => {
    const has = docs.length > 0, running = busy(), done = has && docs.every(d => d.st === 'done');
    const stale = done && ranSig !== sig();
    el.classList.toggle('has-docs', has);
    const more = h('button', { class: 'obs-add obs-t2-more', type: 'button', 'aria-haspopup': 'menu', disabled: running,
      onclick: (e) => { e.stopPropagation(); srcMenu(more, true); } }, h('span', { html: OBS_SVG.plus }), 'Add');
    body.classList.toggle('is-stale', stale);
    body.replaceChildren(...(has ? [h('div', { class: 'obs-t2-list' }, ...docs.map(docRow)), OBS_T2_AUTO || OBS_T2_FLOW ? null : more].filter(Boolean) : [zone()]));
    if (OBS_T2_FLOW) {
      const ran = docs.some(d => d.st !== 'ready');
      if (has && !ran) body.append(h('button', { class: 'obs-add obs-t2-more', type: 'button', 'aria-haspopup': 'menu',
        onclick: (e) => { e.stopPropagation(); srcMenu(e.currentTarget, true); } }, h('span', { html: OBS_SVG.plus }), 'Add More'));
      foot.hidden = !has;
      const big = (cls, label, on, spin) => h('button', { class: 'btn obs-t2-go ' + cls, type: 'button', disabled: !on, onclick: on || undefined },
        spin ? h('span', { class: 'obs-spin obs-t2-spin' }) : null, label);
      foot.replaceChildren(...(!ran ? [big('btn--primary', docs.length > 1 ? `Run Test on ${docs.length} Contracts` : 'Run Test', run)]
        : running ? [big('btn--primary', 'Running', null, true)]
        : stale ? [h('span', { class: 'obs-t2-note' }, 'You changed the rule after this test'), h('span', { class: 'obs-t2-fa' },
            h('button', { class: 'btn btn--primary', type: 'button', onclick: run }, 'Run Again'), h('button', { class: 'btn', type: 'button', onclick: newTest }, 'New Test'))]
        : [big('', 'New Test', newTest)]));
      return;
    }
    if (OBS_T2_AUTO) {   /* footer: New Test, and Run Again once the rule has changed */
      foot.hidden = !done;
      foot.replaceChildren(
        stale ? h('span', { class: 'obs-t2-note' }, 'You changed the rule after this test') : h('span'),
        h('span', { class: 'obs-t2-fa' },
          stale ? h('button', { class: 'btn btn--primary', type: 'button', onclick: run }, 'Run Again') : null,
          h('button', { class: 'btn', type: 'button', onclick: newTest }, 'New Test')));
      return;
    }
    const fresh = docs.filter(d => d.st === 'ready').length;
    const label = running ? 'Running' : done && !stale && !fresh ? 'Run Again' : docs.length > 1 ? `Run Test on ${docs.length} Contracts` : 'Run Test';
    foot.hidden = !has;
    foot.replaceChildren(
      stale ? h('span', { class: 'obs-t2-note' }, 'The rule changed since this run') : h('span'),
      h('button', { class: 'btn ' + (done && !stale && !fresh ? 'btn-quiet' : 'btn--primary'), type: 'button', disabled: running || !has, onclick: run },
        running ? h('span', { class: 'obs-spin obs-t2-spin' }) : null, label));
  };
  api.open = () => { if (el.hidden) { el.hidden = false; api.onOpen?.(true); } paint(); };
  api.choose = () => api.open();
  api.changed = () => { if (!el.hidden) paint(); };
  api.el = el;
  paint();
  return api;
}

/* ── Obligation types: the defaults every find of a type gets ── */
function obsTypesPage() {
  const D = obsData();
  const items = () => OB_TYPES.map(t => ({ id: t, name: t, ...obsType(t) }));
  return st2List({ key: 'obt', title: 'Obligation types', label: 'Obligation types', noun: 'Obligation type', items, remove: false,
    cta: null, open: (x) => obsGo('ob-types/' + encodeURIComponent(x.id)),
    cols: [
      { key: 'name', label: 'Type', track: 'minmax(150px, 1fr)', cell: (x) => obsTypeMark(x.name, true), v: (x) => OB_TYPES.indexOf(x.name) },
      { key: 'owner', label: 'Default Assignee', track: 'minmax(150px, 1fr)', cell: (x) => x.owner ? h('span', { class: 'obs-who' }, obFace(x.owner, 'pb-av obs-av'), x.owner) : st2Faint('Nobody yet'), v: (x) => x.owner || '' },
      { key: 'risk', label: 'Risk', track: 'minmax(84px, .5fr)', cell: (x) => h('span', { class: 'ob-risk', 'data-k': x.risk }, h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[x.risk].n) }), OB_RISK[x.risk].label), v: (x) => OB_ORDER.risk[x.risk] },
      { key: 'remind', label: 'Reminders', track: 'minmax(170px, 1.1fr)', cell: (x) => x.remind === 'No reminders' ? st2Faint('None') : x.remind, v: (x) => x.remind },
      { key: 'sign', label: 'Sign-off', track: 'minmax(120px, .8fr)', cell: (x) => x.sign === 'none' ? st2Faint('Not needed') : OBS_SIGN[x.sign], v: (x) => x.sign },
      { key: 'ev', label: 'Evidence', track: 'minmax(90px, .6fr)', cell: (x) => x.evidence ? 'Required' : st2Faint('Optional'), v: (x) => x.evidence ? 0 : 1 },
      { key: 'rules', label: 'Rules', num: true, track: 'minmax(56px, .35fr)', cell: (x) => String(D.rules.filter(r => r.type === x.name && !r.draft).length), v: (x) => D.rules.filter(r => r.type === x.name).length },
    ],
    menu: (x) => [{ label: 'Edit', icon: 'rename', run: () => obsGo('ob-types/' + encodeURIComponent(x.id)) }] });
}

/* ── Obligation Properties (4 Dec) ──
   Every detail an obligation carries. The defaults are locked: their name and type are fixed and they cannot be
   deleted, but their options and what Clavia records can be edited. New properties are added with the review
   tables' Add column dialog (the same markup and classes, hosted in RTM_L for its styles), and a new property
   can then be picked under a rule's Additional Properties. */
const OBS_PROP_LOCK = '<svg class="ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
const KIT = () => { if (!window.RTM_KIT && typeof RTM !== 'undefined' && RTM?.boot) { try { RTM.boot(); } catch (e) { console.warn(e); } } return window.RTM_KIT || { TYPES: { text: ['Text', ''] }, TORD: ['text'], tLab: (k) => k, ic: { x: '×', plus: '+', check: '✓' }, OPC: ['grey'], RTM_L: document.body }; };
const obsPropOpts = (vs) => vs.map((v, i) => ({ v, c: KIT().OPC[(i + 1) % KIT().OPC.length] }));
const obsPropSeed = () => [
  { id: 'type', name: 'Obligation type', t: 'pick', locked: true, q: 'The kind of obligation, such as a payment, a renewal or an insurance certificate.', opts: obsPropOpts(OB_TYPES) },
  { id: 'due', name: 'Due date', t: 'date', locked: true, q: 'The date the obligation must be met by.' },
  { id: 'every', name: 'Trigger', t: 'pick', locked: true, q: 'Whether the obligation happens once, repeats, depends on an event, or applies for as long as the contract runs.', opts: obsPropOpts(['One time', 'Recurring', 'Conditional', 'Perpetual']) },
  { id: 'by', name: 'Responsible Party', t: 'pick', locked: true, q: 'Who must meet the obligation: your company or the counterparty.', opts: obsPropOpts([OB_ORG.name, 'Counterparty']) },
  { id: 'amount', name: 'Amount', t: 'money', locked: true, q: 'Any sum to be paid or credited, with its currency.' },
  { id: 'risk', name: 'Priority', t: 'pick', locked: true, q: 'How serious it would be to miss the obligation.', opts: obsPropOpts(['High', 'Medium', 'Low']) },
];
const obsPropInner = (svg) => String(svg || '').replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
/* a property you add can be recorded by a rule, so it joins OBS_REC (the rule page's Add property) */
function obsProps() {
  const D = obsData();
  if (!D.props) { D.props = obsPropSeed(); save(); }
  for (const x of D.props) if (!x.locked && !OBS_REC.some(([k]) => k === x.id))
    OBS_REC.push([x.id, x.name, x.q || '', () => obsPropInner(KIT().TYPES[x.t] ? KIT().TYPES[x.t][1] : '')]);
  return D.props;
}
const obsPropVals = (x) => (x.t === 'pick' || x.t === 'multi') ? null
  : ({ date: 'Any date', money: 'Any amount', num: 'Any number', yn: 'Yes or No', text: 'Free text' })[x.t] || '';

function obsPropDlg(p0, done) {
  const { TYPES, TORD, tLab, ic, OPC, RTM_L } = KIT();
  const isNew = !p0;
  const p = p0 ? structuredClone(p0) : { id: 'pp' + Date.now().toString(36), name: '', t: 'text', q: '', opts: [], locked: false };
  p.opts ||= [];
  const E = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
  const WAI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg>';
  const bg = document.createElement('div'); bg.className = 'acx-bg';
  const el = document.createElement('div'); el.className = 'acx obs-pdlg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', isNew ? 'New property' : 'Edit property');
  bg.append(el); RTM_L.append(bg);
  const tmOff = () => document.querySelector('.obs-ptm')?.remove();
  const close = () => { tmOff(); bg.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (document.querySelector('.obs-ptm')) tmOff(); else close(); } };
  document.addEventListener('keydown', onKey, true);
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
  const opts = () => (p.t !== 'pick' && p.t !== 'multi') ? '' : `<div class="acx-obox"><div class="acx-oh">Options<em>${p.opts.length}</em></div><div class="acx-ops">${p.opts.map((o, i) =>
    `<div class="acx-op"><button type="button" class="acx-sq q-${o.c}" data-k="opc" data-i="${i}" aria-label="Change colour" data-tip="Change Colour"></button><input class="acx-oi" data-i="${i}" value="${E(o.v)}" placeholder="Option name" aria-label="Option ${i + 1}" spellcheck="false"><button type="button" class="acx-ox" data-k="opx" data-i="${i}" aria-label="Remove option">${ic.x}</button></div>`).join('')}</div><button type="button" class="acx-oadd" data-k="opadd">${ic.plus}Add option</button></div>`;
  const draw = (focus) => {
    el.innerHTML = `<div class="acx-h"><b>${isNew ? 'New property' : 'Edit property'}</b><span class="sp"></span><button class="acx-ib" data-k="close" aria-label="Close">${ic.x}</button></div>
    <div class="acx-b"><div class="obs-pnm"><input class="acx-nm" value="${E(p.name)}" placeholder="Name" aria-label="Property name" spellcheck="false"${p.locked ? ' disabled' : ''}>${p.locked ? `<span class="obs-plk" data-tip="Default property: its name and type are fixed">${OBS_PROP_LOCK}</span>` : ''}</div>
    <div class="acx-at"><button type="button" class="acx-tp" data-k="tm" aria-haspopup="listbox" aria-label="Type"${p.locked ? ' disabled' : ''}>${TYPES[p.t][1]}<span>${tLab(p.t)}</span>${p.locked ? '' : CH}</button></div>${opts()}
    <div class="acx-pb2"><textarea class="mc-q2" placeholder="Describe what Clavia records for this property. For example: the notice period in days." aria-label="What Clavia records">${E(p.q)}</textarea><button type="button" class="acx-wai" data-k="write">${WAI}Write with AI</button></div></div>
    <div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-k="close">Cancel</button><button type="button" class="rv-btn dark" data-k="save">${isNew ? 'Add property' : 'Save'}</button></div>`;
    (focus ? el.querySelector(focus) : null)?.focus();
  };
  el.addEventListener('input', (e) => {
    const t = e.target;
    if (t.classList.contains('acx-nm')) p.name = t.value;
    else if (t.classList.contains('acx-oi')) { p.opts[+t.dataset.i].v = t.value; }
    else if (t.classList.contains('mc-q2')) p.q = t.value;
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
    if (k === 'close') return close();
    if (k === 'save') {
      p.name = p.name.trim(); p.opts = p.opts.filter(o => o.v.trim());
      if (!p.name) { const n = el.querySelector('.acx-nm'); n.focus(); n.classList.remove('is-shake'); void n.offsetWidth; n.classList.add('is-shake'); return; }
      close(); done(p); return;
    }
    if (k === 'tm') {
      if (document.querySelector('.obs-ptm')) return tmOff();
      const m = document.createElement('div'); m.className = 'cf2-tm mc-tm obs-ptm'; m.setAttribute('role', 'listbox');
      m.innerHTML = TORD.map(t => `<button type="button" role="option" class="${p.t === t ? 'cur' : ''}" data-tv="${t}">${TYPES[t][1]}<span>${tLab(t)}</span>${p.t === t ? ic.check : ''}</button>`).join('');
      RTM_L.append(m);
      const a = b.getBoundingClientRect(); m.style.position = 'fixed'; m.style.zIndex = '80'; m.style.width = Math.max(a.width, 200) + 'px'; m.style.left = a.left + 'px';
      let top = a.bottom + 6; if (top + m.offsetHeight > innerHeight - 12) top = Math.max(12, a.top - m.offsetHeight - 6); m.style.top = top + 'px';
      m.addEventListener('click', (ev) => { const o = ev.target.closest('[data-tv]'); if (!o) return; p.t = o.dataset.tv;
        if ((p.t === 'pick' || p.t === 'multi') && !p.opts.length) p.opts = obsPropOpts(['', '']);
        tmOff(); draw((p.t === 'pick' || p.t === 'multi') ? '.acx-oi' : null); });
      return;
    }
    if (k === 'opc') { const o = p.opts[+b.dataset.i]; o.c = OPC[(OPC.indexOf(o.c) + 1) % OPC.length]; b.className = 'acx-sq q-' + o.c; return; }
    if (k === 'opx') { p.opts.splice(+b.dataset.i, 1); draw(); return; }
    if (k === 'opadd') { p.opts.push({ v: '', c: OPC[(p.opts.length + 1) % OPC.length] }); draw('.acx-op:last-child .acx-oi'); return; }
    if (k === 'write') {
      const n = (p.name || 'this property').trim();
      p.q = p.t === 'date' ? `The date for ${n.toLowerCase()} that the clause sets, as a calendar date.`
        : p.t === 'money' ? `The amount for ${n.toLowerCase()} that the clause states, with its currency.`
        : (p.t === 'pick' || p.t === 'multi') ? `Which of the options best describes ${n.toLowerCase()} in the clause.`
        : `What the clause says about ${n.toLowerCase()}, in one short line.`;
      draw('.mc-q2');
    }
  });
  document.addEventListener('mousedown', function off(e) { if (!document.body.contains(bg)) return document.removeEventListener('mousedown', off, true);
    if (!e.target.closest('.obs-ptm, [data-k="tm"]')) tmOff(); }, true);
  draw(isNew ? '.acx-nm' : '.mc-q2');
}

/* Intake Properties (4 Dec): the details every request carries, on the same page and dialog as Obligation Properties */
const INP_SEED = () => [
  { id: 'rtype', name: 'Request type', t: 'pick', locked: true, q: 'What the requester needs from Legal.', opts: obsPropOpts(typeof MX_REQ_TYPES !== 'undefined' ? MX_REQ_TYPES : ['Contract review', 'New contract', 'Legal question', 'Signature']) },
  { id: 'rpri', name: 'Priority', t: 'pick', locked: true, q: 'How soon the request needs an answer.', opts: obsPropOpts(['Standard', 'Urgent']) },
  { id: 'rdue', name: 'Needed by', t: 'date', locked: true, q: 'The date the requester needs the work done.' },
  { id: 'rcp', name: 'Counterparty', t: 'text', locked: true, q: 'The other party to the contract, by its legal name.' },
  { id: 'rval', name: 'Contract value', t: 'money', locked: true, q: 'The total value of the contract, with its currency.' },
  { id: 'rbu', name: 'Business unit', t: 'pick', locked: true, q: 'The team the request comes from.', opts: obsPropOpts(['Sales', 'Procurement', 'Finance', 'HR', 'Marketing']) },
];
const inpProps = () => { const d = mxData(); if (!d.intakeProps) { d.intakeProps = INP_SEED(); save(); } return d.intakeProps; };

/* New Property (4 Dec): the review tables' Add columns builder, so several properties can be added at once.
   The list on the left (with New property), the one picked on the right, and Add N properties. */
function obsPropBld(done) {
  const { TYPES, TORD, tLab, ic, OPC, RTM_L } = KIT();
  const E = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
  const WAI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg>';
  const blank = () => ({ id: 'pp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: '', t: 'text', q: '', opts: [], locked: false });
  const items = [blank()]; let sel = 0;
  const ready = () => items.filter(x => x.name.trim());
  const bg = document.createElement('div'); bg.className = 'acx-bg';
  const el = document.createElement('div'); el.className = 'acx bld obs-pdlg'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Add properties');
  bg.append(el); RTM_L.append(bg);
  const tmOff = () => document.querySelector('.obs-ptm')?.remove();
  const close = () => { tmOff(); bg.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (document.querySelector('.obs-ptm')) tmOff(); else close(); } };
  document.addEventListener('keydown', onKey, true);
  bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
  const optsH = (c) => (c.t !== 'pick' && c.t !== 'multi') ? '' : `<div class="acx-obox"><div class="acx-oh">Options<em>${c.opts.length}</em></div><div class="acx-ops">${c.opts.map((o, i) =>
    `<div class="acx-op"><button type="button" class="acx-sq q-${o.c}" data-k="opc" data-i="${i}" aria-label="Change colour" data-tip="Change Colour"></button><input class="acx-oi" data-i="${i}" value="${E(o.v)}" placeholder="Option name" aria-label="Option ${i + 1}" spellcheck="false"><button type="button" class="acx-ox" data-k="opx" data-i="${i}" aria-label="Remove option">${ic.x}</button></div>`).join('')}</div><button type="button" class="acx-oadd" data-k="opadd">${ic.plus}Add option</button></div>`;
  const foot = () => { const k = ready().length, b = el.querySelector('[data-k="commit"]'); if (!b) return; b.classList.toggle('off', !k); b.textContent = k > 1 ? `Add ${k} properties` : 'Add property'; };
  const draw = (focus) => {
    const c = items[sel];
    const list = items.map((x, i) => `<div class="bl-it${i === sel ? ' sel' : ''}"><button type="button" class="bl-b" data-k="pick" data-i="${i}"><span class="acx-ti">${TYPES[x.t] ? TYPES[x.t][1] : ''}</span><span class="t${x.name.trim() ? '' : ' mu'}">${E(x.name.trim() || 'Untitled property')}</span></button><button type="button" class="bl-x" data-k="rm" data-i="${i}" aria-label="Remove" data-tip="Remove">${ic.x}</button></div>`).join('');
    el.innerHTML = `<div class="acx-h"><b>Add properties</b><span class="sp"></span><button class="acx-ib" data-k="close" aria-label="Close">${ic.x}</button></div>
    <div class="bl-g"><aside class="bl-l"><div class="bl-lh">Properties<em>${items.length}</em></div><div class="bl-list">${list}<button type="button" class="bl-new" data-k="new">${ic.plus}New property</button></div></aside>
    <section class="bl-rw"><div class="bl-r">${c ? `<input class="acx-nm" value="${E(c.name)}" placeholder="Property name" aria-label="Property name" spellcheck="false"><div class="acx-at"><button type="button" class="acx-tp" data-k="tm" aria-haspopup="listbox" aria-label="Type">${TYPES[c.t][1]}<span>${tLab(c.t)}</span>${CH}</button></div>${optsH(c)}<div class="acx-pb2"><textarea class="mc-q2" placeholder="Describe what Clavia records for this property. For example: the notice period in days." aria-label="What Clavia records">${E(c.q)}</textarea><button type="button" class="acx-wai" data-k="write">${WAI}Write with AI</button></div>`
      : `<div class="bl-empty"><p>Name the property, pick its type and say what Clavia records.</p><button type="button" class="rv-btn bd" data-k="new">${ic.plus}New property</button></div>`}</div></section></div>
    <div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-k="close">Cancel</button><button type="button" class="rv-btn dark" data-k="commit">Add property</button></div>`;
    foot(); (focus ? el.querySelector(focus) : null)?.focus();
  };
  const relabel = () => { const t = el.querySelector(`.bl-it:nth-child(${sel + 1}) .t`); if (t) { const n = items[sel].name.trim(); t.textContent = n || 'Untitled property'; t.classList.toggle('mu', !n); } };
  el.addEventListener('input', (e) => { const t = e.target, c = items[sel]; if (!c) return;
    if (t.classList.contains('acx-nm')) { c.name = t.value; relabel(); foot(); }
    else if (t.classList.contains('acx-oi')) c.opts[+t.dataset.i].v = t.value;
    else if (t.classList.contains('mc-q2')) c.q = t.value; });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k, c = items[sel];
    if (k === 'close') return close();
    if (k === 'commit') { const out = ready().map(x => ({ ...x, name: x.name.trim(), opts: x.opts.filter(o => o.v.trim()) }));
      if (!out.length) { const n = el.querySelector('.acx-nm'); n?.focus(); return; } close(); done(out); return; }
    if (k === 'new') { items.push(blank()); sel = items.length - 1; draw('.acx-nm'); return; }
    if (k === 'pick') { sel = +b.dataset.i; draw('.acx-nm'); return; }
    if (k === 'rm') { const i = +b.dataset.i; items.splice(i, 1); sel = Math.min(sel >= i && sel > 0 ? sel - 1 : sel, items.length - 1); draw(); return; }
    if (!c) return;
    if (k === 'tm') {
      if (document.querySelector('.obs-ptm')) return tmOff();
      const m = document.createElement('div'); m.className = 'cf2-tm mc-tm obs-ptm'; m.setAttribute('role', 'listbox');
      m.innerHTML = TORD.map(t => `<button type="button" role="option" class="${c.t === t ? 'cur' : ''}" data-tv="${t}">${TYPES[t][1]}<span>${tLab(t)}</span>${c.t === t ? ic.check : ''}</button>`).join('');
      RTM_L.append(m);
      const a = b.getBoundingClientRect(); m.style.position = 'fixed'; m.style.zIndex = '80'; m.style.width = Math.max(a.width, 200) + 'px'; m.style.left = a.left + 'px';
      let top = a.bottom + 6; if (top + m.offsetHeight > innerHeight - 12) top = Math.max(12, a.top - m.offsetHeight - 6); m.style.top = top + 'px';
      m.addEventListener('click', (ev) => { const o = ev.target.closest('[data-tv]'); if (!o) return; c.t = o.dataset.tv;
        if ((c.t === 'pick' || c.t === 'multi') && !c.opts.length) c.opts = obsPropOpts(['', '']);
        tmOff(); draw((c.t === 'pick' || c.t === 'multi') ? '.acx-oi' : null); });
      return;
    }
    if (k === 'opc') { const o = c.opts[+b.dataset.i]; o.c = OPC[(OPC.indexOf(o.c) + 1) % OPC.length]; b.className = 'acx-sq q-' + o.c; return; }
    if (k === 'opx') { c.opts.splice(+b.dataset.i, 1); draw(); return; }
    if (k === 'opadd') { c.opts.push({ v: '', c: OPC[(c.opts.length + 1) % OPC.length] }); draw('.acx-op:last-child .acx-oi'); return; }
    if (k === 'write') { const n = (c.name || 'this property').trim().toLowerCase();
      c.q = c.t === 'date' ? `The date for ${n} that the clause sets, as a calendar date.` : c.t === 'money' ? `The amount for ${n} that the clause states, with its currency.`
        : (c.t === 'pick' || c.t === 'multi') ? `Which of the options best describes ${n} in the clause.` : `What the clause says about ${n}, in one short line.`;
      draw('.mc-q2'); }
  });
  document.addEventListener('mousedown', function off(e) { if (!document.body.contains(bg)) return document.removeEventListener('mousedown', off, true);
    if (!e.target.closest('.obs-ptm, [data-k="tm"]')) tmOff(); }, true);
  draw('.acx-nm');
}

function obsPropsPage() {
  const D = obsData(), props = obsProps();
  const used = (k) => D.rules.filter(r => !r.draft && (r.rec || []).includes(k)).length;
  const live = () => D.rules.filter(r => !r.draft).length;
  const usedIn = (k) => (k === 'type' || k === 'risk') ? 'all' : used(k);   /* every rule sets a type and a priority */
  return propsPage({ key: 'obp', title: 'Obligation Properties', props, rulesCol: { label: 'Rules', of: used }, usedIn, live,
    onEdit: (x) => { const r = OBS_REC.find(([k]) => k === x.id); if (r && !x.locked) { r[1] = x.name; r[2] = x.q; } },
    onAdd: () => obsProps(),
    onDelete: (x) => { const ri = OBS_REC.findIndex(([k]) => k === x.id); const rr = ri >= 0 ? OBS_REC.splice(ri, 1)[0] : null; return () => { if (rr) OBS_REC.splice(ri, 0, rr); }; } });
}
function inpPropsPage() { return propsPage({ key: 'inp', title: 'Intake Properties', props: inpProps() }); }

/* the shared page: Property (with a lock on a default), Type, Options, then a count where the module has one */
const OBS_PROPS_V2 = true;   // 4 Dec: Property · Type · Description · Used In · Added By. false: Property (lock) · Type · Options · Rules
function propsPage({ key, title, props, rulesCol, usedIn, live, onEdit, onAdd, onDelete }) {
  const { TYPES, tLab } = KIT();
  const typeCell = (x) => h('span', { class: 'obs-ptype' }, h('span', { class: 'obs-ptype-ic', html: TYPES[x.t] ? TYPES[x.t][1] : '' }), tLab(x.t));
  const valCell = (x) => { const v = obsPropVals(x); if (v !== null) return st2Faint(v);
    const vs = x.opts.map(o => o.v); return vs.length ? h('span', { class: 'obs-pvals' }, vs.slice(0, 3).join(', '), vs.length > 3 ? h('i', { class: 'obs-more-n' }, '+' + (vs.length - 3)) : null) : st2Faint('No options'); };
  const edit = (x) => obsPropDlg(x, (p) => { Object.assign(x, p); onEdit?.(x); save(); st2Paint?.(); pbToast(`${x.name} updated`); });
  const add = () => obsPropBld((ps) => { ps.forEach(p => { p.by ||= USER.name; }); props.push(...ps); onAdd?.(); save(); MX.flash = ps[0].id; st2Paint?.(); pbToast(ps.length > 1 ? `${ps.length} properties added` : `${ps[0].name} added`); });
  return st2List({ key, title, label: title, noun: 'Property', items: () => props,
    cta: mxCta('New Property', add), open: edit,
    view: { all: 'All properties', tabs: [{ k: 'def', label: 'Default' }, { k: 'own', label: 'Added' }], of: (x) => x.locked ? 'def' : 'own' },
    cols: OBS_PROPS_V2 ? [
      { key: 'name', label: 'Property', track: 'minmax(170px, 1fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 't', label: 'Type', track: 'minmax(130px, .75fr)', cell: typeCell, v: (x) => tLab(x.t) },
      { key: 'q', label: 'Description', track: 'minmax(260px, 2.2fr)', cell: (x) => x.q ? h('span', { class: 'obs-pq' }, x.q.replace(/\.$/, '')) : st2Faint('No description'), v: (x) => x.q || '' },
      ...(usedIn ? [{ key: 'used', label: 'Used In', track: 'minmax(96px, .6fr)', cell: (x) => { const u = usedIn(x.id);
        return u === 'all' ? 'All rules' : u ? mxPlural(u, 'rule') : st2Faint('No rules'); }, v: (x) => { const u = usedIn(x.id); return u === 'all' ? 1e6 : u; } }] : []),
      { key: 'by', label: 'Added By', track: 'minmax(150px, .8fr)', cell: (x) => x.locked ? st2Faint('Default') : h('span', { class: 'obs-who' }, obFace(x.by || USER.name, 'pb-av obs-av'), x.by || USER.name), v: (x) => x.locked ? '' : (x.by || USER.name) },
    ] : [
      { key: 'name', label: 'Property', track: 'minmax(190px, 1.2fr)', cell: (x) => [h('span', { class: 'pb-row-name' }, x.name),
        x.locked ? h('span', { class: 'obs-plk', 'data-tip': 'Default Property', 'aria-label': 'Default property', html: OBS_PROP_LOCK }) : null], v: (x) => x.name },
      { key: 't', label: 'Type', track: 'minmax(130px, .8fr)', cell: typeCell, v: (x) => tLab(x.t) },
      { key: 'vals', label: 'Options', track: 'minmax(220px, 1.6fr)', cell: valCell, v: (x) => (x.opts || []).map(o => o.v).join(' ') },
      ...(rulesCol ? [{ key: 'rules', label: rulesCol.label, num: true, track: 'minmax(64px, .4fr)', cell: (x) => String(rulesCol.of(x.id)), v: (x) => rulesCol.of(x.id) }] : []),
    ],
    menu: (x) => [
      { label: 'Edit', icon: 'rename', run: () => edit(x) },
      ...(x.locked ? [] : [{ rule: true }, { label: 'Delete', icon: 'trash', danger: true, run: () => {
        const i = props.indexOf(x); props.splice(i, 1); const back = onDelete?.(x); save(); st2Paint?.();
        pbToast(`${x.name} deleted`, { label: 'Undo', run: () => { props.splice(i, 0, x); back?.(); save(); st2Paint?.(); } }); } }]),
    ] });
}

/* one type: a short form, a setting a row, then the rules that use it */
function obsTypePage(id) {
  const t = decodeURIComponent(id);
  if (!OB_TYPES.includes(t)) return obsTypesPage();
  const T = obsType(t), D = obsData();
  const again = () => obsGo('ob-types/' + encodeURIComponent(t));
  const set = (k, v) => { T[k] = v; save(); pbToast(`${t} updated`); again(); };
  const who = (k) => { const b = h('button', { class: 'mx-atty ob-owner obs-pick' + (T[k] ? '' : ' is-none'), type: 'button', 'aria-expanded': 'false',
    onclick: (e) => { e.stopPropagation(); obPeoplePick(b, T[k], (n) => set(k, n)); } },
    ...(T[k] ? [obFace(T[k]), h('span', { class: 'pb-owner-n' }, T[k])] : [h('span', { class: 'mx-fpop-none pb-av ob-none-av' }), h('span', { class: 'mx-atty-t' }, 'Nobody')]));
    return b; };
  const pick = (k, opts, say = (v) => v) => rrBtn(say(T[k]), (a) => menu(a, opts.map(([v, l]) => ({ label: l, tick: v === T[k], run: () => set(k, v) }))));
  const sw = st2Sw(T, 'evidence', 'Evidence required'); sw.addEventListener('click', () => { save(); pbToast(`${t} updated`); });
  const rules = D.rules.filter(r => r.type === t && !r.draft);
  return h('div', { class: 'pb mx st2-form obs-tpage' },
    h('button', { class: 'mx-back', type: 'button', onclick: () => obsGo('ob-types') }, h('span', { class: 'mx-back-ar', html: PB_SVG.chev }), 'Obligation types'),
    h('header', { class: 'lib-head pb-head' }, h('h1', { class: 'view-title obs-th' }, h('span', { class: 'obs-th-ic', html: MI(OB_TYPE_IC[t]) }), t)),
    h('div', { class: 'st2-rows' }, ...[
      ['Default Assignee', who('owner'), 'Who each new find goes to: a person or a team.'],
      ['Backup User', who('backup'), 'When the assignee is away or has left.'],
      ['Risk', pick('risk', Object.entries(OB_RISK).map(([k, r]) => [k, r.label]), (v) => OB_RISK[v].label)],
      ['Reminders', pick('remind', OBS_REMIND.map(v => [v, v])), 'Sent to the owner before each due date.'],
      ['When late', pick('esc', OBS_ESC.map(v => [v, v]))],
      ['Sign-off before Met', pick('sign', Object.entries(OBS_SIGN), (v) => OBS_SIGN[v] + (v !== 'none' && T.signer ? ` · ${T.signer}` : ''))],
      ['Evidence to mark Met', h('span', { class: 'obs-swrow' }, sw, h('span', {}, 'Required'))],
    ].map(([label, control, hint]) => h('div', { class: 'st2-row' },
      h('div', { class: 'st2-row-l' }, h('span', { class: 'st2-row-n' }, label), hint ? h('span', { class: 'st2-row-s' }, hint) : null),
      h('div', { class: 'st2-row-c' }, control)))),
    h('section', { class: 'obs-trules' },
      h('div', { class: 'rr-sec-h' }, 'Rules that find this type', h('span', { class: 'obs-n' }, String(rules.length))),
      rules.length ? h('div', { class: 'obs-finds' }, ...rules.map(r => h('button', { class: 'obs-find', type: 'button', onclick: () => obsGo('ob-rules/' + r.id) },
        h('span', { class: 'obs-find-t' + (r.on ? '' : ' is-off') }, r.name), h('span', { class: 'obs-find-s' }, obsSay(r.cond)))))
        : h('p', { class: 'st2-faint' }, 'No rule finds this type yet.')));
}

/* ── into Settings: the Obligations group, its two pages and their sub-pages ── */
if (OBS_ON && typeof ST2_NAV !== 'undefined') {
  ST2_IC.obl = '<rect x="5.5" y="4.5" width="13" height="16" rx="2.2"/><path d="M9.5 4.5V3.5h5v1"/><path d="m9 13 2.2 2.2 4-4.2"/>';
  ST2_IC.oprop = '<path d="M9 6.5h10.5M9 12h10.5M9 17.5h10.5"/><path d="M4.75 6.5h.01M4.75 12h.01M4.75 17.5h.01" stroke-width="2.2"/>';   /* a plain list (4 Dec: the dot above the lines looked off) */
  /* after Review Tables, or before Integrations when the short nav has no Review Tables (4 Dec) */
  const rt = ST2_NAV.findIndex(g => g.group === 'Review Tables'), ig = ST2_NAV.findIndex(g => g.group === 'Integrations');
  const at = rt >= 0 ? rt + 1 : ig >= 0 ? ig : ST2_NAV.length;
  ST2_NAV.splice(at, 0, { group: 'Obligations', items: [['ob-rules', 'Obligation Rules', 'obl'], ['ob-props', 'Obligation Properties', 'oprop'], ...(OBS_TYPES_ON ? [['ob-types', 'Obligation types', 'types']] : [])] });
  /* Intake Properties (4 Dec), under Routing rules */
  const intake = ST2_NAV.find(g => g.group === 'Intake');
  if (intake) { const ri = intake.items.findIndex(([k]) => k === 'rules'); intake.items.splice(ri >= 0 ? ri + 1 : intake.items.length, 0, ['in-props', 'Intake Properties', 'oprop']); }
  ST2_PAGES['in-props'] = inpPropsPage;
  Object.assign(ST2_PAGES, { 'ob-rules': obsRulesPage, 'ob-props': obsPropsPage, ...(OBS_TYPES_ON ? { 'ob-types': obsTypesPage } : {}) });
  (window.ST2_SUB ||= {})['ob-rules'] = obsRulePage;
  if (OBS_TYPES_ON) ST2_SUB['ob-types'] = obsTypePage;
}
