/* ==================================================================
   Review Tables (19 Nov)

   Ask the same questions of many documents. One row a document, one
   column a question, and every answer tied to the passage it came from.

   Made the way a playbook is made: New Review Table opens a chat, you
   add the documents and say what you need, and the table opens beside
   the conversation as an artifact. It runs on three documents first so
   the questions can be checked before they run on all of them. Answers
   are verified, flagged and commented on cell by cell; a table connected
   to a vault notices new documents, and Sync adds only those, keeping
   every verified answer as it is. Publish puts a version in front of
   the team.

   Scripted for now: the seeded tables carry their real answers; a new
   column or a new document gets its answer from the subject library in
   review-tables-data.js. The seam for a real reader.
================================================================== */

/* 4 Dec: the list, the table page and every interaction on them follow the shared Clavia
   prototype (review table, scratchpad page.html). False brings back the table as an artifact. */
const RT_MATCH = true;


MX.tables = { open: null, list: { tab: 'all', find: '', sort: { key: 'updated', dir: -1 } } };
const RT = { flash: null, view: null, show: 'all', find: '', panel: null, incoming: {} };
const RT_SES = {};
const RT_SAMPLE = 3;

function rtData() {
  if (!state.rt || state.rtSeedV !== RT_SEED_V) { state.rt = structuredClone(RT_SEED); state.rtSeedV = RT_SEED_V; save(); }
  return state.rt;
}
const rtFind = (id) => rtData().find(t => t.id === id) || null;
const rtKey = (d, c) => d.id + '|' + c.id;
const rtTpls = () => [...RT_TEMPLATES, ...(state.rtTpls || [])];
const rtDate = (iso) => { const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
const rtShort = (n) => n.replace(/\.[a-z0-9]{2,4}$/i, '');

/* ── versions ─────────────────────────────────────────────────── */
const rtSnap = (t) => structuredClone({ name: t.name, cols: t.cols, docs: t.docs, cells: t.cells, marks: t.marks });
function rtEnsureVersions(t) {
  if (Array.isArray(t.versions) && t.versions.length) return;
  const snap = rtSnap(t);
  if (t.id === 'northwind') {
    /* the hero has a history: first run, a column added, the checks */
    t.versions = [
      { name: 'First run', when: '12 Nov', by: 'Assistant', snap },
      { name: 'Added Exclusivity', when: '14 Nov', by: 'Assistant', snap },
      { name: 'Change of control checked', when: '18 Nov', by: 'Grace Coleman', snap: structuredClone(snap) },
    ];
    t.published = 2;
  } else {
    t.versions = [{ name: 'First run', when: rtDate(t.updated), by: 'Assistant', snap }];
    if (t.status === 'live' && t.published == null) t.published = 0;
  }
}
/* a hand change (a verify, a comment, an edit) keeps the newest version in step */
function rtSyncVer(t) {
  rtEnsureVersions(t);
  t.versions[t.versions.length - 1].snap = rtSnap(t);
  t.updated = mxNow(); save();
}
/* a change asked for in chat: made, then kept as a new version */
function rtBump(t, name, change) {
  rtEnsureVersions(t);
  change?.(t);
  t.updated = mxNow();
  t.versions.push({ name, when: 'Just now', by: 'Assistant', snap: rtSnap(t) });
  save();
  rtArtifact(t).vi = null;
  return t.versions.length;
}
function rtFollowRestore(t) {
  if ((t.syncedVer || t.versions.length) >= t.versions.length) { t.syncedVer = t.versions.length; return; }
  const s = structuredClone(t.versions[t.versions.length - 1].snap);
  Object.assign(t, { name: s.name, cols: s.cols, docs: s.docs, cells: s.cells, marks: s.marks });
  t.syncedVer = t.versions.length; save();
}

/* ── answers ──────────────────────────────────────────────────── */
const rtHash = (s) => { let x = 7; for (const ch of s) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
const rtPick = (pool, seed) => pool[rtHash(seed) % pool.length];
/* what a document is called once the file type and the paper type are taken off */
const RT_PAPER = /\b(agreement|msa|nda|dpa|lease|order|amendment|addendum|licen[cs]e|policy|contract|redline|form|terms|schedule|sow|code|certificates?|rules|register)\b/i;
const rtParty = (name) => {
  const base = rtShort(name).replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const parts = base.split(/\s+[–—-]\s+/).map(x => x.trim()).filter(Boolean);
  /* "Customer MSA – Harbor Retail" and "Ironclad Logistics – Supplier Agreement": the party is the part that is not a kind of paper */
  return (parts.find(x => !RT_PAPER.test(x)) || parts[parts.length - 1] || base).replace(/\bv\d+\b/i, '').trim();
};
/* answers for the template columns no subject covers, for a document the seed does not know */
const RT_TPL_POOL = {
  coc: [['None', 'Whole document', 'No clause refers to a change of control.'],
    ['Consent required', 'Assignment and change of control', 'A change of control of Supplier requires Customer’s prior written consent.'],
    ['Notice only', 'Assignment and change of control', 'Supplier shall notify Customer within thirty (30) days after a change of control.'],
    ['Terminate right', 'Termination', 'Customer may terminate on written notice within sixty (60) days of a change of control of Supplier.']],
  asg: [['Consent required', 'Assignment', 'Neither party may assign this Agreement without the prior written consent of the other.'],
    ['Free to affiliates', 'Assignment', 'Either party may assign this Agreement to an Affiliate on written notice.']],
  exp: [['31 Mar 2028', 'Term', 'This Agreement continues until 31 March 2028.'], ['30 Jun 2027, renews yearly', 'Term', 'The Term ends on 30 June 2027 and renews for twelve-month periods.'],
    ['31 Dec 2027', 'Term', 'The Initial Term ends on 31 December 2027.']],
  exc: [['No', 'Whole document', 'No clause gives exclusivity or restricts who either party may deal with.']],
  breach: [['Without undue delay', 'Personal data breaches', 'Processor shall notify Controller without undue delay after becoming aware of a breach.'],
    ['72 hours', 'Personal data breaches', 'Processor shall notify Controller within seventy-two (72) hours.']],
  subp: [['Published list, 30 days', 'Sub-processors', 'Processor will update its published list at least thirty (30) days in advance.']],
  pb: [['Meets', 'DPA playbook', 'Both terms are our standard position.'], ['Within fallback', 'DPA playbook', 'One term uses the agreed fallback.']],
  brk: [['None', 'Whole document', 'The lease has no break option.'], ['Year five, 6 months’ notice', 'Break', 'The Tenant may break on the fifth anniversary on six months’ notice.']],
  rent: [['£140,000', 'Particulars', 'Rent: £140,000 a year, exclusive of VAT.']],
  review: [['Fifth anniversary', 'Rent review', 'The rent is reviewed on the fifth anniversary of the Term start.']],
  mutual: [['Yes', 'Confidentiality', 'Each party may disclose Confidential Information to the other.']],
  period: [['3 years', 'Term', 'The obligations last three (3) years from the Effective Date.'], ['2 years', 'Term', 'The obligations last two (2) years from disclosure.']],
  price: [['No', 'Charges', 'The Charges are fixed for the Term.'], ['Yes, on 60 days’ notice', 'Charges', 'Supplier may change its prices on sixty (60) days’ notice.']],
  term: [['36 months', 'Term', 'The Initial Term is thirty-six (36) months.']],
};
function rtAnswer(t, d, c) {
  const have = t.cells[d.id]?.[c.id];
  if (have) return have;
  const seed = d.name + c.id;
  /* a document's own answer, when it has one: just synced in, or as the seed read it */
  let a = RT.incoming[d.id]?.[c.id] || RT_SEED.find(x => x.id === t.id)?.cells[d.id]?.[c.id] || rtKnown(d.name, c.key);
  if (a) { (t.cells[d.id] ||= {})[c.id] = a; return a; }
  if (c.key === 'cp') a = [rtParty(d.name), 'Parties · p. 1', `This Agreement is made between us and ${rtParty(d.name)}.`];
  else if (c.key === 'type') {
    const k = /amend|addend/i.test(d.name) ? 'Amendment' : /lease/i.test(d.name) ? 'Lease' : /licen/i.test(d.name) ? 'Licence'
      : /reseller|partner/i.test(d.name) ? 'Partner' : /supplier|hosting|services/i.test(d.name) ? 'Supplier' : 'Customer';
    a = [k, 'Recitals · p. 1', 'The recitals describe what the agreement is for.'];
  } else {
    const sub = RT_SUBJECTS.find(s => s.key === (c.subject || c.key));
    const pool = c.pool || sub?.pool || RT_TPL_POOL[c.key] || RT_GENERIC_POOL;
    a = rtPick(pool, seed);
    /* a pool clause is cited to the page it would be on in a document this long */
    if (!/p\. \d/.test(a[1]) && a[1] !== 'Whole document' && !/playbook/i.test(a[1])) a = [a[0], `${a[1]} · p. ${2 + rtHash(seed) % Math.max(2, (d.pages || 12) - 2)}`, a[2]];
  }
  (t.cells[d.id] ||= {})[c.id] = a;
  return a;
}
/* the same document, read for another table, already answers the same question */
function rtKnown(name, key) {
  for (const x of RT_SEED) {
    const d = x.docs.find(y => y.name === name);
    const c = d && x.cols.find(y => y.key === key);
    if (c && x.cells[d.id]?.[c.id]) return x.cells[d.id][c.id];
  }
  return null;
}
/* has this cell been asked yet? A sample leaves the rest of the rows for later. */
const rtRan = (t, d, c) => !!t.cells[d.id]?.[c.id];

/* ── the artifact ─────────────────────────────────────────────── */
const rtArtId = (t) => 'rtable-' + t.id;
function rtArtifact(t) {
  rtEnsureVersions(t);
  const id = rtArtId(t);
  let a = ARTIFACTS[id];
  if (!a) {
    a = ARTIFACTS[id] = {
      id, kind: 'rtable', rtId: t.id, ext: 'xlsx',
      get name() { return rtFind(this.rtId)?.name || 'Untitled review table'; },
      set name(v) { const x = rtFind(this.rtId); if (x) { x.name = v; rtSyncVer(x); } },
      session: () => rtSession(rtFind(a.rtId)),
      onPublish: (btn, repaint) => rtPublishPop(rtFind(a.rtId), btn, repaint),
      pubInfo: () => rtPubInfo(rtFind(a.rtId)),
      onDelete: () => { const x = rtFind(a.rtId); closeArtifact?.(); if (x) { const d = rtData(); d.splice(d.indexOf(x), 1); save(); go('tables'); } },
    };
  }
  a.versions = t.versions;
  if (a.vi != null && a.vi >= t.versions.length) a.vi = null;
  return a;
}
function rtArtifactById(id) {
  const m = /^rtable-(.+)$/.exec(id);
  const t = m && rtFind(m[1]);
  return t ? rtArtifact(t) : null;
}
/* Read it: the table takes the window, over the list */
function rtView(t) {
  if (RT_MATCH) return mxOpen('tables', t.id);
  const a = rtArtifact(t);
  a.vi = null;
  if (state.view !== 'tables' || MX.tables.open) { MX.tables.open = null; go('tables'); }
  openArtifact(a, { full: true });
  setArtifactHash(a);
}
/* Change it: the conversation on the left, the table beside it */
function rtEditInChat(t, intro) {
  const a = rtArtifact(t);
  a.vi = null;
  openSession(rtSession(t, intro));
  queueMicrotask(() => openArtifact(a));
}
/* repaint the table if it is showing, or open it */
function rtRefresh(t, { open = false } = {}) {
  if (RT.view?.t === t && RT.view.el.isConnected) return RT.view.paint();
  if (open || document.getElementById('main')?.dataset.artifact === 'open') openArtifact(rtArtifact(t));
}

function rtRender(a) {
  const t = rtFind(a.rtId);
  if (!t) return h('div', { class: 'pbv-gone' }, 'This review table has been deleted.');
  rtEnsureVersions(t);
  rtFollowRestore(t);
  const latest = isCurrentVersion(a);
  const src = latest ? t : Object.assign(structuredClone(versionOf(a).snap), { id: t.id, pending: [], vault: t.vault, synced: t.synced });
  const body = rtTableEl(src, { ro: !latest, live: latest ? t : null });
  return { body, lead: [h('span', { class: 'pbv-kind', 'aria-hidden': 'true', html: kindMark('rtable') })],
    onClose: () => { if (RT.view?.el === body) RT.view = null; } };
}

/* ── glyphs ───────────────────────────────────────────────────── */
const RT_IC = {
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  date: '<rect x="3.8" y="5" width="16.4" height="14.5" rx="2.2"/><path d="M3.8 9.6h16.4M8.5 3.4v3.2M15.5 3.4v3.2"/>',
  number: '<path d="M9 4 7 20M17 4l-2 16M4.5 9h15M3.5 15h15"/>',
  yesno: '<circle cx="12" cy="12" r="8.2"/><path d="m8.3 12.3 2.5 2.5 4.9-5.2"/>',
  tag: '<path d="M3.5 12.2V4.8a1.3 1.3 0 0 1 1.3-1.3h7.4l8.3 8.3a1.3 1.3 0 0 1 0 1.8l-6.6 6.6a1.3 1.3 0 0 1-1.8 0z"/><circle cx="8" cy="8" r="1.3"/>',
  quote: '<path d="M9.5 7.5H6.2a1.7 1.7 0 0 0-1.7 1.7v2.6a1.7 1.7 0 0 0 1.7 1.7h3.3v-6zM9.5 13.5c0 2-1.2 3.2-3.2 3.6M19.5 7.5h-3.3a1.7 1.7 0 0 0-1.7 1.7v2.6a1.7 1.7 0 0 0 1.7 1.7h3.3v-6zM19.5 13.5c0 2-1.2 3.2-3.2 3.6"/>',
  playbook: '<rect x="4.5" y="3" width="15" height="18" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  check: '<path d="m5.5 12.5 4 4 9-9.5"/>',
  flag: '<path d="M5.5 21V4.5M5.5 4.5h11l-2.3 4 2.3 4h-11"/>',
  cmt: '<path d="M6.8 4.8h10.4a3 3 0 0 1 3 3v5.9a3 3 0 0 1-3 3h-5.1L8 20.2v-3.5H6.8a3 3 0 0 1-3-3V7.8a3 3 0 0 1 3-3z"/>',
  sync: '<path d="M19.5 8.5A8 8 0 0 0 5 7.2M4.5 15.5A8 8 0 0 0 19 16.8"/><path d="M19.8 3.8v4.7h-4.7M4.2 20.2v-4.7h4.7"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  doc: '<path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8.5z"/><path d="M13.5 3.5v5h5"/>',
};
const rtSvg = (k, cls = 'rvt-ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RT_IC[k]}</svg>`;
const RT_TYPE = { text: 'Text', tag: 'Classify', date: 'Date', number: 'Number', yesno: 'Yes / No', quote: 'Verbatim', playbook: 'Against a playbook' };
function rtGlyphs() {
  mxGlyphs();
  if (GLYPHS.rerun) return;
  GLYPHS.rerun = RT_IC.sync;
  GLYPHS.editq = '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 5.5l3 3"/>';
  GLYPHS.sortaz = '<path d="M7 4v16M7 20l-3-3M7 20l3-3M13 5h7M13 10h5M13 15h3"/>';
  GLYPHS.sortza = '<path d="M7 20V4M7 4 4 7M7 4l3 3M13 5h3M13 10h5M13 15h7"/>';
  GLYPHS.verify = RT_IC.yesno;
  GLYPHS.flagit = RT_IC.flag;
  GLYPHS.chatit = RT_IC.cmt;
}

/* a tag answer: the word, and a dot in the colour it carries */
function rtTag(c, v) {
  const tone = c.opts?.[v];
  if (!tone) return h('span', { class: 'rvt-v' }, v);
  return h('span', { class: 'rvt-tag', 'data-tone': tone }, v);
}
const rtPage = (ref) => /p\. ?(\d+)/.exec(ref || '')?.[1];

/* ==================================================================
   The table
================================================================== */
function rtTableEl(t, { ro = false, live = null } = {}) {
  const el = h('div', { class: 'rvt' + (ro ? ' is-ro' : '') });
  const view = { t: live || t, el, paint: null, cell: null };
  if (live) RT.view = view;
  RT.show = 'all'; RT.find = '';
  const mk = (k) => t.marks[k] || null;
  const setMark = (k, patch) => {
    const m = { ...(t.marks[k] || {}), ...patch };
    for (const x of Object.keys(m)) if (m[x] == null) delete m[x];
    if (Object.keys(m).length) t.marks[k] = m; else delete t.marks[k];
    rtSyncVer(t);
  };

  /* ── the bar: where the documents come from, and whether that is up to date ── */
  const bar = h('div', { class: 'rvt-bar' });
  const paintBar = () => {
    const v = t.vault && mxVault(t.vault);
    const srcBtn = h('button', { class: 'rvt-src', type: 'button', 'aria-haspopup': 'menu', 'data-tip': ro ? null : 'Documents',
      onclick: (e) => { if (!ro) { e.stopPropagation(); sourceMenu(e.currentTarget); } } },
      h('span', { class: 'rvt-src-ic', html: v ? (v.source === 'upload' ? MX_VAULT_MARK : pbBrand(v.source)) : PB_UPLOAD }),
      h('span', { class: 'rvt-src-n' }, v ? v.name : 'Uploaded documents'),
      h('span', { class: 'rvt-src-c' }, mxPlural(t.docs.length, 'document')));
    const pend = (t.pending || []).length;
    const sync = ro ? null : pend
      ? h('span', { class: 'rvt-sync is-out' },
          h('span', { class: 'rvt-sync-chip', 'data-tip': 'Added to the Repository since the last sync' }, `${mxPlural(pend, 'new document')}`),
          h('button', { class: 'rvt-sync-btn', type: 'button', 'data-tip': 'Read only the new documents. Verified answers stay as they are.', onclick: () => rtDoSync(view.t) }, h('span', { html: rtSvg('sync') }), 'Sync'))
      : t.vault ? h('span', { class: 'rvt-sync', 'data-tip': 'Last synced ' + rtDate(t.synced || t.updated) }, h('span', { html: rtSvg('check', 'rvt-ic rvt-ic-ok') }), 'Up to date') : null;
    const show = h('button', { class: 'rvt-show', type: 'button', 'aria-haspopup': 'menu',
      onclick: (e) => { e.stopPropagation(); showMenu(e.currentTarget); } },
      RT_SHOW[RT.show], h('span', { class: 'rvt-chev', html: PB_SVG.chev }));
    const find = h('label', { class: 'rvt-find' + (RT.find ? ' is-on' : '') }, h('span', { class: 'rvt-find-ic', html: PB_SVG.search }),
      h('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search the table', value: RT.find,
        oninput: (e) => { RT.find = e.target.value.trim().toLowerCase(); paintRows(); } }));
    bar.replaceChildren(h('div', { class: 'rvt-bar-l' }, srcBtn, sync), h('div', { class: 'rvt-bar-r' }, show, find));
  };
  const RT_SHOW = { all: 'All rows', review: 'Not verified', flagged: 'Flagged', comments: 'With comments', changed: 'Changed by sync' };
  const showMenu = (anchor) => menu(anchor, Object.entries(RT_SHOW).map(([k, label]) => ({ label, tick: RT.show === k,
    run: () => { RT.show = k; paintBar(); paintRows(); } })));

  const sourceMenu = (anchor) => {
    rtGlyphs();
    const pick = h('input', { type: 'file', multiple: true, hidden: true,
      onchange: (e) => { const n = [...e.target.files].map(f => f.name); e.target.value = ''; if (n.length) rtAddDocs(view.t, n.map(name => ({ name }))); } });
    el.append(pick);
    menu(anchor, [
      { label: 'Upload files', icon: 'download', run: () => pick.click() },
      { label: 'Add from Repository', icon: 'files', run: () => rtPickVault((v) => rtAddDocs(view.t, rtVaultDocs(v), v)) },
      { rule: true },
      ...Object.entries(PB_SOURCES).slice(0, 3).map(([id, s]) => ({ label: 'From ' + s.name, html: pbBrand(id),
        run: () => sourcePicker(id, (names) => rtAddDocs(view.t, names.map(name => ({ name })))) })),
    ]);
  };

  /* ── the sample: three documents first ── */
  const sample = h('div', { class: 'rvt-sample', hidden: true });
  const paintSample = () => {
    const colS = t.cols.find(c => c.sample);
    const left = t.docs.filter(d => t.cols.some(c => !rtRan(t, d, c))).length;
    const on = !ro && left > 0 && (t.sample || colS);
    sample.hidden = !on;
    if (!on) return;
    const n = t.docs.length - left;
    sample.replaceChildren(
      h('span', { class: 'rvt-sample-ic', html: rtSvg('yesno') }),
      h('span', { class: 'rvt-sample-t' }, h('b', {}, 'Sample run'), ' · ', colS && !t.sample
        ? `${colS.label} ran on ${n} of ${t.docs.length} documents. Check them, then run the rest.`
        : `Ran on ${n} of ${t.docs.length} documents. Check them, then run the rest.`),
      h('button', { class: 'btn btn--primary rvt-sample-go', type: 'button', onclick: () => rtRunAll(view.t) }, `Run on all ${t.docs.length}`));
  };

  /* ── the grid ── */
  const table = h('table', { class: 'rvt-t' });
  const scroll = h('div', { class: 'rvt-scroll', onscroll: () => scroll.classList.toggle('is-x', scroll.scrollLeft > 0) }, table);
  const foot = h('div', { class: 'rvt-foot' });
  const panel = h('aside', { class: 'rvt-panel', hidden: true, 'aria-label': 'Answer' });

  const colHead = (c) => {
    const th = h('th', { class: 'rvt-th', 'data-col': c.id, scope: 'col' },
      h('button', { class: 'rvt-th-b', type: 'button', 'data-tip': ro ? null : c.q, disabled: ro || null,
        onclick: (e) => { e.stopPropagation(); colMenu(e.currentTarget, c); } },
        h('span', { class: 'rvt-th-ic', html: rtSvg(c.type in RT_IC ? c.type : 'text') }),
        h('span', { class: 'rvt-th-t' }, c.label),
        c.sample ? h('span', { class: 'rvt-th-s' }, 'Sample') : null));
    if (RT.flash?.col === c.id) { th.classList.add('is-flash'); }
    return th;
  };
  const colMenu = (anchor, c) => {
    rtGlyphs();
    const i = t.cols.indexOf(c);
    menu(anchor, [
      { label: 'Edit question', icon: 'editq', run: () => rtColPop(anchor, view.t, c) },
      { label: 'Run again', icon: 'rerun', run: () => rtRerun(view.t, c) },
      { label: 'Verify all in this column', icon: 'verify', run: () => {
        let n = 0;
        for (const d of t.docs) if (rtRan(t, d, c) && mk(rtKey(d, c))?.state !== 'verified') { setMark(rtKey(d, c), { state: 'verified', by: USER.name, when: mxNow(), note: null }); n++; }
        paintRows(); paintFoot(); pbToast(n ? `Verified ${mxPlural(n, 'answer')} in ${c.label}` : `Every answer in ${c.label} is already verified`);
      } },
      { rule: true },
      { label: 'Sort A to Z', icon: 'sortaz', run: () => { RT.sort = { col: c.id, dir: 1 }; paintRows(); } },
      { label: 'Sort Z to A', icon: 'sortza', run: () => { RT.sort = { col: c.id, dir: -1 }; paintRows(); } },
      { rule: true },
      { label: 'Delete column', icon: 'trash', danger: true, run: () => {
        t.cols.splice(i, 1); rtSyncVer(t); paint();
        pbToast(`Deleted the ${c.label} column`, { label: 'Undo', run: () => { t.cols.splice(i, 0, c); rtSyncVer(t); paint(); } });
      } },
    ]);
  };

  const paintHead = () => {
    const add = ro ? null : h('th', { class: 'rvt-th rvt-th-add' },
      h('button', { class: 'rvt-add', type: 'button', 'aria-label': 'Add column', 'data-tip': 'Add Column', html: rtSvg('plus'),
        onclick: (e) => { e.stopPropagation(); rtColPop(e.currentTarget, view.t, null); } }));
    return h('thead', {}, h('tr', {},
      h('th', { class: 'rvt-th rvt-th-n', scope: 'col' }, '#'),
      h('th', { class: 'rvt-th rvt-th-doc', scope: 'col' }, h('span', { class: 'rvt-th-b is-static' },
        h('span', { class: 'rvt-th-ic', html: rtSvg('doc') }), h('span', { class: 'rvt-th-t' }, 'Document'))),
      ...t.cols.map(colHead), add ?? h('th', { class: 'rvt-th rvt-th-add' })));
  };

  /* one answer, with what has been done to it */
  const cellInner = (d, c) => {
    const k = rtKey(d, c), m = mk(k);
    if (!rtRan(t, d, c)) return [h('span', { class: 'rvt-none' })];
    const [v, ref] = t.cells[d.id][c.id];
    const tail = h('span', { class: 'rvt-tail' });
    if (m?.amended) tail.append(h('span', { class: 'rvt-amend', 'data-tip': `${m.amended.from} says ${m.amended.v}` }, 'Changed'));
    const p = rtPage(ref);
    /* who the party is and what the paper is need no page; every answer that is a term does */
    if (p && c.key !== 'cp' && c.key !== 'type') tail.append(h('span', { class: 'rvt-ref', 'data-tip': ref }, 'p. ' + p));
    if (m?.state === 'flagged') tail.append(h('span', { class: 'rvt-st is-flag', 'data-tip': m.note || `Flagged by ${m.by}`, html: rtSvg('flag') }));
    if (m?.state === 'verified') tail.append(h('span', { class: 'rvt-st is-ok', 'data-tip': `${m.edited ? 'Edited and verified' : 'Verified'} by ${m.by}`, html: rtSvg('check') }));
    return [c.opts && (c.type === 'tag' || c.type === 'playbook') ? rtTag(c, v) : h('span', { class: 'rvt-v' }, v), tail];
  };
  const cellEl = (d, c) => {
    const k = rtKey(d, c), m = mk(k);
    const td = h('td', { class: 'rvt-td' + (m?.state === 'verified' ? ' is-ok' : '') + (m?.state === 'flagged' ? ' is-flag' : '')
      + (m?.comments?.length ? ' has-cmt' : '') + (m?.edited ? ' is-edited' : '')
      + (rtRan(t, d, c) ? '' : ' is-empty') + (RT.panel?.k === k ? ' is-sel' : ''), 'data-k': k,
      onclick: () => { if (rtRan(t, d, c)) openPanel(d, c); } },
      h('span', { class: 'rvt-cell' }, ...cellInner(d, c)));
    if (!ro && rtRan(t, d, c)) td.append(h('span', { class: 'rvt-acts' },
      h('button', { class: 'rvt-act' + (m?.state === 'verified' ? ' is-on' : ''), type: 'button', 'aria-label': 'Verify', 'data-tip': m?.state === 'verified' ? 'Unverify' : 'Verify', html: rtSvg('check'),
        onclick: (e) => { e.stopPropagation(); toggle(d, c, 'verified'); } }),
      h('button', { class: 'rvt-act' + (m?.state === 'flagged' ? ' is-on is-flag' : ''), type: 'button', 'aria-label': 'Flag', 'data-tip': m?.state === 'flagged' ? 'Unflag' : 'Flag', html: rtSvg('flag'),
        onclick: (e) => { e.stopPropagation(); toggle(d, c, 'flagged'); } }),
      h('button', { class: 'rvt-act', type: 'button', 'aria-label': 'Comment', 'data-tip': 'Comment', html: rtSvg('cmt'),
        onclick: (e) => { e.stopPropagation(); openPanel(d, c, { comment: true }); } })));
    return td;
  };
  const paintCell = (k) => {
    const td = table.querySelector(`td[data-k="${CSS.escape(k)}"]`);
    if (!td) return;
    const [di, ci] = k.split('|');
    const d = t.docs.find(x => x.id === di), c = t.cols.find(x => x.id === ci);
    if (!d || !c) return;
    const n = cellEl(d, c);
    if (td.classList.contains('is-running')) n.classList.add('is-landed');
    td.replaceWith(n);
  };
  view.cell = paintCell;
  const toggle = (d, c, st) => {
    const k = rtKey(d, c), m = mk(k);
    const on = m?.state === st;
    setMark(k, { state: on ? null : st, by: on ? null : USER.name, when: on ? null : mxNow(), note: on || st !== 'flagged' ? null : m?.note });
    paintCell(k); paintFoot();
    if (RT.panel?.k === k) openPanel(d, c);
  };

  const rowsOf = () => {
    let docs = t.docs.slice();
    const has = (d, f) => t.cols.some(c => f(mk(rtKey(d, c)), c));
    if (RT.show === 'review') docs = docs.filter(d => has(d, (m, c) => rtRan(t, d, c) && m?.state !== 'verified'));
    if (RT.show === 'flagged') docs = docs.filter(d => has(d, (m) => m?.state === 'flagged'));
    if (RT.show === 'comments') docs = docs.filter(d => has(d, (m) => m?.comments?.length));
    if (RT.show === 'changed') docs = docs.filter(d => d.fresh || has(d, (m) => m?.amended));
    if (RT.find) docs = docs.filter(d => (d.name + ' ' + t.cols.map(c => t.cells[d.id]?.[c.id]?.[0] || '').join(' ')).toLowerCase().includes(RT.find));
    if (RT.sort && t.cols.some(c => c.id === RT.sort.col)) {
      const v = (d) => (t.cells[d.id]?.[RT.sort.col]?.[0] || '￿').toLowerCase();
      docs.sort((a, b) => v(a) < v(b) ? -RT.sort.dir : v(a) > v(b) ? RT.sort.dir : 0);
    }
    return docs;
  };
  const tbody = h('tbody');
  const paintRows = () => {
    const docs = rowsOf();
    tbody.replaceChildren(...docs.map((d) => h('tr', { class: 'rvt-tr' + (d.fresh ? ' is-fresh' : ''), 'data-doc': d.id },
      h('td', { class: 'rvt-td rvt-n' }, String(t.docs.indexOf(d) + 1)),
      h('td', { class: 'rvt-td rvt-doc', onclick: () => openPanel(d, t.cols[0]) },
        h('span', { class: 'rvt-doc-in' }, d.fresh ? h('span', { class: 'rvt-new', 'data-tip': 'New since the last sync' }) : null,
          h('span', { class: 'rvt-doc-ic', html: rtSvg('doc') }), h('span', { class: 'rvt-doc-n', title: d.name }, rtShort(d.name)))),
      ...t.cols.map(c => cellEl(d, c)),
      h('td', { class: 'rvt-td rvt-pad' }))));
    if (!docs.length) tbody.append(h('tr', {}, h('td', { class: 'rvt-empty', colspan: String(t.cols.length + 3) },
      t.docs.length ? 'Nothing matches.' : 'No documents yet. Add them from the documents menu above, or drop them on the chat.')));
  };

  const paintFoot = () => {
    let ok = 0, fl = 0, cm = 0;
    for (const [k, m] of Object.entries(t.marks)) {
      if (!t.docs.some(d => k.startsWith(d.id + '|'))) continue;
      if (m.state === 'verified') ok++; if (m.state === 'flagged') fl++; cm += m.comments?.length || 0;
    }
    const total = t.docs.reduce((n, d) => n + t.cols.filter(c => rtRan(t, d, c)).length, 0);
    const f = (n, word, k, tone) => h('button', { class: 'rvt-count' + (RT.show === k ? ' is-on' : ''), type: 'button', disabled: !n || null,
      onclick: () => { RT.show = RT.show === k ? 'all' : k; paintBar(); paintRows(); paintFoot(); } },
      tone ? h('span', { class: 'rvt-count-dot', style: `background:${tone}` }) : null, `${n} ${word}`);
    foot.replaceChildren(
      h('span', { class: 'rvt-foot-l' }, `${mxPlural(t.docs.length, 'document')} · ${mxPlural(t.cols.length, 'column')} · ${mxPlural(total, 'answer')}`),
      h('span', { class: 'rvt-foot-r' }, f(ok, 'verified', 'review', RT_TONE.green), f(fl, 'flagged', 'flagged', RT_TONE.red), f(cm, cm === 1 ? 'comment' : 'comments', 'comments')));
  };

  /* ── the answer, opened: its passage, what has been done to it, the rest of the document ── */
  let offKey = null;
  const closePanel = () => {
    RT.panel = null; panel.hidden = true; el.classList.remove('has-panel');
    table.querySelectorAll('.rvt-td.is-sel').forEach(x => x.classList.remove('is-sel'));
    if (offKey) { removeEventListener('keydown', offKey, true); offKey = null; }
  };
  const openPanel = (d, c, { comment = false } = {}) => {
    const k = rtKey(d, c), m = mk(k) || {};
    RT.panel = { k };
    table.querySelectorAll('.rvt-td.is-sel').forEach(x => x.classList.remove('is-sel'));
    table.querySelector(`td[data-k="${CSS.escape(k)}"]`)?.classList.add('is-sel');
    const [v, ref, quote] = rtAnswer(t, d, c);
    const answerEl = h('div', { class: 'rvt-p-a' }, c.opts ? rtTag(c, v) : v);
    const edit = () => {
      const inp = h('input', { class: 'rvt-p-edit', value: v, 'aria-label': 'Answer',
        onkeydown: (e) => {
          if (e.key === 'Escape') { e.stopPropagation(); openPanel(d, c); }
          if (e.key === 'Enter') {
            const nv = inp.value.trim();
            if (nv && nv !== v) { t.cells[d.id][c.id] = [nv, ref, quote]; setMark(k, { state: 'verified', by: USER.name, when: mxNow(), edited: USER.name, note: null }); paintCell(k); paintFoot(); }
            openPanel(d, c);
          }
        } });
      answerEl.replaceChildren(inp); inp.focus(); inp.select();
    };
    const state = m.state === 'verified'
      ? h('p', { class: 'rvt-p-st is-ok' }, h('span', { html: rtSvg('check') }), `${m.edited ? 'Edited and verified' : 'Verified'} by ${m.by}, ${rtDate(m.when)}. Sync and Run again leave it as it is.`)
      : m.state === 'flagged'
        ? h('p', { class: 'rvt-p-st is-flag' }, h('span', { html: rtSvg('flag') }), `Flagged by ${m.by}${m.note ? ': ' + m.note : ''}`)
        : h('p', { class: 'rvt-p-st' }, 'Not verified yet.');
    const amend = m.amended ? h('div', { class: 'rvt-p-amend' },
      h('p', {}, h('b', {}, m.amended.from), ` says ${m.amended.v} (${m.amended.ref}). The verified answer stays until you choose.`),
      m.amended.quote ? h('blockquote', { class: 'rvt-p-quote' }, m.amended.quote) : null,
      h('div', { class: 'rvt-p-amend-acts' },
        h('button', { class: 'btn btn--primary', type: 'button', onclick: () => {
          t.cells[d.id][c.id] = [m.amended.v, m.amended.ref, m.amended.quote];
          setMark(k, { amended: null, state: 'verified', by: USER.name, when: mxNow() }); paintCell(k); paintFoot(); openPanel(d, c);
          pbToast(`${c.label} for ${rtParty(d.name)} now reads ${m.amended.v}`);
        } }, 'Use the new answer'),
        h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { setMark(k, { amended: null }); paintCell(k); openPanel(d, c); } }, 'Keep'))) : null;
    const box = h('textarea', { class: 'rvt-p-box', rows: '2', placeholder: 'Comment on this answer', 'aria-label': 'Comment' });
    const post = h('button', { class: 'btn', type: 'button', onclick: () => {
      const text = box.value.trim(); if (!text) return;
      setMark(k, { comments: [...(m.comments || []), { by: USER.name, when: mxNow(), text }] });
      paintCell(k); paintFoot(); openPanel(d, c);
    } }, 'Comment');
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) post.click(); });
    panel.replaceChildren(
      h('header', { class: 'rvt-p-head' },
        h('div', { class: 'rvt-p-doc' }, h('span', { class: 'rvt-p-col' }, c.label), h('h3', { class: 'rvt-p-name' }, rtShort(d.name)),
          h('span', { class: 'rvt-p-meta' }, `${d.kind || 'Document'} · ${mxPlural(d.pages || 1, 'page')}`)),
        h('button', { class: 'pb-icon-btn', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: rtSvg('close'), onclick: closePanel })),
      h('div', { class: 'rvt-p-body' },
        h('p', { class: 'rvt-p-qt' }, c.q),
        answerEl, state, amend,
        h('div', { class: 'rvt-p-src' },
          h('div', { class: 'rvt-p-lab' }, 'Source', h('span', { class: 'rvt-p-ref' }, ref)),
          h('blockquote', { class: 'rvt-p-quote' }, quote),
          h('button', { class: 'rvt-link', type: 'button', onclick: () => pbToast('Opening the document at this passage comes in the next pass.') }, 'Open document at this passage')),
        ro ? null : h('div', { class: 'rvt-p-acts' },
          h('button', { class: 'btn' + (m.state === 'verified' ? '' : ' btn--primary'), type: 'button', onclick: () => toggle(d, c, 'verified') },
            h('span', { html: rtSvg('check') }), m.state === 'verified' ? 'Unverify' : 'Verify'),
          h('button', { class: 'btn' + (m.state === 'flagged' ? ' is-on' : ''), type: 'button', onclick: () => toggle(d, c, 'flagged') },
            h('span', { html: rtSvg('flag') }), m.state === 'flagged' ? 'Unflag' : 'Flag'),
          h('button', { class: 'btn btn-quiet', type: 'button', onclick: edit }, 'Edit')),
        h('div', { class: 'rvt-p-cmts' },
          ...(m.comments || []).map(x => h('div', { class: 'rvt-p-cmt' }, faceEl(x.by, 'pb-av'),
            h('div', {}, h('div', { class: 'rvt-p-cmt-h' }, h('b', {}, x.by), h('span', {}, rtDate(x.when))), h('p', {}, x.text)))),
          ro ? null : h('div', { class: 'rvt-p-new' }, box, post)),
        h('div', { class: 'rvt-p-rest' },
          h('div', { class: 'rvt-p-lab' }, 'Other answers in this document'),
          ...t.cols.filter(x => x !== c && rtRan(t, d, x)).map(x => h('button', { class: 'rvt-p-row', type: 'button', onclick: () => openPanel(d, x) },
            h('span', { class: 'rvt-p-row-l' }, x.label), h('span', { class: 'rvt-p-row-v' }, t.cells[d.id][x.id][0]),
            mk(rtKey(d, x))?.state === 'verified' ? h('span', { class: 'rvt-p-row-ok', html: rtSvg('check') }) : null)))));
    panel.hidden = false; el.classList.add('has-panel');
    if (!offKey) { offKey = (e) => { if (e.key === 'Escape' && !e.target.closest('input, textarea')) { e.stopPropagation(); e.preventDefault(); closePanel(); } }; addEventListener('keydown', offKey, true); }
    if (comment) requestAnimationFrame(() => box.focus());
  };
  view.openPanel = (docId, colId) => { const d = t.docs.find(x => x.id === docId), c = t.cols.find(x => x.id === colId); if (d && c) openPanel(d, c); };

  const paint = () => {
    paintBar(); paintSample();
    table.replaceChildren(paintHead(), tbody);
    /* a fixed grid: every question column the same width, the document column wider */
    table.style.width = (44 + 268 + t.cols.length * 196 + 48) + 'px';
    paintRows(); paintFoot();
    if (RT.flash?.col) {
      const c = RT.flash.col; RT.flash = null;
      requestAnimationFrame(() => table.querySelector(`th[data-col="${c}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }));
    }
    if (RT.panel) { const [di, ci] = RT.panel.k.split('|'); const d = t.docs.find(x => x.id === di), c = t.cols.find(x => x.id === ci); if (d && c) openPanel(d, c); else closePanel(); }
  };
  view.paint = paint;
  view.paintSample = paintSample; view.paintFoot = paintFoot;
  el.append(bar, sample, h('div', { class: 'rvt-body' }, scroll, panel), foot);
  RT.panel = null;
  paint();
  return el;
}

/* ── running: cells answered one after another, down the rows ── */
function rtRunCells(t, pairs, done) {
  const v = RT.view?.t === t ? RT.view : null;
  pairs.forEach(([d, c]) => { const td = v?.el.querySelector(`td[data-k="${CSS.escape(rtKey(d, c))}"]`); td?.classList.add('is-running'); });
  const rows = [...new Set(pairs.map(p => p[0]))];
  pairs.forEach(([d, c]) => {
    const i = rows.indexOf(d), j = t.cols.indexOf(c);
    setTimeout(() => {
      rtAnswer(t, d, c);
      if (RT.view?.t === t) RT.view.cell(rtKey(d, c));
    }, 380 + i * 210 + j * 45);
  });
  const end = 380 + rows.length * 210 + t.cols.length * 45 + 120;
  setTimeout(() => { rtSyncVer(t); if (RT.view?.t === t) { RT.view.paintSample(); RT.view.paintFoot(); } done?.(); }, end);
  return end;
}
function rtRunAll(t, done) {
  const pairs = [];
  for (const d of t.docs) for (const c of t.cols) if (!rtRan(t, d, c)) pairs.push([d, c]);
  t.sample = null; t.cols.forEach(c => { delete c.sample; });
  if (RT.view?.t === t) RT.view.paintSample();
  if (!pairs.length) { done?.(); return 0; }
  return rtRunCells(t, pairs, () => { pbToast(`Ran on all ${t.docs.length} documents`); done?.(); });
}
/* Run again: the unverified answers are asked again; verified ones stay */
function rtRerun(t, c) {
  const pairs = t.docs.filter(d => rtRan(t, d, c) && t.marks[rtKey(d, c)]?.state !== 'verified').map(d => [d, c]);
  const kept = t.docs.filter(d => t.marks[rtKey(d, c)]?.state === 'verified').length;
  for (const [d] of pairs) delete t.cells[d.id][c.id];
  if (RT.view?.t === t) pairs.forEach(([d]) => RT.view.cell(rtKey(d, c)));
  rtRunCells(t, pairs, () => pbToast(`Ran ${c.label} again on ${mxPlural(pairs.length, 'document')}` + (kept ? `. ${kept} verified ${kept === 1 ? 'answer was' : 'answers were'} kept.` : '')));
}

/* ── documents arriving ── */
const rtVaultDocs = (v) => v.files.filter(f => !/correspondence|other/i.test(f.kind))
  .map(f => ({ name: f.name, kind: f.kind, pages: parseInt(f.size) || 12 }));
function rtAddDocs(t, list, v) {
  const fresh = list.filter(x => !t.docs.some(d => d.name === x.name))
    .map(x => ({ id: pbUid('d'), name: x.name, kind: x.kind || mxKindOf(x.name), pages: x.pages || 8 + rtHash(x.name) % 30, fresh: true }));
  if (!fresh.length) return pbToast('Those documents are already in the table');
  t.docs.push(...fresh); if (v && !t.vault) t.vault = v.id;
  rtSyncVer(t); RT.view?.t === t && RT.view.paint();
  rtRunCells(t, fresh.flatMap(d => t.cols.map(c => [d, c])), () => pbToast(`Added ${mxPlural(fresh.length, 'document')} and answered every column for ${fresh.length === 1 ? 'it' : 'them'}`));
}
function rtPickVault(done) {
  mxPick({ title: 'Choose a Folder', sub: 'Every agreement in it becomes a row.', one: true, action: 'Choose',
    groups: [{ items: mxData().vaults.map(v => ({ id: v.id, label: v.name, sub: mxPlural(v.files.length, 'file') })) }],
    onDone: ([id]) => { const v = mxVault(id); if (v) done(v); } });
}

/* Sync: only the new documents are read; a verified answer is never overwritten.
   An amendment that changes an answer marks it, and says what the amendment says. */
function rtDoSync(t, { quiet = false } = {}) {
  const pend = t.pending || [];
  if (!pend.length) { pbToast('The table is up to date'); return null; }
  t.docs.forEach(d => { delete d.fresh; });
  const fresh = pend.map(p => ({ d: { id: p.id, name: p.name, kind: p.kind, pages: p.pages, fresh: true }, p }));
  let changed = [];
  for (const { p } of fresh) {
    if (!p.amends) continue;
    const base = t.docs.find(d => d.id === p.amends.doc);
    if (!base) continue;
    for (const [cid, [v, ref]] of Object.entries(p.amends.cols)) {
      const k = base.id + '|' + cid, m = t.marks[k];
      const quote = p.cells[cid]?.[2] || '';
      if (m?.state === 'verified') { t.marks[k] = { ...m, amended: { v, ref, quote, from: rtShort(p.name) } }; changed.push({ base, cid, kept: true }); }
      else { t.cells[base.id][cid] = [v, ref, quote]; changed.push({ base, cid, kept: false }); }
    }
  }
  /* the new rows arrive empty and fill in, so you see what was read */
  fresh.forEach(({ d, p }) => { RT.incoming[d.id] = p.cells; t.cells[d.id] = {}; t.docs.push(d); });
  t.pending = [];
  t.synced = mxNow();
  if (RT.view?.t === t) RT.view.paint();
  const end = rtRunCells(t, fresh.flatMap(({ d }) => t.cols.map(c => [d, c])), () => {
    if (RT.view?.t === t) RT.view.paint();
    const kept = changed.filter(x => x.kept);
    if (!quiet) pbToast(`Synced ${mxPlural(fresh.length, 'new document')}` + (kept.length ? `. ${mxPlural(kept.length, 'verified answer')} may be out of date.` : ''));
  });
  return { fresh: fresh.map(f => f.d), changed, end };
}

/* ── a column: asked in your own words ── */
function rtSubjectOf(text) { return RT_SUBJECTS.find(s => s.re.test(text)) || null; }
function rtLabelOf(text) {
  const s = rtSubjectOf(text);
  if (s) return s.label;
  const w = text.replace(/\?+$/, '').replace(/^(what|which|when|who|how|is|are|does|do|can)\s+(is|are|the|does|do)?\s*/i, '').split(/\s+/).slice(0, 4).join(' ');
  return w ? w[0].toUpperCase() + w.slice(1) : 'New column';
}
function rtNewCol(t, { label, q, type, subject }) {
  const s = subject ? RT_SUBJECTS.find(x => x.key === subject) : rtSubjectOf(q + ' ' + label);
  let id = (s?.key || label.toLowerCase().replace(/[^a-z0-9]+/g, '-')).slice(0, 24) || 'col';
  while (t.cols.some(c => c.id === id)) id += '2';
  const c = { id, key: s?.key || id, subject: s?.key || null, label, q: q || s?.q || label, type: type || s?.type || 'text' };
  if (s?.opts && (c.type === 'tag' || c.type === s.type)) c.opts = s.opts;
  return c;
}
/* add it, run it on three documents first, or on all of them */
function rtAddCol(t, c, { sample = true } = {}) {
  t.cols.push(c);
  if (sample && t.docs.length > RT_SAMPLE) c.sample = true;
  RT.flash = { col: c.id };
  rtSyncVer(t);
  rtRefresh(t);
  const docs = sample ? t.docs.slice(0, RT_SAMPLE) : t.docs;
  return rtRunCells(t, docs.map(d => [d, c]));
}

/* the popover a column is written in */
function rtColPop(anchor, t, c) {
  if (openMenu && openMenu.dataset.for === 'rvt-col') return closeMenu();
  closeMenu();
  const editing = !!c;
  let type = c?.type || 'text';
  const q = h('textarea', { class: 'rvt-cp-q', rows: '3', placeholder: 'What do you want to know from each document?', 'aria-label': 'Question' });
  q.value = c?.q || '';
  const name = h('input', { class: 'rvt-cp-n', placeholder: 'Column name', 'aria-label': 'Column name', value: c?.label || '' });
  let named = !!c;
  name.addEventListener('input', () => { named = !!name.value.trim(); });
  q.addEventListener('input', () => {
    if (!named) name.value = q.value.trim() ? rtLabelOf(q.value) : '';
    const s = rtSubjectOf(q.value); if (s && !editing) { type = s.type; paintType(); }
    sync();
  });
  /* the formats open in the popover itself, so it never goes away while you choose */
  const types = h('div', { class: 'rvt-cp-types', hidden: true });
  const typeBtn = h('button', { class: 'mx-bk-dd rvt-cp-type', type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false',
    onclick: () => { types.hidden = !types.hidden; typeBtn.setAttribute('aria-expanded', String(!types.hidden)); paintType(); } });
  const paintType = () => {
    typeBtn.replaceChildren(h('span', { class: 'rvt-cp-type-ic', html: rtSvg(type) }), h('span', { class: 'mx-bk-n' }, RT_TYPE[type]), h('span', { class: 'mx-bk-chev', html: PB_SVG.chev }));
    types.replaceChildren(...Object.entries(RT_TYPE).map(([k, label]) => h('button', { class: 'rvt-cp-s' + (k === type ? ' is-on' : ''), type: 'button',
      onclick: () => { type = k; types.hidden = true; typeBtn.setAttribute('aria-expanded', 'false'); paintType(); } },
      h('span', { html: rtSvg(k) }), label, k === type ? h('span', { class: 'rvt-cp-tick', html: PB_SVG.check }) : null)));
  };
  paintType();
  const used = new Set(t.cols.map(x => x.subject || x.key));
  const sugg = editing ? [] : RT_SUBJECTS.filter(s => !used.has(s.key)).slice(0, 4);
  const go = (sample) => {
    const text = q.value.trim(), label = name.value.trim() || rtLabelOf(text);
    if (!text && !label) return;
    closeMenu();
    if (editing) {
      Object.assign(c, { q: text || c.q, label, type });
      rtSyncVer(t); rtRefresh(t); rtRerun(t, c);
      return;
    }
    rtAddCol(t, rtNewCol(t, { label, q: text, type }), { sample });
  };
  const trySome = h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => go(true) }, `Try on ${Math.min(RT_SAMPLE, t.docs.length)} documents`);
  const all = h('button', { class: 'btn btn--primary', type: 'button', onclick: () => go(false) }, editing ? 'Save and run again' : `Run on all ${t.docs.length}`);
  const sync = () => { all.disabled = trySome.disabled = !(q.value.trim() || name.value.trim()); };
  const el = h('div', { class: 'menu rvt-cp', role: 'dialog', 'data-for': 'rvt-col', 'aria-label': editing ? 'Edit column' : 'Add column' },
    h('div', { class: 'rvt-cp-t' }, editing ? 'Edit column' : 'Add a column'),
    sugg.length ? h('div', { class: 'rvt-cp-sugg' }, h('div', { class: 'rvt-cp-lab' }, 'Suggested'),
      ...sugg.map(s => h('button', { class: 'rvt-cp-s', type: 'button', onclick: () => { q.value = s.q; name.value = s.label; named = true; type = s.type; paintType(); sync(); q.focus(); } },
        h('span', { html: rtSvg(s.type) }), s.label))) : null,
    h('label', { class: 'rvt-cp-lab' }, 'Question'), q,
    h('div', { class: 'rvt-cp-two' },
      h('div', {}, h('label', { class: 'rvt-cp-lab' }, 'Column name'), name),
      h('div', {}, h('span', { class: 'rvt-cp-lab' }, 'Format'), typeBtn)),
    types,
    h('div', { class: 'rvt-cp-acts' }, editing || t.docs.length <= RT_SAMPLE ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => closeMenu() }, 'Cancel') : trySome, all));
  document.body.append(el);
  openMenu = el;
  const r = anchor.getBoundingClientRect();
  el.style.top = Math.min(r.bottom + 6, innerHeight - el.offsetHeight - 12) + 'px';
  el.style.left = Math.max(12, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 12)) + 'px';
  el.classList.add('opening');
  el.addEventListener('click', e => e.stopPropagation());
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) all.click(); });
  sync();
  requestAnimationFrame(() => q.focus());
}

/* ==================================================================
   The conversation it is made and changed in
================================================================== */
function rtSessionRoute(id) {
  const m = /^rvt-ses-(.+)$/.exec(id);
  const t = m && rtFind(m[1]);
  if (!t) return false;
  rtEditInChat(t);
  return true;
}
function rtSession(t, intro) {
  if (!t) return null;
  rtEnsureVersions(t);
  const id = 'rvt-ses-' + t.id;
  if (RT_SES[id] && !intro) return RT_SES[id];
  const a = rtArtifact(t);
  RT_SES[id] = {
    id, artifact: a.id, label: t.name || 'Untitled review table', meta: 'now',
    people: [{ name: USER.name, online: true, owner: true }],
    messages: intro || [
      { role: 'user', text: `Let's work on the ${t.name} review table.` },
      { role: 'bot', answer: rtSummary(t), cites: null,
        steps: [{ source: 'rtable', query: 'Read ' + t.name, count: mxPlural(t.docs.length, 'document') }],
        suggest: rtSuggest(t) },
    ],
  };
  return RT_SES[id];
}
const rtCount = (t, st) => Object.entries(t.marks).filter(([k, m]) => m.state === st && t.docs.some(d => k.startsWith(d.id + '|'))).length;
function rtSummary(t) {
  const ok = rtCount(t, 'verified'), fl = rtCount(t, 'flagged'), pend = (t.pending || []).length;
  const v = t.vault && mxVault(t.vault);
  return `The table is open beside this chat: ${mxPlural(t.docs.length, 'document')} and ${mxPlural(t.cols.length, 'column')}. `
    + `${ok ? mxPlural(ok, 'answer') + ' verified' : 'Nothing is verified yet'}${fl ? `, ${fl} flagged` : ''}.`
    + (pend ? `\n\n${mxPlural(pend, 'new document')} arrived in ${v ? v.name : 'the Repository'} since the last sync. Sync reads only those, and keeps every verified answer as it is.` : '')
    + '\n\nAsk me about what the table shows, or tell me to add, change or remove a column. Each change is saved as a new version.';
}
function rtSuggest(t) {
  const out = [];
  if (t.sample || t.cols.some(c => c.sample)) out.push(`Run on all ${t.docs.length} documents`);
  if ((t.pending || []).length) out.push(`Sync the ${mxPlural(t.pending.length, 'new document')}`);
  if (t.cols.some(c => c.key === 'coc')) out.push('Which contracts can the other side end if we buy Northwind?');
  else if (t.cols.some(c => c.key === 'pb')) out.push('Which DPAs are outside our playbook?');
  else if (t.cols.some(c => c.key === 'renew' || c.key === 'notice')) out.push('Which notice dates fall in the next 90 days?');
  const used = new Set(t.cols.map(c => c.subject || c.key));
  const s = RT_SUBJECTS.find(x => !used.has(x.key));
  if (s) out.push(`Add a column for ${s.label.toLowerCase()}`);
  return out.slice(0, 3);
}

/* the opening of a table just made */
function rtBuiltIntro(t, text, files, v, tpl) {
  const ran = t.docs.filter(d => t.cols.every(c => rtRan(t, d, c))).length;
  return [
    { role: 'user', text: text || (v ? `Review the documents in ${v.name}.` : files.length ? `Review ${mxPlural(files.length, 'document')}.` : `Start a review table from the ${tpl.name} template.`),
      files: files.length ? files.map(name => ({ name })) : null },
    { role: 'bot', cites: null,
      answer: !t.docs.length
        ? `I set up **${t.name}** with the ${t.cols.length} columns from the ${tpl.name} template. There are no documents in it yet.\n\nAdd them from the documents menu at the top of the table, or attach them here, and I will answer every column for each one.`
        : `I set up **${t.name}**: ${mxPlural(t.docs.length, 'document')} and ${mxPlural(t.cols.length, 'column')}, starting from the ${tpl.name} template.`
          + (ran < t.docs.length
            ? `\n\nI ran it on the first ${ran} documents so you can check the questions before they run on all ${t.docs.length}. Click any answer to see the passage it came from, then run the rest from the table or ask me to.`
            : '\n\nEvery answer links to the passage it came from. Click one to check it, verify it or flag it.')
          + '\n\nTell me to add, change or remove a column. Each change is saved as a new version.',
      steps: [
        t.docs.length ? { source: 'internal', query: `Read ${mxPlural(t.docs.length, 'document')}`, rows: t.docs.slice(0, 8).map(d => ({ title: d.name, meta: d.kind })) }
          : { source: 'think', query: 'Read what the review is for' },
        { source: 'rtable', query: `Set up ${mxPlural(t.cols.length, 'column')} from ${tpl.name}`, count: 'v1' },
        ran && ran < t.docs.length ? { source: 'rtable', query: `Ran on ${ran} documents first`, count: `${ran * t.cols.length} answers` } : null,
      ].filter(Boolean),
      suggest: rtSuggest(t) },
  ];
}

/* ── asking the table ── */
const rtWords = (s) => (String(s).toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !/^(the|and|for|column|this|that|with|from|table|all|which|what|are|our|any|can|who|how)$/.test(w));
function rtColIn(t, text) {
  const ask = new Set(rtWords(text));
  let best = null, score = 0;
  for (const c of t.cols) { const hit = rtWords(c.label).filter(w => ask.has(w)).length; if (hit > score) { best = c; score = hit; } }
  return best;
}
/* a question about the table, answered from what is in it */
const RT_ASK_HINTS = [
  { re: /walk away|terminat|end (?:it|them|the contract)|exit|can the other side end/i, col: 'coc', vals: ['Terminate right'] },
  { re: /consent/i, col: 'coc', vals: ['Consent required'] },
  { re: /notice only|tell them|notify/i, col: 'coc', vals: ['Notice only'] },
  { re: /exclusiv|non-?compete|restrict/i, col: 'exc', vals: (v) => /^yes/i.test(v) },
  { re: /outside (?:our|the) playbook|off playbook|deviat/i, col: 'pb', vals: ['Outside', 'Within fallback'] },
  { re: /renew automatically|auto-?renew/i, col: 'renew', vals: (v) => /renews? automatically|12 months|yearly/i.test(v) },
];
function rtAskAnswer(t, q) {
  const cite = (d, c) => `${rtParty(d.name)} (${t.cells[d.id][c.id][1]})`;
  if (/summar|issues|memo|brief|what should i know|key (?:points|risks)|overview/i.test(q)) {
    const lines = [];
    const coc = t.cols.find(c => c.key === 'coc');
    if (coc) {
      const by = (v) => t.docs.filter(d => rtRan(t, d, coc) && t.cells[d.id][coc.id][0] === v);
      const term = by('Terminate right'), cons = by('Consent required');
      if (term.length) lines.push(`- **Can end the contract on a change of control:** ${term.map(d => cite(d, coc)).join('; ')}.`);
      if (cons.length) lines.push(`- **Need consent before closing:** ${cons.map(d => cite(d, coc)).join('; ')}.`);
    }
    const exc = t.cols.find(c => c.key === 'exc');
    if (exc) { const ys = t.docs.filter(d => rtRan(t, d, exc) && /^yes/i.test(t.cells[d.id][exc.id][0])); if (ys.length) lines.push(`- **Exclusivity that binds after closing:** ${ys.map(d => `${rtParty(d.name)}: ${t.cells[d.id][exc.id][0].replace(/^yes,?\s*/i, '')}`).join('; ')}.`); }
    const flags = Object.entries(t.marks).filter(([, m]) => m.state === 'flagged' && m.note);
    if (flags.length) lines.push(`- **Flagged by the team:** ${flags.map(([k, m]) => { const d = t.docs.find(x => k.startsWith(x.id + '|')); return d ? `${rtParty(d.name)}, ${m.note}` : m.note; }).join(' ')}`);
    const am = Object.entries(t.marks).filter(([, m]) => m.amended);
    if (am.length) lines.push(`- **Changed by a new document:** ${am.map(([k, m]) => { const [di, ci] = k.split('|'); const d = t.docs.find(x => x.id === di), c = t.cols.find(x => x.id === ci); return `${rtParty(d.name)} ${c.label.toLowerCase()} now reads ${m.amended.v} (${m.amended.from})`; }).join('; ')}.`);
    if (!lines.length) return null;
    return { text: `From the ${mxPlural(t.docs.length, 'document')} in the table:\n\n${lines.join('\n')}\n\nEach point links back to its row. Open a cell to read the passage before relying on it.`, step: 'Read every column' };
  }
  const hint = RT_ASK_HINTS.find(x => x.re.test(q) && t.cols.some(c => c.key === x.col));
  if (hint) {
    const c = t.cols.find(x => x.key === hint.col);
    const ok = (v) => typeof hint.vals === 'function' ? hint.vals(v) : hint.vals.includes(v);
    const ran = t.docs.filter(d => rtRan(t, d, c));
    const hits = ran.filter(d => ok(t.cells[d.id][c.id][0]));
    const notRun = t.docs.length - ran.length;
    if (!hits.length) return { text: `None of the ${ran.length} documents answered so far. ${c.label} reads ${[...new Set(ran.map(d => t.cells[d.id][c.id][0]))].join(', ')} across them.`, step: `Read ${c.label}`, col: c };
    const rows = hits.map(d => {
      const [v, ref, quote] = t.cells[d.id][c.id];
      const ver = t.marks[rtKey(d, c)]?.state === 'verified' ? ' Verified.' : '';
      return `- **${rtParty(d.name)}**: ${v}, ${ref}. “${quote.length > 150 ? quote.slice(0, 147) + '…' : quote}”${ver}`;
    });
    return { text: `${mxPlural(hits.length, 'document')} of ${ran.length}:\n\n${rows.join('\n')}`
      + (notRun ? `\n\n${mxPlural(notRun, 'document')} ${notRun === 1 ? 'has' : 'have'} not been run yet, so ${notRun === 1 ? 'it is' : 'they are'} not counted.` : '')
      + ((t.pending || []).length ? `\n\n${mxPlural(t.pending.length, 'new document')} in the Repository ${t.pending.length === 1 ? 'is' : 'are'} not in the table yet. Sync to include ${t.pending.length === 1 ? 'it' : 'them'}.` : ''),
      step: `Read ${c.label} across ${mxPlural(ran.length, 'document')}`, col: c, docs: hits };
  }
  const c = rtColIn(t, q);
  if (c && /\b(which|what|who|list|show|how many|where)\b/i.test(q)) {
    const ran = t.docs.filter(d => rtRan(t, d, c));
    const groups = {};
    for (const d of ran) (groups[t.cells[d.id][c.id][0]] ||= []).push(rtParty(d.name));
    return { text: `${c.label} across ${mxPlural(ran.length, 'document')}:\n\n${Object.entries(groups).map(([v, ds]) => `- **${v}**: ${ds.join(', ')}`).join('\n')}`, step: `Read ${c.label}`, col: c };
  }
  return null;
}

function rtTurn(a, prompt) {
  const t = rtFind(a.rtId);
  if (!t) return;
  const raw = prompt.trim(), q = raw.toLowerCase();
  const m = { role: 'bot', steps: [], text: '', thinking: true };
  thread.messages.push(m);
  paintThread();
  const finish = (step, text, { artifact = true, suggest } = {}) => {
    m.thinking = false; m.cites = null;
    if (m.traceOpen == null) m.traceOpen = false;
    Object.assign(m.steps[0] || (m.steps[0] = {}), step, { running: false });
    m.text = text;
    if (artifact) m.artifact = a.id;
    m.suggest = suggest || rtSuggest(t);
    renderBot(m);
    if (thread.id === 'rvt-ses-' + t.id) thread.title = t.name;
    /* a new version: the header's version list has to show it too */
    if (artifact && document.getElementById('main')?.dataset.artifact === 'open') { const keep = RT.panel; openArtifact(a); if (keep) { const [di, ci] = keep.k.split('|'); RT.view?.openPanel(di, ci); } }
  };
  const start = (step) => setTimeout(() => { m.steps.push({ ...step, rows: [], running: true }); renderBot(m); }, 320);
  const openIt = () => { if (document.getElementById('main')?.dataset.artifact !== 'open' || RT.view?.t !== t) openArtifact(a); };

  /* run the rest */
  if (/\b(run|go ahead|continue)\b.*\b(all|rest|everything|remaining)\b|^run( it)?$/i.test(q)) {
    const left = t.docs.filter(d => t.cols.some(c => !rtRan(t, d, c))).length;
    start({ source: 'rtable', query: `Running on ${mxPlural(left, 'document')}` });
    setTimeout(() => {
      openIt();
      if (!left) return finish({ source: 'rtable', query: 'Every document has been run', count: 'no change' }, 'Every column has already run on every document.');
      rtRunAll(t, () => {
        const n = rtBump(t, `Ran on all ${t.docs.length} documents`);
        finish({ source: 'rtable', query: `Ran on ${mxPlural(left, 'document')}`, count: 'Version ' + n },
          `Done. Every column has run on all ${mxPlural(t.docs.length, 'document')}. Nothing you verified was changed.`
          + (t.cols.some(c => c.key === 'coc') ? '\n\nAsk me which contracts need consent, or which can be ended, and I will list them with the passages.' : ''));
      });
    }, 900);
    return;
  }
  /* sync */
  if (/\bsync\b|new documents|new files/i.test(q)) {
    start({ source: 'rtable', query: 'Reading the new documents' });
    setTimeout(() => {
      openIt();
      const r = rtDoSync(t, { quiet: true });
      if (!r) return finish({ source: 'rtable', query: 'Checked the Repository', count: 'no change' }, 'The table is up to date. Nothing new has arrived since the last sync.');
      setTimeout(() => {
        const n = rtBump(t, `Synced ${mxPlural(r.fresh.length, 'new document')}`);
        const kept = r.changed.filter(x => x.kept);
        finish({ source: 'rtable', query: `Read ${mxPlural(r.fresh.length, 'new document')}`, count: 'Version ' + n },
          `Added ${mxPlural(r.fresh.length, 'row')}: ${r.fresh.map(d => rtShort(d.name)).join(', ')}. I read only those; the other ${t.docs.length - r.fresh.length} rows were not run again.`
          + (kept.length ? `\n\n**${kept[0].base && rtShort(r.fresh.find(d => /amend/i.test(d.name))?.name || 'An amendment')}** changes ${mxPlural(kept.length, 'answer')} the team had verified on ${rtParty(kept[0].base.name)}: ${kept.map(x => t.cols.find(c => c.id === x.cid)?.label.toLowerCase()).join(' and ')}. I kept the verified answers and marked them **Changed**. Open one to see what the amendment says and choose which to keep.` : ''));
      }, r.end + 80);
    }, 900);
    return;
  }
  /* add a column */
  if (/\b(add|new|include)\b.*\bcolumns?\b|\bcolumn (?:for|on|about|with)\b/i.test(q)) {
    const what = (/(?:column|columns)\s+(?:for|on|about|with|that shows|called|named)?\s*(?:the\s+|a\s+|an\s+)?(.+)$/i.exec(raw)?.[1] || '').replace(/[.?!]+$/, '').trim();
    const sub = rtSubjectOf(what || raw);
    const label = sub?.label || rtLabelOf(what);
    if (!what && !sub) { start({ source: 'rtable', query: 'Read the request' });
      return setTimeout(() => finish({ source: 'rtable', query: 'Read the request', count: 'no change' }, 'What should the column ask? For example, “Add a column for governing law” or “Add a column for payment terms”.', { artifact: false }), 1100); }
    if (t.cols.some(c => c.label.toLowerCase() === label.toLowerCase())) { start({ source: 'rtable', query: 'Read the columns' });
      return setTimeout(() => finish({ source: 'rtable', query: 'Read the columns', count: 'no change' }, `The table already has a ${label} column.`), 1100); }
    start({ source: 'rtable', query: `Adding ${label}` });
    setTimeout(() => {
      openIt();
      const c = rtNewCol(t, { label, q: sub?.q || (what ? `What does the document say about ${what}?` : label), subject: sub?.key });
      const end = rtAddCol(t, c, { sample: true });
      setTimeout(() => {
        const n = rtBump(t, `Added ${label}`);
        const k = Math.min(RT_SAMPLE, t.docs.length);
        finish({ source: 'rtable', query: `Added ${label}`, count: 'Version ' + n },
          `Added **${label}**, asking: “${c.q}”` + (t.docs.length > k
            ? `\n\nI ran it on the first ${k} documents only. If the answers look right, run it on the other ${t.docs.length - k} from the table, or tell me to.`
            : '\n\nIt has run on every document.') + (sub ? '' : '\n\nThis prototype has no scripted answers for this question, so documents without that term read “Not stated”.'),
          { suggest: t.docs.length > k ? [`Run on all ${t.docs.length} documents`, ...rtSuggest(t).filter(s => !/^Run/.test(s))].slice(0, 3) : undefined });
      }, end + 60);
    }, 1000);
    return;
  }
  /* remove a column */
  if (/\b(remove|delete|drop|hide)\b.*\bcolumn\b/i.test(q)) {
    const c = rtColIn(t, raw.replace(/\b(remove|delete|drop|hide)\b/i, ''));
    start({ source: 'rtable', query: c ? `Removing ${c.label}` : 'Read the columns' });
    setTimeout(() => {
      openIt();
      if (!c) return finish({ source: 'rtable', query: 'Read the columns', count: 'no change' }, `I could not tell which column. The table has: ${t.cols.map(x => x.label).join(', ')}.`);
      const n = rtBump(t, `Removed ${c.label}`, () => { t.cols.splice(t.cols.indexOf(c), 1); });
      rtRefresh(t);
      finish({ source: 'rtable', query: `Removed ${c.label}`, count: 'Version ' + n }, `Removed the ${c.label} column. Its answers are still in version ${n - 1} if you need them back.`);
    }, 1100);
    return;
  }
  /* rename a column */
  const rn = /\brename\s+(?:the\s+)?(.+?)\s+(?:column\s+)?to\s+(.+)$/i.exec(raw);
  if (rn) {
    const c = rtColIn(t, rn[1]);
    start({ source: 'rtable', query: c ? `Renaming ${c.label}` : 'Read the columns' });
    setTimeout(() => {
      if (!c) return finish({ source: 'rtable', query: 'Read the columns', count: 'no change' }, `I could not tell which column. The table has: ${t.cols.map(x => x.label).join(', ')}.`);
      const to = rn[2].replace(/^["“']|["”'.]+$/g, '').trim(), from = c.label;
      const n = rtBump(t, `Renamed ${from}`, () => { c.label = to[0].toUpperCase() + to.slice(1); });
      RT.flash = { col: c.id }; rtRefresh(t, { open: true });
      finish({ source: 'rtable', query: `Renamed ${from}`, count: 'Version ' + n }, `Renamed ${from} to ${c.label}. The question it asks has not changed.`);
    }, 1100);
    return;
  }
  /* a question about what the table shows */
  const ans = rtAskAnswer(t, raw);
  start({ source: 'rtable', query: ans ? ans.step : 'Read the table' });
  setTimeout(() => {
    if (ans?.col && ans.docs?.length && RT.view?.t === t) {
      /* the rows it is talking about are lit in the table */
      ans.docs.forEach(d => RT.view.el.querySelector(`td[data-k="${CSS.escape(rtKey(d, ans.col))}"]`)?.classList.add('is-hit'));
      setTimeout(() => RT.view?.el.querySelectorAll('.is-hit').forEach(x => x.classList.remove('is-hit')), 4200);
    }
    finish({ source: 'rtable', query: ans ? ans.step : 'Read the table', count: ans ? mxPlural(t.docs.length, 'document') : 'no answer' },
      ans ? ans.text : 'I could not answer that from the table. I can list documents by any column (“which contracts need consent?”), summarise what the table shows, '
        + 'add, rename or remove a column, run the rest of a sample, or sync new documents.', { artifact: false });
  }, 1300);
}

/* ==================================================================
   Publishing
================================================================== */
function rtPubInfo(t) {
  const last = t.versions.length - 1;
  if (t.status === 'live' && t.published === last) return { state: 'live', label: 'Published', title: `The team sees v${last + 1}` };
  if (t.status === 'live' && t.published != null) return { state: 'stale', label: 'Publish', title: `v${last + 1} has changes. The team still sees v${t.published + 1}` };
  return { state: 'off', label: 'Publish', title: 'Publish this table so the team can open it' };
}
function rtPublishPop(t, anchor, repaint) {
  if (!t) return;
  if (openMenu && openMenu.dataset.for === 'rvt-pub') return closeMenu();
  closeMenu();
  const last = t.versions.length - 1, v = 'v' + (last + 1);
  const already = t.status === 'live' && t.published === last;
  const prev = t.published != null && t.published !== last ? 'v' + (t.published + 1) : null;
  const ok = rtCount(t, 'verified'), total = t.docs.reduce((n, d) => n + t.cols.filter(c => rtRan(t, d, c)).length, 0);
  const asTpl = h('input', { type: 'checkbox', id: 'rvt-pub-tpl' });
  const done = (msg) => { t.updated = mxNow(); save(); repaint(); pbToast(msg); };
  const el = h('div', { class: 'menu pb-pub', role: 'dialog', 'data-for': 'rvt-pub', 'aria-label': 'Publish' },
    h('div', { class: 'pb-pub-t' }, already ? `${v} is published` : `Publish ${v}`),
    h('p', { class: 'pb-pub-p' }, already
      ? 'The team opens this version from Review Tables. Keep working here and publish again when it is ready.'
      : (prev ? `The team sees ${prev} today. ${v} replaces it; ${prev} stays in the history. ` : 'The team can open it from Review Tables, read only. ')
        + `${ok} of ${total} answers are verified, and they show as verified.`),
    already ? null : h('label', { class: 'rvt-pub-tpl', for: 'rvt-pub-tpl' }, asTpl, h('span', {}, 'Also save its columns as a template for the team')),
    h('div', { class: 'pb-pub-acts' },
      already
        ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { closeMenu(); t.status = 'draft'; t.published = null; done('Unpublished. The team can no longer open this table.'); } }, 'Unpublish')
        : h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => closeMenu() }, 'Cancel'),
      already ? null : h('button', { class: 'btn btn--primary', type: 'button', onclick: () => {
        closeMenu(); t.status = 'live'; t.published = last;
        if (asTpl.checked) {
          (state.rtTpls ||= []).push({ id: pbUid('tpl'), name: t.name, area: 'Your team', used: 0, description: `The ${t.cols.length} columns from ${t.name}.`,
            re: /^$/, cols: t.cols.map(c => ({ key: c.key, label: c.label, type: c.type, q: c.q, opts: c.opts, subject: c.subject })) });
        }
        done(`${v} is published.` + (asTpl.checked ? ' Its columns are saved as a template.' : ''));
      } }, `Publish ${v}`)));
  document.body.append(el);
  openMenu = el;
  const r = anchor.getBoundingClientRect();
  el.style.top = (r.bottom + 8) + 'px';
  el.style.left = Math.max(12, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 12)) + 'px';
  el.classList.add('opening');
  el.addEventListener('click', e => e.stopPropagation());
}

/* ==================================================================
   The list, and starting a new one
================================================================== */
function tablesView() {
  if (RT_MATCH) return MX.tables.open === 'new' ? rtmNewView() : rtmTablesView();
  const o = MX.tables.open;
  if (o === 'new') return mxCreatePage({ view: 'tables', back: 'Review Tables', title: 'Create New Review Table',
    placeholder: 'Add the documents, and say what you need to know from them',
    extra: [{ label: 'From Repository', mark: MX_VAULT_MARK, run: (add) => rtPickVault((v) => add({ kind: 'vault', label: v.name, mark: MX_VAULT_MARK, id: v.id })) },
      { label: 'From a template', mark: '<svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + RT_IC.text + '</svg>',
        run: (add) => rtTemplatePicker((tp) => add({ kind: 'tpl', label: tp.name, mark: rtSvg('text', 'ic'), id: tp.id })) }],
    ready: (add) => { const p = RT.startPills; RT.startPills = null; (p || []).forEach(add); },
    run: rtBuild });
  if (o) { const t = rtFind(o); MX.tables.open = null; if (t) setTimeout(() => rtView(t), 0); }
  return rtList();
}

function rtList() {
  const d = rtData();
  rtGlyphs();
  const t = mxTable({
    label: 'Review Tables', st: MX.tables.list, empty: 'No review tables yet.',
    grid: 'minmax(240px, 2.6fr) minmax(96px, 1fr) minmax(84px, 1fr) minmax(132px, 1fr) minmax(112px, 1fr) 32px',
    cols: [{ key: 'name', label: 'Name' }, { key: 'status', label: 'Status' }, { key: 'docs', label: 'Documents', num: true },
      { key: 'owner', label: 'Owner' }, { key: 'updated', label: 'Last updated', desc: true, cls: 'pb-td-when' }],
    tabs: () => ['draft', 'live'].map(k => ({ k, label: PB_STATUS[k].label,
      mark: () => h('span', { class: 'pb-st mx-fpop-st', 'data-st': k }, h('span', { class: 'pb-st-ic', html: PB_STATUS[k].svg })) })),
    tabOf: (x) => x.status, allLabel: 'All Status', viewCount: false,
    drops: ['owner'],
    filters: [{ key: 'owner', label: 'Owner', of: (x) => x.owner || '', mark: (v) => mxFace(v, 'pb-av mx-fpop-av'),
      label_of: (v) => v && v === USER.name ? `${v} (You)` : v, order: (v) => v === USER.name ? -1 : 0 }],
    items: () => d,
    text: (x) => [x.name, x.owner, x.description, ...x.docs.map(f => f.name), ...x.cols.map(c => c.label)].join(' '),
    val: (x, k) => k === 'docs' ? x.docs.length : k === 'updated' ? x.updated : k === 'status' ? x.status : (x[k] || '').toLowerCase(),
    cells: (x) => [[mxTile('rtable'), h('span', { class: 'pb-row-name' }, x.name || 'Untitled review table'),
      (x.pending || []).length ? h('span', { class: 'rvt-list-new', 'data-tip': 'New documents in the Repository since the last sync' }, `${x.pending.length} new`) : null],
      pbStatus(x.status), String(x.docs.length), mxPerson(x.owner), pbWhen(x.updated)],
    open: (x) => rtView(x),
    menu: (x, row) => [
      { label: 'Open', icon: 'files', run: () => rtView(x) },
      { label: 'Edit with Chat', icon: 'ask', run: () => rtEditInChat(x) },
      { label: 'Duplicate', icon: 'copy', run: () => {
        const c = structuredClone(x);
        Object.assign(c, { id: pbUid('rvt'), name: x.name + ' copy', status: 'draft', published: null, owner: USER.name, updated: mxNow(), versions: null, marks: {} });
        d.splice(d.indexOf(x) + 1, 0, c); save(); MX.flash = c.id; t.paint();
      } },
      { rule: true },
      { label: 'Delete', icon: 'trash', danger: true, run: () => mxRemove(d, x, row, 'review table', (back) => back && t.paint()) },
    ],
  });
  return mxListPage('Review Tables', mxCta('New Review Table', (btn, keyboard) => pbWaysMenu(btn, 'rvt-new', [
    { key: 'chat', name: 'Start in chat', desc: 'Add documents and say what you need. AI sets up the columns.',
      icon: () => quillEl('static', { cls: 'pb-way-quill' }) },
    { key: 'template', name: 'Start from a template', desc: 'Use columns your team has already refined.',
      icon: () => h('span', { html: rtSvg('text', 'ico') }).firstChild },
    { key: 'vault', name: 'Review a folder', desc: 'Ask the same questions of every document in a Repository folder.',
      icon: () => h('span', { html: MX_VAULT_MARK }).firstChild },
  ], (k) => {
    if (k === 'chat') return mxOpen('tables', 'new');
    if (k === 'template') return rtTemplatePicker((tp) => { RT.startPills = [{ kind: 'tpl', label: tp.name, mark: rtSvg('text', 'ic'), id: tp.id }]; mxOpen('tables', 'new'); });
    rtPickVault((v) => { RT.startPills = [{ kind: 'vault', label: v.name, mark: MX_VAULT_MARK, id: v.id }]; mxOpen('tables', 'new'); });
  }, { keyboard }), true), t.el);
}

/* the templates: questions the team has already refined */
function rtTemplatePicker(pick) {
  const dim = h('div', { class: 'pb-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const close = (now) => { removeEventListener('keydown', onKey, true); if (now) return dim.remove(); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  dim.append(h('div', { class: 'pb-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Review table templates' },
    h('header', { class: 'pb-dlg-head' },
      h('h2', { class: 'pb-dlg-t' }, 'Review table templates'),
      h('button', { class: 'pb-icon-btn', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', onclick: () => close(), html: rtSvg('close') })),
    h('div', { class: 'pb-tpls' },
      ...rtTpls().map(tp => h('button', { class: 'pb-tpl rvt-tpl', type: 'button', onclick: () => { close(true); pick(tp); } },
        h('span', { class: 'rvt-tpl-ic', html: rtSvg('text') }),
        h('span', { class: 'pb-tpl-t' },
          h('span', { class: 'pb-tpl-n' }, tp.name),
          h('span', { class: 'pb-tpl-d' }, tp.description),
          h('span', { class: 'rvt-tpl-cols' }, tp.cols.map(c => c.label).join(' · '))),
        h('span', { class: 'pb-tpl-ct' }, `${tp.cols.length} columns`, h('br'), h('span', { class: 'rvt-tpl-used' }, tp.area)))))));
  document.body.append(dim);
  addEventListener('keydown', onKey, true);
  requestAnimationFrame(() => dim.querySelector('.pb-tpl')?.focus());
}

/* the new table: the template the words point to, the documents given, three run first */
function rtBuild(text, files, step, pills = []) {
  const tpPill = pills.find(p => p.kind === 'tpl'), vPill = pills.find(p => p.kind === 'vault');
  const v = vPill && mxVault(vPill.id);
  const docsIn = [...(v ? rtVaultDocs(v) : []), ...files.map(name => ({ name }))];
  const hay = [text, v?.name, ...docsIn.map(d => d.name)].join(' ');
  const tpl = (tpPill && rtTpls().find(x => x.id === tpPill.id))
    || RT_TEMPLATES.find(x => x.re.test(text)) || RT_TEMPLATES.find(x => x.re.test(hay)) || RT_TEMPLATES[1];
  const cols = tpl.cols.map(c => ({ id: c.key, ...structuredClone(c) }));
  /* questions asked in the words that the template does not cover become columns too */
  for (const s of RT_SUBJECTS) if (s.re.test(text) && !cols.some(c => (c.subject || c.key) === s.key)) cols.push({ id: s.key, key: s.key, subject: s.key, label: s.label, q: s.q, type: s.type, opts: s.opts });
  /* named for where the documents are and what is asked of them, never for the first word typed */
  const focus = tpl.short || tpl.name.toLowerCase();
  let name = v ? `${v.name}: ${focus}` : docsIn.length === 1 ? `${rtParty(docsIn[0].name)}: ${focus}` : tpl.name;
  for (let n = 2; rtData().some(x => x.name === name); n++) name = name.replace(/ \(\d+\)$/, '') + ` (${n})`;
  const steps = [
    docsIn.length ? `Reading ${docsIn.length === 1 ? docsIn[0].name : docsIn.length + ' documents'}` : 'Reading your description',
    `Setting up ${cols.length} columns`,
    docsIn.length > RT_SAMPLE ? `Running on the first ${RT_SAMPLE} documents` : 'Answering every column',
  ];
  let i = 0;
  const tick = () => {
    step(steps[i]);
    if (++i < steps.length) return setTimeout(tick, 850);
    setTimeout(() => {
      if (state.view !== 'tables' || MX.tables.open !== 'new') return;   // left while it was being set up
      const t = { id: pbUid('rvt'), name, status: 'draft', owner: USER.name, updated: mxNow(), template: tpl.id, vault: v?.id || null, synced: mxNow(),
        description: text, cols, docs: docsIn.map(x => ({ id: pbUid('d'), name: x.name, kind: x.kind || mxKindOf(x.name), pages: x.pages || 8 + rtHash(x.name) % 30 })),
        cells: {}, marks: {}, pending: [], published: null, sample: docsIn.length > RT_SAMPLE ? { n: RT_SAMPLE } : null };
      for (const d of t.docs.slice(0, RT_SAMPLE)) for (const c of t.cols) rtAnswer(t, d, c);
      if (!t.sample) for (const d of t.docs) for (const c of t.cols) rtAnswer(t, d, c);
      rtData().unshift(t); save();
      MX.flash = t.id; MX.tables.open = null;
      rtEditInChat(t, rtBuiltIntro(t, text, files, v, tpl));
    }, 850);
  };
  tick();
}

/* ── registering the kind ─────────────────────────────────────── */
RENDER.rtable = rtRender;
/* the paper tile with a header band and a column rule: a table read out of documents */
KIND_ICON.rtable =
    '<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.6" fill="#FCFCFB" stroke="#D8D3CC" stroke-width="1"/>'
  + '<path d="M3.9 8.9h16.2M9.4 8.9v10.2M3.9 12.4h16.2M3.9 15.9h16.2" stroke="#DDD8D1" stroke-width="1"/>'
  + '<path d="M11.4 6.7h6.6" stroke="#C2BBB1" stroke-width="1" stroke-linecap="round"/>';
KIND_LABEL.rtable = 'Review table';
KIND_SHORT.rtable = 'TABLE';
NOUN.rtable = 'review table';
EXPORT.rtable = { primary: 'xlsx', open: ['gsheets', 'sharepoint'], download: ['xlsx', 'csv', 'pdf'] };
SOURCES.rtable = { label: 'the review table', verb: 'Read',
  icon: '<rect x="3.5" y="4" width="17" height="16" rx="2.4"/><path d="M3.5 9h17M9.5 9v11M3.5 14.5h17"/>' };

/* ==================================================================
   RT_MATCH (4 Dec): the review table page of the shared Clavia prototype,
   carried over as it is. Generated from the prototype's own code by
   scratchpad/rtx/build.py: the markup, the behaviour and the seed answers
   are the prototype's. What is ours: where it sits (#tables/<id>), the
   list it comes back to, the tables made here, and the people's photos.
================================================================== */
const RTM = RT_MATCH ? (() => {
const RTM_HOST = document.createElement('div');
RTM_HOST.className = 'rtm rtm-main wide rvv';
RTM_HOST.innerHTML = '<section class="view" data-view="review" id="rv" hidden></section>';
const RTM_RV = RTM_HOST.firstElementChild;
const RTN_HOST = document.createElement('div');
RTN_HOST.className = 'rtm rtm-main wide rtm-new';
RTN_HOST.innerHTML = '<section class="view" data-view="rnew" id="rn" style="width:100%"></section>';
const RTN = RTN_HOST.firstElementChild;
const RTN_API = {};
let RTN_SCOPE = null, RTN_LAST = null;
const RTN_ADD = (id, set) => { RTN_LAST = structuredClone(set); RTM_W.addSet(id, set); };
const RTN_MADE = (name, src) => rtmMade(name, src, RTN_LAST);
const RTM_L = document.createElement('div');
RTM_L.className = 'rtm rtm-layer';
const RTM_W = {};
const RTM_BCL = {
  add: (...c) => [document.body, RTM_HOST, RTM_L].forEach(x => x.classList.add(...c)),
  remove: (...c) => [document.body, RTM_HOST, RTM_L].forEach(x => x.classList.remove(...c)),
  toggle: (c, f) => { const on = f === undefined ? !document.body.classList.contains(c) : !!f; [document.body, RTM_HOST, RTM_L].forEach(x => x.classList.toggle(c, on)); return on; },
  contains: (c) => document.body.classList.contains(c),
};
const RTM_CMS = (v) => { RTM_HOST.dataset.cms = RTM_L.dataset.cms = v; };
let RTM_TABLES = [];
let RTM_CUR = null;
const RTM_RENAME = (v) => { const t = RTM_CUR && rtFind(RTM_CUR.id); if (t) { t.name = v; t.updated = mxNow(); save(); } if (RTM_CUR) RTM_CUR.n = v; };
const RTM_DELETE = () => { const t = RTM_CUR && rtFind(RTM_CUR.id); if (t) { const d = rtData(); d.splice(d.indexOf(t), 1); save(); } RTM_BACK(); pbToast('Review table deleted'); };
const RTM_BACK = () => { MX.tables.open = null; go('tables'); };
const RTM_VAULT = () => { const t = RTM_CUR && rtFind(RTM_CUR.id); if (t?.vault) mxOpen('vault', t.vault); else go('vault'); };
const RTM_NEWTPL = (its, names) => RTN_API.tpl(its, names);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const EO = 'cubic-bezier(.22,1,.36,1)';
const glRO=new ResizeObserver(es=>{es.forEach(e=>{const g=e.target.querySelector(':scope>.glide');g&&g.classList.add('now')});glideSync()});
document.fonts&&document.fonts.ready.then(()=>{RTM_HOST.querySelectorAll('.glide').forEach(g=>g.classList.add('now'));glideSync()});
function glideSync(){RTM_HOST.querySelectorAll('.seg,.ptabs').forEach(c=>{
  if(c.offsetParent===null)return;let g=c.querySelector(':scope>.glide');const fresh=!g;
  if(!g){g=document.createElement('i');g.className='glide now';c.prepend(g);c.classList.add('gl');glRO.observe(c)}
  const on=c.querySelector(':scope>button.on');if(!on){g.style.opacity=0;return}
  g.style.opacity=1;g.style.width=on.offsetWidth+'px';g.style.height=on.offsetHeight+'px';g.style.transform=`translate(${on.offsetLeft}px,${on.offsetTop}px)`;
  if(fresh||g.classList.contains('now'))requestAnimationFrame(()=>requestAnimationFrame(()=>g.classList.remove('now')));})}
let glq=0;new MutationObserver(()=>{if(glq)return;glq=requestAnimationFrame(()=>{glq=0;glideSync()})}).observe(RTM_HOST,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
function enterAnim(el,from=8){if(RM||!el)return;el.animate([{opacity:0,transform:`translateY(${from}px) scale(.995)`},{opacity:1,transform:'none'}],{duration:460,easing:EO,fill:'backwards'})}
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* people: a photo where our app has one (PHOTOS, as mxFace does), the reference's letters where it has none */
const RTM_PH = n => (typeof PHOTOS !== 'undefined' && PHOTOS[n]) ? `<img class="rtm-face" src="${PHOTOS[n]}" alt="">` : '';
const ini = n => RTM_PH(n) || n.trim().charAt(0).toUpperCase();
const RTM_INI2 = n => RTM_PH(n) || n.split(' ').map(w=>w[0]).join('');
const GLY={
  pub:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#4f8a63"/><path d="m5.2 8.2 1.9 1.8 3.7-3.8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dr:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.3" fill="none" stroke="#b8862e" stroke-width="1.4"/><path d="M8 4.2a3.8 3.8 0 0 1 0 7.6z" fill="#b8862e"/></svg>',
  ar:'<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#bebebe"/><path d="M5.3 8h5.4" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg>'
};
const DOC='<svg viewBox="0 0 24 30" fill="none" aria-hidden="true"><path d="M4.5 1.5h10.2c.5 0 .9.2 1.2.5l4.6 4.6c.3.3.5.7.5 1.2v19.7a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V2.5a1 1 0 0 1 1-1Z" fill="url(#dpg)" stroke="rgba(24,24,24,.28)" stroke-width=".9"/><path d="M15 1.6v4.9c0 .6.4 1 1 1h4.9" fill="url(#dfold)" stroke="rgba(24,24,24,.24)" stroke-width=".9" stroke-linejoin="round"/><path d="M7 13h10M7 16.5h10M7 20h10M7 23.5h6" stroke="#bcbcbc" stroke-width="1.3" stroke-linecap="round"/><path d="M7 9.2h5.5" stroke="#8c8c8c" stroke-width="1.6" stroke-linecap="round"/></svg>';
const KEBAB='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>';
const RTM_FT=(()=>{const B={"mail": "<path d=\"M0 5.92277C0 2.65927 2.91832 0.0136719 6.51826 0.0136719H31.4965L51.2363 17.0487C51.7253 17.4919 52 18.0931 52 18.72V46.1046C52 49.3681 49.0817 52.0137 45.4817 52.0137H6.51826C2.91833 52.0137 0 49.3681 0 46.1046V5.92277Z\" fill=\"url(#ft_mail_paint0_linear_72919_57971)\"/><path d=\"M9.3791 26.0187H29.0076C30.8449 26.0187 32.3344 27.5905 32.3344 29.5294V42.6944C32.3344 43.7209 31.9169 44.6445 31.2514 45.2864L19.1933 35.0587L7.13529 45.2864C6.46973 44.6445 6.05225 43.7209 6.05225 42.6944V29.5294C6.05225 27.5905 7.54173 26.0187 9.3791 26.0187Z\" fill=\"#F8B313\"/><path d=\"M9.3791 46.2051H29.0076C29.8722 46.2051 30.6598 45.857 31.2514 45.2864L19.1933 35.0587L7.13529 45.2864C7.72688 45.857 8.51447 46.2051 9.3791 46.2051Z\" fill=\"#FFEC71\"/><path d=\"M33.3266 22.2181H10.0051C7.82198 22.2181 6.05225 24.1267 6.05225 26.481V42.3081C6.05225 44.6624 7.82198 46.2181 10.0051 46.2181H33.3266C35.5097 46.2181 37.2794 44.6624 37.2794 42.3081V26.481C37.2794 24.1267 35.5097 22.2181 33.3266 22.2181Z\" fill=\"url(#ft_mail_paint1_linear_72919_57971)\"/><path d=\"M19.1585 35.9608L7.23828 23.4616C7.93002 22.6353 8.62176 22.3224 9.8076 22.2181H33.5244C34.6114 22.3224 35.3032 22.6353 36.0938 23.4616L24.1736 35.9608C22.7861 37.4156 20.5459 37.4156 19.1585 35.9608Z\" fill=\"#FFE600\"/><path d=\"M31.4922 12.6578V0.0239258L50.7731 16.6914H35.9416C33.4843 16.6914 31.4922 14.8855 31.4922 12.6578Z\" fill=\"url(#ft_mail_paint2_linear_72919_57971)\"/>", "note": "<use href=\"#ft_note_stroke0_73045_45707\" fill=\"url(#ft_note_paint0_radial_73045_45707)\"/><use href=\"#ft_note_stroke0_73045_45707\" fill=\"url(#ft_note_paint1_radial_73045_45707)\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_note_paint2_linear_73045_45707)\"/><path d=\"M27.8225 20.6272L28.0654 20.6683C28.6184 20.7917 29.075 21.0979 29.415 21.5731C29.7059 21.9801 29.7797 22.4761 29.8121 22.8842C29.8456 23.306 29.8456 23.8489 29.8455 24.4919V24.4922L29.8455 24.5525V37.3811L29.8455 37.4414V37.4416C29.8456 38.0845 29.8456 38.6264 29.8121 39.0481C29.7796 39.4563 29.7061 39.9535 29.415 40.3604C29.0264 40.9034 28.4852 41.2252 27.8225 41.3064C27.318 41.3682 26.8314 41.1817 26.4498 41.0095C26.036 40.8228 25.5176 40.5402 24.8937 40.2001L24.8907 40.1985C22.7037 39.0063 20.0533 37.8759 18.0002 37.8759C16.7848 37.8759 16.6275 37.8767 16.4703 37.8768C16.269 37.8769 16.0677 37.8759 13.6468 37.8709C13.5791 37.8695 13.0518 37.8676 12.3979 37.8654C11.8848 37.8636 10.9532 37.8615 10.4788 37.8592C9.88245 37.8562 9.40851 37.8528 9.35552 37.849C8.96597 37.8205 8.59736 37.7591 8.24061 37.6009C7.41287 37.2336 6.75462 36.5286 6.41162 35.6421C6.26393 35.2601 6.20659 34.8651 6.17999 34.448C6.15475 34.0515 6.15477 33.5684 6.15479 32.992V32.9918L6.15479 32.9404V31.362L6.15479 31.295V31.2949C6.15477 30.369 6.15475 29.5978 6.19015 28.955C6.19521 28.8632 6.20099 28.774 6.2076 28.6873C6.26248 27.9682 6.37971 27.336 6.65764 26.7516C7.09944 25.8232 7.80452 25.068 8.67145 24.5949C9.21727 24.2971 9.8072 24.173 10.4788 24.1142C11.1398 24.0564 12.3699 24.0564 13.4592 24.0564H18.0002C20.0532 24.0564 22.7037 22.9272 24.8907 21.7351L24.9508 21.7023C25.5494 21.376 26.0486 21.1038 26.4498 20.9228C26.7836 20.7722 27.1976 20.6111 27.6335 20.6143L27.8225 20.6272Z\" fill=\"#FFE1FE\"/><path d=\"M14.5 48C12.567 48 11 46.433 11 44.5L11 39.5714C11 39.2558 11.2558 39 11.5714 39L17.4286 39C17.7442 39 18 39.2558 18 39.5714L18 44.5C18 46.433 16.433 48 14.5 48Z\" fill=\"#F94AF4\"/><rect x=\"34.0332\" y=\"25.0327\" width=\"2.96689\" height=\"11.8676\" rx=\"1.48344\" fill=\"#F5ABF3\"/>", "json": "<use href=\"#ft_json_stroke0_73040_45405\" fill=\"url(#ft_json_paint0_radial_73040_45405)\"/><use href=\"#ft_json_stroke0_73040_45405\" fill=\"url(#ft_json_paint1_radial_73040_45405)\" fill-opacity=\"0.6\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_json_paint2_linear_73040_45405)\"/><path d=\"M36.5151 31.163C37.8958 31.1631 39.0151 32.2823 39.0151 33.663C39.0151 35.0436 37.8958 36.1629 36.5151 36.163H35.9634C35.6305 36.1632 35.3414 36.3932 35.2671 36.7177L33.7036 43.5546C33.2356 45.6004 31.4156 47.0516 29.3169 47.0516H27.1753C25.7947 47.0516 24.6756 45.9321 24.6753 44.5516C24.6753 43.1709 25.7946 42.0516 27.1753 42.0516H28.9185L30.3931 35.6034C30.9873 33.0056 33.2985 31.1632 35.9634 31.163H36.5151Z\" fill=\"#6C82A8\"/><path d=\"M29.3169 20.2748C31.35 20.2748 33.1216 21.6363 33.6558 23.5814L33.7036 23.7719L35.2671 30.6078C35.3413 30.9324 35.6304 31.1633 35.9634 31.1635H36.5151C37.8958 31.1636 39.0151 32.2828 39.0151 33.6635C39.0149 35.0439 37.8956 36.1633 36.5151 36.1635H35.9634C33.2986 36.1633 30.9873 34.3208 30.3931 31.723L28.9185 25.2748H27.1753C25.7946 25.2748 24.6753 24.1555 24.6753 22.7748C24.6753 21.3941 25.7946 20.2748 27.1753 20.2748H29.3169Z\" fill=\"#CBD9F2\"/><path d=\"M8.10059 31.163C10.7656 31.163 13.0766 33.0055 13.6709 35.6034L15.1465 42.0516H16.8896C18.2703 42.0517 19.3896 43.171 19.3896 44.5516C19.3894 45.9321 18.2701 47.0515 16.8896 47.0516H14.748C12.7151 47.0516 10.9435 45.6898 10.4092 43.745L10.3613 43.5546L8.79688 36.7177C8.72245 36.3931 8.43358 36.163 8.10059 36.163H7.5498C6.16909 36.163 5.0498 35.0437 5.0498 33.663C5.0498 32.2823 6.16909 31.163 7.5498 31.163H8.10059Z\" fill=\"#8BA6D8\"/><path d=\"M16.8896 20.2748C18.2703 20.2749 19.3896 21.3941 19.3896 22.7748C19.3896 24.1554 18.2703 25.2747 16.8896 25.2748H15.1465L13.6709 31.723C13.0766 34.3208 10.7655 36.1635 8.10059 36.1635H7.5498C6.16926 36.1635 5.05007 35.0439 5.0498 33.6635C5.0498 32.2827 6.16909 31.1635 7.5498 31.1635H8.10059C8.43371 31.1635 8.72259 30.9325 8.79688 30.6078L10.3613 23.7709C10.8295 21.7253 12.6495 20.2748 14.748 20.2748H16.8896Z\" fill=\"#E7EEF4\"/>", "skill": "<g clip-path=\"url(#ft_skill_clip0_73652_6761)\"><path d=\"M0 5.909C0 2.646 2.918 0 6.518 0H31.496L51.236 17.035C51.725 17.478 52 18.079 52 18.706V46.091C52 49.354 49.082 52 45.482 52H6.518C2.918 52 0 49.354 0 46.091V5.909Z\" fill=\"url(#ft_skill_paint0_radial_73652_6761)\"/><path d=\"M31.4902 12.64V0.0100098L50.7702 16.68H35.9402C33.4802 16.68 31.4902 14.87 31.4902 12.64Z\" fill=\"url(#ft_skill_paint1_linear_73652_6761)\"/><path d=\"M13.6385 40.7888C15.4246 40.8795 17.2549 41.4738 18.9285 41.9734C22.3612 42.998 25.8724 43.8871 30.3289 41.6589C31.0698 41.2885 31.971 41.5881 32.3416 42.3289C32.7121 43.0698 32.4116 43.971 31.6707 44.3415C26.1276 47.1131 21.6383 45.9132 18.0711 44.8484C16.2449 44.3032 14.8249 43.8528 13.4861 43.7849C12.2596 43.7227 11.1401 43.9897 9.95978 44.9734C9.32337 45.5036 8.37777 45.4174 7.84748 44.781C7.31731 44.1446 7.40351 43.199 8.03986 42.6687C9.85939 41.1525 11.7402 40.6925 13.6385 40.7888Z\" fill=\"#F7B8CE\"/><path d=\"M23.8882 37.6665L8.33183 22.1102C7.91925 21.6976 7.68747 21.138 7.68747 20.5545C7.68747 19.971 7.91925 19.4115 8.33183 18.9989L12.9987 14.332C13.4113 13.9194 13.9709 13.6876 14.5544 13.6876C15.1379 13.6876 15.6974 13.9194 16.11 14.332L31.6664 29.8883L23.8882 37.6665Z\" fill=\"#FFE4EE\"/><path d=\"M27.7773 33.7773L10.6654 16.6654L12.9988 14.3319C13.4114 13.9193 13.971 13.6875 14.5544 13.6875C15.1379 13.6875 15.6975 13.9193 16.1101 14.3319L31.6664 29.8883L27.7773 33.7773Z\" fill=\"#F5A3C0\"/><path opacity=\"0.6\" d=\"M22.0214 35.7997L23.8882 37.6665L31.6664 29.8883L29.7996 28.0216L22.0214 35.7997Z\" fill=\"#7A1240\"/><path d=\"M23.8883 37.6666L33.9999 40.0001L31.6665 29.8884L23.8883 37.6666Z\" fill=\"#FFE4EE\"/><path d=\"M30.1885 39.1443L33.9998 39.9999L33.1442 36.1886L30.1885 39.1443Z\" fill=\"#FFE4EE\"/></g>", "video": "<use href=\"#ft_video_stroke0_73327_6943\" fill=\"url(#ft_video_paint0_radial_73327_6943)\"/><use href=\"#ft_video_stroke0_73327_6943\" fill=\"url(#ft_video_paint1_radial_73327_6943)\"/><path d=\"M11 19.4257V42.7074C11 43.0923 11.4167 43.3328 11.75 43.1403L32.2379 31.3087C32.5739 31.1146 32.5705 30.6285 32.2318 30.4392L11.7439 18.9892C11.4106 18.803 11 19.0439 11 19.4257Z\" fill=\"#FFEDED\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_video_paint2_linear_73327_6943)\"/>", "pres": "<path d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\" fill=\"url(#ft_pres_paint0_radial_72919_57883)\"/><path d=\"M9 46.1468C7.89543 46.1468 7 45.2514 7 44.1468L7 22.1468C7 21.0422 7.89543 20.1468 9 20.1468L15.6667 20.1468L15.6667 46.1468L9 46.1468Z\" fill=\"#FAC49C\"/><path d=\"M15.6665 31.1468L15.6665 20.1468L40.6665 20.1468C41.7711 20.1468 42.6665 21.0422 42.6665 22.1468L42.6665 31.1468L15.6665 31.1468Z\" fill=\"#FF8165\"/><path d=\"M15.6665 46.1468L15.6665 31.1468L42.6665 31.1468L42.6665 44.1468C42.6665 45.2514 41.7711 46.1468 40.6665 46.1468L15.6665 46.1468Z\" fill=\"#F13110\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_pres_paint1_linear_72919_57883)\"/>", "md": "<path d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\" fill=\"url(#ft_md_paint0_radial_72919_57911)\"/><path d=\"M25 46C23.8954 46 23 45.1046 23 44L23 22C23 20.8954 23.8954 20 25 20L28 20C29.1046 20 30 20.8954 30 22L30 44C30 45.1046 29.1046 46 28 46L25 46Z\" fill=\"#8C9CA2\"/><path d=\"M12 46C10.8954 46 10 45.1046 10 44L10 22C10 20.8954 10.8954 20 12 20L15 20C16.1046 20 17 20.8954 17 22L17 44C17 45.1046 16.1046 46 15 46L12 46Z\" fill=\"#DBE3E5\"/><path d=\"M33 39C33 40.1046 32.1046 41 31 41L9 41C7.89543 41 7 40.1046 7 39L7 37C7 35.8954 7.89543 35 9 35L31 35C32.1046 35 33 35.8954 33 37L33 39Z\" fill=\"#A5B7BE\"/><path d=\"M33 30C33 31.1046 32.1046 32 31 32L9 32C7.89543 32 7 31.1046 7 30L7 28C7 26.8954 7.89543 26 9 26L31 26C32.1046 26 33 26.8954 33 28L33 30Z\" fill=\"#6E818F\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_md_paint1_linear_72919_57911)\"/>", "doc": "<path d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\" fill=\"url(#ft_doc_paint0_radial_73026_35479)\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_doc_paint1_linear_73026_35479)\"/><path d=\"M7 22C7 20.8954 7.89543 20 9 20H31C32.1046 20 33 20.8954 33 22V28.6667H7V22Z\" fill=\"#C0EEF2\"/><rect width=\"26\" height=\"8.66667\" transform=\"translate(7 28.6667)\" fill=\"#2E6FF1\"/><path d=\"M7 37.3333H33V44C33 45.1045 32.1046 46 31 46H9C7.89543 46 7 45.1045 7 44V37.3333Z\" fill=\"#158DEF\"/>", "csv": "<path d=\"M0 6.34941C0 3.0859 2.91832 0.440308 6.51826 0.440308H31.4965L51.2363 17.4753C51.7253 17.9186 52 18.5198 52 19.1466V46.5312C52 49.7947 49.0817 52.4403 45.4817 52.4403H6.51826C2.91833 52.4403 0 49.7947 0 46.5312V6.34941Z\" fill=\"url(#ft_csv_paint0_radial_72919_57940)\"/><path d=\"M9 33.587C7.89543 33.587 7 32.6916 7 31.587L7 23.587C7 22.4825 7.89543 21.587 9 21.587L17 21.587C18.1046 21.587 19 22.4825 19 23.587L19 31.587C19 32.6916 18.1046 33.587 17 33.587L9 33.587Z\" fill=\"#26D2BA\"/><path d=\"M9 47.587C7.89543 47.587 7 46.6916 7 45.587L7 37.587C7 36.4825 7.89543 35.587 9 35.587L17 35.587C18.1046 35.587 19 36.4825 19 37.587L19 45.587C19 46.6916 18.1046 47.587 17 47.587L9 47.587Z\" fill=\"#67D7E4\"/><path d=\"M23 47.587C21.8954 47.587 21 46.6916 21 45.587L21 37.587C21 36.4825 21.8954 35.587 23 35.587L31 35.587C32.1046 35.587 33 36.4825 33 37.587L33 45.587C33 46.6916 32.1046 47.587 31 47.587L23 47.587Z\" fill=\"#25CFBB\"/><path d=\"M31.4922 13.0844V0.450562L50.7731 17.118H35.9416C33.4843 17.118 31.4922 15.3121 31.4922 13.0844Z\" fill=\"url(#ft_csv_paint1_linear_72919_57940)\"/>", "edoc": "<g clip-path=\"url(#ft_edoc_clip0_73650_6756)\"><path d=\"M0 5.909C0 2.646 2.918 0 6.518 0H31.496L51.236 17.035C51.725 17.478 52 18.079 52 18.706V46.091C52 49.354 49.082 52 45.482 52H6.518C2.918 52 0 49.354 0 46.091V5.909Z\" fill=\"url(#ft_edoc_paint0_radial_73650_6756)\"/><path d=\"M31.4902 12.64V0.0100098L50.7702 16.68H35.9402C33.4802 16.68 31.4902 14.87 31.4902 12.64Z\" fill=\"url(#ft_edoc_paint1_linear_73650_6756)\"/><path d=\"M17 12.9971C17.4142 12.9971 17.75 13.3329 17.75 13.7471V14.3203C17.7499 14.7344 17.4141 15.0703 17 15.0703C16.647 15.0703 16.3532 14.8256 16.2734 14.4971H14.75V26.9971H16.2529C16.2783 26.6058 16.6023 26.2959 17 26.2959C17.4141 26.2959 17.7498 26.6318 17.75 27.0459V27.7471C17.75 28.1613 17.4142 28.4971 17 28.4971H11C10.5858 28.4971 10.25 28.1613 10.25 27.7471V27.0459C10.2502 26.6318 10.5859 26.2959 11 26.2959C11.3977 26.2959 11.7217 26.6058 11.7471 26.9971H13.25V14.4971H11.7266C11.6468 14.8256 11.353 15.0703 11 15.0703C10.5859 15.0703 10.2501 14.7344 10.25 14.3203V13.7471C10.25 13.3329 10.5858 12.9971 11 12.9971H17Z\" fill=\"#E6E4FF\"/><path d=\"M40 29.8201H11C9.89543 29.8201 9 31.014 9 32.4867V35.1534V37.9994H42V35.1534V32.4867C42 31.014 41.1046 29.8201 40 29.8201Z\" fill=\"#5B51F5\"/><path d=\"M40 46.1792H11C9.89543 46.1792 9 44.9853 9 43.5125V40.8459V37.9999H42V40.8459V43.5125C42 44.9853 41.1046 46.1792 40 46.1792Z\" fill=\"#9D97F7\"/></g>", "app": "<path d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\" fill=\"url(#ft_app_paint0_radial_72919_57955)\"/><path d=\"M9 33.1467C7.89543 33.1467 7 32.2513 7 31.1467L7 23.1467C7 22.0422 7.89543 21.1467 9 21.1467L17 21.1467C18.1046 21.1467 19 22.0422 19 23.1467L19 31.1467C19 32.2513 18.1046 33.1467 17 33.1467L9 33.1467Z\" fill=\"#D2C0E7\"/><path d=\"M9 47.1467C7.89543 47.1467 7 46.2513 7 45.1467L7 37.1467C7 36.0422 7.89543 35.1467 9 35.1467L17 35.1467C18.1046 35.1467 19 36.0422 19 37.1467L19 45.1467C19 46.2513 18.1046 47.1467 17 47.1467L9 47.1467Z\" fill=\"#B48BE4\"/><path d=\"M23 33.1467C21.8954 33.1467 21 32.2513 21 31.1467L21 23.1467C21 22.0422 21.8954 21.1467 23 21.1467L31 21.1467C32.1046 21.1467 33 22.0422 33 23.1467L33 31.1467C33 32.2513 32.1046 33.1467 31 33.1467L23 33.1467Z\" fill=\"#BF89FF\"/><path d=\"M23 47.1467C21.8954 47.1467 21 46.2513 21 45.1467L21 37.1467C21 36.0422 21.8954 35.1467 23 35.1467L31 35.1467C32.1046 35.1467 33 36.0422 33 37.1467L33 45.1467C33 46.2513 32.1046 47.1467 31 47.1467L23 47.1467Z\" fill=\"#D2A7FF\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_app_paint1_linear_72919_57955)\"/>", "gen": "<use href=\"#ft_gen_stroke0_73494_2\" fill=\"url(#ft_gen_paint0_radial_73494_2)\"/><use href=\"#ft_gen_stroke0_73494_2\" fill=\"url(#ft_gen_paint1_radial_73494_2)\"/><g clip-path=\"url(#ft_gen_clip0_73494_2)\"><path d=\"M9 24C9 22.8954 9.89543 22 11 22H32C33.1046 22 34 22.8954 34 24V24C34 25.1046 33.1046 26 32 26H11C9.89543 26 9 25.1046 9 24V24Z\" fill=\"#F7F7F7\"/><path d=\"M9 33C9 31.8954 9.89543 31 11 31H32C33.1046 31 34 31.8954 34 33V33C34 34.1046 33.1046 35 32 35H11C9.89543 35 9 34.1046 9 33V33Z\" fill=\"#DBDBDB\"/><path d=\"M9 42C9 40.8954 9.89543 40 11 40H22C23.1046 40 24 40.8954 24 42V42C24 43.1046 23.1046 44 22 44H11C9.89543 44 9 43.1046 9 42V42Z\" fill=\"#C2C2C2\"/></g><path d=\"M31.4902 12.6339V0L50.7711 16.6675H35.9397C33.4823 16.6675 31.4902 14.8616 31.4902 12.6339Z\" fill=\"url(#ft_gen_paint2_linear_73494_2)\"/>", "zip": "<use href=\"#ft_zip_stroke0_73480_39621\" fill=\"url(#ft_zip_paint0_radial_73480_39621)\"/><use href=\"#ft_zip_stroke0_73480_39621\" fill=\"url(#ft_zip_paint1_radial_73480_39621)\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_zip_paint2_linear_73480_39621)\"/><path d=\"M15.5583 36.1065V39.585H10.8949V36.1065H15.5583Z\" fill=\"#F8EBFF\"/><path d=\"M16.1099 19.9412C17.1467 19.9412 17.6651 19.9413 18.1228 20.0991C18.5275 20.2388 18.896 20.4668 19.2019 20.7664C19.5478 21.1051 19.7806 21.5684 20.2443 22.4957L21.8552 25.7189V45.9412H12.8994C10.4727 45.9412 9.25878 45.9409 8.33187 45.4686C7.51688 45.0532 6.85424 44.3906 6.43886 43.5756C5.96657 42.6487 5.96631 41.4348 5.96631 39.0081V24.5637C5.96631 22.9457 5.966 22.1362 6.28087 21.5182C6.55782 20.9747 6.99987 20.5327 7.54335 20.2557C8.16132 19.9409 8.97088 19.9412 10.5888 19.9412H16.1099ZM10.1727 34.6621C9.77382 34.6621 9.45047 34.9854 9.45047 35.3843V40.3073C9.45074 40.7059 9.77399 41.0295 10.1727 41.0295H16.2805C16.6789 41.0291 17.0025 40.7057 17.0028 40.3073V35.3843C17.0028 34.9856 16.6791 34.6624 16.2805 34.6621H10.1727ZM10.1727 30.0523C9.77392 30.0523 9.45063 30.3758 9.45047 30.7745C9.45047 31.1734 9.77382 31.4967 10.1727 31.4967H16.2805C16.6791 31.4964 17.0028 31.1732 17.0028 30.7745C17.0026 30.376 16.679 30.0526 16.2805 30.0523H10.1727ZM10.1727 25.5567C9.77383 25.5567 9.45047 25.8801 9.45047 26.2789C9.45047 26.6778 9.77383 27.0011 10.1727 27.0012H16.2805C16.6791 27.0008 17.0028 26.6776 17.0028 26.2789C17.0028 25.8803 16.6791 25.5571 16.2805 25.5567H10.1727Z\" fill-rule=\"evenodd\" clip-rule=\"evenodd\" fill=\"#F8EBFF\"/><path d=\"M27.9221 25.719L21.8552 25.7189V45.9412L27.9221 45.9412C30.3488 45.9412 31.5627 45.941 32.4896 45.4687C33.3046 45.0533 33.9673 44.3906 34.3826 43.5757C34.8549 42.6487 34.8552 41.4349 34.8552 39.0082V32.652C34.8552 30.2253 34.8549 29.0115 34.3826 28.0846C33.9673 27.2696 33.3046 26.6069 32.4896 26.1915C31.5627 25.7193 30.3488 25.719 27.9221 25.719Z\" fill=\"#C668FF\"/><path d=\"M27.9289 25.719H21.862L21.8228 35.7996H34.862V32.652C34.862 30.2253 34.8617 29.0115 34.3894 28.0846C33.974 27.2696 33.3114 26.6069 32.4964 26.1915C31.5695 25.7193 30.3556 25.719 27.9289 25.719Z\" fill=\"#E8C1FF\"/>", "sheet": "<use href=\"#ft_sheet_stroke0_72919_57869\" fill=\"#2F8632\"/><use href=\"#ft_sheet_stroke0_72919_57869\" fill=\"url(#ft_sheet_paint0_linear_72919_57869)\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"#4DCF52\"/><path d=\"M21.4192 26.9816V34.0505H5.78418V26.9816C5.78418 25.8172 5.78417 25.235 6.01922 24.7902C6.22598 24.399 6.5559 24.081 6.96168 23.8816C7.42299 23.655 8.02687 23.655 9.23465 23.655H17.9687C19.1765 23.655 19.7804 23.655 20.2417 23.8816C20.6475 24.081 20.9774 24.399 21.1841 24.7902C21.4192 25.235 21.4192 25.8172 21.4192 26.9816Z\" fill=\"#87E96E\"/><path d=\"M21.4192 34.0505H5.78418V44.2381C5.78418 45.4025 5.78417 45.9847 6.01922 46.4294C6.22598 46.8207 6.5559 47.1387 6.96168 47.338C7.42299 47.5646 8.02687 47.5646 9.23465 47.5646H21.4192V34.0505Z\" fill=\"#68CA55\"/><path d=\"M38.1325 44.2381V37.3771C38.1325 36.2127 38.1325 35.6305 37.8974 35.1857C37.6907 34.7945 37.3608 34.4765 36.955 34.2771C36.4937 34.0505 35.8898 34.0505 34.682 34.0505H21.4192V47.5646H34.682C35.8898 47.5646 36.4937 47.5646 36.955 47.338C37.3608 47.1387 37.6907 46.8207 37.8974 46.4294C38.1325 45.9847 38.1325 45.4025 38.1325 44.2381Z\" fill=\"#46A244\"/>", "img": "<use href=\"#ft_img_stroke0_73002_18932\" fill=\"url(#ft_img_paint0_radial_73002_18932)\"/><use href=\"#ft_img_stroke0_73002_18932\" fill=\"url(#ft_img_paint1_radial_73002_18932)\"/><path d=\"M15.9792 28.3107C17.9298 28.3107 19.5111 26.7294 19.5111 24.7788C19.5111 22.8281 17.9298 21.2468 15.9792 21.2468C14.0286 21.2468 12.4473 22.8281 12.4473 24.7788C12.4473 26.7294 14.0286 28.3107 15.9792 28.3107Z\" fill=\"#FAD7C0\"/><path d=\"M18.6274 47.45L29.6817 32.4119C30.524 31.2711 32.2084 31.2711 33.0507 32.4119L46 47.45H18.6274Z\" fill=\"#903900\"/><path d=\"M14.1521 34.0517C13.3099 33.0793 11.836 33.0793 10.9938 34.0517L4.49861 41.4322C4.17726 41.7973 3.99617 42.2672 4.00965 42.7535C4.10962 46.3584 5.03296 47.2717 8.91534 47.4501H26.575L14.1521 34.0517Z\" fill=\"#FFB27F\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_img_paint2_linear_73002_18932)\"/>", "pbk": "<use href=\"#ft_pbk_stroke0_73045_45632\" fill=\"url(#ft_pbk_paint0_radial_73045_45632)\"/><use href=\"#ft_pbk_stroke0_73045_45632\" fill=\"url(#ft_pbk_paint1_radial_73045_45632)\"/><use href=\"#ft_pbk_stroke0_73045_45632\" fill=\"url(#ft_pbk_paint2_radial_73045_45632)\"/><path d=\"M20.7429 22.3072H8.31429C6.48386 22.3072 5 23.5713 5 25.1307V27.866C5 28.6944 5.67157 29.366 6.5 29.366H20.7429V22.3072Z\" fill=\"#0B0379\"/><path d=\"M30.6857 25.1307C30.6857 23.5713 29.2019 22.3072 27.3714 22.3072H8C9.2592 22.2461 9.7247 22.5549 9.97143 23.8072V43.4837C9.97143 45.043 11.4553 46.3072 13.2857 46.3072H30.6857V25.1307Z\" fill=\"#D7F9FF\"/><path d=\"M34 40.7484C34 39.9199 33.3284 39.2484 32.5 39.2484H26.1286H20.2571C19.1526 39.2484 18.2704 40.1443 18.2405 41.2485C18.1514 44.533 17.5863 46.3072 14 46.3072H30.6857C32.5161 46.3072 34 45.043 34 43.4837V40.7484Z\" fill=\"#53E0FB\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_pbk_paint3_linear_73045_45632)\"/>", "pdf": "<path d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\" fill=\"url(#ft_pdf_paint0_radial_73040_44878)\"/><path d=\"M13.984 18.7963C15.0801 18.7965 15.9511 19.239 16.5652 19.7605C17.1577 20.2639 17.6083 20.9132 17.9659 21.5933C18.684 22.959 19.2464 24.8696 19.6779 27.2288C20.048 29.2519 20.4629 30.329 20.7901 30.8368C21.3198 30.5555 22.1304 29.935 23.2878 28.8125C24.5403 27.5977 25.9685 26.0562 27.6835 24.253C28.4214 23.4771 29.7675 23.3513 30.6899 23.972C31.6112 24.5928 31.7615 25.7253 31.0239 26.5008C29.371 28.2388 27.8482 29.8825 26.522 31.1688C25.2505 32.402 23.8958 33.5788 22.521 34.1574C21.7824 34.4681 20.8271 34.698 19.7842 34.4991C18.7201 34.2957 17.9508 33.7195 17.4193 33.0846C16.4461 31.9216 15.8707 30.0792 15.4492 27.7748C15.0386 25.5299 14.5447 23.9858 14.0523 23.0492C13.9911 22.9329 13.924 22.8358 13.8701 22.7491C13.756 22.8784 13.6225 23.0386 13.4791 23.2408C12.7909 24.2119 12.0084 25.783 11.1864 28.0302C10.839 28.9798 9.63923 29.5134 8.51027 29.2212C7.38252 28.9289 6.74862 27.9222 7.09439 26.9733C7.95671 24.616 8.86121 22.7297 9.80468 21.3985C10.2748 20.7354 10.8096 20.1296 11.4331 19.6711C12.0576 19.2121 12.922 18.7963 13.984 18.7963Z\" fill=\"white\"/><path d=\"M7 39.5734C7 38.4688 7.89543 37.5734 9 37.5734H33C34.1046 37.5734 35 38.4688 35 39.5734V43.5734C35 44.6779 34.1046 45.5734 33 45.5734H9C7.89543 45.5734 7 44.6779 7 43.5734V39.5734Z\" fill=\"#FF8165\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"#F08269\"/>", "txt": "<use href=\"#ft_txt_stroke0_73480_39605\" fill=\"url(#ft_txt_paint0_radial_73480_39605)\"/><use href=\"#ft_txt_stroke0_73480_39605\" fill=\"url(#ft_txt_paint1_radial_73480_39605)\"/><g clip-path=\"url(#ft_txt_clip0_73480_39605)\"><path d=\"M6.60791 21.6777C6.60791 20.5732 7.50334 19.6777 8.60791 19.6777H29.6079C30.7125 19.6777 31.6079 20.5732 31.6079 21.6777V21.6777C31.6079 22.7823 30.7125 23.6777 29.6079 23.6777H8.60791C7.50334 23.6777 6.60791 22.7823 6.60791 21.6777V21.6777Z\" fill=\"#D6FFFF\"/><path d=\"M6.60791 30.6777C6.60791 29.5732 7.50334 28.6777 8.60791 28.6777H29.6079C30.7125 28.6777 31.6079 29.5732 31.6079 30.6777V30.6777C31.6079 31.7823 30.7125 32.6777 29.6079 32.6777H8.60791C7.50334 32.6777 6.60791 31.7823 6.60791 30.6777V30.6777Z\" fill=\"#00FFEE\"/><path d=\"M6.60791 39.6777C6.60791 38.5732 7.50334 37.6777 8.60791 37.6777H19.6079C20.7125 37.6777 21.6079 38.5732 21.6079 39.6777V39.6777C21.6079 40.7823 20.7125 41.6777 19.6079 41.6777H8.60791C7.50334 41.6777 6.60791 40.7823 6.60791 39.6777V39.6777Z\" fill=\"#00FFFF\"/></g><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_txt_paint2_linear_73480_39605)\"/>", "flow": "<path d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\" fill=\"url(#ft_flow_paint0_radial_72919_57985)\"/><path d=\"M14 22.1467C14 21.0422 14.8954 20.1467 16 20.1467H24C25.1046 20.1467 26 21.0422 26 22.1467V30.1467C26 31.2513 25.1046 32.1467 24 32.1467H16C14.8954 32.1467 14 31.2513 14 30.1467V22.1467Z\" fill=\"#F7779B\"/><path d=\"M6 36.1467C6 35.0422 6.89543 34.1467 8 34.1467H16C17.1046 34.1467 18 35.0422 18 36.1467V44.1467C18 45.2513 17.1046 46.1467 16 46.1467H8C6.89543 46.1467 6 45.2513 6 44.1467V36.1467Z\" fill=\"#FF60D0\"/><path d=\"M22 36.1467C22 35.0422 22.8954 34.1467 24 34.1467H32C33.1046 34.1467 34 35.0422 34 36.1467V44.1467C34 45.2513 33.1046 46.1467 32 46.1467H24C22.8954 46.1467 22 45.2513 22 44.1467V36.1467Z\" fill=\"#F12B95\"/><path d=\"M31.4922 12.6441V0.0102539L50.7731 16.6777H35.9416C33.4843 16.6777 31.4922 14.8718 31.4922 12.6441Z\" fill=\"url(#ft_flow_paint1_linear_72919_57985)\"/>"};
const D="<linearGradient id=\"ft_mail_paint0_linear_72919_57971\" x1=\"0\" y1=\"-9.79204\" x2=\"52\" y2=\"-9.79204\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#F9BF39\"/><stop offset=\"0.225\" stop-color=\"#F9B926\"/><stop offset=\"0.45\" stop-color=\"#F8B312\"/></linearGradient><linearGradient id=\"ft_mail_paint1_linear_72919_57971\" x1=\"21.6658\" y1=\"46.2181\" x2=\"21.6658\" y2=\"22.2181\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FF8816\"/><stop offset=\"1\" stop-color=\"#99520D\"/></linearGradient><linearGradient id=\"ft_mail_paint2_linear_72919_57971\" x1=\"51.9157\" y1=\"16.6914\" x2=\"34.5437\" y2=\"-1.91588\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FED677\"/><stop offset=\"1\" stop-color=\"#FFF3CB\"/></linearGradient><radialGradient id=\"ft_note_paint0_radial_73045_45707\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#C913C6\"/><stop offset=\"1\" stop-color=\"#56033F\"/></radialGradient><radialGradient id=\"ft_note_paint1_radial_73045_45707\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"white\" stop-opacity=\"0.13\"/><stop offset=\"1\" stop-color=\"#B14101\" stop-opacity=\"0.08\"/></radialGradient><linearGradient id=\"ft_note_paint2_linear_73045_45707\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FFE9F6\" stop-opacity=\"0.8\"/><stop offset=\"1\" stop-color=\"#FF9AE1\"/></linearGradient><path id=\"ft_note_stroke0_73045_45707\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><radialGradient id=\"ft_json_paint0_radial_73040_45405\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#6C88AC\"/><stop offset=\"1\" stop-color=\"#24324A\"/></radialGradient><radialGradient id=\"ft_json_paint1_radial_73040_45405\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"#B9CBE0\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#B9CBE0\" stop-opacity=\"0.4\"/></radialGradient><linearGradient id=\"ft_json_paint2_linear_73040_45405\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#F1F5F9\"/><stop offset=\"1\" stop-color=\"#C9D6E3\"/></linearGradient><path id=\"ft_json_stroke0_73040_45405\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><radialGradient id=\"ft_skill_paint0_radial_73652_6761\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(4 -7) scale(62)\"><stop stop-color=\"#E85D8A\"/><stop offset=\"1\" stop-color=\"#7A1240\"/></radialGradient><linearGradient id=\"ft_skill_paint1_linear_73652_6761\" x1=\"50.0002\" y1=\"1.00001\" x2=\"33.0002\" y2=\"16\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FFEEF4\"/><stop offset=\"1\" stop-color=\"#F7B8CE\"/></linearGradient><clipPath id=\"ft_skill_clip0_73652_6761\"><rect width=\"52\" height=\"52\" fill=\"white\"/></clipPath><radialGradient id=\"ft_video_paint0_radial_73327_6943\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#FC0D1B\"/><stop offset=\"1\" stop-color=\"#AA0E11\"/></radialGradient><radialGradient id=\"ft_video_paint1_radial_73327_6943\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"white\" stop-opacity=\"0.13\"/><stop offset=\"1\" stop-color=\"#B14101\" stop-opacity=\"0.08\"/></radialGradient><linearGradient id=\"ft_video_paint2_linear_73327_6943\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FFE5E7\"/><stop offset=\"1\" stop-color=\"#FBB7BB\"/></linearGradient><path id=\"ft_video_stroke0_73327_6943\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><radialGradient id=\"ft_pres_paint0_radial_72919_57883\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(10.2478 9.43329) rotate(45.5535) scale(59.6252 45.5958)\"><stop stop-color=\"#E44907\"/><stop offset=\"1\" stop-color=\"#941805\"/></radialGradient><linearGradient id=\"ft_pres_paint1_linear_72919_57883\" x1=\"31.4922\" y1=\"-3.13275\" x2=\"50.7731\" y2=\"-3.13275\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#F97339\"/><stop offset=\"0.45\" stop-color=\"#F85712\"/></linearGradient><radialGradient id=\"ft_md_paint0_radial_72919_57911\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(44 50.4706) scale(52 39.7647)\"><stop stop-color=\"#637288\"/><stop offset=\"1\" stop-color=\"#404659\"/></radialGradient><linearGradient id=\"ft_md_paint1_linear_72919_57911\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#EDF1F2\"/><stop offset=\"1\" stop-color=\"#C4D1D4\"/></linearGradient><radialGradient id=\"ft_doc_paint0_radial_73026_35479\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(44 50.4706) scale(52 39.7647)\"><stop stop-color=\"#0E53DD\"/><stop offset=\"1\" stop-color=\"#092090\"/></radialGradient><linearGradient id=\"ft_doc_paint1_linear_73026_35479\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#E2F9FD\"/><stop offset=\"1\" stop-color=\"#9FEAF9\"/></linearGradient><radialGradient id=\"ft_csv_paint0_radial_72919_57940\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(44 50.9109) scale(52 39.7647)\"><stop stop-color=\"#1ECCB5\"/><stop offset=\"1\" stop-color=\"#148563\"/></radialGradient><linearGradient id=\"ft_csv_paint1_linear_72919_57940\" x1=\"51.9157\" y1=\"17.118\" x2=\"34.5437\" y2=\"-1.48924\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#E4F7FB\"/><stop offset=\"1\" stop-color=\"#A6E5F2\"/></linearGradient><radialGradient id=\"ft_edoc_paint0_radial_73650_6756\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(4 -7) scale(62)\"><stop stop-color=\"#5E58F2\"/><stop offset=\"1\" stop-color=\"#2A2390\"/></radialGradient><linearGradient id=\"ft_edoc_paint1_linear_73650_6756\" x1=\"50.0002\" y1=\"1.00001\" x2=\"33.0002\" y2=\"16\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#F1F0FF\"/><stop offset=\"1\" stop-color=\"#C9C5FA\"/></linearGradient><clipPath id=\"ft_edoc_clip0_73650_6756\"><rect width=\"52\" height=\"52\" fill=\"white\"/></clipPath><radialGradient id=\"ft_app_paint0_radial_72919_57955\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(44 50.4706) scale(52 39.7647)\"><stop stop-color=\"#B7A0D1\"/><stop offset=\"1\" stop-color=\"#533A6B\"/></radialGradient><linearGradient id=\"ft_app_paint1_linear_72919_57955\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#E3D8F3\"/><stop offset=\"1\" stop-color=\"#B7A0D1\"/></linearGradient><radialGradient id=\"ft_gen_paint0_radial_73494_2\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#9E9E9E\"/><stop offset=\"1\" stop-color=\"#2F2C2C\"/></radialGradient><radialGradient id=\"ft_gen_paint1_radial_73494_2\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"white\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"white\" stop-opacity=\"0.24\"/></radialGradient><linearGradient id=\"ft_gen_paint2_linear_73494_2\" x1=\"51.9137\" y1=\"16.6675\" x2=\"34.5418\" y2=\"-1.9398\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FAFAFA\"/><stop offset=\"1\" stop-color=\"#D9D9D9\"/></linearGradient><path id=\"ft_gen_stroke0_73494_2\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><clipPath id=\"ft_gen_clip0_73494_2\"><rect width=\"25\" height=\"22\" fill=\"white\" transform=\"translate(9 22)\"/></clipPath><radialGradient id=\"ft_zip_paint0_radial_73480_39621\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#A200FF\"/><stop offset=\"1\" stop-color=\"#350953\"/></radialGradient><radialGradient id=\"ft_zip_paint1_radial_73480_39621\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"white\" stop-opacity=\"0.13\"/><stop offset=\"1\" stop-color=\"#B14101\" stop-opacity=\"0.08\"/></radialGradient><linearGradient id=\"ft_zip_paint2_linear_73480_39621\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#F2DAFF\"/><stop offset=\"1\" stop-color=\"#DA9AFF\"/></linearGradient><path id=\"ft_zip_stroke0_73480_39621\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><linearGradient id=\"ft_sheet_paint0_linear_72919_57869\" x1=\"33.3898\" y1=\"16.8252\" x2=\"41.3252\" y2=\"6.19595\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#2F8632\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#1C5D1F\"/></linearGradient><path id=\"ft_sheet_stroke0_72919_57869\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><radialGradient id=\"ft_img_paint0_radial_73002_18932\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#F5A51B\"/><stop offset=\"1\" stop-color=\"#E95302\"/></radialGradient><radialGradient id=\"ft_img_paint1_radial_73002_18932\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"white\" stop-opacity=\"0.13\"/><stop offset=\"1\" stop-color=\"#B14101\" stop-opacity=\"0.08\"/></radialGradient><linearGradient id=\"ft_img_paint2_linear_73002_18932\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FFF3E4\"/><stop offset=\"1\" stop-color=\"#FFCCAC\"/></linearGradient><path id=\"ft_img_stroke0_73002_18932\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><radialGradient id=\"ft_pbk_paint0_radial_73045_45632\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(10.2478 9.43329) rotate(45.5535) scale(59.6252 45.5958)\"><stop stop-color=\"#E44907\"/><stop offset=\"1\" stop-color=\"#941805\"/></radialGradient><radialGradient id=\"ft_pbk_paint1_radial_73045_45632\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#4BD2EA\"/><stop offset=\"1\" stop-color=\"#007BC1\"/></radialGradient><radialGradient id=\"ft_pbk_paint2_radial_73045_45632\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"#B38EEB\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#B38EEB\" stop-opacity=\"0.4\"/></radialGradient><linearGradient id=\"ft_pbk_paint3_linear_73045_45632\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FEFDFF\"/><stop offset=\"1\" stop-color=\"#4BD2EA\"/></linearGradient><path id=\"ft_pbk_stroke0_73045_45632\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><radialGradient id=\"ft_pdf_paint0_radial_73040_44878\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#F2542C\"/><stop offset=\"1\" stop-color=\"#730716\"/></radialGradient><radialGradient id=\"ft_txt_paint0_radial_73480_39605\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#0DFCFC\"/><stop offset=\"1\" stop-color=\"#097878\"/></radialGradient><radialGradient id=\"ft_txt_paint1_radial_73480_39605\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(21.2727 21.2727) scale(35.4545)\"><stop offset=\"0.7\" stop-color=\"white\" stop-opacity=\"0.13\"/><stop offset=\"1\" stop-color=\"#B14101\" stop-opacity=\"0.08\"/></radialGradient><linearGradient id=\"ft_txt_paint2_linear_73480_39605\" x1=\"51.9157\" y1=\"16.6777\" x2=\"34.5437\" y2=\"-1.92955\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#E8FFFF\"/><stop offset=\"1\" stop-color=\"#B2FFFE\"/></linearGradient><path id=\"ft_txt_stroke0_73480_39605\" d=\"M0 5.9091C0 2.6456 2.91832 0 6.51826 0H31.4965L51.2363 17.035C51.7253 17.4782 52 18.0794 52 18.7063V46.0909C52 49.3544 49.0817 52 45.4817 52H6.51826C2.91833 52 0 49.3544 0 46.0909V5.9091Z\"/><clipPath id=\"ft_txt_clip0_73480_39605\"><rect width=\"25\" height=\"22\" fill=\"white\" transform=\"translate(6.60791 19.6777)\"/></clipPath><radialGradient id=\"ft_flow_paint0_radial_72919_57985\" cx=\"0\" cy=\"0\" r=\"1\" gradientUnits=\"userSpaceOnUse\" gradientTransform=\"translate(7.09091 4.72727) scale(63.8182)\"><stop stop-color=\"#F22C5A\"/><stop offset=\"1\" stop-color=\"#730744\"/></radialGradient><linearGradient id=\"ft_flow_paint1_linear_72919_57985\" x1=\"31.4922\" y1=\"21.9785\" x2=\"50.7731\" y2=\"-1.94994\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FBBCC0\"/><stop offset=\"0.3\" stop-color=\"#F66F78\"/><stop offset=\"1\" stop-color=\"#F5669F\"/></linearGradient>";

const sp=document.createElementNS('http://www.w3.org/2000/svg','svg');sp.setAttribute('width','0');sp.setAttribute('height','0');sp.setAttribute('aria-hidden','true');sp.style.cssText='position:absolute;width:0;height:0;overflow:hidden';sp.innerHTML='<defs>'+D+'</defs>';
RTM_L.prepend(sp);
const EXT={pdf:'pdf',doc:'doc',docx:'doc',rtf:'doc',xls:'sheet',xlsx:'sheet',csv:'csv',ppt:'pres',pptx:'pres',key:'pres',zip:'zip',rar:'zip',png:'img',jpg:'img',jpeg:'img',gif:'img',webp:'img',svg:'img',md:'md',txt:'txt',json:'json',eml:'mail',msg:'mail',mp4:'video',mov:'video'};
const FT=(k,size)=>`<span class="fti"${size?` style="--fs:${size}px"`:''}><svg viewBox="0 0 52 52" fill="none" aria-hidden="true">${B[k]||B.gen}</svg></span>`;
const FTname=(n,size)=>{const e=((n||'').match(/\.([a-z0-9]+)$/i)||[])[1];return FT(EXT[(e||'').toLowerCase()]||(e?'gen':'doc'),size)};
const FText=e=>EXT[(e||'').toLowerCase()]||'gen';
return {FT,FTname,FText};})();
const {FT, FTname} = RTM_FT;
let booted = false;
function boot() {
  booted = true;
  document.body.append(RTM_L);
  RTM_L.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="metal" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21"><stop offset="0" stop-color="#ececec"/><stop offset=".45" stop-color="#cfcfcf"/><stop offset="1" stop-color="#9c9c9c"/></linearGradient><linearGradient id="dpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eeeeef"/></linearGradient><linearGradient id="dfold" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e8e8e8"/><stop offset="1" stop-color="#d7d7d7"/></linearGradient></defs></svg>');
const RTM_PM={"Upload files": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 15V4M8 8l4-4 4 4\"></path><path d=\"M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13\"></path></svg>", "Upload folder": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M3.5 7.5V17a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V9.5a2 2 0 0 0-2-2h-6.3L10.4 5H5.5a2 2 0 0 0-2 2.5Z\"></path><path d=\"M12 16v-5M9.5 13.5 12 11l2.5 2.5\"></path></svg>", "Add from Repository": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3.5\" y=\"4.5\" width=\"17\" height=\"5\" rx=\"1.5\"></rect><path d=\"M5 9.5v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8M10 13.5h4\"></path></svg>", "Web search": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"></circle><path d=\"M3.5 12h17M12 3.5c2.4 2.5 3.4 5.3 3.4 8.5s-1 6-3.4 8.5c-2.4-2.5-3.4-5.3-3.4-8.5s1-6 3.4-8.5Z\"></path></svg>", "Deep research": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"10.5\" cy=\"10.5\" r=\"6\"></circle><path d=\"m20 20-5.2-5.2M10.5 7.5v6M7.5 10.5h6\"></path></svg>", "SharePoint": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"9.3\" cy=\"7.1\" r=\"4.6\" fill=\"#036C70\"></circle><circle cx=\"15.1\" cy=\"12.1\" r=\"4.9\" fill=\"#1A9BA1\"></circle><circle cx=\"10.2\" cy=\"17.6\" r=\"3.9\" fill=\"#37C6D0\"></circle><path d=\"M4.2 8.4h7.2v9.9H4.2z\" fill=\"#000\" opacity=\".12\"></path><rect x=\"1.6\" y=\"7.4\" width=\"9.6\" height=\"9.6\" rx=\"1.2\" fill=\"#03787C\"></rect><path d=\"M8.6 10.3a2.4 2.4 0 0 0-3.4.3c-.5.9.2 1.6 1.1 1.9 1 .4 1.9.9 1.6 1.9-.3.9-1.7 1.2-2.9.5\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.05\" stroke-linecap=\"round\"></path></svg>", "Google Drive": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M8.6 2.8h6.8l6.4 11.1h-6.8z\" fill=\"#FFCF63\"></path><path d=\"M2.2 13.9L5.6 8l6.8 11.8H5.6z\" fill=\"#11A861\"></path><path d=\"M8.6 2.8L2.2 13.9h6.8L12.4 8z\" fill=\"#4688F1\"></path><path d=\"M5.6 19.8h12.4l3.4-5.9H9z\" fill=\"#3C7DE0\"></path></svg>", "OneDrive": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7.9 8.4a4.6 4.6 0 0 1 8.4-1.3 3.7 3.7 0 0 1 4.3 2.6 3.3 3.3 0 0 1-.9 6.5H7.2A4.2 4.2 0 0 1 7.9 8.4z\" fill=\"#0364B8\"></path><path d=\"M7.2 16.2h11.5a3.3 3.3 0 0 0 2.6-5.3 10 10 0 0 0-6.6 1.1 9 9 0 0 0-5.4-1.4 4.2 4.2 0 0 0-2.1 5.6z\" fill=\"#28A8EA\"></path></svg>", "Dropbox": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6.6 3.4L1.6 6.9l5 3.5 5.4-3.5zM17.4 3.4l5 3.5-5 3.5L12 6.9zM1.6 13.9l5-3.5 5.4 3.5-5.4 3.5zM22.4 13.9l-5-3.5-5.4 3.5 5.4 3.5z\" fill=\"#0061FE\"></path><path d=\"M6.8 18.6l5.2-3.4 5.2 3.4-5.2 2.9z\" fill=\"#0061FE\" opacity=\".85\"></path></svg>"};
(()=>{
const root=RTM_RV;
const P=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ic={
 chev:P('<path d="m9 6 6 6-6 6"/>'),
 x:P('<path d="M6 6l12 12M18 6 6 18"/>'),
 plus:P('<path d="M12 5v14M5 12h14"/>'),
 check:P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
 folder:P('<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8A1.5 1.5 0 0 1 20.5 9.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5Z"/>'),
 list:P('<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>'),
 group:P('<path d="M8 4.5h8.5a2 2 0 0 1 2 2V17"/><rect x="4.5" y="8" width="11" height="12" rx="2"/>'),
 split:P('<path d="M7 4.5v5a3 3 0 0 0 3 3h4a3 3 0 0 1 3 3v4M17 4.5v5a3 3 0 0 1-3 3"/>'),
 clip:P('<path d="m19 11.5-6.9 6.9a4.2 4.2 0 0 1-6-6l7.4-7.4a2.8 2.8 0 0 1 4 4l-7.4 7.3a1.4 1.4 0 0 1-2-2l6.5-6.5"/>'),
 cond:P('<path d="M6 4.5v6.5a3 3 0 0 0 3 3h9.5M15 10.5l3.5 3.5-3.5 3.5"/>'),
 at:P('<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.3 6.7"/>'),
 text:P('<path d="M5 6.5h14M5 11h14M5 15.5h9"/>'),
 date:P('<rect x="4.5" y="5.5" width="15" height="14" rx="2.5"/><path d="M4.5 10h15M9 3.5v3.5M15 3.5v3.5"/>'),
 yn:P('<circle cx="12" cy="12" r="8"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>'),
 money:P('<path d="M12 4v16M16 7.5c-.8-1.3-2.2-2-4-2-2.4 0-4 1.2-4 3s1.6 2.6 4 3.2 4 1.5 4 3.3-1.6 3-4 3c-1.9 0-3.4-.8-4.2-2.2"/>'),
 cls:P('<path d="M4.5 12.5 11.5 5.5h7v7l-7 7z"/><circle cx="15" cy="9" r="1.2"/>'),
 chat:P('<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V16h0A2.5 2.5 0 0 1 5 13.5z"/>'),
 down:P('<path d="M12 4.5v11M7 11l5 5 5-5M5 19.5h14"/>'),
 filter:P('<path d="M4.5 6.5h15M7.5 12h9M10.5 17.5h3"/>'),
 search:P('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 3.5 3.5"/>'),
 redo:P('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>'),
 send:P('<path d="M12 19V5M6 11l6-6 6 6"/>'),
 sum:P('<path d="M5 6.5h14M5 11h10M5 15.5h14M5 20h7"/>'),
 back:P('<path d="M15 6l-6 6 6 6"/>'),
 eye:P('<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'),
 nr:'<svg viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.3" stroke="#b8862e" stroke-width="1.4"/><path d="M6.4 6.3a1.7 1.7 0 0 1 3.3.5c0 1.1-1.7 1.4-1.7 2.4" stroke="#b8862e" stroke-width="1.3" stroke-linecap="round"/><circle cx="8" cy="11.3" r=".8" fill="#b8862e"/></svg>',
 hist:P('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/><path d="M12 8v4l2.5 1.5"/>'),
 flag:P('<path d="M6 20.5V4.5M6 5h10.5l-2 3.75 2 3.75H6"/>'),
 open:P('<path d="M14 5h5v5M19 5l-8 8M17 14v4a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18V8.5A1.5 1.5 0 0 1 6.5 7h4"/>'),
 edit:P('<path d="M14.5 5.5l4 4M5 19l1-4.5L15.5 5a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2L9.5 18z"/>')
};
const TYPES={text:['Text',ic.text],pick:['Single select',P('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/>')],multi:['Multi-select',P('<rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/><path d="m8.5 12.2 2.4 2.3 4.6-5"/>')],num:['Number',P('<path d="M9.5 4.5 8 19.5M16 4.5l-1.5 15M5 9h14.5M4.5 15H19"/>')],date:['Date',ic.date],yn:['Yes / No',ic.yn],money:['Currency',ic.money],cls:['Classify',ic.cls]};
const doc=`<span class="doc">${DOC}</span>`;

/* ---- files and folders ---- */
let F={
 nw1:{n:'Northwind MSA (2022).pdf',f:'nw',p:38,d:'12 Mar 2022'},
 nw2:{n:'Northwind Amendment 1 (2023).pdf',f:'nw',p:4,d:'2 Feb 2023'},
 nw3:{n:'Northwind Amendment 2 (2025).pdf',f:'nw',p:6,d:'18 Jun 2025'},
 bw1:{n:'Brightwell MSA v4.docx',f:'bw',p:42,d:'22 Sep 2026'},
 bw2:{n:'Brightwell DPA.docx',f:'bw',p:14,d:'22 Sep 2026'},
 bw3:{n:'Brightwell Order Form.pdf',f:'bw',p:3,d:'22 Sep 2026'},
 hx1:{n:'Helix subscription agreement.pdf',f:'hx',p:27,d:'14 Feb 2024'},
 hx2:{n:'Helix DPA.pdf',f:'hx',p:11,d:'14 Feb 2024'},
 ob1:{n:'Orbis services agreement.pdf',f:'ob',p:19,d:'1 Jan 2024'},
 pc1:{n:'Pinecrest staffing agreement.pdf',f:'pc',p:24,d:'1 Feb 2023'},
 pc2:{n:'Pinecrest Amendment 1 (2024).pdf',f:'pc',p:3,d:'9 Dec 2024'}
};
let FOLD={nw:'Northwind Logistics',bw:'Brightwell Analytics',hx:'Helix Cloud',ob:'Orbis Facilities',pc:'Pinecrest Staffing'};
let FORDER=['nw','bw','hx','ob','pc'];

/* ---- columns ---- */
let COLS=[
 {k:'cp',l:'Counterparty',t:'text',q:'Who is the counterparty to this agreement?'},
 {k:'law',l:'Governing law',t:'text',q:'Which law governs this agreement?'},
 {k:'exp',l:'Expiry',t:'date',q:'When does the current term end, taking any amendments into account?'},
 {k:'ren',l:'Auto-renewal',t:'text',q:'Does the agreement renew automatically, and how much notice stops it?'},
 {k:'cap',l:'Liability cap',t:'money',q:'What is the cap on our liability, including any super-caps?'},
 {k:'asg',l:'Assignment needs consent',t:'yn',q:'Do we need the counterparty’s consent to assign this agreement?'},
 {k:'con',l:'Consent route',t:'text',dep:'asg',cond:'Yes',q:'If @asg is Yes, who must consent, in what form and with how much notice?'},
 {k:'dpa',l:'Against our DPA standard',t:'cls',file:'Clavia DPA standard v3.pdf',q:'Compare breach notice, subprocessor and audit terms with @file and say where they deviate.'}
];
const colBy=k=>COLS.find(c=>c.k===k);

/* ---- answers: [value, sub, flag, source-quote] ---- */
let V={
 nw1:{cp:['Northwind Logistics Ltd'],law:['England and Wales'],exp:['30 Jun 2025','Before amendments'],ren:['Yes · 60 days’ notice'],cap:['100% of annual fees'],asg:['Yes'],con:['Northwind’s prior written consent','30 days’ notice'],dpa:['Deviates','Subprocessor notice 15 days (ours 30)','a']},
 nw2:{cp:['Northwind Logistics Ltd'],law:['England and Wales'],exp:['No change'],ren:['Yes · 90 days’ notice','Notice period changed'],cap:['No change'],asg:['No change'],con:['No change'],dpa:['No DPA terms in this file',null,null,'mut']},
 nw3:{cp:['Northwind Logistics Ltd'],law:['England and Wales'],exp:['30 Jun 2027','Term extended'],ren:['No change'],cap:['150% of annual fees','Cap raised'],asg:['No change'],con:['No change'],dpa:['No DPA terms in this file',null,null,'mut']},
 bw1:{cp:['Brightwell Analytics plc'],law:['England and Wales'],exp:['31 Mar 2029','36-month term'],ren:['No'],cap:['150% of annual fees','£3m data super-cap'],asg:['No'],dpa:['No DPA terms in this file',null,null,'mut']},
 bw2:{cp:['Brightwell Analytics plc'],law:['England and Wales'],exp:['Coterminous with the MSA'],ren:['Follows the MSA',null,null,'mut'],cap:['Per MSA',null,null,'mut'],asg:['No'],dpa:['Deviates','24-hour breach notice (ours 48)','r']},
 bw3:{cp:['Brightwell Analytics plc'],law:['Per MSA',null,null,'mut'],exp:['31 Mar 2029'],ren:['No'],cap:['Per MSA',null,null,'mut'],asg:['No'],dpa:['Not applicable',null,null,'mut']},
 hx1:{cp:['Helix Cloud Inc.'],law:['New York'],exp:['14 Feb 2027','Renews unless notice by 15 Jan','a'],ren:['Yes · 30 days’ notice'],cap:['12 months’ fees'],asg:['Yes'],con:['Helix’s consent, not unreasonably withheld','Affiliates excluded'],dpa:['No DPA terms in this file',null,null,'mut']},
 hx2:{cp:['Helix Cloud Inc.'],law:['New York'],exp:['Coterminous with the agreement'],ren:['Follows the agreement',null,null,'mut'],cap:['Uncapped for data breach',null,'r'],asg:['Yes'],con:['Follows the agreement',null,null,'mut'],dpa:['Matches','48-hour notice, 30 days for subprocessors','g']},
 ob1:{cp:['Orbis Facilities Ltd'],law:['Scotland'],exp:['31 Dec 2026','Ends in 5 weeks','a'],ren:['No'],cap:['£500,000'],asg:['No'],dpa:['Not applicable','No personal data processed',null,'mut']},
 pc1:{cp:['Pinecrest Staffing LLC'],law:['Delaware'],exp:['31 Jan 2026','Before amendment'],ren:['Yes · 60 days’ notice'],cap:['Fees paid in the prior 6 months'],asg:['Yes'],con:['Pinecrest’s written consent','60 days’ notice; covers change of control'],dpa:['Deviates','No audit right','a']},
 pc2:{cp:['Pinecrest Staffing LLC'],law:['Delaware'],exp:['31 Jan 2027','Term extended by 12 months'],ren:['No change'],cap:['No change'],asg:['No change'],con:['No change'],dpa:['No DPA terms in this file',null,null,'mut']}
};
/* unified answers when a folder's files are analysed together */
let GV={
 nw:{cp:['Northwind Logistics Ltd'],law:['England and Wales'],exp:['30 Jun 2027','Extended by Amendment 2'],ren:['Yes · 90 days’ notice','Changed by Amendment 1'],cap:['150% of annual fees','Raised by Amendment 2'],asg:['Yes'],con:['Northwind’s prior written consent','30 days’ notice'],dpa:['Deviates','Subprocessor notice 15 days (ours 30)','a']},
 bw:{cp:['Brightwell Analytics plc'],law:['England and Wales'],exp:['31 Mar 2029','36-month term'],ren:['No'],cap:['150% of annual fees','£3m data super-cap'],asg:['No'],dpa:['Deviates','24-hour breach notice (ours 48)','r']},
 hx:{cp:['Helix Cloud Inc.'],law:['New York'],exp:['14 Feb 2027','Renews unless notice by 15 Jan','a'],ren:['Yes · 30 days’ notice'],cap:['12 months’ fees','Uncapped for data breach','r'],asg:['Yes'],con:['Helix’s consent, not unreasonably withheld','Affiliates excluded'],dpa:['Matches','48-hour notice, 30 days for subprocessors','g']},
 pc:{cp:['Pinecrest Staffing LLC'],law:['Delaware'],exp:['31 Jan 2027','Extended by Amendment 1'],ren:['Yes · 60 days’ notice'],cap:['Fees paid in the prior 6 months'],asg:['Yes'],con:['Pinecrest’s written consent','60 days’ notice; covers change of control'],dpa:['Deviates','No audit right','a']}
};
let QUOTE={
 'nw:exp':[['nw3','p. 2, §1.1','The Term is extended so that it expires on <mark>30 June 2027</mark>.']],
 'nw:cap':[['nw3','p. 3, §4','Clause 14.2 is amended so that the cap is <mark>150% of the Fees</mark> paid in the preceding twelve months.']],
 'nw:ren':[['nw2','p. 1, §2','The words “sixty (60) days” are replaced by <mark>“ninety (90) days”</mark>.']],
 'bw2:dpa':[['bw2','p. 6, §5.1','The Processor shall notify the Controller of a Personal Data Breach <mark>within twenty-four (24) hours</mark>.']],
 'bw:dpa':[['bw2','p. 6, §5.1','The Processor shall notify the Controller of a Personal Data Breach <mark>within twenty-four (24) hours</mark>.']],
 'hx2:cap':[['hx2','p. 9, §11','Notwithstanding the Agreement, <mark>no limitation of liability shall apply</mark> to a breach of this DPA.']],
 'ob1:exp':[['ob1','p. 2, §3.1','This Agreement shall continue until <mark>31 December 2026</mark> and shall then expire.']]
};
let SUMS={
 nw:[['Term runs to 30 June 2027','Amendment 2 extended it by two years from the original 30 June 2025.'],['Renewal notice is now 90 days','Amendment 1 lengthened it from 60 days. Notice must reach them by 1 April 2027.'],['Liability cap went up','From 100% to 150% of annual fees in Amendment 2.'],['Nothing else changed','Governing law, assignment and DPA terms are as in the 2022 MSA.']],
 bw:[['The DPA is the issue','It commits us to a 24-hour breach notice; our standard is 48.'],['MSA and Order Form agree','36-month term to 31 March 2029, no auto-renewal.'],['Caps sit in the MSA','150% of annual fees with a £3m data super-cap.']],
 hx:[['Renewal is the next decision','Renews on 14 February 2027 unless notice is given by 15 January.'],['The DPA removes the cap','Data-breach liability is uncapped, which overrides the 12 months’ fees cap.'],['DPA otherwise matches ours','48-hour notice and 30 days for new subprocessors.']],
 pc:[['Term extended to 31 January 2027','Amendment 1 added twelve months; nothing else changed.'],['Consent covers change of control','A sale of our business would need Pinecrest’s consent.'],['No audit right','Deviates from our DPA standard.']]
};

/* ---- rows ---- */
let uid=0;
let ROWS=[{id:'g'+(++uid),kind:'group',files:['nw1','nw2','nw3'],name:'Northwind MSA + 2 amendments',open:false}].concat(['bw1','bw2','bw3','hx1','hx2','ob1','pc1','pc2'].map(f=>({id:f,kind:'file',files:[f]})));
let view='flat',sel=new Set(),shutF=new Set(),active=null,side=null,CUST={},busyCols=new Set(),busyRows=new Set();
let ASG={},BUSYK=new Set(),RVM=null,BIZ=false,XO={st:true,src:true,ver:false},RULES={who:'legal',low:true,clash:true,sync:true,amd:false,exp:'legal',unv:true,keep:'3y'},RLOG=[['Grace Coleman','turned on “A sync changes a verified answer”','14 Nov'],['Roger Bennett','limited exports to Legal','12 Nov'],['Roger Bennett','set history to keep for 3 years','2 Oct']];let rf='all',PG={},SEC={},SET='sup',SRC='',NEWD=[],SYNCED=new Set();
/* ---- datasets: one per review table ---- */
const NWF={"n1": {"n": "Brightline Hosting – Master Agreement", "f": "te", "p": 36, "d": "7 Apr 2024", "k": "Agreement", "x": "pdf"}, "n2": {"n": "Thornfield IT – Master Agreement", "f": "te", "p": 26, "d": "6 Dec 2024", "k": "Agreement", "x": "pdf"}, "n3": {"n": "Northgate Telecom – Master Agreement", "f": "te", "p": 18, "d": "4 Jan 2021", "k": "Agreement", "x": "pdf"}, "n4": {"n": "Garnet Cloud – Master Agreement", "f": "te", "p": 35, "d": "3 Dec 2024", "k": "Agreement", "x": "pdf"}, "n5": {"n": "Ingram Telephony – Master Agreement", "f": "te", "p": 47, "d": "17 Feb 2022", "k": "Agreement", "x": "pdf"}, "n6": {"n": "Silverline Payroll – Master Agreement 5", "f": "se", "p": 25, "d": "12 Sep 2021", "k": "Agreement", "x": "docx"}, "n7": {"n": "Oakline Facilities – Master Agreement 2", "f": "fa", "p": 20, "d": "26 Feb 2022", "k": "Agreement", "x": "docx"}, "n8": {"n": "Fairholt Engineering – Master Agreement 6", "f": "fa", "p": 35, "d": "15 Jun 2022", "k": "Agreement", "x": "docx"}, "n9": {"n": "Dunmore Electrical – Master Agreement 5", "f": "fa", "p": 41, "d": "20 Nov 2023", "k": "Agreement", "x": "pdf"}, "n10": {"n": "Garnet Cloud – Master Agreement 4", "f": "te", "p": 26, "d": "6 Dec 2024", "k": "Agreement", "x": "pdf"}, "n11": {"n": "Redbrook Insurance Brokers – Master Agreement 2", "f": "se", "p": 37, "d": "8 Feb 2022", "k": "Agreement", "x": "pdf"}, "n12": {"n": "Elmstead Furniture – Master Agreement 4", "f": "fa", "p": 42, "d": "25 Jul 2023", "k": "Agreement", "x": "pdf"}, "n13": {"n": "Thistle Cleaning – Master Agreement 3", "f": "fa", "p": 44, "d": "22 Jan 2021", "k": "Agreement", "x": "pdf"}, "n14": {"n": "Highmoor Recruitment – Master Agreement", "f": "se", "p": 23, "d": "26 Nov 2023", "k": "Agreement", "x": "docx"}, "n15": {"n": "Blackwater Data Centres – Master Agreement", "f": "te", "p": 27, "d": "23 Feb 2022", "k": "Agreement", "x": "docx"}, "n16": {"n": "Penrose Telecoms – Master Agreement", "f": "te", "p": 18, "d": "19 Apr 2024", "k": "Agreement", "x": "docx"}, "n17": {"n": "Parkes Security – Master Agreement", "f": "fa", "p": 21, "d": "10 Oct 2022", "k": "Agreement", "x": "pdf"}, "n18": {"n": "Tamsin Office Supplies – Master Agreement", "f": "fa", "p": 24, "d": "12 Sep 2021", "k": "Agreement", "x": "docx"}, "n19": {"n": "Kinross Facilities – Master Agreement 3", "f": "fa", "p": 28, "d": "11 May 2021", "k": "Agreement", "x": "docx"}, "n20": {"n": "Stanway Hardware – Master Agreement", "f": "fa", "p": 46, "d": "16 Jan 2021", "k": "Agreement", "x": "pdf"}, "n21": {"n": "Kinross Facilities – Master Agreement 5", "f": "fa", "p": 30, "d": "13 Jul 2023", "k": "Agreement", "x": "docx"}, "n22": {"n": "Hartwell Logistics – Master Agreement 6", "f": "se", "p": 45, "d": "1 Oct 2022", "k": "Agreement", "x": "pdf"}, "n23": {"n": "Hollis Legal Print – Master Agreement 6", "f": "se", "p": 19, "d": "17 Nov 2023", "k": "Agreement", "x": "docx"}, "n24": {"n": "Dunmore Electrical – Master Agreement 6", "f": "fa", "p": 42, "d": "21 Dec 2024", "k": "Agreement", "x": "pdf"}, "n25": {"n": "Ivory Print – Master Agreement 5", "f": "se", "p": 39, "d": "11 Nov 2023", "k": "Agreement", "x": "pdf"}, "n26": {"n": "Kerrow Payments – Master Agreement 3", "f": "te", "p": 24, "d": "25 Oct 2022", "k": "Agreement", "x": "pdf"}, "n27": {"n": "Yardley Uniforms – Master Agreement 6", "f": "fa", "p": 32, "d": "18 Mar 2023", "k": "Agreement", "x": "pdf"}, "n28": {"n": "Tolland Software – Master Agreement 4", "f": "te", "p": 41, "d": "23 May 2021", "k": "Agreement", "x": "pdf"}, "n29": {"n": "Garnet Cloud – Master Agreement 2", "f": "te", "p": 24, "d": "4 Oct 2022", "k": "Agreement", "x": "pdf"}, "n30": {"n": "Saltmarsh Media – Master Agreement 6", "f": "se", "p": 29, "d": "22 Jan 2021", "k": "Agreement", "x": "docx"}, "n31": {"n": "Westbrook Energy – Master Agreement", "f": "fa", "p": 36, "d": "10 Oct 2022", "k": "Agreement", "x": "pdf"}, "n32": {"n": "Nook Office – Master Agreement 2", "f": "fa", "p": 31, "d": "22 Jan 2021", "k": "Agreement", "x": "docx"}, "n33": {"n": "Saltmarsh Media – Master Agreement", "f": "se", "p": 36, "d": "17 Nov 2023", "k": "Agreement", "x": "pdf"}, "n34": {"n": "Pinecrest Software – Master Agreement 4", "f": "te", "p": 47, "d": "3 Dec 2024", "k": "Agreement", "x": "docx"}, "n35": {"n": "Tamsin Office Supplies – Master Agreement 2", "f": "fa", "p": 44, "d": "13 Jul 2023", "k": "Agreement", "x": "docx"}, "n36": {"n": "Kerrow Payments – Master Agreement 4", "f": "te", "p": 25, "d": "26 Nov 2023", "k": "Agreement", "x": "docx"}, "n37": {"n": "Juniper Analytics – Master Agreement 6", "f": "te", "p": 27, "d": "25 Jul 2023", "k": "Agreement", "x": "docx"}, "n38": {"n": "Blackwater Data Centres – Master Agreement 5", "f": "te", "p": 19, "d": "27 Mar 2023", "k": "Agreement", "x": "pdf"}, "n39": {"n": "Highmoor Recruitment – Master Agreement 5", "f": "se", "p": 46, "d": "3 Dec 2024", "k": "Agreement", "x": "pdf"}, "n40": {"n": "Ivory Print – Master Agreement 4", "f": "se", "p": 38, "d": "10 Oct 2022", "k": "Agreement", "x": "pdf"}, "n41": {"n": "Mercer Fleet Hire – Master Agreement 3", "f": "se", "p": 36, "d": "14 May 2021", "k": "Agreement", "x": "pdf"}, "n42": {"n": "Linden Water – Master Agreement 4", "f": "fa", "p": 31, "d": "11 May 2021", "k": "Agreement", "x": "docx"}, "n43": {"n": "Rowan Consulting – Master Agreement 2", "f": "se", "p": 28, "d": "14 Nov 2023", "k": "Agreement", "x": "pdf"}, "n44": {"n": "Vesper Events – Master Agreement 5", "f": "se", "p": 18, "d": "18 Mar 2023", "k": "Agreement", "x": "pdf"}, "n45": {"n": "Mason Facilities – Master Agreement", "f": "fa", "p": 20, "d": "17 Nov 2023", "k": "Agreement", "x": "pdf"}, "n46": {"n": "Moorgate Couriers – Master Agreement 4", "f": "se", "p": 30, "d": "1 Oct 2022", "k": "Agreement", "x": "pdf"}, "n47": {"n": "Hartwell Logistics – Master Agreement 5", "f": "se", "p": 44, "d": "27 Sep 2021", "k": "Agreement", "x": "pdf"}, "n48": {"n": "Lowther IT Services – Master Agreement 4", "f": "te", "p": 29, "d": "12 Jun 2022", "k": "Agreement", "x": "pdf"}, "n49": {"n": "Mason Facilities – Master Agreement 4", "f": "fa", "p": 42, "d": "20 Nov 2023", "k": "Agreement", "x": "docx"}, "n50": {"n": "Kinross Facilities – Master Agreement 6", "f": "fa", "p": 31, "d": "14 Aug 2024", "k": "Agreement", "x": "pdf"}, "n51": {"n": "Ashcombe Analytics – Master Agreement", "f": "te", "p": 41, "d": "8 Feb 2022", "k": "Agreement", "x": "pdf"}, "n52": {"n": "Saltmarsh Media – Master Agreement 2", "f": "se", "p": 25, "d": "18 Sep 2021", "k": "Agreement", "x": "pdf"}, "n53": {"n": "Lattice Print – Master Agreement 2", "f": "se", "p": 23, "d": "19 Jan 2021", "k": "Agreement", "x": "pdf"}, "n54": {"n": "Mercer Fleet Hire – Master Agreement 2", "f": "se", "p": 35, "d": "13 Apr 2024", "k": "Agreement", "x": "pdf"}, "n55": {"n": "Saltmarsh Media – Master Agreement 5", "f": "se", "p": 28, "d": "21 Dec 2024", "k": "Agreement", "x": "docx"}, "n56": {"n": "Corvid Security – Master Agreement 3", "f": "fa", "p": 43, "d": "13 Oct 2022", "k": "Agreement", "x": "pdf"}, "n57": {"n": "Calder Waste Services – Master Agreement", "f": "fa", "p": 26, "d": "25 Jul 2023", "k": "Agreement", "x": "docx"}, "n58": {"n": "Wren Courier Group – Master Agreement 3", "f": "se", "p": 22, "d": "24 Sep 2021", "k": "Agreement", "x": "pdf"}, "n59": {"n": "Garnet Cloud – Master Agreement 3", "f": "te", "p": 25, "d": "5 Nov 2023", "k": "Agreement", "x": "pdf"}, "s1": {"n": "Halden Freight – Master Agreement", "f": "se", "p": 30, "d": "20 Nov 2026", "k": "Agreement", "x": "pdf", "nw": 1}, "s2": {"n": "Amendment 1 – Thornfield IT", "f": "te", "p": 4, "d": "21 Nov 2026", "k": "Amendment", "x": "docx", "nw": 1}, "s3": {"n": "Kestrel Data – Master Agreement", "f": "te", "p": 22, "d": "24 Nov 2026", "k": "Agreement", "x": "pdf", "nw": 1}};
const NWCOLS=[{"k": "cap", "l": "Liability cap", "t": "text", "q": "What is the cap on each party’s liability, and what does it leave out?"}, {"k": "amt", "l": "Cap amount", "t": "money", "q": "What does the liability cap come to in dollars at current fees?"}, {"k": "dead", "l": "Notice deadline", "t": "date", "q": "By when must we give notice to stop the agreement renewing?"}, {"k": "nd", "l": "Notice period", "t": "num", "q": "How much notice is needed to stop it renewing?"}, {"k": "term", "l": "Termination rights", "t": "text", "q": "Who can end the agreement, and on what grounds?"}, {"k": "exit", "l": "Exit without cause", "t": "cls", "q": "Can either side end the agreement without cause: neither, us only, or either party?"}, {"k": "coc", "l": "Change of control", "t": "cls", "q": "What does a change of control of the supplier require: notice only or consent?"}];
const NWV={"n1": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $627,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$627,000"], "dead": ["1 Dec 2026"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n2": {"cap": ["Capped at one million US dollars ($1,000,000). The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,000,000"], "dead": ["2 Dec 2026"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n3": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,428,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,428,000"], "dead": ["17 Dec 2026"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n4": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,718,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,718,000"], "dead": ["30 Dec 2026"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n5": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $94,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$94,000"], "dead": ["9 Apr 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n6": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $964,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$964,000"], "dead": ["24 Feb 2028"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Consent needed"]}, "n7": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,138,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,138,000"], "dead": ["26 Sept 2027"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n8": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,022,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,022,000"], "dead": ["3 Feb 2028"], "nd": ["90 days"], "term": ["Either party can end it without cause on 30 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n9": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $598,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$598,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["We can end it without cause on 30 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n10": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $558,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$558,000"], "dead": ["5 Mar 2028"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n11": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $395,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$395,000"], "dead": ["19 Nov 2027"], "nd": ["30 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n12": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $848,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$848,000"], "dead": ["13 Jul 2027"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n13": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $732,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$732,000"], "dead": ["25 Sept 2026"], "nd": ["60 days"], "term": ["Either party can end it without cause on 90 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n14": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $384,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$384,000"], "dead": ["9 May 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n15": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $859,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$859,000"], "dead": ["31 May 2028"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n16": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $94,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$94,000"], "dead": ["29 Oct 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n17": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,602,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,602,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["Either party can end it without cause on 90 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n18": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,544,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,544,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Consent needed"]}, "n19": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,660,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,660,000"], "dead": ["28 Dec 2027"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Consent needed"]}, "n20": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $268,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$268,000"], "dead": ["18 Apr 2028"], "nd": ["30 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n21": {"cap": ["Capped at the fees paid in the 6 months before the claim, about $386,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$386,000"], "dead": ["13 Nov 2028"], "nd": ["30 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n22": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $790,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$790,000"], "dead": ["19 Dec 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n23": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $656,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$656,000"], "dead": ["20 Oct 2026"], "nd": ["60 days"], "term": ["Either party can end it without cause on 60 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Consent needed"]}, "n24": {"cap": ["Capped at the fees paid in the 6 months before the claim, about $313,500 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$313,500"], "dead": ["14 Oct 2028"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n25": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $36,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$36,000"], "dead": ["12 Aug 2028"], "nd": ["60 days"], "term": ["We can end it without cause on 90 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n26": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,486,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,486,000"], "dead": ["1 Aug 2028"], "nd": ["60 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n27": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $500,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$500,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n28": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $848,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$848,000"], "dead": ["25 Sept 2026"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n29": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $442,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$442,000"], "dead": ["3 Jan 2028"], "nd": ["30 days"], "term": ["Either party can end it without cause on 60 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n30": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $268,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$268,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n31": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $221,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$221,000"], "dead": ["26 Jun 2027"], "nd": ["90 days"], "term": ["Either party can end it without cause on 60 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n32": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $18,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$18,000"], "dead": ["8 Apr 2028"], "nd": ["30 days"], "term": ["We can end it without cause on 90 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n33": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,080,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,080,000"], "dead": ["23 Oct 2026"], "nd": ["30 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Consent needed"]}, "n34": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $326,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$326,000"], "dead": ["29 Mar 2028"], "nd": ["90 days"], "term": ["We can end it without cause on 30 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n35": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $848,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$848,000"], "dead": ["22 Jun 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n36": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $714,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$714,000"], "dead": ["11 Aug 2028"], "nd": ["30 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n37": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $36,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$36,000"], "dead": ["2 Nov 2027"], "nd": ["30 days"], "term": ["We can end it without cause on 90 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n38": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $384,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$384,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Consent needed"]}, "n39": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $326,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$326,000"], "dead": ["3 May 2028"], "nd": ["60 days"], "term": ["We can end it without cause on 30 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n40": {"cap": ["Capped at the fees paid in the 6 months before the claim, about $429,500 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$429,500"], "dead": ["15 Feb 2028"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n41": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $616,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$616,000"], "dead": ["11 Sept 2028"], "nd": ["60 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n42": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,428,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,428,000"], "dead": ["9 May 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n43": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $732,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$732,000"], "dead": ["19 Jul 2027"], "nd": ["90 days"], "term": ["Either party can end it without cause on 90 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Consent needed"]}, "n44": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $36,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$36,000"], "dead": ["4 Feb 2028"], "nd": ["90 days"], "term": ["We can end it without cause on 90 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n45": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $616,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$616,000"], "dead": ["20 Oct 2027"], "nd": ["90 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n46": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,718,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,718,000"], "dead": ["7 Sept 2028"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n47": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $732,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$732,000"], "dead": ["None (doesn’t renew)"], "nd": ["None (doesn’t renew)"], "term": ["Either party can end it without cause on 90 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n48": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,138,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,138,000"], "dead": ["28 Jun 2027"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n49": {"cap": ["Capped at the fees paid in the 6 months before the claim, about $183,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$183,000"], "dead": ["3 Nov 2027"], "nd": ["60 days"], "term": ["Either party can end it without cause on 90 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}, "n50": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $1,486,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$1,486,000"], "dead": ["12 Dec 2027"], "nd": ["90 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n51": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $558,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$558,000"], "dead": ["10 Sept 2026"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n52": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $36,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$36,000"], "dead": ["7 Sept 2026"], "nd": ["90 days"], "term": ["We can end it without cause on 90 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Notice only"]}, "n53": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $616,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$616,000"], "dead": ["6 Nov 2027"], "nd": ["60 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n54": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $558,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$558,000"], "dead": ["28 May 2028"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n55": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $210,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$210,000"], "dead": ["22 May 2027"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n56": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $674,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$674,000"], "dead": ["2 Sept 2026"], "nd": ["60 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "n57": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $308,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$308,000"], "dead": ["12 Oct 2026"], "nd": ["60 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n58": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $616,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$616,000"], "dead": ["22 Aug 2027"], "nd": ["90 days"], "term": ["We can end it without cause on 60 days’ written notice; the supplier can’t. Either party can also end it at once for a material breach not put right within 30 days."], "exit": ["Us only"], "coc": ["Consent needed"]}, "n59": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $500,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$500,000"], "dead": ["20 Aug 2028"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Notice only"]}, "s1": {"cap": ["Capped at twice the annual fees payable under this Agreement, about $742,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$742,000"], "dead": ["30 Sept 2027"], "nd": ["90 days"], "term": ["Either party can end it at once if the other commits a material breach and doesn’t put it right within 30 days. Neither side can end early without cause."], "exit": ["Neither"], "coc": ["Consent needed"]}, "s2": {"cap": ["No change", null, null, "mut"], "amt": ["No change", null, null, "mut"], "dead": ["2 Dec 2027"], "nd": ["90 days"], "term": ["No change", null, null, "mut"], "exit": ["No change", null, null, "mut"], "coc": ["No change", null, null, "mut"]}, "s3": {"cap": ["Capped at the fees paid or payable in the 12 months before the claim, about $412,000 at current fees. The cap doesn’t cover death, personal injury or fraud, and lost profits and indirect losses are excluded altogether."], "amt": ["$412,000"], "dead": ["24 Oct 2028"], "nd": ["60 days"], "term": ["Either party can end it without cause on 30 days’ written notice, and either can end it at once for a material breach not put right within 30 days."], "exit": ["Either party"], "coc": ["Notice only"]}};
const pg=(o)=>o;
const NWPG={"n1": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n2": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n3": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n4": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n5": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n6": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n7": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n8": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n9": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n10": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n11": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n12": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n13": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n14": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n15": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n16": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n17": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n18": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n19": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n20": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n21": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n22": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n23": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n24": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n25": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n26": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n27": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n28": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n29": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n30": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n31": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n32": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n33": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n34": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n35": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n36": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n37": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n38": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n39": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n40": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n41": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n42": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n43": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n44": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n45": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n46": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n47": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n48": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n49": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n50": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n51": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n52": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "n53": {"cap": 13, "amt": 32, "dead": 4, "nd": 4, "term": 15, "exit": 15, "coc": 20}, "n54": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n55": {"cap": 14, "amt": 33, "dead": 5, "nd": 5, "term": 16, "exit": 16, "coc": 21}, "n56": {"cap": 15, "amt": 34, "dead": 6, "nd": 6, "term": 17, "exit": 17, "coc": 22}, "n57": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n58": {"cap": 12, "amt": 31, "dead": 3, "nd": 3, "term": 14, "exit": 14, "coc": 19}, "n59": {"cap": 16, "amt": 35, "dead": 7, "nd": 7, "term": 18, "exit": 18, "coc": 23}, "s1": {"cap": 3, "amt": 4, "dead": 5, "nd": 6, "term": 7, "exit": 8, "coc": 9}, "s2": {"cap": 3, "amt": 4, "dead": 5, "nd": 6, "term": 7, "exit": 8, "coc": 9}, "s3": {"cap": 3, "amt": 4, "dead": 5, "nd": 6, "term": 7, "exit": 8, "coc": 9}};
const NWSEC={cap:'14.2',amt:'14.3',dead:'2.2',nd:'2.2',term:'16.1',exit:'16.3',coc:'22.4'};
const NWOVR={"n1:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n2:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice.", "cm": [["Grace Coleman", "18 Nov", "Thornfield is the only fixed cap in the set. Worth keeping as is in the deal."]]}, "n2:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed.", "alts": [["Us only", "Amendment 1, §2 · p. 2", "The Customer may terminate this Agreement <mark>on sixty (60) days’ written notice</mark> without cause."]]}, "n3:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n3:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n3:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n4:coc": {"nr": "Clause 22.4 says notice only, but Schedule 2 lets Garnet end the agreement within 30 days of that notice.", "cm": [["Grace Coleman", "19 Nov", "Notice only, but the 30-day window is short. Tell the buyer’s counsel."]], "alts": [["Consent needed", "Schedule 2, §3 · p. 31", "Within thirty (30) days of a notice under clause 22.4, the Customer may <mark>require its consent to continue</mark> the Agreement."]]}, "n5:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n6:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n6:nd": {"nr": "Two clauses give different notice periods. Clavia used the one in the main terms.", "cm": [["Matt Rivera", "19 Nov", "Payroll can’t move on 60 days. Ask for 120 at renewal."]]}, "n7:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n8:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n9:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n11:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n13:nd": {"nr": "Two clauses give different notice periods. Clavia used the one in the main terms."}, "n13:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n13:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n14:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n14:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n18:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n18:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n22:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n22:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n23:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n23:nd": {"nr": "Two clauses give different notice periods. Clavia used the one in the main terms."}, "n23:coc": {"nr": "The clause covers a change of control of the supplier. Clavia could not find whether ours is covered too."}, "n25:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n25:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n26:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n27:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n29:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n29:coc": {"nr": "The clause covers a change of control of the supplier. Clavia could not find whether ours is covered too."}, "n30:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n30:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n31:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n33:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n34:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n35:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n37:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n37:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n37:nd": {"nr": "Two clauses give different notice periods. Clavia used the one in the main terms."}, "n38:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n39:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n40:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n41:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n41:coc": {"nr": "The clause covers a change of control of the supplier. Clavia could not find whether ours is covered too."}, "n42:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n43:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n44:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n44:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n44:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n46:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n47:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n48:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n48:term": {"nr": "The cure period appears in the main terms and in a schedule, and the two differ."}, "n50:coc": {"nr": "The clause covers a change of control of the supplier. Clavia could not find whether ours is covered too."}, "n51:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n52:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n53:dead": {"nr": "The deadline depends on a renewal date in the order form, which Clavia read with low confidence."}, "n54:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n54:amt": {"nr": "Clavia worked the amount out from the fee schedule. Check it against the latest invoice."}, "n54:exit": {"nr": "Low confidence. The right to end without cause sits in an amendment that may have lapsed."}, "n56:cap": {"nr": "The cap is worked out from current fees, so the dollar figure moves with each invoice. Check the base year."}, "n56:nd": {"nr": "Two clauses give different notice periods. Clavia used the one in the main terms."}, "n57:nd": {"nr": "Two clauses give different notice periods. Clavia used the one in the main terms."}, "n1:cap": {"cm": [["Matt Rivera", "18 Nov", "The fees base is the 12 months before the claim, not the contract year. Fine for now."]]}, "n2:dead": {"cm": [["Roger Bennett", "19 Nov", "Notice goes to procurement first. I have diarised 25 November."]]}, "n3:term": {"cm": [["Matt Rivera", "17 Nov", "Same wording as the 2024 template. No change needed."]]}, "n5:exit": {"cm": [["Roger Bennett", "18 Nov", "Ingram asked for a convenience right in the last renewal. We refused."]]}, "n7:cap": {"cm": [["Grace Coleman", "17 Nov", "Facilities cap looks low against the site risk. Raise it with ops."]]}, "n3:coc": {"ok": "Matt Rivera, 15 Nov", "alt": {"v": "Consent needed", "s": "Re-run 26 Nov", "src": "§22.6 · p. 21", "q": "If the Supplier is acquired by a competitor of the Customer, <mark>the Customer’s prior written consent is required</mark>.", "why": "The re-run also read §22.6, which needs Northgate’s consent if the buyer is a competitor."}}, "n9:dead": {"flag": true, "cm": [["Roger Bennett", "16 Nov", "Garnet does not renew. Procurement needs a replacement in place before the term ends."]]}};
['n1:cap'].forEach(k=>{const o=NWOVR[k];if(o&&o.cm)o.cm.push(['Grace Coleman','19 Nov','Agreed. @Matt can you check the 2025 invoices match the fee schedule?'],['Matt Rivera','19 Nov','Checked. Invoices match, $627,000 for the last 12 months.','Grace Coleman'])});
const NWASG={"n2": "Roger Bennett", "n4": "Roger Bennett", "n13": "Roger Bennett", "n9": "Matt Rivera", "n23": "Grace Coleman"};
const NWFOLD={te:'Technology',fa:'Facilities',se:'Services'};
Object.keys(NWPG).forEach(id=>{const m=Math.max(...Object.values(NWPG[id]));if(NWF[id]&&NWF[id].p<m+3)NWF[id].p=m+3+(id.length%5)});
const PILL={'Neither':'grey','Either party':'green','Us only':'purple','Notice only':'blue','Consent needed':'amber'};
function pillVals(c,v){return c.t==='multi'?String(v).split(/, /):[String(v)]}
function pillCol(c,v){if(c.opts){const o=c.opts.find(o=>o.v===v);return o?o.c:null}return c.t==='cls'?PILL[v]||null:null}
function pillC(c,v){return (c.opts||c.t==='cls')&&pillVals(c,v).some(x=>pillCol(c,x))}
function pillH(c,v,cmp){const a=pillVals(c,v);if(cmp&&a.length>1)return pillH(c,a[0])+` <span class="rvp-more" data-tip="${esc(a.slice(1).join(', '))}">+${a.length-1}</span>`;return a.map(x=>`<span class="rvp p-${pillCol(c,x)||'grey'}">${esc(x)}</span>`).join(' ')}
const TONE={'Terminate right':'r','Consent required':'a','Notice only':'s','None':'g','Free to affiliates':'g'};
const CL2={
 cap:v=>'Subject to clause 14.4, each party’s aggregate liability under this Agreement <mark>'+v.split('. ')[0].replace(/^Capped at /,'shall not exceed ').replace(/, about .*$/,'')+'</mark>.',
 amt:v=>`At the fees in Schedule 3, the limit in clause 14.2 comes to <mark>${v}</mark>.`,
 dead:v=>/^None/.test(v)?'This Agreement shall expire at the end of the Initial Term and <mark>shall not renew</mark>.':`This Agreement renews for successive twelve-month terms unless either party gives notice received <mark>no later than ${v}</mark>.`,
 nd:v=>/^None/.test(v)?'This Agreement <mark>shall not renew</mark> after the Initial Term.':`Either party may prevent renewal by giving <mark>not less than ${v}’</mark> written notice before the end of the then-current Term.`,
 term:v=>{const m=v.match(/on (\d+) days/);if(/^We can/.test(v))return `The Customer may terminate this Agreement for convenience <mark>on ${m[1]} days’ written notice</mark>. The Supplier has no equivalent right.`;if(m)return `Either party may terminate this Agreement for convenience <mark>on ${m[1]} days’ written notice</mark>.`;return 'Either party may terminate this Agreement with immediate effect if the other <mark>commits a material breach and fails to remedy it within thirty (30) days</mark>.'},
 exit:v=>v==='Neither'?'This Agreement may be terminated only under this clause 16. <mark>Neither party may terminate for convenience</mark>.':v==='Us only'?'The Customer may terminate this Agreement <mark>without cause</mark> on written notice. The Supplier may not.':'<mark>Either party may terminate this Agreement without cause</mark> on written notice to the other.',
 coc:v=>v==='Consent needed'?'The Supplier shall not undergo a Change of Control <mark>without the Customer’s prior written consent</mark>.':'The Supplier shall <mark>notify the Customer in writing</mark> within thirty (30) days after a Change of Control takes effect.'
};


const SETS={
 sup:{F,FOLD,FORDER,COLS,V,GV,QUOTE,SUMS,ROWS,OVR:{'bw1:exp':{ok:'Matt Rivera, 6 Nov'},'bw1:cap':{ok:'Matt Rivera, 6 Nov'},'hx1:exp':{flag:true,cm:[['Matt Rivera','6 Nov','Notice has to reach Helix by 15 January. Diary it.']]},'bw2:dpa':{nr:'The DPA says 24 hours, but the MSA’s security schedule says 48. Clavia is not sure which one wins.',alts:[['Matches','MSA Schedule 4 · p. 38','Each party shall notify the other of a Personal Data Breach <mark>within forty-eight (48) hours</mark>.']]},'pc1:ren':{nr:'Low confidence. The renewal clause was partly unreadable on page 19.'},'ob1:exp':{ok:'Grace Coleman, 7 Nov'}},PG:{},SEC:{},src:'Supplier contracts',newd:[],uid:1,asg:{bw2:'Roger Bennett',pc1:'Matt Rivera'}},
 nw:{F:NWF,FOLD:NWFOLD,FORDER:['te','fa','se'],COLS:NWCOLS,V:NWV,GV:{},QUOTE:{},SUMS:{},ROWS:["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9", "n10", "n11", "n12", "n13", "n14", "n15", "n16", "n17", "n18", "n19", "n20", "n21", "n22", "n23", "n24", "n25", "n26", "n27", "n28", "n29", "n30", "n31", "n32", "n33", "n34", "n35", "n36", "n37", "n38", "n39", "n40", "n41", "n42", "n43", "n44", "n45", "n46", "n47", "n48", "n49", "n50", "n51", "n52", "n53", "n54", "n55", "n56", "n57", "n58", "n59"].map(f=>({id:f,kind:'file',files:[f]})),OVR:NWOVR,PG:NWPG,SEC:NWSEC,src:'Northwind acquisition — data room',newd:['s1','s2','s3'],uid:0,asg:NWASG}
};
RTM_W.addSet=(id,o)=>{SETS[id]=o};
function saveSet(){const S=SETS[SET];Object.assign(S,{COLS,ROWS,OVR,newd:NEWD,uid,CUST,hid:HIDC,asg:ASG})}
function loadSet(id){if(window.__rvLoaded&&SETS[SET])saveSet();SET=id;const S=SETS[id];F=S.F;FOLD=S.FOLD;FORDER=S.FORDER;COLS=S.COLS;V=S.V;GV=S.GV;QUOTE=S.QUOTE;SUMS=S.SUMS;ROWS=S.ROWS;OVR=S.OVR;PG=S.PG;SEC=S.SEC;SRC=S.src;ASG=S.asg||{};NEWD=S.newd;CUST=S.CUST||{};
 if(S.uid>uid)uid=S.uid;sel=new Set();side=null;active=null;rf='all';busyCols=new Set();busyRows=new Set();view='flat';shutF=new Set();HIDC=S.hid||[];CF=null}

const fxn=f=>f&&f.x?f.n+'.'+f.x:(f?f.n:'');
const folderOf=r=>F[r.files[0]].f;
const isWholeFolder=r=>{const fo=folderOf(r);const all=Object.keys(F).filter(k=>F[k].f===fo);return r.files.length===all.length&&all.every(k=>r.files.includes(k))};
function rawVal(r,k){
 if(r.kind==='group'&&(k==='ty'||k==='cp')&&V[r.files[0]]&&V[r.files[0]][k])return V[r.files[0]][k];
 if(CUST[k])return CUST[k][r.kind==='group'?r.files.join('+'):r.id]||CUST[k]._d(r);
 if(r.kind==='group'){const fo=folderOf(r);if(isWholeFolder(r)&&GV[fo]&&GV[fo][k])return GV[fo][k];
   // partial group: latest file that says something new wins
   let best=null;r.files.forEach(f=>{const v=V[f][k];if(v&&!/^No change|^Per |^Follows|^No DPA/.test(v[0]))best=v});return best||V[r.files[0]][k]||['—',null,null,'mut']}
 return V[r.id][k]||['—',null,null,'mut'];
}
function cellVal(r,c){
 if(c.dep){const d=rawVal(r,c.dep)[0];if(d!==c.cond)return {skip:true,why:`${colBy(c.dep).l} is ${d==='No'?'No':'not '+c.cond}`}}
 const v=rawVal(r,c.k);const o=OVR[r.id+':'+c.k];if(o&&o.val!=null)return {v:o.val,s:o.vs||null,fl:null,mut:false,ed:true};return {v:v[0],s:v[1],fl:v[2],mut:v[3]==='mut'};
}
let OVR={};// per-cell review state: ok (verified by), flag, cm (comments)
const key=(r,c)=>r.id+':'+c.k;

/* ---- render ---- */
const needsRv=o=>!!(o&&o.nr&&!o.ok);
function cellMatch(r,c){const o=OVR[key(r,c)]||{};if(rf==='ans')return true;return rf==='nr'?needsRv(o):rf==='unv'?!o.ok&&!cellVal(r,c).skip&&!cellVal(r,c).mut:rf==='ok'?!!o.ok:rf==='flag'?!!o.flag:rf==='cm'?!!(o.cm&&o.cm.length):rf==='sync'?r.files.some(f=>SYNCED.has(f)):true}
function rowsInView0(){const A=SETS[SET]&&SETS[SET].ans;if(rf==='ans'&&A)return ROWS.filter(r=>A.rows.includes(r.id));return rf==='all'?ROWS:ROWS.filter(r=>COLS.some(c=>cellMatch(r,c)))}
function rowsInView(){let rs=rf==='me'?ROWS.filter(r=>ASG[r.id]===ME):rowsInView0();if(CF){const c=colBy(CF.k);if(c)rs=rs.filter(r=>!(r.kind==='file'&&F[r.id]&&F[r.id].unr)&&String(cellVal(r,c).v)===CF.v)}if(RLF.length)rs=rs.filter(r=>RLF.every(f=>rlMatch(r,f)));return rs}
const CW={};const defW=c=>c.t==='cls'||c.t==='pick'||c.t==='multi'?204:c.t==='date'?176:184;
const wOf=k=>CW[SET+':'+k]||(k==='nm'?340:defW(colBy(k)));
let GHOST=null;const BUSYC=new Set();let WRP=false,HIDC=[],CF=null,DV=null,RLF=[],RFD=null;const ME='Roger Bennett';
function gridCols(){return `0px ${wOf('nm')}px ${COLS.map(c=>wOf(c.k)+'px').join(' ')}${GHOST?' 220px':''} minmax(200px,1fr)`}
const ldoc='<svg class="ld" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"><path d="M4.5 1.8h4.8L12.3 5v8.2a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V2.8a1 1 0 0 1 1-1Z"/><path d="M9.2 1.9V5h3" stroke-linecap="round"/></svg>';
const lgrp='<svg class="ld lg" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6.2 1.6h4.4l2.9 2.9v6.6a1 1 0 0 1-1 1H6.2a1 1 0 0 1-1-1V2.6a1 1 0 0 1 1-1Z" fill="#dfeae2" stroke="#7fa58b" stroke-width="1"/><path d="M3.6 4.3h4.3l2.8 2.8v6.3a1 1 0 0 1-1 1H3.6a1 1 0 0 1-1-1V5.3a1 1 0 0 1 1-1Z" fill="#4f8a63"/><path d="M4.6 9.2h3.8M4.6 11.3h3" stroke="#fff" stroke-width="1" stroke-linecap="round"/></svg>';
function pgOf(r,c){const ex=x=>{const m=x&&x[1]&&String(x[1]).match(/p\. (\d+)/);return m?m[1]:null};if(r.kind==='group'){const f=[...r.files].reverse().find(f=>PG[f]&&PG[f][c.k]);if(f)return PG[f][c.k];return ex(srcFor(r,c)[0])}const p=PG[r.id];if(p)return p[c.k]||null;return ex(srcFor(r,c)[0])}
const RDOTS='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/></svg>';
function nameCell(r){
 if(r.kind==='group')return `<div class="c nm" title="${esc(r.name)} and ${r.files.length-1} more, read as one">${FT?'<span class="ftstk">'+FT('doc',16)+'</span>':lgrp}<span class="nt"><b>${esc(r.name)}</b><em class="plus">+${r.files.length-1}</em></span><button class="tw" data-a="tog" aria-label="Show files">${ic.chev}</button><button class="ga ic" data-a="gsum" aria-label="Summary" data-tip="What changes across these files">${ic.sum}</button></div>`;
 const f=F[r.id];return `<div class="c nm${f.unr?' unr':''}" title="${esc(f.n)}">${FTname?FTname(fxn(f),16):ldoc}<span class="nt"><b class="dvo"${f.unr?'':' data-a="dvopen"'}>${esc(f.n)}</b>${SYNCED.has(r.id)?'<em class="nw">New</em>':''}${f.unr?'<em class="ut">Unreadable</em>':''}</span>${ASG[r.id]?`<span class="asn" data-tip="Assigned to ${esc(ASG[r.id])}">${RTM_INI2(ASG[r.id])}</span>`:''}<button class="rmb" data-a="rmenu" aria-label="Row options" aria-haspopup="menu">${RDOTS}</button></div>`;
}
function cellH(r,c){
 const k=key(r,c);
 if((busyCols.has(c.k)&&(BUSYC.has(r.id+':'+c.k)||!BUSYC.size))||busyRows.has(r.id)||BUSYK.has(k))return `<div class="c cell gen"><span class="gtx">Generating output…</span><i class="gdot"></i></div>`;
 const x=cellVal(r,c),o=OVR[k]||{};
 if(r.kind==='file'&&F[r.id]&&F[r.id].unr)return COLS[0]===c?`<div class="c cell ucell u1" style="grid-column:span ${COLS.length}"><span>Scanned copy, so Clavia could not read the text.</span><button class="reup" data-a="reup">Upload a better copy</button></div>`:'';
 if(BIZ&&!o.ok)return `<div class="c cell bz"><span>In review</span></div>`;
  if(c.preview&&ROWS.indexOf(r)>=5)return `<div class="c cell pend" title="Runs when you accept the column"><span class="pdots"><i></i><i></i><i></i></span></div>`;
 if(x.skip)return `<div class="c cell" data-cell="${k}" title="Not run · ${esc(x.why)}"><div class="v skip"><p>${ic.cond}Not run</p></div></div>`;
 const tone=c.t==='cls'&&TONE[x.v]?TONE[x.v]:null;const p=x.mut||c.k==='cp'||c.k==='ty'?null:pgOf(r,c);
 const dim=rf!=='all'&&!cellMatch(r,c);
 return `<div class="c cell${active===k?' act':''}${dim?' dim':''}" data-cell="${k}"${x.s?` title="${esc(x.v+' · '+x.s)}"`:''}><div class="v${x.mut?' mut':''}">${pillC(c,x.v)?`<p>${pillH(c,x.v,1)}</p>`:`${tone?`<i class="fl x${tone}"></i>`:''}<p>${esc(x.v)}</p>`}<span class="mk">${(needsRv(o)||o.alt)&&!o.flag&&!o.ok?`<i class="nrd" aria-label="Needs review" data-tip="${o.alt?'New reading waiting':'Needs review'}"></i>`:o.ok&&!o.flag?`<i class="vok" aria-label="Verified" data-tip="Verified by ${esc(String(o.ok).split(',')[0])}">${ic.check}</i>`:''}</span>${o.flag?'<i class="cn fg" aria-label="Flagged"></i>':o.cm&&o.cm.length?'<i class="cn cm" aria-label="Has comments" data-tip="Open comment"></i>':''}<span class="ha"><button data-a="cv" aria-label="${o.ok?'Unverify':'Verify'}" data-tip="${o.ok?'Unverify':'Verify'}" class="${o.ok?'on':''}">${ic.check}</button><button data-a="cf" aria-label="${o.flag?'Unflag':'Flag'}" data-tip="${o.flag?'Unflag':'Flag'}" class="${o.flag?'on':''}">${ic.flag}</button><button data-a="cc" aria-label="Comment" data-tip="Comment">${ic.chat}</button></span></div></div>`;
}
function rowH(r,i){
 const on=sel.has(r.id);
 let h=`<div class="r${on?' sel':''}${r.open?' open':''}${SYNCED.has(r.id)?' synced':''}" data-row="${r.id}"><div class="c k"><span class="no">${i+1}</span><span class="cb" data-a="sel" role="checkbox" aria-checked="${on}" aria-label="Select row">${ic.check}</span></div>${nameCell(r)}${COLS.map(c=>cellH(r,c)).join('')}${GHOST?'<div class="c gcol"></div>':''}<div class="c"></div></div>`;
 if(r.kind==='group'&&r.open)h+=r.files.map(f=>`<div class="r member"><div class="c k"></div><div class="c nm">${FTname?FTname(fxn(F[f]),16):ldoc}<span class="nt"><b>${esc(F[f].n)}</b><em>${esc(F[f].d)}</em></span></div><div class="c span">Read together with the other files in this group</div></div>`).join('');
 return h;
}
function headH(){
 const all=ROWS.length&&ROWS.every(r=>sel.has(r.id)),some=sel.size>0;
 return `<div class="r h"><div class="c k"><span class="no">#</span><span class="cb${all?' on':some?' part':''}" data-a="selall" aria-label="Select all">${all?ic.check:some?P('<path d="M7 12h10"/>'):ic.check}</span></div><div class="c nm">${ic.text.replace('<svg','<svg class="hi"')}<span class="lb">Document</span><span class="rz" data-rz="nm" aria-hidden="true"></span></div>${COLS.map(c=>`<div class="c${busyCols.has(c.k)&&c.fresh?' col-new':''}" data-col="${c.k}" title="${esc(c.q)}"><span class="lb">${TYPES[c.t][1]}<span class="ln">${esc(c.l)}</span>${c.preview?'<span class="pvw">Preview</span>':''}${c.dep?`<span class="tg" data-tip="Runs when ${esc(colBy(c.dep).l)} is ${esc(c.cond)}">${ic.cond}</span>`:''}${c.file?`<span class="tg" data-tip="Uses ${esc(c.file)}">${ic.clip}</span>`:''}</span><span class="rz" data-rz="${c.k}" aria-hidden="true"></span></div>`).join('')}${GHOST?`<div class="c gcol" data-ghost><span class="lb">${TYPES[GHOST.t][1]}<span class="ln">${esc(GHOST.l||'Untitled')}</span></span></div>`:''}<div class="c add" data-a="addcol" aria-label="Add column">${ic.plus}<span>Add column</span></div></div>`;
}
const countLabel=()=>{const g=ROWS.filter(r=>r.kind==='group').length;return `${ROWS.length} rows${g?` · ${g} group${g>1?'s':''}`:''}`};
function bodyH(){
 const rs0=rowsInView();
 if(!rs0.length)return `<div class="r"><div class="c none">No rows match this filter.</div></div>`;
 if(view==='flat')return rs0.map((r,i)=>rowH(r,i)).join('');
 let n=0;
 return FORDER.map(fo=>{const rs=rs0.filter(r=>folderOf(r)===fo);if(!rs.length)return '';const shut=shutF.has(fo);const loose=rs.filter(r=>r.kind==='file').length;
   const files=rs.reduce((n,r)=>n+r.files.length,0);
   return `<div class="r fold${shut?' shut':''}" data-fold="${fo}"><div class="c fh" data-a="fold"><span class="fhin"><span class="tw">${ic.chev}</span>${ic.folder}<b>${FOLD[fo]}</b><span class="cnt">· ${files} document${files>1?'s':''}</span>${loose>1?`<button class="ga" data-a="fgroup" data-tip="Read every file in this folder as one row">${lgrp}Analyse as one</button>`:''}</span></div></div>`+(shut?'':rs.map(r=>rowH(r,n++)).join(''))}).join('');
}
const rfLbl=()=>(RFL.find(x=>x[0]===rf)||['','Answer rows'])[1];
const RFL=[['all','All rows'],['nr','Needs review'],['unv','Not verified'],['flag','Flagged'],['cm','With comments'],['sync','Changed by sync'],['me','Assigned to me']];
function stats(){let ok=0,fl=0,cm=0,ans=0,nr=0;ROWS.forEach(r=>COLS.forEach(c=>{if(r.kind==='file'&&F[r.id]&&F[r.id].unr)return;const x=cellVal(r,c);if(!x.skip)ans++;const o=OVR[key(r,c)]||{};if(o.ok)ok++;if(o.flag)fl++;if(o.cm)cm+=o.cm.length;if(needsRv(o))nr++}));return {ok,fl,cm,ans,nr}}
function nrQueue(){const me='Roger Bennett';const q=[];ROWS.forEach(r=>COLS.forEach(c=>{const k=key(r,c);if(needsRv(OVR[k]))q.push(k)}));return q.sort((a,b)=>(ASG[b.split(':')[0]]===me)-(ASG[a.split(':')[0]]===me))}
const nFiles=()=>ROWS.reduce((n,r)=>n+r.files.length,0);
function footH(){const s=stats();return `<span class="vprog"><span class="vpb"><i style="width:${s.ans?Math.round(s.ok/s.ans*100):0}%"></i></span><span><b>${s.ok}</b> of ${s.ans} answers verified</span></span><span class="vmu">${nFiles()} documents · ${COLS.length} columns</span><span class="sp"></span>${s.nr?`<button data-a="rfp" data-r="nr" class="${rf==='nr'?'on':''}"><i class="d nr"></i>${s.nr} need${s.nr===1?'s':''} review</button>`:''}<button data-a="rfp" data-r="ok" class="${rf==='ok'?'on':''}"><i class="d ok"></i>${s.ok} verified</button><button data-a="rfp" data-r="flag" class="${rf==='flag'?'on':''}"><i class="d fg"></i>${s.fl} flagged</button><button data-a="rfp" data-r="cm" class="${rf==='cm'?'on':''}">${s.cm} comment${s.cm===1?'':'s'}</button>`}
function ansH(){const A=SETS[SET]&&SETS[SET].ans;if(!A||!A.ready)return '';const n=A.rows.length;
 return `<div class="rv-ans"><span class="qi">${QI}</span><div class="ab2"><p class="aq">${esc(A.q)}</p><div class="at">${A.html}</div><div class="af">${rf==='ans'?`<span>Showing the ${n} matching row${n>1?'s':''}</span><button data-a="ansall">Show all ${ROWS.length}</button>`:`<button data-a="ansonly">Show only the ${n} matching row${n>1?'s':''}</button>`}<button data-a="ask">${ic.chat}Ask a follow-up</button></div></div></div>`}
const QI='<svg viewBox="3.3 3.6 19 19" fill="none"><path d="M19.6 3.2c-5.4.4-9.6 3.9-11.4 9.8l-1.3 4.7 1.2.4 1-2.4c4.9-.6 8.4-3.9 10.5-12.5Z" fill="currentColor"/><path d="M8.1 17.9 5.4 21" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const stOf=(r,c)=>{const o=OVR[key(r,c)]||{};return o.ok?'Verified':o.flag?'Flagged':needsRv(o)?'Needs review':'Not verified'};
function xmH(){const tg=(o,l,d)=>`<button class="row tg${XO[o]?' on':''}" data-a="xo" data-o="${o}"><span class="t">${l}<small>${d}</small></span><span class="sw"><i></i></span></button>`;
 return `<div class="mh">Export</div><button class="row" data-a="xdl" data-f="xls"><span class="ft2 x">XLS</span><span class="t">Excel<small>One sheet, ready to filter</small></span></button><button class="row" data-a="xdl" data-f="csv"><span class="ft2">CSV</span><span class="t">CSV<small>For other tools</small></span></button><hr class="sep">${tg('st','Answer status','Verified, needs review or flagged')}${tg('src','Clause source','Section, page and the quoted text')}${tg('ver','Verified answers only','Leave the rest blank')}`}
function doExport(fmt){const head=['Document'];COLS.forEach(c=>{head.push(c.l);if(XO.st)head.push(c.l+' · status');if(XO.src)head.push(c.l+' · source')});
 const rows=ROWS.map(r=>{const out=[r.kind==='group'?r.name:F[r.id].n];COLS.forEach(c=>{const x=cellVal(r,c),o=OVR[key(r,c)]||{},st=stOf(r,c);const un=r.kind==='file'&&F[r.id].unr;out.push(un?'Unreadable':x.skip?'Not run':XO.ver&&!o.ok?'':x.v);if(XO.st)out.push(x.skip||un?'':st);if(XO.src){const sx=un?null:srcFor(r,c)[0];out.push(sx?sx[1]+' — '+sx[2].replace(/<[^>]+>/g,''):'')}});return out});
 const name=RTTL.replace(/[^\w\- ]+/g,'').trim()||'Review table';let blob,fn;
 if(fmt==='csv'){const q=v=>'"'+String(v).replace(/"/g,'""')+'"';blob=new Blob(['﻿'+[head].concat(rows).map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'});fn=name+'.csv'}
 else{const h=`<html><head><meta charset="utf-8"></head><body><table border="1"><tr>${head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></body></html>`;blob=new Blob([h],{type:'application/vnd.ms-excel'});fn=name+'.xls'}
 const fall=()=>{const u=URL.createObjectURL(blob);const l=document.createElement('a');l.href=u;l.download=fn;RTM_L.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)};
 if(window.claude&&claude.use){claude.use('downloads').then(d=>{if(!d)return fall();blob.text().then(t=>d.save({filename:fn,data:t})).catch(()=>{})}).catch(fall)}else fall();
 const b=root.querySelector('.rv-ib[data-a="export"]');if(b){b.innerHTML=ic.check;b.dataset.tip='Exported';setTimeout(()=>{b.innerHTML=ic.down;b.dataset.tip='Export'},1600)}}
const SHG=[['Roger Bennett','Legal · Owner','RB',false,1],['Matt Rivera','Legal · Can edit','MR',false,1],['Grace Coleman','Legal · Can edit','GC',false,1],['Partnerships team','Business · 6 people','PT',true,0],['Sales leadership','Business · 4 people','SL',true,0]];
let SHT='share';
const SHP=[['Matt Rivera','matt.rivera@ostrander.co','own','MR'],['Grace Coleman','grace.coleman@ostrander.co','ed','GC'],['Roger Bennett','roger.bennett@ostrander.co','ed','RB'],['Priya Shah','priya.shah@ostrander.co','vw','PS']];
const SHR={vw:['Viewer','Can read the table and export it'],ed:['Editor','Can check, edit and verify answers']};
let SHS={role:'ed',gen:'res',vo:true,menu:null};
function shmH(){const dn=P('<path d="m7 10 5 5 5-5"/>');
 const tabs=`<div class="sh2-h"><b>${esc(RTTL)}</b><button class="sh2-x" data-a="shx" aria-label="Close">${ic.x}</button></div><div class="sh-tabs sh2-tabs"><button class="${SHT==='share'?'on':''}" data-a="sht" data-t="share">Share</button><button class="${SHT==='export'?'on':''}" data-a="sht" data-t="export">Export</button></div>`;
 const rmenu=(id,cur)=>SHS.menu===id?`<div class="sh2-m" role="listbox">${Object.keys(SHR).map(k=>`<button type="button" data-a="shpick" data-id="${id}" data-v="${k}" class="${cur===k?'cur':''}"><span><b>${SHR[k][0]}</b><small>${SHR[k][1]}</small></span>${cur===k?ic.check:''}</button>`).join('')}${id.startsWith('p')&&id!=='add'?`<i></i><button type="button" data-a="shpick" data-id="${id}" data-v="rm" class="dg"><span><b>Remove access</b></span></button>`:''}</div>`:'';
 if(SHT==='export'){const L=window.__XLS||'';const dl=P('<path d="M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14"/>');
  const r=(f,ico,l)=>`<button class="sh2-xr" data-a="${f==='pdf'?'xpdf':'xdl'}" data-f="${f}"><span class="sh2-xi">${ico}</span><span class="t">${l}</span><span class="sh2-dl">${dl}</span></button>`;
  return tabs+`<div class="sh2-xl">${r('xls',`<img class="ms-ic" alt="" src="${L}">`,'Excel')}${r('csv',P('<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5ZM9 11h6M9 14h6M9 17h4"/>'),'CSV')}${r('pdf','<span class="pdf">PDF</span>','PDF report')}</div>`}
 return tabs+`<div class="sh2-b"><div class="sh2-add"><input placeholder="Add people and groups" aria-label="Add people and groups"><div class="sh2-rw"><button type="button" class="sh2-role" data-a="shmenu" data-id="add">${SHR[SHS.role][0]}${dn}</button>${rmenu('add',SHS.role)}</div></div>
 <div class="sh2-lb">People with access</div>${SHP.map((p,i)=>`<div class="sh2-p"><span class="ini">${RTM_PH(p[0])||p[3]}</span><span class="n"><b>${esc(p[0])}${i===0?' <em>(you)</em>':''}</b><small>${esc(p[1])}</small></span>${p[2]==='own'?'<span class="sh2-own">Owner</span>':`<div class="sh2-rw"><button type="button" class="sh2-pr${SHS.menu==='p'+i?' open':''}" data-a="shmenu" data-id="p${i}">${SHR[p[2]][0]}${dn}</button>${rmenu('p'+i,p[2])}</div>`}</div>`).join('')}
 <div class="sh2-lb">General access</div><div class="sh2-g"><span class="sh2-gi">${SHS.gen==='res'?P('<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'):P('<path d="M5 20V6.5A1.5 1.5 0 0 1 6.5 5h7A1.5 1.5 0 0 1 15 6.5V20M15 10h3.5A1.5 1.5 0 0 1 20 11.5V20M3.5 20h17"/>')}</span><span class="n"><div class="sh2-rw"><button type="button" class="sh2-gb" data-a="shmenu" data-id="gen">${SHS.gen==='res'?'Restricted':'Anyone at Ostrander'}${dn}</button>${SHS.menu==='gen'?`<div class="sh2-m l"><button type="button" data-a="shgen" data-v="res" class="${SHS.gen==='res'?'cur':''}"><span><b>Restricted</b><small>Only the people above can open it</small></span>${SHS.gen==='res'?ic.check:''}</button><button type="button" data-a="shgen" data-v="org" class="${SHS.gen==='org'?'cur':''}"><span><b>Anyone at Ostrander</b><small>Anyone signed in can view it</small></span>${SHS.gen==='org'?ic.check:''}</button></div>`:''}</div><small>${SHS.gen==='res'?'Only the people above can open it':'Anyone signed in can view it'}</small></span></div>
 <button type="button" class="sh2-cb${SHS.vo?' on':''}" data-a="shvo"><span class="cbx3">${ic.check}</span>People who can view see verified answers only</button></div>
 <div class="sh2-f"><button type="button" class="sh2-copy" data-a="shcopy">${P('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')}Copy link</button><span class="sp"></span><button type="button" class="sh2-done" data-a="shx">Done</button></div>`}
window.__XLS='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAoCAYAAACM/rhtAAAMU2lDQ1BJQ0MgUHJvZmlsZQAAeJyVVwdYU2cXPnckIYEQtoCMsJcgIiOAjBBWANlbVEISIBBCzEDFjZZWsG4RwYlWQRStVkCKC7VopShu6ygOVJRarMWt/E8GaO0/nv88T+53nve83/udc+5Nbg4ArZcjFgtRHYAikUySGBFCT8/IpJOeAAG0AAN30ORwpWJmfHwMAMDI+nd7eRUQxXrJVaH1z/h/NV0eX8oFQOIBIIcn5RYBID8A4O1csUQGQBQDgM1MmVjhrwUAA0l6RiYAsV7h56n8doWfo/IvKDnJiSwA4gMADS0OR5IHoD0IAPQSbp4MgKYDAO4inkAEQAsGgMCiomIeAG0hADiWcPPEADSFPiPnM528v2nmjGpyOHmjvqoWpWmECqRiIWf2/9mO/21FQvnIGQ4AoJUviUxU1AyAPCgsjlb4WgDIa1FObBwA6AGguICn5Ct8o3x5ZIqKjzpypaxMADACQCdJhUlsNZ7I44RGA4AZAJorEsbGqDlluYJwBUcHAK0WyNjJAGAMgNbzpWFJas5xSXHiyLlXcyUsphp/zJEoc1Dof5QXpjBV+phePp+t1sfcSvOT0wCAAoCFlghSYwFAGwCLlRYmRas5WaX5rNgRjkSeqKjFFgCT8EURISp9rCpXEp6o5u8uko7Ujh3PF7Bj1f5FWX5ypKpX2AMuR5m/MQA2yBcxU0Z0+NL0mJFaePzQMFXtuAZflJKkwnFjsSwkUbUXdxYL49V8PIQvjFDg1gB4srQkaWRviUySrL5feLlYFp+syhOvKeBExavywfdDDLAgFOggBzrkQDEUgKB7oGUA6OpIOHBAAnnAB1c1MrIjTRkRAQeSoBR+BxHwQTq6L0QZ5UMJiODDF6gCE4xiqqsr5KpjCpVCeAgSKIJoEAIf5Eol0WgGqfAAJCD4R0YcoAMXikEIxcr4v8dH0E8IE1gQo0bkIyfSaSNMYhgxlBhJDCc64aZ4IO6Px+CBeDAeiHvgDNx3pI5PfMJDQg/hHuEKoZdwY7qgTPJFlpOhF+TqvvIh5/P+4Pa4B+6Fh+ABeKBCGTfCTcEV98QZOBMPwv1xL9wXWOq8FV2hf6H9two+u0NqHtmdjJLHkIPJjl/u1HbW9hpVUfT68/6ocs0Z7TdrNPLl+azPus+DYoj+kol9gx3EOrET2FmsHWsBOnYMa8W6sCMKf/SJe6B84kZOS1TmUwjCfzwzn+6sopNS90b3fvf3qpiMP0um+DKyisWzJYK8fBmdKRYL+XS2iOs2ju7h7uENoHj/qH7eXiQo3yuIUdcnbPFvAAHHhoeHf/yERR0D+N4HgHL4E+bIANDVBDhzmCuXlKgwXHEhAAVoYAAmYAE24Aiu4AHe4A/BEAZREAfJkAHTgAv5UAQSmAlzYRGUQyWshHVQA1tgO9TDXjgALdAOJ+AnOAcX4ArchF7og6cwCC/hHYIgJISK6CMmiCVih7ggHggDCUTCkBgkEclAspE8RITIkbnIYqQSWY3UINuQBuR75DByAjmL9CA3kLtIP/In8hbFUC3UADVH7dHxKANlotFoMjoVzUNnoKXoEnQ5Wo3WoXvQZvQEeg69gvaiT9EhDDBNzAizwlwxBsbC4rBMLBeTYPOxCqwKq8OasDasE7uE9WID2BuciOvjdNwV98cj8RSci8/A5+PL8Bq8Hm/GT+GX8Lv4IP6RQCWYEVwIfgQ2IZ2QR5hJKCdUEXYSDhFOE64Q+ggviUSiEdGB6EOMJGYQC4hziMuIm4j7iMeJPcT7xCESiWRCciEFkOJIHJKMVE7aQNpDOka6SOojvdbQ1LDU8NAI18jUEGmUaVRp7NY4qnFR45HGO7IO2Y7sR44j88izySvIO8ht5PPkPvI7ii7FgRJASaYUUBZRqilNlNOUW5QXmpqa1pq+mgmaAs2FmtWa+zXPaN7VfKOlp+WsxdLK0pJrLdfapXVc64bWCyqVak8NpmZSZdTl1AbqSeod6mttfW03bbY2T3uBdq12s/ZF7Wc0Ms2OxqRNo5XSqmgHaedpAzpkHXsdlg5HZ75Orc5hnWs6Q7r6uhN043SLdJfp7tY9q/tYj6Rnrxemx9Nbordd76TefX1M30afpc/VX6y/Q/+0fp8B0cDBgG1QYFBpsNeg22DQUM/Q0zDVcJZhreERw14jzMjeiG0kNFphdMDoqtHbMeZjmGP4Y5aOaRpzccwr47HGwcZ84wrjfcZXjN+a0E3CTApNVpm0mNw2xU2dTRNMZ5puNj1tOjDWYKz/WO7YirEHxv5qhpo5myWazTHbbtZlNmRuYR5hLjbfYH7SfMDCyCLYosBircVRi35LfctAS4HlWstjlk/ohnQmXUivpp+iD1qZWUVaya22WXVbvbN2sE6xLrPeZ33bhmLDsMm1WWvTYTNoa2k72XaubaPtr3ZkO4Zdvt16u067V/YO9mn2X9u32D92MHZgO5Q6NDrccqQ6BjnOcKxzvOxEdGI4FTptcrrgjDp7Oec71zqfd0FdvF0ELptcesYRxvmOE42rG3fNVcuV6Vri2uh6183ILcatzK3F7dl42/GZ41eN7xz/0d3LXei+w/3mBL0JURPKJrRN+NPD2YPrUetxeSJ1YvjEBRNbJz73dPHke272vO6l7zXZ62uvDq8P3j7eEu8m734fW59sn40+1xgGjHjGMsYZX4JviO8C33bfN37efjK/A35/+Lv6F/rv9n88yWESf9KOSfcDrAM4AdsCegPpgdmBWwN7g6yCOEF1QfeCbYJ5wTuDHzGdmAXMPcxnIe4hkpBDIa9Yfqx5rOOhWGhEaEVod5heWEpYTdidcOvwvPDG8MEIr4g5EccjCZHRkasir7HN2Vx2A3swyidqXtSpaK3opOia6HsxzjGSmLbJ6OSoyWsm34q1ixXFtsRBHDtuTdzteIf4GfE/JhAT4hNqEx4mTkicm9iZpJ80PWl30svkkOQVyTdTHFPkKR2ptNSs1IbUV2mhaavTetPHp89LP5dhmiHIaM0kZaZm7swcmhI2Zd2UviyvrPKsq1Mdps6aenaa6TThtCPTadM50w9mE7LTsndnv+fEceo4QznsnI05g1wWdz33KS+Yt5bXzw/gr+Y/yg3IXZ37OC8gb01ef35QflX+gIAlqBE8L4gs2FLwqjCucFfhsDBNuK9Ioyi76LBIT1QoOlVsUTyruEfsIi4X987wm7FuxqAkWrJTikinSltlBjKxrEvuKP9KfrcksKS25PXM1JkHZ+nOEs3qmu08e+nsR6Xhpd/Nwedw53TMtZq7aO7decx52+Yj83PmdyywWbBkQd/CiIX1iyiLChf9UuZetrrsr8Vpi9uWmC9ZuOT+VxFfNZZrl0vKr33t//WWb/BvBN90L524dMPSjxW8ip8r3SurKt8v4y77+dsJ31Z/O7w8d3n3Cu8Vm1cSV4pWXl0VtKp+te7q0tX310xe07yWvrZi7V/rpq87W+VZtWU9Zb18fW91THXrBtsNKze8r8mvuVIbUrtvo9nGpRtfbeJturg5eHPTFvMtlVvebhVsvb4tYltznX1d1Xbi9pLtD3ek7uj8jvFdw07TnZU7P+wS7eqtT6w/1eDT0LDbbPeKRrRR3ti/J2vPhb2he1ubXJu27TPaV7kf9sv3P/k++/urB6IPdBxkHGz6we6HjYf0D1U0I82zmwdb8lt6WzNaew5HHe5o82879KPbj7vardprjxgeWXGUcnTJ0eFjpceGjouPD5zIO3G/Y3rHzZPpJy+fSjjVfTr69Jmfwn862cnsPHYm4Ez7Wb+zh39m/Nxyzvtcc5dX16FfvH451O3d3Xze53zrBd8LbT2Teo5eDLp44lLopZ8usy+fuxJ7pedqytXr17Ku9V7nXX98Q3jj+a8lv767ufAW4VbFbZ3bVXfM7tT95vTbvl7v3iN3Q+923Uu6d/M+9/7TB9IH7/uWPKQ+rHpk+ajhscfj9v7w/gtPpjzpeyp++m6g/Hfd3zc+c3z2wx/Bf3QNpg/2PZc8H/5z2QuTF7v+8vyrYyh+6M7LopfvXlW8Nnld/4bxpvNt2ttH72a+J72v/uD0oe1j9Mdbw0XDw2KOhKP8K4CBYrTJBfhzFwA1A0D/AgBlimo+VBqimmmVHvwnXzVDKs0boMkAIGEAgHUNYP8OAPtcAFoWQDwVINkX0IkTRz8js5xy7lQYUQdga9aHnKKcfzfzqWbSz/L+cgWFqid8uf4LpFWDEfOncGIAAAieSURBVHjalZldqF1HFcd/a81Jr0lUNNUq2JJU0JD0ltxoRHyRSosP4pPUD6zUaEoRQQTxWUTRF5GC9avaYlu/qCIVSimKVSyiJjEJSdOaT2Ppjd42aZLmJr25Z+9Zy4f52HNOmtt6wtzZM/ucvdf813/915qJuDuv5vPUuT/5/NJxnnnpKGNxEEFEwMHNiX2k73u6cU/XjRmPO7q+Y/PVV3P12jWse+1aIhBxItC7Y3mcenDA3Nn0upvYvPYmAZBXMvDs8rP+l4UHWLIxlzxyicgyhgAiCoCb0XfJwPG4oxt3LI+X2bTujWx6yzVEoPNsWDYw5nEx0GqfDH3zqg3cvG67jFYy7tnFnX743J9xd8wdc8M84uKApMc6eHTMjBgNi5EYe2Lfs/maa6ph0Z2+NbAx1CYMTQbOj//FwvjfvqKB84s785XUOREBnBZ3B9wd3PNijDetWU0UME/ui5L6Ouby+dbVDvx3fIIrGvjcxb1eXuxYfbm7ZwSzcZbQLYZFMywaUSy7cdKlfcPBCSQLgg4uiYsRWBFBAST/QwQBMlBINlISkXEfll4WYgLmguEJTS5HNDaIGqTfNE67MoIX9mT08svMMDfcM51dQMHMM4o2NMtIumcDfCJ6J6J5iovT1NEVQ1ikQpkuZYp3eUZy7+3DHUMSIpIlpCAkA9+saeXxzWtXdvEE79pWaax5zibQLiFk5OivQeHZxT7oX0bUmwUW5fMVDUxCl6M2TeQAxutinaTVUr6BSOYskpYhA9qOYOJZkBM3TSZfOW3ClQ2sZLcaoWapOVb94JYiuSJXlp8j0aaQtMw58wHFljb8PxwccGGI5GJY+zhJ+libKi9cvMipxQuVDC4NmnUsk5yb6nc/dnBlA4sOWisdZsN1ieqGd8VYVeXQyZO8sHg+RadnjSsBlLPTBOea/uG7H38FDlYaJu6dOf8Sy9Zx4pnT2IQzcsGQ3Ws2LOSsL3Nw3wKrusD5MxdBpEHRuVIVcPLo8+nJW1cwsGYRN/76z3meP30Wi30KDAR3R0TwPLY8bu//5+gp5g8vIKrgjqqCgqK4eBOAhfTpeUjJYCsYKJkMDx84gY3H6EgRdAjhqV5fZn7+8HOVlxoEVBFIhkqje417i0y4g6qsjODBU2cRFVBBRbDsIoGEAFcev3h6sTI+VWWJKiKksTAgKDCkd0kJIGeBKxq4/+w5nj67SBiNoO+woGgrWi+rWsNHVdEgiChaFpmbSEqT2misZzX1RuJWRFBakRZBXCq5Bbm8n+LkENU+iHh5thZkNd+XQdJqZAvSGnjXznv94MJhunGXquOuT8VnH3ETPM7gNkPmMOLCSANr1ixz1WuW6mLKq1QUUUUVNGji4UgbPgpBJrlIqSsziiLZwEeO/MH3zT+Vjevo+0g/jrhFYme1YiZXLqUwCBpYWlLWrF7N69ctTcbINBs0kVM0NwHCIGOphEvIFUNFhdHh08f9VwceoVvu6LqevuuJfSR2MRWeMSYDY4Sc1pLqJpRUlDgOrF6rXDVjFQwlRaGGJNqiQgip19oXGsllia4aePC5I1xaWmY87rJhPbNv3UiMCbG9J57Eo2G9Mbd+Fo+put57/MnKrFEIxD7AzBQHZaLyfZlWUqNMqBaeKCQCI4uJb7Eg10dufNsmbn/frQLwxQe/4vtOHMDNufuz3xCAe3//c991aB+4oAiuhrtOhIKIokEzim2fozsoISTjapmEVEF0J3E49kY37ujGyb3WG/c/8VCFevv7P4b1xmdu+kSd+9FjD2K9Ecc94+Ux4+Vx4mjjqPNnLqRobWSl9kGGe9ngYriGvLD8HXU3Yh+xyjXDzbn/iYccYOuGWZlbP8uOmz8pAD/+3c/czfHouBnWGbGLNLUCi2cusnD8FKoJpTASwigQRkoYBTQEwigwynMaFG378j0VRhbTC6xPhllMUXvfH3/Jlutu8K3Xz8p37/imAOw9dsDvefSBYSEx7eC8g3PPn8f6GU4eXeDCuSVEZaKVSBZ1VPOmS9rtxOWZDARNaCSjJnvjvsd/MfGjPcf2p+J0qlk0Th49xaFdJ7j44qWM1NC0oqdoCNmFoXJTtGimDtfZxSOz4uJB7wpCWzfMTq7KfEC6t+TiPEZ8kA1tZERzDs5cVGWYq3mayZxchVRQHCwWTuU+OlvXz7LjlsS7PccOOMCdH7pd3v2OLQnhvJDyG8kEDyNlVNFKXAqrpvhWOZcWUHQyBYrWsQioZTSsz0j26Xxl6/U35oj9qd9515f4x5H9DvC5D38ay7posbSYc6xkhS4ZY0Dwck2UiTkpY2nHgoqXStgyp4wdN9/GHR+8TQDuefQB3JwfPnI/ANs2zsm2d84xcNew6ATNnMsRWppm3oVQ+DhK1yWbNIGktZVKCEbuVATLS9/19hvZc2y/7zmyv87vemovP/jtT3zbxjm2bZzjb/t31yjGmr1IIPMs650IEjJiKiklqzQHUe1mqc0oCcHR3IbZdMMHHt75nS8PPCtImfG939xXg6nlX9I7JYzSy3XUZIyae4eqprizFArl3KeeUORkKQKjvIuGCBZjDpjsukaCioC3+mdx2LKHGUvRW3RNvY4Rr4edE7XttA42hqZULujchhtkxy23oSKoaC2prIloa/TOGwRVlaCBtW8wQggJtYZ/IQz5d9g3U2VHm2Jhmo+S9y0jgO0f+LhsWb/Z9xw9wK5De/E+lVc7n/z74EozyhlbCEIIsGomsmrGWbXauazyfIWPMPmT6u5CyrzrW/GMevfTO337Vz81sQ3QIJN5M+Q6r0RpGDjYIoOQe5nqh/lyglYM/fqt3175ZOE9m98rn//oF5o9stcDzIlxOQxp7w+nmbWMb0+t2q17+7egOnvdFmav3SLyav8b4vu/vtt3Pb2TPYd313IoTCFZrkMtlzQLdgqWyrGGd/W6SYez187xtY98SwD+BwGxYrMfG1UGAAAAAElFTkSuQmCC';
const ruleTxt=(f,v)=>({who:v==='legal'?'let only Legal verify answers':'let named business users verify',low:(v?'turned on':'turned off')+' “Clavia is not sure”',clash:(v?'turned on':'turned off')+' “Two clauses disagree”',sync:(v?'turned on':'turned off')+' “A sync changes a verified answer”',amd:(v?'turned on':'turned off')+' “The answer comes from an amendment”',exp:v==='legal'?'limited exports to Legal':'let anyone with access export',unv:(v?'allowed':'blocked')+' unverified answers in exports',keep:'set history to keep for '+{'1y':'1 year','3y':'3 years',ever:'ever'}[v]})[f];
function rulesH(){const rd=(f,v,l,d)=>`<button class="rr${RULES[f]===v?' on':''}" data-a="rl" data-f="${f}" data-v="${v}"><span class="rd"></span><span><b>${l}</b>${d?`<small>${d}</small>`:''}</span></button>`;
 const cb=(f,l)=>`<button class="rc${RULES[f]?' on':''}" data-a="rl" data-f="${f}" data-v="tog"><span class="cbx3">${ic.check}</span><span>${l}</span></button>`;
 return `<div class="sh"><div class="shh"><small>Set by Legal ops</small><b>Table rules</b></div><span class="sp"></span><button class="x" data-a="close" aria-label="Close">${ic.x}</button></div><div class="sb rules">
 <h6>Who can verify answers</h6>${rd('who','legal','Legal only','')}${rd('who','biz','Legal and named business users','Priya Shah and Daniel Okafor, by permission')}
 <h6>Send an answer to review when</h6>${cb('low','Clavia is not sure of it')}${cb('clash','Two clauses disagree')}${cb('sync','A sync changes a verified answer')}${cb('amd','The answer comes from an amendment')}
 <h6>Exports</h6>${rd('exp','legal','Legal only','')}${rd('exp','all','Anyone with access','')}${cb('unv','Include answers that are not verified yet')}
 <h6>Keep cell history</h6><div class="rseg">${[['1y','1 year'],['3y','3 years'],['ever','Forever']].map(o=>`<button class="${RULES.keep===o[0]?'on':''}" data-a="rl" data-f="keep" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>
 <h6>Change log</h6><ul class="rlog">${RLOG.map(l=>`<li><span><b>${esc(l[0])}</b> ${esc(l[1])}</span><time>${esc(l[2])}</time></li>`).join('')}</ul></div>`}
function nrBtn(){const n=stats().nr;return n?`<button class="rv-nrb" data-a="rvm">${ic.nr}Review ${n} answer${n>1?'s':''}</button>`:''}
function srcH(){const n=NEWD.length;return n?`<span class="vdiv"></span><button class="flt rv-sync due" data-a="sync" aria-label="Sync ${n} new document${n>1?'s':''}">${ic.redo}<span class="sy-l">Sync ${n} new</span></button>`:''}
function render(){
 root.innerHTML=`<header class="pd-top rvh"><button class="rv-ib${false?' on':''}" data-a="ask" aria-label="Show chat" data-tip="Show chat"${false?' hidden':''}>${P('<path d="M5 18.5V7a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 7v6.5a2.5 2.5 0 0 1-2.5 2.5H9.2L5 18.5Z"/>')}</button><b class="rv-h2" spellcheck="false">${esc(RTTL)}</b><button class="rv-ib rv-ren" data-a="trename" aria-label="Rename" data-tip="Rename">${ic.edit}</button><span class="sp"></span><span class="rv-ics"><button class="rv-bx" data-a="tmenu" aria-label="Save and table options" aria-haspopup="menu" >${P('<path d="M5 4.5h11l3.5 3.5V18a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V6A1.5 1.5 0 0 1 6 4.5Z"/><path d="M8 4.5v4h7v-4M8 19.5v-5.5h8v5.5"/>')}<span>Save</span></button><button class="rv-bx" data-a="share" aria-label="Share or export" >${P('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>')}<span>Share</span></button><div class="menu rv-tmenu" data-tmenu role="menu" hidden><button class="row" data-a="trename">${ic.edit}<span class="t">Rename</span></button><button class="row" data-a="srcv">${ic.folder}<span class="t">Open source folder</span></button><button class="row" data-a="rules">${P('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>')}<span class="t">Table rules</span></button><div class="row has" data-a="tver">${P('<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M9 5v14"/>')}<span class="t">Versions</span>${ic.chev}<div class="menu sub">${[[1,'12 Nov','Roger Bennett'],[2,'14 Nov','Grace Coleman'],[3,'18 Nov','Roger Bennett']].map(v=>`<button class="row${VER===v[0]?' cur':''}" data-a="tv" data-v="${v[0]}"><span class="vb">v${v[0]}</span><span class="t">${v[1]}<small>${v[0]===3?'Current · ':''}${v[2]}</small></span><span class="tick">${ic.check}</span></button>`).join('')}</div></div><hr class="sep"><button class="row" data-a="svtpl">${P('<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/><path d="M4.5 9.5h15M9.5 9.5v10"/>')}<span class="t">Save as template</span></button><button class="row" data-a="svvlt">${P('<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M12 9v-.5M12 15.5V15"/>')}<span class="t">Save to Repository</span></button><hr class="sep"><button class="row dg" data-a="tdel">${P('<path d="M5 7h14M9.5 7V5h5v2M7 7l1 12h8l1-12"/>')}<span class="t">Delete</span></button></div><div class="menu rv-xm" data-xm hidden></div><div class="menu rv-shm" data-shm hidden></div></span></header>
 <div class="rv-hd"><div class="tools rv-bar"><button class="flt rv-tb rv-fi${RLF.length?' set':''}" data-a="rlf" aria-haspopup="dialog" data-tip="Filter">${P('<path d="M4.5 5.5h15l-5.8 7v5.2l-3.4 1.8v-7Z"/>')}Filter${RLF.length?`<em>${RLF.length}</em>`:''}</button><button class="flt rv-af" data-a="afm" aria-haspopup="menu" data-tip="Add files">${ic.plus}Add files</button><button class="flt rv-tb" data-a="addcol" data-tip="Add columns">${P('<rect x="4.5" y="4.5" width="6.5" height="15" rx="1.5"/><path d="M17.5 8.5v7M14 12h7"/>')}Add columns</button><button class="flt rv-tb" data-a="asgall" aria-haspopup="menu" data-tip="Assign">${P('<circle cx="10" cy="8.5" r="3.5"/><path d="M3.5 19.5c1.2-3.2 3.6-5 6.5-5 1.4 0 2.6.4 3.7 1.1M17.5 14v6M14.5 17h6"/>')}Assign</button><span class="rv-srcw">${srcH()}</span><span class="rv-chw">${chipsH()}</span><span class="sp"></span><button class="rv-bx" data-a="vwm" aria-label="View options" aria-haspopup="menu" data-tip="View">${P('<path d="M4.5 6.5h15M4.5 11.5h12a3 3 0 0 1 0 6H13M14.5 15.5l-2 2 2 2M4.5 17.5h5"/>')}</button><button class="rv-rmb" data-a="rvm">${P('<path d="M9 4.5H7A1.5 1.5 0 0 0 5.5 6v13A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 17 4.5h-2"/><rect x="9" y="3" width="6" height="3" rx="1"/><path d="m9 13 2.2 2.2L15.5 11"/>')}Review mode${(()=>{const n=stats().nr;return n?`<em>${n}</em>`:''})()}</button><div class="menu rv-rfm" data-rfm role="menu" hidden></div></div><div class="rv-answ">${ansH()}</div>${BIZ?`<div class="rv-biz"><span>${ic.eye||''}Business view · You see ${stats().ok} of ${stats().ans} answers. The rest appear once Legal verifies them.</span><button data-a="bizoff">Exit preview</button></div>`:''}</div>
 <div class="rv-body"><div class="rv-wrap"><div class="rt${sel.size?' has-sel':''}${WRP?' wrap':''}" style="grid-template-columns:${gridCols()}">${headH()}${bodyH()}</div></div><footer class="rv-foot">${footH()}</footer></div>
 <div class="rv-sel${sel.size?' on':''}"><span>${sel.size} selected</span>${selActions()}<i></i><button data-a="clear" aria-label="Clear selection">${ic.x}</button></div>
 <aside class="rv-side${side?' on':''}${side==='ask'?' asking':''}" aria-label="Details"></aside>
 <div class="menu rv-cm" data-cm role="menu" hidden></div><div class="menu rv-cm rv-rm" data-rm role="menu" hidden></div><div class="menu rv-pop" data-pop hidden></div>`;
 paintSide();
}
function selActions(){const rs=ROWS.filter(r=>sel.has(r.id));const files=rs.reduce((n,r)=>n+r.files.length,0);
 return `<button data-a="sasg">${P('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5"/>')}Assign</button><button data-a="srun">${ic.redo}Re-run</button>${files>1?`<button data-a="group">${ic.group}Group as one row</button>`:''}${rs.some(r=>r.kind==='group')?`<button data-a="ungroup">${ic.split}Split</button>`:''}<button data-a="askSel">${ic.chat}Ask about these</button>`}
const rowBy=id=>ROWS.find(r=>r.id===id);
const rowOfFile=f=>ROWS.find(r=>r.files.includes(f));
function rtPatch(t,html){const tp=document.createElement('div');tp.innerHTML=html;
 const sync=(a,b,d)=>{const A=a.children,B=b.children;if(A.length!==B.length||d>3){a.innerHTML=b.innerHTML;return}
  for(let i=B.length-1;i>=0;i--){const x=A[i],y=B[i];if(x.outerHTML===y.outerHTML)continue;
   if(x.tagName===y.tagName&&d<3&&x.children.length===y.children.length&&x.children.length){[...x.attributes].forEach(at=>{if(!y.hasAttribute(at.name))x.removeAttribute(at.name)});[...y.attributes].forEach(at=>{if(x.getAttribute(at.name)!==at.value)x.setAttribute(at.name,at.value)});sync(x,y,d+1)}
   else x.replaceWith(y)}};
 if(!t.children.length){t.innerHTML=html;return}sync(t,tp,0)}
function redrawTable(){const t=root.querySelector('.rt');t.className='rt'+(sel.size?' has-sel':'')+(WRP?' wrap':'');const cw=root.querySelector('.rv-chw');if(cw)cw.innerHTML=chipsH();t.style.gridTemplateColumns=gridCols();rtPatch(t,headH()+bodyH());
 const s=root.querySelector('.rv-sel');s.classList.toggle('on',sel.size>0);s.innerHTML=`<span>${sel.size} selected</span>${selActions()}<i></i><button data-a="clear" aria-label="Clear selection">${ic.x}</button>`;
 root.querySelector('.rv-foot').innerHTML=footH();const nw=root.querySelector('.rv-nrw');if(nw)nw.innerHTML=nrBtn();root.querySelector('.rv-srcw').innerHTML=srcH();
 const b=root.querySelector('[data-a="rfm"]');if(b){b.classList.toggle('set',rf!=='all');b.querySelector('span').textContent=rfLbl()}const rmb=root.querySelector('.rv-rmb');if(rmb){const n=stats().nr;rmb.innerHTML=`${P('<path d="M9 4.5H7A1.5 1.5 0 0 0 5.5 6v13A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 17 4.5h-2"/><rect x="9" y="3" width="6" height="3" rx="1"/><path d="m9 13 2.2 2.2L15.5 11"/>')}Review mode${n?`<em>${n}</em>`:''}`}const vw=root.querySelector('[data-a="vwm"]');if(vw)vw.classList.toggle('set',false)}

/* ---- side panel ---- */
const CLAUSE={
 cp:(v)=>`This Agreement is made between the Customer and <mark>${v}</mark> (the “Supplier”).`,
 law:(v)=>`This Agreement and any dispute arising from it are governed by the laws of <mark>${v}</mark>.`,
 exp:(v)=>`This Agreement shall continue in force until <mark>${v}</mark>, unless terminated earlier.`,
 ren:(v)=>/^No$/.test(v)?`This Agreement <mark>shall not renew automatically</mark> at the end of the Term.`:`The Term renews automatically for successive periods unless either party gives notice: <mark>${v.replace(/^Yes · /,'')}</mark>.`,
 cap:(v)=>`Each party’s aggregate liability under this Agreement shall not exceed <mark>${v}</mark>.`,
 asg:(v)=>v==='Yes'?`Neither party may assign this Agreement <mark>without the prior written consent</mark> of the other.`:`Either party may <mark>assign this Agreement without consent</mark> to an affiliate or successor.`,
 con:(v,s)=>`Any assignment requires <mark>${v.charAt(0).toLowerCase()+v.slice(1)}</mark>${s?`, given on ${s.charAt(0).toLowerCase()+s.slice(1)}`:''}.`,
 dpa:(v,s)=>`Data protection: <mark>${(s||v).replace(/ \(ours [^)]*\)/,'')}</mark>.`
};
function srcFor(r,c){
 if(SET==='nw'&&r.kind==='file'){const x=cellVal(r,c);if(x.mut)return [];const t=CL2[c.k]?CL2[c.k](x.v):CLAUSE[c.k]?CLAUSE[c.k](x.v,x.s):null;if(!t)return [];const pp=(PG[r.id]||{})[c.k]||1;return [[r.id,`p. ${pp}, §${SEC[c.k]||'1.1'}`,t]]}
 const fo=folderOf(r);const q=QUOTE[(r.kind==='group'&&isWholeFolder(r)?fo:r.id)+':'+c.k];
 if(q)return q;
 const x=cellVal(r,c);if(x.mut)return [];
 const f=r.kind==='group'?([...r.files].reverse().find(f=>{const v=V[f][c.k];return v&&v[0]===x.v})||r.files[0]):r.id;
 const n=(PG[f]&&PG[f][c.k])||(([...f].reduce((a,ch)=>a+ch.charCodeAt(0),0)*7+c.k.length*5)%Math.max(2,(F[f].p||10)-1)+1);
 const t=CLAUSE[c.k]?CLAUSE[c.k](x.v,x.s):`…<mark>${esc(x.v)}</mark>${x.s?` (${esc(x.s)})`:''}…`;
 return [[f,`p. ${n}, §${SEC[c.k]||((c.k.length*3)%14+2)+'.'+(c.k.charCodeAt(0)%4+1)}`,SET==='nw'&&CL2[c.k]&&CL2[c.k](x.v)?CL2[c.k](x.v):t]];
}
function histOf(r,c){const k=key(r,c),o=OVR[k]||{};const base=rawVal(r,c.k);const d=SET==='nw'?'12 Nov':'5 Nov';
 const L=[['Clavia','extracted the answer',d,base[0]]];if(o.ok&&!/just now/.test(o.ok)){const [w,t]=o.ok.split(', ');L.push([w,'verified',t||'',null])}
 (o.cm||[]).forEach(m=>{if(m[1]!=='Just now')L.push([m[0],'commented',m[1],null])});if(o.alt&&o.alt.s)L.push(['Clavia','re-ran and found a new reading',o.alt.s.replace('Re-run ',''),o.alt.v]);
 return L.concat(o.h||[]).reverse()}
const hpush=(k,e)=>{const o=OVR[k]=OVR[k]||{};(o.h=o.h||[]).push(e)};
const FILL=['The parties have entered into this Agreement on the terms set out below, and each party confirms it has authority to do so.','Words and expressions defined in the Order Form have the same meaning in this Agreement. Headings are for convenience only.','Each party shall perform its obligations with reasonable skill and care and in accordance with good industry practice.'];
const DOCSEC=[['2. Term','This Agreement starts on the Effective Date and continues for an initial term of thirty-six (36) months.','After the initial term it renews for successive periods of twelve (12) months unless either party gives notice under clause 15.'],
 ['3. Services','The Supplier shall provide the Services described in the Order Form in accordance with the Service Levels.','The Customer shall give the Supplier reasonable access to its systems and personnel as needed to provide the Services.'],
 ['5. Fees and payment','The Customer shall pay the Fees within thirty (30) days of the date of each valid invoice.','Late amounts carry interest at two per cent (2%) above the base rate of the Bank of England from the due date until paid.'],
 ['8. Confidentiality','Each party shall keep the other party’s Confidential Information secret and use it only to perform this Agreement.','This clause survives termination for a period of five (5) years.'],
 ['11. Data protection','Each party shall comply with Data Protection Laws. The Supplier processes Personal Data only on the Customer’s documented instructions.'],
 ['12. Liability','Neither party’s total liability in any contract year shall exceed the Fees paid or payable in that year.','Nothing in this Agreement limits liability for death or personal injury caused by negligence, or for fraud.'],
 ['15. Termination','Either party may terminate this Agreement on ninety (90) days’ written notice before the end of the then-current term.','Either party may terminate immediately if the other commits a material breach that is not remedied within thirty (30) days of notice.'],
 ['17. Assignment','Neither party may assign or transfer this Agreement without the prior written consent of the other party, except to an Affiliate.']];
const DOCEND=[['20. Notices','Notices must be in writing and delivered by hand, by courier or by email to the addresses set out in the Order Form.'],
 ['22. Governing law','This Agreement is governed by the laws of England and Wales, and the courts of England have exclusive jurisdiction.'],
 ['Schedule 1. Service Levels','The Supplier shall make the Services available 99.5% of the time in each calendar month, excluding planned maintenance.']];
function docPagesH(r,c,o,z){const f=r.files[r.files.length-1];const T=+(F[f].p)||12;const s0=srcFor(r,c)[0];const hp=+((s0&&s0[1].match(/p\. (\d+)/)||[])[1])||0;
 const parts=rvmDoc(r,c,o).split(/(?=<h2>)/);const head=parts.shift()||'';const pages=[];let cur=[head],n=0;
 parts.forEach(p=>{const hl=p.includes('hlx');if(hl||n===2){if(cur.length)pages.push(cur.join(''));cur=[];n=0}cur.push(p);n++});
 if(cur.length)pages.push(cur.join(''));pages.forEach((h,i)=>pages[i]={h,hl:h.includes('hlx')});
 const hi=pages.findIndex(p=>p.hl);let num=pages.map((p,i)=>i+1);if(hi>-1&&hp>hi){num=pages.map((p,i)=>i<hi?i+1:Math.min(T,hp+(i-hi)))}
 return `<div class="rq-pages"${z&&z!==1?` style="zoom:${z}"`:''}>${pages.map((p,i)=>`<article class="rq-paper rq-pg${p.hl?' on':''}" data-pg="${num[i]}">${p.h}<div class="rq-pf">Page ${num[i]} of ${Math.max(T,num[num.length-1])}</div></article>`).join('')}</div>`}
function rvmDoc(r,c,o){const f=r.files[r.files.length-1];const name=F[f].n.replace(/\.(pdf|docx)$/,'');const s0=srcFor(r,c)[0];const sec=(s0&&s0[1].match(/§(.+)/)||[,'1.1'])[1];
 const blk=x=>`<h2>${esc(x[0])}</h2>`+x.slice(1).map(t=>`<p>${t}</p>`).join('');
 let h=`<h1>${esc(name)}</h1><p class="lh">${esc(F[f].p||'')} pages · ${esc(F[f].d||'')}</p><h2>1. Parties and definitions</h2><p>${FILL[0]}</p><p>${FILL[1]}</p>`+DOCSEC.map(blk).join('');
 if(s0)h+=`<h2>§${esc(sec)}</h2><p class="hlx hla">${s0[2]}</p><p>${FILL[2]}</p>`;
 h+=DOCEND.map(blk).join('');
 (o.alts||[]).forEach(a=>{h+=`<h2>${esc(a[1].split(' · ')[0])}</h2><p class="hlx hlb">${a[2]}</p><p>The Customer shall exercise this right by written notice to the Supplier, and the Fees due up to the date of termination remain payable.</p>`});
 return h}
function openRVM(start){const q=nrQueue();if(!q.length)return;RVM={q,i:Math.max(0,start?q.indexOf(start):0),done:0,total:q.length};openSide(null);drawRVM()}
function drawRVM(){RTM_CMS(CMS);setTimeout(raPopSync,0);let el=document.querySelector('.rvm');if(!el){el=document.createElement('div');el.className='rvm';RTM_L.appendChild(el)}
 if(!RVM){el.remove();return}
 if(!RVM.q.length){el.innerHTML=`<div class="rvm-top"><b>Review</b><span class="sp"></span><button class="rv-btn" data-m="exit">${ic.x}Close</button></div><div class="rvm-done"><span>${ic.check}</span><h3>All answers reviewed</h3><p>${RVM.done} answer${RVM.done===1?'':'s'} checked. Nothing left that needs review in this table.</p><button class="primary" data-m="exit">Back to the table</button></div>`;return}
 const k=RVM.q[RVM.i];const [rid,ck]=k.split(':');const r=rowBy(rid),c=colBy(ck),o=OVR[k]||{},x=cellVal(r,c);const mine=ASG[rid]==='Roger Bennett';
 const reads=[[x.v,(srcFor(r,c)[0]||[,''])[1]||'Clavia’s answer']].concat((o.alts||[]).map(a=>[a[0],a[1]]));
 el.innerHTML=` <div class="rvm-g rvm3">${rvmListH(rid,ck)}<div class="rvm-mid">${rvmBarH(r,c)}<div class="rvm-dh">${FTname?FTname(r.kind==='group'?'x.pdf':fxn(F[r.id]),18):''}<b>${esc(r.kind==='group'?r.name:F[r.id].n)}</b><span class="sp"></span><button class="rq-ib" data-m="prev" aria-label="Previous answer" data-tip="Previous (←)">${ic.back}</button><button class="rq-ib" data-m="next" aria-label="Next answer" data-tip="Next (→)">${ic.chev}</button><span class="rvm-dv"></span><button class="rv-btn dark" data-m="exit">Done</button></div><div class="rvm-doc">${docPagesH(r,c,o,RVM&&RVM.z?RVM.z/100:1)}</div></div>
 ${rvmAnsH(r,c,o,x,reads,mine)}</div>`;
;el.classList.toggle('full',!!RVM.full);{const a=el.querySelector('.rq-paper');if(a&&RVM.z)a.style.zoom=RVM.z/100}requestAnimationFrame(()=>{const d=el.querySelector('.rvm-doc'),h=el.querySelector('.rvm-doc .hlx');if(d&&h){const pg=h.closest('.rq-pg')||h;d.scrollTo({top:Math.max(0,d.scrollTop+pg.getBoundingClientRect().top-d.getBoundingClientRect().top-24),behavior:'smooth'})}})}
function rvRing(r){const cs=COLS.filter(c=>!cellVal(r,c).skip);const t=cs.length||1;const d=cs.filter(c=>{const o=OVR[key(r,c)]||{};return o.ok||o.flag}).length;const C=2*Math.PI*6.25;
 if(d>=t)return `<span class="rvr done" aria-label="All answers reviewed"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#4f8a62"/><path d="m5.2 8.2 1.9 1.8 3.7-3.8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
 return `<span class="rvr" aria-label="${d} of ${t} reviewed" data-tip="${d} of ${t} reviewed"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.25" fill="none" stroke="#d9d8d4" stroke-width="1.5"/>${d?`<circle cx="8" cy="8" r="6.25" fill="none" stroke="#4f8a62" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="${(C*d/t).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 8 8)"/>`:''}</svg></span>`}
function rvmListH(rid,ck){const docs=ROWS.filter(r=>r.kind==='file'&&F[r.id]&&!F[r.id].unr);const qd=new Set(RVM.q.map(q=>q.split(':')[0]));
 const st=r=>{let ok=0,fl=0,nr=0;COLS.forEach(c=>{const o=OVR[key(r,c)]||{};if(o.flag)fl++;else if(o.ok)ok++;if(needsRv(o))nr++});return {ok,fl,nr}};
 const fq=(RVM.fq||'').toLowerCase();const az=(a,b)=>F[a.id].n.localeCompare(F[b.id].n);let pool=docs.filter(r=>!fq||F[r.id].n.toLowerCase().includes(fq));if(RVM.sort==='az')pool=pool.slice().sort(az);const todo=pool.filter(r=>qd.has(r.id)),done=pool.filter(r=>!qd.has(r.id)&&(st(r).ok||st(r).fl));
 const item=r=>{const s=st(r);const cur=r.id===rid;const qs=RVM.q.filter(q=>q.startsWith(r.id+':'));
  const tail=qs.length?`<i class="rvd nr" data-tip="${qs.length} to review"></i>`:s.fl?`<i class="rvd fl" data-tip="Flagged"></i>`:'';
  return `<button class="rvm-li${cur?' cur':''}${qs.length?'':' dim'}" data-jd="${r.id}">${rvRing(r)}<span class="t">${esc(F[r.id].n)}</span>${tail}</button>`};
 return `<aside class="rvm-l"><div class="rvm-dh2"><button class="rq-ib rvm-bk2" data-m="exit" aria-label="Back to the table" data-tip="Back to the table">${ic.back}</button><b>Documents</b><em>${docs.length}</em><span class="sp"></span><button class="rq-ib${RVM.sort==='az'?' on':''}" data-m="lsort" aria-label="Sort" data-tip="${RVM.sort==='az'?'Sorted A to Z':'Sort A to Z'}">${P('<path d="M8 19V5M4.5 8.5 8 5l3.5 3.5M16 5v14M12.5 15.5 16 19l3.5-3.5"/>')}</button><button class="rq-ib" data-m="ladd" aria-label="Add files" data-tip="Add files">${ic.plus}</button><button class="rq-ib${RVM.srch?' on':''}" data-m="lsrch" aria-label="Search documents" data-tip="Search">${P('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>')}</button></div>${RVM.srch?`<div class="rvm-ls"><input class="rvm-lsi" placeholder="Search documents" value="${esc(RVM.fq||'')}" aria-label="Search documents"></div>`:''}<div class="rvm-ll">${todo.map(item).join('')||'<p class="rvm-none">Nothing left to review</p>'}${done.length?`<div class="rvm-lh"><span>Reviewed</span><em>${done.length}</em></div>${done.map(item).join('')}`:''}</div></aside>`}



const askPill=a=>`<button class="ask-pill" data-${a}="chat" aria-label="Ask Clavia about this document">${ic.chat}<span>Ask about this document</span><kbd>${/Mac/.test(navigator.platform)?'⌘':'Ctrl '}J</kbd></button>`;
function askDoc(name){openSide('ask');setTimeout(()=>{const t=RTM_RV.querySelector('.rv-ask textarea');if(t){t.value=`About ${name}: `;t.dispatchEvent(new Event('input'));t.focus();t.setSelectionRange(t.value.length,t.value.length)}},450)}
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='j'&&(DV||RVM)){e.preventDefault();const b=document.querySelector('.ask-pill');b&&b.click()}});
RTM_W.rvmSearch=v=>{if(!RVM)return;RVM.fq=v;const el=document.querySelector('.rvm .rvm-l');if(!el)return;const k=RVM.q[RVM.i]||'';const [rid,ck]=k.split(':');const t=document.createElement('div');t.innerHTML=rvmListH(rid,ck);const n=t.querySelector('.rvm-ll');el.querySelector('.rvm-ll').replaceWith(n)};
function rvmBarH(r,c){const f=F[r.id]||{};const pg=(PG[r.id]||{})[c.k]||1;const z=RVM.z||100;const ext=(f.x||'pdf').toUpperCase().replace('DOCX','DOCX');const I=d=>P(`<path d="${d}"/>`);
 return `<div class="rvm-tb"><b>${esc(r.kind==='group'?r.name:f.n)}</b><span class="rvm-ext">${ext}</span><span class="sp"></span><button class="rq-ib" data-m="chat" aria-label="Ask about this document" data-tip="Ask about this document (${/Mac/.test(navigator.platform)?'⌘':'Ctrl '}J)">${ic.chat}</button><button class="rq-ib" data-m="dl" aria-label="Download" data-tip="Download">${I('M12 4v11M7 10l5 5 5-5M5 19.5h14')}</button></div>`}
function rvmToast(msg,undoK){let t=document.querySelector('.rvm-toast');if(!t){t=document.createElement('div');t.className='rvm-toast';document.querySelector('.rvm-mid')?.appendChild(t)}else document.querySelector('.rvm-mid')?.appendChild(t);
 t.innerHTML=`<span>${esc(msg)}</span>${undoK?`<button data-undo="${undoK}">Undo</button>`:''}`;t.classList.add('on');clearTimeout(rvmToast.t);rvmToast.t=setTimeout(()=>t.classList.remove('on'),3200)}
const raCI=()=>P('<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V16h0a2 2 0 0 1-2-2Z"/>');
const raOpen=k=>!!(window.__raT&&window.__raT.has(k));
function raCB(k){const n=((OVR[k]||{}).cm||[]).length,on=raOpen(k);return `<button data-rc="${k}" class="ra-cb${on?' on':''}${n?' has':''}" aria-label="${on?'Hide comments':'Comments'}" aria-expanded="${on}" data-tip="${on?'Hide comments':n?n+' comment'+(n>1?'s':''):'Comment'}">${raCI()}${n?`<em>${n}</em>`:''}</button>`}
function raHL(k,html){((OVR[k]||{}).cm||[]).forEach(m=>{if(!m[4])return;const q=esc(m[4]);const i=html.indexOf(q);if(i>-1&&html.lastIndexOf('<',i)<=html.lastIndexOf('>',i))html=html.slice(0,i)+`<mark class="ra-hl" data-rhl="${k}" data-tip="${esc(m[0]===ME?'You':m[0])}: ${esc(m[2]).slice(0,60)}">${q}</mark>`+html.slice(i+q.length)});return html}
let CMS='line';
function raThreadH(k){const o=OVR[k]||{};const cms=o.cm||[];const pq=window.__raQ&&window.__raQ.k===k?window.__raQ.q:'';
 return `${cms.map(m=>`<div class="ra-c${m[3]?' res':''}"><span class="ra-ci">${ini(m[0])}</span><div><p><b>${m[0]===ME?'You':esc(m[0])}</b><time>${esc(m[1])}</time></p>${m[4]?`<q class="ra-cq">${esc(m[4])}</q>`:''}<span>${esc(m[2]).replace(/@(\w+)/g,'<em>@$1</em>')}</span></div></div>`).join('')}<form class="ra-cf${pq?' wq':''}" data-rcf="${k}">${pq?`<div class="ra-pq"><q>${esc(pq)}</q><button type="button" data-rqx aria-label="Remove quote">${ic.x}</button></div>`:''}<div class="ra-cr"><textarea class="ra-cin" rows="2" placeholder="${cms.length?'Reply':'Add a comment'}" aria-label="Add a comment"></textarea><button type="submit" class="ra-cs" aria-label="Post comment">${P('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button></div></form>`}
function raCmH(k){const cms0=(OVR[k]||{}).cm||[];
 if(CMS==='pop')return '';
 if(CMS==='margin')return `<div class="ra-mg">${cms0.map(m=>`<div class="ra-mn"><p><span class="ra-ci">${ini(m[0])}</span><b>${m[0]===ME?'You':esc(m[0].split(' ')[0])}</b></p>${m[4]?`<q class="ra-cq">${esc(m[4])}</q>`:''}<span>${esc(m[2])}</span></div>`).join('')}${raOpen(k)?`<form class="ra-cf" data-rcf="${k}"><div class="ra-cr"><input class="ra-cin" placeholder="Note" aria-label="Add a comment"></div></form>`:`<button type="button" class="ra-mga" data-rc="${k}">${ic.plus}Note</button>`}</div>`;
 if(!raOpen(k))return cms0.length?`<button type="button" class="ra-line" data-rc="${k}"><span class="ra-avs">${[...new Set(cms0.map(m=>m[0]))].slice(0,3).map(n=>`<span class="ra-ci">${ini(n)}</span>`).join('')}</span><span class="t">${cms0.length} comment${cms0.length>1?'s':''}</span></button>`:'';
 return raCmH_t(k)}
function raPopSync(){let p=document.querySelector('.ra-pop');const k=window.__raP;if(CMS!=='pop'||!k){p&&p.remove();return}const b=document.querySelector(`.ra [data-rc="${k}"]`);if(!b){p&&p.remove();return}
 const host=b.closest('.rvm,.dv')||document.body;if(!p||p.parentNode!==host){p&&p.remove();p=document.createElement('div');p.className='ra-pop';host.appendChild(p)}p.innerHTML=`<div class="ra-s"><span>Comments</span><span class="sp"></span><button class="ra-e" data-rpx aria-label="Close comments">${ic.x}</button></div>`+raThreadH(k);
 const r=b.getBoundingClientRect();const W=300;p.style.width=W+'px';const left=Math.max(12,Math.min(r.right-W,innerWidth-W-12));let top=r.bottom+6;if(top+p.offsetHeight>innerHeight-12)top=Math.max(12,r.top-p.offsetHeight-6);p.style.left=left+'px';p.style.top=top+'px';const i=p.querySelector('.ra-cin');if(i&&window.__raPF){window.__raPF=0;i.focus()}}
document.addEventListener('click',e=>{if(e.target.closest('[data-rpx]')){window.__raP=null;raPopSync();return}const sw=e.target.closest('[data-cms]');if(sw){CMS=sw.dataset.cms;try{localStorage.setItem('clavia-cms',CMS)}catch(_){}window.__raP=null;window.__raT=new Set();raRedraw();return}
 if(window.__raP&&!e.target.closest('.ra-pop')&&!e.target.closest('[data-rc]')&&!e.target.closest('.ra-selb')){window.__raP=null;raPopSync()}});
addEventListener('resize',()=>raPopSync());document.addEventListener('scroll',e=>{if(document.querySelector('.ra-pop')&&e.target.closest&&e.target.closest('.ra-l0,.dv-l'))raPopSync()},true);
function raCmH_t(k){if(!raOpen(k))return '';const o=OVR[k]||{};const cms=o.cm||[];const pq=window.__raQ&&window.__raQ.k===k?window.__raQ.q:'';
 return `<div class="ra-cm ra-th"><div class="ra-thh"><span>Comments</span>${cms.length?`<em>${cms.length}</em>`:''}<span class="sp"></span><button type="button" class="ra-thx" data-rc="${k}" aria-label="Close comments" data-tip="Close comments">${ic.x}</button></div>${cms.map(m=>`<div class="ra-c${m[3]?' res':''}"><span class="ra-ci">${ini(m[0])}</span><div><p><b>${m[0]===ME?'You':esc(m[0])}</b><time>${esc(m[1])}</time></p>${m[4]?`<q class="ra-cq">${esc(m[4])}</q>`:''}<span>${esc(m[2]).replace(/@(\w+)/g,'<em>@$1</em>')}</span></div></div>`).join('')}<form class="ra-cf${pq?' wq':''}" data-rcf="${k}">${pq?`<div class="ra-pq"><q>${esc(pq)}</q><button type="button" data-rqx aria-label="Remove quote">${ic.x}</button></div>`:''}<div class="ra-cr"><textarea class="ra-cin" rows="2" placeholder="${cms.length?'Reply':'Add a comment'}" aria-label="Add a comment"></textarea><button type="submit" class="ra-cs" aria-label="Post comment">${P('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button></div></form></div>`}
const raCC=k=>{const n=((OVR[k]||{}).cm||[]).length;return n?`<span class="ra-cc" aria-label="${n} comment${n>1?'s':''}">${raCI()}${n}</span>`:''};
document.addEventListener('click',e=>{const b=e.target.closest('.rvm [data-m="asg"]');if(b){e.stopPropagation();e.preventDefault();const id=b.dataset.id;const m=root.querySelector('[data-rm]')||document.querySelector('[data-rm]');if(!m)return;if(!m.hidden&&m.classList.contains('fixed')){m.hidden=true;return}RTM_L.appendChild(m);m.dataset.kind='asg';m.innerHTML=asgMenuH([id]);m.dataset.ids=id;m.hidden=false;setTimeout(()=>{const q=m.querySelector('.asg-s input');q&&q.focus()},20);m.classList.add('fixed');const rc=b.getBoundingClientRect();m.style.left=Math.max(8,Math.min(rc.right-m.offsetWidth,innerWidth-m.offsetWidth-12))+'px';m.style.top=(rc.bottom+6)+'px';
  const done=ev=>{const it=ev.target.closest('[data-a="asp"]');if(it){ev.stopPropagation();setAsg([id],it.dataset.n);if(RVM)drawRVM()}if(it||!ev.target.closest('[data-rm]')){m.hidden=true;m.classList.remove('fixed');root.appendChild(m);document.removeEventListener('click',done,true)}};setTimeout(()=>document.addEventListener('click',done,true),0);return}
 const sc=e.target.closest('.rvm [data-rsrc]');if(sc&&RVM){e.stopPropagation();const k=sc.dataset.rsrc,i=RVM.q.indexOf(k);if(i>-1){RVM.i=i;drawRVM()}const hl=document.querySelector('.rvm .rvm-doc .hl, .rvm .rvm-doc mark');if(hl)hl.scrollIntoView({block:'center',behavior:'smooth'})}},true);
document.addEventListener('input',e=>{const i=e.target.closest&&e.target.closest('.asg-s input');if(!i)return;const m=i.closest('.menu,[data-rm]');const q=i.value.trim().toLowerCase();let any=false;m.querySelectorAll('[data-a="asp"][data-n]:not([data-n=""])').forEach(b=>{const on=!q||b.textContent.toLowerCase().includes(q);b.hidden=!on;if(on)any=true});m.querySelectorAll('.mh').forEach(h=>{let n=h.nextElementSibling,vis=false;while(n&&!n.classList.contains('mh')&&n.tagName!=='HR'){if(n.matches('[data-a="asp"]')&&!n.hidden)vis=true;n=n.nextElementSibling}h.hidden=!vis});m.querySelectorAll('hr,[data-a="asp"][data-n=""]').forEach(x=>x.hidden=!!q);let em=m.querySelector('.asg-e');if(!any&&!em){em=document.createElement('p');em.className='asg-e';em.textContent='No one matches';i.parentElement.after(em)}else if(any&&em)em.remove()});
document.addEventListener('click',e=>{if(e.target.closest('.asg-s'))e.stopPropagation()},true);
document.addEventListener('click',()=>setTimeout(()=>{const i=[...document.querySelectorAll('.asg-s input')].find(x=>x.getClientRects().length);if(i&&!i.closest('[hidden]')&&document.activeElement!==i&&!i.dataset.f){i.dataset.f=1;i.focus()}},30));

let MC=null;
function mcSug(){const t=((MC.cur.l||'')+' '+(MC.cur.q||'')).toLowerCase().trim();const have=new Set(COLS.map(c=>c.l.toLowerCase()).concat(MC.stack.map(c=>c.l.toLowerCase()),[(MC.cur.l||'').toLowerCase()]));
 let hits=t?ACBANK.filter(b=>b[3].test(t)&&!have.has(b[0].toLowerCase())):[];if(hits.length<3)hits=hits.concat(ACBANK.filter(b=>!hits.includes(b)&&!have.has(b[0].toLowerCase())).slice(0,3-hits.length));return hits.slice(0,3)}
function mcFilled(c){return !!((c.l||'').trim()||(c.q||'').trim())}
function mcSave(){if(MC.edit>-1){MC.stack[MC.edit]={...MC.cur}}else if(mcFilled(MC.cur))MC.stack.push({...MC.cur})}
function mcN(){return MC.stack.length+(MC.edit<0&&mcFilled(MC.cur)?1:0)}
const OPC=['grey','blue','green','amber','red','purple','teal','sky','rose','olive','brown','slate'];
function openColEdit(k){const c=colBy(k);MC={q:'',items:[],busy:false,man:true,solo:true,colEdit:k,edit:-1,cur:{l:c.l,t:c.t==='cls'?'pick':c.t,q:c.q||'',opts:((c.t==='pick'||c.t==='multi'||c.t==='cls')?optsOf(c):[]).map(o=>Array.isArray(o)?{v:o[0],c:o[1]}:{...o})}};drawMC();setTimeout(()=>{const i=document.querySelector('.acx .mc-l');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},40)}
function openTplM(outside){const pick=TPLS.map(()=>new Set());MC={q:'',items:[],busy:false,man:false,tplm:true,outside:!!outside,tsel:0,pick,tf:TPLS.map(t=>t[1].map(c=>c.slice())),cur:mcBlank()};drawMC()}
RTM_W.openTplM=openTplM;
function tplHave(t,j){return !MC.outside&&COLS.some(x=>x.l===MC.tf[t][j][0])}
function tplCount(){return MC.pick.reduce((n,s)=>n+s.size,0)}
function drawTplM(el){const i=MC.tsel,t=[TPLS[i][0],MC.tf[i]],s=MC.pick[i],k=tplCount(),avail=t[1].map((c,j)=>j);
 el.innerHTML=`<div class="acx-h"><b>${MC.outside?'Start from a template':'Add from a template'}</b><span class="sp"></span><button class="acx-ib" data-mc="close" aria-label="Close">${ic.x}</button></div>
 <div class="bl-g"><aside class="bl-l"><div class="bl-lh">Templates<em>${TPLS.length}</em></div><div class="bl-list">${TPLS.map((x,n)=>`<div class="bl-it${n===i?' sel':''}"><button type="button" class="bl-b" data-mc="tpick" data-i="${n}"><span class="acx-ti">${P('<path d="m12 4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/>')}</span><span class="t">${esc(x[0])}</span><span class="tp-n">${MC.pick[n].size||''}</span></button></div>`).join('')}</div></aside>
 <section class="bl-rw"><div class="bl-r"><div class="tp-hd"><b>${esc(t[0])}</b><span>${s.size} of ${t[1].length} fields selected</span></div>
 <button type="button" class="tp-row tp-all" data-mc="tall"><span class="cbx${avail.length&&avail.every(j=>s.has(j))?' on':s.size?' some':''}">${ic.check}</span><span class="tp-tx"><span class="t">Select all</span></span></button>
 ${t[1].map((c,j)=>{const have=tplHave(i,j);return `<div role="checkbox" tabindex="0" aria-checked="${s.has(j)}" class="tp-row" data-mc="tck" data-j="${j}"><span class="cbx${s.has(j)?' on':''}">${ic.check}</span><span class="acx-ti">${TYPES[c[1]]?TYPES[c[1]][1]:''}</span><span class="tp-tx"><span class="t">${esc(c[0])}</span><span class="q">${tLab(c[1])}${have?' · Already in the table':''}</span></span>${`<button type="button" class="tp-ed" data-mc="tfe" data-j="${j}" aria-label="Edit ${esc(c[0])}" data-tip="Edit">${P('<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>')}</button>`}</div>`}).join('')}</div></section></div>
 <div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-mc="close">Cancel</button><button type="button" class="rv-btn dark${k?'':' off'}" data-mc="tadd">${k>1?`Add ${k} columns`:k?'Add column':'Add columns'}</button></div>`}
function tplAdd(){const its=[];MC.pick.forEach((s,i)=>[...s].sort((a,b)=>a-b).forEach(j=>{const c=MC.tf[i][j];if(!its.some(x=>x.l===c[0]))its.push({l:c[0],t:c[1],q:c[2],opts:[],on:true})}));if(!its.length)return;
 if(MC.outside){const names=TPLS.filter((t,i)=>MC.pick[i].size).map(t=>t[0]);closeMC();RTM_NEWTPL(its,names);return}
 mcCommit(its)}
let acHT=0;function acHMx(){const m=document.querySelector('.ac-hm');if(m){m.__a&&m.__a.classList.remove('open');m.remove()}}
function acHM(a,toggle){clearTimeout(acHT);let m=document.querySelector('.ac-hm');if(m){if(toggle&&m.__a===a){acHMx()}return}document.querySelectorAll('[data-rm],[data-pop]').forEach(x=>x.hidden=true);a.classList.add('open');m=document.createElement('div');m.className='ac-hm';m.setAttribute('role','menu');m.__a=a;m.innerHTML=`<button type="button" role="menuitem" data-hm="ai"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg><span>With AI</span></button><button type="button" role="menuitem" data-hm="man"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg><span>Manually</span></button><button type="button" role="menuitem" data-hm="tpl"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/></svg><span>From a template</span></button>`;RTM_L.appendChild(m);const r=a.getBoundingClientRect();m.style.left=r.left+'px';m.style.top=(r.bottom+4)+'px';
 m.addEventListener('click',e=>{const b=e.target.closest('[data-hm]');if(!b)return;acHMx();b.dataset.hm==='tpl'?openTplM():openACM(b.dataset.hm==='man')})}
document.addEventListener('mousedown',e=>{if(!e.target.closest('.ac-hm,.rv-bar [data-a="addcol"]'))acHMx()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')acHMx()});
function mcBlank(){return {l:'',t:'text',q:'',opts:[],on:true}}
function mcSel(i){MC.sel=i;MC.cur=i>-1?MC.items[i]:mcBlank()}
function openACM(man){MC={q:'',items:[],busy:false,man:false,ai:!man,sel:-1,cur:mcBlank()};if(man){MC.items.push(mcBlank());mcSel(0)}drawMC();setTimeout(()=>document.querySelector(man?'.acx .mc-l':'.acx .mc-ask')?.focus(),40)}
function bReady(){return MC.items.filter(x=>(x.l||'').trim()||(x.q||'').trim())}
function bFoot(){const el=document.querySelector('.acx.bld');if(!el)return;const k=bReady().length;const c=el.querySelector('[data-mc="bcommit"]');if(c){c.classList.toggle('off',!k);c.textContent=k>1?`Add ${k} columns`:'Add column'}const it=el.querySelector('.bl-it.sel .t');if(it&&MC.sel>-1){const v=(MC.items[MC.sel].l||'').trim();it.textContent=v||'Untitled column';it.classList.toggle('mu',!v)}}
function drawBld(el){const c=MC.cur,has=MC.sel>-1;
 const list=MC.items.map((x,i)=>`<div class="bl-it${i===MC.sel?' sel':''}"><button type="button" class="bl-b" data-mc="pick" data-i="${i}"><span class="acx-ti">${TYPES[x.t]?TYPES[x.t][1]:''}</span><span class="t${(x.l||'').trim()?'':' mu'}">${esc((x.l||'').trim()||'Untitled column')}</span></button><button type="button" class="bl-x" data-mc="brm" data-i="${i}" aria-label="Remove" data-tip="Remove">${ic.x}</button></div>`).join('');
 const k=bReady().length;
 el.innerHTML=`<div class="acx-h"><b>${MC.solo?'Add column':'Add columns'}</b><span class="sp"></span><button class="acx-ib" data-mc="close" aria-label="Close">${ic.x}</button></div>
 <div class="bl-g"><aside class="bl-l"><div class="bl-lh">Columns<em>${MC.items.length}</em></div><div class="bl-list">${list}<button type="button" class="bl-new" data-mc="bnew">${ic.plus}New column</button></div></aside>
 <section class="bl-rw"><div class="bl-r">${has?`<input class="acx-nm mc-l" value="${esc(c.l)}" placeholder="Column name" aria-label="Column name" spellcheck="false"><div class="acx-at"><button type="button" class="acx-tp" data-mc="tm" aria-haspopup="listbox" aria-label="Answer type">${TYPES[c.t][1]}<span>${tLab(c.t)}</span>${P('<path d="m7 10 5 5 5-5"/>')}</button></div>${mcOptsH(c)}<div class="acx-pb2"><textarea class="mc-q2" placeholder="Write the question Clavia asks each document. For example: Does the agreement renew on its own?" aria-label="Prompt">${esc(c.q)}</textarea><button type="button" class="acx-wai" data-mc="write"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg>Write with AI</button></div>`:`<div class="bl-empty"><p>Start a column. Name it, pick the answer type and write the question Clavia asks each document.</p><button type="button" class="rv-btn bd" data-mc="bnew">${ic.plus}New column</button></div>`}</div></section></div>
 <div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-mc="close">Cancel</button><button type="button" class="rv-btn dark${k?'':' off'}" data-mc="bcommit">${k>1?`Add ${k} columns`:'Add column'}</button></div>`;blFit(el.querySelector('.bl-ask .mc-ask'))}
function blFit(t){if(!t)return;t.style.setProperty('height','auto','important');t.style.setProperty('height',Math.min(132,Math.max(66,t.scrollHeight))+'px','important')}
function closeMC(){document.querySelector('.op-cp')?.remove();document.querySelector('.mc-tm')?.remove();MC=null;document.querySelector('.acx-bg')?.remove()}
function mcN(){return MC.items.filter(i=>i.on).length}
function mcGen(){if(!(MC.q||'').trim())MC.q='Renewal and notice terms, how each side can exit, and what happens on a change of control';const t=MC.q.toLowerCase().trim();MC.busy=true;drawMC();setTimeout(()=>{if(!MC)return;const have=new Set(COLS.map(c=>c.l.toLowerCase()).concat(MC.items.map(i=>i.l.toLowerCase())));let hits=ACBANK.filter(b=>b[3].test(t)&&!have.has(b[0].toLowerCase()));if(hits.length<3)hits=hits.concat(ACBANK.filter(b=>!hits.includes(b)&&!have.has(b[0].toLowerCase())).slice(0,3-hits.length));MC.items=MC.items.concat(hits.slice(0,5).map(b=>{const t=b[1]==='cls'?'pick':b[1];let opts=[];if(t==='pick'){const m=b[2].match(/:\s*(.+)\?$/);if(m)opts=m[1].split(/,\s*(?:or\s+)?|\s+or\s+/).map(x=>x.trim()).filter(Boolean).map((v,i)=>({v:v.charAt(0).toUpperCase()+v.slice(1),c:OPC[(i+1)%OPC.length]}))}return {l:b[0],t,q:b[2],on:true,opts}}));MC.busy=false;if(MC.sel<0||!(MC.items[MC.sel].l||MC.items[MC.sel].q)){const f0=MC.items.findIndex(x=>(x.l||'').trim());const blank=MC.items.findIndex(x=>!(x.l||'').trim()&&!(x.q||'').trim());if(blank>-1&&blank!==f0)MC.items.splice(blank,1);mcSel(Math.max(0,MC.items.findIndex(x=>(x.l||'').trim())))}drawMC()},700)}
function mcOptsH(c){if(c.t!=='pick'&&c.t!=='multi')return '';return `<div class="acx-obox"><div class="acx-oh">Options<em>${c.opts.length}</em></div><div class="acx-ops">${c.opts.map((o,i)=>`<div class="acx-op"><button type="button" class="acx-sq q-${o.c}" data-mc="opc" data-i="${i}" aria-label="Change colour" data-tip="Change colour"></button><input class="acx-oi" data-i="${i}" value="${esc(o.v)}" placeholder="Option name" aria-label="Option ${i+1}" spellcheck="false"><button type="button" class="acx-ox" data-mc="opx" data-i="${i}" aria-label="Remove option">${ic.x}</button></div>`).join('')}</div><button type="button" class="acx-oadd" data-mc="opadd">${ic.plus}Add option</button></div>`}
function drawMC(){let bg=document.querySelector('.acx-bg');if(!MC){bg&&bg.remove();return}
 if(!bg){bg=document.createElement('div');bg.className='acx-bg';bg.innerHTML='<div class="acx" role="dialog" aria-modal="true" aria-label="Add columns"></div>';RTM_L.appendChild(bg);bg.addEventListener('mousedown',e=>{if(e.target===bg)closeMC()});const el=bg.firstChild;el.addEventListener('click',mcClick);el.addEventListener('input',mcInput);el.addEventListener('keydown',mcKey)}
 const el=bg.firstChild,n=mcN(),c=MC.cur,FE=P('<path d="M19.5 4.5c-6 .5-10 4-11.5 9.5L6 19.5"/><path d="M8.5 14c2.5.3 5-.6 7-2.6"/>');
 if(MC.tplm){el.classList.add('bld','tpm');drawTplM(el);return}el.classList.remove('tpm');const bld=!MC.colEdit&&!MC.ai&&!MC.man;el.classList.toggle('bld',bld);if(bld){drawBld(el);return}
 if(MC.man){el.innerHTML=`<div class="acx-h">${MC.edit>-1?`<button class="acx-ib" data-mc="mancancel" aria-label="Back" data-tip="Back">${ic.back}</button>`:''}<b>${MC.edit>-1||MC.colEdit?'Edit column':MC.solo?'Add column':'Add columns'}</b><span class="sp"></span><button class="acx-ib" data-mc="close" aria-label="Close">${ic.x}</button></div>
 <div class="acx-b"><input class="acx-nm mc-l" value="${esc(c.l)}" placeholder="Name" aria-label="Column name" spellcheck="false"><div class="acx-at"><button type="button" class="acx-tp" data-mc="tm" aria-haspopup="listbox" aria-label="Answer type">${TYPES[c.t][1]}<span>${tLab(c.t)}</span>${P('<path d="m7 10 5 5 5-5"/>')}</button></div>${mcOptsH(c)}<div class="acx-pb2"><textarea class="mc-q2" placeholder="Write the question Clavia asks each document. For example: Does the agreement renew on its own?" aria-label="Prompt">${esc(c.q)}</textarea><button type="button" class="acx-wai" data-mc="write"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg>Write with AI</button></div></div>${MC.edit>-1||MC.colEdit||!MC.items.length?'':mcTrayH()}
 ${MC.colEdit?`<div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-mc="close">Cancel</button><button type="button" class="rv-btn dark" data-mc="colsave">Save</button></div>`:MC.edit>-1?`<div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-mc="mancancel">Cancel</button><button type="button" class="rv-btn dark" data-mc="manadd">Save</button></div>`:(()=>{const k=mcN()+(mcCur()?1:0);return `<div class="acx-f">${MC.solo?'':`<button type="button" class="rv-btn bd mc-more${mcCur()?'':' off'}" data-mc="manmore">${ic.plus}Add another</button>`}<span class="sp"></span><button type="button" class="rv-btn bd" data-mc="close">Cancel</button><button type="button" class="rv-btn dark${k?'':' off'}" data-mc="mancommit">${k>1?`Add ${k} columns`:'Add column'}</button></div>`})()}`;if(MC.tfe){const h=el.querySelector('.acx-h');h.insertAdjacentHTML('afterbegin',`<button class="acx-ib" data-mc="tfback" aria-label="Back" data-tip="Back">${ic.back}</button>`);h.querySelector('b').textContent='Edit field';el.querySelector('.acx-f [data-mc="close"]').dataset.mc='tfback';el.querySelector('.acx-f [data-mc="colsave"]').dataset.mc='tfsave'}return}
 el.innerHTML=`<div class="acx-h"><b>Add columns</b><span class="sp"></span><button class="acx-ib" data-mc="close" aria-label="Close">${ic.x}</button></div>
 <div class="acx-b"><div class="acx-pb2"><textarea class="mc-ask" placeholder="Describe what you want to find in every document, for example renewal and exit terms. Clavia writes the columns." aria-label="Describe the columns">${esc(MC.q)}</textarea><button type="button" class="acx-wai mc-gen" data-mc="gen">${MC.busy?'<span class="acm-sp"></span>Reading the documents…':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h11M4 11h6M4 15.5h4"/><path d="M16.8 10.2c.4 2.9 1.5 4 4.4 4.4-2.9.4-4 1.5-4.4 4.4-.4-2.9-1.5-4-4.4-4.4 2.9-.4 4-1.5 4.4-4.4Z"/></svg>Write with AI'}</button></div>
 ${mcListH(n)}
</div>
 <div class="acx-f"><span class="sp"></span><button type="button" class="rv-btn bd" data-mc="close">Cancel</button><button type="button" class="rv-btn dark${n?'':' off'}" data-mc="add">${n>1?`Add ${n} columns`:'Add column'}</button></div>`}
function mcTrayH(){return `<div class="acx-tray"><div class="acx-trh">Ready to add<em>${MC.items.length}</em></div><div class="acx-trl">${MC.items.map((x,i)=>`<div class="acx-tri"><button type="button" class="acx-trb" data-mc="edit" data-i="${i}" aria-label="Edit ${esc(x.l)}"><span class="acx-ti">${TYPES[x.t]?TYPES[x.t][1]:''}</span><span class="t">${esc(x.l)}</span><span class="q">${tLab(x.t)}</span></button><button type="button" class="acx-trx" data-mc="rm" data-i="${i}" aria-label="Remove ${esc(x.l)}" data-tip="Remove">${ic.x}</button></div>`).join('')}</div></div>`}
function mcListH(n){return MC.items.length?`<div class="acx-lh">Columns<em>${n}</em></div><div class="mc-list">${MC.items.map((x,i)=>`<div class="mc-it${x.on?' on':''}"><label class="acx-ck"><input type="checkbox" data-mc="tog" data-i="${i}"${x.on?' checked':''} aria-label="Include ${esc(x.l)}"><span class="acm-cb">${ic.check}</span></label><button type="button" class="acx-rw" data-mc="edit" data-i="${i}" aria-label="Edit ${esc(x.l)}"><span class="acx-ti">${TYPES[x.t]?TYPES[x.t][1]:''}</span><span class="acx-tx"><span class="t">${esc(x.l)}</span><span class="q">${tLab(x.t)}</span></span><span class="acx-ed">${ic.edit}</span></button></div>`).join('')}</div>`:''}
function mcSpec(m){const sp={l:m.l,t:m.t,q:m.q};if(m.t==='pick'||m.t==='multi')sp.opts=(m.opts&&m.opts.filter(o=>o.v.trim()).length?m.opts.filter(o=>o.v.trim()):[{v:'Yes',c:'green'},{v:'No',c:'grey'}]);return sp}
function mcCommit(its){closeMC();its.forEach((it,j)=>addColSpec(mcSpec(it),j*350));redrawTable();const wrap=root.querySelector('.rv-wrap');if(wrap)setTimeout(()=>wrap.scrollTo({left:wrap.scrollWidth,behavior:'smooth'}),60);rvToast(`Added ${its.length} column${its.length>1?'s':''}. Clavia is reading every document.`)}
function mcCur(){const l=(MC.cur.l||'').trim(),q=(MC.cur.q||'').trim();if(!l&&!q)return null;return {l:l||suggestFor(q).l,t:MC.cur.t,q:q||`What does each document say about ${l.toLowerCase()}?`,opts:MC.cur.opts,on:true}}
function mcClick(e){const card=e.currentTarget;const b=e.target.closest('[data-mc]');if(!b)return;const x=b.dataset.mc;
 if(x==='close'){closeMC();return}
 if(x==='gen'){mcGen();return}
 if(x==='tpick'){MC.tsel=+b.dataset.i;drawMC();return}
 if(x==='tck'){const s=MC.pick[MC.tsel],j=+b.dataset.j;s.has(j)?s.delete(j):s.add(j);drawMC();return}
 if(x==='tall'){const i=MC.tsel,s=MC.pick[i],av=MC.tf[i].map((c,j)=>j);if(av.every(j=>s.has(j)))s.clear();else av.forEach(j=>s.add(j));drawMC();return}
 if(x==='tadd'){tplAdd();return}
 if(x==='tnoop')return;
 if(x==='tfe'){const c=MC.tf[MC.tsel][+b.dataset.j];MC.tfe={i:MC.tsel,j:+b.dataset.j};MC.tplm=false;MC.man=true;MC.colEdit=true;MC.cur={l:c[0],t:c[1],q:c[2],opts:[],on:true};drawMC();setTimeout(()=>document.querySelector('.acx .mc-l')?.focus(),30);return}
 if(x==='tfback'){delete MC.tfe;MC.man=false;MC.colEdit=false;MC.tplm=true;drawMC();return}
 if(x==='tfsave'){const c=MC.cur,o=MC.tf[MC.tfe.i][MC.tfe.j];MC.tf[MC.tfe.i][MC.tfe.j]=[(c.l||'').trim()||o[0],c.t,(c.q||'').trim()||o[2]];delete MC.tfe;MC.man=false;MC.colEdit=false;MC.tplm=true;drawMC();return}
 if(x==='pick'){mcSel(+b.dataset.i);drawMC();card.querySelector('.mc-l')?.focus();return}
 if(x==='bnew'){MC.items.push(mcBlank());mcSel(MC.items.length-1);drawMC();card.querySelector('.mc-l')?.focus();const l=card.querySelector('.bl-list');l&&(l.scrollTop=l.scrollHeight);return}
 if(x==='brm'){const i=+b.dataset.i;MC.items.splice(i,1);if(MC.sel>=MC.items.length)MC.sel=MC.items.length-1;else if(i<MC.sel)MC.sel--;mcSel(MC.sel);drawMC();return}
 if(x==='bcommit'){const its=bReady().map(x=>{const l=(x.l||'').trim(),q=(x.q||'').trim();return {l:l||suggestFor(q).l,t:x.t,q:q||`What does each document say about ${l.toLowerCase()}?`,opts:x.opts,on:true}});if(!its.length){card.querySelector('.mc-l,.mc-ask')?.focus();return}mcCommit(its);return}
 if(x==='tog'){MC.items[+b.dataset.i].on=b.checked;drawMC();return}
 if(x==='edit'){const i=+b.dataset.i;MC.from=MC.man?'man':'ai';MC.held=MC.man?{...MC.cur,opts:(MC.cur.opts||[]).map(o=>({...o}))}:null;MC.edit=i;MC.cur={...MC.items[i],opts:(MC.items[i].opts||[]).map(o=>({...o}))};MC.man=true;drawMC();card.querySelector('.mc-l').focus();return}
 if(x==='man'){MC.edit=-1;MC.man=true;drawMC();card.querySelector('.mc-l').focus();return}
 if(x==='mancancel'){if(MC.edit>-1){MC.edit=-1;MC.man=MC.from==='man';MC.cur=MC.held||{l:'',t:'text',q:'',opts:[]};MC.held=null;drawMC();(card.querySelector('.mc-l')||card.querySelector('.mc-ask'))?.focus();return}MC.man=false;MC.cur={l:'',t:'text',q:'',opts:[]};drawMC();card.querySelector('.mc-ask')?.focus();return}
 if(x==='colsave'){const it=mcCur();if(!it){card.querySelector('.mc-l').focus();return}const c=colBy(MC.colEdit);ED={opts:(it.opts||[]).filter(o=>(o.v||'').trim()).map(o=>({...o})),cur:c.cur||'GBP',dfmt:c.dfmt||'d',k:c.k,l:it.l,t:it.t,q:it.q,dep:c.dep||'',cond:c.cond||'Yes',file:c.file||'',lang:'English (UK)',isNew:false,step:'confirm'};if((it.t==='pick'||it.t==='multi')&&!ED.opts.length)ED.opts=[{v:'Yes',c:'green'},{v:'No',c:'grey'}];ced.innerHTML='';closeMC();runEditor();return}
 if(x==='rm'){MC.items.splice(+b.dataset.i,1);drawMC();return}
 if(x==='manmore'){const it=mcCur();if(!it){card.querySelector('.mc-l').focus();return}MC.items.push(it);MC.cur={l:'',t:'text',q:'',opts:[]};drawMC();card.querySelector('.mc-l').focus();return}
 if(x==='mancommit'){const it=mcCur();const all=MC.items.filter(i=>i.on).concat(it?[it]:[]);if(!all.length){card.querySelector('.mc-l').focus();return}mcCommit(all);return}
 if(x==='manadd'){const it=mcCur();if(!it){card.querySelector('.mc-l').focus();return}if(MC.edit>-1){it.on=MC.items[MC.edit].on;MC.items[MC.edit]=it;MC.edit=-1;MC.man=MC.from==='man';MC.cur=MC.held||{l:'',t:'text',q:'',opts:[]};MC.held=null}else{MC.items.push(it);MC.cur={l:'',t:'text',q:'',opts:[]}}drawMC();(card.querySelector('.mc-l')||card.querySelector('.mc-ask'))?.focus();return}
 if(x==='soloadd'){const it=mcCur();if(!it){card.querySelector('.mc-l').focus();return}mcCommit([it]);return}
 if(x==='write'){if(!(MC.cur.l||'').trim()){MC.cur.l='Auto-renewal';if(MC.cur.t==='text')MC.cur.t='yn'}const l=MC.cur.l.trim();const bk=ACBANK.find(z=>z[0].toLowerCase()===l.toLowerCase())||ACBANK.find(z=>z[3].test(l.toLowerCase()));MC.cur.q=bk?bk[2]:`What does each document say about ${l.toLowerCase()}? Quote the clause and give its number.`;drawMC();const q=card.querySelector('.mc-q2');q.focus();q.setSelectionRange(q.value.length,q.value.length);return}
 if(x==='opadd'){const used=MC.cur.opts.map(o=>o.c);MC.cur.opts.push({v:'',c:OPC.find(c=>!used.includes(c))||'grey'});drawMC();const ins=card.querySelectorAll('.acx-oi');ins[ins.length-1].focus();return}
 if(x==='opx'){MC.cur.opts.splice(+b.dataset.i,1);drawMC();return}
 if(x==='opc'){const old=document.querySelector('.op-cp');if(old){const same=old.__b===b;old.remove();if(same)return}const o=MC.cur.opts[+b.dataset.i];const p=document.createElement('div');p.className='op-cp';p.__b=b;p.setAttribute('role','listbox');p.setAttribute('aria-label','Colour');
  p.innerHTML=OPC.map(c=>`<button type="button" role="option" class="op-c q-${c}${o.c===c?' on':''}" data-c="${c}" aria-label="${c}" aria-selected="${o.c===c}"></button>`).join('');RTM_L.appendChild(p);
  const r=b.getBoundingClientRect();p.style.left=Math.max(8,r.left-8)+'px';p.style.top=(r.bottom+6)+'px';
  p.addEventListener('click',ev=>{const k=ev.target.closest('[data-c]');if(!k)return;o.c=k.dataset.c;b.className='acx-sq q-'+o.c;p.remove();b.focus()});
  setTimeout(()=>{const h=ev=>{if(!ev.target.closest('.op-cp')&&ev.target!==b){p.remove();document.removeEventListener('mousedown',h,true)}};document.addEventListener('mousedown',h,true);const k=ev=>{if(ev.key==='Escape'&&p.isConnected){ev.stopPropagation();p.remove();b.focus();document.removeEventListener('keydown',k,true)}};document.addEventListener('keydown',k,true)},0);
  p.querySelector('.on')?.focus();return}
 if(x==='tm'){const old=document.querySelector('.mc-tm');if(old){old.remove();return}const p=document.createElement('div');p.className='cf2-tm mc-tm';p.setAttribute('role','listbox');p.innerHTML=TORD.map(k=>`<button type="button" role="option" class="${MC.cur.t===k?'cur':''}" data-tv="${k}">${TYPES[k][1]}<span>${tLab(k)}</span>${MC.cur.t===k?ic.check:''}</button>`).join('');RTM_L.appendChild(p);const a=b.getBoundingClientRect();p.style.position='fixed';p.style.width=Math.max(a.width,200)+'px';p.style.left=a.left+'px';let top=a.bottom+6;if(top+p.offsetHeight>innerHeight-12)top=Math.max(12,a.top-p.offsetHeight-6);p.style.top=top+'px';
  p.addEventListener('click',ev=>{const o=ev.target.closest('[data-tv]');if(!o)return;MC.cur.t=o.dataset.tv;if((MC.cur.t==='pick'||MC.cur.t==='multi')&&!MC.cur.opts.length)MC.cur.opts=[{v:'Yes',c:'green'},{v:'No',c:'grey'}];p.remove();drawMC();document.querySelector('.acx .mc-q2')?.focus()});
  p.addEventListener('keydown',ev=>{const bs=[...p.querySelectorAll('button')];const i=bs.indexOf(document.activeElement);if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();bs[(i+(ev.key==='ArrowDown'?1:bs.length-1))%bs.length].focus()}if(ev.key==='Enter'){ev.preventDefault();document.activeElement.click()}if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();p.remove();b.focus()}});
  (p.querySelector('.cur')||p.firstChild).focus();return}
 if(x==='add'){const its=MC.items.filter(i=>i.on);if(!its.length){card.querySelector('.mc-ask').focus();return}mcCommit(its);return}}
function mcInput(e){if(!MC)return;if(e.target.matches('.mc-ask')){MC.q=e.target.value;if(e.target.closest('.bl-ask'))blFit(e.target);return}if(e.target.matches('.mc-l'))MC.cur.l=e.target.value;else if(e.target.matches('.mc-q2'))MC.cur.q=e.target.value;else if(e.target.matches('.acx-oi'))MC.cur.opts[+e.target.dataset.i].v=e.target.value;mcFoot();bFoot()}
function mcFoot(){if(!MC||!MC.man||MC.edit>-1||MC.colEdit)return;const el=document.querySelector('.acx');if(!el)return;const has=!!mcCur(),k=mcN()+(has?1:0);const m=el.querySelector('.mc-more');m&&m.classList.toggle('off',!has);const c=el.querySelector('[data-mc="mancommit"]');if(c){c.classList.toggle('off',!k);c.textContent=k>1?`Add ${k} columns`:'Add column'}}
function mcKey(e){e.stopPropagation();const card=e.currentTarget;
 if(e.key==='Escape'){const bk=card.querySelector('[data-mc="mancancel"]');if(MC.man&&bk){bk.click()}else closeMC();return}
 if(e.key==='Enter'&&e.target.matches('.mc-ask')&&!e.shiftKey){e.preventDefault();mcGen();return}
 if(e.key==='Enter'&&e.target.matches('.acx-oi')){e.preventDefault();card.querySelector('[data-mc="opadd"]').click();return}
 if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();(card.querySelector('[data-mc="bcommit"],[data-mc="add"],[data-mc="colsave"],[data-mc="mancommit"],[data-mc="manadd"],[data-mc="soloadd"]')).click();return}
 if(e.key==='Enter'&&e.target.matches('.mc-l')){e.preventDefault();card.querySelector('.mc-q2').focus()}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&MC&&!e.target.closest('.acx')&&!document.querySelector('.mc-tm'))closeMC()});
document.addEventListener('mousedown',e=>{const tm=document.querySelector('.mc-tm');if(tm&&!e.target.closest('.mc-tm,[data-mc="tm"]'))tm.remove()},true);


document.addEventListener('mouseover',e=>{const sn=e.target.closest&&e.target.closest('.rv-side.pop .sn');if(!sn)return;const p=sn.querySelector('.snp');const card=sn.closest('.rv-side.pop');if(!p||!card)return;const c=card.getBoundingClientRect(),r=sn.getBoundingClientRect();const W=340;let left=c.right+8;if(left+W>innerWidth-12)left=Math.max(12,c.left-W-8);const top=Math.max(12,Math.min(r.top-24,innerHeight-12-(p.offsetHeight||160)));p.style.width=W+'px';p.style.left=left+'px';p.style.top=top+'px';const q=p.getBoundingClientRect();p.style.left=(left-(q.left-left))+'px';p.style.top=(top-(q.top-top))+'px'});
function raRedraw(focusK){setTimeout(raPopSync,0);if(document.querySelector('.dv')&&DV){DV.scroll=false;drawDV()}else if(RVM)drawRVM();redrawTable();if(focusK)requestAnimationFrame(()=>{const f=document.querySelector(`[data-rcf="${focusK}"] .ra-cin`);if(f){f.focus();f.closest('.ra')?.scrollIntoView({block:'nearest'})}})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-rall]');if(a){(window.__raAll=window.__raAll||new Set()).add(a.dataset.rall);raRedraw();return}
 const x=e.target.closest('[data-rcx]');if(x){e.stopPropagation();window.__raT.delete(x.dataset.rcx);window.__raQ=null;raRedraw();return}
 if(e.target.closest('[data-rqx]')){e.stopPropagation();window.__raQ=null;raRedraw(e.target.closest('[data-rcf]').dataset.rcf);return}
 const hl=e.target.closest('[data-rhl]');const b=hl||e.target.closest('[data-rc]');if(!b)return;e.stopPropagation();const k=hl?hl.dataset.rhl:b.dataset.rc;const ck=k.split(':')[1];const T=window.__raT=window.__raT||new Set();
 if(CMS==='pop'){window.__raP=(!hl&&window.__raP===k)?null:k;window.__raPF=1;}else{if(!hl&&T.has(k)){T.delete(k);if(window.__raQ&&window.__raQ.k===k)window.__raQ=null;raRedraw();return}T.add(k);}
 if(document.querySelector('.dv')&&DV){DV.open=ck;DV.k=ck;DV.ed=false;raRedraw(k);return}
 if(RVM){const qi=RVM.q.indexOf(k);if(qi>-1)RVM.i=qi;else{RVM.ex=RVM.ex||new Set();RVM.ex.add(k)}raRedraw(k)}},true);
(function(){const sb=document.createElement('button');sb.className='ra-selb';sb.type='button';sb.innerHTML=raCI()+'<span>Comment</span>';sb.hidden=true;RTM_L.appendChild(sb);let pend=null;
 const hide=()=>{sb.hidden=true;pend=null};
 document.addEventListener('mouseup',e=>{if(e.target===sb||sb.contains(e.target))return;setTimeout(()=>{const sel=getSelection();const t=sel&&String(sel).replace(/\s+/g,' ').trim();if(!t||t.length<3||!sel.rangeCount){hide();return}const n=sel.anchorNode&&(sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement);const host=n&&n.closest('.ra .ra-r,.ra .ra-v.big');const fn=sel.focusNode&&(sel.focusNode.nodeType===1?sel.focusNode:sel.focusNode.parentElement);if(!host||!fn||!host.contains(fn)){hide();return}const btn=host.closest('.ra').querySelector('[data-rc]');if(!btn){hide();return}pend={k:btn.dataset.rc,q:t.slice(0,160)};const r=sel.getRangeAt(0).getBoundingClientRect();sb.hidden=false;const w=sb.offsetWidth;sb.style.left=Math.max(8,Math.min(r.left+r.width/2-w/2,innerWidth-w-8))+'px';sb.style.top=Math.max(8,r.top-sb.offsetHeight-8)+'px'},0)});
 sb.addEventListener('mousedown',e=>e.preventDefault());
 sb.addEventListener('click',()=>{if(!pend)return;const p=pend;hide();getSelection().removeAllRanges();(window.__raT=window.__raT||new Set()).add(p.k);window.__raQ=p;if(CMS==='pop'){window.__raP=p.k;window.__raPF=1}raRedraw(p.k)});
 document.addEventListener('scroll',hide,true);document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
})();
window.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.ra-cs');if(!b)return;const f=b.closest('form');if(!f)return;e.preventDefault();e.stopPropagation();f.requestSubmit()},true);
document.addEventListener('submit',e=>{const f=e.target.closest('[data-rcf]');if(!f)return;e.preventDefault();e.stopPropagation();const t=f.querySelector('.ra-cin').value.trim();if(!t)return;const k=f.dataset.rcf;const o=OVR[k]=OVR[k]||{};const q=window.__raQ&&window.__raQ.k===k?window.__raQ.q:'';(o.cm=o.cm||[]).push(q?[ME,'Just now',t,false,q]:[ME,'Just now',t]);window.__raQ=null;raRedraw(k)},true);
document.addEventListener('keydown',e=>{if(e.target.classList&&e.target.classList.contains('ra-cin')){e.stopPropagation();if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();e.target.form.requestSubmit()}if(e.key==='Escape')e.target.blur()}},true);
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('ra-cin'))e.target.closest('form').classList.toggle('ready',!!e.target.value.trim())});
function rvmAnsH(r,cc,oc,xc,reads,mine){const ex=RVM.ex=RVM.ex||new Set();const curK=key(r,cc);
 const its=COLS.map(c=>{const k=key(r,c),x=cellVal(r,c),o=OVR[k]||{};const cur=k===curK;const open=cur||ex.has(k);const nr=needsRv(o)&&!o.ok;
  const val=x.skip?'<span class="mut">Not run</span>':pillC(c,x.v)?`${pillH(c,x.v)}`:esc(x.v);
  const st=o.ok?`<span class="cp-st ok">${ic.check}Verified</span>`:o.flag?`<span class="cp-st fg">${ic.flag}Flagged</span>`:nr?'<span class="cp-st nr"><i></i>Needs review</span>':'<span class="cp-st">Not verified</span>';
  let h=`<div class="ra${cur?' cur':''}${open?' open':''}" data-rk="${k}"><div class="ra-h" data-rx="${k}"><span class="ra-ic">${TYPES[c.t]?TYPES[c.t][1]:''}</span><span class="ra-l">${esc(c.l)}</span>${nr&&open?'<i class="ra-hd" role="img" aria-label="Needs review" data-tip="Needs review"></i>':''}<span class="sp"></span>${nr&&!open?'<i class="ra-d"></i>':''}${o.ok&&!open?`<i class="ra-ok" aria-label="Verified">${ic.check}</i>`:''}${o.flag&&!open?`<i class="ra-fg" aria-label="Flagged">${ic.flag}</i>`:''}${!open?raCC(k):''}<span class="ra-act">${raCB(k)}<button data-rv="${k}" class="${o.ok?'on ok':''}" aria-label="Verify" data-tip="${o.ok?'Verified':'Verify'}">${P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.5 12.2l2.4 2.3 4.6-4.8"/>')}</button><button data-rf="${k}" class="${o.flag?'on fg':''}" aria-label="Flag" data-tip="${o.flag?'Flagged':'Flag'}">${ic.flag}</button></span><span class="ra-ch">${ic.chev}</span></div>`;
  if(!open)return h+`<div class="ra-v">${val}</div></div>`;
  h+=`<div class="ra-b"><div class="ra-s"><span>Answer</span>${st}</div><div class="ra-v big">${val}</div>`;
  if(cur)h+=`<input type="radio" name="rvmc" value="0" checked hidden>`;
  if(!x.skip&&r.kind==='file')h+=`<div class="ra-s"><span>Reasoning</span></div><p class="ra-r">${raHL(k,reasonTxt(r,c,x,o))}</p>`;
  return h+raCmH(k)+`</div></div>`}).join('');
 const n=COLS.filter(c=>!cellVal(r,c).skip).length;const st={ok:0,fl:0,nr:0};COLS.forEach(c=>{const o=OVR[key(r,c)]||{};if(o.flag)st.fl++;else if(o.ok)st.ok++;else if(needsRv(o))st.nr++});
 return `<aside class="rvm-s ra-p"><div class="ra-top"><b>Answers</b><em>${n}</em><span class="sp"></span><button class="dv-asb" data-m="asg" data-id="${r.id}" aria-haspopup="menu" aria-label="${ASG[r.id]?'Assigned to '+esc(ASG[r.id]):'Assign'}" data-tip="${ASG[r.id]?'Assigned to '+esc(ASG[r.id]):'Assign'}">${ASG[r.id]?`<span class="ini2">${RTM_INI2(ASG[r.id])}</span>`:P('<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.2 2"/><circle cx="12" cy="10" r="2.6"/><path d="M7.6 17.2c1-1.9 2.6-2.9 4.4-2.9s3.4 1 4.4 2.9"/>')}${P('<path d="m7 10 5 5 5-5"/>')}</button><button class="rv-btn bd" data-m="vall">${P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.5 12.2l2.4 2.3 4.6-4.8"/>')}Verify all</button></div><div class="ra-l0">${its}</div><div class="ra-sum"><span><i class="d ok"></i>${st.ok} verified</span><span><i class="d fg"></i>${st.fl} flagged</span><span><i class="d nr"></i>${st.nr} need review</span></div></aside>`}
function raGlide(st0){const l=document.querySelector('.rvm .ra-l0');if(!l)return;l.scrollTop=st0;requestAnimationFrame(()=>{const c=l.querySelector('.ra.cur');if(!c)return;const top=l.scrollTop+c.getBoundingClientRect().top-l.getBoundingClientRect().top;l.scrollTo({top:Math.max(0,top),behavior:'smooth'})})}
function rvmAct(m){if(!RVM)return;if(!RVM.q.length&&m!=='exit')return;const k=RVM.q[RVM.i];
 if(m==='exit'){RVM=null;drawRVM();redrawTable();return}
 if(m==='chat'){const nm=F[k.split(':')[0]]?F[k.split(':')[0]].n:'';RVM=null;drawRVM();redrawTable();askDoc(nm);return}
 if(m==='zin'||m==='zout'){RVM.z=Math.max(60,Math.min(160,(RVM.z||100)+(m==='zin'?10:-10)));const a=document.querySelector('.rvm .rq-paper');if(a)a.style.zoom=RVM.z/100;const sp=document.querySelector('.rvm-zm span');if(sp)sp.textContent=RVM.z+'%';return}
 if(m==='dl'){const r0=rowBy(k.split(':')[0]);rvmToast('Downloaded '+fxn(F[r0.id]));return}
 if(m==='full'){RVM.full=!RVM.full;drawRVM();return}
 if(m==='jump'){const jm=document.querySelector('.rvm .ra-jm');if(jm)jm.hidden=!jm.hidden;return}
 if(m==='lsort'){RVM.sort=RVM.sort==='az'?'rv':'az';drawRVM();return}
 if(m==='lsrch'){RVM.srch=!RVM.srch;if(!RVM.srch)RVM.fq='';drawRVM();if(RVM.srch)setTimeout(()=>document.querySelector('.rvm-lsi')?.focus(),0);return}
 if(m==='ladd'){RVM=null;drawRVM();redrawTable();setTimeout(()=>document.querySelector('#rv [data-a="afm"]')?.click(),50);return}
 if(m==='vall'){const rid=k.split(':')[0];const r=rowBy(rid);COLS.forEach(c=>{const kk=key(r,c);if(cellVal(r,c).skip)return;const o=OVR[kk]=OVR[kk]||{};if(!o.ok){o.ok='Roger Bennett, just now';o.flag=false;hpush(kk,['Roger Bennett','verified in review','Just now',null])}const qi=RVM.q.indexOf(kk);if(qi>-1){RVM.q.splice(qi,1);RVM.done++}});if(RVM.i>=RVM.q.length)RVM.i=0;rvToast('Verified every answer in this document');drawRVM();redrawTable();return}
 if(m==='prev'){RVM.i=(RVM.i-1+RVM.q.length)%RVM.q.length;drawRVM();return}
 if(m==='next'||m==='skip'){RVM.i=(RVM.i+1)%RVM.q.length;drawRVM();return}
 const o=OVR[k];
 if(m==='flag'){o.flag=true;o.ok=null;hpush(k,['Roger Bennett','flagged in review','Just now',null])}
 if(m==='ok'){const el=document.querySelector('.rvm');const sel=el.querySelector('input[name="rvmc"]:checked').value;
  if(sel==='own'){const v=el.querySelector('.own').value.trim();if(!v){el.querySelector('.own').focus();return}o.val=v;hpush(k,['Roger Bennett','edited the answer in review','Just now',v])}
  else if(sel!=='0'){const a=o.alts[+sel-1];o.val=a[0];hpush(k,['Roger Bennett','chose the other reading','Just now',a[0]])}
  o.ok='Roger Bennett, just now';o.flag=false;hpush(k,['Roger Bennett','verified in review','Just now',null])}
 RVM.prevQ={k,i:RVM.i};RVM.done++;RVM.q.splice(RVM.i,1);if(RVM.i>=RVM.q.length)RVM.i=0;{const st0=(document.querySelector('.rvm .ra-l0')||{}).scrollTop||0;drawRVM();raGlide(st0)}redrawTable();if(RVM&&RVM.q.length)rvmToast(m==='ok'?'Verified':'Flagged',m==='ok'?k:null)}
document.addEventListener('click',e=>{const el=e.target.closest('.rvm')||(!e.target.isConnected&&RVM?document.querySelector('.rvm'):null);if(!el)return;
 const un=e.target.closest('[data-undo]');if(un&&RVM){const kk=un.dataset.undo;const o=OVR[kk]||{};o.ok=null;if(RVM.prevQ&&RVM.prevQ.k===kk&&!RVM.q.includes(kk)){RVM.q.splice(RVM.prevQ.i,0,kk);RVM.i=RVM.prevQ.i;RVM.done=Math.max(0,RVM.done-1)}hpush(kk,['Roger Bennett','removed the verification','Just now',null]);document.querySelector('.rvm-toast')?.classList.remove('on');drawRVM();redrawTable();return}
 const jk=e.target.closest('[data-jk]');if(jk&&RVM){const kk=jk.dataset.jk;const qi=RVM.q.indexOf(kk);if(qi>-1)RVM.i=qi;else{RVM.ex=RVM.ex||new Set();RVM.ex.add(kk)}drawRVM();requestAnimationFrame(()=>document.querySelector(`.rvm [data-rk="${kk}"]`)?.scrollIntoView({block:'nearest'}));return}
 const rv=e.target.closest('[data-rv],[data-rf]');if(rv&&RVM){const kk=rv.dataset.rv||rv.dataset.rf;const o=OVR[kk]=OVR[kk]||{};if(rv.dataset.rv){o.ok=o.ok?null:'Roger Bennett, just now';if(o.ok)o.flag=false;hpush(kk,['Roger Bennett',o.ok?'verified in review':'removed the verification','Just now',null])}else{o.flag=!o.flag;if(o.flag)o.ok=null}const qi=RVM.q.indexOf(kk);if(qi>-1&&(o.ok||o.flag)){RVM.prevQ={k:kk,i:qi};RVM.q.splice(qi,1);RVM.done++;if(RVM.i>=RVM.q.length)RVM.i=0}const st0=(document.querySelector('.rvm .ra-l0')||{}).scrollTop||0;drawRVM();raGlide(st0);redrawTable();if(rv.dataset.rv&&o.ok)rvmToast('Verified',kk);else if(o.flag)rvmToast('Flagged');return}
 const rx=e.target.closest('[data-rx]');if(rx&&RVM){const kk=rx.dataset.rx;const qi=RVM.q.indexOf(kk);const curK=RVM.q[RVM.i];if(qi>-1&&kk!==curK){RVM.i=qi}else if(kk!==curK){RVM.ex=RVM.ex||new Set();RVM.ex.has(kk)?RVM.ex.delete(kk):RVM.ex.add(kk)}drawRVM();return}
 const b=e.target.closest('[data-m]');if(b){rvmAct(b.dataset.m);return}const jd=e.target.closest('[data-jd]');if(jd){const i=RVM.q.findIndex(q=>q.startsWith(jd.dataset.jd+':'));if(i>-1){RVM.i=i;drawRVM()}else{openDV&&(RVM=null,drawRVM(),openDV(jd.dataset.jd,null))}return}const jq=e.target.closest('[data-jq]');if(jq){RVM.i=RVM.q.indexOf(jq.dataset.jq);drawRVM();return}
 const l=e.target.closest('.rvm-ch label');if(l){el.querySelectorAll('.rvm-ch label').forEach(x=>x.classList.toggle('on',x===l));if(e.target.classList.contains('own'))l.querySelector('input[type=radio]').checked=true}});
document.addEventListener('keydown',e=>{if(!RVM||!document.querySelector('.rvm'))return;const t=e.target;const typing=t.classList&&t.classList.contains('own');
 if(!typing&&t.closest&&t.closest('input,textarea,[contenteditable="true"]'))return;
 if(e.key==='Escape'){rvmAct('exit');return}if(typing&&e.key!=='Enter')return;if(e.key==='ArrowRight')rvmAct('next');if(e.key==='ArrowLeft')rvmAct('prev');if(e.key==='Enter'){e.preventDefault();rvmAct('ok')}},true);
function cellPanel(k){
 const [rid,ck]=k.split(':');const r=rowBy(rid),c=colBy(ck);if(!r||!c)return '';
 const x=cellVal(r,c),o=OVR[k]||{};const tone=c.t==='cls'&&TONE[x.v]&&!PILL[x.v]?TONE[x.v]:null;
 const title=r.kind==='group'?r.name:F[r.id].n;
 const q=esc(c.q.replace(/@(\w+)/g,(m,kk)=>kk==='file'?(c.file||'the reference file'):colBy(kk)?colBy(kk).l:m));
 let h=`<div class="sh"><div class="shh"><small>${esc(title)}</small><b data-tip="${q}">${esc(c.l)}</b></div><span class="sp"></span><button class="x" data-a="close" aria-label="Close">${ic.x}</button></div><div class="sb">`;
 if(x.skip)return h+`<p class="ans" style="color:var(--ink-3)">Not run</p><p class="meta">Runs only when ${esc(colBy(c.dep).l)} is ${esc(c.cond)}. Here it is ${esc(cellVal(r,colBy(c.dep)).v)}.</p></div>`;
 h+=`<p class="ans">${tone?`<i class="fl x${tone}"></i>`:''}${esc(x.v)}</p>`;
 const st=o.ok?`<span class="okt">${ic.check}Verified by ${esc(o.ok.split(',')[0])}</span>`:o.flag?`<span class="fgt">${ic.flag}Flagged</span>`:needsRv(o)?`<span class="nrt">Needs review</span>`:'<span>Not verified</span>';
 h+=`<p class="meta">${st}${x.ed?'<i>·</i><span>Changed</span>':''}${x.s?`<i>·</i><span>${esc(x.s)}</span>`:''}</p>`;
 if(o.editing)h+=`<form class="ced2" data-edf><input value="${esc(x.v)}" aria-label="Answer"><div><button type="button" class="rv-btn" data-a="edcancel">Cancel</button><button class="rv-btn dark">Save</button></div></form>`;
 if(needsRv(o))h+=`<div class="nrbox"><p>${ic.nr}<span>${esc(o.nr)}</span></p>${o.alts?`<div class="nrch">${[[x.v,'Clavia’s answer']].concat(o.alts.map(a=>[a[0],a[1]])).map((a,i)=>`<button data-a="pick" data-i="${i}"><b>${esc(a[0])}</b><small>${esc(a[1])}</small></button>`).join('')}</div>`:''}<button class="lnk2" data-a="rvm1">Open in review mode</button></div>`;
 if(o.alt)h+=`<div class="altbox"><h6>New reading from a re-run</h6><p class="alv">${esc(o.alt.v)}</p><p class="aw">${esc(o.alt.why)}</p><blockquote class="srcq">${o.alt.q}</blockquote><p class="as">${esc(o.alt.src)}</p><div class="ab"><button class="rv-btn dark" data-a="altuse">Use new reading</button><button class="rv-btn" data-a="altkeep">Keep verified answer</button></div></div>`;
 if(c.dep||c.file)h+=`<p class="ctxl">${c.dep?`${ic.cond}Ran because ${esc(colBy(c.dep).l)} is ${esc(cellVal(r,colBy(c.dep)).v)}`:''}${c.dep&&c.file?'<br>':''}${c.file?`${ic.clip}Compared with ${esc(c.file)}`:''}</p>`;
 if(r.kind==='group'){
  h+=`<div class="blk"><h6>Across ${r.files.length} files</h6><ul class="tl">`+r.files.map((f,i)=>{const v=V[f][c.k]||['—'];const same=/^No change|^No DPA|^Per |^Follows/.test(v[0]);const last=r.files.length-1-[...r.files].reverse().findIndex(g=>{const w=V[g][c.k];return w&&!/^No change|^No DPA|^Per |^Follows/.test(w[0])});
    return `<li class="${i===last?'now':''}${same?' same':''}"><i class="d"></i><div><b>${esc(F[f].n.replace(/\.(pdf|docx)$/,''))}</b><span>${esc(v[0])}</span></div></li>`}).join('')+`</ul></div>`;
 }
 const src=srcFor(r,c);
 if(src.length&&r.kind==='file'){const s0=src[0],m0=s0[1].match(/p\. (\d+), §(.+)/);const snp=`<span class="sn" tabindex="0">1<span class="snp sn2"><span class="snh"><span class="snf"><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M4 1h11l6 6v18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Z" fill="#d2503c"/><path d="M15 1v4.5A1.5 1.5 0 0 0 16.5 7H21" fill="#f19a8a"/><path d="M6 18.5c1.6-3.6 3.2-5.6 4.4-5.6 1.6 0 .6 4.4 2 4.4 1 0 1.6-2 2.6-2 .8 0 1.2.8 2 .8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg></span><span class="snt"><b>${esc(F[r.id].n)}</b><small>Page ${m0?m0[1]:''} · clause ${m0?esc(m0[2]):''}</small></span><span class="sno" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 5.5H18.5V10.5M18.5 5.5 11 13M16.5 13.5v4a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 17.5V9a1.5 1.5 0 0 1 1.5-1.5h4"/></svg></span></span><span class="snq"><em>${m0?esc(m0[2]):''}</em>${s0[2]}</span></span></span>`;
  h+=`<div class="blk rsn"><h6>Reasoning</h6><p>${reasonTxt(r,c,x,o)}${snp}</p></div>`}
 if(src.length)h+=src.map(sx=>{const m=sx[1].match(/p\. (\d+), §(.+)/);return `<div class="blk"><h6>Source</h6><blockquote class="srcq">${sx[2]}</blockquote><button class="srcm" data-a="opendoc">${m?`§${esc(m[2])} · p. ${m[1]}`:esc(sx[1])}${r.kind==='group'?` · ${esc(F[sx[0]].n.replace(/\.(pdf|docx)$/,''))}`:''}${ic.open}</button></div>`}).join('');
 else h+=`<div class="blk"><h6>Source</h6><p class="meta">No clause on this in the document.</p></div>`;
 const cms=o.cm||[];
 h+=`<div class="blk cms"><h6>Comments${cms.length?`<span>${cms.length}</span>`:''}</h6>${cms.map(m=>`<div class="cmt"><span class="ini">${ini(m[0])}</span><div><p><b>${esc(m[0])}</b><time>${esc(m[1])}</time></p><span>${esc(m[2])}</span></div></div>`).join('')}<form class="cbox" data-cform><textarea rows="1" placeholder="${cms.length?'Reply':'Add a comment'}"></textarea><button type="submit" class="send" aria-label="Post comment">${ic.send}</button></form></div>`;
 const hs=histOf(r,c);h+=`<details class="othd hsd"${o.hopen?' open':''}><summary>History<span>${hs.length}</span>${ic.chev}</summary><ul class="hs">${hs.map((e,i)=>`<li><span class="ini${e[0]==='Clavia'?' cl':''}">${e[0]==='Clavia'?P('<path d="M19 4c-7 1-11 5-12.5 11L5 20l1.2-.6c.8-2.4 1.6-4 2.6-5.2 3.4.4 7.2-1.6 8.7-5.4l-3 .4 3.6-2.4C18.6 6 18.9 5 19 4Z" fill="currentColor" stroke="none"/>'):ini(e[0])}</span><div><p><b>${esc(e[0])}</b> ${esc(e[1])}<time>${esc(e[2])}</time></p>${e[3]!=null?`<span class="hv">${esc(e[3])}${i>0&&e[3]!==x.v?`<button data-a="restore" data-v="${esc(e[3])}">Restore</button>`:''}</span>`:''}</div></li>`).join('')}</ul></details>`;
 if(r.kind==='file'){const others=COLS.filter(cc=>cc.k!==c.k);h+=`<details class="othd"><summary>Other answers in this document<span>${others.length}</span>${ic.chev}</summary><div class="oth">${others.map(cc=>{const y=cellVal(r,cc),oo=OVR[key(r,cc)]||{};return `<button data-a="goc" data-k="${key(r,cc)}"><span>${esc(cc.l)}</span><b class="${y.mut||y.skip?'mut':''}">${esc(y.skip?'Not run':y.v)}</b>${oo.ok?`<i class="ok">${ic.check}</i>`:oo.flag?`<i class="fg">${ic.flag}</i>`:'<i></i>'}</button>`}).join('')}</div></details>`}
 h+=`</div><div class="sfoot"><button class="fb${o.ok?' on ok':''}" data-a="verify">${ic.check}${o.ok?'Verified':'Verify'}</button><button class="fb${o.flag?' on fg':''}" data-a="flag">${ic.flag}${o.flag?'Flagged':'Flag'}</button><button class="fb" data-a="edit">${ic.edit}Edit</button><span class="sp"></span><button class="fi" data-a="rerun" aria-label="Run again" data-tip="Run again">${ic.redo}</button></div>`;
 return h;
}
function whyText(r,c,x){
 if(r.kind==='group'&&isWholeFolder(r))return `Read all ${r.files.length} files in date order. Later documents override earlier ones where they change the same clause, so the answer reflects the terms in force today.`;
 if(c.file)return `Each relevant clause in this document was checked against the matching section of the reference file. Anything weaker for us than the reference is marked as a deviation.`;
 if(x.mut)return `The document does not deal with this point itself, so nothing was extracted.`;
 return `Taken from the clause cited below. No later document in this table changes it.`;
}
function groupPanel(id){
 const r=rowBy(id);if(!r)return '';const fo=folderOf(r);const s=isWholeFolder(r)&&SUMS[fo]?SUMS[fo]:[['Read as one document','Answers in each column take every file in this group into account, latest first.']];
 return `<div class="sh"><div style="min-width:0;display:flex;flex-direction:column"><b>${esc(r.name)}</b><small>${r.files.length} files analysed as one</small></div><span class="sp"></span><button class="x" data-a="close" aria-label="Close">${ic.x}</button></div><div class="sb"><h6 style="margin-top:8px">What changes across these files</h6><ul class="gsum">${s.map(x=>`<li><b>${esc(x[0])}</b><span>${esc(x[1])}</span></li>`).join('')}</ul><h6>Files, oldest first</h6><div class="files">${r.files.map(f=>`<div>${doc}${esc(F[f].n)}<em>${esc(F[f].d)}</em></div>`).join('')}</div></div><div class="sfoot"><button class="rv-btn" data-a="ungroupOne" data-id="${r.id}">${ic.split}Split into files</button><span class="sp"></span><button class="rv-btn" data-a="askGroup" data-id="${r.id}">${ic.chat}Ask about this group</button></div>`;
}
let ASK=[];
function askPanel(){
 const empty=!ASK.length;
 return `<div class="sh"><b>Ask this table</b><span class="sp"></span><button class="x" data-a="close" aria-label="Close">${ic.x}</button></div><div class="sb">${empty?`<div class="rv-empty"><h4>Ask across every row</h4><p>Answers come from the table’s cells and link back to them.</p><div class="chips">${(SET==='nw'?['Which contracts need consent on a change of control?','Which notice deadlines are coming up?','Where can we exit without cause?']:['Which contracts need consent to assign?','What expires in the next six months?','Where do we deviate from our DPA standard?']).map(q=>`<button data-a="q" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`:ASK.map(m=>m.r==='u'?`<div class="rq u">${esc(m.t)}</div>`:m.pend?`<div class="rq a"><div class="think"><span class="qslot"></span><span class="shim" style="font-size:13px">Reading the table…</span></div></div>`:`<div class="rq a">${m.h}</div>`).join('')}</div><div class="rv-ask"><form><textarea rows="1" placeholder="Ask about this table…"></textarea><button type="submit" aria-label="Send">${ic.send}</button></form></div>`;
}

const isCellK=v=>!!v&&v!=='ask'&&v!=='rules'&&!v.startsWith('g:')&&!v.startsWith('cm:');
function cellPop(k){
 const [rid,ck]=k.split(':');const r=rowBy(rid),c=colBy(ck);if(!r||!c)return '';
 const x=cellVal(r,c),o=OVR[k]||{};const CI=d=>P(`<path d="${d}"/>`);
 const q=esc(c.q.replace(/@(\w+)/g,(m,kk)=>kk==='file'?(c.file||'the reference file'):colBy(kk)?colBy(kk).l:m));
 let h=`<div class="cp-h"><span class="cp-ti">${TYPES[c.t]?TYPES[c.t][1]:''}</span><b data-tip="${q}">${esc(c.l)}</b>${!o.ok&&!o.flag&&(needsRv(o)||o.alt)?`<i class="cp-hd" role="img" aria-label="${o.alt?'New reading':'Needs review'}" data-tip="${o.alt?'New reading':'Needs review'}"></i>`:''}<span class="sp"></span>`;
 if(!x.skip)h+=`<button class="ci${o.ok?' on ok':''}" data-a="verify" aria-label="${o.ok?'Unverify':'Verify'}" data-tip="${o.ok?'Verified':'Verify'}">${CI('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.5 12.2l2.4 2.3 4.6-4.8')}</button><button class="ci${o.flag?' on fg':''}" data-a="flag" aria-label="${o.flag?'Unflag':'Flag'}" data-tip="${o.flag?'Flagged':'Flag'}">${ic.flag}</button><button class="ci${o.hopen?' on':''}" data-a="hist" aria-label="History" data-tip="History">${CI('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 2')}</button><button class="ci" data-a="rerun" aria-label="Run again" data-tip="Run again">${ic.redo}</button>`;
 h+=`<button class="ci x" data-a="close" aria-label="Close">${ic.x}</button></div><div class="sb">`;
 if(x.skip)return h+`<p class="cp-v mut">Not run</p><p class="cp-r">Runs only when ${esc(colBy(c.dep).l)} is ${esc(c.cond)}. Here it is ${esc(cellVal(r,colBy(c.dep)).v)}.</p></div>`;
 const st=o.ok?`<span class="cp-st ok">${ic.check}Verified by ${esc(String(o.ok).split(',')[0])}</span>`:o.flag?`<span class="cp-st fg">${ic.flag}Flagged</span>`:(needsRv(o)||o.alt)?`<span class="cp-st nr"><i></i>${o.alt?'New reading':'Needs review'}</span>`:'';
 h+=`<div class="cp-l"><span>Answer</span><span class="sp"></span>${r.kind==='file'&&!o.editing?`<button class="ci sm" data-a="edit" aria-label="Edit answer" data-tip="Edit">${ic.edit}</button>`:''}</div>`;
 if(o.editing)h+=`<form class="ced2 cp-ed" data-edf><textarea rows="1" aria-label="Answer">${esc(x.v)}</textarea><div><button type="button" class="rv-btn" data-a="edcancel">Cancel</button><button class="rv-btn dark">Save</button></div></form>`;
 else h+=`<p class="cp-v${x.mut?' mut':''}${String(x.v).length>40?' long':''}">${pillC(c,x.v)?`${pillH(c,x.v)}`:esc(x.v)}</p>`;

 if(o.alt)h+=`<div class="altbox"><h6>New reading from a re-run</h6><p class="alv">${esc(o.alt.v)}</p><p class="aw">${esc(o.alt.why)}</p><div class="ab"><button class="rv-btn dark" data-a="altuse">Use new reading</button><button class="rv-btn" data-a="altkeep">Keep verified answer</button></div></div>`;
 const src=srcFor(r,c);
 if(src.length&&r.kind==='file'){const s0=src[0],m0=s0[1].match(/p\. (\d+), §(.+)/);
  h+=`<div class="cp-l"><span>Reasoning</span></div><p class="cp-r rsn">${reasonTxt(r,c,x,o).replace(/<button class="sn"[^>]*>\d+<\/button>/g,'')}<span class="sn" tabindex="0" data-a="opendoc" role="button" aria-label="Open the source">1<span class="snp sn2"><span class="snh"><span class="snf"><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M4 1h11l6 6v18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Z" fill="#d2503c"/><path d="M15 1v4.5A1.5 1.5 0 0 0 16.5 7H21" fill="#f19a8a"/><path d="M6 18.5c1.6-3.6 3.2-5.6 4.4-5.6 1.6 0 .6 4.4 2 4.4 1 0 1.6-2 2.6-2 .8 0 1.2.8 2 .8" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/></svg></span><span class="snt"><b>${esc(F[r.id].n)}</b><small>Page ${m0?m0[1]:''} · clause ${m0?esc(m0[2]):''}</small></span><span class="sno" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 5.5H18.5V10.5M18.5 5.5 11 13M16.5 13.5v4a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 17.5V9a1.5 1.5 0 0 1 1.5-1.5h4"/></svg></span></span><span class="snq"><em>${m0?esc(m0[2]):''}</em>${s0[2]}</span></span></span></p>`}
 else if(r.kind==='group')h+=`<div class="cp-l"><span>Across ${r.files.length} files</span></div><p class="cp-r">${r.files.map(f=>esc((V[f][c.k]||['—'])[0])).join(' → ')}</p>`;
 if(o.hopen){const hs=histOf(r,c);h+=`<details class="othd hsd" open><summary>History<span>${hs.length}</span></summary><ul class="hs">${hs.map((e,i)=>`<li><span class="ini${e[0]==='Clavia'?' cl':''}">${e[0]==='Clavia'?P('<path d="M19 4c-7 1-11 5-12.5 11L5 20l1.2-.6c.8-2.4 1.6-4 2.6-5.2 3.4.4 7.2-1.6 8.7-5.4l-3 .4 3.6-2.4C18.6 6 18.9 5 19 4Z" fill="currentColor" stroke="none"/>'):ini(e[0])}</span><div><p><b>${esc(e[0])}</b> ${esc(e[1])}<time>${esc(e[2])}</time></p>${e[3]!=null?`<span class="hv">${esc(e[3])}${i>0&&e[3]!==x.v?`<button data-a="restore" data-v="${esc(e[3])}">Restore</button>`:''}</span>`:''}</div></li>`).join('')}</ul></details>`}
 const cms=o.cm||[];const shown=o.allcm?cms:cms.slice(-1);
 if(cms.length)h+=`<div class="cp-l"><span>${'Comments'}</span><span class="sp"></span>${cms.length>1?`<button class="cp-lk" data-a="allcm">${o.allcm?'Show less':`View comments (${cms.length})`}</button>`:''}</div>${shown.map(m=>`<div class="cmt"><span class="ini">${ini(m[0])}</span><div><p><b>${m[0]===ME?'You':esc(m[0])}</b><time>${esc(m[1])}</time></p><span>${esc(m[2])}</span></div></div>`).join('')}`;
 h+=`</div><form class="cbox" data-cform><textarea rows="1" placeholder="Add a comment"></textarea><button type="submit" class="send" aria-label="Post comment">${P('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button></form>`;
 return h}
window.addEventListener('resize',()=>placePop());document.addEventListener('scroll',()=>placePop(),true);
document.addEventListener('pointerdown',e=>{if(!isCellK(side)||!root.isConnected)return;const t=e.target;if(t.closest('.rv-side')||t.closest('[data-cell]')||t.closest('.fg-p,.fg-btn,.menu,[data-rm],.rvm'))return;openSide(null)});

let CMT='cm',CMF='all';
function cmPanel(k){const [rid,ck]=k.split(':');const r=rowBy(rid),c=colBy(ck);if(!r||!c)return '';const x=cellVal(r,c),o=OVR[k]||{};const cms=(o.cm||[]).map((m,i)=>({m,i}));
 const open=cms.filter(z=>!z.m[3]),res=cms.filter(z=>z.m[3]);const list=cms;const hs=histOf(r,c);
 const st=o.ok?`<span class="cp-st ok">${ic.check}Verified</span>`:o.flag?`<span class="cp-st fg">${ic.flag}Flagged</span>`:(needsRv(o)||o.alt)?'<span class="cp-st nr"><i></i>Needs review</span>':'';
 const val=pillC(c,x.v)?`${pillH(c,x.v)}`:esc(x.v);
 const stt=!o.ok&&!o.flag&&(needsRv(o)||o.alt)?['nr','Needs review']:null;
 let h=`<div class="cm-h"><div class="cm-t"><small>${esc(r.kind==='group'?r.name:F[r.id].n)}${stt?`<span class="cm-st ${stt[0]}"><i></i>${stt[1]}</span>`:''}</small><b>${esc(c.l)}</b><div class="cm-v${String(x.v).length>40?' long':''}">${val}</div></div><button class="ci x" data-a="close" aria-label="Close">${ic.x}</button></div>
 <div class="cm-tabs"><button class="${CMT==='cm'?'on':''}" data-a="cmtab" data-t="cm">Comments<em>${cms.length}</em></button><button class="${CMT==='hs'?'on':''}" data-a="cmtab" data-t="hs">History<em>${hs.length}</em></button></div>`;
 if(CMT==='hs'){const ev=hs.map((e,i)=>({e,i}));if(ev.length>1&&/Nov|Oct|Dec/.test(ev[0].e[2])&&parseInt(ev[0].e[2])<parseInt(ev[ev.length-1].e[2]))ev.reverse();const grp=[];ev.forEach(z=>{const d=/^Just now|^Today|:/.test(z.e[2])?'Today':String(z.e[2]).split(',')[0];const g=grp[grp.length-1];if(g&&g.d===d)g.it.push(z);else grp.push({d,it:[z]})});
  return h+`<div class="cm-list act">${grp.map(g=>`<div class="act-g"><div class="act-d">${esc(g.d)}</div>${g.it.map(({e,i})=>`<div class="act-i"><span class="ini${e[0]==='Clavia'?' cl':''}">${e[0]==='Clavia'?P('<path d="M19 4c-7 1-11 5-12.5 11L5 20l1.2-.6c.8-2.4 1.6-4 2.6-5.2 3.4.4 7.2-1.6 8.7-5.4l-3 .4 3.6-2.4C18.6 6 18.9 5 19 4Z" fill="currentColor" stroke="none"/>'):ini(e[0])}</span><div class="act-b"><p><b>${e[0]===ME?'You':esc(e[0])}</b> <span>${esc(e[1])}</span>${/,|:|Just/.test(e[2])?`<time>${esc(String(e[2]).replace(/^.*?, /,''))}</time>`:''}</p>${e[3]!=null?`<p class="act-v">${esc(e[3])}${i>0&&e[3]!==x.v?`<button data-a="restore" data-v="${esc(e[3])}">Restore</button>`:''}</p>`:''}</div></div>`).join('')}</div>`).join('')}</div>`}
 h+=`<div class="cm-list">`;
 h+=list.length?list.map(({m,i})=>`<div class="cm-i${m[3]?' res':''}"><span class="ini">${ini(m[0])}</span><div class="cm-b"><p class="cm-n"><b>${m[0]===ME?'You':esc(m[0])}</b><time>${esc(m[1])}</time>${m[3]?`<span class="cm-rs">${ic.check}Resolved</span>`:''}<span class="sp"></span><span class="cm-a"><button class="ci sm" data-a="cmrep" data-n="${esc(m[0].split(' ')[0])}" aria-label="Reply" data-tip="Reply">${P('<path d="M10 8 5 12.5l5 4.5M5.5 12.5H14a5 5 0 0 1 5 5v1"/>')}</button><button class="ci sm" data-a="cmres" data-i="${i}" aria-label="${m[3]?'Reopen':'Resolve'}" data-tip="${m[3]?'Reopen':'Resolve'}">${m[3]?P('<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/>'):P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.5 12.2l2.4 2.3 4.6-4.8"/>')}</button></span></p><p class="cm-x">${esc(m[2]).replace(/@(\w+)/g,'<span class="cm-at">@$1</span>')}</p></div></div>`).join(''):`<div class="cm-empty">${CMF==='res'?'No resolved comments yet.':CMF==='open'?'Nothing open. Every comment here is resolved.':'No comments yet. Start the thread below.'}</div>`;
 return h+`</div><form class="cbox cm-cb" data-cform><textarea rows="1" placeholder="Add a comment"></textarea><button type="button" class="ci sm cm-mt" data-a="cmrep" data-n="" aria-label="Mention someone" data-tip="Mention">${P('<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8"/>')}</button><button type="submit" class="send" aria-label="Post comment">${P('<path d="M12 19V5M6 11l6-6 6 6"/>')}</button></form>`}
function placePop(){const s=root.querySelector('.rv-side.pop');if(!s||!isCellK(side))return;const el=root.querySelector(`[data-cell="${side}"]`);if(!el){openSide(null);return}
 const r=el.getBoundingClientRect(),W=Math.min(340,innerWidth-24);s.style.width=W+'px';
 let left=Math.max(12,Math.min(r.left,innerWidth-W-12));const H=s.offsetHeight;let top=r.bottom+6;
 if(top+H>innerHeight-12){top=r.top-H-6>=12?r.top-H-6:Math.max(12,innerHeight-12-H)}
 const op=s.offsetParent&&s.offsetParent!==document.body?s.offsetParent.getBoundingClientRect():{left:0,top:0};s.style.left=(left-op.left)+'px';s.style.top=(top-op.top)+'px';
 const sc=root.querySelector('.rt')?.closest('.rv-wrap,.rv-tw,.rv-scroll')||null;
 const vis=r.bottom>60&&r.top<innerHeight-20;s.style.visibility=vis?'':'hidden'}
function paintSide(){
 const s=root.querySelector('.rv-side');if(!s)return;
 const pc=isCellK(side);s.classList.toggle('on',!!side&&!pc);s.classList.toggle('pop',pc);s.classList.toggle('asking',side==='ask');
 if(!pc){s.style.left='';s.style.top='';s.style.width='';s.style.visibility=''}
 if(!side){root.querySelector('[data-a="ask"]')?.classList.remove('on');return}
 s.classList.toggle('cmp',side.startsWith('cm:'));s.innerHTML=side==='rules'?rulesH():side==='ask'?askPanel():side.startsWith('g:')?groupPanel(side.slice(2)):side.startsWith('cm:')?cmPanel(side.slice(3)):cellPop(side);if(side.startsWith('cm:')){const ta=s.querySelector('.cbox textarea'),sb=s.querySelector('.cbox .send');if(ta){ta.addEventListener('input',()=>{sb.classList.toggle('ready',!!ta.value.trim());ta.style.height='auto';ta.style.height=Math.min(140,ta.scrollHeight)+'px'})}const l=s.querySelector('.cm-list');if(l&&s.dataset.bottom)l.scrollTop=l.scrollHeight;delete s.dataset.bottom}
 if(pc){placePop();const ta=s.querySelector('.cbox textarea');if(ta){const sb=s.querySelector('.cbox .send');const up=()=>{sb.classList.toggle('ready',!!ta.value.trim())};ta.addEventListener('input',up)}}
 if(side==='ask'){const q=s.querySelector('.qslot');if(q&&window.quillEl)q.replaceWith(quillEl('work',{tone:'paper'}));const sb=s.querySelector('.sb');sb.scrollTop=sb.scrollHeight;
   const ta=s.querySelector('textarea'),btn=s.querySelector('.rv-ask button');ta.addEventListener('input',()=>{btn.classList.toggle('ready',!!ta.value.trim());ta.style.height='28px';ta.style.height=Math.min(120,ta.scrollHeight)+'px'});
   ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();s.querySelector('form').requestSubmit()}});
   s.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const t=ta.value.trim();if(t)ask(t)});}
 root.querySelector('[data-a="ask"]').classList.toggle('on',side==='ask');
}
function openSide(v){side=v;active=v&&!v.startsWith('g:')&&v!=='ask'?v:null;root.querySelectorAll('.c.cell.act').forEach(c=>c.classList.remove('act'));if(active){const el=root.querySelector(`[data-cell="${active}"]`);el&&el.classList.add('act')}paintSide()}

/* ---- ask ---- */
const cite=(f,k,label)=>`<span class="cite" data-go="${f}:${k}">${label}</span>`;
function answerFor(q){
 const t=q.toLowerCase();
 if(SET==='nw'){
  if(/walk|terminat|change of control|acquir|buyer|consent/.test(t))return `<p>14 of the 59 agreements need the customer’s written consent before a change of control, among them Silverline Payroll ${cite('n6','coc','Silverline')}, Dunmore Electrical ${cite('n9','coc','Dunmore')} and Blackwater Data Centres ${cite('n38','coc','Blackwater')}. The other 45 need notice only.</p><p>Garnet Cloud is not settled yet ${cite('n4','coc','Garnet Cloud')}: clause 22.4 asks only for notice, but Schedule 2 reads differently.</p>`;
  if(/exit|without cause|convenience/.test(t))return `<p>35 agreements can’t be ended without cause. 15 let us leave on notice but not the supplier, for example Kerrow Payments ${cite('n26','exit','Kerrow')} and Juniper Analytics ${cite('n37','exit','Juniper')}.</p><p>9 let either party walk away, including Fairholt Engineering ${cite('n8','exit','Fairholt')} and Westbrook Energy ${cite('n31','exit','Westbrook')}.</p>`;
  if(/renew|expir|deadline|notice|month/.test(t))return `<p>Four notice deadlines fall in the next month: Brightline Hosting on 1 December ${cite('n1','dead','Brightline')}, Thornfield IT on 2 December ${cite('n2','dead','Thornfield')}, Northgate Telecom on 17 December ${cite('n3','dead','Northgate')} and Garnet Cloud on 30 December ${cite('n4','dead','Garnet')}.</p><p>Seven agreements don’t renew at all, so there is no notice to give.</p>`;
  return `<p>Three things a buyer will ask about first: the 14 agreements that need consent on a change of control ${cite('n6','coc','Silverline')}, the four notice deadlines due by 30 December ${cite('n1','dead','Brightline')}, and the fixed $1,000,000 cap at Thornfield IT ${cite('n2','amt','Thornfield')}.</p><p>Ask about a column or a supplier and I’ll go through it row by row.</p>`;
 }

 if(/consent|assign/.test(t))return `<p>Three of the five suppliers need their consent before we assign: ${cite('nw1','con','Northwind')}, ${cite('hx1','con','Helix')} and ${cite('pc1','con','Pinecrest')}. Pinecrest’s consent also covers a change of control, so a sale of our business would trigger it.</p><p>${cite('bw1','asg','Brightwell')} and ${cite('ob1','asg','Orbis')} can be assigned without consent.</p>`;
 if(/expir|six months|6 months|renew|end/.test(t))return `<p>${cite('ob1','exp','Orbis')} ends on 31 December 2026 and does not renew. ${cite('hx1','ren','Helix')} renews on 14 February 2027 unless we give notice by 15 January.</p><p>Everything else runs past June 2027, including ${cite('nw1','exp','Northwind')} once its two amendments are read together.</p>`;
 if(/dpa|deviat|breach|standard/.test(t))return `<p>Three rows fall short of our DPA standard. ${cite('bw2','dpa','Brightwell')} is the serious one: a 24-hour breach notice against our 48. ${cite('nw1','dpa','Northwind')} gives only 15 days’ notice of new subprocessors, and ${cite('pc1','dpa','Pinecrest')} has no audit right.</p><p>${cite('hx2','dpa','Helix')} matches our standard.</p>`;
 return `<p>Across the table, three things need attention first: ${cite('ob1','exp','Orbis')} ends on 31 December, the ${cite('hx1','ren','Helix')} renewal window closes on 15 January, and ${cite('bw2','dpa','Brightwell')} commits us to a 24-hour breach notice.</p><p>Ask about a column or a supplier and I’ll go through it row by row.</p>`;
}
function ask(t){
 side='ask';ASK.push({r:'u',t});const a={r:'a',pend:true};ASK.push(a);paintSide();
 setTimeout(()=>{a.pend=false;a.h=answerFor(t);paintSide();const last=root.querySelector('.rv-side .rq.a:last-child');last&&enterAnim(last,6)},1400);
}

/* ---- grouping ---- */
function makeGroup(ids){
 const rs=ROWS.filter(r=>ids.includes(r.id));const files=rs.flatMap(r=>r.files).sort((a,b)=>Object.keys(F).indexOf(a)-Object.keys(F).indexOf(b));if(files.length<2)return;
 const first=F[files[0]].n.replace(/\.(pdf|docx)$/,'').replace(/ \(\d{4}\)/,'');
 const g={id:'g'+(++uid),kind:'group',files,name:first,open:false};
 const at=ROWS.findIndex(r=>ids.includes(r.id));ROWS=ROWS.filter(r=>!ids.includes(r.id));ROWS.splice(at,0,g);
 sel.clear();busyRows.add(g.id);redrawTable();
 setTimeout(()=>{busyRows.delete(g.id);redrawTable();root.querySelectorAll(`[data-row="${g.id}"] .v`).forEach(v=>v.classList.add('fresh'));openSide('g:'+g.id)},1300);
}
function split(id){const i=ROWS.findIndex(r=>r.id===id);if(i<0)return;const r=ROWS[i];ROWS.splice(i,1,...r.files.map(f=>({id:f,kind:'file',files:[f]})));if(side==='g:'+id)side=null}

/* ---- column editor ---- */
const ced=document.createElement('div');ced.className='ced';ced.hidden=true;RTM_L.appendChild(ced);
const mnu=document.createElement('div');mnu.className='mnu';mnu.hidden=true;RTM_L.appendChild(mnu);
let ED=null;
const SUGG=[['Change of control','Does a change of control of either party trigger termination or consent?','yn'],['Termination for convenience','Can either party terminate for convenience, and on how much notice?','text'],['Price increases','Can the supplier raise prices during the term, and is there a cap?','text']];
function mnHtml(k){if(k==='file')return `<span class="mn f" contenteditable="false" data-mn="file">${ic.clip}${esc(ED.file||'file')}</span>`;const c=colBy(k);return `<span class="mn" contenteditable="false" data-mn="${k}">${ic.at}${esc(c?c.l:k)}</span>`}
function promptHtml(q){const keys=['file',...COLS.map(c=>c.k)].sort((a,b)=>b.length-a.length);const re=new RegExp('@('+keys.join('|')+')(?![A-Za-z0-9])','g');return esc(q).replace(re,(m,k)=>mnHtml(k))}
function suggestFor(q){const t=q.toLowerCase();
 const known=[[/change of control|acquir/,'Change of control','cls'],[/convenience/,'Termination for convenience','text'],[/price|increase/,'Price increases','text'],[/payment|paid|invoice/,'Payment terms','text'],[/notice period|how much notice/,'Notice period','text'],[/audit/,'Audit rights','yn'],[/breach notice|notify.*breach/,'Breach notice','text'],[/non-?solicit/,'Non-solicitation','yn'],[/insurance/,'Insurance','text'],[/data|personal|gdpr|dpa/,'Data protection','cls']];
 for(const k of known)if(k[0].test(t))return {l:k[1],t:/^(does|is|can|do|are|has|will)\b/.test(t)&&k[2]==='text'?'yn':k[2]};
 let ty=/^(does|is|can|do|are|has|will)\b/.test(t)?'yn':/\b(when|date|expire|expiry|start|end)\b/.test(t)?'date':/\b(cap|amount|how much|fee|£|\$|€|value)\b/.test(t)?'money':'text';
 const w=q.replace(/@\w+/g,'').replace(/[?.,]/g,'').split(/\s+/).filter(x=>x&&!/^(what|which|who|when|does|do|is|are|can|the|a|an|this|that|of|in|to|for|on|under|and|or|any|agreement|contract|document|there|it|be|if|how|much|many|by|with|has|have|will)$/i.test(x)).slice(0,3);
 const l=w.length?w.map((x,i)=>i?x.toLowerCase():x.charAt(0).toUpperCase()+x.slice(1).toLowerCase()).join(' '):'Untitled column';return {l,t:ty}}
function optsOf(c){if(c.opts)return c.opts.map(o=>({...o}));if(c.t!=='cls')return [];const seen=[];ROWS.forEach(r=>{const v=cellVal(r,c).v;if(PILL[v]&&!seen.some(o=>o.v===v))seen.push({v,c:PILL[v]})});return seen}
const SW=['grey','blue','green','amber','red','purple','teal','sky','rose','olive','brown','slate'];
const TORD=['text','pick','multi','yn','date','num','money'];
const tLab=k=>k==='text'?'Free text':TYPES[k][0];
/* 4 Dec: Settings › Obligation Properties uses this Add column dialog's parts (obligations-setup.js) */
window.RTM_KIT = { TYPES, TORD, tLab, ic, OPC, RTM_L };
function sugOpts(){const t=((ced.querySelector('.ct')||{}).value+' '+readPrompt()).toLowerCase();if(/change of control|acquir/.test(t))return [['Consent needed','amber'],['Notice only','blue'],['Termination right','red'],['Not affected','grey']];if(/terminat|convenience/.test(t))return [['Either party','green'],['Us only','blue'],['Supplier only','amber'],['Neither','grey']];if(/law|jurisdiction|governing/.test(t))return [['England & Wales','blue'],['New York','green'],['Delaware','amber'],['Other','grey']];if(/risk|severity/.test(t))return [['High','red'],['Medium','amber'],['Low','green']];if(/data|dpa|gdpr|personal/.test(t))return [['Meets standard','green'],['Deviates','amber'],['Missing','red']];return [['Yes','green'],['No','grey'],['Not stated','amber']]}
function openEditor(k,anchor){
 if(k&&colBy(k)){openColEdit(k);return}
 const c=k?colBy(k):null;ED=c?{opts:optsOf(c),cur:c.cur||'GBP',dfmt:c.dfmt||'d',k:c.k,l:c.l,t:c.t==='cls'?'pick':c.t,q:c.q,dep:c.dep||'',cond:c.cond||'Yes',file:c.file||'',lang:'English (UK)',isNew:false,step:'ask'}:{opts:[],cur:'GBP',dfmt:'d',k:null,l:'',t:'text',q:'',dep:'',cond:'Yes',file:'',lang:'English (UK)',isNew:true,step:'ask'};
 if(!c){GHOST={l:'',t:'text'};redrawTable();const wrap=root.querySelector('.rv-wrap');if(wrap)wrap.scrollLeft=wrap.scrollWidth;anchor=root.querySelector('[data-ghost]')||anchor}
 ED.anchor=c?root.querySelector(`.rt .h [data-col="${c.k}"]`)||anchor:anchor;
 drawEditor();ced.hidden=false;placeEditor();
 setTimeout(()=>placeEnd(),0);
}
function placeEditor(){const a=ED.anchor&&ED.anchor.isConnected?ED.anchor:root.querySelector('[data-ghost]')||root.querySelector('.rt .h');if(!a)return;const b=a.getBoundingClientRect();
 let x=Math.min(b.left,innerWidth-ced.offsetWidth-12),y=b.bottom-1;if(y+ced.offsetHeight>innerHeight-12)y=Math.max(12,innerHeight-ced.offsetHeight-12);ced.style.left=Math.max(12,x)+'px';ced.style.top=y+'px'}
function optsBlock(){
 if(ED.t==='pick'||ED.t==='multi')return `<div class="cf2-lr"><label class="cf2-l">Options</label><button type="button" class="cf2-sg" data-p="sugopts">Suggest</button></div><div class="cf2-ol2${ED.oneed?' need':''}">${ED.opts.map((o,i)=>`<div class="cf2-or" data-oi="${i}"><button type="button" class="cf2-sq q-${o.c}" data-p="opsw" aria-label="Colour for ${esc(o.v||'option')}" data-tip="Change colour"></button><input class="cf2-on" value="${esc(o.v)}" placeholder="Option name" aria-label="Option ${i+1}" spellcheck="false"><button type="button" class="cf2-ox" data-p="oprm" aria-label="Remove ${esc(o.v||'option')}">${ic.x}</button></div>`).join('')}<button type="button" class="cf2-add" data-p="opadd">${ic.plus}<span>Add option</span></button></div>`;
 if(ED.t==='money')return `<label class="cf2-l">Currency</label><div class="cf2-seg" role="radiogroup">${[['GBP','£ GBP'],['USD','$ USD'],['EUR','€ EUR'],['AED','AED']].map(x=>`<button type="button" role="radio" aria-checked="${ED.cur===x[0]}" class="${ED.cur===x[0]?'on':''}" data-p="cur" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
 if(ED.t==='date')return `<label class="cf2-l">Format</label><div class="cf2-seg" role="radiogroup">${[['d','31 Dec 2026'],['s','31/12/2026'],['i','2026-12-31']].map(x=>`<button type="button" role="radio" aria-checked="${ED.dfmt===x[0]}" class="${ED.dfmt===x[0]?'on':''}" data-p="dfmt" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>`;
 return ''}
function edSync(){const ct=ced.querySelector('.ct');if(ct)ED.l=ct.value;ced.querySelectorAll('.cf2-on').forEach((x,i)=>{if(ED.opts[i])ED.opts[i].v=x.value});if(ced.querySelector('.cp'))ED.q=readPrompt()}
function edRedraw(focusOpt){edSync();drawEditor();placeEditor();if(focusOpt){const i=ced.querySelector('.cf2-oi');i&&i.focus()}}
function closePops(){ced.querySelectorAll('.cf2-tm,.cf2-swp').forEach(x=>x.remove());const t=ced.querySelector('[data-p="tmenu"]');t&&t.setAttribute('aria-expanded','false')}
function cfPop(el,html,cls){closePops();const p=document.createElement('div');p.className=cls;p.innerHTML=html;ced.appendChild(p);const a=el.getBoundingClientRect(),c=ced.getBoundingClientRect();p.style.left=Math.max(8,Math.min(a.left-c.left,ced.clientWidth-p.offsetWidth-8))+'px';p.style.top=(a.bottom-c.top+6)+'px';return p}
function newOpt(at){edSync();const used=ED.opts.map(o=>o.c);ED.opts.splice(at,0,{v:'',c:SW.find(c=>!used.includes(c))||SW[ED.opts.length%SW.length]});ED.oneed=false;drawEditor();placeEditor();ced.querySelectorAll('.cf2-on')[at].focus()}
function addOpt(v){v=v.trim().replace(/,$/,'');if(!v||ED.opts.some(o=>o.v.toLowerCase()===v.toLowerCase()))return false;const used=ED.opts.map(o=>o.c);ED.opts.push({v,c:SW.find(c=>!used.includes(c))||SW[ED.opts.length%SW.length]});ED.oneed=false;return true}
function drawEditor(){
 if(ED.step==='ask'){
  ced.className='ced s1 cf2';
  const typ=TYPES[ED.t]||TYPES.text;
  const tl=tLab;
  ced.innerHTML=`<div class="cf2-h"><b>${ED.isNew?'Add column':'Edit column'}</b><button class="cf2-x" data-p="cancel" aria-label="Close">${ic.x}</button></div>
  <label class="cf2-l">Column name</label><input class="ct cf2-in" value="${esc(ED.l)}" placeholder="e.g. Liability cap" aria-label="Column name" spellcheck="false">
  <label class="cf2-l">Answer type</label><button type="button" class="cf2-fmt" data-p="tmenu" aria-haspopup="listbox" aria-expanded="false">${typ[1]}<span>${tl(ED.t)}</span>${P('<path d="m7 10 5 5 5-5"/>')}</button>${optsBlock()}
  <label class="cf2-l">Prompt</label><div class="cf2-pb"><div class="cp" contenteditable="true" data-ph="e.g. What is the liability cap, and what does it not cover?" aria-label="Prompt">${promptHtml(ED.q)}</div><button class="cf2-g" data-p="gen" aria-label="Write the prompt with Clavia" data-tip="Write with Clavia">${P('<path d="M19.5 4.5c-6 .5-10 4-11.5 9.5L6 19.5"/><path d="M8.5 14c2.5.3 5-.6 7-2.6"/>')}</button></div>
  ${ED.pk?`<p class="pvn">${ED.pvb?'Previewing on the first 5 rows…':'Tried on the first 5 rows. Adjust and preview again, or add it to every document.'}</p>`:''}
  <div class="cf"><span class="sp"></span>${ED.isNew?`<button class="rv-btn bd" data-p="prev">${ED.pk?'Preview again':'Preview'}</button>`:''}<button class="rv-btn dark" data-p="run">${ED.isNew?(ED.pk?`Add to all ${ROWS.length}`:'Add'):'Save'}</button></div>`;
 }else{
  ced.className='ced s2';
  ced.innerHTML=`<p class="es top">Suggested from your question</p><input class="ct" value="${esc(ED.l)}" aria-label="Column name" spellcheck="false">
  <div class="pills"><span class="pl" data-p="type">${TYPES[ED.t][1]}<span>${TYPES[ED.t][0]}</span><select aria-label="Type">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}"${k===ED.t?' selected':''}>${v[0]}</option>`).join('')}</select></span>
  <span class="pl" data-p="lang">${P('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.3 3.3 5 3.3 8s-1.1 5.7-3.3 8c-2.2-2.3-3.3-5-3.3-8s1.1-5.7 3.3-8Z"/>')}<span>${esc(ED.lang)}</span><select aria-label="Language">${['English (UK)','English (US)','German','French','Arabic'].map(v=>`<option${v===ED.lang?' selected':''}>${v}</option>`).join('')}</select></span>
  ${ED.file?`<span class="pl set">${ic.clip}<span>${esc(ED.file)}</span></span>`:''}${ED.dep?`<span class="pl set">${ic.cond}<span>When ${esc(colBy(ED.dep).l)} is ${esc(ED.cond)}</span></span>`:''}</div>
  ${ED.pk?`<p class="pvn">${ED.pvb?'Previewing on the first 5 rows…':'Tried on the first 5 rows. Change the name, type or question and preview again, or accept to run it on every document.'}</p>`:''}<button class="qrec" data-p="back">${promptHtml(ED.q)||'<em>No question</em>'}</button>
  <div class="cf"><button class="rv-btn" data-p="back">${ic.back}Back</button><span class="sp"></span><button class="rv-btn" data-p="cancel">Cancel</button>${ED.isNew?`<button class="rv-btn" data-p="prev">${ED.pk?'Preview again':'Preview on 5 rows'}</button>`:''}<button class="rv-btn dark" data-p="run">${ED.isNew?(ED.pk?`Run on all ${ROWS.length}`:'Create column'):'Save and re-run'}</button></div>`;
 }
}
function closeEditor(){ced.hidden=true;mnu.hidden=true;if(ED&&ED.pk&&!ED.acc){const pk=ED.pk;COLS=COLS.filter(x=>x.k!==pk);delete CUST[pk];busyCols.delete(pk);[...BUSYC].forEach(b=>b.endsWith(':'+pk)&&BUSYC.delete(b));if(side&&side.endsWith(':'+pk))side=null;if(root.querySelector('.rt'))redrawTable()}const had=GHOST;ED=null;GHOST=null;if(had&&root.querySelector('.rt'))redrawTable()}
function readPrompt(){const cp=ced.querySelector('.cp');let s='';cp.childNodes.forEach(n=>{s+=n.nodeType===3?n.textContent:n.dataset&&n.dataset.mn?'@'+n.dataset.mn+' ':n.textContent});return s.replace(/\u00a0/g,' ').replace(/ {2,}/g,' ').trim()}
function caretRect(){const s=getSelection();if(!s.rangeCount)return null;const r=s.getRangeAt(0).cloneRange();r.collapse(true);const rs=r.getClientRects();return rs[0]||ced.querySelector('.cp').getBoundingClientRect()}
function openMentions(){
 const opts=COLS.filter(c=>c.k!==(ED&&ED.k)).map(c=>[c.k,c.l,TYPES[c.t][1]]);if(ED.file)opts.unshift(['file',ED.file,ic.clip]);
 mnu.innerHTML=`<div class="mh">Use an answer from</div>`+opts.map((o,i)=>`<button data-m="${o[0]}" class="${i?'':'hi'}">${o[2]}${esc(o[1])}${o[0]==='file'?'<em>File</em>':''}</button>`).join('');
 const r=caretRect();mnu.hidden=false;mnu.style.left=Math.min(r.left,innerWidth-262)+'px';mnu.style.top=(r.bottom+6)+'px';
}
function insertMention(k){
 const s=getSelection();if(!s.rangeCount)return;const r=s.getRangeAt(0);
 // remove the typed @
 const n=r.startContainer,off=r.startOffset;if(n.nodeType===3&&off>0&&n.textContent[off-1]==='@'){n.textContent=n.textContent.slice(0,off-1)+n.textContent.slice(off);r.setStart(n,off-1);r.collapse(true)}
 const tmp=document.createElement('span');tmp.innerHTML=mnHtml(k);const el=tmp.firstChild;r.insertNode(el);const sp=document.createTextNode(' ');el.after(sp);
 const nr=document.createRange();nr.setStartAfter(sp);nr.collapse(true);s.removeAllRanges();s.addRange(nr);mnu.hidden=true;
 if(k!=='file'&&!ED.dep&&colBy(k)&&colBy(k).t==='yn'){ED.dep=k;refreshPills();placeEnd()}
}
function refreshPills(){if(ED.step==='ask')ED.q=readPrompt();else ED.l=ced.querySelector('.ct').value;drawEditor()}
ced.addEventListener('keydown',e=>{
 if(e.target.classList.contains('cf2-on')){const i=+e.target.closest('[data-oi]').dataset.oi;if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(e.target.value.trim())newOpt(i+1);return}if(e.key==='Backspace'&&!e.target.value&&ED.opts.length>1){e.preventDefault();ED.opts.splice(i,1);edSync();drawEditor();placeEditor();const ins=ced.querySelectorAll('.cf2-on'),t=ins[Math.max(0,i-1)];t.focus();t.setSelectionRange(t.value.length,t.value.length);return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){const ins=ced.querySelectorAll('.cf2-on'),t=ins[i+(e.key==='ArrowDown'?1:-1)];if(t){e.preventDefault();t.focus()}return}}
 if(e.target.closest('.cf2-swp')&&['ArrowRight','ArrowLeft'].includes(e.key)){const bs=[...e.target.closest('.cf2-swp').querySelectorAll('button')],j=bs.indexOf(e.target);bs[(j+(e.key==='ArrowRight'?1:bs.length-1))%bs.length].focus();e.preventDefault();return}
 const swp=e.target.closest('.cf2-swp');if(swp&&e.key==='Escape'){e.preventDefault();e.stopPropagation();const i=+swp.dataset.oi;closePops();ced.querySelectorAll('.cf2-sq')[i].focus();return}
 const tmn=e.target.closest('.cf2-tm');if(tmn){const bs=[...tmn.querySelectorAll('button')];const i=bs.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();bs[(i+(e.key==='ArrowDown'?1:bs.length-1))%bs.length].focus();return}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePops();ced.querySelector('[data-p="tmenu"]').focus();return}}
 if(e.key==='Escape'&&ced.querySelector('.cf2-tm,.cf2-swp')){e.preventDefault();e.stopPropagation();closePops();return}
 if(e.target.classList.contains('cp')){
  if(!mnu.hidden&&['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key)){e.preventDefault();const bs=[...mnu.querySelectorAll('button')];let i=bs.findIndex(b=>b.classList.contains('hi'));
    if(e.key==='Escape'){mnu.hidden=true;return}if(e.key==='Enter'){insertMention(bs[i].dataset.m);return}
    bs[i].classList.remove('hi');i=(i+(e.key==='ArrowDown'?1:bs.length-1))%bs.length;bs[i].classList.add('hi');return}
  if(e.key==='@')setTimeout(openMentions,0);
 }
 if(e.key==='Escape'&&mnu.hidden)closeEditor();
 if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){const n=ced.querySelector('[data-p="next"],[data-p="run"]');n&&n.click()}
 if(e.key==='Enter'&&e.target.classList.contains('ct')){e.preventDefault();runEditor()}
});
mnu.addEventListener('mousedown',e=>{const b=e.target.closest('[data-m]');if(!b)return;e.preventDefault();insertMention(b.dataset.m)});
ced.addEventListener('change',e=>{const s=e.target;if(!ED)return;
 if(s.dataset.p==='fmt'){ED.t=s.value;const w=s.closest('.cf2-fmt');w.querySelector('svg').outerHTML=TYPES[ED.t][1];w.querySelector('span').textContent=ED.t==='text'?'Free text':TYPES[ED.t][0];if(GHOST){GHOST.t=ED.t;const g=root.querySelector('[data-ghost] .lb svg');g&&(g.outerHTML=TYPES[ED.t][1])}}
 if(s.closest('[data-p="type"]')){ED.t=s.value;const p=s.closest('.pl');p.querySelector('svg').outerHTML=TYPES[ED.t][1];p.querySelector('span').textContent=TYPES[ED.t][0];if(GHOST){GHOST.t=ED.t;const g=root.querySelector('[data-ghost] .lb svg');g&&(g.outerHTML=TYPES[ED.t][1])}}
 if(s.closest('[data-p="lang"]')){ED.lang=s.value;s.previousElementSibling.textContent=ED.lang}
 if(s.dataset.p==='depsel'){ED.dep=s.value;s.previousElementSibling.textContent=colBy(ED.dep).l}
 if(s.dataset.p==='condsel'){ED.cond=s.value;s.previousElementSibling.textContent=ED.cond}});
ced.addEventListener('click',e=>{if(!ED)return;const tm=e.target.closest('[data-tv]'),sw=e.target.closest('[data-sw]');
 if(tm){const nt=tm.dataset.tv;edSync();if((nt==='pick'||nt==='multi')&&!ED.opts.length)ED.opts=[{v:'Yes',c:'green'},{v:'No',c:'grey'}];ED.t=nt;ED.oneed=false;if(GHOST){GHOST.t=nt;const g=root.querySelector('[data-ghost] .lb svg');g&&(g.outerHTML=TYPES[nt][1])}drawEditor();placeEditor();const n=ced.querySelector('.cf2-oi');(n||ced.querySelector('[data-p="tmenu"]')).focus();return}
 if(sw){const i=+sw.closest('.cf2-swp').dataset.oi;ED.opts[i].c=sw.dataset.sw;const keep=ced.querySelector('.cf2-swp input');const nv=keep?keep.value.trim():'';if(nv)ED.opts[i].v=nv;edRedraw();return}
 if(e.target.closest('.cf2-tm,.cf2-swp'))return;
 const b0=e.target.closest('[data-p]');if(!b0||!['tmenu','opsw'].includes(b0.dataset.p))closePops();
 if(b0&&b0.dataset.p==='tmenu'){if(ced.querySelector('.cf2-tm')){closePops();return}const p=cfPop(b0,TORD.map(k=>`<button type="button" role="option" aria-selected="${ED.t===k}" class="${ED.t===k?'cur':''}" data-tv="${k}">${TYPES[k][1]}<span>${tLab(k)}</span>${ED.t===k?ic.check:''}</button>`).join(''),'cf2-tm');p.setAttribute('role','listbox');p.style.width=b0.offsetWidth+'px';b0.setAttribute('aria-expanded','true');(p.querySelector('.cur')||p.firstChild).focus();return}
 if(b0&&b0.dataset.p==='opsw'){const i=+b0.closest('[data-oi]').dataset.oi;if(ced.querySelector(`.cf2-swp[data-oi="${i}"]`)){closePops();return}const o=ED.opts[i];const p=cfPop(b0,`<div class="cf2-sws">${SW.map(c=>`<button type="button" class="p-${c}${o.c===c?' on':''}" data-sw="${c}" aria-label="${c}" data-tip="${c[0].toUpperCase()+c.slice(1)}"></button>`).join('')}</div>`,'cf2-swp');p.dataset.oi=i;(p.querySelector('.on')||p.querySelector('button')).focus();return}
 if(b0&&b0.dataset.p==='oprm'){const i=+b0.closest('[data-oi]').dataset.oi;ED.opts.splice(i,1);edRedraw();const ins=ced.querySelectorAll('.cf2-on');(ins[Math.min(i,ins.length-1)]||ced.querySelector('.cf2-add')).focus();return}
 if(b0&&b0.dataset.p==='opadd'){newOpt(ED.opts.length);return}
 if(b0&&b0.dataset.p==='sugopts'){edSync();ED.opts=sugOpts().map(x=>({v:x[0],c:x[1]}));ED.oneed=false;drawEditor();placeEditor();return}
 if(b0&&(b0.dataset.p==='cur'||b0.dataset.p==='dfmt')){ED[b0.dataset.p]=b0.dataset.v;edRedraw();return}
 if(e.target.closest('.cf2-ops')&&!e.target.closest('button')){const i=ced.querySelector('.cf2-oi');i&&i.focus();return}
 const b=e.target.closest('[data-p],[data-s]');if(!b)return;
 if(b.dataset.s!==undefined){const x=SUGG[+b.dataset.s];ced.querySelector('.cp').innerHTML=esc(x[1]);placeEnd();return}
 const k=b.dataset.p;
 if(k==='unfile'){e.stopPropagation();ED.file='';refreshPills();return}
 if(k==='uncond'){e.stopPropagation();ED.dep='';refreshPills();return}
 if(k==='next'){ED.q=readPrompt();if(!ED.q){ced.querySelector('.cp').focus();ced.querySelector('.cp').classList.add('need');return}const sg=suggestFor(ED.q);if(ED.isNew||!ED.l){ED.l=sg.l;ED.t=sg.t}ED.step='busy';const btn=b;btn.innerHTML='<i class="spin"></i>';btn.disabled=true;
   setTimeout(()=>{if(!ED)return;ED.step='confirm';if(GHOST){GHOST.l=ED.l;GHOST.t=ED.t;redrawTable()}drawEditor();placeEditor();const ct=ced.querySelector('.ct');ct.focus();ct.select()},650);return}
 if(k==='back'){ED.l=ced.querySelector('.ct').value;ED.step='ask';drawEditor();placeEditor();placeEnd();return}
 if(k==='file'){if(!ED.file){ED.q=readPrompt();ED.file=SET==='nw'?'Buyer change of control checklist.pdf':'Clavia DPA standard v3.pdf';if(!/@file/.test(ED.q))ED.q=(ED.q?ED.q+' ':'Compare with ')+'@file';drawEditor()}return}
 if(k==='cond'){if(!ED.dep){ED.q=readPrompt();ED.dep=(COLS.find(c=>(c.t==='yn'||c.t==='cls')&&c.k!==ED.k)||COLS[0]).k;ED.cond=colBy(ED.dep).t==='cls'?'Consent required':'Yes';drawEditor()}return}
 if(k==='cancel'){closeEditor();return}
 if(k==='gen'){const l=(ced.querySelector('.ct').value||'').trim();let q=readPrompt();if(!q&&l){q=`What does each document say about ${l.charAt(0).toLowerCase()+l.slice(1)}? Quote the clause it comes from.`;ED.q=q;ED.l=l;drawEditor();placeEditor();placeEnd();return}if(q&&!l){const sg=suggestFor(q);ED.l=sg.l;ED.t=sg.t;ED.q=q;drawEditor();placeEditor();return}if(q){ED.q=q+(/\.$/.test(q)?'':'.')+' If the document is silent, say so.';ED.l=l;drawEditor();placeEditor();placeEnd()}else ced.querySelector('.ct').focus();return}
 if((k==='run'||k==='prev')&&(ED.t==='pick'||ED.t==='multi')){edSync();const seen=new Set();ED.opts=ED.opts.map(o=>({...o,v:o.v.trim()})).filter(o=>o.v&&!seen.has(o.v.toLowerCase())&&seen.add(o.v.toLowerCase()));if(!ED.opts.length){ED.oneed=true;ED.opts=[{v:'',c:'grey'}];drawEditor();placeEditor();ced.querySelector('.cf2-on').focus();return}drawEditor()}
 if(k==='run'||k==='prev'){const q=readPrompt();const l=(ced.querySelector('.ct')?.value||'').trim();if(!q&&!l){ced.querySelector('.cp').classList.add('need');ced.querySelector('.cp').focus();return}ED.q=q||`What does each document say about ${l.toLowerCase()}?`;if(!l){const sg=suggestFor(ED.q);ED.l=sg.l;if(ED.t==='text')ED.t=sg.t}else ED.l=l;const ct=ced.querySelector('.ct');if(ct)ct.value=ED.l}
 if(k==='run'){runEditor();return}
 if(k==='prev'){previewEditor();return}
});
function placeEnd(){const cp=ced.querySelector('.cp');cp.focus();const r=document.createRange();r.selectNodeContents(cp);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}
function insertMentionAtEnd(k){const cp=ced.querySelector('.cp');cp.insertAdjacentHTML('beforeend',mnHtml(k)+' ')}
ced.addEventListener('input',e=>{if(e.target.classList.contains('cf2-on')&&ED){const o=ED.opts[+e.target.closest('[data-oi]').dataset.oi];o&&(o.v=e.target.value);ED.oneed=false;ced.querySelector('.cf2-ol2').classList.remove('need')}if(e.target.classList.contains('ct')&&GHOST){GHOST.l=e.target.value;const g=root.querySelector('[data-ghost] .ln');g&&(g.textContent=e.target.value||'Untitled')}if(e.target.classList.contains('cp'))e.target.classList.remove('need')});

/* ===== review table: added features ===== */
function rvToast(m){let t=document.querySelector('.rv-toast');if(!t){t=document.createElement('div');t.className='rv-toast';t.setAttribute('role','status');RTM_L.appendChild(t)}t.innerHTML=ic.check+'<span>'+esc(m)+'</span>';t.classList.add('on');clearTimeout(rvToast.t);rvToast.t=setTimeout(()=>t.classList.remove('on'),2600)}
const FSI=()=>RTM_BCL.contains('rv-full')?P('<path d="M9 4.5V9H4.5M15 4.5V9h4.5M9 19.5V15H4.5M15 19.5V15h4.5"/>'):P('<path d="M4.5 9V4.5H9M15 4.5h4.5V9M4.5 15v4.5H9M19.5 15v4.5H15"/>');
function chipsH(){let h='';if(CF&&colBy(CF.k))h+=`<button class="flt set rv-chip" data-a="cfx" aria-label="Clear filter">${ic.filter}<span class="ct">${esc(colBy(CF.k).l)}: ${esc(CF.v)}</span>${ic.x}</button>`;
 if(HIDC.length)h+=`<button class="flt rv-chip" data-a="hshow">${HIDC.length} hidden column${HIDC.length>1?'s':''}<span class="mu">· Show</span></button>`;return h}
function reasonNW(r,c,x){const k=key(r,c),v=String(x.v||''),C=n=>`<button class="sn" data-d="src" data-rsrc="${k}" aria-label="Source ${n}">${n}</button>`,L=esc(c.l.toLowerCase());
 if(x.mut||/^(Not addressed|—|Not stated)/.test(v))return `I checked the agreement, the schedules and the amendments and found nothing on ${L}.`;
 const days=(v.match(/(\d+) days/)||[])[1];
 switch(c.k){
 case 'cap':{const ph=esc(v.split('. ')[0].replace(/^Capped at /,'').replace(/, about .*$/,''));const am=(v.match(/about (\$[\d,]+)/)||[])[1];return `Clause 14.2 limits each party’s total liability to ${ph}${C(1)}.${am?` The annual fee in Schedule 3 is ${am}, so the cap is worth about that much today${C(2)}.`:''} Clause 14.4 keeps death, personal injury caused by negligence and fraud outside the cap, and clause 14.5 excludes lost profit and indirect loss entirely. I found nothing in the schedules or amendments that changes these limits.`}
 case 'amt':return /^\$/.test(v)?`Clause 14.2 sets the cap at the fees paid or payable in the 12 months before the claim${C(1)}. At the fees in Schedule 3 that comes to ${esc(v)}${C(2)}. The figure moves if the fees change, so it is an estimate for today.`:`I found no fixed cap in clause 14 or the schedules${C(1)}, so there is no amount to work out.`;
 case 'dead':return /^None/.test(v)?`Clause 2.2 says the agreement ends at the end of the initial term and doesn’t renew${C(1)}. There is no notice deadline to track.`:`Clause 2.2 renews the agreement for further periods of 12 months unless either party gives notice in time${C(1)}. Counting back the notice period from the end of the current term gives ${esc(v)}. After that date the agreement renews for another 12 months.`;
 case 'nd':return /^None/.test(v)?`Clause 2.2 says the agreement doesn’t renew${C(1)}, so no notice period applies.`:`Clause 2.2 lets either party stop the renewal by giving at least ${esc(v)}’ written notice before the end of the current term${C(1)}. I found nothing in the schedules or amendments that changes the period.`;
 case 'term':if(/^We can/.test(v)&&days)return `Clause 16.1 lets us end the agreement for convenience on ${days} days’ written notice${C(1)}. The supplier has no matching right, so only we can walk away early. Either side can still end it at once for a material breach that isn’t fixed within 30 days.`;
  if(days)return `Clause 16.1 lets either party end the agreement for convenience on ${days} days’ written notice${C(1)}. Either side can also end it at once for a material breach that isn’t fixed within 30 days.`;
  return `Clause 16.1 lets either party end the agreement immediately by written notice if the other commits a material breach and fails to remedy it within 30 days of being asked${C(1)}. I checked the rest of the agreement, the schedules and the amendments for a right to end for convenience and found none. So the only way out before the term ends is a breach that isn’t fixed in time.`;
 case 'exit':return v==='Neither'?`Clause 16.3 says the agreement can only be ended under clause 16, and convenience isn’t one of the grounds${C(1)}. I checked the schedules and amendments and found no right for either side to end it without cause.`:v==='Us only'?`Clause 16.3 lets us end the agreement without cause on written notice${C(1)}. The supplier can’t do the same, so this right is ours alone.`:`Clause 16.3 lets either party end the agreement without cause on written notice${C(1)}. Nothing in the schedules limits it.`;
 case 'coc':return v==='Notice only'?`Clause 22.4 deals with a change of control of the supplier: it has to tell us within 10 business days${C(1)}. That is a duty to tell us, not a need for our consent. I found no clause that lets us end the agreement because of a change of control, so the agreement carries on with the new owner.`:v==='Consent needed'?`Clause 22.4 says the supplier needs our written consent before a change of control${C(1)}. If it goes ahead without consent, we can end the agreement on notice.`:v==='Us only'?`Clause 22.4 lets us end the agreement if the supplier has a change of control${C(1)}. The supplier gets no matching right.`:v==='Either party'?`Clause 22.4 lets either party end the agreement if the other has a change of control${C(1)}.`:`Clause 22.4 says a change of control doesn’t affect the agreement${C(1)}. Neither side needs consent or gets a right to end it.`;
 }
 const s0=srcFor(r,c)[0];const m=s0&&s0[1].match(/§(.+)$/);return `Clause ${m?esc(m[1]):'1.1'} deals with ${L} directly${C(1)}. I found nothing in the schedules or amendments that changes it.`}
function reasonTxt(r,c,x,o){if(SET==='nw'&&r.kind==='file')return reasonNW(r,c,x);const s0=srcFor(r,c)[0];const m=s0&&s0[1].match(/p\. (\d+), §(.+)/);const where=m?`§${esc(m[2])} on page ${m[1]}`:'the agreement';
 let t=`Clavia found this in ${where}, which deals with ${esc(c.l.toLowerCase())} directly. `;
 if(needsRv(o))t+='Another clause may point the other way, so a person should check it. ';else if(x.s)t+=`It also notes: ${esc(x.s.charAt(0).toLowerCase()+x.s.slice(1))}. `;else t+='No other clause in the document changes it. ';
 return t}
const PPL=[['Roger Bennett','You',1],['Matt Rivera','Legal',1],['Grace Coleman','Legal',1],['Priya Shah','Commercial',0],['Daniel Okafor','Finance',0]];
function asgMenuH(ids){const cur=ids.length===1?ASG[ids[0]]:null;const it=p=>`<button class="row${cur===p[0]?' cur':''}" data-a="asp" data-n="${p[0]}"><span class="ini2">${RTM_INI2(p[0])}</span><span class="t">${p[0]}<small>${p[1]==='You'?'Legal · you':p[1]}</small></span><span class="tick">${ic.check}</span></button>`;
 return `<div class="asg-s">${P('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>')}<input placeholder="Search people" aria-label="Search people" spellcheck="false"></div><div class="asg-gap"></div>${PPL.map(it).join('')}${ids.some(i=>ASG[i])?`<hr class="sep"><button class="row" data-a="asp" data-n=""><span class="t">Unassign</span></button>`:''}`}
function showRM(anchor,html,ids,up){const m=root.querySelector('[data-rm]');setTimeout(()=>{const q=m.querySelector('.asg-s input');q&&q.focus()},20);m.innerHTML=html;m.dataset.ids=ids.join(',');m.hidden=false;const rc=anchor.getBoundingClientRect(),rr=root.getBoundingClientRect();
 let l=rc.left-rr.left+(up?0:-4),t=up?rc.top-rr.top-m.offsetHeight-8:rc.bottom-rr.top+4;l=Math.min(l,root.clientWidth-m.offsetWidth-12);if(!up&&rc.bottom+m.offsetHeight>innerHeight-12)t=rc.top-rr.top-m.offsetHeight-4;m.style.left=Math.max(8,l)+'px';m.style.top=t+'px'}
function rowMenuH(r){const f=r.kind==='file'?F[r.id]:null;return `${f&&!f.unr?`<button class="row" data-a="rmo">${ic.open}<span class="t">Open document</span></button>`:''}<button class="row" data-a="rma">${P('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5"/>')}<span class="t">Assign</span>${ic.chev}</button><button class="row" data-a="rmr">${ic.redo}<span class="t">Re-run row</span></button><hr class="sep"><button class="row dg" data-a="rmd">${P('<path d="M5 7h14M9.5 7V5h5v2M7 7l1 12h8l1-12"/>')}<span class="t">Remove from table</span></button>`}
function rerunRows(ids){ids.forEach(id=>busyRows.add(id));redrawTable();setTimeout(()=>{ids.forEach(id=>busyRows.delete(id));redrawTable();ids.forEach(id=>root.querySelectorAll(`[data-row="${id}"] .v`).forEach(v=>v.classList.add('fresh')));if(DV)drawDV()},1300)}
function setAsg(ids,n){ids.forEach(id=>{if(n)ASG[id]=n;else delete ASG[id]});redrawTable();if(DV)drawDV();rvToast(n?`${ids.length>1?ids.length+' documents':'Document'} assigned to ${n===ME?'you':n}`:'Unassigned')}
function newAction(k,a,e,r){
 const m=root.querySelector('[data-rm]');
 if(k==='wr1'||k==='wr2'){WRP=k==='wr2';m.hidden=true;root.querySelectorAll('.rv-wr button').forEach(b=>{const on=b.dataset.a===k;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)});redrawTable();return 1}
 if(k==='afm'){e.stopPropagation();if(!m.hidden&&m.dataset.ids==='af'){m.hidden=true;return 1}const pmI=t=>RTM_PM[t]||'';const src=[['Upload files','your computer'],['Upload folder','your computer'],['Add from Repository','Repository'],0,['Web search','the web'],['Deep research','the web'],0,['SharePoint','SharePoint',1],['Google Drive','Google Drive',1],['OneDrive','OneDrive',1],['Dropbox','Dropbox',1]];
  showRM(a,src.map(x=>x===0?'<div class="af-sep"></div>':`<button class="row" data-a="afs" data-n="${x[1]}">${pmI(x[0])}<span class="t">${x[0]}</span>${x[2]?`<span class="af-cr">${P('<path d="m9 6 6 6-6 6"/>')}</span>`:''}</button>`).join(''),['af']);return 1}
 if(k==='afs'){m.hidden=true;const n=NEWD.length;const sb=root.querySelector('[data-a="sync"]');if(n&&sb){sb.click();rvToast(`Adding ${n} document${n>1?'s':''} from ${a.dataset.n}. Clavia is answering every column.`)}else rvToast(`No new documents in ${a.dataset.n}`);return 1}
 if(k==='rmenu'){e.stopPropagation();if(!m.hidden&&m.dataset.ids===r.id&&m.dataset.kind==='row'){m.hidden=true;return 1}m.dataset.kind='row';showRM(a,rowMenuH(r),[r.id]);return 1}
 if(k==='rmo'){m.hidden=true;openDV(m.dataset.ids,null);return 1}
 if(k==='rma'){e.stopPropagation();const ids=m.dataset.ids.split(',');const rowEl=root.querySelector(`[data-row="${ids[0]}"] [data-a="rmenu"]`)||a;m.dataset.kind='asg';showRM(rowEl,asgMenuH(ids),ids);return 1}
 if(k==='rmr'){m.hidden=true;rerunRows(m.dataset.ids.split(','));return 1}
 if(k==='rmd'){m.hidden=true;const id=m.dataset.ids;const rr=rowBy(id);ROWS=ROWS.filter(x=>x.id!==id);sel.delete(id);if(side&&side.startsWith(id+':')){side=null;paintSide()}redrawTable();rvToast(`Removed ${rr&&rr.kind==='file'?F[id].n:'row'} from the table`);return 1}
 if(k==='sasg'){e.stopPropagation();const ids=[...sel];m.dataset.kind='asg';showRM(a,asgMenuH(ids),ids,true);return 1}
 if(k==='srun'){rerunRows([...sel]);return 1}
 if(k==='asp'){m.hidden=true;const ids=m.dataset.ids.split(',').filter(Boolean);setAsg(ids,a.dataset.n);return 1}
 if(k==='cflt'){e.stopPropagation();const cm=root.querySelector('[data-cm]');const c=colBy(cm.dataset.col);if(!c)return 1;const cnt={};ROWS.forEach(rw=>{if(rw.kind==='file'&&F[rw.id]&&F[rw.id].unr)return;const v=String(cellVal(rw,c).v);cnt[v]=(cnt[v]||0)+1});
  cm.innerHTML=`<button class="row bk2" data-a="cfb">${ic.back}<span class="t">${esc(c.l)}</span></button><hr class="sep">`+Object.entries(cnt).sort((x,y)=>y[1]-x[1]).map(([v,n])=>`<button class="row${CF&&CF.k===c.k&&CF.v===v?' cur':''}" data-a="cfv" data-v="${esc(v)}"><span class="t">${esc(v)}</span><span class="cnt2">${n}</span></button>`).join('');return 1}
 if(k==='cfb'){e.stopPropagation();const cm=root.querySelector('[data-cm]');const h=root.querySelector(`.rt .h [data-col="${cm.dataset.col}"]`);cm.hidden=true;h&&h.click();return 1}
 if(k==='cfv'){const cm=root.querySelector('[data-cm]');CF={k:cm.dataset.col,v:a.dataset.v};cm.hidden=true;redrawTable();return 1}
 if(k==='cfx'){CF=null;redrawTable();return 1}
 if(k==='chide'){const cm=root.querySelector('[data-cm]');const ck=cm.dataset.col;cm.hidden=true;const i=COLS.findIndex(x=>x.k===ck);if(i<0)return 1;HIDC.push({c:COLS[i],i});COLS=COLS.filter(x=>x.k!==ck);if(CF&&CF.k===ck)CF=null;if(side&&side.endsWith(':'+ck)){side=null;paintSide()}redrawTable();return 1}
 if(k==='hshow'){HIDC.sort((x,y)=>x.i-y.i).forEach(h=>COLS.splice(Math.min(h.i,COLS.length),0,h.c));HIDC=[];redrawTable();return 1}
 if(k==='svtpl'||k==='svvlt'){closeTM();rvToast(k==='svtpl'?`Saved “${RTTL}” as a template with ${COLS.length} columns`:`Saved to Repository · ${SET==='nw'?'Northwind acquisition':'Supplier contracts'}`);return 1}
 if(k==='fs'){RTM_BCL.toggle('rv-full');{const rm=root.querySelector('[data-rm]');if(rm)rm.hidden=true}if(!a.classList.contains('rv-fsb'))return 1;a.innerHTML=FSI();const on=RTM_BCL.contains('rv-full');a.dataset.tip=on?'Exit full screen':'Full screen';a.setAttribute('aria-label',a.dataset.tip);return 1}
 if(k==='dvopen'){openDV(r.id,null);return 1}
 return 0}

/* ---- document view ---- */
let DVJ=null;
const dvDocs=()=>ROWS.filter(r=>r.kind==='file'&&F[r.id]&&!F[r.id].unr);
function dvStat(r){let ok=0,fl=0,nr=0;COLS.forEach(c=>{const o=OVR[key(r,c)]||{};if(o.ok)ok++;if(o.flag)fl++;if(needsRv(o))nr++});return {ok,fl,nr}}
const dvAns=r=>COLS.filter(c=>{const x=cellVal(r,c);return !x.skip});
function openDV(id,ck){if(!rowBy(id))return;const r=rowBy(id);const first=ck||DVJ||(dvAns(r).find(c=>needsRv(OVR[key(r,c)]))||dvAns(r)[0]||COLS[0]).k;DV={id,k:first,open:ck||DVJ?first:null,z:1,sw:false,swf:'all',swq:'',ed:false,undo:null};if(side){side=null;paintSide()}drawDV()}
function closeDV(){DV=null;drawDV();redrawTable()}
function dvItem(r,c){const k=key(r,c),x=cellVal(r,c),o=OVR[k]||{};const on=DV.open===c.k;const nr=needsRv(o)&&!o.ok;
 const val=x.skip?'<span class="mut">Not run</span>':pillC(c,x.v)?`${pillH(c,x.v)}`:esc(x.v);
 const CI=P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.5 12.2l2.4 2.3 4.6-4.8"/>');
 let h=`<div class="ra dva${on?' open on':''}${DV.k===c.k?' cur':''}" data-dk="${c.k}"><div class="ra-h" data-d="tog" role="button" aria-expanded="${on}"><span class="ra-ic">${TYPES[c.t]?TYPES[c.t][1]:''}</span><span class="ra-l">${esc(c.l)}</span>${on&&nr?'<i class="ra-hd" role="img" aria-label="Needs review" data-tip="Needs review"></i>':''}<span class="sp"></span>${!on&&nr?'<i class="ra-d"></i>':''}${!on&&o.ok?`<i class="ra-ok" aria-label="Verified">${ic.check}</i>`:''}${!on&&o.flag?`<i class="ra-fg" aria-label="Flagged">${ic.flag}</i>`:''}${!on?raCC(k):''}<span class="ra-act">${raCB(k)}<button data-d="ver" class="${o.ok?'on ok':''}" aria-label="Verify" data-tip="${o.ok?'Verified':'Verify'}">${CI}</button><button data-d="flag" class="${o.flag?'on fg':''}" aria-label="Flag" data-tip="${o.flag?'Flagged':'Flag'}">${ic.flag}</button>${on&&srcFor(r,c)[0]?`<button data-d="rr" class="ra-rr" aria-label="Run again" data-tip="Run answer and reasoning again">${ic.redo}</button>`:''}</span><span class="ra-ch">${ic.chev}</span></div>`;
 if(!on)return h+`<div class="ra-v">${val}</div></div>`;
 const st=o.ok?`<span class="cp-st ok">${ic.check}Verified by ${esc(String(o.ok).split(',')[0])}</span>`:o.flag?`<span class="cp-st fg">${ic.flag}Flagged</span>`:nr?'<span class="cp-st nr"><i></i>Needs review</span>':'';
 h+=`<div class="ra-b"><div class="ra-asec"><div class="ra-s"><span>Answer</span>${st}<span class="sp"></span>${DV.ed?'':`<button class="ra-e" data-d="ed" aria-label="Edit answer" data-tip="Edit">${ic.edit}</button>`}</div>`;
 if(DV.ed)h+=`<form class="ced2 cp-ed" data-dvf><textarea rows="1" aria-label="Answer">${esc(x.v)}</textarea><div><button type="button" class="rv-btn" data-d="edx">Cancel</button><button class="rv-btn dark">Save</button></div></form>`;
 else h+=`<div class="ra-v big${String(x.v).length>40?' long':''}">${val}</div>`;
 h+='</div>';
 const s0=srcFor(r,c)[0];
 if(s0)h+=`<div class="ra-s"><span>Reasoning</span></div><p class="ra-r">${raHL(k,reasonTxt(r,c,x,o))}</p>`;
 return h+raCmH(k)+'</div></div>'}
function dvSwH(){const q=DV.swq.toLowerCase();const ds=dvDocs().filter(r=>{const s=dvStat(r);return (DV.swf==='all'||(DV.swf==='nr'?s.nr:s.fl))&&(!q||F[r.id].n.toLowerCase().includes(q))});
 return `<div class="menu dv-sw"><label class="dsq">${ic.search}<input placeholder="Search documents" aria-label="Search documents" value="${esc(DV.swq)}"></label><div class="seg txt dsf">${[['all','All'],['nr','Needs review'],['fl','Flagged']].map(t=>`<button class="${DV.swf===t[0]?'on':''}" data-d="swf" data-f="${t[0]}">${t[1]}</button>`).join('')}</div><div class="dsl">${ds.length?ds.map(r=>{const s=dvStat(r);return `<button class="row${r.id===DV.id?' cur':''}" data-d="go" data-id="${r.id}">${FTname?FTname(fxn(F[r.id]),16):ldoc}<span class="t">${esc(F[r.id].n)}</span>${s.fl?`<i class="mk fg">${ic.flag}</i>`:s.nr?'<i class="mk nr"></i>':''}</button>`}).join(''):'<p class="none2">No documents here</p>'}</div></div>`}
function drawDV(){let el=document.querySelector('.dv');if(!DV){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.className='rvm dv';RTM_L.appendChild(el);el.addEventListener('click',dvClick);el.addEventListener('input',dvInput);el.addEventListener('submit',dvSubmit)}
 const r=rowBy(DV.id);if(!r){closeDV();return}const f=F[r.id];const c=colBy(DV.k)||COLS[0];const o=OVR[key(r,c)]||{};const st=dvStat(r);const ans=dvAns(r);
 const todo=ans.filter(cc=>{const y=cellVal(r,cc);return !y.mut&&!(OVR[key(r,cc)]||{}).ok});const allOk=!todo.length;
 const s0=srcFor(r,c)[0];const pg=(s0&&(s0[1].match(/p\. (\d+)/)||[])[1])||1;const docsN=dvDocs();const di=docsN.findIndex(x=>x.id===r.id);
 const strip=[st.ok?`<span class="ok">${ic.check}${st.ok} verified</span>`:'',st.fl?`<span class="fg">${ic.flag}${st.fl} flagged</span>`:'',st.nr?`<span class="nr"><i></i>${st.nr} need${st.nr===1?'s':''} review</span>`:''].filter(Boolean).join('<em>·</em>');
 const keepScroll=(el.querySelector('.dv-l')||{}).scrollTop||0,keepDoc=(el.querySelector('.rvm-doc')||{}).scrollTop||0;
 const I=d=>P(`<path d="${d}"/>`);
 el.innerHTML=`<div class="rvm-g"><div class="dv-left"><div class="rvm-tb dv-tb"><button class="dv-crumb" data-d="back" data-tip="Back to the table (Esc)">${esc(RTTL)}</button><span class="dv-sep">/</span><div class="dv-nmw"><button class="dv-nm" data-d="sw" aria-haspopup="menu" aria-expanded="${DV.sw}"><b>${esc(f.n)}</b><span class="rvm-ext">${(f.x||'pdf').toUpperCase()}</span>${P('<path d="m7 10 5 5 5-5"/>')}</button>${DV.sw?dvSwH():''}</div><span class="sp"></span><button class="rq-ib" data-d="chat" aria-label="Ask about this document" data-tip="Ask about this document (${/Mac/.test(navigator.platform)?'⌘':'Ctrl '}J)">${ic.chat}</button><button class="rq-ib" data-d="dl" aria-label="Download" data-tip="Download">${I('M12 4v11M7 10l5 5 5-5M5 19.5h14')}</button></div><div class="rvm-doc">${docPagesH(r,c,o,DV.z)}</div></div>
 <aside class="rvm-s dv-s ra-p"><div class="ra-top"><button class="dv-ah" data-d="jm" aria-haspopup="menu"><b>Answers</b><em>${ans.length}</em>${P('<path d="m7 10 5 5 5-5"/>')}</button>${DV.jm?`<div class="menu ra-jm dv-jm">${ans.map(cc=>`<button class="row" data-d="jk" data-k="${cc.k}"><span class="t">${esc(cc.l)}</span></button>`).join('')}</div>`:''}<span class="sp"></span><button class="dv-asb" data-d="asg" aria-label="${ASG[r.id]?'Assigned to '+esc(ASG[r.id]):'Assign'}" data-tip="${ASG[r.id]?'Assigned to '+esc(ASG[r.id]):'Assign'}">${ASG[r.id]?`<span class="ini2">${RTM_INI2(ASG[r.id])}</span>`:P('<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.2 2"/><circle cx="12" cy="10" r="2.6"/><path d="M7.6 17.2c1-1.9 2.6-2.9 4.4-2.9s3.4 1 4.4 2.9"/>')}${P('<path d="m7 10 5 5 5-5"/>')}</button><button class="rv-btn${allOk?' done':''}" data-d="vall">${P('<path d="M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM8.5 12.2l2.4 2.3 4.6-4.8"/>')}${allOk?'All verified':'Verify all'}</button></div>
 <div class="dv-l">${ans.map(cc=>dvItem(r,cc)).join('')}</div></aside></div>`;
 const sv=el.querySelector('.dv-l');if(sv)sv.scrollTop=keepScroll;if(DV.scroll===false){const dd=el.querySelector('.rvm-doc');if(dd)dd.scrollTop=keepDoc}
 requestAnimationFrame(()=>{const d=el.querySelector('.rvm-doc'),h=el.querySelector('.rvm-doc .hlx');if(d&&h&&DV.scroll!==false)d.scrollTo({top:Math.max(0,d.scrollTop+h.getBoundingClientRect().top-d.getBoundingClientRect().top-160),behavior:DV.sm?'smooth':'auto'});DV.scroll=true;DV.sm=true;const i=el.querySelector('.dv-sw input');if(i&&DV.swfocus){i.focus();i.setSelectionRange(i.value.length,i.value.length)}})}
function dvSet(c,fn){const r=rowBy(DV.id);const k=key(r,colBy(c));const o=OVR[k]=OVR[k]||{};const was=!!(o.ok||o.flag);fn(o,k);redrawTable();
 if(!was&&(o.ok||o.flag)){const ans=dvAns(r);const i=ans.findIndex(cc=>cc.k===c);const nx=ans.slice(i+1).concat(ans.slice(0,i)).find(cc=>{const y=cellVal(r,cc),oo=OVR[key(r,cc)]||{};return !y.skip&&!oo.ok&&!oo.flag});
  if(nx){DV.open=nx.k;DV.k=nx.k;DV.ed=false;DV.pg=null;DV.scroll=true;drawDV();requestAnimationFrame(()=>{const l=document.querySelector('.dv .dv-l'),it=l&&l.querySelector(`[data-dk="${nx.k}"]`);if(l&&it)l.scrollTo({top:Math.max(0,l.scrollTop+it.getBoundingClientRect().top-l.getBoundingClientRect().top),behavior:'smooth'})});return}}
 DV.scroll=false;drawDV()}
function dvClick(e){const b=e.target.closest('[data-d]');const r=rowBy(DV.id);
 if(!b){if(DV.jm){DV.jm=false;DV.scroll=false;drawDV()}if(DV.sw&&!e.target.closest('.dv-sw')){DV.sw=false;DV.scroll=false;drawDV()}const pm=root.querySelector('[data-rm]');if(pm&&!pm.hidden&&!e.target.closest('[data-rm]'))pm.hidden=true;return}
 const d=b.dataset.d,item=b.closest('[data-dk]'),ck=item&&item.dataset.dk;
 if(d!=='sw'&&d!=='swf'&&!b.closest('.dv-sw')&&DV.sw){DV.sw=false}
 if(d==='back'){closeDV();return}
 if(d==='chat'){const nm=F[DV.id]?F[DV.id].n:'';closeDV();askDoc(nm);return}
 if(d==='jm'){e.stopPropagation();DV.jm=!DV.jm;DV.scroll=false;drawDV();return}
 if(d==='jk'){const v=b.dataset.k;DV.jm=false;DVJ=v;DV.k=v;DV.open=v;DV.pg=null;drawDV();const it=document.querySelector(`.dv [data-dk="${v}"]`);it&&it.scrollIntoView({block:'nearest'});return}
 if(d==='sw'){e.stopPropagation();DV.sw=!DV.sw;DV.swfocus=DV.sw;DV.scroll=false;drawDV();return}
 if(d==='swf'){DV.swf=b.dataset.f;DV.scroll=false;drawDV();return}
 if(d==='go'){DV.sw=false;openDV(b.dataset.id,null);return}
 if(d==='tog'){DV.open=DV.open===ck?null:ck;DV.k=ck;DV.ed=false;DV.pg=null;DV.scroll=DV.open===ck;drawDV();return}
 if(d==='src'){DV.k=ck;DV.pg=null;DV.scroll=true;drawDV();const h=document.querySelector('.dv .hlx');if(h){h.classList.remove('flash');void h.offsetWidth;h.classList.add('flash')}return}
 if(d==='ver'){dvSet(ck,(o,k)=>{if(o.ok){delete o.ok;hpush(k,[ME,'removed the verification','Just now',null])}else{o.ok=ME+', just now';o.flag=false;hpush(k,[ME,'verified','Just now',null])}});return}
 if(d==='flag'){dvSet(ck,(o,k)=>{o.flag=!o.flag;if(o.flag)delete o.ok;hpush(k,[ME,o.flag?'flagged the answer':'removed the flag','Just now',null])});return}
 if(d==='ed'){DV.ed=true;DV.scroll=false;drawDV();const i=document.querySelector('.dv [data-dvf] textarea');if(i){const fit=()=>{i.style.height='auto';i.style.height=i.scrollHeight+'px'};fit();i.addEventListener('input',fit);i.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();i.form.requestSubmit()}if(ev.key==='Escape'){ev.stopPropagation();DV.ed=false;DV.scroll=false;drawDV()}});i.focus();i.setSelectionRange(i.value.length,i.value.length)}return}
 if(d==='edx'){DV.ed=false;DV.scroll=false;drawDV();return}
 if(d==='rr'){const k=key(r,colBy(ck));BUSYK.add(k);b.classList.add('spin');setTimeout(()=>{BUSYK.delete(k);redrawTable();DV.scroll=false;drawDV();rvToast('Clavia read the document again. The answer did not change.')},1100);return}
 if(d==='vall'){const ans=dvAns(r);const todo=ans.filter(cc=>{const y=cellVal(r,cc);return !y.mut&&!(OVR[key(r,cc)]||{}).ok});
  if(!todo.length&&DV.undo&&DV.undo.length){DV.undo.forEach(k=>{if(OVR[k])delete OVR[k].ok});DV.undo=null}
  else{DV.undo=todo.map(cc=>key(r,cc));DV.undo.forEach(k=>{const o=OVR[k]=OVR[k]||{};o.ok=ME+', just now';o.flag=false;hpush(k,[ME,'verified','Just now',null])})}
  DV.scroll=false;redrawTable();drawDV();return}
 if(d==='asg'){e.stopPropagation();const m=root.querySelector('[data-rm]');RTM_L.appendChild(m);m.dataset.kind='asg';m.innerHTML=asgMenuH([r.id]);m.dataset.ids=r.id;m.hidden=false;setTimeout(()=>{const q=m.querySelector('.asg-s input');q&&q.focus()},20);m.classList.add('fixed');const rc=b.getBoundingClientRect();m.style.left=Math.min(rc.left,innerWidth-m.offsetWidth-12)+'px';m.style.top=(rc.bottom+6)+'px';
  const done=ev=>{const it=ev.target.closest('[data-a="asp"]');if(it){ev.stopPropagation();setAsg([r.id],it.dataset.n)}if(it||!ev.target.closest('[data-rm]')){m.hidden=true;m.classList.remove('fixed');root.appendChild(m);document.removeEventListener('click',done,true)}};setTimeout(()=>document.addEventListener('click',done,true),0);return}
 if(d==='zi'||d==='zo'){DV.z=Math.max(.7,Math.min(1.5,+(DV.z+(d==='zi'?.1:-.1)).toFixed(1)));DV.scroll=false;drawDV();return}
 if(d==='pp'||d==='pn'){const f=F[r.id];const s0=srcFor(r,colBy(DV.k))[0];const cur=DV.pg||+((s0&&(s0[1].match(/p\. (\d+)/)||[])[1])||1);DV.pg=Math.max(1,Math.min(f.p||1,cur+(d==='pn'?1:-1)));DV.scroll=false;drawDV();const dd=document.querySelector('.dv .rvm-doc');if(dd)dd.scrollBy({top:d==='pn'?420:-420,behavior:'smooth'});return}
 if(d==='dl'){rvToast(`Downloaded ${F[r.id].n}`);return}
}
function dvInput(e){if(e.target.closest('.dsq')){DV.swq=e.target.value;DV.scroll=false;DV.swfocus=true;drawDV();return}
 if(e.target.matches('select[data-d="jump"]')){const v=e.target.value;if(!v)return;DVJ=v;DV.k=v;DV.open=v;DV.pg=null;drawDV();const it=document.querySelector(`.dv [data-dk="${v}"]`);it&&it.scrollIntoView({block:'nearest'});rvToast(`The next documents you open start on ${colBy(v).l}`)}}
function dvSubmit(e){const fm=e.target.closest('[data-dvf]');if(!fm)return;e.preventDefault();const v=fm.querySelector('textarea,input').value.trim();const r=rowBy(DV.id),c=colBy(DV.open);const k=key(r,c);if(v&&v!==cellVal(r,c).v){const o=OVR[k]=OVR[k]||{};o.val=v;o.vs=null;hpush(k,[ME,'edited the answer','Just now',v])}DV.ed=false;DV.scroll=false;redrawTable();drawDV()}
document.addEventListener('keydown',e=>{if(!DV||e.target.matches('input,textarea,select'))return;if(e.key==='Escape'){e.preventDefault();if(DV.sw){DV.sw=false;DV.scroll=false;drawDV()}else closeDV()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&RTM_BCL.contains('rv-full')&&!DV&&!RVM&&!e.target.matches('input,textarea,[contenteditable="true"]')&&root.querySelector('.rt')){RTM_BCL.remove('rv-full');const b=root.querySelector('[data-a="fs"]');if(b){b.innerHTML=FSI();b.dataset.tip='Full screen'}}});
root.addEventListener('change',e=>{const rw=e.target.closest('[data-pop] .rlr');if(!rw||e.target.dataset.f==='v')return;const f=RFD[+rw.dataset.i];f[e.target.dataset.f]=e.target.value;if(e.target.dataset.f==='c'&&f.c==='__doc'&&!['has','not'].includes(f.op))f.op='has';root.querySelector('[data-pop]').innerHTML=rlfH()});
root.addEventListener('input',e=>{const rw=e.target.closest('[data-pop] .rlr');if(rw&&e.target.dataset.f==='v')RFD[+rw.dataset.i].v=e.target.value;const tq=e.target.closest('[data-pop] .tpq');if(tq){const q=e.target.value.toLowerCase();root.querySelectorAll('[data-pop] .tpi').forEach((el,i)=>el.hidden=!TPLS[i][0].toLowerCase().includes(q))}});
root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('[data-pop] .rlr')){e.preventDefault();root.querySelector('[data-pop] [data-a="rlapply"]').click()}});
document.addEventListener('mousedown',e=>{const m=root.querySelector('[data-pop]');if(m&&!m.hidden&&!e.target.closest('[data-pop],[data-a="rlf"],[data-a="tplm"]'))m.hidden=true});
document.addEventListener('click',e=>{const m=root.querySelector('[data-rm]');if(m&&!m.hidden&&!m.classList.contains('fixed')&&!e.target.closest('[data-rm],[data-a="rmenu"],[data-a="sasg"],[data-a="afm"],[data-a="rma"],[data-a="asgall"]'))m.hidden=true},true);

/* ---- preview a new column on 5 rows ---- */
function previewEditor(){const ct=ced.querySelector('.ct');const l=(ct?ct.value:ED.l).trim()||'Untitled column';ED.l=l;
 const spec={l,t:ED.t,q:ED.q,dep:ED.dep||undefined,opts:(ED.t==='pick'||ED.t==='multi')?ED.opts.map(o=>({...o})):undefined,cur:ED.t==='money'?ED.cur:undefined,dfmt:ED.t==='date'?ED.dfmt:undefined,cond:ED.dep?ED.cond:undefined,file:ED.file||undefined};
 let k=ED.pk;if(!k){k='c'+(++uid);ED.pk=k;COLS.push(Object.assign({k,preview:true},spec));GHOST=null}else Object.assign(colBy(k),spec);
 CUST[k]=genCustom(spec);const ids=ROWS.slice(0,5).map(r=>r.id);busyCols.add(k);ids.forEach(id=>BUSYC.add(id+':'+k));ED.pvb=true;redrawTable();
 ED.anchor=root.querySelector(`.rt .h [data-col="${k}"]`)||ED.anchor;drawEditor();placeEditor();
 let i=0;const step=()=>{BUSYC.delete(ids[i]+':'+k);i++;if(i>=ids.length){busyCols.delete(k);ED&&(ED.pvb=false);redrawTable();root.querySelectorAll(`[data-cell$=":${k}"] .v`).forEach(v=>v.classList.add('fresh'));if(ED){ED.anchor=root.querySelector(`.rt .h [data-col="${k}"]`)||ED.anchor;drawEditor();placeEditor()}return}redrawTable();setTimeout(step,240)};setTimeout(step,600)}


/* ---- rule filters, templates, assign all ---- */
const RLOP=[['has','contains'],['is','is'],['not','is not'],['empty','is empty'],['nr','needs review'],['ok','is verified'],['fl','is flagged']];
function rlMatch(r,f){if(f.c==='__doc'){const n=(r.kind==='group'?r.name:F[r.id].n).toLowerCase();return f.op==='not'?!n.includes((f.v||'').toLowerCase()):n.includes((f.v||'').toLowerCase())}
 const c=colBy(f.c);if(!c)return true;if(r.kind==='file'&&F[r.id]&&F[r.id].unr)return false;const x=cellVal(r,c),o=OVR[key(r,c)]||{},v=String(x.v||'').toLowerCase(),q=(f.v||'').toLowerCase();
 switch(f.op){case 'has':return v.includes(q);case 'is':return v===q;case 'not':return v!==q;case 'empty':return !!x.mut||!v||v==='—';case 'nr':return needsRv(o);case 'ok':return !!o.ok;case 'fl':return !!o.flag}return true}
function rlfH(){const rows=RFD.map((f,i)=>`<div class="rlr" data-i="${i}"><span class="rlw">${i?'And':'Where'}</span><label class="rls"><select data-f="c">${[['__doc','Document']].concat(COLS.map(c=>[c.k,c.l])).map(o=>`<option value="${o[0]}"${f.c===o[0]?' selected':''}>${esc(o[1])}</option>`).join('')}</select>${P('<path d="m7 10 5 5 5-5"/>')}</label><label class="rls"><select data-f="op">${RLOP.filter(o=>f.c!=='__doc'||['has','not'].includes(o[0])).map(o=>`<option value="${o[0]}"${f.op===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select>${P('<path d="m7 10 5 5 5-5"/>')}</label>${['has','is','not'].includes(f.op)?`<input data-f="v" placeholder="Type a value" value="${esc(f.v||'')}">`:'<span class="rlnov"></span>'}<button class="rlx" data-a="rldel" aria-label="Remove condition" data-tip="Remove">${ic.x}</button></div>`).join('');
 return `<div class="rlh"><b>Filter</b><span class="sp"></span><button class="rl-clr" data-a="rlclr">Clear all</button></div><div class="rlb">${rows}</div><div class="rlf"><button class="rl-add" data-a="rladd">${ic.plus}Add condition</button><span class="sp"></span><button class="rv-btn dark" data-a="rlapply">Apply</button></div>`}
const TPLS=[['Renewal basics',[['Expiry','date','When does the current term end?'],['Auto-renewal','text','Does it renew on its own, and on how much notice?'],['Notice period','text','How much notice is needed to stop a renewal?'],['Price increases','text','Can the price go up at renewal?'],['Termination for convenience','text','Can either side end it early without cause?'],['Renewal owner','text','Who on our side owns the renewal?']]],
 ['Supplier basics',[['Liability cap','text','What is the cap on the supplier’s liability?'],['Indemnities','text','What does the supplier indemnify us for?'],['Service levels','text','What service levels apply, and what are the credits?'],['Data protection','yn','Is there a DPA or equivalent terms?'],['Subcontracting','text','Can the supplier subcontract, and on what terms?'],['Insurance','text','What insurance must the supplier carry?']]],
 ['Change of control',[['Change of control','cls','What happens to this agreement if the company is acquired?'],['Assignment','text','Can the agreement be assigned without consent?'],['Consent needed','yn','Is the other side’s consent needed for a change of control?'],['Notice of change','text','Who must be told about a change of control, and when?'],['Termination right','text','Does a change of control let either side end it?']]],
 ['Contract basics',[['Counterparty','text','Who is the other party?'],['Agreement type','cls','What kind of agreement is this?'],['Effective date','date','When does the agreement start?'],['Governing law','text','Which law governs the agreement?'],['Liability cap','text','What is the cap on liability?'],['Signed','yn','Is the agreement signed by both sides?']]]];
let TPS=new Set(),TPO=null;
function tplH(){return `<div class="rlh"><b>Add template</b><span class="sp"></span><button class="rlx" data-a="tpclose" aria-label="Close">${ic.x}</button></div><label class="tpq">${ic.search}<input placeholder="Search templates" aria-label="Search templates"></label><div class="tpl-l">${TPLS.map((t,i)=>{const have=t[1].filter(c=>COLS.some(x=>x.l===c[0])).length;return `<div class="tpi${TPO===i?' open':''}"><div class="tpr"><button class="cbx4${TPS.has(i)?' on':''}" data-a="tps" data-i="${i}" aria-label="Choose ${esc(t[0])}">${ic.check}</button><button class="tpn" data-a="tpo" data-i="${i}"><b>${esc(t[0])}</b><small>${t[1].length} columns${have?` · ${have} already in the table`:''}</small></button><button class="tpc" data-a="tpo" data-i="${i}" aria-label="Show columns">${P('<path d="m7 10 5 5 5-5"/>')}</button></div>${TPO===i?`<ul>${t[1].map(c=>`<li${COLS.some(x=>x.l===c[0])?' class="have"':''}>${TYPES[c[1]][1]}${esc(c[0])}</li>`).join('')}</ul>`:''}</div>`}).join('')}</div><div class="rlf"><span class="tpsum">${TPS.size?`${[...TPS].reduce((n,i)=>n+TPLS[i][1].filter(c=>!COLS.some(x=>x.l===c[0])).length,0)} new columns`:''}</span><span class="sp"></span><button class="rv-btn" data-a="tpclose">Cancel</button><button class="rv-btn dark" data-a="tpadd"${TPS.size?'':' disabled'}>Add</button></div>`}
function popAt(a,html,w){const m=root.querySelector('[data-pop]');m.innerHTML=html;m.style.width=(w||420)+'px';m.hidden=false;const rc=a.getBoundingClientRect(),rr=root.getBoundingClientRect();m.style.left=Math.max(12,Math.min(rc.left-rr.left,root.clientWidth-m.offsetWidth-12))+'px';m.style.top=(rc.bottom-rr.top+6)+'px';m.dataset.for=a.dataset.a;return m}
function popClose(){const m=root.querySelector('[data-pop]');if(m)m.hidden=true}

function vwmH(){const it=(a,l,on,extra='')=>`<button class="row${on?' cur':''}" data-a="${a}"${extra}><span class="t">${l}</span><span class="tick">${ic.check}</span></button>`;
 return `${it(WRP?'wr1':'wr2','Wrap text',WRP)}${it(view==='fold'?'vflat':'vfold','Group by folder',view==='fold')}`}
function rtAction(k,a,e){const m=root.querySelector('[data-pop]');
 if(k==='hist'&&side){CMT='hs';openSide('cm:'+side.replace(/^cm:/,''));return 1}
 if(k==='allcm'&&side){CMT='cm';CMF='all';openSide('cm:'+side.replace(/^cm:/,''));return 1}
 if(k==='cmtab'){CMT=a.dataset.t;paintSide();return 1}
 if(k==='cmf'){CMF=a.dataset.f;paintSide();return 1}
 if(k==='cmres'&&side){const kk=side.slice(3);const m=(OVR[kk].cm||[])[+a.dataset.i];if(m){m[3]=m[3]?null:ME;hpush(kk,[ME,m[3]?'resolved a comment':'reopened a comment','Just now',null])}redrawTable();paintSide();return 1}
 if(k==='cmrep'&&side){const ta=root.querySelector('.rv-side .cbox textarea');if(ta){ta.value='@'+a.dataset.n+' ';ta.focus();ta.dispatchEvent(new Event('input'))}return 1}
 if(k==='cmback'&&side){openSide(side.slice(3));return 1}
 if(k==='vwm'){e.stopPropagation();const rm=root.querySelector('[data-rm]');if(!rm.hidden&&rm.dataset.ids==='vw'){rm.hidden=true;return 1}rm.dataset.kind='vw';showRM(a,vwmH(),['vw']);const rr=root.getBoundingClientRect(),ar=a.getBoundingClientRect();rm.style.left=Math.max(8,ar.right-rr.left-rm.offsetWidth)+'px';return 1}
 if(k==='rlf'){e.stopPropagation();if(!m.hidden&&m.dataset.for==='rlf'){popClose();return 1}RFD=RLF.length?RLF.map(f=>({...f})):[{c:COLS[0]?COLS[0].k:'__doc',op:'has',v:''}];popAt(a,rlfH(),480);return 1}
 if(k==='rladd'){e.stopPropagation();RFD.push({c:COLS[0]?COLS[0].k:'__doc',op:'nr',v:''});m.innerHTML=rlfH();return 1}
 if(k==='rldel'){e.stopPropagation();RFD.splice(+a.closest('.rlr').dataset.i,1);if(!RFD.length)RFD.push({c:'__doc',op:'has',v:''});m.innerHTML=rlfH();return 1}
 if(k==='rlclr'){RLF=[];popClose();redrawTable();refreshBar();return 1}
 if(k==='rlapply'){RLF=RFD.filter(f=>!['has','is','not'].includes(f.op)||(f.v||'').trim());popClose();redrawTable();refreshBar();return 1}
 if(k==='rlclose'||k==='tpclose'){popClose();return 1}
 if(k==='tplm'){e.stopPropagation();if(!m.hidden&&m.dataset.for==='tplm'){popClose();return 1}TPS=new Set();TPO=null;popAt(a,tplH(),380);return 1}
 if(k==='tps'){e.stopPropagation();const i=+a.dataset.i;TPS.has(i)?TPS.delete(i):TPS.add(i);m.innerHTML=tplH();return 1}
 if(k==='tpo'){e.stopPropagation();const i=+a.dataset.i;TPO=TPO===i?null:i;m.innerHTML=tplH();return 1}
 if(k==='tpadd'){const add=[];[...TPS].forEach(i=>TPLS[i][1].forEach(c=>{if(!COLS.some(x=>x.l===c[0])&&!add.some(x=>x[0]===c[0]))add.push(c)}));popClose();if(!add.length){rvToast('Those columns are already in the table');return 1}
  const ks=add.map(c=>{const k2='c'+(++uid);const spec={l:c[0],t:c[1],q:c[2]};COLS.push(Object.assign({k:k2,fresh:true},spec));CUST[k2]=genCustom(spec);busyCols.add(k2);ROWS.forEach(r=>BUSYC.add(r.id+':'+k2));return k2});
  redrawTable();const wrap=root.querySelector('.rv-wrap');wrap&&wrap.scrollTo({left:wrap.scrollWidth,behavior:'smooth'});
  let i=0;const step=()=>{const r=ROWS[i];if(!r){ks.forEach(x=>busyCols.delete(x));redrawTable();rvToast(`Added ${add.length} column${add.length>1?'s':''} from the template`);return}ks.forEach(x=>BUSYC.delete(r.id+':'+x));i++;redrawTable();setTimeout(step,140)};setTimeout(step,500);return 1}
 if(k==='asgall'){e.stopPropagation();const rm=root.querySelector('[data-rm]');const ids=(sel.size?[...sel]:rowsInView().map(r=>r.id));rm.dataset.kind='asg';showRM(a,asgMenuH(ids).replace(/<div class="mh">Assign [^<]*<\/div>/,`<div class="mh">Assign ${ids.length} row${ids.length>1?'s':''} to</div>`),ids);return 1}
 return 0}
function refreshBar(){const b=root.querySelector('[data-a="rlf"]');if(b){b.classList.toggle('set',!!RLF.length);b.innerHTML=`${ic.filter}Filter${RLF.length?`<em>${RLF.length}</em>`:''}`}}


function addColSpec(spec,delay){const k='c'+(++uid);COLS.push(Object.assign({k,fresh:true},spec));CUST[k]=genCustom(spec);busyCols.add(k);ROWS.forEach(r=>BUSYC.add(r.id+':'+k));
 const ids=ROWS.map(r=>r.id);let i=0;const step=()=>{i++;if(i>=ids.length){ids.forEach(id=>BUSYC.delete(id+':'+k));busyCols.delete(k);const c=colBy(k);c&&delete c.fresh;redrawTable();return}BUSYC.delete(ids[i-1]+':'+k);redrawTable();setTimeout(step,220)};setTimeout(step,700+(delay||0));return k}
const ACBANK=[
 ['Governing law','text','Which law governs this agreement, and where are disputes heard?',/law|jurisdic|dispute|court|basic/],
 ['Auto-renewal','yn','Does the agreement renew on its own at the end of the term?',/renew|term|expir|basic/],
 ['Price increases','text','Can the supplier raise prices during the term, and is there a cap?',/price|fee|cost|commercial|money/],
 ['Termination for convenience','cls','Can either side end the agreement without cause: neither, us only, or either party?',/terminat|exit|convenience|end/],
 ['Assignment','cls','Can the agreement be transferred without consent: free, to affiliates, or consent needed?',/assign|transfer|change of control|acqui|deal|m&a/],
 ['Data protection','yn','Is there a data processing agreement or equivalent terms?',/data|privacy|gdpr|dpa|security/],
 ['Indemnities','text','What does each side indemnify the other for?',/indemn|liab|risk|cap/],
 ['Insurance','text','What insurance must the supplier carry, and at what level?',/insur|risk|liab/],
 ['Service levels','text','What service levels apply, and what credits are due if they are missed?',/sla|service|uptime|level|perform/],
 ['Exclusivity','yn','Does the agreement give anyone exclusivity or limit who we can work with?',/exclusiv|compet|restrict|non-?compete/],
 ['Effective date','date','When did the agreement start?',/date|start|effective|basic|term/],
 ['Persons mentioned','text','List the names of everyone mentioned in the document, such as signatories and contacts.',/person|people|name|party|parties|signator|contact/]];
let ACM=null;
function openACM_old(){ACM={tab:'gen',q:'',st:'idle',items:[],sel:new Set(),man:[{l:'',t:'text',q:''}]};drawACM();setTimeout(()=>document.querySelector('.acm textarea')?.focus(),30)}
function closeACM(){ACM=null;document.querySelector('.acm-bg')?.remove()}
function drawACM(){let bg=document.querySelector('.acm-bg');if(!ACM){bg&&bg.remove();return}
 if(!bg){bg=document.createElement('div');bg.className='acm-bg';RTM_L.appendChild(bg);bg.addEventListener('click',acmClick);bg.addEventListener('input',acmInput);bg.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeACM()}if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&e.target.matches('textarea'))acmGen()})}
 const FE=P('<path d="M19.5 4.5c-6 .5-10 4-11.5 9.5L6 19.5"/><path d="M8.5 14c2.5.3 5-.6 7-2.6"/>');const tl=k=>k==='text'?'Free text':TYPES[k][0];
 const manOk=ACM.man.filter(m=>m.l.trim()||m.q.trim());const n=ACM.tab==='gen'?ACM.sel.size:manOk.length;let body='';
 if(ACM.st==='busy')body=`<div class="acm-busy"><span class="acm-sp"></span>Reading ${ROWS.length} documents to suggest columns…</div>`;
 else if(ACM.st==='done')body=`<div class="acm-lh"><span>${ACM.items.length} suggested columns</span><span class="sp"></span><button class="acm-lk" data-x="all">${n===ACM.items.length?'Clear all':'Select all'}</button></div><div class="acm-list">${ACM.items.map((it,i)=>`<label class="acm-it${ACM.sel.has(i)?' on':''}"><input type="checkbox" data-x="tog" data-i="${i}"${ACM.sel.has(i)?' checked':''}><span class="acm-cb">${ic.check}</span><span class="acm-b"><span class="acm-n"><input class="acm-nm" data-i="${i}" value="${esc(it.l)}" aria-label="Column name"><span class="acm-t">${TYPES[it.t][1]}${tl(it.t)}<select data-i="${i}" aria-label="Answer type">${Object.keys(TYPES).map(k=>`<option value="${k}"${k===it.t?' selected':''}>${tl(k)}</option>`).join('')}</select></span></span><span class="acm-q">${esc(it.q)}</span></span></label>`).join('')}</div>`;
 const tabs=`<div class="acm-tabs"><button class="${ACM.tab==='gen'?'on':''}" data-x="tab" data-t="gen">${FE}Generate with Clavia</button><button class="${ACM.tab==='man'?'on':''}" data-x="tab" data-t="man">${ic.edit}Write them yourself</button></div>`;
 const man=`<div class="acm-list acm-man">${ACM.man.map((m,i)=>`<div class="acm-mr"><div class="acm-mh"><span class="acm-no">${i+1}</span><input class="acm-ml" data-i="${i}" value="${esc(m.l)}" placeholder="Column name" aria-label="Column name"><span class="acm-t">${TYPES[m.t][1]}${tl(m.t)}${P('<path d="m7 10 5 5 5-5"/>')}<select data-i="${i}" data-m="1" aria-label="Answer type">${Object.keys(TYPES).map(k=>`<option value="${k}"${k===m.t?' selected':''}>${tl(k)}</option>`).join('')}</select></span>${ACM.man.length>1?`<button class="acm-rm" data-x="rm" data-i="${i}" aria-label="Remove column" data-tip="Remove">${ic.x}</button>`:''}</div><textarea class="acm-mq" data-i="${i}" rows="2" placeholder="What should Clavia find in each document? Use @ to mention a column.">${esc(m.q)}</textarea></div>`).join('')}<button class="acm-more" data-x="more">${ic.plus}Add another column</button></div>`;
 bg.innerHTML=`<div class="acm" role="dialog" aria-label="Add columns"><div class="acm-h"><div><b>Add columns</b><p>Each column is a question Clavia asks of every document.</p></div><button class="acm-x" data-x="close" aria-label="Close">${ic.x}</button></div>${tabs}
 ${ACM.tab==='man'?man:`<div class="acm-box"><textarea rows="2" placeholder="Describe what you want to find, e.g. renewal terms and liability caps">${esc(ACM.q)}</textarea><div class="acm-bf"><span class="acm-hint">${ACM.st==='done'?'Refine the description to get different columns':'⌘ Enter to generate'}</span><span class="sp"></span><button class="acm-gen${ACM.q.trim()?' ready':''}" data-x="gen">${FE}${ACM.st==='done'?'Regenerate':'Generate'}</button></div></div>
 ${body}`}
 <div class="acm-f">${ACM.tab==='gen'&&ACM.st==='done'?`<button class="acm-own" data-x="edit">${ic.edit}Edit before adding</button>`:''}<span class="sp"></span><button class="rv-btn" data-x="close">Cancel</button><button class="rv-btn dark${n?'':' off'}" data-x="add"${n?'':' disabled'}>${n?`Add ${n} column${n>1?'s':''}`:'Add columns'}</button></div></div>`;
 bg.querySelector('.acm-box textarea')?.addEventListener('focus',e=>{const t=e.target;t.setSelectionRange(t.value.length,t.value.length)})}
function acmGen(){const ta=document.querySelector('.acm textarea');ACM.q=(ta?ta.value:ACM.q).trim();if(!ACM.q){ta&&ta.focus();return}ACM.st='busy';drawACM();
 setTimeout(()=>{if(!ACM)return;const t=ACM.q.toLowerCase();const have=new Set(COLS.map(c=>c.l.toLowerCase()));let hits=ACBANK.filter(b=>b[3].test(t)&&!have.has(b[0].toLowerCase()));
  if(hits.length<3)hits=hits.concat(ACBANK.filter(b=>!hits.includes(b)&&!have.has(b[0].toLowerCase())).slice(0,4-hits.length));
  ACM.items=hits.slice(0,6).map(b=>({l:b[0],t:b[1],q:b[2]}));ACM.sel=new Set(ACM.items.map((_,i)=>i));ACM.st='done';drawACM()},900)}
function acmClick(e){if(e.target===e.currentTarget){closeACM();return}const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;
 if(x==='close'){closeACM();return}
 if(x==='gen'){acmGen();return}
 if(x==='tog'){const i=+b.dataset.i;b.checked?ACM.sel.add(i):ACM.sel.delete(i);drawACM();return}
 if(x==='all'){ACM.sel=ACM.sel.size===ACM.items.length?new Set():new Set(ACM.items.map((_,i)=>i));drawACM();return}
 if(x==='tab'){ACM.tab=b.dataset.t;drawACM();setTimeout(()=>document.querySelector(ACM.tab==='man'?'.acm-ml':'.acm-box textarea')?.focus(),20);return}
 if(x==='more'){ACM.man.push({l:'',t:'text',q:''});drawACM();setTimeout(()=>{const a=document.querySelectorAll('.acm-ml');a[a.length-1]?.focus();document.querySelector('.acm-man').scrollTop=1e5},20);return}
 if(x==='rm'){ACM.man.splice(+b.dataset.i,1);drawACM();return}
 if(x==='edit'){ACM.man=[...ACM.sel].sort((a,b)=>a-b).map(i=>({...ACM.items[i]}));if(!ACM.man.length)ACM.man=[{l:'',t:'text',q:''}];ACM.tab='man';drawACM();return}
 if(x==='add'){const its=ACM.tab==='man'?ACM.man.filter(m=>m.l.trim()||m.q.trim()).map(m=>({l:m.l.trim()||suggestFor(m.q).l,t:m.t,q:m.q.trim()||`What does each document say about ${m.l.trim().toLowerCase()}?`})):[...ACM.sel].sort((a,b)=>a-b).map(i=>ACM.items[i]);if(!its.length)return;closeACM();its.forEach((it,j)=>addColSpec({l:it.l,t:it.t,q:it.q},j*350));redrawTable();const wrap=root.querySelector('.rv-wrap');if(wrap)setTimeout(()=>wrap.scrollTo({left:wrap.scrollWidth,behavior:'smooth'}),60);rvToast(`Added ${its.length} column${its.length>1?'s':''}. Clavia is reading every document.`);return}}
function acmInput(e){if(e.target.matches('.acm-box textarea')){ACM.q=e.target.value;document.querySelector('.acm-gen')?.classList.toggle('ready',!!ACM.q.trim());return}
 if(e.target.matches('.acm-nm')){ACM.items[+e.target.dataset.i].l=e.target.value;return}
 if(e.target.matches('.acm-t select')){(e.target.dataset.m?ACM.man:ACM.items)[+e.target.dataset.i].t=e.target.value;drawACM();return}
 if(e.target.matches('.acm-ml')||e.target.matches('.acm-mq')){const m=ACM.man[+e.target.dataset.i];if(e.target.matches('.acm-ml'))m.l=e.target.value;else{m.q=e.target.value;e.target.style.height='auto';e.target.style.height=e.target.scrollHeight+'px'}const n=ACM.man.filter(m=>m.l.trim()||m.q.trim()).length;const ab=document.querySelector('.acm [data-x="add"]');if(ab){ab.classList.toggle('off',!n);ab.disabled=!n;ab.textContent=n?`Add ${n} column${n>1?'s':''}`:'Add columns'}}}
function runEditor(){
 if(ED.pk){ED.k=ED.pk;ED.acc=true;const pc=colBy(ED.pk);if(pc)delete pc.preview}
 const l=(ced.querySelector('.ct')?ced.querySelector('.ct').value:ED.l).trim()||'Untitled column',q=ED.step==='ask'?readPrompt():ED.q;
 const spec={l,t:ED.t,q,dep:ED.dep||undefined,opts:(ED.t==='pick'||ED.t==='multi')?ED.opts.map(o=>({...o})):undefined,cur:ED.t==='money'?ED.cur:undefined,dfmt:ED.t==='date'?ED.dfmt:undefined,cond:ED.dep?ED.cond:undefined,file:ED.file||undefined};
 let k=ED.k;const isNew=ED.isNew;
 if(k){Object.assign(colBy(k),spec);if(CUST[k])CUST[k]=genCustom(spec);if(!spec.dep){delete colBy(k).dep;delete colBy(k).cond}if(!spec.file)delete colBy(k).file;if(!spec.opts)delete colBy(k).opts}
 else{k='c'+(++uid);COLS.push(Object.assign({k,fresh:true},spec));CUST[k]=genCustom(spec)}
 GHOST=null;closeEditor();busyCols.add(k);ROWS.forEach(r=>BUSYC.add(r.id+':'+k));redrawTable();
 const wrap=root.querySelector('.rv-wrap');if(isNew&&wrap)wrap.scrollTo({left:wrap.scrollWidth,behavior:RM?'auto':'smooth'});
 // cells resolve row by row
 const ids=ROWS.map(r=>r.id);let i=0;const step=()=>{i++;if(i>=ids.length){ids.forEach(id=>BUSYC.delete(id+':'+k));busyCols.delete(k);const c=colBy(k);c&&delete c.fresh;redrawTable();root.querySelectorAll(`[data-cell$=":${k}"] .v`).forEach(v=>v.classList.add('fresh'));return}
  BUSYC.delete(ids[i-1]+':'+k);redrawTable();setTimeout(step,260)};setTimeout(step,700);
}
function genNW(spec){const t=(spec.l+' '+spec.q).toLowerCase();const h=id=>[...id].reduce((a,c)=>a*31+c.charCodeAt(0),7)>>>0;
 let f;
 if(spec.file)f=id=>[['Matches','Same position as the checklist'],['Deviates','Consent needed where the checklist asks for notice only','a'],['Matches'],['Deviates','No cure period before termination','r'],['Not addressed',null,null,'mut']][h(id)%5];
 else if(/convenience/.test(t))f=id=>[['No'],['Customer only · 90 days'],['Either party · 60 days'],['No'],['Either party · 30 days']][h(id)%5];
 else if(/price|increase/.test(t))f=id=>[['Yes · CPI, once a year'],['Fixed for the term'],['Yes · capped at 5%'],['Yes · uncapped',null,'r']][h(id)%4];
 else if(/non-?solicit/.test(t))f=id=>[['Yes · 12 months'],['No'],['Yes · 6 months']][h(id)%3];
 else if(spec.t==='yn')f=id=>[['Yes'],['No'],['No']][h(id)%3];
 else if(spec.t==='date')f=id=>[['31 Mar 2027'],['30 Jun 2028'],['Not stated',null,null,'mut']][h(id)%3];
 else if(spec.t==='money')f=id=>[['£500,000'],['12 months of fees'],['Not capped',null,'r']][h(id)%3];
 else f=id=>[['Clause 12.4'],['Clause 9.2'],['Not addressed',null,null,'mut']][h(id)%3];
 return {_d:r=>{const v=f(r.files[r.files.length-1]);return [v[0],v[1]||null,v[2]||null,v[3]||null]}}}
function genCustom(spec){if(spec.opts&&spec.opts.length){const O=spec.opts.map(o=>o.v),h=id=>[...String(id)].reduce((a,c)=>a*31+c.charCodeAt(0),11)>>>0;return {_d:r=>{const x=h(r.id);if(x%9===0)return ['Not addressed',null,null,'mut'];if(spec.t==='multi'&&O.length>1&&x%3===0){const a=x%O.length,b=(a+1+(x>>3)%(O.length-1))%O.length;return [[O[Math.min(a,b)],O[Math.max(a,b)]].join(', '),null,null,null]}return [O[(x>>2)%O.length],null,null,null]}}}
 if(SET==='nw')return genNW(spec);
 const t=(spec.l+' '+spec.q).toLowerCase();let pick;
 if(/change of control/.test(t))pick={nw:['Yes','Termination right on change of control'],bw:['No'],hx:['Yes','Consent needed'],ob:['No'],pc:['Yes','Consent needed']};
 else if(/convenience/.test(t))pick={nw:['No'],bw:['Customer only · 90 days'],hx:['Either party · 60 days'],ob:['No'],pc:['Either party · 30 days']};
 else if(/price/.test(t))pick={nw:['Yes · CPI, once a year'],bw:['Fixed for the term'],hx:['Yes · capped at 7%','a'],ob:['Yes · uncapped',null,'r'],pc:['Yes · on 60 days’ notice']};
 else pick={nw:['Clause 12.4','See source'],bw:['Not addressed',null,null,'mut'],hx:['Clause 9.2','See source'],ob:['Not addressed',null,null,'mut'],pc:['Clause 7.1','See source']};
 return {_d:r=>{const v=pick[folderOf(r)];if(!v)return ['—',null,null,'mut'];return r.kind==='file'&&/Amendment/.test(F[r.id].n)?['No change',null,null,'mut']:[v[0],v[1]||null,v[2]||null,v[3]||null]}};
}

/* ---- events ---- */
let rzDone=0;let VER=3;
function closeTM(){const m=root.querySelector('[data-tmenu]');if(!m)return;m.hidden=true;const tb=root.querySelector('.rv-tm');tb&&tb.classList.remove('open');const d=m.querySelector('[data-a="tdel"]');d.classList.remove('arm');d.querySelector('.t').textContent='Delete'}
root.addEventListener('pointerdown',e=>{const h=e.target.closest('.rz');if(!h)return;e.preventDefault();e.stopPropagation();const k=h.dataset.rz,t=root.querySelector('.rt'),x0=e.clientX,w0=wOf(k),min=k==='nm'?180:110;
 h.setPointerCapture(e.pointerId);h.classList.add('on');RTM_BCL.add('rz-drag');let moved=false;
 const mv=ev=>{const w=Math.max(min,Math.min(640,Math.round(w0+ev.clientX-x0)));if(Math.abs(ev.clientX-x0)>2)moved=true;CW[SET+':'+k]=w;t.style.gridTemplateColumns=gridCols()};
 const up=()=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.classList.remove('on');RTM_BCL.remove('rz-drag');if(moved)rzDone=Date.now()};
 h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up)});
root.addEventListener('dblclick',e=>{const h=e.target.closest('.rz');if(!h)return;delete CW[SET+':'+h.dataset.rz];root.querySelector('.rt').style.gridTemplateColumns=gridCols()});
root.addEventListener('click',e=>{
 if(e.target.closest('.rz')||Date.now()-rzDone<250){e.stopPropagation();return}
 const cg=e.target.closest('.cite[data-go]');if(cg){const [f,k]=cg.dataset.go.split(':');const r=rowOfFile(f);if(!r)return;const kk=r.id+':'+k;
   if(view==='fold'&&shutF.has(folderOf(r))){shutF.delete(folderOf(r));redrawTable()}
   const el=root.querySelector(`[data-cell="${kk}"]`);if(el){el.scrollIntoView({block:'center',inline:'center',behavior:RM?'auto':'smooth'});el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');root.querySelectorAll('.c.cell.act').forEach(c=>c.classList.remove('act'));el.classList.add('act')}return}
 const a=e.target.closest('[data-a]');
 if(a){const k=a.dataset.a,row=a.closest('[data-row]'),r=row&&rowBy(row.dataset.row);
  const ck=a.closest('[data-cell]')&&a.closest('[data-cell]').dataset.cell;
  if(rtAction(k,a,e))return;
  if(newAction(k,a,e,r))return;
  if(k==='srcv'){RTM_VAULT();return}
  if(k==='ansall'||k==='ansonly'){rf=k==='ansonly'?'ans':'all';redrawTable();root.querySelector('.rv-answ').innerHTML=ansH();return}
  if(k==='tmenu'){e.stopPropagation();const m=root.querySelector('[data-tmenu]');const was=!m.hidden;closeTM();if(!was){m.hidden=false;const hr=root.querySelector('.pd-top').getBoundingClientRect(),ar=a.getBoundingClientRect();m.style.left='auto';m.style.right=(hr.right-ar.right)+'px';m.style.top=(ar.bottom-hr.top+6)+'px';a.classList.add('open')}return}
  if(k==='tver'){e.stopPropagation();return}
  if(k==='trename'){closeTM();const h=root.querySelector('.rv-h2');h.contentEditable='true';h.focus();const r=document.createRange();r.selectNodeContents(h);const sl=getSelection();sl.removeAllRanges();sl.addRange(r);
    const done=()=>{h.contentEditable='false';const v=h.textContent.trim()||RTTL;RTTL=v;h.textContent=v;RTM_RENAME(v);h.removeEventListener('blur',done)};
    h.addEventListener('blur',done);h.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();h.blur()}if(ev.key==='Escape'){h.textContent=RTTL;h.blur()}};return}
  if(k==='tv'){VER=+a.dataset.v;closeTM();const pub=root.querySelector('.rv-pub');pub.innerHTML=`${GLY.pub}Published${VER<3?` · viewing v${VER}`:''}`;root.querySelectorAll('.rv-tmenu [data-a="tv"]').forEach(b=>b.classList.toggle('cur',+b.dataset.v===VER));
    let bn=root.querySelector('.rv-vbar');if(VER<3){if(!bn){bn=document.createElement('div');bn.className='rv-vbar';root.querySelector('.rv-hd').after(bn)}bn.innerHTML=`<span>You are viewing version ${VER} from ${VER===1?'12 Nov':'14 Nov'}. Answers and reviews are shown as they were then.</span><span class="sp"></span><button class="rv-btn" data-a="tv" data-v="3">Back to latest</button><button class="rv-btn bd" data-a="trestore">Restore this version</button>`}else if(bn)bn.remove();return}
  if(k==='trestore'){a.textContent='Restored';setTimeout(()=>{VER=3;const bn=root.querySelector('.rv-vbar');bn&&bn.remove();root.querySelector('.rv-pub').innerHTML=`${GLY.pub}Published`;root.querySelectorAll('.rv-tmenu [data-a="tv"]').forEach(b=>b.classList.toggle('cur',+b.dataset.v===3))},700);return}
  if(k==='tdel'){e.stopPropagation();if(!a.classList.contains('arm')){a.classList.add('arm');a.querySelector('.t').textContent='Click again to delete';return}
    closeTM();RTM_DELETE();return}
  if(k==='cv'||k==='cf'){const o=OVR[ck]=OVR[ck]||{};if(k==='cv'){o.ok=o.ok?null:'Roger Bennett, just now';if(o.ok)o.flag=false}else{o.flag=!o.flag;if(o.flag)o.ok=null}redrawTable();if(side===ck)paintSide();return}
  if(k==='cc'){openSide(ck);setTimeout(()=>{const f=root.querySelector('.rv-side .cbox');if(f){f.scrollIntoView({block:'nearest'});f.querySelector('textarea').focus()}},380);return}
  if(k==='cmt'){const f=root.querySelector('.rv-side .cbox');f.classList.remove('hid');const t=f.querySelector('textarea');t.focus();f.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  if(k==='goc'){openSide(a.dataset.k);const el=root.querySelector(`[data-cell="${a.dataset.k}"]`);el&&el.scrollIntoView({block:'nearest',inline:'nearest',behavior:RM?'auto':'smooth'});return}
  if(k==='opendoc'){const [rid0,ck0]=(side||'').split(':');if(rid0&&rowBy(rid0)&&rowBy(rid0).kind==='file'){openDV(rid0,ck0);return}a.innerHTML=`${ic.open}Opening at the passage…`;setTimeout(()=>{a.innerHTML=`${ic.open}Open document at this passage`},1400);return}
  if(k==='rfm'){e.stopPropagation();const m=root.querySelector('[data-rfm]');if(!m.hidden){m.hidden=true;a.classList.remove('open');return}m.innerHTML=RFL.map(x=>`<button class="row${rf===x[0]?' cur':''}" data-a="rf" data-r="${x[0]}"><span class="t">${x[1]}</span><span class="tick">${ic.check}</span></button>`).join('');m.style.left=(a.offsetLeft)+'px';m.hidden=false;a.classList.add('open');return}
  if(k==='rf'||k==='rfp'){rf=k==='rfp'&&rf===a.dataset.r?'all':a.dataset.r;const m=root.querySelector('[data-rfm]');if(m)m.hidden=true;const rb=root.querySelector('[data-a="rfm"]');rb&&rb.classList.remove('open');const rm=root.querySelector('[data-rm]');if(rm)rm.hidden=true;redrawTable();return}
  if(k==='sync'){if(!NEWD.length){a.innerHTML=`${ic.check}Up to date`;setTimeout(()=>{const b=root.querySelector('[data-a="sync"]');b&&(b.innerHTML=`${ic.redo}Sync`)},1500);return}
    const add=NEWD.slice();NEWD=[];add.forEach(f=>{SYNCED.add(f);ROWS.push({id:f,kind:'file',files:[f]});busyRows.add(f)});a.classList.add('spin');redrawTable();
    add.forEach((f,i)=>setTimeout(()=>{busyRows.delete(f);redrawTable();root.querySelectorAll(`[data-row="${f}"] .v`).forEach(v=>v.classList.add('fresh'))},700+i*450));return}
  if(k==='cedit'||k==='crun'||k==='cver'||k==='csa'||k==='csz'||k==='cdel'){const cm=root.querySelector('[data-cm]');const ckey=cm.dataset.col;cm.hidden=true;const c=colBy(ckey);if(!c)return;
    if(k==='cedit'){openEditor(ckey,root.querySelector(`.rt .h [data-col="${ckey}"]`));return}
    if(k==='crun'){busyCols.add(ckey);redrawTable();setTimeout(()=>{busyCols.delete(ckey);redrawTable()},1100);return}
    if(k==='cver'){ROWS.forEach(r=>{const x=cellVal(r,c);if(x.skip||x.mut)return;const o=OVR[key(r,c)]=OVR[key(r,c)]||{};if(!o.ok)o.ok='Roger Bennett, just now';o.flag=false});redrawTable();if(side)paintSide();return}
    if(k==='csa'||k==='csz'){const d=k==='csa'?1:-1;ROWS.sort((x,y)=>d*String(cellVal(x,c).v).localeCompare(String(cellVal(y,c).v),undefined,{numeric:true}));redrawTable();return}
    if(k==='cdel'){COLS=COLS.filter(x=>x.k!==ckey);if(side&&side.endsWith(':'+ckey))side=null;redrawTable();paintSide();return}}
  if(k==='back'){RTM_BACK();return}
  if(k==='sel'){sel.has(r.id)?sel.delete(r.id):sel.add(r.id);redrawTable();return}
  if(k==='selall'){const all=ROWS.every(x=>sel.has(x.id));sel=all?new Set():new Set(ROWS.map(x=>x.id));redrawTable();return}
  if(k==='clear'){sel.clear();redrawTable();return}
  if(k==='tog'){r.open=!r.open;redrawTable();if(r.open){const m=[...root.querySelectorAll(`[data-row="${r.id}"] ~ .r.member`)].slice(0,r.files.length);m.forEach(x=>x.querySelectorAll('.c').forEach(c=>enterAnim(c,-4)))}return}
  if(k==='gsum'){openSide('g:'+r.id);return}
  if(k==='fold'&&!e.target.closest('.ga')){const fo=a.closest('[data-fold]').dataset.fold;shutF.has(fo)?shutF.delete(fo):shutF.add(fo);redrawTable();return}
  if(k==='fgroup'){const fo=a.closest('[data-fold]').dataset.fold;const ids=ROWS.filter(x=>folderOf(x)===fo).map(x=>x.id);
    if(ROWS.filter(x=>folderOf(x)===fo&&x.kind==='group').length){ROWS.filter(x=>folderOf(x)===fo&&x.kind==='group').forEach(g=>split(g.id))}
    makeGroup(ROWS.filter(x=>folderOf(x)===fo).map(x=>x.id));return}
  if(k==='vflat'||k==='vfold'){view=k==='vflat'?'flat':'fold';{const rm=root.querySelector('[data-rm]');if(rm)rm.hidden=true}root.querySelectorAll('.rv-bar .seg button').forEach(b=>{b.classList.toggle('on',b.dataset.a===k);b.setAttribute('aria-checked',b.dataset.a===k)});redrawTable();root.querySelectorAll('.rt .r:not(.h)>.c').forEach((c,i)=>{if(i<400)c.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'})});return}
  if(k==='group'){makeGroup([...sel]);return}
  if(k==='ungroup'){[...sel].forEach(id=>{const x=rowBy(id);x&&x.kind==='group'&&split(id)});sel.clear();redrawTable();paintSide();return}
  if(k==='ungroupOne'){split(a.dataset.id);side=null;redrawTable();paintSide();return}
  if(k==='askSel'){const names=ROWS.filter(x=>sel.has(x.id)).map(x=>x.kind==='group'?x.name:F[x.id].n.replace(/\.(pdf|docx)$/,''));side='ask';paintSide();const ta=root.querySelector('.rv-ask textarea');ta.value=`For ${names.join(', ')}: `;ta.focus();ta.dispatchEvent(new Event('input'));return}
  if(k==='askGroup'){const x=rowBy(a.dataset.id);side='ask';paintSide();const ta=root.querySelector('.rv-ask textarea');ta.value=`For ${x.name}: `;ta.focus();ta.dispatchEvent(new Event('input'));return}
  if(k==='ask'){openSide(side==='ask'?null:'ask');if(side==='ask')setTimeout(()=>{const t=root.querySelector('.rv-ask textarea');t&&t.focus()},300);return}
  if(k==='close'){openSide(null);return}
  if(k==='q'){ask(a.dataset.q);return}
  if(k==='verify'){const o=OVR[side]=OVR[side]||{};o.ok=o.ok?null:'Roger Bennett, just now';if(o.ok)o.flag=false;hpush(side,['Roger Bennett',o.ok?'verified':'removed the verification','Just now',null]);redrawTable();openSide(side);return}
  if(k==='edit'){const o=OVR[side]=OVR[side]||{};o.editing=true;paintSide();const i=root.querySelector('.ced2 textarea,.ced2 input');if(i){const fit=()=>{i.style.height='auto';i.style.height=i.scrollHeight+'px'};if(i.tagName==='TEXTAREA'){fit();i.addEventListener('input',fit);i.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();i.form.requestSubmit()}if(ev.key==='Escape'){ev.stopPropagation();o.editing=false;paintSide()}})}i.focus();const L=i.value.length;i.setSelectionRange(L,L)}placePop();return}
  if(k==='edcancel'){OVR[side].editing=false;paintSide();return}
  if(k==='pick'){const o=OVR[side];const i=+a.dataset.i;if(i>0){const al=o.alts[i-1];o.val=al[0];hpush(side,['Roger Bennett','chose the other reading','Just now',al[0]])}o.ok='Roger Bennett, just now';hpush(side,['Roger Bennett','verified','Just now',null]);redrawTable();openSide(side);return}
  if(k==='altuse'){const o=OVR[side];o.val=o.alt.v;o.vs=null;hpush(side,['Roger Bennett','used the new reading','Just now',o.alt.v]);o.alt=null;o.ok='Roger Bennett, just now';redrawTable();openSide(side);return}
  if(k==='altkeep'){const o=OVR[side];hpush(side,['Roger Bennett','kept the verified answer','Just now',null]);o.alt=null;redrawTable();openSide(side);return}
  if(k==='restore'){const o=OVR[side]=OVR[side]||{};const [rid,ck]=side.split(':');const base=rawVal(rowBy(rid),ck)[0];o.val=a.dataset.v===base?null:a.dataset.v;o.ok=null;o.hopen=true;hpush(side,['Roger Bennett','restored an earlier answer','Just now',a.dataset.v]);redrawTable();openSide(side);return}
  if(k==='rvm'||k==='rvm1'){openRVM(k==='rvm1'?side:null);return}
  if(k==='flag'){const o=OVR[side]=OVR[side]||{};o.flag=!o.flag;if(o.flag)o.ok=null;redrawTable();openSide(side);return}
  if(k==='rerun'){const kk=side;BUSYK.add(kk);redrawTable();document.querySelectorAll('.rv-side').forEach(sd=>{const sb=sd.querySelector('.sb');if(!sb||!sd.getBoundingClientRect().width)return;const rb=sd.querySelector('[data-a="rerun"]');rb&&rb.classList.add('spin');sb.innerHTML=`<div class="cp-load" aria-live="polite"><div class="cp-l"><span>Answer</span></div><p class="sk sk1"></p><div class="cp-l"><span>Reasoning</span></div><p class="sk sk2"></p><p class="sk sk3"></p><p class="sk sk4"></p><p class="cp-lt">Reading the document again…</p></div>`});setTimeout(()=>{BUSYK.delete(kk);const o=OVR[kk]=OVR[kk]||{};const [rid,ck]=kk.split(':');const r0=rowBy(rid),c0=colBy(ck);const cur=cellVal(r0,c0).v;
    const ALT=SET==='nw'?{'n1:dead':['1 Dec 2027','Renewed by Order Form 3, signed 2 Nov','§2.3 · p. 4','The renewal in Order Form 3 <mark>moves the notice date to 1 December 2027</mark>.'],'n1:coc':['Consent needed','§22.6 · p. 21','§22.6 · p. 21','Any Change of Control <mark>requires the Customer’s prior written consent</mark>.'],'n5:coc':['Consent needed','§22.5 · p. 20','§22.5 · p. 20','A Change of Control of the Supplier <mark>requires the Customer’s prior written consent</mark>.']}:{};
    const al=ALT[kk];
    if(o.ok){if(al&&al[0]!==cur){o.alt={v:al[0],s:'Re-run just now',src:al[2],q:al[3],why:'The re-run read a later document or another clause and reached a different answer. Your verified answer stays until you choose.'};hpush(kk,['Clavia','re-ran and found a new reading','Just now',al[0]])}else hpush(kk,['Clavia','re-ran: same answer as verified','Just now',null])}
    else if(al){o.val=al[0];hpush(kk,['Clavia','re-ran and updated the answer','Just now',al[0]])}else hpush(kk,['Clavia','re-ran: same answer','Just now',null]);
    redrawTable();openSide(kk)},900);return}
  if(k==='addcol'){if(a.closest('.rv-bar')){acHM(a,true);return}openACM(true);MC.solo=true;MC.man=true;MC.items=[];MC.sel=-1;MC.cur=mcBlank();drawMC();setTimeout(()=>document.querySelector('.acx .mc-l')?.focus(),40);return}
  if(k==='export'){e.stopPropagation();const m=root.querySelector('[data-xm]');if(!m.hidden){m.hidden=true;return}root.querySelector('[data-shm]').hidden=true;m.innerHTML=xmH();m.style.right=(root.querySelector('.pd-top').getBoundingClientRect().right-a.getBoundingClientRect().right)+'px';m.hidden=false;return}
  if(k==='sht'){e.stopPropagation();SHT=a.dataset.t;SHS.menu=null;root.querySelector('[data-shm]').innerHTML=shmH();return}
  if(k==='xo'){e.stopPropagation();XO[a.dataset.o]=!XO[a.dataset.o];root.querySelector('[data-xm]').innerHTML=xmH();const sm=root.querySelector('[data-shm]');if(!sm.hidden)sm.innerHTML=shmH();return}
  if(k==='xdl'){e.stopPropagation();doExport(a.dataset.f);root.querySelector('[data-xm]').hidden=true;root.querySelector('[data-shm]').hidden=true;return}
  if(k==='share'){e.stopPropagation();const m=root.querySelector('[data-shm]');if(!m.hidden){m.hidden=true;return}root.querySelector('[data-xm]').hidden=true;SHT=a.dataset.t||'share';SHS.menu=null;m.innerHTML=shmH();{const hr=root.querySelector('.pd-top').getBoundingClientRect(),ar=a.getBoundingClientRect();m.style.right=(hr.right-ar.right)+'px';m.style.top=(ar.bottom-hr.top+6)+'px'}m.hidden=false;return}
  if(k==='shx'){e.stopPropagation();SHS.menu=null;root.querySelector('[data-shm]').hidden=true;return}
  if(k==='shmenu'){e.stopPropagation();SHS.menu=SHS.menu===a.dataset.id?null:a.dataset.id;root.querySelector('[data-shm]').innerHTML=shmH();return}
  if(k==='shpick'){e.stopPropagation();const id=a.dataset.id,v=a.dataset.v;if(id==='add')SHS.role=v;else{const i=+id.slice(1);if(v==='rm')SHP.splice(i,1);else SHP[i][2]=v}SHS.menu=null;root.querySelector('[data-shm]').innerHTML=shmH();return}
  if(k==='shgen'){e.stopPropagation();SHS.gen=a.dataset.v;SHS.menu=null;root.querySelector('[data-shm]').innerHTML=shmH();return}
  if(k==='shvo'){e.stopPropagation();SHS.vo=!SHS.vo;root.querySelector('[data-shm]').innerHTML=shmH();return}
  if(k==='xpdf'){e.stopPropagation();const d=a.querySelector('.sh2-dl');d.innerHTML=ic.check;d.classList.add('ok');setTimeout(()=>{root.querySelector('[data-shm]').hidden=true},700);return}
  if(k==='shv'){e.stopPropagation();const g=SHG[+a.dataset.i];g[3]=!g[3];root.querySelector('[data-shm]').innerHTML=shmH();return}
  if(k==='shcopy'){e.stopPropagation();a.innerHTML=`${ic.check}Link copied`;setTimeout(()=>{a.innerHTML='Copy link'},1400);return}
  if(k==='bizon'){root.querySelector('[data-shm]').hidden=true;BIZ=true;root.classList.add('biz');openSide(null);render();return}
  if(k==='bizoff'){BIZ=false;root.classList.remove('biz');render();return}
  if(k==='rules'){closeTM();openSide('rules');return}
  if(k==='rl'){e.stopPropagation();const f=a.dataset.f,v=a.dataset.v;const old=RULES[f];RULES[f]=v==='tog'?!RULES[f]:v;RLOG.unshift(['You',ruleTxt(f,RULES[f]),'Just now']);paintSide();return}
  if(k==='reup'){const rid=a.closest('[data-row]').dataset.row;F[rid].unr=false;busyRows.add(rid);redrawTable();setTimeout(()=>{busyRows.delete(rid);redrawTable();root.querySelectorAll(`[data-row="${rid}"] .v`).forEach(v=>v.classList.add('fresh'))},1500);return}
 }
 const h=e.target.closest('.rt .h [data-col]');if(h){const cm=root.querySelector('[data-cm]');if(!cm.hidden&&cm.dataset.col===h.dataset.col){cm.hidden=true;return}const rc=h.getBoundingClientRect(),rr=root.getBoundingClientRect();cm.dataset.col=h.dataset.col;
   cm.innerHTML=`<button class="row" data-a="cedit">${ic.edit}<span class="t">Edit question</span></button><button class="row" data-a="crun">${ic.redo}<span class="t">Run again</span></button><button class="row" data-a="cver">${ic.check}<span class="t">Verify all in this column</span></button><hr class="sep"><button class="row" data-a="csa">${P('<path d="M7 5v14M4 16l3 3 3-3M14 7h6M14 12h4.5M14 17h3"/>')}<span class="t">Sort A to Z</span></button><button class="row" data-a="csz">${P('<path d="M7 5v14M4 8l3-3 3 3M14 7h3M14 12h4.5M14 17h6"/>')}<span class="t">Sort Z to A</span></button><hr class="sep"><button class="row" data-a="cflt">${ic.filter}<span class="t">Filter by this column</span>${ic.chev}</button><button class="row" data-a="chide">${P('<path d="M4 4l16 16M9.9 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.3 7.3C3.9 9 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.4 0 2.7-.4 3.8-.9M10 10.2a2.8 2.8 0 0 0 3.9 3.9"/>')}<span class="t">Hide column</span></button><hr class="sep"><button class="row dg" data-a="cdel">${P('<path d="M5 7h14M9.5 7V5h5v2M7 7l1 12h8l1-12"/>')}<span class="t">Delete column</span></button>`;
   cm.style.left=(rc.left-rr.left+8)+'px';cm.style.top=(rc.bottom-rr.top+4)+'px';cm.hidden=false;return}
 if(!e.target.closest('[data-tmenu]'))closeTM();
 if(!e.target.closest('[data-xm],[data-shm]')){root.querySelectorAll('[data-xm],[data-shm]').forEach(m=>m.hidden=true)}
 if(!e.target.closest('[data-cm]')){const cm=root.querySelector('[data-cm]');if(cm)cm.hidden=true}
 if(!e.target.closest('[data-rfm]')){const m=root.querySelector('[data-rfm]');if(m&&!m.hidden){m.hidden=true;root.querySelector('[data-a="rfm"]').classList.remove('open')}}
 const cell=e.target.closest('[data-cell]');if(cell){openSide(cell.dataset.cell===side?null:cell.dataset.cell);return}
});
root.addEventListener('submit',e=>{const ef=e.target.closest('[data-edf]');if(ef){e.preventDefault();const v=ef.querySelector('input,textarea').value.trim();const o=OVR[side];o.editing=false;const [rid,ck]=side.split(':');if(v&&v!==cellVal(rowBy(rid),colBy(ck)).v){o.val=v;o.vs=null;o.ok=null;hpush(side,['Roger Bennett','edited the answer','Just now',v])}redrawTable();openSide(side);return}const f=e.target.closest('[data-cform]');if(!f)return;e.preventDefault();const t=f.querySelector('textarea').value.trim();if(!t||!side)return;const kk=side.startsWith('cm:')?side.slice(3):side;const o=OVR[kk]=OVR[kk]||{};(o.cm=o.cm||[]).push(['Roger Bennett','Just now',t]);if(side.startsWith('cm:')){CMF='all';root.querySelector('.rv-side').dataset.bottom=1}redrawTable();paintSide()});
root.addEventListener('keydown',e=>{const t=e.target.closest('.cbox textarea');if(t&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();t.closest('form').requestSubmit()}});
document.addEventListener('mousedown',e=>{if(!ced.hidden&&!ced.contains(e.target)&&!mnu.contains(e.target)&&!e.target.closest('[data-col],[data-a="addcol"]'))closeEditor()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden&&ced.hidden){if(side)openSide(null);else if(sel.size){sel.clear();redrawTable()}}});
let RTTL='Supplier renewals',RTST='pub';
RTM_W.api={
 addCol(l,q){const k='c'+(++uid);const spec={l,t:'text',q};COLS.push(Object.assign({k,fresh:true},spec));CUST[k]=genCustom(spec);busyCols.add(k);ROWS.forEach(r=>BUSYC.add(r.id+':'+k));redrawTable();
  const wrap=root.querySelector('.rv-wrap');if(wrap)wrap.scrollTo({left:wrap.scrollWidth,behavior:'smooth'});
  const ids=ROWS.map(r=>r.id);let i=0;const step=()=>{i++;if(i>=ids.length){ids.forEach(id=>BUSYC.delete(id+':'+k));busyCols.delete(k);const c=colBy(k);c&&delete c.fresh;redrawTable();return}BUSYC.delete(ids[i-1]+':'+k);redrawTable();setTimeout(step,220)};setTimeout(step,700);return k},
 sync(){const b=root.querySelector('[data-a="sync"]');if(b)b.click()},
 review(){const b=root.querySelector('[data-a="rvm"]');if(b)b.click()},
 doc(rid,ck){const r=rowBy(rid),c=colBy(ck);if(!r||!c)return null;const f=r.files[r.files.length-1];return {name:F[f].n,col:c.l,html:rvmDoc(r,c,OVR[key(r,c)]||{}),src:(srcFor(r,c)[0]||[])[1]||''}},
 stats:()=>stats(),newd:()=>NEWD.length,rows:()=>ROWS.length,cols:()=>COLS.length
};
RTM_W.route=h=>{const i=+((h||'').split('/')[1]);const t=RTM_TABLES[i];RTTL=t?t.n:'Supplier renewals';RTST=t?t.st:'pub';const want=t&&t.set?t.set:i===0?'nw':'sup';if(want!==SET||!window.__rvLoaded){loadSet(want);window.__rvLoaded=1}if(t&&t.fresh){t.fresh=false;const A=SETS[SET].ans;if(A){A.ready=false;rf='all'}COLS.forEach(c=>busyCols.add(c.k));render();let j=0;const step=()=>{if(j>=COLS.length){if(A){A.ready=true;rf='ans'}render();const el=root.querySelector('.rv-ans');el&&enterAnim&&enterAnim(el,6);return}busyCols.delete(COLS[j].k);j++;redrawTable();setTimeout(step,380)};setTimeout(step,700);return}render();requestAnimationFrame(()=>glideSync&&glideSync())};
RTM_W.leave=()=>{closeEditor();if(RVM){RVM=null;drawRVM()}if(DV){DV=null;drawDV()}RTM_BCL.remove('rv-full')};
})();
(function(){const chk=()=>{const w=document.querySelector('#rv .rv-wrap'),f=document.querySelector('#rv .rv-foot');if(!w||!f)return;f.classList.toggle('sh',w.scrollTop>4&&w.scrollTop+w.clientHeight<w.scrollHeight-2)};document.addEventListener('scroll',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('rv-wrap'))chk()},true);setInterval(chk,600);addEventListener('resize',chk)})();
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('rvm-lsi')&&RTM_W.rvmSearch)RTM_W.rvmSearch(e.target.value)});
(()=>{const MIN={chat:340,side:280,rv:340},MAXF={chat:()=>{const m=document.querySelector('.app>.main'),sd=document.querySelector('.fl-pane .fl-side');return innerWidth-(m?m.getBoundingClientRect().left:0)-(sd?sd.getBoundingClientRect().width:360)-380},side:()=>{const pg=document.querySelector('.fl-pg');return Math.min(640,(pg?pg.getBoundingClientRect().width:900)-460)},rv:()=>Math.min(900,innerWidth-360)};
 const setV=(k,v)=>{v=Math.round(Math.max(MIN[k],Math.min(MAXF[k](),v)));if(k==='chat')document.body.style.setProperty('--flw-chat',v+'px');if(k==='side')document.body.style.setProperty('--flw-side',v+'px');if(k==='rv'){document.querySelectorAll('.rv-side').forEach(s=>s.style.width=v+'px')}};
 const ensure=()=>{const p=document.querySelector('.fl-pane');if(p&&!p.querySelector(':scope>.rz-h'))p.insertAdjacentHTML('afterbegin','<div class="rz-h" data-rz="chat" role="separator" aria-orientation="vertical" aria-label="Resize chat"></div>');const sd=document.querySelector('.fl-pane .fl-side');if(sd&&!sd.querySelector(':scope>.rz-h'))sd.insertAdjacentHTML('afterbegin','<div class="rz-h" data-rz="side" role="separator" aria-orientation="vertical" aria-label="Resize panel"></div>');document.querySelectorAll('.rv-side').forEach(s=>{if(!s.querySelector(':scope>.rz-h'))s.insertAdjacentHTML('afterbegin','<div class="rz-h" data-rz="rv" role="separator" aria-orientation="vertical" aria-label="Resize panel"></div>')})};
 new MutationObserver(()=>ensure()).observe(RTM_HOST,{childList:true,subtree:true});ensure();
 document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.rz-h');if(!h)return;e.preventDefault();const k=h.dataset.rz;h.setPointerCapture(e.pointerId);RTM_BCL.add('rzing');h.classList.add('on');
  const mv=ev=>{if(k==='chat'){const m=document.querySelector('.app>.main');const l=m?m.getBoundingClientRect().left:0;setV('chat',ev.clientX-l)}else if(k==='side'){const pg=h.closest('.fl-pg').getBoundingClientRect();setV('side',pg.right-ev.clientX)}else{const sd=h.closest('.rv-side').getBoundingClientRect();setV('rv',sd.right-ev.clientX)}};
  const up=()=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);RTM_BCL.remove('rzing');h.classList.remove('on')};
  h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)});
 document.addEventListener('dblclick',e=>{const h=e.target.closest&&e.target.closest('.rz-h');if(!h)return;const k=h.dataset.rz;if(k==='rv')document.querySelectorAll('.rv-side').forEach(s=>s.style.width='');else document.body.style.removeProperty(k==='chat'?'--flw-chat':'--flw-side')});
})();
{
const rn=RTN;let RN_TPL=null;
const P=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I={back:P('<path d="M15 6l-6 6 6 6"/>'),send:P('<path d="M12 19V5M6 11l6-6 6 6"/>'),x:P('<path d="M7 7l10 10M17 7 7 17"/>'),plus:P('<path d="M12 5v14M5 12h14"/>'),check:P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),search:P('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 3.5 3.5"/>'),
 text:P('<path d="M5 6.5h14M5 11h14M5 15.5h9"/>'),date:P('<rect x="4.5" y="5.5" width="15" height="14" rx="2.5"/><path d="M4.5 10h15M9 3.5v4M15 3.5v4"/>'),yn:P('<circle cx="12" cy="12" r="8"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>'),cls:P('<path d="M4.5 12.5 11.5 5.5h7v7l-7 7z"/><circle cx="15" cy="9" r="1.2"/>')};
const Q='<svg viewBox="3.3 3.6 19 19" fill="none"><path d="M19.6 3.2c-5.4.4-9.6 3.9-11.4 9.8l-1.3 4.7 1.2.4 1-2.4c4.9-.6 8.4-3.9 10.5-12.5Z" fill="currentColor"/><path d="M8.1 17.9 5.4 21" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const DOCS=[['d1','Mutual NDA – Birch Labs','Signed NDAs: FY26',9,'14 Jan 2025'],['d2','Mutual NDA – Halden Freight','Signed NDAs: FY26',7,'2 Feb 2025'],['d3','One-way NDA – Kestrel Data','Signed NDAs: FY26',6,'20 Feb 2025'],['d4','Mutual NDA – Gulf Systems','Signed NDAs: FY26',8,'19 Nov 2026'],['d5','Mutual NDA – Orion Health','Customer DPAs',10,'30 Jun 2025'],['d6','One-way NDA – Calder Analytics','Signed NDAs: FY26',5,'1 Mar 2025']];
const VAL={
 cp:{d1:'Birch Labs Inc.',d2:'Halden Freight Ltd',d3:'Kestrel Data GmbH',d4:'Gulf Systems LLC',d5:'Orion Health plc',d6:'Calder Analytics Ltd'},
 ty:{d1:'Mutual',d2:'Mutual',d3:'One-way',d4:'Mutual',d5:'Mutual',d6:'One-way'},
 ren:{d1:'14 Jan 2027',d2:'2 Feb 2027',d3:'20 Feb 2027',d4:'19 Nov 2029',d5:'30 Jun 2027',d6:'1 Mar 2027'},
 aut:{d1:'Yes',d2:'Yes',d3:'Yes',d4:'No',d5:'Yes',d6:'Yes'},
 nt:{d1:'30 days',d2:'60 days',d3:'30 days',d4:'Not needed',d5:'90 days',d6:'30 days'},
 r90:{d1:'Yes',d2:'Yes',d3:'Yes',d4:'No',d5:'No',d6:'No'},
 prot:{d1:'Both parties',d2:'Both parties',d3:'Our information only',d4:'Both parties',d5:'Both parties',d6:'Our information only'},
 ddl:{d1:'15 Dec 2026',d2:'4 Dec 2026',d3:'21 Jan 2027',d4:'—',d5:'1 Apr 2027',d6:'30 Jan 2027'}};
const BASE=[['cp','Counterparty','text','Who is the other party to this NDA?'],['ty','NDA type','cls','Is the NDA mutual or one-way?'],['ren','Renewal date','date','When does the NDA next renew or end?'],['aut','Renews automatically','yn','Does the NDA renew automatically?'],['nt','Notice to stop','text','How much notice stops it renewing?']];
const QS={
 ren:{q:'Which NDAs renew in the next 90 days?',title:'NDAs renewing in the next 90 days',extra:['r90','Renews within 90 days','yn','Does the NDA renew or end before 25 February 2027?'],rows:['d1','d2','d3'],
  html:a=>`<p>Three NDAs renew in the next 90 days: ${a('d1','ren','Birch Labs on 14 January')}, ${a('d2','ren','Halden Freight on 2 February')} and ${a('d3','ren','Kestrel Data on 20 February')}.</p><p>Halden needs 60 days’ notice, so ${a('d2','nt','the last day to stop it is 4 December')}. ${a('d6','ren','Calder Analytics renews on 1 March')}, four days outside the window.</p>`},
 ow:{q:'Which of our NDAs are one-way?',title:'One-way NDAs',extra:['prot','Whose information is protected','text','Whose confidential information does the NDA protect?'],rows:['d3','d6'],
  html:a=>`<p>Two NDAs are one-way: ${a('d3','ty','Kestrel Data')} and ${a('d6','ty','Calder Analytics')}. Both protect only our information, so they do not cover anything the other side shares with us.</p>`},
 nt:{q:'Which NDAs need notice to stop them renewing?',title:'NDAs that need notice to stop renewal',extra:['ddl','Notice deadline','date','By when must notice be given to stop the next renewal?'],rows:['d1','d2','d3','d5','d6'],
  html:a=>`<p>Five of the six NDAs renew automatically unless we give notice. The first deadline is ${a('d2','ddl','Halden Freight on 4 December')}, then ${a('d1','ddl','Birch Labs on 15 December')}.</p><p>${a('d4','aut','Gulf Systems does not renew')}, so no notice is needed.</p>`}};
const pick=t=>{t=t.toLowerCase();if(/one[- ]?way|whose/.test(t))return 'ow';if(/notice|stop|deadline/.test(t))return 'nt';if(/nda|renew|90|expire|end/.test(t))return 'ren';return null};
let st=null;
function home(){st=null;rn.innerHTML=`<div class="qf"><button class="rq-bk qf-bk" data-q="back">${I.back}Review tables</button><h2>What do you want to find out?</h2><p class="qf-s">Ask a question about your contracts. Clavia finds the ones that matter, sets up the columns and answers.</p>
 <form class="qf-c" data-qf><textarea rows="2" placeholder="For example: which NDAs renew in the next 90 days?" aria-label="Your question"></textarea><div class="qf-cb"><span class="qf-scope">${I.search}${esc(RTN_SCOPE||'All folders')}</span><button class="qf-go" aria-label="Ask">${I.send}</button></div></form>
 <div class="qf-ch">${Object.values(QS).map(x=>`<button data-qs="${x.q}">${x.q}</button>`).join('')}</div></div>`;setTimeout(()=>{const t=rn.querySelector('textarea');t&&t.focus()},50)}
function step(){const x=QS[st.k];const cols=BASE.concat([x.extra]).filter(c=>!st.off.has(c[0]));
 rn.innerHTML=`<div class="qf"><button class="rq-bk qf-bk" data-q="back">${I.back}Review tables</button><div class="qf-u">${esc(st.q)}</div>
 <div class="qf-s1"><span class="qi">${Q}</span><div class="qf-b">
  <p class="qf-l ${st.n>=1?'':'shim'}">${st.n>=1?`Found ${DOCS.length} NDAs in 2 folders`:'Searching the Repository…'}</p>
  ${st.n>=1?`<div class="qf-docs">${DOCS.map(d=>`<label><input type="checkbox" data-d="${d[0]}"${st.docs.has(d[0])?' checked':''}><span class="cbx2">${I.check}</span><span class="doc">${DOC}</span><span class="n"><b>${d[1]}</b><small>${d[2]} · signed ${d[4]}</small></span></label>`).join('')}</div>`:''}
  ${st.n>=2?`<p class="qf-l">I’ll add these columns to answer it</p><div class="qf-cols">${cols.map(c=>`<div class="qf-col${c===x.extra?' key':''}"><span class="ti">${I[c[2]]}</span><span class="n"><b>${c[1]}</b><small>${c[3]}</small></span>${c===x.extra?'<em>Answers your question</em>':`<button data-off="${c[0]}" aria-label="Remove ${c[1]}">${I.x}</button>`}</div>`).join('')}</div>
  <div class="qf-act"><button class="primary" data-q="build">Build table and answer</button><span>${st.docs.size} documents · ${cols.length} columns</span></div>`:''}
 </div></div></div>`}
function ask(q){const k=pick(q);if(!k){rn.querySelector('.qf-c').insertAdjacentHTML('afterend','<p class="qf-err">In this demo Clavia can only search NDAs. Try one of the questions below.</p>');return}
 st={q,k,n:0,docs:new Set(DOCS.map(d=>d[0])),off:new Set()};step();setTimeout(()=>{st.n=1;step()},900);setTimeout(()=>{st.n=2;step();const el=rn.querySelector('.qf-cols');el&&enterAnim&&enterAnim(el,6)},1800)}
function build(){const x=QS[st.k];const cols=BASE.concat([x.extra]).filter(c=>!st.off.has(c[0]));const ids=DOCS.filter(d=>st.docs.has(d[0])).map(d=>d[0]);
 const F={},V={},PG={};DOCS.filter(d=>st.docs.has(d[0])).forEach(d=>{F[d[0]]={n:d[1],f:'nda',p:d[3],d:d[4],k:'NDA'};V[d[0]]={};PG[d[0]]={};cols.forEach((c,ci)=>{const v=VAL[c[0]][d[0]];V[d[0]][c[0]]=[v,null,null,v==='—'||v==='Not needed'?'mut':null];PG[d[0]][c[0]]=c[0]==='cp'||c[0]==='ty'?null:1+((ci*3+d[3])%d[3])})});
 const ac=(f,k,l)=>`<span class="cite" data-go="${f}:${k}">${l}</span>`;
 const OVR={};if(ids.includes('d6')&&cols.some(c=>c[0]==='r90'))OVR['d6:r90']={nr:'Renews on 1 March, four days after the 90-day window. Check whether you want it included.'};if(ids.includes('d2'))OVR['d2:nt']={nr:'The notice clause says 60 days, but a later email in the file mentions 30 days.'};
 const id='q'+Date.now();
 RTN_ADD(id,{F,FOLD:{nda:'NDAs'},FORDER:['nda'],COLS:cols.map(c=>({k:c[0],l:c[1],t:c[2],q:c[3]})),V,GV:{},QUOTE:{},SUMS:{},ROWS:ids.map(f=>({id:f,kind:'file',files:[f]})),OVR,PG,SEC:{cp:'Parties',ty:'1.1',ren:'7.1',aut:'7.2',nt:'7.3',r90:'7.1',prot:'2.1',ddl:'7.3'},src:'Signed NDAs: FY26',newd:[],uid:0,asg:{d2:'Roger Bennett'},ans:{q:st.q,rows:x.rows.filter(r=>ids.includes(r)),html:x.html(ac),ready:false}});
 RTN_MADE(x.title,'Repository')}
rn.addEventListener('submit',e=>{e.preventDefault();const t=rn.querySelector('textarea');const q=t.value.trim();if(q)ask(q)});
rn.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();rn.querySelector('form').requestSubmit()}});
rn.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b){if(b.dataset.q==='back'){ts=null;RN_TPL=null;RTM_BACK()}if(b.dataset.q==='build')build();return}
 const c=e.target.closest('[data-qs]');if(c){ask(c.dataset.qs);return}
 const o=e.target.closest('[data-off]');if(o){st.off.add(o.dataset.off);step();return}});
rn.addEventListener('change',e=>{const c=e.target.closest('[data-d]');if(c){c.checked?st.docs.add(c.dataset.d):st.docs.delete(c.dataset.d);const sp=rn.querySelector('.qf-act span');if(sp)sp.textContent=`${st.docs.size} documents · ${rn.querySelectorAll('.qf-col').length} columns`}});
/* ---- start from a template ---- */
const TDOCS=[['s1','Brightwell Systems — Supplier Agreement',14,'3 Mar 2025'],['s2','Halden Freight — Logistics Services Agreement',11,'18 Jun 2024'],['s3','Kestrel Data — Hosting Agreement',9,'1 Oct 2025'],['s4','Orion Health — Data Services Agreement',16,'12 Jan 2026'],['s5','Pinecrest — Staffing Agreement',8,'27 Aug 2025'],['s6','Calder Analytics — Analytics Subscription',7,'5 May 2025']];
const TV={
 'Expiry':['2 Mar 2027','17 Jun 2027','30 Sep 2028','11 Jan 2029','26 Aug 2027','4 May 2027'],
 'Auto-renewal':['Yes, 12 months unless 60 days’ notice','No, ends on expiry','Yes, 24 months unless 90 days’ notice','Yes, 12 months unless 30 days’ notice','No, ends on expiry','Yes, 12 months unless 30 days’ notice'],
 'Notice period':['60 days','Not needed','90 days','30 days','Not needed','30 days'],
 'Price increases':['Up to CPI + 3% a year','Fixed for the term','Up to 5% at renewal','Not addressed','Agreed rate card, reviewed yearly','Up to 7% at renewal'],
 'Termination for convenience':['Customer only · 90 days','Neither','Either party · 6 months','Neither','Customer only · 30 days','Neither'],
 'Renewal owner':['Matt Rivera','Grace Coleman','Matt Rivera','Priya Shah','Daniel Okafor','Priya Shah'],
 'Liability cap':['12 months’ fees','£2m','2× annual fees','12 months’ fees','£500k','Fees paid in the year'],
 'Indemnities':['IP and data breach','IP only','IP, data breach and third-party claims','IP and data breach','Employment claims','IP only'],
 'Service levels':['99.9%, credits up to 10%','On-time delivery 98%','99.95%, credits up to 15%','99.5%, credits up to 5%','Not addressed','99.5%, no credits'],
 'Data protection':['Yes','Yes','Yes','Yes','No','Yes'],
 'Subcontracting':['With consent','Freely, stays liable','With consent','Approved list only','With consent','Freely, stays liable'],
 'Insurance':['£5m professional indemnity','£10m public liability','£5m cyber and PI','£10m PI','£5m employer’s liability','Not addressed'],
 'Change of control':['Consent needed','Notice only','Termination right','Notice only','Neither','Consent needed'],
 'Assignment':['Consent needed','To affiliates on notice','Consent needed','To a successor on notice','Consent needed','To affiliates on notice'],
 'Consent needed':['Yes','No','Yes','No','No','Yes'],
 'Notice of change':['Within 30 days','Within 10 days','Before completion','Within 30 days','Not addressed','Within 14 days'],
 'Termination right':['Customer may end it on 60 days’ notice','No','Either party within 90 days','No','No','Customer may end it on 30 days’ notice'],
 'Counterparty':['Brightwell Systems Ltd','Halden Freight Ltd','Kestrel Data GmbH','Orion Health plc','Pinecrest Staffing LLC','Calder Analytics Ltd'],
 'Agreement type':['Supplier agreement','Services agreement','Hosting agreement','Data services agreement','Staffing agreement','Subscription'],
 'Effective date':['3 Mar 2025','18 Jun 2024','1 Oct 2025','12 Jan 2026','27 Aug 2025','5 May 2025'],
 'Governing law':['England and Wales','England and Wales','Germany','England and Wales','New York','England and Wales'],
 'Signed':['Yes','Yes','Yes','No','Yes','Yes']};
const TQ=['Clause 4.2 covers it','Not addressed','Clause 9.1 covers it','Schedule 2 covers it','Not addressed','Clause 6.3 covers it'];
const tyMap=t=>t==='date'?'date':t==='yn'?'yn':t==='cls'?'cls':'text';
let ts=null;
function tChips(){return ts.names.map(n=>`<span class="tq-tp">${P('<path d="m12 4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/>')}${esc(n)}</span>`).join('')+ts.att.map((a,i)=>`<span class="tq-at">${a[0]==='v'?P('<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/>'):DOC}${esc(a[1])}<button type="button" data-tq="rm" data-i="${i}" aria-label="Remove">${I.x}</button></span>`).join('')}
function tAdd(k){if(k==='v'&&!ts.att.some(a=>a[0]==='v'))ts.att.push(['v','Supplier contracts · 6 documents']);if(k==='u'&&!ts.att.some(a=>a[0]==='u'))ts.att.push(['u','4 files uploaded'])}
function tDocs(){const v=ts.att.some(a=>a[0]==='v'),u=ts.att.some(a=>a[0]==='u');return v?TDOCS:u?TDOCS.slice(0,4):[]}
function tplHome(){const t=rn.querySelector('textarea');const keep=t?t.value:'';
 rn.innerHTML=`<div class="qf tq"><button class="rq-bk qf-bk" data-q="back">${I.back}Review tables</button><h2>New review table</h2><p class="qf-s">Add the documents, and say anything else you need to know from them. Each field in the template becomes a column.</p>
 <form class="qf-c tq-c" data-tqf><div class="tq-chips">${tChips()}</div><textarea rows="2" placeholder="Add the documents, and say what you need to know from them" aria-label="What you need to know"></textarea><div class="qf-cb"><span class="tq-pw"><button type="button" class="tq-plus" data-tq="plus" aria-label="Add documents">${P('<path d="M12 5v14M5 12h14"/>')}</button><div class="tq-m" hidden><button type="button" data-tq="u">${P('<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5"/><path d="M5 15v2.5A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15"/>')}Upload files</button><button type="button" data-tq="v">${P('<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/>')}Add from Repository</button></div></span><button class="qf-go" aria-label="Start">${I.send}</button></div></form></div>`;
 const ta=rn.querySelector('textarea');ta.value=keep;setTimeout(()=>ta.focus(),50)}
function tStep(){const docs=tDocs();const cols=ts.cols.filter((c,i)=>!ts.off.has(i));const nc=cols.length+(ts.q?1:0);
 rn.innerHTML=`<div class="qf tq"><button class="rq-bk qf-bk" data-q="back">${I.back}Review tables</button><div class="qf-u tq-u">${ts.q?`<p>${esc(ts.q)}</p>`:''}<div class="tq-chips">${tChips().replace(/<button[^>]*data-tq="rm"[\s\S]*?<\/button>/g,'')}</div></div>
 <div class="qf-s1"><span class="qi">${Q}</span><div class="qf-b">
 ${!docs.length?`<p class="qf-l">Which documents should I read? The template sets the columns; the rows come from the documents you add.</p><div class="tq-ask"><button data-tq="v2">${P('<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="12" cy="12" r="3"/>')}Supplier contracts<small>Repository · 6 documents</small></button><button data-tq="u2">${P('<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5"/><path d="M5 15v2.5A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V15"/>')}Upload files<small>From your computer</small></button></div>`:`
  <p class="qf-l ${ts.n>=1?'':'shim'}">${ts.n>=1?`Read ${docs.length} documents`:`Reading ${docs.length} documents…`}</p>
  ${ts.n>=1?`<div class="qf-docs">${docs.map(d=>`<label><input type="checkbox" data-td="${d[0]}"${ts.docs.has(d[0])?' checked':''}><span class="cbx2">${I.check}</span><span class="doc">${DOC}</span><span class="n"><b>${esc(d[1])}</b><small>${d[2]} pages · signed ${d[3]}</small></span></label>`).join('')}</div>`:''}
  ${ts.n>=2?`<p class="qf-l">These columns come from ${esc(ts.names.length>1?ts.names.slice(0,-1).join(', ')+' and '+ts.names[ts.names.length-1]:ts.names[0])}${ts.q?', plus one for your question':''}</p><div class="qf-cols">${ts.q?`<div class="qf-col key"><span class="ti">${I.text}</span><span class="n"><b>${esc(tqLabel())}</b><small>${esc(ts.q)}</small></span><em>Your question</em></div>`:''}${ts.cols.map((c,i)=>ts.off.has(i)?'':`<div class="qf-col"><span class="ti">${I[tyMap(c.t)]||I.text}</span><span class="n"><b>${esc(c.l)}</b><small>${esc(c.q)}</small></span><button data-toff="${i}" aria-label="Remove ${esc(c.l)}">${I.x}</button></div>`).join('')}</div>
  <div class="qf-act"><button class="primary" data-tq="build">Build table</button><span>${ts.docs.size} documents · ${nc} columns</span></div>`:''}`}
 </div></div></div>`}
function tqLabel(){return ts.q.replace(/[.!]+$/,'')}
function tGo(){const docs=tDocs();if(!docs.length){tStep();return}ts.docs=new Set(docs.map(d=>d[0]));ts.n=0;tStep();setTimeout(()=>{if(!ts)return;ts.n=1;tStep()},900);setTimeout(()=>{if(!ts)return;ts.n=2;tStep();const el=rn.querySelector('.qf-cols');el&&enterAnim&&enterAnim(el,6)},1800)}
function tBuild(){const docs=tDocs().filter(d=>ts.docs.has(d[0]));if(!docs.length)return;const cols=ts.cols.filter((c,i)=>!ts.off.has(i)).map((c,i)=>({k:'t'+i,l:c.l,t:tyMap(c.t),q:c.q}));if(ts.q)cols.unshift({k:'tq',l:tqLabel(),t:'text',q:ts.q});
 const F={},V={},PG={},SEC={},OVR={};docs.forEach(d=>{F[d[0]]={n:d[1],f:'sup',p:d[2],d:d[3],k:'Supplier agreement'};V[d[0]]={};PG[d[0]]={};const di=TDOCS.findIndex(x=>x[0]===d[0]);
  cols.forEach((c,ci)=>{const v=c.k==='tq'?TQ[di]:(TV[c.l]||TQ)[di];const mut=/^Not addressed|^Not needed/.test(v);V[d[0]][c.k]=[v,null,null,mut?'mut':null];PG[d[0]][c.k]=1+((ci*3+d[2])%d[2]);SEC[c.k]=SEC[c.k]||((ci%9)+2)+'.'+((ci%3)+1)})});
 if(docs.some(d=>d[0]==='s4')&&cols[1])OVR['s4:'+cols[1].k]={nr:'Two clauses point different ways here. Check which one wins.'};
 const id='t'+Date.now(),title=ts.names.length===1?ts.names[0]+': supplier contracts':'Supplier contracts';
 RTN_ADD(id,{F,FOLD:{sup:'Supplier contracts'},FORDER:['sup'],COLS:cols,V,GV:{},QUOTE:{},SUMS:{},ROWS:docs.map(d=>({id:d[0],kind:'file',files:[d[0]]})),OVR,PG,SEC,src:'Supplier contracts',newd:[],uid:0,asg:{}});
 ts=null;RN_TPL=null;RTN_MADE(title,'Repository')}
RTN_API.tpl=(its,names)=>{ts={cols:its,names,att:[],off:new Set(),docs:new Set(),q:'',n:0};RN_TPL=1;if(location.hash==='#tables/new'&&RTN.isConnected)tplHome();else mxOpen('tables','new')};
rn.addEventListener('click',e=>{if(!ts)return;const b=e.target.closest('[data-tq]');const m=rn.querySelector('.tq-m');
 if(!b){if(m&&!e.target.closest('.tq-pw'))m.hidden=true;const o=e.target.closest('[data-toff]');if(o){ts.off.add(+o.dataset.toff);tStep()}return}
 const k=b.dataset.tq;e.stopPropagation();
 if(k==='plus'){m.hidden=!m.hidden;return}
 if(k==='u'||k==='v'){tAdd(k);m.hidden=true;rn.querySelector('.tq-chips').innerHTML=tChips();return}
 if(k==='rm'){ts.att.splice(+b.dataset.i,1);rn.querySelector('.tq-chips').innerHTML=tChips();return}
 if(k==='u2'||k==='v2'){tAdd(k[0]);tGo();return}
 if(k==='build'){tBuild();return}},true);
rn.addEventListener('submit',e=>{if(!ts||!e.target.closest('[data-tqf]'))return;e.preventDefault();e.stopImmediatePropagation();ts.q=rn.querySelector('textarea').value.trim();tGo()},true);
rn.addEventListener('change',e=>{if(!ts)return;const c=e.target.closest('[data-td]');if(c){c.checked?ts.docs.add(c.dataset.td):ts.docs.delete(c.dataset.td);const sp=rn.querySelector('.qf-act span');if(sp)sp.textContent=`${ts.docs.size} documents · ${rn.querySelectorAll('.qf-col').length} columns`}},true);
RTN_API.route=()=>{if(ts&&RN_TPL)tplHome();else{ts=null;home()}};
}
}
return { host: RTM_HOST, rv: RTM_RV, layer: RTM_L, W: RTM_W, boot: () => booted || boot(), get booted() { return booted; },
  setTables: (x) => { RTM_TABLES = x; }, rn: RTN_HOST, rnRoute: () => RTN_API.route(), setScope: (v) => { RTN_SCOPE = v; }, setCur: (x) => { RTM_CUR = x; }, get cur() { return RTM_CUR; } };
})() : null;

/* ==================================================================
   RT_MATCH: how our tables reach the prototype's page, and the list
================================================================== */
/* the two tables the prototype has its own answers for; every other table is ours, in its shape */
const RTM_PROTO_SET = { northwind: 'nw', 'supplier-renewals': 'sup' };
const RTM_SRC = { northwind: 'Data room', 'supplier-renewals': 'Supplier folder' };
const rtmDay = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const rtmShortDay = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
const rtmSetId = (t) => RTM_PROTO_SET[t.id] || (t.rtmSet ? 'made:' : 'seed:') + t.id;
const rtmSource = (t) => RTM_SRC[t.id] || t.rtmSrc || (t.vault ? (mxVault(t.vault)?.source === 'upload' || !mxVault(t.vault) ? 'Repository' : 'Repository') : 'Uploaded');
/* how many documents the page shows for a table */
const rtmDocs = (t) => t.id === 'northwind' ? 59 : t.id === 'supplier-renewals' ? 11 : t.docs.length;

/* a table the prototype's new-table flow built: kept in our list, with the answers it was built with */
function rtmMade(name, src, set) {
  const cols = set.COLS.map(c => ({ id: c.k, key: c.k, label: c.l, type: { date: 'date', yn: 'yesno', cls: 'tag' }[c.t] || 'text', q: c.q }));
  const docs = Object.entries(set.F).map(([id, f]) => ({ id, name: f.n, kind: f.k || 'Agreement', pages: f.p || 1 }));
  const cells = {};
  for (const d of docs) { cells[d.id] = {}; for (const c of cols) { const v = set.V[d.id]?.[c.id]?.[0]; if (v != null) cells[d.id][c.id] = [v, `p. ${set.PG[d.id]?.[c.id] || 1}`, v]; } }
  const t = { id: pbUid('rvt'), name, status: 'draft', owner: USER.name, updated: mxNow(), description: '',
    cols, docs, cells, marks: {}, rtmSet: set, rtmSrc: src };
  rtData().unshift(t); save();
  mxOpen('tables', t.id);
}
/* the new review table page: #tables/new */
function rtmNewView() {
  RTM.boot();
  if (RTM.booted) RTM.W.leave?.();
  RTM.rv.hidden = true;
  queueMicrotask(() => {
    try {
      RTM.rnRoute();
      const v = RTM.rn.firstElementChild;
      v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter');
    } catch (err) { console.error(err); }
  });
  return RTM.rn;
}

/* one of our tables, in the shape the prototype's page reads:
   files, columns, answers [value], the passage each came from, and what the team did to each answer */
function rtmSetOf(t) {
  const F = {}, V = {}, QUOTE = {}, PG = {}, OVR = {}, COLS = [];
  const tmap = { text: 'text', tag: 'pick', playbook: 'pick', date: 'date', number: 'num', yesno: 'yn', quote: 'text' };
  for (const c of t.cols) {
    const x = { k: c.id, l: c.label, t: c.opts ? 'pick' : (tmap[c.type] || 'text'), q: c.q };
    if (c.opts) x.opts = Object.entries(c.opts).map(([v, tone]) => ({ v, c: tone || 'grey' }));
    COLS.push(x);
  }
  const who = (n) => n || 'Roger Bennett';
  for (const d of t.docs) {
    const m = /\.([a-z0-9]{2,4})$/i.exec(d.name);
    F[d.id] = { n: rtShort(d.name), x: m ? m[1].toLowerCase() : 'pdf', f: 'all', p: d.pages || 12, d: rtmDay(t.updated), k: d.kind || 'Agreement' };
    V[d.id] = {}; PG[d.id] = {};
    for (const c of t.cols) {
      const a = rtAnswer(t, d, c);
      if (!a) continue;
      V[d.id][c.id] = [a[0]];
      const pm = /p\. ?(\d+)/.exec(a[1] || '');
      if (pm) PG[d.id][c.id] = +pm[1];
      const head = String(a[1] || '').split(' · ')[0] || c.label;
      const q = String(a[2] || a[0]).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
      QUOTE[d.id + ':' + c.id] = [[d.id, `p. ${pm ? pm[1] : 1}, §${head}`, `<mark>${q}</mark>`]];
    }
  }
  for (const [k, mk] of Object.entries(t.marks || {})) {
    const [di, ci] = k.split('|');
    if (!F[di]) continue;
    const o = {};
    if (mk.state === 'verified') o.ok = `${who(mk.by)}, ${rtmShortDay(mk.when) || '18 Nov'}`;
    if (mk.state === 'flagged') o.flag = true;
    const cm = (mk.comments || []).map(x => [who(x.by), rtmShortDay(x.when) || '18 Nov', x.text]);
    if (mk.state === 'flagged' && mk.note) cm.unshift([who(mk.by), rtmShortDay(mk.when) || '18 Nov', mk.note]);
    if (cm.length) o.cm = cm;
    if (mk.amended) { o.nr = `${mk.amended.from} says ${mk.amended.v}.`; o.alts = [[mk.amended.v, mk.amended.ref, `<mark>${mk.amended.quote || mk.amended.v}</mark>`]]; }
    OVR[di + ':' + ci] = o;
  }
  const v = t.vault && mxVault(t.vault);
  return { F, FOLD: { all: v ? v.name : 'Uploaded documents' }, FORDER: ['all'], COLS, V, GV: {}, QUOTE, SUMS: {},
    ROWS: t.docs.map(d => ({ id: d.id, kind: 'file', files: [d.id] })), OVR, PG, SEC: {}, src: v ? v.name : 'Uploaded documents',
    newd: [], uid: 0, asg: {} };
}

/* the table page: #tables/<id> */
function rtmTablesView() {
  const o = MX.tables.open;
  const t = o && rtFind(o);
  if (!t) { if (RTM.booted) RTM.W.leave?.(); RTM.rv.hidden = true; return rtmList(); }
  const tables = rtData().map(x => ({ id: x.id, n: x.name, st: x.status === 'live' ? 'pub' : 'dr', set: rtmSetId(x) }));
  RTM.setTables(tables);
  const i = tables.findIndex(x => x.id === t.id);
  RTM.setCur(tables[i]);
  queueMicrotask(() => {
    try {
      RTM.boot();
      const sid = tables[i].set;
      if (sid.startsWith('seed:')) RTM.W.addSet(sid, rtmSetOf(t));
      if (sid.startsWith('made:')) RTM.W.addSet(sid, structuredClone(t.rtmSet));
      RTM.rv.hidden = false;
      RTM.rv.classList.remove('enter'); void RTM.rv.offsetWidth; RTM.rv.classList.add('enter');
      RTM.W.route('review/' + i);
    } catch (err) { console.error(err); }
  });
  return RTM.host;
}
/* leaving the page puts away what it had open over the app */
addEventListener('hashchange', () => {
  if (!RTM || !RTM.booted) return;
  if (!/^#tables\/(?!new$)./.test(location.hash)) { RTM.rv.hidden = true; try { RTM.W.leave?.(); } catch {} }
});

/* the list: the shared list table, with the prototype's columns and the New menu's three ways in */
function rtmList() {
  const d = rtData();
  rtGlyphs();
  const st = MX.tables.list;
  /* the prototype's grid tracks and its sheet glyph */
  const SHEET = '<svg viewBox="0 0 24 20" fill="none" aria-hidden="true"><rect x=".5" y=".5" width="23" height="19" rx="3.5" fill="#fff" stroke="rgba(24,24,24,.3)"/><path d="M1 4.5a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3V6H1z" fill="#eceeec"/><path d="M.5 6h23M.5 10.5h23M.5 15h23" stroke="rgba(24,24,24,.16)"/><path d="M8 .5v19M16 .5v19" stroke="rgba(24,24,24,.16)"/><path d="M.5 6h23" stroke="rgba(24,24,24,.26)"/><path d="M8 .5v19" stroke="rgba(24,24,24,.26)"/></svg>';
  const COLS = [
    { key: 'name', label: 'Name', track: 'minmax(340px, 2.8fr)', fitLead: true,
      cell: (x) => [h('span', { class: 'rtm-sheet', 'aria-hidden': 'true', html: SHEET }), h('span', { class: 'pb-row-name' }, x.name || 'Untitled review table')] },
    { key: 'status', label: 'Status', track: 'minmax(108px, .8fr)', cell: (x) => pbStatus(x.status) },
    { key: 'docs', label: 'Documents', track: 'minmax(80px, .5fr)', num: true, cell: (x) => String(rtmDocs(x)) },
    { key: 'source', label: 'Source', track: 'minmax(110px, .7fr)', cell: (x) => h('span', { class: 'rtm-src' }, rtmSource(x)) },
    { key: 'owner', label: 'Owner', track: 'minmax(150px, 1fr)', cell: (x) => mxPerson(x.owner) },
    { key: 'updated', label: 'Last updated', track: 'minmax(96px, .7fr)', desc: true, cls: 'pb-td-when', cell: (x) => pbWhen(x.updated).replace(/^(Today|Yesterday), .*/, '$1') },
    { key: 'cols', label: 'Columns', track: 'minmax(80px, .5fr)', num: true, off: true, cell: (x) => String(x.cols.length) },
  ];
  /* the New menu, in the prototype's words */
  const NEW_IC = {
    chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V16A2 2 0 0 1 4 14z"/>',
    template: '<path d="M14 3H8a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8l-5-5Zm0 0v5h5M9 13h6M9 17h4"/>',
    vault: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="12" cy="12" r="3"/><path d="M12 9v-.5M15 12h.5"/>',
  };
  const ico = (k) => h('span', { html: `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${NEW_IC[k]}</svg>` }).firstChild;
  const ways = [
    { key: 'chat', name: 'Start in chat', desc: 'Add documents and say what you need. Clavia sets up the columns.', icon: () => ico('chat') },
    { key: 'template', name: 'Start from a template', desc: 'Use columns your team has already refined.', icon: () => ico('template') },
    { key: 'vault', name: 'Review a folder', desc: 'Ask the same questions of every document in a Repository folder.', icon: () => ico('vault') },
  ];
  const pickWay = (k) => {
    if (k === 'chat') { RTM.setScope(null); return mxOpen('tables', 'new'); }
    if (k === 'template') { RTM.boot(); return RTM.W.openTplM(true); }
    rtPickVault((v) => { RTM.setScope(v.name); mxOpen('tables', 'new'); });
  };
  const t = mxTable({
    title: 'Review tables', cta: { label: 'New review table', menu: ways, pick: pickWay },
    label: 'Review tables', st, empty: 'No review tables yet.', columns: COLS, columnsKey: 'rtables-v2',
    tabs: () => ['draft', 'live'].map(k => ({ k, label: PB_STATUS[k].label,
      mark: () => h('span', { class: 'pb-st mx-fpop-st', 'data-st': k }, h('span', { class: 'pb-st-ic', html: PB_STATUS[k].svg })) })),
    tabOf: (x) => x.status, allLabel: 'All status', viewCount: false,
    drops: ['owner'], more: ['source'],
    filters: [
      { key: 'owner', label: 'Owner', of: (x) => x.owner || '', mark: (v) => mxFace(v, 'pb-av mx-fpop-av'),
        label_of: (v) => v && v === USER.name ? `${v} (You)` : v, order: (v) => v === USER.name ? -1 : 0 },
      { key: 'source', label: 'Source', of: (x) => rtmSource(x) },
    ],
    groups: [
      { key: 'status', label: 'Status', of: (x) => x.status, label_of: (v) => PB_STATUS[v]?.label || v },
      { key: 'owner', label: 'Owner', of: (x) => x.owner || '', mark: (v) => mxFace(v, 'pb-av') },
      { key: 'source', label: 'Source', of: (x) => rtmSource(x) },
    ],
    search: true, views: ['list'],
    items: () => d,
    text: (x) => [x.name, x.owner, rtmSource(x), x.description, ...x.docs.map(f => f.name), ...x.cols.map(c => c.label)].join(' '),
    val: (x, k) => k === 'docs' ? rtmDocs(x) : k === 'cols' ? x.cols.length : k === 'updated' ? x.updated : k === 'status' ? x.status
      : k === 'source' ? rtmSource(x).toLowerCase() : (x[k] || '').toLowerCase(),
    open: (x) => mxOpen('tables', x.id),
    menu: (x, row) => [
      { label: 'Open', icon: 'files', run: () => mxOpen('tables', x.id) },
      { label: 'Edit with Chat', icon: 'ask', run: () => rtEditInChat(x) },
      { label: 'Duplicate', icon: 'copy', run: () => {
        const c = structuredClone(x);
        Object.assign(c, { id: pbUid('rvt'), name: x.name + ' copy', status: 'draft', published: null, owner: USER.name, updated: mxNow(), versions: null, marks: {} });
        d.splice(d.indexOf(x) + 1, 0, c); save(); MX.flash = c.id; t.paint();
      } },
      { rule: true },
      { label: 'Delete', icon: 'trash', danger: true, run: () => mxRemove(d, x, row, 'review table', (back) => back && t.paint()) },
    ],
  });
  return mxListPage('Review tables', mxCta('New review table', (btn, keyboard) => pbWaysMenu(btn, 'rvt-new', ways, pickWay, { keyboard }), true), t.el);
}
