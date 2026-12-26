/* ── Settings, from scratch (23 Nov) ─────────────────────────────
   One menu in the rail, as Linear has it: the way back to the app, a search,
   then your own settings, the workspace's, one group per module (Intake,
   Playbooks, Templates, Review Tables, Vault, Horizon), Integrations and
   Administration. Every page is a list on the Templates list template:
   the serif title and its one primary button, the view and filter
   dropdowns, search, columns and group by, then the table edge to edge.
   A row opens its details in a panel on the right; ⋯ has Open, Duplicate
   and Delete with Undo. Profile and General are short forms.
   ST_V2 false puts the old Settings back. */

const ST_V2 = true;
/* the settings rail on a warm grey (23 Nov); false keeps it dark like the app's */
const ST2_LIGHT = false;   /* 4 Dec: dark navy settings rail, as in the shared Clavia prototype */
const ST2_STEEL = false;   /* 4 Dec: green again, same as the app rail; true brings the light steel grey back */

/* ── the menu ── */
const ST2_IC = {
  profile: '<circle cx="12" cy="8.5" r="3.4"/><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  general: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6"/>',
  types: '<path d="M4.5 7.5 12 4l7.5 3.5L12 11z"/><path d="m4.5 12 7.5 3.5 7.5-3.5"/><path d="m4.5 16.5 7.5 3.5 7.5-3.5"/>',
  entity: '<path d="M4.5 20V8.5L12 4l7.5 4.5V20"/><path d="M3.5 20h17M9 20v-5h6v5M8.5 11h1M14.5 11h1"/>',
  sign: '<path d="M4 17.5c2-3.5 3.5-5.5 5-5.5 2 0-1.5 5.5.5 5.5 1.5 0 2.5-3 4-3 1.2 0 .8 2 2 2 .9 0 1.8-.8 2.5-1.5"/><path d="M4 20.5h16"/>',
  ai: '<path d="M12 4.5 13.6 9l4.4 1.5-4.4 1.6L12 16.5l-1.6-4.4L6 10.5 10.4 9z"/><path d="M18 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  form: '<rect x="5" y="4" width="14" height="16.5" rx="2"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/>',
  route: '<circle cx="6.5" cy="6.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/><path d="M8.5 6.5h5a3 3 0 0 1 0 6h-3a3 3 0 0 0 0 6h5"/>',
  channel: '<path d="M20.5 12a7.5 7.5 0 0 1-10.9 6.7L4.5 20l1.3-5.1A7.5 7.5 0 1 1 20.5 12z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  approve: '<path d="M12 3.5 5 6.5v5c0 4.2 2.9 7.7 7 9 4.1-1.3 7-4.8 7-9v-5z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  escalate: '<path d="M12 19.5v-14M6.5 11 12 5.5l5.5 5.5"/>',
  match: '<path d="M8.5 15.5 4 11l4.5-4.5M15.5 8.5 20 13l-4.5 4.5M4 11h9M20 13h-9"/>',
  style: '<path d="M5 19.5 11 4.5h2l6 15M7.5 13.5h9"/>',
  columns: '<rect x="4" y="4.5" width="16" height="15" rx="2"/><path d="M4 9h16M10 9v10.5"/>',
  archive: '<rect x="3.5" y="5" width="17" height="4" rx="1"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  source: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.3 3.2 5 3.2 8s-1 5.7-3.2 8c-2.2-2.3-3.2-5-3.2-8s1-5.7 3.2-8z"/>',
  send: '<path d="m4 12 16-7-6 16-3-6.5z"/>',
  plug: '<path d="M9 4v4M15 4v4M7 8h10v3a5 5 0 0 1-10 0zM12 16v4.5"/>',
  key: '<circle cx="8" cy="15.5" r="3.5"/><path d="m10.5 13 8-8M16 7.5l2 2M14 9.5l1.5 1.5"/>',
  hook: '<path d="M9.5 5.5a3.5 3.5 0 1 1 3.6 5.7L15.5 16"/><path d="M5.2 15a3.5 3.5 0 1 0 6.3 2h7"/><circle cx="18.5" cy="17" r="2"/>',
  people: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.2a5.5 5.5 0 0 1 3 4.8"/>',
  role: '<rect x="4" y="7.5" width="16" height="12" rx="2"/><path d="M9.5 7.5V6a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 6v1.5"/><path d="M4 12.5h16"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  load: '<path d="M5 19.5V12M10 19.5V6M15 19.5v-9M20 19.5v-4"/>',
  weight: '<path d="M7.5 9.5h9l2.5 10h-14z"/><circle cx="12" cy="6.5" r="2.5"/>',
  swap: '<path d="M4.5 8.5h13l-3.5-3.5M19.5 15.5h-13l3.5 3.5"/>',
  log: '<path d="M8 6.5h11.5M8 12h11.5M8 17.5h11.5"/><circle cx="4.5" cy="6.5" r=".9"/><circle cx="4.5" cy="12" r=".9"/><circle cx="4.5" cy="17.5" r=".9"/>',
};
const ST2_NAV = [
  { items: [['profile', 'Profile', 'profile'], ['notifications', 'Notifications', 'bell']] },
  { group: 'Workspace', items: [['general', 'General', 'general'], ['types', 'Contract types', 'types'], ['entities', 'Legal entities', 'entity'],
    ['signing', 'Signing authority', 'sign'], ['ai', 'AI', 'ai']] },
  /* routing, comprehensive (23 Nov): rules say where, Teams and Workload say who, Complexity weighs it, Reassignment moves it */
  { group: 'Intake', items: [['request-types', 'Request types', 'form'], ['rules', 'Routing rules', 'route'], ['teams', 'Teams', 'people'], ['workload', 'Workload', 'load'],
    ['complexity', 'Complexity', 'weight'], ['reassignment', 'Reassignment', 'swap'], ['channels', 'Channels', 'channel'], ['service', 'Service levels', 'clock']] },
  { group: 'Playbooks', items: [['pb-approvals', 'Approval flow', 'approve'], ['escalations', 'Escalations', 'escalate'], ['matching', 'Playbook matching', 'match']] },
  { group: 'Templates', items: [['tpl-approvals', 'Approval flow', 'approve'], ['house-style', 'House style', 'style']] },
  { group: 'Review Tables', items: [['columns', 'Column templates', 'columns']] },
  /* off for now (23 Nov): Vault › Retention and Horizon › Sources, Delivery. Their pages stay in ST2_PAGES;
     put these two lines back to show them again.
  { group: 'Repository', items: [['retention', 'Retention', 'archive']] },
  { group: 'Horizon', items: [['sources', 'Sources', 'source'], ['delivery', 'Delivery', 'send']] }, */
  { group: 'Integrations', items: [['connectors', 'Connectors', 'plug'], ['api', 'API keys', 'key'], ['webhooks', 'Webhooks', 'hook']] },
  { group: 'Administration', items: [['members', 'Members', 'people'], ['roles', 'Roles', 'role'], ['security', 'Security', 'lock'], ['audit', 'Audit log', 'log']] },
];
/* 4 Dec (Rohan: "make this bare minimum as we still have to build them all"): only the settings the product needs
   first. ST2_MIN = false brings every item back; the pages themselves stay in ST2_PAGES. */
const ST2_MIN = true;
const ST2_MIN_KEEP = new Set(['profile', 'notifications', 'general', 'types', 'request-types', 'rules', 'service', 'workload', 'connectors', 'members', 'roles']);
/* 4 Dec: Intake reads Request Types, Routing Rules, Intake Properties (added by obligations-setup.js), SLA Management, Capacity */
const ST2_RENAME = { 'request-types': 'Request Types', rules: 'Routing Rules', service: 'SLA Management', workload: 'Capacity' };
if (ST2_MIN) for (const g of ST2_NAV) for (const it of g.items) if (ST2_RENAME[it[0]]) it[1] = ST2_RENAME[it[0]];
if (ST2_MIN) { const g = ST2_NAV.find(x => x.group === 'Intake'), at = (k) => ['request-types', 'rules', 'service', 'workload'].indexOf(k);
  if (g) g.items.sort((a, b) => (at(a[0]) < 0 ? 99 : at(a[0])) - (at(b[0]) < 0 ? 99 : at(b[0]))); }
if (ST2_MIN) for (let i = ST2_NAV.length - 1; i >= 0; i--) {
  ST2_NAV[i].items = ST2_NAV[i].items.filter(([k]) => ST2_MIN_KEEP.has(k));
  if (!ST2_NAV[i].items.length) ST2_NAV.splice(i, 1);
}
const st2Label = (k) => { for (const g of ST2_NAV) for (const [key, label] of g.items) if (key === k) return { label, group: g.group }; return null; };

/* the old addresses land on their new pages */
const ST2_OLD = { details: 'request-types', profile: 'profile', delivery: 'delivery' };

/* the rail becomes the settings menu while Settings is open */
function st2Rail(cur) {
  const box = document.getElementById('navSettings');
  if (!box) return;
  const find = MX.settings.navFind || '';
  const q = find.trim().toLowerCase();
  const item = ([k, label, ic]) => h('button', { class: 'rail-item st2-ri', type: 'button', 'data-k': k, 'aria-current': String(k === cur),
    onclick: () => stGo(k) }, h('span', { class: 'st2-ri-ic', html: MI(ST2_IC[ic]) }), h('span', { class: 'rail-item-label' }, label));
  const groups = ST2_NAV.map(g => ({ ...g, items: g.items.filter(([, label]) => !q || label.toLowerCase().includes(q) || (g.group || '').toLowerCase().includes(q)) }))
    .filter(g => g.items.length);
  const qIn = h('input', { class: 'st2-find-in', type: 'search', placeholder: 'Search settings', 'aria-label': 'Search settings', value: find,
    oninput: (e) => { MX.settings.navFind = e.target.value; const pos = e.target.selectionStart; st2Rail(cur);
      const n = document.querySelector('.st2-find-in'); n?.focus(); n?.setSelectionRange(pos, pos); },
    onkeydown: (e) => { if (e.key === 'Escape') { MX.settings.navFind = ''; st2Rail(cur); }
      if (e.key === 'Enter' && groups[0]) { MX.settings.navFind = ''; stGo(groups[0].items[0][0]); } } });
  box.replaceChildren(
    h('button', { class: 'st2-back', type: 'button', onclick: () => { MX.settings.navFind = ''; go(state.stFrom && state.stFrom !== 'settings' ? state.stFrom : 'home'); } },
      h('span', { class: 'st2-back-ar', html: PB_SVG.chev }), 'Back to app'),
    h('label', { class: 'st2-find' }, h('span', { class: 'st2-find-ic', html: PB_SVG.search }), qIn),
    h('div', { class: 'st2-groups' }, ...groups.map(g => h('nav', { class: 'st2-g', 'aria-label': g.group || 'Your account' },
      g.group ? h('div', { class: 'st2-g-l' }, g.group) : null, ...g.items.map(item))),
      groups.length ? null : h('p', { class: 'st2-none' }, 'No settings match.')));
}

/* ── the data behind the new pages, seeded once ── */
const ST2_V = 1;
function st2Data() {
  const d = mxData();
  if (d.st2 && d.st2V === ST2_V) return d.st2;
  const ago = (days, hh = 10, mm = 0) => { const x = new Date(); x.setDate(x.getDate() - days); x.setHours(hh, mm, 0, 0); return x.toISOString(); };
  let n = 0; const id = () => 's2-' + (++n);
  d.st2 = {
    notifications: [
      ['A request is assigned to you', 'Intake', 1, 1, 1], ['A requester replies to you', 'Intake', 1, 0, 1], ['A request you have is due tomorrow', 'Intake', 1, 1, 0],
      ['A review goes outside the playbook', 'Review', 1, 1, 1], ['Your approval is needed on a playbook', 'Playbooks', 1, 1, 0],
      ['Your approval is needed on a template', 'Templates', 1, 1, 0], ['New documents reach a review table’s folder', 'Review Tables', 1, 0, 0],
      ['Horizon finds an update on a topic you watch', 'Horizon', 1, 0, 1], ['Someone mentions you in a comment', 'Workspace', 1, 1, 1],
    ].map(([name, mod, app, email, teams]) => ({ id: id(), name, mod, app: !!app, email: !!email, teams: !!teams })),
    entities: [
      ['Lumen Analytics Ltd', 'England and Wales', 'Company no. 09481736', 'London', true],
      ['Lumen Analytics Inc.', 'Delaware', 'File no. 6218840', 'New York', false],
      ['Lumen Analytics GmbH', 'Germany', 'HRB 214587', 'Berlin', false],
      ['Lumen Analytics Pte. Ltd.', 'Singapore', 'UEN 201934512K', 'Singapore', false],
    ].map(([name, juris, reg, office, def]) => ({ id: id(), name, juris, reg, office, def, updated: ago(60) })),
    signing: [
      ['Roger Bennett', 'All entities', 'No limit', 'Any', ago(400)],
      ['Grace Coleman', 'Lumen Analytics Ltd', '£500,000', 'Commercial', ago(210)],
      ['Grace Coleman', 'Lumen Analytics Inc.', '$600,000', 'Commercial', ago(210)],
      ['Matt Rivera', 'All entities', '£100,000', 'Procurement', ago(150)],
      ['Aisha Rahman', 'Lumen Analytics GmbH', '€250,000', 'Data and privacy', ago(120)],
      ['Elena Petrova', 'All entities', '£1,000,000', 'Corporate', ago(90)],
    ].map(([name, entity, upTo, types, since]) => ({ id: id(), name, entity, upTo, types, since })),
    ai: [
      ['Reply to a requester when a request comes in', 'Intake', 'own'], ['Ask a requester for missing details', 'Intake', 'own'],
      ['Assign requests with the routing rules', 'Intake', 'own'], ['Mark up their paper against the playbook', 'Review', 'ask'],
      ['Draft a document from a template', 'Templates', 'ask'], ['Propose playbook changes from finished reviews', 'Playbooks', 'ask'],
      ['Add new Repository documents to review tables', 'Review Tables', 'ask'], ['Summarise regulatory updates', 'Horizon', 'own'],
      ['Remember how the team likes things done', 'Workspace', 'off'],
    ].map(([name, mod, mode], i) => ({ id: id(), name, mod, mode, by: i % 3 ? 'Marcus Lee' : 'Roger Bennett', updated: ago(5 + i * 6) })),
    service: [
      ['NDA', 'Standard', '4 hours', '2 working days'], ['NDA', 'Urgent', '1 hour', 'Same day'],
      ['Contract review', 'Standard', '1 working day', '5 working days'], ['Contract review', 'Urgent', '2 hours', '2 working days'],
      ['Drafting', 'Standard', '1 working day', '5 working days'], ['Advice', 'Standard', '4 hours', '3 working days'],
      ['Privacy', 'Standard', '1 working day', '5 working days'], ['Signature', 'Standard', '2 hours', '1 working day'],
    ].map(([type, pri, first, done]) => ({ id: id(), type, pri, first, done, on: true })),
    pbApprovals: [
      ['A new playbook', ['Roger Bennett'], 'Any one', 'All playbooks'],
      ['A change to a Not acceptable position', ['Grace Coleman', 'Roger Bennett'], 'Everyone, in order', 'All playbooks'],
      ['A new or changed fallback', ['Grace Coleman'], 'Any one', 'All playbooks'],
      ['Any change to data protection terms', ['Aisha Rahman'], 'Any one', 'Data processing addendum'],
      ['Archiving a playbook', ['Roger Bennett'], 'Any one', 'All playbooks'],
    ].map(([name, who, order, scope]) => ({ id: id(), name, who, order, scope, on: true, updated: ago(30) })),
    tplApprovals: [
      ['A new template', ['Roger Bennett'], 'Any one', 'All templates'],
      ['A change to liability or indemnity wording', ['Grace Coleman', 'Roger Bennett'], 'Everyone, in order', 'All templates'],
      ['A change to a DPA template', ['Aisha Rahman'], 'Any one', 'Data Processing Addendum'],
      ['Any other change', ['Grace Coleman'], 'Any one', 'All templates'],
    ].map(([name, who, order, scope]) => ({ id: id(), name, who, order, scope, on: true, updated: ago(24) })),
    escalations: [
      ['Wording beyond the last fallback', 'Any value', 'Grace Coleman', '1 working day'],
      ['A Not acceptable position is accepted', 'Any value', 'Roger Bennett', '1 working day'],
      ['Any departure from the playbook', 'Over £1,000,000', 'Roger Bennett', '2 working days'],
      ['A change to data protection terms', 'Any value', 'Aisha Rahman', '1 working day'],
      ['Uncapped liability for us', 'Any value', 'Roger Bennett', 'Same day'],
    ].map(([name, value, who, due]) => ({ id: id(), name, value, who, due, on: true })),
    houseStyle: [
      ['Lumen standard', 'Lumen Analytics Ltd', 'Georgia, 11 pt', '1 · 1.1 · (a)', 5, true],
      ['Lumen US', 'Lumen Analytics Inc.', 'Times New Roman, 12 pt', '1 · 1.1 · (a)', 2, false],
      ['Lumen GmbH', 'Lumen Analytics GmbH', 'Arial, 10 pt', '§ 1 · (1)', 1, false],
    ].map(([name, entity, font, numbering, count, def]) => ({ id: id(), name, entity, font, numbering, count, def, owner: 'Marcus Lee', updated: ago(45) })),
    retention: [
      ['Signed contracts', '7 years after they end', 'Delete'], ['Drafts and redlines', '2 years after the last change', 'Delete'],
      ['Review tables', '3 years after the last change', 'Archive'], ['Requests and their messages', '6 years after closing', 'Archive'],
      ['Files added in chat', '90 days', 'Delete'],
    ].map(([name, keep, then]) => ({ id: id(), name, keep, then, by: 'Roger Bennett', updated: ago(70), on: true })),
    sources: [
      ['European Data Protection Board', 'European Union', 'Data protection guidance', 'Daily'],
      ['Information Commissioner’s Office', 'England and Wales', 'Data protection guidance and fines', 'Daily'],
      ['Official Journal of the European Union', 'European Union', 'New EU law', 'Daily'],
      ['California Privacy Protection Agency', 'California', 'Privacy regulations', 'Weekly'],
      ['Personal Data Protection Commission', 'Singapore', 'Data protection guidance', 'Weekly'],
      ['Federal Register', 'North America', 'US federal rules', 'Daily'],
    ].map(([name, juris, covers, every], i) => ({ id: id(), name, juris, covers, every, last: ago(i, 7 + i), on: i !== 5 })),
    delivery: [
      ['Weekly regulatory digest', 'Legal team', 'Mondays at 08:00', 'Email'],
      ['Privacy updates', 'Aisha Rahman', 'As they happen', 'Teams'],
      ['Board summary', 'Roger Bennett', 'First Monday of the month', 'Email'],
    ].map(([name, to, when, where]) => ({ id: id(), name, to, when, where, on: true })),
    api: [
      ['Procurement portal', 'Read and write', 'Marcus Lee', ago(0, 9, 12), ago(74)],
      ['Data warehouse export', 'Read only', 'Marcus Lee', ago(0, 6, 0), ago(103)],
      ['Board pack script', 'Read only', 'Roger Bennett', ago(40), ago(160)],
    ].map(([name, access, by, used, made]) => ({ id: id(), name, access, by, used, made })),
    webhooks: [
      ['https://hooks.lumen.io/legal', 'Request created, Request closed', 'ok', ago(0, 9, 40)],
      ['https://bi.lumen.io/ingest/legal', 'Playbook published, Template published', 'fail', ago(3)],
    ].map(([name, events, st, last]) => ({ id: id(), name, events, st, last, by: 'Marcus Lee' })),
    security: [
      ['Single sign-on', 'Okta, required for everyone at lumen.io', 'Marcus Lee', ago(120)],
      ['Two-step sign-in', 'Required for admins', 'Marcus Lee', ago(120)],
      ['Session length', '12 hours', 'Marcus Lee', ago(95)],
      ['Allowed email domains', 'lumen.io', 'Roger Bennett', ago(200)],
      ['Sharing outside the company', 'Admins and lawyers only', 'Roger Bennett', ago(60)],
      ['Where data is stored', 'European Union (Frankfurt)', 'Roger Bennett', ago(200)],
    ].map(([name, value, by, updated]) => ({ id: id(), name, value, by, updated })),
    audit: [
      ['Roger Bennett', 'published v4 of SaaS subscription agreement', 'Playbooks', ago(0, 9, 14)],
      ['Grace Coleman', 'approved v6 of Master Subscription Agreement — Enterprise', 'Templates', ago(1, 16, 2)],
      ['Marcus Lee', 'turned off the Employment routing rule', 'Intake', ago(1, 11, 30)],
      ['Marcus Lee', 'invited Nina Alvarez as a lawyer', 'Administration', ago(2, 15, 5)],
      ['Roger Bennett', 'changed Session length to 12 hours', 'Administration', ago(3, 10, 0)],
      ['Aisha Rahman', 'added Personal Data Protection Commission to Horizon', 'Horizon', ago(4, 14, 22)],
      ['Marcus Lee', 'created the Procurement portal API key', 'Integrations', ago(5, 9, 50)],
      ['Grace Coleman', 'changed the Not acceptable approval to Everyone, in order', 'Playbooks', ago(8, 12, 40)],
      ['Roger Bennett', 'set retention for Files added in chat to 90 days', 'Repository', ago(12, 17, 3)],
      ['Marcus Lee', 'reconnected SharePoint', 'Integrations', ago(14, 10, 18)],
    ].map(([who, what, mod, when]) => ({ id: id(), who, what, mod, when })),
  };
  d.st2V = ST2_V; save();
  return d.st2;
}

/* ── small cells ── */
const st2Sw = (x, k, say) => h('button', { class: 'arep-sw mx-rule-sw', type: 'button', role: 'switch', 'aria-checked': String(!!x[k]), 'aria-label': say || 'On',
  onclick: (e) => { e.stopPropagation(); x[k] = !x[k]; e.currentTarget.setAttribute('aria-checked', String(x[k])); save(); } },
  h('span', { class: 'arep-knob', 'aria-hidden': 'true' }));
const st2Faces = (names) => h('span', { class: 'st2-faces' }, h('span', { class: 'st2-stack' }, ...names.slice(0, 3).map(n => mxFace(n, 'pb-av st2-face'))),
  h('span', { class: 'pb-owner-n' }, names.length === 1 ? names[0] : `${names[0].split(' ')[0]} and ${names.length - 1 === 1 ? names[1].split(' ')[0] : (names.length - 1) + ' more'}`));
const st2Juris = (v) => { const f = typeof TPL_JURIS !== 'undefined' && TPL_JURIS.find(([n]) => n === v)?.[1];
  return h('span', { class: 'mx-juris' }, h('span', { class: 'tpl-flag', 'aria-hidden': 'true' }, f || '🌐'), h('span', { class: 'mx-juris-t' }, v)); };
const st2Tag = (text, tone) => h('span', { class: 'st2-tag', 'data-tone': tone || '' }, text);
const st2Dot = (text, tone) => h('span', { class: 'st2-dot', 'data-tone': tone || '' }, h('i'), text);
const st2Faint = (text) => h('span', { class: 'st2-faint' }, text);
const ST2_MODE = { own: ['On its own', 'ok'], ask: ['Asks first', 'wait'], off: ['Off', ''] };
const st2Mode = (x) => {
  const b = h('button', { class: 'st2-pick', type: 'button', onclick: (e) => { e.stopPropagation();
    menu(b, Object.entries(ST2_MODE).map(([k, [label]]) => ({ label, tick: k === x.mode,
      run: () => { x.mode = k; x.by = USER.name; x.updated = mxNow(); save(); b.replaceChildren(...st2ModeIn(x)); } }))); } }, ...st2ModeIn(x));
  return b;
};
const st2ModeIn = (x) => [st2Dot(ST2_MODE[x.mode][0], ST2_MODE[x.mode][1]), h('span', { class: 'st2-pick-c', html: PB_SVG.chev })];

/* ── one list page on the Templates list template ──
   cols: [{ key, label, track, cell(x), v?(x) for sort and search, num?, off?, cls? }]
   view: { all, tabs: [{k,label}], of(x) }  drops: filter keys shown as dropdowns  filters: mxTable filters */
function st2List({ key, title, cta, label, cols, items, view, drops = [], filters = [], groups, open, menu: rowMenu, empty, remove = true, noun }) {
  const st = (MX.settings.lists ||= {})[key] ||= { tab: 'all', find: '', sort: { key: cols[0].key, dir: 1 } };
  const txt = (x, c) => { if (c.v) return c.v(x); const el = c.cell(x); return String((Array.isArray(el) ? el.map(e => e?.textContent ?? e).join(' ') : el?.textContent ?? el) ?? ''); };
  const peek = (x) => st2Peek(cols.map(c => [c.label, c.cell(x)]), txt(x, cols[0]), noun || label);
  const list = items;
  /* every settings list can filter and group (4 Dec): when a list names none, each column after the first
     with 2 to 12 distinct shown values (not numbers, not dates) becomes a filter and a way to group */
  if (!filters.length || !groups) {
    const shown = (x, c) => { const el = c.cell(x); return String((Array.isArray(el) ? el.map(e => e?.textContent ?? e).join(' ') : el?.textContent ?? el) ?? '').trim() || '—'; };
    const auto = cols.slice(1).filter(c => !c.num && !/when/.test(c.cls || '') && (() => { try { const n = new Set(list().map(x => shown(x, c))).size; return n >= 2 && n <= 12; } catch { return false; } })())
      .map(c => ({ key: 'auto-' + c.key, label: c.label, of: (x) => shown(x, c) }));
    if (!filters.length) filters = auto;
    if (!groups && auto.length) groups = auto;
  }
  const t = mxTable({
    label, st, empty: empty || `No ${label.toLowerCase()} yet.`, columnsKey: 'st2-' + key,
    columns: cols,
    tabs: view?.tabs || [], tabOf: view?.of || (() => 'all'), allLabel: view?.all || 'All', viewCount: false,
    drops, filters, more: [], groups,
    items: list,
    text: (x) => cols.map(c => txt(x, c)).join(' '),
    val: (x, k) => { const c = cols.find(c => c.key === k); const v = c ? (c.v ? c.v(x) : txt(x, c)) : ''; return typeof v === 'number' ? v : String(v).toLowerCase(); },
    open: open || peek,
    menu: rowMenu || ((x) => [
      { label: 'Open', icon: 'files', run: () => (open || peek)(x) },
      remove ? { label: 'Duplicate', icon: 'copy', run: () => { const arr = list(); const c = { ...structuredClone(x), id: pbUid('s2') };
        if ('name' in c) c.name = c.name + ' (copy)'; arr.splice(arr.indexOf(x) + 1, 0, c); save(); MX.flash = c.id; t.paint(); } } : null,
      remove ? { rule: true } : null,
      remove ? { label: 'Delete', icon: 'trash', danger: true, run: () => { const arr = list(), i = arr.indexOf(x); arr.splice(i, 1); save(); t.paint();
        pbToast(`${txt(x, cols[0])} deleted`, { label: 'Undo', run: () => { arr.splice(i, 0, x); save(); t.paint(); } }); } } : null,
    ].filter(Boolean)),
  });
  st2Paint = t.paint;
  if (!view) t.el.classList.add('st2-noview');   // nothing to switch between: no lone "All" dropdown
  return mxListPage(title, cta === undefined ? null : cta, t.el);
}
let st2Paint = null;
const st2Cta = (label, run) => mxCta(label, run || (() => pbToast(`${label} opens here next`)));

/* a row's details, in a panel on the right */
function st2Peek(pairs, title, noun) {
  document.querySelector('.st2-peek')?.remove();
  const close = () => { removeEventListener('keydown', key, true); el.classList.add('is-closing'); setTimeout(() => el.remove(), 160); };
  const key = (e) => { if (e.key === 'Escape' && !document.querySelector('.menu')) { e.stopPropagation(); close(); } };
  const el = h('aside', { class: 'st2-peek', role: 'dialog', 'aria-label': title },
    h('header', { class: 'st2-peek-h' },
      h('div', { class: 'st2-peek-m' }, h('span', { class: 'st2-peek-k' }, noun), h('h2', { class: 'st2-peek-t' }, title)),
      h('button', { class: 'pbv-icon', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: PBV_X, onclick: close })),
    h('div', { class: 'st2-peek-b' }, ...pairs.slice(1).map(([l, v]) => h('div', { class: 'tpl-prop' }, h('span', { class: 'tpl-prop-l' }, l),
      h('span', { class: 'tpl-prop-v' }, ...[].concat(v))))));
  document.body.append(el);
  addEventListener('keydown', key, true);
  setTimeout(() => addEventListener('mousedown', function off(e) { if (!el.isConnected) return removeEventListener('mousedown', off, true);
    if (!el.contains(e.target) && !e.target.closest('.menu')) { removeEventListener('mousedown', off, true); close(); } }, true), 0);
}

/* a short form: one setting a row, its name on the left and the control across the rest */
function st2Form(title, rows) {
  return h('div', { class: 'pb mx st2-form' },
    h('header', { class: 'lib-head pb-head' }, h('h1', { class: 'view-title' }, title)),
    h('div', { class: 'st2-rows' }, ...rows.map(([label, control, hint]) => h('div', { class: 'st2-row' },
      h('div', { class: 'st2-row-l' }, h('span', { class: 'st2-row-n' }, label), hint ? h('span', { class: 'st2-row-s' }, hint) : null),
      h('div', { class: 'st2-row-c' }, control)))));
}
const st2In = (obj, k, ph) => h('input', { class: 'mx-rqf-in st2-in', type: 'text', value: obj[k] || '', placeholder: ph || '',
  oninput: (e) => { obj[k] = e.target.value; save(); } });

/* ── the pages ── */
const ST2_PAGES = {
  profile: () => {
    const d = mxData(); d.me ||= { name: USER.name, email: 'roger.bennett@lumen.io', title: 'General Counsel', tz: 'London (GMT)', signoff: 'Roger' };
    return st2Form('Profile', [
      ['Photo', h('span', { class: 'st2-me' }, mxFace(USER.name, 'pb-av st2-me-av'), h('button', { class: 'btn', type: 'button', onclick: () => pbToast('Choose a photo') }, 'Change'))],
      ['Name', st2In(d.me, 'name')], ['Email', h('span', { class: 'st2-ro' }, d.me.email), 'Set by single sign-on.'],
      ['Title', st2In(d.me, 'title')], ['Time zone', st2In(d.me, 'tz')],
      ['Sign-off', st2In(d.me, 'signoff'), 'How replies sent for you end.']]);
  },
  general: () => {
    const d = mxData();
    d.ws ||= { name: 'Lumen Legal', company: 'Lumen Analytics Ltd', domain: 'lumen.io', mailbox: 'legal@lumen.io', tz: 'London (GMT+1)', days: 'Monday to Friday' };
    return st2Form('General', [
      ['Workspace name', st2In(d.ws, 'name'), 'Requesters see it on their requests.'],
      ['Email domain', st2In(d.ws, 'domain'), 'People with this domain can ask legal.'],
      ['Legal mailbox', st2In(d.ws, 'mailbox'), 'Replies by email come from here.'],
      ['Time zone', st2In(d.ws, 'tz'), 'Due dates and reminders use it.'],
      ['Working days', st2In(d.ws, 'days'), 'Service levels count these days.']]);
  },
  notifications: () => st2List({ key: 'notifications', title: 'Notifications', label: 'Notifications', remove: false, items: () => st2Data().notifications,
    view: { all: 'All modules', tabs: [...new Set(st2Data().notifications.map(x => x.mod))].map(m => ({ k: m, label: m })), of: (x) => x.mod },
    cols: [{ key: 'name', label: 'When', track: 'minmax(260px, 2.6fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'mod', label: 'Module', track: 'minmax(110px, 1fr)', cell: (x) => x.mod },
      { key: 'app', label: 'In the app', track: 'minmax(90px, .8fr)', cell: (x) => st2Sw(x, 'app'), v: (x) => x.app ? 0 : 1 },
      { key: 'email', label: 'Email', track: 'minmax(80px, .7fr)', cell: (x) => st2Sw(x, 'email'), v: (x) => x.email ? 0 : 1 },
      { key: 'teams', label: 'Teams', track: 'minmax(80px, .7fr)', cell: (x) => st2Sw(x, 'teams'), v: (x) => x.teams ? 0 : 1 }] }),
  types: () => {
    const rows = (MX.settings.types ||= TPL_TYPE_GROUPS.flatMap(([g, items]) => items.map(([name, ab]) => ({ id: 'ty-' + ab, name, ab, group: g }))));
    const tpls = () => mxData().templates || [], pbs = () => pbList();
    return st2List({ key: 'types', title: 'Contract types', label: 'Contract types', noun: 'Contract type', cta: st2Cta('New Type'), items: () => rows,
      view: { all: 'All groups', tabs: TPL_TYPE_GROUPS.map(([g]) => ({ k: g, label: g })), of: (x) => x.group },
      cols: [{ key: 'name', label: 'Name', track: 'minmax(220px, 2.2fr)', cell: (x) => [h('span', { class: 'tpl-abbr' }, x.ab), h('span', { class: 'pb-row-name' }, x.name)], v: (x) => x.name },
        { key: 'group', label: 'Group', track: 'minmax(130px, 1.2fr)', cell: (x) => x.group },
        { key: 'tpl', label: 'Templates', num: true, track: 'minmax(80px, .8fr)', cell: (x) => String(tpls().filter(t => mxTplType(t) === x.name).length), v: (x) => tpls().filter(t => mxTplType(t) === x.name).length },
        { key: 'pb', label: 'Playbooks', num: true, track: 'minmax(80px, .8fr)', cell: (x) => String(pbs().filter(p => pbProp(p, 'type') === x.name).length), v: (x) => pbs().filter(p => pbProp(p, 'type') === x.name).length }] });
  },
  entities: () => st2List({ key: 'entities', title: 'Legal entities', label: 'Legal entities', noun: 'Legal entity', cta: st2Cta('New Entity'), items: () => st2Data().entities,
    cols: [{ key: 'name', label: 'Name', track: 'minmax(220px, 2fr)', cell: (x) => [h('span', { class: 'pb-row-name' }, x.name), x.def ? st2Tag('Default') : null], v: (x) => x.name },
      { key: 'juris', label: 'Jurisdiction', track: 'minmax(150px, 1.3fr)', cell: (x) => st2Juris(x.juris), v: (x) => x.juris },
      { key: 'reg', label: 'Registration', track: 'minmax(150px, 1.3fr)', cell: (x) => x.reg },
      { key: 'office', label: 'Office', track: 'minmax(110px, 1fr)', cell: (x) => x.office },
      { key: 'signers', label: 'Can sign', num: true, track: 'minmax(80px, .7fr)', cell: (x) => String(st2Data().signing.filter(s => s.entity === x.name || s.entity === 'All entities').length),
        v: (x) => st2Data().signing.filter(s => s.entity === x.name || s.entity === 'All entities').length }] }),
  signing: () => st2List({ key: 'signing', title: 'Signing authority', label: 'Signing authority', noun: 'Signing authority', cta: st2Cta('New Authority'), items: () => st2Data().signing,
    view: { all: 'All entities', tabs: ['All entities', ...st2Data().entities.map(e => e.name)].map(k => ({ k, label: k === 'All entities' ? 'Every entity' : k })), of: (x) => x.entity },
    cols: [{ key: 'name', label: 'Person', track: 'minmax(170px, 1.5fr)', cell: (x) => mxPerson(x.name), v: (x) => x.name },
      { key: 'entity', label: 'For', track: 'minmax(170px, 1.5fr)', cell: (x) => x.entity },
      { key: 'upTo', label: 'Up to', track: 'minmax(110px, 1fr)', cell: (x) => x.upTo },
      { key: 'types', label: 'Contracts', track: 'minmax(130px, 1.1fr)', cell: (x) => x.types },
      { key: 'since', label: 'Since', cls: 'pb-td-when', track: 'minmax(100px, .9fr)', cell: (x) => pbWhen(x.since), v: (x) => x.since }] }),
  ai: () => st2List({ key: 'ai', title: 'AI', label: 'AI tasks', noun: 'AI task', remove: false, items: () => st2Data().ai,
    view: { all: 'All modules', tabs: [...new Set(st2Data().ai.map(x => x.mod))].map(m => ({ k: m, label: m })), of: (x) => x.mod },
    cols: [{ key: 'name', label: 'Task', track: 'minmax(280px, 2.8fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'mod', label: 'Module', track: 'minmax(110px, 1fr)', cell: (x) => x.mod },
      { key: 'mode', label: 'Works', track: 'minmax(140px, 1.1fr)', cell: (x) => st2Mode(x), v: (x) => ['own', 'ask', 'off'].indexOf(x.mode) },
      { key: 'by', label: 'Changed by', track: 'minmax(140px, 1.1fr)', cell: (x) => mxPerson(x.by), v: (x) => x.by },
      { key: 'updated', label: 'Changed', cls: 'pb-td-when', track: 'minmax(90px, .8fr)', cell: (x) => pbWhen(x.updated), v: (x) => x.updated }] }),
  'request-types': () => {
    const det = stDetails(), rows = (MX.settings.rtypes ||= Object.keys(det).map((name, i) => ({ id: 'rt-' + i, name, on: true })));
    const owner = (name) => (typeof mxRules === 'function' && mxRules().find(r => r.on && r.assign && JSON.stringify(r.when).includes(name))?.assign) || null;
    const count = (name) => mxIntake().filter(r => r.type === name).length;
    return st2List({ key: 'request-types', title: ST2_MIN ? 'Request Types' : 'Request types', label: 'Request types', noun: 'Request type', cta: st2Cta('New Type'), items: () => rows,
      cols: [{ key: 'name', label: 'Type', track: 'minmax(150px, 1.2fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
        { key: 'needs', label: 'Asks the requester for', track: 'minmax(280px, 2.8fr)', cell: (x) => st2Faint((det[x.name] || []).join(', ')), v: (x) => (det[x.name] || []).join(' ') },
        { key: 'owner', label: 'Usually goes to', track: 'minmax(150px, 1.2fr)', cell: (x) => owner(x.name) ? mxPerson(owner(x.name)) : st2Faint('The routing rules'), v: (x) => owner(x.name) || '~' },
        { key: 'n', label: 'Requests', num: true, track: 'minmax(80px, .7fr)', cell: (x) => String(count(x.name)), v: (x) => count(x.name) },
        { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] });
  },
  rules: () => {
    if (typeof RR_ON !== 'undefined' && RR_ON) return rrRulesPage();   // enterprise routing (23 Nov)
    const rules = mxRules();
    const repaint = () => st2Paint?.();
    return st2List({ key: 'rules', title: ST2_MIN ? 'Routing Rules' : 'Routing rules', label: 'Routing rules', noun: 'Routing rule', items: () => rules,
      cta: h('div', { class: 'rx-ctas' }, rxModeBtn(), mxCta('New Rule', () => mxRuleDialog(null, repaint))), open: (x) => mxRuleDialog(x, repaint),
      view: { all: 'All rules', tabs: [{ k: 'on', label: 'On' }, { k: 'off', label: 'Off' }], of: (x) => x.on ? 'on' : 'off' },
      cols: [{ key: 'n', label: '#', track: '44px', cell: (x) => h('span', { class: 'mx-req-id' }, String(rules.indexOf(x) + 1)), v: (x) => rules.indexOf(x) },
        { key: 'name', label: 'Rule', track: 'minmax(150px, 1.3fr)', cell: (x) => h('span', { class: 'pb-row-name' + (x.on ? '' : ' is-off') }, x.name), v: (x) => x.name },
        { key: 'when', label: 'When', track: 'minmax(220px, 2.2fr)', cell: (x) => st2Faint(mxRuleWhen(x)), v: (x) => mxRuleWhen(x) },
        { key: 'assign', label: 'Assign to', track: 'minmax(170px, 1.4fr)', cell: (x) => rxRuleTeam(x) ? [h('span', { class: 'rx-team-mk', html: MI(ST2_IC.people) }), h('span', { class: 'pb-owner-n' }, rxRuleTeam(x).name), h('span', { class: 'rx-faint' }, RX_METHOD[rxRuleTeam(x).method])]
          : x.assign ? mxPerson(x.assign) : x.handle === 'clavia' ? st2Faint('No one') : st2Faint('Most room'), v: (x) => x.team || x.assign || '~' },
        { key: 'handle', label: 'Handled by', track: 'minmax(180px, 1.5fr)', cell: (x) => h('span', { class: 'mx-rule-h' }, x.handle !== 'lawyer' ? quillEl('static', { cls: 'mx-rule-q' }) : null, MX_RULE_HANDLING[x.handle].label), v: (x) => x.handle },
        { key: 'due', label: 'Due in', track: 'minmax(70px, .7fr)', cell: (x) => mxPlural(x.dueIn, 'day'), v: (x) => x.dueIn },
        { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] });
  },
  channels: () => {
    const asks = ST_CONNECTORS.filter(c => c.group === 'asks');
    const count = (c) => mxIntake().filter(r => r.source === c.id).length;
    return st2List({ key: 'channels', title: 'Channels', label: 'Channels', remove: false, items: () => asks, open: (c) => stGo('connectors/' + c.id),
      cols: [{ key: 'name', label: 'Channel', track: 'minmax(170px, 1.4fr)', cell: (c) => [stMark(c, 'is-xs'), h('span', { class: 'pb-row-name' }, c.name)], v: (c) => c.name },
        { key: 'where', label: 'Where people ask', track: 'minmax(240px, 2.4fr)', cell: (c) => st2Faint((stConn(c.id).see || []).join(', ') || 'Not set up'), v: (c) => (stConn(c.id).see || []).join(' ') },
        { key: 'n', label: 'Requests', num: true, track: 'minmax(80px, .7fr)', cell: (c) => String(count(c)), v: (c) => count(c) },
        { key: 'st', label: 'Status', track: 'minmax(130px, 1fr)', cell: (c) => stState(c) || st2Faint('Not connected'), v: (c) => stConn(c.id).st }] });
  },
  service: () => st2List({ key: 'service', title: ST2_MIN ? 'SLA Management' : 'Service levels', label: 'Service levels', noun: 'Service level', cta: st2Cta('New Service Level'), items: () => st2Data().service,
    view: { all: 'All priorities', tabs: [{ k: 'Standard', label: 'Standard' }, { k: 'Urgent', label: 'Urgent' }], of: (x) => x.pri },
    groups: [{ key: 'type', label: 'Request type', of: (x) => x.type }],
    cols: [{ key: 'type', label: 'Request type', track: 'minmax(160px, 1.4fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.type), v: (x) => x.type },
      { key: 'pri', label: 'Priority', track: 'minmax(100px, .9fr)', cell: (x) => x.pri === 'Urgent' ? st2Tag('Urgent', 'warn') : 'Standard', v: (x) => x.pri },
      { key: 'first', label: 'First reply within', track: 'minmax(140px, 1.2fr)', cell: (x) => x.first },
      { key: 'done', label: 'Done within', track: 'minmax(140px, 1.2fr)', cell: (x) => x.done },
      { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] }),
  'pb-approvals': () => st2Approvals('pb-approvals', 'pbApprovals', 'playbook'),
  'tpl-approvals': () => st2Approvals('tpl-approvals', 'tplApprovals', 'template'),
  escalations: () => st2List({ key: 'escalations', title: 'Escalations', label: 'Escalations', noun: 'Escalation', cta: st2Cta('New Escalation'), items: () => st2Data().escalations,
    cols: [{ key: 'name', label: 'When a review has', track: 'minmax(250px, 2.4fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'value', label: 'Contract value', track: 'minmax(130px, 1.1fr)', cell: (x) => x.value },
      { key: 'who', label: 'Approved by', track: 'minmax(150px, 1.3fr)', cell: (x) => mxPerson(x.who), v: (x) => x.who },
      { key: 'due', label: 'Within', track: 'minmax(120px, 1fr)', cell: (x) => x.due },
      { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] }),
  matching: () => st2List({ key: 'matching', title: 'Playbook matching', label: 'Playbook matching', remove: false, items: () => pbList(), open: (p) => pbView(p),
    view: { all: 'All status', tabs: ['live', 'draft', 'archived'].map(k => ({ k, label: PB_STATUS[k].label })), of: (p) => p.status },
    cols: [{ key: 'type', label: 'Contract type', track: 'minmax(200px, 1.8fr)', cell: (p) => h('span', { class: 'pb-row-name' }, pbProp(p, 'type')), v: (p) => pbProp(p, 'type') },
      { key: 'pb', label: 'Reviewed with', track: 'minmax(200px, 1.8fr)', cell: (p) => [h('span', { class: 'st2-pbmk', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24">' + KIND_ICON.playbook + '</svg>' }), h('span', {}, p.name)], v: (p) => p.name },
      { key: 'juris', label: 'Jurisdiction', track: 'minmax(140px, 1.2fr)', cell: (p) => st2Juris(pbProp(p, 'jurisdiction')), v: (p) => pbProp(p, 'jurisdiction') },
      { key: 'status', label: 'Status', track: 'minmax(110px, 1fr)', cell: (p) => h('span', { class: 'mx-st' }, h('span', { class: 'pb-st', 'data-st': p.status }, h('span', { class: 'pb-st-ic', html: PB_STATUS[p.status].svg })), PB_STATUS[p.status].label), v: (p) => p.status },
      { key: 'owner', label: 'Owner', track: 'minmax(140px, 1.2fr)', cell: (p) => mxPerson(p.owner), v: (p) => p.owner }] }),
  'house-style': () => st2List({ key: 'house-style', title: 'House style', label: 'House styles', noun: 'House style', cta: st2Cta('New Style'), items: () => st2Data().houseStyle,
    cols: [{ key: 'name', label: 'Name', track: 'minmax(170px, 1.5fr)', cell: (x) => [h('span', { class: 'pb-row-name' }, x.name), x.def ? st2Tag('Default') : null], v: (x) => x.name },
      { key: 'entity', label: 'Letterhead', track: 'minmax(170px, 1.5fr)', cell: (x) => x.entity },
      { key: 'font', label: 'Font', track: 'minmax(150px, 1.3fr)', cell: (x) => x.font },
      { key: 'numbering', label: 'Numbering', track: 'minmax(110px, 1fr)', cell: (x) => x.numbering },
      { key: 'count', label: 'Templates', num: true, track: 'minmax(80px, .7fr)', cell: (x) => String(x.count), v: (x) => x.count }] }),
  columns: () => {
    const rows = () => [...RT_TEMPLATES, ...(state.rtTpls || [])];
    return st2List({ key: 'columns', title: 'Column templates', label: 'Column templates', noun: 'Column template', remove: false, items: rows,
      cta: st2Cta('New Template'),
      view: { all: 'All areas', tabs: [...new Set(RT_TEMPLATES.map(x => x.area))].map(a => ({ k: a, label: a })), of: (x) => x.area },
      cols: [{ key: 'name', label: 'Name', track: 'minmax(250px, 2.4fr)', cell: (x) => [mxTile('rtable'), h('span', { class: 'pb-row-name' }, x.name)], v: (x) => x.name },
        { key: 'area', label: 'Area', track: 'minmax(110px, 1fr)', cell: (x) => x.area || 'Saved by the team' },
        { key: 'cols', label: 'Columns', num: true, track: 'minmax(80px, .7fr)', cell: (x) => String(x.cols?.length || 0), v: (x) => x.cols?.length || 0 },
        { key: 'used', label: 'Tables made', num: true, track: 'minmax(90px, .8fr)', cell: (x) => String(x.used || 0), v: (x) => x.used || 0 }] });
  },
  retention: () => st2List({ key: 'retention', title: 'Retention', label: 'Retention', noun: 'Retention policy', cta: st2Cta('New Policy'), items: () => st2Data().retention,
    cols: [{ key: 'name', label: 'Applies to', track: 'minmax(200px, 1.8fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'keep', label: 'Kept for', track: 'minmax(200px, 1.8fr)', cell: (x) => x.keep },
      { key: 'then', label: 'Then', track: 'minmax(90px, .8fr)', cell: (x) => x.then },
      { key: 'by', label: 'Changed by', track: 'minmax(140px, 1.2fr)', cell: (x) => mxPerson(x.by), v: (x) => x.by },
      { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] }),
  sources: () => st2List({ key: 'sources', title: 'Sources', label: 'Sources', noun: 'Source', cta: st2Cta('Add Source'), items: () => st2Data().sources,
    view: { all: 'All sources', tabs: [{ k: 'on', label: 'Watching' }, { k: 'off', label: 'Paused' }], of: (x) => x.on ? 'on' : 'off' },
    cols: [{ key: 'name', label: 'Source', track: 'minmax(230px, 2.2fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'juris', label: 'Jurisdiction', track: 'minmax(150px, 1.3fr)', cell: (x) => st2Juris(x.juris), v: (x) => x.juris },
      { key: 'covers', label: 'Covers', track: 'minmax(190px, 1.7fr)', cell: (x) => st2Faint(x.covers), v: (x) => x.covers },
      { key: 'every', label: 'Checked', track: 'minmax(80px, .7fr)', cell: (x) => x.every },
      { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] }),
  delivery: () => st2List({ key: 'delivery', title: 'Delivery', label: 'Deliveries', noun: 'Delivery', cta: st2Cta('New Delivery'), items: () => st2Data().delivery,
    cols: [{ key: 'name', label: 'Name', track: 'minmax(200px, 1.8fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'to', label: 'Goes to', track: 'minmax(150px, 1.3fr)', cell: (x) => x.to === 'Legal team' ? x.to : mxPerson(x.to), v: (x) => x.to },
      { key: 'when', label: 'When', track: 'minmax(180px, 1.5fr)', cell: (x) => x.when },
      { key: 'where', label: 'Where', track: 'minmax(80px, .7fr)', cell: (x) => x.where },
      { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] }),
  connectors: () => {
    const state3 = (c) => { const s = stConn(c.id).st; return s === 'on' ? 'on' : s === 'off' ? 'off' : 'attention'; };
    return st2List({ key: 'connectors', title: 'Connectors', label: 'Connectors', remove: false, items: () => ST_CONNECTORS, open: (c) => stGo('connectors/' + c.id),
      view: { all: 'All connectors', tabs: [{ k: 'on', label: 'Connected' }, { k: 'attention', label: 'Needs attention' }, { k: 'off', label: 'Not connected' }], of: state3 },
      groups: [{ key: 'group', label: 'Where it fits', of: (c) => ST_GROUPS.find(g => g.k === c.group)?.label, order: (v) => ST_GROUPS.findIndex(g => g.label === v) }],
      cols: [{ key: 'name', label: 'Name', track: 'minmax(170px, 1.4fr)', cell: (c) => [stMark(c, 'is-xs'), h('span', { class: 'pb-row-name' }, c.name)], v: (c) => c.name },
        { key: 'what', label: 'What it does', track: 'minmax(280px, 2.8fr)', cell: (c) => st2Faint(c.tagline), v: (c) => c.tagline },
        { key: 'uses', label: 'Used in', track: 'minmax(130px, 1.1fr)', cell: (c) => c.uses.map(u => ST_USES[u]).join(', ') },
        { key: 'st', label: 'Status', track: 'minmax(130px, 1fr)', cell: (c) => stState(c) || st2Faint('Not connected'), v: (c) => ['on', 'attention', 'off'].indexOf(state3(c)) }] });
  },
  api: () => st2List({ key: 'api', title: 'API keys', label: 'API keys', noun: 'API key', cta: st2Cta('New Key'), items: () => st2Data().api,
    cols: [{ key: 'name', label: 'Name', track: 'minmax(190px, 1.7fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'access', label: 'Access', track: 'minmax(120px, 1fr)', cell: (x) => x.access },
      { key: 'by', label: 'Created by', track: 'minmax(140px, 1.2fr)', cell: (x) => mxPerson(x.by), v: (x) => x.by },
      { key: 'used', label: 'Last used', cls: 'pb-td-when', track: 'minmax(100px, .9fr)', cell: (x) => pbWhen(x.used), v: (x) => x.used },
      { key: 'made', label: 'Created', cls: 'pb-td-when', track: 'minmax(100px, .9fr)', cell: (x) => pbWhen(x.made), v: (x) => x.made }] }),
  webhooks: () => st2List({ key: 'webhooks', title: 'Webhooks', label: 'Webhooks', noun: 'Webhook', cta: st2Cta('New Webhook'), items: () => st2Data().webhooks,
    cols: [{ key: 'name', label: 'Address', track: 'minmax(240px, 2.2fr)', cell: (x) => h('span', { class: 'pb-row-name st2-mono' }, x.name), v: (x) => x.name },
      { key: 'events', label: 'Sends', track: 'minmax(220px, 2fr)', cell: (x) => st2Faint(x.events), v: (x) => x.events },
      { key: 'st', label: 'Status', track: 'minmax(130px, 1fr)', cell: (x) => x.st === 'ok' ? st2Dot('Delivering', 'ok') : st2Dot('Failing', 'bad'), v: (x) => x.st },
      { key: 'last', label: 'Last sent', cls: 'pb-td-when', track: 'minmax(100px, .9fr)', cell: (x) => pbWhen(x.last), v: (x) => x.last }] }),
  members: () => {
    const all = stMembers();
    return st2List({ key: 'members', title: 'Members', label: 'Members', noun: 'Member', items: () => all,
      cta: mxCta('Invite', () => stInvite(() => st2Paint?.())),
      view: { all: 'All roles', tabs: [...ST_ROLE_ORDER.map(k => ({ k, label: ST_ROLES[k].label + 's' })), { k: 'invited', label: 'Invited' }], of: (m) => m.invited ? 'invited' : m.role },
      cols: [{ key: 'name', label: 'Name', track: 'minmax(190px, 1.7fr)', cell: (m) => m.invited ? [h('span', { class: 'pb-row-name' }, m.email)] : mxPerson(m.name), v: (m) => m.name || m.email },
        { key: 'email', label: 'Email', track: 'minmax(200px, 1.7fr)', cell: (m) => st2Faint(m.email), v: (m) => m.email },
        { key: 'role', label: 'Role', track: 'minmax(110px, 1fr)', cell: (m) => ST_ROLES[m.role].label, v: (m) => ST_ROLE_ORDER.indexOf(m.role) },
        { key: 'st', label: 'Status', track: 'minmax(110px, 1fr)', cell: (m) => m.invited ? st2Dot('Invited', 'wait') : st2Dot('Active', 'ok'), v: (m) => m.invited ? 1 : 0 },
        { key: 'joined', label: 'Joined', cls: 'pb-td-when', track: 'minmax(100px, .9fr)', cell: (m) => m.invited ? '' : pbWhen(m.joined), v: (m) => m.joined || m.invited || '' }] });
  },
  roles: () => {
    const all = stMembers();
    const rows = ST_ROLE_ORDER.map(k => ({ id: 'role-' + k, k, ...ST_ROLES[k] }));
    return st2List({ key: 'roles', title: 'Roles', label: 'Roles', noun: 'Role', remove: false, items: () => rows,
      cols: [{ key: 'name', label: 'Role', track: 'minmax(150px, 1.2fr)', cell: (r) => [h('span', { class: 'st2-role-g', html: MI(ST_ROLE_GLYPH[r.k]) }), h('span', { class: 'pb-row-name' }, r.label)], v: (r) => ST_ROLE_ORDER.indexOf(r.k) },
        { key: 'say', label: 'Can', track: 'minmax(340px, 3.4fr)', cell: (r) => st2Faint(r.say), v: (r) => r.say },
        { key: 'n', label: 'Members', num: true, track: 'minmax(80px, .7fr)', cell: (r) => String(all.filter(m => !m.invited && m.role === r.k).length), v: (r) => all.filter(m => !m.invited && m.role === r.k).length }] });
  },
  security: () => st2List({ key: 'security', title: 'Security', label: 'Security settings', noun: 'Security', remove: false, items: () => st2Data().security,
    cols: [{ key: 'name', label: 'Setting', track: 'minmax(200px, 1.7fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'value', label: 'Set to', track: 'minmax(260px, 2.4fr)', cell: (x) => x.value },
      { key: 'by', label: 'Changed by', track: 'minmax(140px, 1.2fr)', cell: (x) => mxPerson(x.by), v: (x) => x.by },
      { key: 'updated', label: 'Changed', cls: 'pb-td-when', track: 'minmax(100px, .9fr)', cell: (x) => pbWhen(x.updated), v: (x) => x.updated }] }),
  audit: () => st2List({ key: 'audit', title: 'Audit log', label: 'Audit log', noun: 'Event', remove: false, items: () => st2Data().audit,
    view: { all: 'All modules', tabs: [...new Set(st2Data().audit.map(x => x.mod))].map(m => ({ k: m, label: m })), of: (x) => x.mod },
    drops: ['who'], filters: [{ key: 'who', label: 'Person', find: true, of: (x) => x.who, mark: (v) => mxFace(v, 'pb-av mx-fpop-av') }],
    cols: [{ key: 'when', label: 'When', cls: 'pb-td-when', track: 'minmax(120px, 1fr)', cell: (x) => pbWhen(x.when), v: (x) => x.when },
      { key: 'who', label: 'Who', track: 'minmax(150px, 1.2fr)', cell: (x) => mxPerson(x.who), v: (x) => x.who },
      { key: 'what', label: 'What', track: 'minmax(320px, 3.2fr)', cell: (x) => x.what },
      { key: 'mod', label: 'Where', track: 'minmax(120px, 1fr)', cell: (x) => x.mod }] }),
};

/* ── assignment by workload (routing-engine.js) ── */
/* how work reaches people: assigned on arrival, or suggested for someone to assign */
function rxModeBtn() {
  const D = rxData();
  const SAY = { auto: ['Assign automatically', 'Requests go to whoever has the most room as they arrive.'], suggest: ['Suggest only', 'Clavia suggests who; a person assigns.'] };
  const b = h('button', { class: 'mx-dd rx-mode', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation();
    menu(b, Object.entries(SAY).map(([k, [label, sub]]) => ({ label, sub, tick: D.mode === k, run: () => { D.mode = k; save(); paint();
      pbToast(k === 'auto' ? 'New requests are assigned as they arrive' : 'Clavia suggests; someone assigns'); } }))); } });
  const paint = () => b.replaceChildren(h('span', { class: 'rx-mode-l' }, 'Assignment'), SAY[D.mode][0], h('span', { class: 'mx-dd-c', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>' }));
  paint();
  return b;
}
const rxPts = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
/* a number you change in place: minus, the number, plus */
function rxStep(x, k, after, min = 0, max = 60) {
  const v = h('span', { class: 'rx-step-v' }, String(x[k]));
  const set = (d) => { x[k] = Math.max(min, Math.min(max, x[k] + d)); v.textContent = String(x[k]); save(); after?.(); };
  return h('span', { class: 'rx-step', onclick: (e) => e.stopPropagation() },
    h('button', { class: 'rx-step-b', type: 'button', 'aria-label': 'Less', disabled: x[k] <= min, onclick: () => set(-1) }, '−'), v,
    h('button', { class: 'rx-step-b', type: 'button', 'aria-label': 'More', onclick: () => set(1) }, '+'));
}
Object.assign(ST2_PAGES, {
  teams: () => {
    const D = rxData();
    const open = (t) => mxIntake().filter(r => rxOpen(r) && t.members.includes(r.attorney) && t.takes.includes(r.type)).length;
    const methodBtn = (t) => { const b = h('button', { class: 'st2-pick', type: 'button', onclick: (e) => { e.stopPropagation();
      menu(b, [['load', 'By workload', 'Whoever has the most room'], ['turn', 'In turn', 'Each person in order'], ['lead', 'Lead first', 'The lead, unless they’re out or full']]
        .map(([k, label, sub]) => ({ label, sub, tick: t.method === k, run: () => { t.method = k; save(); st2Paint?.(); } }))); } },
      ({ load: 'By workload', turn: 'In turn', lead: 'Lead first' })[t.method], h('span', { class: 'st2-pick-c', html: PB_SVG.chev })); return b; };
    return st2List({ key: 'teams', title: 'Teams', label: 'Teams', noun: 'Team', cta: st2Cta('New Team'), items: () => D.teams,
      cols: [{ key: 'name', label: 'Team', track: 'minmax(150px, 1.1fr)', cell: (t) => h('span', { class: 'pb-row-name' }, t.name), v: (t) => t.name },
        { key: 'members', label: 'People', track: 'minmax(220px, 1.9fr)', cell: (t) => st2Faces(t.members), v: (t) => t.members.join(' ') },
        { key: 'takes', label: 'Takes', track: 'minmax(200px, 1.8fr)', cell: (t) => st2Faint(t.takes.join(', ')), v: (t) => t.takes.join(' ') },
        { key: 'method', label: 'Assigns', track: 'minmax(130px, 1fr)', cell: methodBtn, v: (t) => t.method },
        { key: 'lead', label: 'Lead', track: 'minmax(150px, 1.2fr)', cell: (t) => mxPerson(t.lead), v: (t) => t.lead },
        { key: 'open', label: 'Open', num: true, track: 'minmax(60px, .6fr)', cell: (t) => String(open(t)), v: open }] });
  },
  workload: () => {
    const D = rxData();
    const rows = () => Object.keys(D.people).map(n => ({ id: 'p-' + n, n, ...D.people[n] }));
    const teamsOf = (n) => D.teams.filter(t => t.members.includes(n)).map(t => t.name);
    const repaint = () => st2Paint?.();
    /* away for a while: a few spans, then work due before they're back moves */
    const markAway = (x, days, why) => {
      const was = D.away.slice(), had = structuredClone(mxIntake().map(r => [r.id, r.attorney, (r.activity || []).length]));
      D.away = D.away.filter(a => a.who !== x.n || new Date(a.to) < Date.now());
      D.away.push({ who: x.n, from: rxIso(0), to: rxIso(days, 23), why, src: 'hand' });
      const moved = rxRebalance({ quiet: true, only: x.n }); save(); repaint();
      pbToast(moved.length ? `${x.n.split(' ')[0]} is out. ${moved.length === 1 ? `${moved[0].id} moved to ${moved[0].to.split(' ')[0]}` : `${moved.length} requests moved`}` : `${x.n.split(' ')[0]} is out. Nothing due before they’re back.`,
        { label: 'Undo', run: () => { D.away = was; const by = new Map(had.map(([id, a, n]) => [id, [a, n]]));
          for (const r of mxIntake()) { const [a, n] = by.get(r.id) || []; if (a !== undefined) { r.attorney = a; r.activity.length = n; } }
          D.log = D.log.filter(m => !moved.includes(m)); save(); repaint(); } });
    };
    const back = (x) => { D.away = D.away.filter(a => !(a.who === x.n && new Date(a.from) <= Date.now() && new Date(a.to) >= Date.now())); save(); repaint(); pbToast(`${x.n.split(' ')[0]} is back`); };
    return st2List({ key: 'workload', title: ST2_MIN ? 'Capacity' : 'Workload', label: 'People', noun: 'Person', items: rows, remove: false,
      cta: h('div', { class: 'rx-ctas' }, h('span', { class: 'rx-cal' }, h('img', { src: brandSrc('outlook'), alt: '' }), 'Time off from Outlook calendars')),
      view: { all: 'Everyone', tabs: [{ k: 'ok', label: 'Available' }, { k: 'full', label: 'At capacity' }, { k: 'away', label: 'Out' }], of: (x) => rxState(x.n).k },
      cols: [{ key: 'n', label: 'Person', track: 'minmax(170px, 1.4fr)', cell: (x) => mxPerson(x.n), v: (x) => x.n },
        { key: 'teams', label: 'Teams', track: 'minmax(150px, 1.2fr)', cell: (x) => st2Faint(teamsOf(x.n).join(', ') || x.note || '—'), v: (x) => teamsOf(x.n).join(' ') },
        { key: 'load', label: 'This week', track: 'minmax(190px, 1.5fr)', cell: (x) => { if (!x.takes) return st2Faint('Doesn’t take requests'); const l = rxLoad(x.n);
          return h('span', { class: 'rx-load' }, rxBar(l), h('span', { class: 'rx-load-t' }, `${l.pts} of ${l.cap}`)); }, v: (x) => x.takes ? rxLoad(x.n).pct : -1 },
        { key: 'cap', label: 'Capacity', track: 'minmax(110px, .9fr)', cell: (x) => x.takes ? rxStep(D.people[x.n], 'cap', repaint, 1) : '', v: (x) => x.cap },
        { key: 'state', label: 'Status', track: 'minmax(190px, 1.5fr)', cell: (x) => { const s = rxState(x.n);
          return s.k === 'none' ? '' : h('span', { class: 'rx-st' }, st2Dot(s.say, s.k === 'ok' ? 'ok' : s.k === 'away' ? 'wait' : 'bad'),
            s.a ? h('span', { class: 'rx-st-src', 'data-tip': s.a.src === 'outlook' ? `${s.a.why} · from Outlook` : `${s.a.why} · marked by hand` },
              s.a.src === 'outlook' ? h('img', { src: brandSrc('outlook'), alt: 'Outlook' }) : null) : null); }, v: (x) => ['ok', 'full', 'away', 'none'].indexOf(rxState(x.n).k) },
        { key: 'next', label: 'Next time off', track: 'minmax(150px, 1.2fr)', cell: (x) => { const a = D.away.filter(a => a.who === x.n && new Date(a.from) > Date.now()).sort((a, b) => a.from.localeCompare(b.from))[0];
          return a ? st2Faint(`${rxDay(a.from)} to ${rxDay(a.to)}`) : ''; }, v: (x) => (D.away.find(a => a.who === x.n && new Date(a.from) > Date.now()) || {}).from || '~' },
        { key: 'backup', label: 'Backup', track: 'minmax(150px, 1.2fr)', cell: (x) => x.backup ? mxPerson(x.backup) : '', v: (x) => x.backup || '~' }],
      menu: (x) => !x.takes ? [] : [
        rxAway(x.n) ? { label: 'Mark as back', run: () => back(x) } : null,
        { label: 'Out today', run: () => markAway(x, 0, 'Out of office') },
        { label: 'Out until Friday', run: () => { const d = rxToday(); let n = 0; while (d.getDay() !== 5) { d.setDate(d.getDate() + 1); n++; } markAway(x, n, 'Out of office'); } },
        { label: 'Out for two weeks', run: () => markAway(x, 13, 'Annual leave') },
        { rule: true },
        { label: 'Change backup…', icon: 'person', run: () => setTimeout(() => mxPersonPicker(document.querySelector(`.pb-row[data-id="p-${x.n}"] .pb-row-more`) || document.body, MX_LEGAL.filter(p => p.name !== x.n), (p) => { D.people[x.n].backup = p.name; save(); repaint(); }), 0) },
        { label: 'Rebalance now', run: () => { const m = rxRebalance({ only: x.n }); if (!m.length) pbToast(`Nothing to move for ${x.n.split(' ')[0]}`); repaint(); } },
      ].filter(Boolean) });
  },
  complexity: () => {
    const D = rxData();
    const rows = () => [...D.weights.map(w => ({ ...w, kind: 'base', ref: w })), ...D.adds.map(a => ({ ...a, kind: 'add', ref: a }))];
    const count = (w) => w.kind === 'add' ? '' : String(mxIntake().filter(r => rxOpen(r) && rxWeightOf(r).w?.id === w.id).length);
    return st2List({ key: 'complexity', title: 'Complexity', label: 'Complexity', noun: 'Weight', remove: false, items: rows, cta: st2Cta('New Weight'),
      view: { all: 'All weights', tabs: [{ k: 'base', label: 'By kind of request' }, { k: 'add', label: 'Added on top' }], of: (x) => x.kind },
      groups: [{ key: 'kind', label: 'Kind', of: (x) => x.kind, label_of: (k) => k === 'base' ? 'By kind of request' : 'Added on top', order: (k) => k === 'base' ? 0 : 1 }],
      cols: [{ key: 'label', label: 'Request', track: 'minmax(230px, 2fr)', cell: (x) => [h('span', { class: 'pb-row-name' }, x.label), x.kind === 'add' ? st2Tag('Added on top') : null], v: (x) => (x.kind === 'add' ? 'z' : '') + x.label },
        { key: 'pts', label: 'Points', track: 'minmax(120px, .9fr)', cell: (x) => [rxStep(x.ref, 'pts', () => st2Paint?.(), x.kind === 'add' ? 0 : 1, 20)], v: (x) => x.pts },
        { key: 'eg', label: 'For example', track: 'minmax(260px, 2.4fr)', cell: (x) => st2Faint(x.eg || ''), v: (x) => x.eg || '' },
        { key: 'open', label: 'Open now', num: true, track: 'minmax(80px, .7fr)', cell: count, v: (x) => +count(x) || 0 },
        { key: 'on', label: 'On', track: '56px', cell: (x) => x.kind === 'add' ? st2Sw(x.ref, 'on') : '', v: (x) => x.on === false ? 1 : 0 }] });
  },
  reassignment: () => {
    const D = rxData();
    return st2List({ key: 'reassignment', title: 'Reassignment', label: 'Reassignment', noun: 'When work moves', remove: false, items: () => D.moves,
      cta: h('div', { class: 'rx-ctas' }, h('button', { class: 'btn', type: 'button', onclick: () => { const m = rxRebalance(); if (!m.length) pbToast('Nothing needs to move'); st2Paint?.(); } }, 'Run Now')),
      cols: [{ key: 'when', label: 'When', track: 'minmax(250px, 2.1fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.when), v: (x) => x.when },
        { key: 'what', label: 'Moves', track: 'minmax(230px, 1.9fr)', cell: (x) => st2Faint(x.what), v: (x) => x.what },
        { key: 'to', label: 'To', track: 'minmax(200px, 1.6fr)', cell: (x) => x.to },
        { key: 'tell', label: 'Tells', track: 'minmax(190px, 1.5fr)', cell: (x) => st2Faint(x.tell), v: (x) => x.tell },
        { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] });
  },
});

/* the approval flow, the same page for playbooks and templates */
function st2Approvals(key, dataKey, noun) {
  return st2List({ key, title: 'Approval flow', label: 'Approval steps', noun: 'Approval step', cta: st2Cta('New Step'), items: () => st2Data()[dataKey],
    cols: [{ key: 'name', label: 'Needs approval when', track: 'minmax(250px, 2.4fr)', cell: (x) => h('span', { class: 'pb-row-name' }, x.name), v: (x) => x.name },
      { key: 'who', label: 'Approved by', track: 'minmax(190px, 1.6fr)', cell: (x) => st2Faces(x.who), v: (x) => x.who.join(' ') },
      { key: 'order', label: 'Who must approve', track: 'minmax(150px, 1.2fr)', cell: (x) => x.order },
      { key: 'scope', label: noun === 'playbook' ? 'Playbooks' : 'Templates', track: 'minmax(170px, 1.4fr)', cell: (x) => st2Faint(x.scope), v: (x) => x.scope },
      { key: 'on', label: 'On', track: '56px', cell: (x) => st2Sw(x, 'on'), v: (x) => x.on ? 0 : 1 }] });
}

/* ── the view ── */
function settingsV2View() {
  let sec = MX.settings.open || 'general';
  const [top0, sub] = sec.split('/');
  const top = ST2_OLD[top0] || top0;
  if (state.view !== 'settings') return h('div');
  document.getElementById('app').dataset.stLight = String(ST2_LIGHT);
  document.getElementById('app').dataset.stSteel = String(ST2_STEEL);
  st2Rail(top);
  document.querySelector('.st2-peek')?.remove();
  const body = top === 'connectors' && sub ? h('div', { class: 'st2-old' }, stConnectorPage(stOf(sub)) || ST2_PAGES.connectors())
    : top === 'rules' && sub && typeof RR_ON !== 'undefined' && RR_ON ? rrRulePage(sub)
    : sub && window.ST2_SUB?.[top] ? ST2_SUB[top](sub)   // sub-pages registered by a module (Obligations setup, 1 Dec)
    : (ST2_PAGES[top] || ST2_PAGES.general)();
  return h('div', { class: 'st2' }, body);
}
