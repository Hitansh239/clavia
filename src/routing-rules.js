/* ── Routing, enterprise grade (23 Nov) ───────────────────────────
   One engine, two ways to write it down:
     Rules  the simple, form-based way: an ordered list, each rule "when
            all (or any) of these are true, do these things", with groups,
            operators, several actions, and stop or keep checking. The last
            rule, Everything else, catches what no rule does.
     Flow   the whole routing as one decision tree on a canvas: split by a
            field, check yes or no, then act. Every path ends in an action.
   Only one is in use at a time. Both share the same conditions, the same
   actions and the same test: pick a real request and see where it goes,
   condition by condition. Each rule says how many of the last 30 days'
   requests it took, and warns when a rule above takes them first.
   The engine hands its answer to the assignment engine (routing-engine.js),
   which picks the person. RR_ON false puts the old rules back. */

const RR_ON = true;
const RR_V = 1;

/* ── what a rule can look at ── */
const RR_REGIONS = { 'Northwind Ltd': 'UK', 'Acme Corp': 'US', 'Birch Labs': 'UK', 'Harbor Retail': 'US', 'Trellis': 'EU', 'Gulf Systems': 'Middle East', 'Brightwell': 'EU', 'Kestrel': 'APAC' };
const RR_F = {
  type:     { label: 'Request type', kind: 'pick', ops: ['is', 'not'], options: () => MX_RQ_TYPES, fact: (r) => r.type },
  paper:    { label: 'Whose paper', kind: 'pick', ops: ['is'], options: () => ['Our paper', 'Their paper'],
              fact: (r) => mxRuleFacts(r).paper === 'theirs' ? 'Their paper' : 'Our paper' },
  value:    { label: 'Deal value', kind: 'num', ops: ['gt', 'lt'], fact: (r) => mxRuleFacts(r).value },
  team:     { label: 'Requester’s team', kind: 'pick', ops: ['is', 'not'], options: () => ['Sales', 'Partnerships', 'Procurement', 'Marketing', 'Finance', 'People', 'Product'], fact: (r) => r.team },
  source:   { label: 'Came in through', kind: 'pick', ops: ['is', 'not'], options: () => ['Slack', 'Teams', 'Email', 'Jira', 'ServiceNow', 'Salesforce', 'Manual'], fact: (r) => mxRuleFacts(r).source },
  where:    { label: 'Channel or mailbox', kind: 'text', ops: ['has', 'nothas'], fact: (r) => mxRuleFacts(r).where },
  text:     { label: 'The request', kind: 'text', ops: ['has', 'nothas'], fact: (r) => mxRuleFacts(r).text },
  cp:       { label: 'Counterparty', kind: 'text', ops: ['has', 'new'], fact: (r) => (r.counterparty || '').toLowerCase(),
              isNew: (r) => !!r.counterparty && !mxIntake().some(o => o !== r && o.counterparty === r.counterparty && o.created < r.created) },
  region:   { label: 'Counterparty region', kind: 'pick', ops: ['is', 'not'], options: () => ['UK', 'EU', 'US', 'APAC', 'Middle East'], fact: (r) => RR_REGIONS[r.counterparty] || 'UK' },
  priority: { label: 'Priority', kind: 'pick', ops: ['is'], options: () => ['Urgent', 'Standard'], fact: (r) => r.priority === 'urgent' || /urgent|asap|today/i.test(r.title || '') ? 'Urgent' : 'Standard' },
  /* read from the documents by Clavia, not typed by the requester */
  pdata:    { label: 'Involves personal data', kind: 'bool', ai: true, ops: ['yes', 'no'], fact: (r) => /privacy|dpa|personal data|gdpr|data processing/i.test(`${r.title} ${r.detail} ${r.type}`) },
  uncapped: { label: 'Asks for uncapped liability', kind: 'bool', ai: true, ops: ['yes', 'no'], fact: (r) => /uncapped|unlimited liab|no cap/i.test(`${r.title} ${r.detail}`) },
  law:      { label: 'Governing law isn’t ours', kind: 'bool', ai: true, ops: ['yes', 'no'], fact: (r) => mxRuleFacts(r).paper === 'theirs' && (RR_REGIONS[r.counterparty] || 'UK') !== 'UK' },
};
const RR_OP = { is: 'is', not: 'is not', gt: 'is over', lt: 'is under', has: 'contains', nothas: 'doesn’t contain', new: 'is one we haven’t worked with', yes: 'Yes', no: 'No' };
const rrMoney = (n) => '£' + Number(n || 0).toLocaleString('en-GB');

/* ── what a rule can do ── */
const RR_A = {
  assign:   { label: 'Assign to' },
  handle:   { label: 'Handled by' },
  due:      { label: 'Due in' },
  priority: { label: 'Set priority' },
  follow:   { label: 'Add followers' },
  notify:   { label: 'Post in' },
  approval: { label: 'Needs approval from' },
  playbook: { label: 'Review against' },
};
const RR_NOTIFY = ['#legal-deals in Slack', '#ask-legal in Slack', 'Legal › Ask Legal in Teams', 'legal-ops@lumen.io'];

/* ── the data, seeded once from the old rules ── */
function rrData() {
  const d = mxData();
  if (d.rr && d.rrV === RR_V) return d.rr;
  const ago = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const c = (f, o, v) => ({ f, o, v });
  const all = (...items) => ({ op: 'all', items });
  d.rr = {
    use: 'rules',
    rules: [
      { id: 'nda-ours', name: 'NDAs on our paper', on: true, stop: true, cond: all(c('type', 'is', ['NDA']), c('paper', 'is', ['Our paper'])),
        acts: [{ k: 'handle', v: 'clavia' }, { k: 'due', v: 2 }], by: 'Marcus Lee', updated: ago(40) },
      { id: 'large', name: 'Large deals', on: true, stop: true, cond: all(c('type', 'is', ['Contract review', 'Privacy']), c('value', 'gt', 250000)),
        acts: [{ k: 'assign', person: 'Grace Coleman' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }, { k: 'notify', v: '#legal-deals in Slack' }], by: 'Roger Bennett', updated: ago(12) },
      { id: 'uncapped', name: 'Uncapped liability', on: true, stop: false, cond: all(c('uncapped', 'yes')),
        acts: [{ k: 'approval', person: 'Roger Bennett' }, { k: 'priority', v: 'Urgent' }], by: 'Roger Bennett', updated: ago(9) },
      { id: 'privacy', name: 'Privacy', on: true, stop: true, cond: { op: 'any', items: [c('type', 'is', ['Privacy']), c('pdata', 'yes')] },
        acts: [{ k: 'assign', team: 'privacy' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }, { k: 'playbook', v: 'dpa' }], by: 'Aisha Rahman', updated: ago(20) },
      { id: 'orders', name: 'Order forms', on: true, stop: true, cond: all(c('type', 'is', ['Drafting']), c('text', 'has', ['order form'])),
        acts: [{ k: 'assign', team: 'quick' }, { k: 'handle', v: 'first' }, { k: 'due', v: 2 }], by: 'Marcus Lee', updated: ago(31) },
      { id: 'deal-desk', name: 'Deal desk', on: true, stop: true, cond: all(c('source', 'is', ['Salesforce']), c('type', 'is', ['Drafting', 'Contract review'])),
        acts: [{ k: 'assign', team: 'commercial' }, { k: 'handle', v: 'first' }, { k: 'due', v: 2 }, { k: 'follow', people: ['Matt Rivera'] }], by: 'Marcus Lee', updated: ago(26) },
      { id: 'their-paper', name: 'Third-party paper', on: true, stop: true, cond: all(c('paper', 'is', ['Their paper']), c('type', 'is', ['Contract review'])),
        acts: [{ k: 'assign', team: 'commercial' }, { k: 'handle', v: 'first' }, { k: 'due', v: 5 }, { k: 'playbook', v: 'saas' }], by: 'Grace Coleman', updated: ago(15) },
      { id: 'marketing', name: 'Marketing questions', on: true, stop: true, cond: all(c('team', 'is', ['Marketing'])),
        acts: [{ k: 'assign', team: 'commercial' }, { k: 'handle', v: 'lawyer' }, { k: 'due', v: 4 }], by: 'Marcus Lee', updated: ago(50) },
      { id: 'people', name: 'Employment', on: false, stop: true, cond: all(c('text', 'has', ['contractor', 'employment', 'hire'])),
        acts: [{ k: 'assign', team: 'employment' }, { k: 'handle', v: 'lawyer' }, { k: 'due', v: 5 }], by: 'James Whitfield', updated: ago(70) },
      { id: 'else', name: 'Everything else', on: true, stop: true, fixed: true, cond: all(),
        acts: [{ k: 'assign' }, { k: 'handle', v: 'lawyer' }, { k: 'due', v: 4 }], by: 'Marcus Lee', updated: ago(70) },
    ],
    flow: rrFlowSeed(c, all),
  };
  d.rrV = RR_V; save();
  return d.rr;
}
function rrFlowSeed(c, all) {
  let n = 0; const id = () => 'n' + (++n);
  const act = (acts, label) => ({ id: id(), k: 'act', label, acts });
  const check = (label, cond, yes, no) => ({ id: id(), k: 'check', label, cond, yes, no });
  return { id: id(), k: 'split', label: 'Request type', f: 'type', ways: [
    { v: ['NDA'], next: check('On our paper?', all(c('paper', 'is', ['Our paper'])),
        act([{ k: 'handle', v: 'clavia' }, { k: 'due', v: 2 }], 'Clavia finishes it'),
        act([{ k: 'assign', team: 'quick' }, { k: 'handle', v: 'first' }, { k: 'due', v: 2 }], 'Quick turns')) },
    { v: ['Contract review'], next: check('Over £250,000?', all(c('value', 'gt', 250000)),
        act([{ k: 'assign', person: 'Grace Coleman' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }, { k: 'notify', v: '#legal-deals in Slack' }], 'Grace takes large deals'),
        check('On their paper?', all(c('paper', 'is', ['Their paper'])),
          act([{ k: 'assign', team: 'commercial' }, { k: 'handle', v: 'first' }, { k: 'due', v: 5 }, { k: 'playbook', v: 'saas' }], 'Commercial, five days'),
          act([{ k: 'assign', team: 'commercial' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }], 'Commercial, three days'))) },
    { v: ['Privacy'], next: act([{ k: 'assign', team: 'privacy' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }, { k: 'playbook', v: 'dpa' }], 'Privacy team') },
    { v: ['Drafting'], next: check('An order form?', all(c('text', 'has', ['order form'])),
        act([{ k: 'assign', team: 'quick' }, { k: 'handle', v: 'first' }, { k: 'due', v: 2 }], 'Quick turns'),
        act([{ k: 'assign', team: 'commercial' }, { k: 'handle', v: 'first' }, { k: 'due', v: 4 }], 'Commercial drafts it')) },
  ], else: act([{ k: 'assign' }, { k: 'handle', v: 'lawyer' }, { k: 'due', v: 4 }], 'Whoever has the most room') };
}

/* ── testing a request ── */
function rrTest(c, r) {
  const F = RR_F[c.f]; if (!F) return false;
  if (F.kind === 'bool') return !!F.fact(r) === (c.o === 'yes');
  if (c.o === 'new') return F.isNew(r);
  const x = F.fact(r);
  if (F.kind === 'num') return c.o === 'gt' ? x > +c.v : x < +c.v;
  if (F.kind === 'text') { const hit = (c.v || []).some(w => String(x || '').includes(String(w).toLowerCase())); return c.o === 'has' ? hit : !hit; }
  const hit = (c.v || []).includes(x); return c.o === 'not' ? !hit : hit;
}
function rrFits(g, r) {
  if (!g.items?.length) return true;
  const each = g.items.map(i => i.items ? rrFits(i, r) : rrTest(i, r));
  return g.op === 'any' ? each.some(Boolean) : each.every(Boolean);
}

/* ── saying it ── */
function rrSayCond(c) {
  const F = RR_F[c.f]; if (!F) return '';
  if (F.kind === 'bool') return c.o === 'yes' ? F.label.toLowerCase() : `not ${F.label.toLowerCase()}`;
  if (c.o === 'new') return `the counterparty is one we haven’t worked with`;
  const v = F.kind === 'num' ? rrMoney(c.v) : F.kind === 'text' ? (c.v || []).map(w => `“${w}”`).join(' or ') : (c.v || []).join(' or ');
  return `${F.label.toLowerCase()} ${RR_OP[c.o]} ${v || '…'}`;
}
function rrSayGroup(g, top = true) {
  if (!g.items?.length) return top ? 'Every request' : '';
  const s = g.items.map(i => i.items ? `(${rrSayGroup(i, false)})` : rrSayCond(i)).join(g.op === 'any' ? ' or ' : ' and ');
  return top ? s[0].toUpperCase() + s.slice(1) : s;
}
function rrSayAct(a) {
  const team = a.team && rxData().teams.find(t => t.id === a.team);
  switch (a.k) {
    case 'assign': return team ? `${team.name} team, ${RX_METHOD[team.method]}` : a.person || 'Whoever has the most room';
    case 'handle': return MX_RULE_HANDLING[a.v]?.label || '';
    case 'due': return `Due in ${mxPlural(a.v, 'working day')}`;
    case 'priority': return `${a.v} priority`;
    case 'follow': return `Followed by ${(a.people || []).map(p => p.split(' ')[0]).join(', ') || '…'}`;
    case 'notify': return `Post in ${a.v || '…'}`;
    case 'approval': return `Approval from ${a.person ? a.person.split(' ')[0] : '…'}`;
    case 'playbook': return `Review against ${pbFind(a.v)?.name || 'a playbook'}`;
  }
  return '';
}
const rrSayActs = (acts) => acts.map(rrSayAct).filter(Boolean).join(' · ');

/* ── where a request goes: the rules in order, or the flow ── */
function rrRoute(r) {
  const D = rrData();
  if (D.use === 'flow') { const p = rrFlowPath(r); return p.leaf ? { acts: p.leaf.acts, path: p.ids, name: `Flow: ${p.leaf.label}`, say: rrFlowSay(p.leaf) } : null; }
  const acts = []; const hit = [];
  for (const rule of D.rules) {
    if (!rule.on || !rrFits(rule.cond, r)) continue;
    hit.push(rule);
    for (const a of rule.acts) if (!acts.some(x => x.k === a.k)) acts.push(a);
    if (rule.stop) break;
  }
  if (!hit.length) return null;
  return { acts, rules: hit, name: hit.map(x => x.name).join(', then '), say: hit.map(x => rrSayGroup(x.cond)).join('; ') };
}
/* the way a request takes through the flow: the nodes it passes, and the edges (parent>child) */
function rrFlowPath(r) {
  const ids = [], edges = []; let node = rrData().flow, leaf = null;
  while (node) {
    ids.push(node.id);
    if (node.k === 'act') { leaf = node; break; }
    let next;
    if (node.k === 'check') next = rrFits(node.cond, r) ? node.yes : node.no;
    else { const w = node.ways.find(w => w.v.includes(RR_F[node.f].fact(r))); next = w ? w.next : node.else; }
    if (next) edges.push(node.id + '>' + next.id);
    node = next;
  }
  return { ids, edges, leaf };
}
function rrFlowSay(leaf) {
  const D = rrData(), trail = [];
  const walk = (node, said) => {
    if (!node) return false;
    if (node === leaf) { trail.push(...said); return true; }
    if (node.k === 'check') return walk(node.yes, [...said, rrSayGroup(node.cond)]) || walk(node.no, [...said, `not ${rrSayGroup(node.cond).toLowerCase()}`]);
    if (node.k === 'split') return node.ways.some(w => walk(w.next, [...said, `${RR_F[node.f].label.toLowerCase()} is ${w.v.join(' or ')}`])) || walk(node.else, [...said, `${RR_F[node.f].label.toLowerCase()} is something else`]);
    return false;
  };
  walk(D.flow, []);
  const s = trail.join(', ');
  return s ? s[0].toUpperCase() + s.slice(1) : 'Every request';
}
/* what the older code reads: one rule-shaped answer */
function rrAsRule(res) {
  if (!res) return null;
  const a = (k) => res.acts.find(x => x.k === k);
  return { id: 'rr', name: res.name, on: true, when: [], say: res.say, acts: res.acts,
    team: a('assign')?.team || null, assign: a('assign')?.person || null, handle: a('handle')?.v || 'first', dueIn: a('due')?.v || 3 };
}

/* how many of the last 30 days' requests each rule took, and which a rule above took first */
function rrStats() {
  const D = rrData(), since = Date.now() - 30 * 864e5;
  const recent = mxIntake().filter(r => new Date(r.created || 0) >= since || true);
  const out = Object.fromEntries(D.rules.map(x => [x.id, { took: [], fits: 0, firstBy: {} }]));
  for (const r of recent) {
    let stopped = null;
    for (const rule of D.rules) {
      if (!rule.on || !rrFits(rule.cond, r)) continue;
      out[rule.id].fits++;
      if (stopped) { out[rule.id].firstBy[stopped.name] = (out[rule.id].firstBy[stopped.name] || 0) + 1; continue; }
      out[rule.id].took.push(r.id);
      if (rule.stop) stopped = rule;
    }
  }
  return out;
}

/* ── shared controls: a condition row, a group, an action row ── */
const RR_CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
const RR_X = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>';
const rrBtn = (content, run, cls = '') => h('button', { class: 'rr-sel ' + cls, type: 'button', onclick: (e) => { e.stopPropagation(); run(e.currentTarget); } },
  h('span', { class: 'rr-sel-t' }, ...[].concat(content)), h('span', { class: 'rr-sel-c', html: RR_CHEV }));
const rrAi = () => h('span', { class: 'rr-ai', 'data-tip': 'Clavia reads this from the documents' }, quillEl('static', { cls: 'rr-ai-q' }));

/* several values at once: ticks that stay open until you click away */
function rrMulti(anchor, options, chosen, done) {
  if (openMenu?.dataset.for === 'rr-multi') closeMenu();
  closeMenu();
  const set = new Set(chosen);
  const el = h('div', { class: 'menu rr-multi', 'data-for': 'rr-multi', role: 'listbox' },
    ...options.map(o => { const b = h('button', { class: 'menu-item rr-multi-i', type: 'button', role: 'option', 'aria-selected': String(set.has(o)),
      onclick: () => { set.has(o) ? set.delete(o) : set.add(o); b.setAttribute('aria-selected', String(set.has(o))); done([...set]); } },
      h('span', { class: 'rr-box', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3.8 8.3 2.7 2.7 5.7-5.9"/></svg>' }),
      h('span', { class: 'menu-label' }, o)); return b; }));
  el.addEventListener('click', (e) => e.stopPropagation());
  document.body.append(el); openMenu = el;
  const r = anchor.getBoundingClientRect();
  el.style.top = (r.bottom + 6) + 'px'; el.style.left = r.left + 'px'; el.style.minWidth = Math.max(200, r.width) + 'px';
  el.classList.add('opening');
}

/* FF: the fields a condition can look at; Routing's by default, Obligation setup passes its own (1 Dec) */
function rrCondRow(c, onChange, onRemove, FF = RR_F) {
  const F = FF[c.f];
  const field = rrBtn([F.ai ? rrAi() : null, F.label], (a) => menu(a, Object.entries(FF).map(([k, X]) => ({ label: X.label + (X.ai ? ' · read by Clavia' : ''), tick: k === c.f,
    run: () => { if (k === c.f) return; c.f = k; c.o = X.ops[0]; c.v = X.kind === 'num' ? 250000 : []; onChange(true); } }))), 'rr-f');
  const op = rrBtn(RR_OP[c.o], (a) => menu(a, F.ops.map(o => ({ label: RR_OP[o], tick: o === c.o, run: () => { c.o = o; onChange(true); } }))), 'rr-o');
  let val = null;
  if (F.kind === 'pick') val = rrBtn((c.v || []).length ? c.v.join(', ') : h('span', { class: 'rr-ph' }, 'Choose…'), (a) => rrMulti(a, F.options(), c.v || [], (v) => { c.v = v; a.querySelector('.rr-sel-t').replaceChildren(v.length ? v.join(', ') : h('span', { class: 'rr-ph' }, 'Choose…')); onChange(false); }), 'rr-v');
  else if (F.kind === 'num') val = h('label', { class: 'rr-num' }, h('span', {}, '£'), h('input', { class: 'rr-in', inputmode: 'numeric', value: Number(c.v || 0).toLocaleString('en-GB'),
    oninput: (e) => { c.v = +e.target.value.replace(/[^0-9]/g, '') || 0; onChange(false); }, onblur: (e) => { e.target.value = Number(c.v || 0).toLocaleString('en-GB'); } }));
  else if (F.kind === 'text' && c.o !== 'new') val = h('input', { class: 'rr-in rr-v', placeholder: 'Words, separated by commas', value: (c.v || []).join(', '),
    oninput: (e) => { c.v = e.target.value.split(',').map(x => x.trim()).filter(Boolean); onChange(false); } });
  return h('div', { class: 'rr-cond' }, field, op, val || h('span', { class: 'rr-v' }),
    h('button', { class: 'rr-x', type: 'button', 'aria-label': 'Remove condition', 'data-tip': 'Remove', html: RR_X, onclick: onRemove }));
}
/* a group: all or any of its conditions, and groups one level in */
function rrGroup(g, onChange, depth = 0, onRemove = null, FF = RR_F, none = 'No conditions: every request fits.') {
  const box = h('div', { class: 'rr-group' + (depth ? ' is-inner' : '') });
  const paint = () => {
    const joinBtn = (i) => i === 0 ? h('span', { class: 'rr-join is-first' }, depth ? 'Where' : 'When')
      : h('button', { class: 'rr-join', type: 'button', 'data-tip': 'Switch between and / or', onclick: () => { g.op = g.op === 'all' ? 'any' : 'all'; paint(); onChange(); } }, g.op === 'all' ? 'and' : 'or');
    box.replaceChildren(
      ...g.items.map((it, i) => h('div', { class: 'rr-line' }, joinBtn(i),
        it.items ? rrGroup(it, onChange, depth + 1, () => { g.items.splice(i, 1); paint(); onChange(); }, FF, none)
          : rrCondRow(it, (full) => { if (full) paint(); onChange(); }, () => { g.items.splice(i, 1); paint(); onChange(); }, FF))),
      h('div', { class: 'rr-adds' },
        h('button', { class: 'rr-add', type: 'button', onclick: () => { g.items.push({ f: Object.keys(FF)[0], o: FF[Object.keys(FF)[0]].ops[0], v: [] }); paint(); onChange(); } }, '+ Condition'),
        depth === 0 ? h('button', { class: 'rr-add', type: 'button', onclick: () => { g.items.push({ op: g.op === 'all' ? 'any' : 'all', items: [{ f: Object.keys(FF)[0], o: FF[Object.keys(FF)[0]].ops[0], v: [] }] }); paint(); onChange(); } }, '+ Group') : null,
        onRemove ? h('button', { class: 'rr-add is-quiet', type: 'button', onclick: onRemove }, 'Remove group') : null),
      ...(!g.items.length && depth === 0 ? [h('p', { class: 'rr-none' }, none)] : []));
  };
  paint();
  return box;
}

function rrActRow(a, onChange, onRemove) {
  const D = rxData();
  let ctl;
  if (a.k === 'assign') {
    const team = a.team && D.teams.find(t => t.id === a.team);
    ctl = rrBtn(team ? [h('span', { class: 'rx-team-mk', html: MI(ST2_IC.people) }), `${team.name} team`, h('span', { class: 'rx-faint' }, RX_METHOD[team.method])]
      : a.person ? [mxFace(a.person, 'pb-av rr-av'), a.person] : 'Whoever has the most room', (el) => menu(el, [
      ...D.teams.map(t => ({ label: `${t.name} team`, html: `<span class="rx-mi">${MI(ST2_IC.people)}</span>`, tick: a.team === t.id, run: () => { a.team = t.id; delete a.person; onChange(true); } })),
      { rule: true },
      { label: 'A person…', icon: 'person', run: () => setTimeout(() => mxPersonPicker(el, MX_LEGAL, (p) => { a.person = p.name; delete a.team; onChange(true); }), 0) },
      { label: 'Whoever has the most room', html: `<span class="rx-mi">${MI(ST2_IC.load)}</span>`, tick: !a.team && !a.person, run: () => { delete a.team; delete a.person; onChange(true); } }]));
  } else if (a.k === 'handle') ctl = rrBtn(MX_RULE_HANDLING[a.v].label, (el) => menu(el, Object.entries(MX_RULE_HANDLING).map(([k, x]) => ({ label: x.label, tick: k === a.v, run: () => { a.v = k; onChange(true); } }))));
  else if (a.k === 'due') ctl = rrBtn(mxPlural(a.v, 'working day'), (el) => menu(el, [1, 2, 3, 4, 5, 10].map(n => ({ label: mxPlural(n, 'working day'), tick: n === a.v, run: () => { a.v = n; onChange(true); } }))));
  else if (a.k === 'priority') ctl = rrBtn(a.v || 'Urgent', (el) => menu(el, ['Urgent', 'Standard'].map(v => ({ label: v, tick: v === a.v, run: () => { a.v = v; onChange(true); } }))));
  else if (a.k === 'notify') ctl = rrBtn(a.v || h('span', { class: 'rr-ph' }, 'Choose…'), (el) => menu(el, RR_NOTIFY.map(v => ({ label: v, tick: v === a.v, run: () => { a.v = v; onChange(true); } }))));
  else if (a.k === 'approval') ctl = rrBtn(a.person ? [mxFace(a.person, 'pb-av rr-av'), a.person] : h('span', { class: 'rr-ph' }, 'Choose…'), (el) => mxPersonPicker(el, MX_LEGAL, (p) => { a.person = p.name; onChange(true); }));
  else if (a.k === 'follow') ctl = rrBtn((a.people || []).length ? st2Faces(a.people) : h('span', { class: 'rr-ph' }, 'Choose…'), (el) => rrMulti(el, MX_LEGAL.map(p => p.name), a.people || [], (v) => { a.people = v; onChange(false); }));
  else if (a.k === 'playbook') ctl = rrBtn(pbFind(a.v)?.name || h('span', { class: 'rr-ph' }, 'Choose…'), (el) => menu(el, pbList().filter(p => p.status !== 'archived').map(p => ({ label: p.name, tick: p.id === a.v, run: () => { a.v = p.id; onChange(true); } }))));
  return h('div', { class: 'rr-act' }, h('span', { class: 'rr-act-l' }, RR_A[a.k].label), ctl,
    onRemove ? h('button', { class: 'rr-x', type: 'button', 'aria-label': 'Remove action', 'data-tip': 'Remove', html: RR_X, onclick: onRemove }) : h('span'));
}
function rrActs(acts, onChange) {
  const box = h('div', { class: 'rr-acts' });
  const paint = () => {
    const left = Object.keys(RR_A).filter(k => !acts.some(a => a.k === k));
    box.replaceChildren(...acts.map((a, i) => rrActRow(a, (full) => { if (full) paint(); onChange(); }, () => { acts.splice(i, 1); paint(); onChange(); })),
      left.length ? h('div', { class: 'rr-adds' }, h('button', { class: 'rr-add', type: 'button', onclick: (e) => { e.stopPropagation();
        menu(e.currentTarget, left.map(k => ({ label: RR_A[k].label, run: () => {
          acts.push({ k, ...(k === 'handle' ? { v: 'first' } : k === 'due' ? { v: 3 } : k === 'priority' ? { v: 'Urgent' } : {}) }); paint(); onChange(); } }))); } }, '+ Action')) : null);
  };
  paint();
  return box;
}

/* a request run through a rule, condition by condition */
function rrTestPanel(getCond, getActs) {
  const box = h('div', { class: 'rr-test' });
  let rid = null;
  const paint = () => {
    const r = rid && mxIntake().find(x => x.id === rid);
    const pickBtn = rrBtn(r ? [h('span', { class: 'mx-req-id' }, r.id), ' ', r.title] : h('span', { class: 'rr-ph' }, 'Choose a request…'),
      (a) => menu(a, mxIntake().slice(0, 30).map(x => ({ label: `${x.id} · ${x.title}`, tick: x.id === rid, run: () => { rid = x.id; paint(); } }))), 'rr-test-pick');
    if (!r) return box.replaceChildren(h('div', { class: 'rr-sec-h' }, 'Test with a request'), pickBtn);
    const g = getCond();
    const lines = [];
    const walk = (grp, depth) => grp.items.forEach(it => it.items ? (lines.push({ group: true, depth, ok: rrFits(it, r), op: it.op }), walk(it, depth + 1))
      : lines.push({ depth, ok: rrTest(it, r), say: rrSayCond(it), fact: rrFactSay(it, r) }));
    walk(g, 0);
    const ok = rrFits(g, r);
    box.replaceChildren(h('div', { class: 'rr-sec-h' }, 'Test with a request'), pickBtn,
      h('div', { class: 'rr-verdict', 'data-ok': String(ok) }, ok ? `${r.id} fits` : `${r.id} doesn’t fit`),
      ...lines.map(l => h('div', { class: 'rr-tl', style: `padding-left:${l.depth * 16}px` },
        h('span', { class: 'rr-tl-m', 'data-ok': String(l.ok) }, l.ok ? '✓' : '✕'),
        h('span', {}, l.group ? `${l.op === 'any' ? 'Any' : 'All'} of these` : l.say, l.fact ? h('span', { class: 'rr-tl-f' }, ` · ${l.fact}`) : null))),
      ...(ok ? [h('p', { class: 'rr-tl-then' }, rrSayActs(getActs()))] : []));
  };
  paint();
  box.repaint = paint;
  return box;
}
function rrFactSay(c, r) {
  const F = RR_F[c.f]; const x = F.fact(r);
  if (F.kind === 'bool') return x ? 'Clavia found it' : 'Clavia didn’t find it';
  if (c.o === 'new') return F.isNew(r) ? 'new' : 'worked with before';
  if (F.kind === 'num') return x ? rrMoney(x) : 'no value';
  if (F.kind === 'text') return c.f === 'text' ? '' : x || 'none';
  return x || 'none';
}

/* ── the list ── */
function rrRulesPage() {
  const D = rrData();
  const stats = rrStats();
  const st = (MX.settings.rr ||= { view: D.use });
  const repaint = () => st2Paint?.();
  const view = h('div', { class: 'rr-seg', role: 'tablist' }, ...[['rules', 'Rules'], ['flow', 'Flow']].map(([k, l]) =>
    h('button', { class: 'rr-seg-b', type: 'button', role: 'tab', 'aria-selected': String(st.view === k), onclick: () => { st.view = k; stGo('rules'); } },
      l, D.use === k ? h('span', { class: 'rr-inuse' }, 'In use') : null)));
  const useBar = st.view !== D.use ? h('div', { class: 'rr-notice' },
    h('span', {}, `Requests are routed with ${D.use === 'rules' ? 'the rules' : 'the flow'}. This ${st.view === 'rules' ? 'list' : 'flow'} is not in use.`),
    h('button', { class: 'btn', type: 'button', onclick: () => { D.use = st.view; save(); pbToast(`New requests are routed with the ${st.view === 'rules' ? 'rules' : 'flow'}`); stGo('rules'); } },
      `Route with the ${st.view === 'rules' ? 'rules' : 'flow'}`)) : null;
  const ctas = h('div', { class: 'rx-ctas' }, view, rxModeBtn(),
    st.view === 'rules' ? mxCta('New Rule', () => { const r = { id: 'r' + Date.now().toString(36), name: '', on: true, stop: true, cond: { op: 'all', items: [{ f: 'type', o: 'is', v: [] }] }, acts: [{ k: 'assign' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }], by: USER.name, updated: mxNow(), draft: true };
      D.rules.splice(D.rules.length - 1, 0, r); save(); stGo('rules/' + r.id); }) : null);
  if (st.view === 'flow') {
    const page = rrFlowPage(ctas);
    if (useBar) page.querySelector('.rr-flow-wrap')?.before(useBar);
    return page;
  }
  const rules = D.rules;
  const move = (x, by) => { const i = rules.indexOf(x), j = i + by; if (j < 0 || j >= rules.length - 1 || x.fixed) return; rules.splice(i, 1); rules.splice(j, 0, x); save(); repaint(); };
  const page = st2List({ key: 'rr', title: 'Routing rules', label: 'Routing rules', noun: 'Routing rule', items: () => rules, cta: ctas,
    open: (x) => stGo('rules/' + x.id),
    view: { all: 'All rules', tabs: [{ k: 'on', label: 'On' }, { k: 'off', label: 'Off' }], of: (x) => x.on ? 'on' : 'off' },
    cols: [{ key: 'n', label: '#', track: '40px', cell: (x) => h('span', { class: 'mx-req-id' }, x.fixed ? '' : String(rules.indexOf(x) + 1)), v: (x) => rules.indexOf(x) },
      { key: 'name', label: 'Rule', track: 'minmax(170px, 1.3fr)', cell: (x) => [h('span', { class: 'pb-row-name' + (x.on ? '' : ' is-off') }, x.name || 'Untitled rule'),
        Object.keys(stats[x.id]?.firstBy || {}).length && !stats[x.id].took.length ? h('span', { class: 'rr-warn', 'data-tip': `${Object.keys(stats[x.id].firstBy)[0]} takes these first` }, 'Never runs') : null], v: (x) => x.name },
      { key: 'when', label: 'When', track: 'minmax(220px, 2fr)', cell: (x) => st2Faint(x.fixed ? 'No rule above fits' : rrSayGroup(x.cond)), v: (x) => rrSayGroup(x.cond) },
      { key: 'then', label: 'Then', track: 'minmax(260px, 2.4fr)', cell: (x) => h('span', { class: 'rr-then' }, rrSayActs(x.acts), x.stop || x.fixed ? null : h('span', { class: 'rr-cont' }, 'Keeps checking')), v: (x) => rrSayActs(x.acts) },
      { key: 'took', label: '30 days', num: true, track: 'minmax(70px, .6fr)', cell: (x) => String(stats[x.id]?.took.length || 0), v: (x) => stats[x.id]?.took.length || 0 },
      { key: 'on', label: 'On', track: '56px', cell: (x) => x.fixed ? '' : st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }],
    menu: (x) => x.fixed ? [{ label: 'Edit', icon: 'rename', run: () => stGo('rules/' + x.id) }] : [
      { label: 'Edit', icon: 'rename', run: () => stGo('rules/' + x.id) },
      rules.indexOf(x) > 0 ? { label: 'Move up', run: () => move(x, -1) } : null,
      rules.indexOf(x) < rules.length - 2 ? { label: 'Move down', run: () => move(x, 1) } : null,
      { label: 'Duplicate', icon: 'copy', run: () => { const c = { ...structuredClone(x), id: 'r' + Date.now().toString(36), name: x.name + ' (copy)', on: false }; rules.splice(rules.indexOf(x) + 1, 0, c); save(); MX.flash = c.id; repaint(); } },
      { rule: true },
      { label: 'Delete', icon: 'trash', danger: true, run: () => { const i = rules.indexOf(x); rules.splice(i, 1); save(); repaint();
        pbToast(`${x.name} deleted`, { label: 'Undo', run: () => { rules.splice(i, 0, x); save(); repaint(); } }); } }].filter(Boolean) });
  if (useBar) page.querySelector('.pb-card')?.before(useBar);
  return page;
}

/* ── one rule, on its own page ── */
function rrRulePage(id) {
  const D = rrData();
  const rule = D.rules.find(x => x.id === id);
  if (!rule) return rrRulesPage();
  const f = structuredClone(rule);
  let dirty = !!rule.draft;
  const save1 = h('button', { class: 'btn btn--primary', type: 'button', disabled: !dirty, onclick: () => {
    Object.assign(rule, f, { by: USER.name, updated: mxNow() }); delete rule.draft; save(); dirty = false; sync(); pbToast(`${rule.name || 'Rule'} saved`); } }, 'Save');
  const cancel = h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { if (rule.draft) D.rules.splice(D.rules.indexOf(rule), 1), save(); stGo('rules'); } }, 'Cancel');
  const sync = () => { save1.disabled = !dirty || !f.name.trim(); preview.replaceChildren(rrPreview(f)); test?.repaint?.(); };
  const touch = () => { dirty = true; sync(); };
  const name = h('input', { class: 'rr-name', value: f.name, placeholder: 'Name this rule', 'aria-label': 'Rule name', oninput: (e) => { f.name = e.target.value; touch(); } });
  const preview = h('div', { class: 'rr-prev' });
  const test = rrTestPanel(() => f.cond, () => f.acts);
  const stopRow = f.fixed ? null : h('div', { class: 'rr-stop' }, st2Sw(f, 'stop', 'Stop here'), h('span', { class: 'rr-stop-m' },
    h('span', { class: 'rr-stop-t' }, 'Stop here'), h('span', { class: 'rr-stop-s' }, 'Off: the rules below are checked too, and can add what this one leaves out.')));
  stopRow?.querySelector('.arep-sw').addEventListener('click', () => touch());
  const stats = rrStats()[rule.id] || { took: [] };
  sync();
  return h('div', { class: 'pb mx rr-page' },
    h('button', { class: 'mx-back', type: 'button', onclick: cancel.onclick }, h('span', { class: 'mx-back-ar', html: PB_SVG.chev }), 'Routing rules'),
    h('header', { class: 'rr-head' }, name, h('div', { class: 'rx-ctas' }, cancel, save1)),
    h('div', { class: 'rr-body' },
      h('div', { class: 'rr-main' },
        f.fixed ? h('section', { class: 'rr-sec' }, h('div', { class: 'rr-sec-h' }, 'When'), h('p', { class: 'rr-fixed' }, 'No rule above fits. This rule always runs last.'))
          : h('section', { class: 'rr-sec' }, h('div', { class: 'rr-sec-h' }, 'When a request comes in'), rrGroup(f.cond, touch)),
        h('section', { class: 'rr-sec' }, h('div', { class: 'rr-sec-h' }, 'Then'), rrActs(f.acts, touch), stopRow)),
      h('aside', { class: 'rr-side' },
        h('div', { class: 'rr-sec-h' }, 'In words'), preview,
        h('div', { class: 'rr-sec-h is-gap' }, 'Last 30 days'),
        h('p', { class: 'rr-took' }, stats.took.length ? `Took ${mxPlural(stats.took.length, 'request')}` : 'Took no requests'),
        stats.took.length ? h('div', { class: 'rr-took-l' }, ...stats.took.slice(0, 6).map(rid => h('button', { class: 'rr-took-i', type: 'button', onclick: () => mxOpen('intake', rid) }, rid))) : null,
        test)));
}
const rrPreview = (f) => h('p', { class: 'rr-words' }, h('b', {}, f.fixed ? 'If no rule above fits' : `When ${rrSayGroup(f.cond).replace(/^./, c => c.toLowerCase())}`), ': ', rrSayActs(f.acts) || 'nothing yet', '.',
  f.fixed || f.stop ? '' : ' Then keep checking.');

/* what a rule does beyond who has it: priority, followers, a post, an approval, a playbook */
function rrApplyExtras(r, rule) {
  for (const a of rule.acts || []) {
    if (a.k === 'priority') r.priority = a.v === 'Urgent' ? 'urgent' : 'standard';
    if (a.k === 'follow' && a.people?.length) { r.followers = [...new Set([...(r.followers || []), ...a.people])];
      mxLog(r, { who: 'Clavia', ev: 'clavia', what: `added ${a.people.join(', ')} as ${a.people.length === 1 ? 'a follower' : 'followers'}` }); }
    if (a.k === 'notify' && a.v) mxLog(r, { who: 'Clavia', ev: 'clavia', what: `posted this in ${a.v}` });
    if (a.k === 'approval' && a.person) { r.needsApproval = a.person; mxLog(r, { who: 'Clavia', ev: 'clavia', what: `asked ${a.person} to approve before anything goes out` }); }
    if (a.k === 'playbook' && a.v) r.playbook = a.v;
  }
}
