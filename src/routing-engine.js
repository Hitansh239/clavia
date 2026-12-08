/* ── Assignment: who gets a request, by workload (23 Nov) ─────────
   Customers asked for four things, and this file is all four:
     1. requests are assigned as they arrive, by workload, instead of
        waiting in Unassigned for someone to raise their hand;
     2. workload is counted in points, so a custom third-party contract
        weighs more than an order form;
     3. people who are out (from their Outlook calendar, or marked here)
        are not given work;
     4. when someone is out or over capacity, their work moves.
   A routing rule still decides where a request goes; it can now name a
   team as well as a person. The engine picks within the team: whoever has
   the most room, skipping anyone out or full, and writes why into the
   request's activity. Settings › Intake holds Teams, Workload,
   Complexity and Reassignment. RX_ON false puts the old behaviour back. */

const RX_ON = true;
const RX_V = 1;

const RX_DAY = 864e5;
const rxToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const rxIso = (days, hh = 0) => { const d = rxToday(); d.setDate(d.getDate() + days); d.setHours(hh, 0, 0, 0); return d.toISOString(); };
const rxDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

function rxData() {
  const d = mxData();
  if (d.rx && d.rxV === RX_V) return d.rx;
  /* the next weekday from today, n working days on */
  const fri = (() => { const x = rxToday(); while (x.getDay() !== 5) x.setDate(x.getDate() + 1); return Math.round((x - rxToday()) / RX_DAY); })();
  d.rx = {
    mode: 'auto',                 // auto: assigned on arrival · suggest: Clavia suggests, a person assigns
    teams: [
      { id: 'commercial', name: 'Commercial', members: ['Grace Coleman', 'Elena Petrova', 'Matt Rivera'], lead: 'Grace Coleman', method: 'load',
        takes: ['Contract review', 'Drafting', 'NDA', 'Termination'] },
      { id: 'privacy', name: 'Privacy', members: ['Aisha Rahman', 'Grace Coleman'], lead: 'Aisha Rahman', method: 'lead', takes: ['Privacy'] },
      { id: 'procurement', name: 'Procurement', members: ['Matt Rivera', 'Nina Alvarez'], lead: 'Matt Rivera', method: 'load', takes: ['Contract review', 'Drafting'] },
      { id: 'employment', name: 'Employment', members: ['James Whitfield', 'Elena Petrova'], lead: 'James Whitfield', method: 'load', takes: ['Advice'] },
      { id: 'quick', name: 'Quick turns', members: ['Nina Alvarez', 'Matt Rivera', 'Elena Petrova'], lead: 'Nina Alvarez', method: 'turn', takes: ['NDA', 'Signature'] },
    ],
    /* points a week each person can take; Marcus runs legal ops and takes none */
    people: {
      'Roger Bennett':   { cap: 8,  backup: 'Grace Coleman', takes: true },
      'Grace Coleman':   { cap: 20, backup: 'Elena Petrova', takes: true },
      'Matt Rivera':     { cap: 16, backup: 'Grace Coleman', takes: true },
      'Aisha Rahman':    { cap: 16, backup: 'Grace Coleman', takes: true },
      'Elena Petrova':   { cap: 12, backup: 'Grace Coleman', takes: true, note: 'Three days a week' },
      'James Whitfield': { cap: 14, backup: 'Elena Petrova', takes: true },
      'Marcus Lee':      { cap: 0,  backup: null, takes: false, note: 'Legal operations' },
      'Nina Alvarez':    { cap: 10, backup: 'Matt Rivera', takes: true },
    },
    /* time away: from the Outlook calendar, or marked by hand in Workload */
    away: [
      { who: 'Matt Rivera', from: rxIso(0), to: rxIso(fri, 23), why: 'Annual leave', src: 'outlook' },
      { who: 'Elena Petrova', from: rxIso(fri + 3), to: rxIso(fri + 5, 23), why: 'Conference', src: 'outlook' },
      { who: 'James Whitfield', from: rxIso(fri + 10), to: rxIso(fri + 14, 23), why: 'Annual leave', src: 'outlook' },
    ],
    /* how much work each kind of request is, in points */
    weights: [
      { id: 'w-order', label: 'Order form', type: 'Drafting', mentions: 'order form', paper: 'any', pts: 1, eg: 'An order form under an MSA we already have' },
      { id: 'w-nda-ours', label: 'NDA on our paper', type: 'NDA', paper: 'ours', pts: 1, eg: 'Our mutual NDA, unchanged' },
      { id: 'w-nda-theirs', label: 'NDA on their paper', type: 'NDA', paper: 'theirs', pts: 2, eg: 'Birch Labs’ NDA for a pilot' },
      { id: 'w-sig', label: 'Signature', type: 'Signature', paper: 'any', pts: 1, eg: 'A final document to send for signature' },
      { id: 'w-adv', label: 'Advice', type: 'Advice', paper: 'any', pts: 2, eg: 'Can we use a customer’s logo on our site?' },
      { id: 'w-term', label: 'Termination', type: 'Termination', paper: 'any', pts: 2, eg: 'A notice of non-renewal' },
      { id: 'w-draft', label: 'Drafting', type: 'Drafting', paper: 'any', pts: 3, eg: 'A reseller agreement from our template' },
      { id: 'w-priv', label: 'Privacy', type: 'Privacy', paper: 'any', pts: 3, eg: 'A customer’s DPA or security questions' },
      { id: 'w-cr-ours', label: 'Contract review on our paper', type: 'Contract review', paper: 'ours', pts: 3, eg: 'Acme’s redline of our MSA' },
      { id: 'w-cr-theirs', label: 'Contract review on their paper', type: 'Contract review', paper: 'theirs', pts: 5, eg: 'A supplier’s own master agreement' },
    ],
    adds: [
      { id: 'a-big', label: 'The deal is over £1,000,000', pts: 2, on: true },
      { id: 'a-new', label: 'A counterparty we haven’t worked with', pts: 1, on: true },
      { id: 'a-rush', label: 'Due within 1 working day', pts: 1, on: false },
    ],
    /* when work moves on its own */
    moves: [
      { id: 'm-away', when: 'Someone is out of office', what: 'Their open requests due before they’re back', to: 'Their backup, or the team by workload', tell: 'The person, their backup and the requester', on: true },
      { id: 'm-over', when: 'Someone is over 120% of their capacity', what: 'Their requests not started yet, newest first', to: 'The team by workload', tell: 'The person and their team lead', on: true, pct: 120 },
      { id: 'm-idle', when: 'A request isn’t opened within 4 working hours', what: 'That request', to: 'The next person in the team', tell: 'Both people', on: false },
      { id: 'm-left', when: 'Someone leaves or is removed from the workspace', what: 'All their open requests', to: 'The team by workload', tell: 'Their team lead', on: true },
    ],
    log: [],          // what the engine moved, newest first
    ran: false,
  };
  /* three of the seeded rules now go to a team rather than one person */
  for (const r of (typeof mxRules === 'function' ? mxRules() : [])) {
    const t = { orders: 'quick', 'deal-desk': 'commercial', marketing: 'commercial' }[r.id];
    if (t) { r.team = t; r.assign = null; }
  }
  d.rxV = RX_V; save();
  return d.rx;
}

/* ── points ── */
function rxWeightOf(r) {
  const x = typeof mxRuleFacts === 'function' ? mxRuleFacts(r) : { type: r.type, paper: 'ours', value: 0, text: '' };
  const ws = rxData().weights;
  const w = ws.find(w => w.mentions && w.type === x.type && x.text.includes(w.mentions))
    || ws.find(w => !w.mentions && w.type === x.type && w.paper === x.paper)
    || ws.find(w => !w.mentions && w.type === x.type && w.paper === 'any');
  return { w, x };
}
function rxPoints(r) {
  const { w, x } = rxWeightOf(r);
  let p = w ? w.pts : 2;
  const adds = rxData().adds;
  if (adds[0].on && x.value > 1e6) p += adds[0].pts;
  if (adds[1].on && r.counterparty && !mxIntake().some(o => o !== r && o.counterparty === r.counterparty && o.created < r.created)) p += adds[1].pts;
  return p;
}

/* ── who is open, who is out ── */
const rxOpen = (r) => !mxClosed(r) && mxStage(r) < mxStages(r).length - 1;
function rxLoad(name) {
  const mine = mxIntake().filter(r => r.attorney === name && rxOpen(r));
  const pts = mine.reduce((s, r) => s + rxPoints(r), 0);
  const cap = rxData().people[name]?.cap ?? 0;
  return { pts, cap, n: mine.length, pct: cap ? Math.round(pts / cap * 100) : 0, list: mine };
}
/* the time away that covers a moment (now by default), or that starts before a date */
function rxAway(name, at = Date.now()) {
  return rxData().away.find(a => a.who === name && new Date(a.from) <= at && new Date(a.to) >= at) || null;
}
const rxAwaySay = (a) => `${({ 'Annual leave': 'on annual leave', Conference: 'at a conference', 'Out of office': 'out of office', 'Sick leave': 'off sick' })[a.why] || 'out'} until ${rxDay(a.to)}`;
function rxState(name) {
  const p = rxData().people[name];
  if (!p?.takes) return { k: 'none', say: 'Doesn’t take requests' };
  const a = rxAway(name);
  if (a) return { k: 'away', say: `Out until ${rxDay(a.to)}`, a };
  const l = rxLoad(name);
  if (l.pts >= l.cap) return { k: 'full', say: 'At capacity' };
  return { k: 'ok', say: 'Available' };
}

/* ── the pick ──
   From a team (or anyone who takes this kind of work): skip whoever is out or full, then
   by workload (the lowest share of capacity), in turn, or the lead first. Says why. */
function rxTeamFor(r) {
  return rxData().teams.find(t => t.takes.includes(r.type)) || rxData().teams[0];
}
function rxPick(r, { team, person } = {}) {
  const D = rxData();
  const pts = rxPoints(r);
  const skipped = [];
  const free = (name) => {
    const p = D.people[name];
    if (!p?.takes) return false;
    const a = rxAway(name);
    if (a) { skipped.push(`${name.split(' ')[0]} is ${rxAwaySay(a)}`); return false; }
    const l = rxLoad(name);
    if (l.pts + pts > l.cap * 1.0 && l.cap) { skipped.push(`${name.split(' ')[0]} is at ${l.pts} of ${l.cap} points`); return false; }
    return true;
  };
  /* a rule that names a person: them, unless they're out or full, then their backup */
  if (person) {
    if (free(person)) return { name: person, why: null, pts, skipped };
    const b = D.people[person]?.backup;
    if (b && free(b)) return { name: b, why: `${b.split(' ')[0]} is ${person.split(' ')[0]}’s backup`, pts, skipped };
    team = team || rxTeamFor(r);
  }
  const t = team || rxTeamFor(r);
  const pool = t.members.filter(free);
  if (!pool.length) return { name: t.lead, why: `everyone in ${t.name} is out or full, so the team lead`, pts, skipped, forced: true };
  if (t.method === 'lead' && pool.includes(t.lead)) return { name: t.lead, why: `${t.lead.split(' ')[0]} leads ${t.name}`, pts, skipped };
  if (t.method === 'turn') {
    t.next = ((t.next || 0) + 1) % t.members.length;
    const order = [...t.members.slice(t.next), ...t.members.slice(0, t.next)].filter(n => pool.includes(n));
    return { name: order[0], why: `${order[0].split(' ')[0]} is next in turn in ${t.name}`, pts, skipped };
  }
  const best = pool.map(n => ({ n, l: rxLoad(n) })).sort((a, b) => a.l.pts / a.l.cap - b.l.pts / b.l.cap)[0];
  return { name: best.n, why: `${best.n.split(' ')[0]} has the most room in ${t.name}: ${best.l.pts} of ${best.l.cap} points`, pts, skipped };
}
const rxWhy = (pick) => [pick.why, ...pick.skipped].filter(Boolean).join('. ').replace(/^./, c => c.toUpperCase());

/* ── on arrival: the rules say where, the engine says who ── */
function rxAssign(r, rule) {
  if (r.resolvedBy || rule?.handle === 'clavia') return null;
  const team = rule?.team ? rxData().teams.find(t => t.id === rule.team) : null;
  const pick = rxPick(r, { team, person: rule?.assign || null });
  r.attorney = pick.name; r.assignedBy = 'engine'; r.assignWhy = rxWhy(pick);
  return pick;
}

/* ── work that moves on its own: out of office, over capacity ── */
function rxRebalance({ quiet = false, only = null } = {}) {
  const D = rxData();
  const moved = [];
  const [mAway, mOver] = [D.moves.find(m => m.id === 'm-away'), D.moves.find(m => m.id === 'm-over')];
  const move = (r, to, why) => {
    const from = r.attorney;
    r.attorney = to.name; r.assignedBy = 'engine'; r.assignWhy = rxWhy(to);
    const rest = rxWhy({ ...to, skipped: to.skipped.filter(x => !x.startsWith(from.split(' ')[0] + ' ')) });
    mxLog(r, { who: 'Clavia', ev: 'clavia', what: `moved this from ${from} to ${to.name}`, rule: [why, rest].filter(Boolean).join('. ') });
    moved.push({ id: r.id, from, to: to.name, why, when: mxNow() });
  };
  for (const r of mxIntake().filter(rxOpen)) {
    if (!r.attorney || (only && r.attorney !== only)) continue;
    const a = mAway?.on && rxData().away.find(x => x.who === r.attorney && new Date(x.from) <= new Date(r.due || Date.now()) && new Date(x.to) >= Date.now());
    if (a && (!r.due || new Date(r.due) <= new Date(a.to))) {
      const p = rxPick(r, { person: r.attorney });
      if (p.name !== r.attorney) move(r, p, `${r.attorney.split(' ')[0]} is ${rxAwaySay(a)} and this is due ${rxDay(r.due || a.to)}`);
    }
  }
  if (mOver?.on) for (const name of Object.keys(D.people)) {
    if (only && name !== only) continue;
    const l = rxLoad(name);
    if (!l.cap || l.pts * 100 <= l.cap * mOver.pct) continue;
    /* newest first, only what hasn't started */
    for (const r of l.list.filter(r => mxStage(r) === 0).sort((a, b) => (b.created || '').localeCompare(a.created || ''))) {
      const now = rxLoad(name);
      if (now.pts * 100 <= now.cap * mOver.pct) break;
      const p = rxPick(r, { team: rxTeamFor(r) });
      if (p.name !== name) move(r, p, `${name.split(' ')[0]} was at ${now.pts} of ${now.cap} points`);
    }
  }
  if (moved.length) { D.log = [...moved, ...D.log].slice(0, 60); save(); }
  if (moved.length && !quiet) pbToast(moved.length === 1 ? `Moved ${moved[0].id} to ${moved[0].to}` : `Moved ${moved.length} requests`);
  return moved;
}

/* the seeded requests: anything left waiting for someone to raise a hand is assigned now, and
   Matt's work moves while he is away. Once. */
function rxSeedRun() {
  const D = rxData();
  if (!RX_ON || D.ran) return;
  D.ran = true;
  for (const r of mxIntake()) {
    if (r.attorney || r.resolvedBy || !rxOpen(r)) continue;
    const rule = typeof mxRuleFor === 'function' ? mxRuleFor(r) : null;
    if (rule?.handle === 'clavia') continue;
    const p = rxAssign(r, rule);
    if (p) mxLog(r, { who: 'Clavia', ev: 'clavia', what: `assigned this to ${p.name} by workload`, rule: `${r.type}, ${p.pts} ${p.pts === 1 ? 'point' : 'points'}. ${rxWhy(p)}`, when: r.created });
  }
  rxRebalance({ quiet: true });
  save();
}

/* ── the team's workload, one click from Intake ── */
function rxWorkloadBtn() {
  if (!RX_ON) return null;
  const IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19.5V12M10 19.5V6M15 19.5v-9M20 19.5v-4"/></svg>';
  const b = h('button', { class: 'mx-vt-b rx-wl-btn', type: 'button', 'aria-label': 'Team Workload', 'data-tip': 'Team Workload', html: IC,
    onclick: (e) => { e.stopPropagation(); rxWorkloadPop(b); } });
  return h('div', { class: 'mx-vt rx-wl-wrap' }, b);
}
function rxBar(l) {
  const pct = l.cap ? Math.min(100, l.pts / l.cap * 100) : 0;
  return h('span', { class: 'rx-bar', 'data-k': l.pts > l.cap ? 'over' : l.pts >= l.cap * .8 ? 'high' : '' }, h('i', { style: `width:${pct}%` }));
}
function rxWorkloadPop(anchor) {
  if (openMenu?.dataset.for === 'rx-wl') return closeMenu();
  closeMenu();
  const D = rxData();
  const rows = Object.keys(D.people).filter(n => D.people[n].takes).map(n => ({ n, l: rxLoad(n), s: rxState(n) }))
    .sort((a, b) => (a.s.k === 'away') - (b.s.k === 'away') || b.l.pct - a.l.pct);
  const el = h('div', { class: 'menu rx-wl', role: 'dialog', 'data-for': 'rx-wl', 'aria-label': 'Team workload' },
    h('div', { class: 'rx-wl-h' }, h('span', { class: 'rx-wl-t' }, 'Team workload'), h('span', { class: 'rx-wl-s' }, 'Open requests, in points')),
    ...rows.map(({ n, l, s }) => h('div', { class: 'rx-wl-r' + (s.k === 'away' ? ' is-away' : '') },
      mxFace(n, 'pb-av rx-wl-av'),
      h('span', { class: 'rx-wl-m' }, h('span', { class: 'rx-wl-n' }, n), h('span', { class: 'rx-wl-st', 'data-k': s.k }, s.k === 'ok' ? `${l.n} open` : s.say)),
      rxBar(l), h('span', { class: 'rx-wl-p' }, `${l.pts}/${l.cap}`))),
    h('button', { class: 'rx-wl-go', type: 'button', onclick: () => { closeMenu(); stGo('workload'); } }, 'Workload settings'),
    D.log.length ? h('div', { class: 'rx-wl-log' }, h('span', { class: 'rx-wl-s' }, 'Moved recently'),
      ...D.log.slice(0, 3).map(m => h('button', { class: 'rx-wl-mv', type: 'button', onclick: () => { closeMenu(); mxOpen('intake', m.id); } },
        h('b', {}, m.id), ` to ${m.to.split(' ')[0]}. ${m.why}.`))) : null);
  el.addEventListener('click', (e) => e.stopPropagation());
  document.body.append(el); openMenu = el;
  const r = anchor.getBoundingClientRect();
  el.style.top = (r.bottom + 8) + 'px';
  el.style.left = Math.max(12, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 12)) + 'px';
  el.classList.add('opening');
}
