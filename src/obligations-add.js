/* ── Add Obligations, 7 Dec ─────────────────────────────────────────────
   Two ways in, from the header menu:
   1. Upload Signed Contracts: the "Extract from Signed Contracts" dialog (drop zone with the fanned pages,
      Choose Files, Add From Vault / DocuSign / SharePoint / iManage / OneDrive). Read Contracts reads them in
      place, one after another; each row then says whose contract it is and lists what it found, with the
      clause. Add N Obligations puts them on the list under To Check.
   2. Add Manually: the Intake "Submit New Request" form (title and × at the top, Cancel and the primary in the
      footer). The picked clause shows its text under the field. Documents (optional) come from the computer,
      Vault, Outlook or a connected app.
   The reading is scripted: a file is matched to a signed contract in the Vault by the counterparty in its
   name, or else to the next one not read yet. OB_ADD2 = false goes back to the 1 Dec menu and form. */
const OB_ADD2 = true;

const OBA_X = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>';
const OBA_CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
const OBA_UP = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 14.5v4A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-4"/></svg>';
const OBA_PLUS = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>';
const OBA_TICK = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="currentColor"/><path d="m5.2 8.2 1.9 1.9 3.8-4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const OBA_SRC_SIGNED = [['vault', 'Repository'], ['docusign', 'DocuSign'], ['sharepoint', 'SharePoint'], ['imanage', 'iManage'], ['onedrive', 'OneDrive']];
const OBA_SRC_DOCS = [['vault', 'Repository'], ['outlook', 'Outlook'], ['sharepoint', 'SharePoint'], ['onedrive', 'OneDrive'], ['imanage', 'iManage']];

/* emails a commitment is often agreed in, for "Add From → Outlook" */
if (OB_ADD2 && typeof PB_MORE_SOURCES !== 'undefined' && !PB_MORE_SOURCES.outlook) PB_MORE_SOURCES.outlook = { name: 'Outlook', where: 'Inbox · Legal', files: [
  'Re: 2027 price list for Calder Analytics.msg', 'Re: Harbor Retail onboarding dates – confirmed.msg',
  'Ostrava Bank – audit window agreed for March.msg', 'Granite Facilities – site access passes.msg'] };

const obaSrcName = (id, list) => ((list.find(([k]) => k === id) || [])[1] || id);
const obaSrcMark = (id) => id === 'vault' ? TPN_VAULT_IC : pbBrand(id, 10);

/* the add menu that opens under a tile or an "Add" link: Computer, then Vault, then the apps */
function obaFromMenu(anchor, list, choose, fromSource, withComputer) {
  const [v, ...apps] = list;
  menu(anchor, [
    ...(withComputer ? [{ label: 'From Computer', html: OBA_UP, run: choose }, { rule: true }] : []),
    { label: v[1], html: TPN_VAULT_IC, run: () => fromSource(v[0]) }, { rule: true },
    ...apps.map(([id, label]) => ({ label, html: pbBrand(id, 16), run: () => fromSource(id) }))]);
  if (openMenu) { openMenu.classList.add('mx-add-menu'); openMenu.style.left = anchor.getBoundingClientRect().left + 'px'; openMenu.style.zIndex = 200; }
}

/* ── 1. Upload Signed Contracts ─────────────────────────────────── */
/* 7 Dec (2nd pass, "what happens after that is very random … we need a confirmation stage or something async"):
   three stages in one dialog.
   1. Choose: drop zone, Choose Files, Add From. Footer: Cancel · Read N Contracts.
   2. Reading: the title becomes "Reading N Contracts"; each contract is a row that turns from Reading to "4 found".
      Keep Working closes the dialog and the reading carries on; when it ends a toast offers Review, which reopens it.
   3. Review: "Review N Obligations", grouped under their contract (name, counterparty, signed). Each obligation is
      ticked, with its due date, owner and clause; clicking it shows the clause text. Contracts with nothing new say why.
      Footer: Cancel · Add N Obligations (the count follows the ticks). Added obligations count as checked and open
      on the list with Undo. */
function obUpload(t, preset = []) {
  const rows = [];   // { id, name, src, st: ready | reading | done, c, k: new | have | none, got, have }
  let n = 0, phase = 'pick', timers = [], hidden = false;
  const pickOn = new Set();   // obligation ids ticked on Review
  const openRow = new Set();  // obligation ids showing their clause
  const dim = h('div', { class: 'pb-dim tpn-dim oba-up-dim', onclick: (e) => { if (e.target === dim) dismiss(); } });
  const onKey = (e) => { if (hidden) return; if (e.key === 'Escape' && !document.querySelector('.pb-dim:not(.tpn-dim)')) { e.stopPropagation(); dismiss(); } };
  const close = () => { timers.forEach(clearTimeout); removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  /* closing while reading keeps the reading going; any other close ends it */
  const hide = () => { hidden = true; dim.classList.add('is-closing'); setTimeout(() => { if (hidden) { dim.hidden = true; dim.classList.remove('is-closing'); } }, 150);
    pbToast(`Reading ${mxPlural(rows.length, 'contract')}. You can keep working`); };
  const show = () => { hidden = false; dim.hidden = false; dim.classList.remove('is-closing'); paint(); };
  const dismiss = () => phase === 'reading' ? hide() : close();
  addEventListener('keydown', onKey, true);
  const pick = h('input', { type: 'file', multiple: true, hidden: true, accept: '.doc,.docx,.pdf',
    onchange: () => { add([...pick.files].map(f => ({ name: f.name, src: 'computer' }))); pick.value = ''; } });
  const choose = () => pick.click();

  const add = (files) => {
    if (phase !== 'pick') return;
    let dup = 0, bad = 0;
    for (const f of files) {
      if (rows.some(r => r.name === f.name)) { dup++; continue; }
      if (!/\.(docx?|pdf)$/i.test(f.name)) { bad++; continue; }
      rows.push({ id: 'u' + (++n), name: f.name, src: f.src, st: 'ready', fresh: true });
    }
    if (bad) pbToast(bad === 1 ? 'Only Word or PDF files can be added' : `${bad} files weren’t Word or PDF`);
    else if (dup) pbToast(dup === 1 ? 'That contract is already here' : `${dup} contracts were already here`);
    paint();
  };
  const fromSource = (id) => {
    const d = obData();
    if (id === 'vault') return mxPick({ title: 'From Repository', sub: 'Choose signed contracts', action: 'Add',
      groups: [
        { label: 'Not read yet', items: OB_PENDING.filter(c => !d.read.includes(c.id)).map(c => ({ id: c.file, label: c.name, sub: `Signed ${c.signed}` })) },
        { label: 'Obligations tracked', items: OB_CONTRACTS.map(c => ({ id: c.file, label: c.name, sub: `Signed ${c.signed}` })) }],
      onDone: (names) => add(names.map(nm => ({ name: nm, src: 'vault' }))) });
    sourcePicker(id, (names) => add(names.map(nm => ({ name: nm, src: id }))));
  };

  /* which signed contract a file is read as (scripted) */
  const mapC = (r) => {
    const d = obData(), low = r.name.toLowerCase();
    const taken = new Set(rows.filter(x => x !== r && x.c).map(x => x.c.id));
    const free = OB_PENDING.filter(c => !d.read.includes(c.id) && !taken.has(c.id));
    const named = (c) => low.includes(c.cp.toLowerCase().split(' ')[0]);
    let c;
    if ((c = free.find(x => x.file === r.name))) return { c, k: 'new' };
    if ((c = OB_CONTRACTS.find(x => x.file === r.name))) return { c, k: 'have' };
    if ((c = free.find(named))) return { c, k: 'new' };
    if ((c = OB_CONTRACTS.find(named))) return { c, k: 'have' };
    if ((c = free[0])) return { c, k: 'new' };
    return { c: null, k: 'none' };
  };
  const read = () => {
    phase = 'reading';
    rows.forEach(r => { r.st = 'reading'; });
    rows.forEach((r, i) => timers.push(setTimeout(() => {
      Object.assign(r, mapC(r));
      if (r.k === 'new' && r.c.scan) { r.k = 'none'; r.scan = true; }
      r.got = r.k === 'new' ? (r.c.obi ? structuredClone(r.c.obi) : OB_PENDING_OBS.filter(o => o.contract === r.c.id)) : [];
      r.got.forEach(o => pickOn.add(o.id));
      if (r.k === 'new' && !r.got.length) r.k = 'none';
      r.have = r.k === 'have' ? obAll().filter(o => o.contract === r.c.id).length : 0;
      r.st = 'done';
      if (rows.every(x => x.st === 'done')) {
        phase = 'review';
        if (hidden) { const f = found(); pbToast(f ? `Found ${mxPlural(f, 'obligation')} in ${mxPlural(rows.length, 'contract')}` : `Read ${mxPlural(rows.length, 'contract')}. Nothing new to add`, { label: 'Review', run: show }); }
      }
      if (!hidden) paint();
    }, 1400 + i * 800)));
    paint();
  };
  const found = () => rows.reduce((s, r) => s + (r.got?.length || 0), 0);
  const commit = () => {
    const d = obData();
    const added = [], used = [];
    for (const r of rows.filter(x => x.k === 'new')) {
      const got = structuredClone(r.got.filter(o => pickOn.has(o.id)));
      got.forEach(o => { delete o.check; });   // checked here, on Review
      d.items.push(...got); d.read.push(r.c.id); used.push(r.c.id); added.push(...got);
      got.forEach(o => { obLog(o, null, `found this in the executed agreement, ${obRef(o.clause)}`); obLog(o, USER.name, `checked this against ${obRef(o.clause)}`); });
    }
    save(); close();
    if (!added.length) return;
    MX.obligations.list.tab = 'open'; MX.obligations.list.group = null;
    if (MX.obligations.open === 'empty') MX.obligations.open = null;
    MX.flash = added.map(o => o.id);
    go('obligations');
    pbToast(`${mxPlural(added.length, 'obligation')} added`, { label: 'Undo', run: () => {
      d.items = d.items.filter(o => !added.includes(o)); d.read = d.read.filter(x => !used.includes(x)); save(); go('obligations'); } });
  };

  const zone = h('div', { class: 'tpn-zone', role: 'button', tabindex: '0', onclick: choose, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } } });
  ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'dragleave' && zone.contains(e.relatedTarget)) return; zone.classList.remove('is-over'); }));
  dim.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-over'); });
  dim.addEventListener('dragleave', (e) => { if (!e.relatedTarget || !dim.contains(e.relatedTarget)) zone.classList.remove('is-over'); });
  dim.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('is-over'); add([...(e.dataTransfer?.files || [])].map(f => ({ name: f.name, src: 'computer' }))); });
  const ICON_UP = TPN_IC('<path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 14.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>', 20, 1.5);
  const acts = () => h('span', { class: 'tpn-acts' },
    h('button', { class: 'btn', type: 'button', onclick: (e) => { e.stopPropagation(); choose(); } }, 'Choose Files'),
    h('button', { class: 'btn', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); obaFromMenu(e.currentTarget, OBA_SRC_SIGNED, choose, fromSource, false); } }, 'Add From',
      h('span', { class: 'tpn-c', html: TPN_IC('<path d="m7 10 5 5 5-5"/>', 13, 1.8) })));

  /* a contract's row: the file, then (once read) whose it is; the right edge says where it stands */
  const fileHead = (r, right) => {
    const ext = mxExt(r.name);
    const from = r.src && r.src !== 'computer' ? h('span', { class: 'tpn-tile-src', 'data-tip': 'From ' + obaSrcName(r.src, OBA_SRC_SIGNED), html: obaSrcMark(r.src) }) : null;
    const item = h('div', { class: 'mx-rqf-item tpn-f oba-f' + (r.fresh ? ' is-fresh' : '') },
      h('span', { class: 'tpn-tile is-' + (ext === 'pdf' ? 'pdf' : 'doc') }, mxTile('file', ext), from),
      h('span', { class: 'mx-rqf-pick-t' }, h('span', { class: 'mx-rqf-pick-n' }, r.name.replace(/\.[a-z0-9]{2,4}$/i, '')),
        r.st === 'done' && r.c ? h('span', { class: 'mx-rqf-pick-s' }, `${r.c.cp} · Signed ${r.c.signed}`) : null),
      right);
    r.fresh = false;
    return item;
  };
  const statusOf = (r) => {
    if (r.st === 'ready') return h('button', { class: 'mx-rqf-file-x', type: 'button', 'aria-label': 'Remove ' + r.name, 'data-tip': 'Remove', html: OBA_X,
      onclick: (e) => { e.stopPropagation(); rows.splice(rows.indexOf(r), 1); paint(); } });
    if (r.st === 'reading') return h('span', { class: 'oba-st' }, h('span', { class: 'oba-spin' }), 'Reading');
    if (r.k === 'new') return h('span', { class: 'oba-st is-yes' }, h('span', { class: 'oba-st-ic', html: OBA_TICK }), `${r.got.length} found`);
    if (r.k === 'have') return h('span', { class: 'oba-st' }, 'Already tracked');
    return h('span', { class: 'oba-st' }, r.scan ? 'Couldn’t read' : 'Not matched');
  };
  /* Review: each obligation ticked, with what it is, when, who, and the clause it comes from */
  const obRow = (o) => {
    const on = pickOn.has(o.id), open = openRow.has(o.id), cl = obClause(o);
    const meta = [o.due ? `Due ${obDate(o.due, true)}` : (o.when || null), o.owner || 'Unassigned', cl ? `Clause ${obNoText(cl.no)} · ${cl.head}` : null].filter(Boolean);
    const box = h('button', { class: 'oba-rv-box', type: 'button', role: 'checkbox', 'aria-checked': String(on), 'aria-label': (on ? 'Leave out ' : 'Include ') + o.title,
      onclick: (e) => { e.stopPropagation(); on ? pickOn.delete(o.id) : pickOn.add(o.id); paint(); } },
      h('span', { class: 'mx-tpk-box' + (on ? ' is-on' : ''), html: on ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.3 2.8 2.8 6.2-6.4"/></svg>' : '' }));
    return h('div', { class: 'oba-rv' + (on ? '' : ' is-off') + (open ? ' is-open' : '') },
      h('div', { class: 'oba-rv-h', role: 'button', tabindex: '0', 'aria-expanded': String(open),
        onclick: () => { open ? openRow.delete(o.id) : openRow.add(o.id); paint(); },
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
        box,
        h('span', { class: 'oba-rv-t' }, h('span', { class: 'oba-rv-n' }, obTypeIc(o.type), o.title), h('span', { class: 'oba-rv-m' }, meta.join(' · '))),
        h('span', { class: 'oba-rv-c', html: OBA_CHEV })),
      open && cl ? h('div', { class: 'oba-quote oba-rv-q' }, h('p', {}, ...obHilite(cl.text, o))) : null);
  };
  const more = h('button', { class: 'mx-rqf-more', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); obaFromMenu(more, OBA_SRC_SIGNED, choose, fromSource, true); } },
    h('span', { class: 'mx-rqf-more-ic', html: OBA_PLUS }), 'Add');
  const list = h('div', { class: 'tpn-files' });
  const foot = h('div', { class: 'tpn-foot' });
  const titleEl = h('h2', { class: 'pb-dlg-t' });

  const paint = () => {
    const has = rows.length > 0;
    dlg.classList.toggle('has-files', has);
    dlg.dataset.phase = phase;
    const f = found(), ticked = [...pickOn].length;
    titleEl.textContent = phase === 'pick' ? 'Upload Signed Contracts'
      : phase === 'reading' ? `Reading ${mxPlural(rows.length, 'Contract')}`
      : f ? `Review ${mxPlural(f, 'Obligation')}` : 'Nothing New to Add';
    if (!has) zone.replaceChildren(
      h('span', { class: 'tpn-fan', 'aria-hidden': 'true' },
        h('span', { class: 'tpn-page is-l' }, h('i'), h('i'), h('i'), h('b', { class: 'is-pdf' }, 'PDF')),
        h('span', { class: 'tpn-page is-r' }, h('i'), h('i'), h('i'), h('b', {}, 'DOC')),
        h('span', { class: 'tpn-zone-ic', html: ICON_UP })),
      h('span', { class: 'tpn-zone-t' }, 'Drop signed contracts here'),
      acts());
    if (phase === 'review') {
      /* contracts with something new first, then the rest, each saying why there is nothing to add */
      const order = [...rows.filter(r => r.k === 'new'), ...rows.filter(r => r.k !== 'new')];
      list.replaceChildren(h('div', { class: 'oba-rv-list' }, ...order.map(r => h('div', { class: 'oba-rv-ct' },
        fileHead(r, r.k === 'new' ? h('span', { class: 'oba-st' }, `${r.got.filter(o => pickOn.has(o.id)).length} of ${r.got.length}`) : null),
        r.k === 'new' ? h('div', { class: 'oba-rv-obs' }, ...r.got.map(obRow))
          : h('p', { class: 'oba-rv-why' }, r.k === 'have' ? `${mxPlural(r.have, 'obligation')} from this contract ${r.have === 1 ? 'is' : 'are'} already on the list.`
            : r.scan ? 'This is a scanned image with no text layer, so it could not be read.' : r.c ? 'No obligations in this contract.' : 'This file did not match a signed contract in the Repository.')))));
    } else {
      list.replaceChildren(...(has ? [h('div', { class: 'mx-rqf-list oba-list' }, ...rows.map(r => fileHead(r, statusOf(r)))), phase === 'pick' ? more : null].filter(Boolean) : []));
    }
    const btn = (label, on, cls = 'btn--primary') => h('button', { class: 'btn ' + cls, type: 'button', disabled: !on, onclick: on || undefined }, label);
    foot.replaceChildren(
      phase === 'reading' ? h('span', { class: 'tpn-foot-l oba-foot-note' }, 'Reading carries on if you close this') : h('span', { class: 'tpn-foot-l' }),
      ...(phase === 'pick' ? [btn('Cancel', close, 'btn-quiet'), btn(rows.length > 1 ? `Read ${rows.length} Contracts` : 'Read Contract', has && (() => {
          /* past OBI_AT files the reading goes to the background and the review to the list (obligations-import.js) */
          if (typeof OBI_ON !== 'undefined' && OBI_ON && rows.length > OBI_AT) { const files = rows.map(r => ({ name: r.name, src: r.src })); close(); obiStart(files); }
          else read(); }))]
        : phase === 'reading' ? [btn('Keep Working', hide, ''), h('button', { class: 'btn btn--primary oba-busy', type: 'button', disabled: true }, h('span', { class: 'oba-spin is-on-dark' }), 'Reading')]
        : f ? [btn('Cancel', close, 'btn-quiet'), btn(ticked ? (ticked > 1 ? `Add ${ticked} Obligations` : 'Add Obligation') : 'Add Obligations', ticked && commit)]
        : [btn('Done', close)]));
  };

  const dlg = h('div', { class: 'pb-dlg tpn-dlg oba-up', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Upload signed contracts' },
    h('header', { class: 'pb-dlg-head tpn-head' }, titleEl,
      h('button', { class: 'pbv-icon', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: TPN_IC('<path d="M6 6l12 12M18 6 6 18"/>', 15, 1.6), onclick: () => dismiss() })),
    zone, list, foot, pick);
  dim.append(dlg);
  document.body.append(dim);
  paint();
  if (preset.length) add(preset);
  return { add, read, rows, show };
}

/* ── 2. Add Manually ─────────────────────────────────────────────── */
function obAddManual(t, preset) {   /* preset: a contract id to start on (from an import's empty state) */
  const v = { contract: null, ctFile: null, clause: null, type: null, by: 'us', every: null, owner: null, risk: 'medium', files: [] };
  const dim = h('div', { class: 'pb-dim mx-rqf-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.mx-ap, .menu, .oba-cpk, .pb-dim:not(.mx-rqf-dim)')) { e.stopPropagation(); close(); } };
  const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };

  const field = (label, control, opt) => h('div', { class: 'mx-rqf-f' }, h('span', { class: 'mx-rqf-l' }, label, opt ? h('span', { class: 'mx-rqf-hint' }, 'Optional') : null), control);
  /* a field that opens a menu, drawn like the inputs beside it */
  const pickBtn = (paintV, items) => {
    const b = h('button', { class: 'mx-rqf-in oba-pick', type: 'button', 'aria-haspopup': 'menu' });
    b.paint = () => b.replaceChildren(h('span', { class: 'oba-pick-v' }, paintV()), h('span', { class: 'oba-pick-c', html: OBA_CHEV }));
    b.onclick = (e) => { e.stopPropagation(); menu(b, items().map(o => ({ ...o, run: () => { o.run(); b.paint(); sync(); } })));
      if (openMenu) { openMenu.style.minWidth = b.offsetWidth + 'px'; openMenu.style.zIndex = 200; } };
    b.paint();
    return b;
  };
  const faint = (s) => h('span', { class: 'oba-faint' }, s);

  const title = h('input', { class: 'mx-rqf-in', type: 'text', placeholder: 'e.g. Send Calder the 2027 price list', oninput: () => sync() });
  const sum = h('textarea', { class: 'mx-rqf-in mx-rqf-ta oba-ta', rows: '2', placeholder: 'What has to happen, by when, and what follows if it is missed' });

  /* the contract (7 Dec, "these have to be one"): one field for the contract and anything that goes with it. Empty, it is one
     tile that opens the picker: the signed contracts in the Vault to search, and at its foot From Computer and Add From
     (DocuSign, SharePoint, iManage, OneDrive). Picked, it is a list: the contract first, then any document added after it
     (an email, a side letter) from the computer, Vault, Outlook or an app. A file from outside the Vault is matched to a
     signed contract by the counterparty in its name (scripted). */
  const fileIn = h('input', { type: 'file', hidden: true, multiple: true, onchange: (e) => { take([...e.target.files].map(f => ({ name: f.name, src: 'computer', size: f.size }))); e.target.value = ''; } });
  const choose = () => fileIn.click();
  const named = (low) => (c) => low.includes(c.cp.toLowerCase().split(' ')[0]);
  const mapFile = (nm) => { const low = nm.toLowerCase();
    return OB_CONTRACTS.find(c => c.file === nm) || OB_PENDING.find(c => c.file === nm) || OB_CONTRACTS.find(named(low)) || OB_PENDING.find(named(low)) || OB_CONTRACTS[0]; };
  const setCt = (c, file) => { v.contract = c.id; v.ctFile = file || null; v.clause = null;
    clause.disabled = false; clause.paint(); paintQuote(); paintParty(); paintDocs(); sync(); };
  const clearCt = () => { v.contract = null; v.ctFile = null; v.clause = null; clause.disabled = true; clause.paint(); paintQuote(); paintParty(); paintDocs(); sync(); };
  const take = (list) => {
    list = [...list];
    if (!v.contract && list.length) { const f = list.shift(); setCt(mapFile(f.name), f); }
    for (const x of list) if (!v.files.some(y => y.name === x.name) && x.name !== v.ctFile?.name) v.files.push(x);
    paintDocs();
  };
  const fromSource = (id) => {
    if (id === 'vault') return mxPick({ title: 'From Repository', sub: 'Choose documents', action: 'Add',
      groups: mxData().vaults.map(vt => ({ label: vt.name, items: vt.files.map(f => ({ id: f.name, label: f.name, sub: f.size })) })),
      onDone: (names) => take(names.map(nm => ({ name: nm, src: 'vault' }))) });
    sourcePicker(id, (names) => take(names.map(nm => ({ name: nm, src: id }))));
  };
  const APPS = OBA_SRC_SIGNED.slice(1);
  const openPicker = (anchor) => {
    document.querySelector('.oba-cpk')?.remove();
    const q = h('input', { class: 'mx-tpk-q', type: 'text', placeholder: 'Search signed contracts', 'aria-label': 'Search signed contracts', autocomplete: 'off' });
    const list = h('div', { class: 'mx-tpk-list', role: 'listbox' });
    const fromB = h('button', { class: 'btn', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation();
      menu(fromB, APPS.map(([id, label]) => ({ label, html: pbBrand(id, 16), run: () => { shut(); fromSource(id); } })));
      if (openMenu) openMenu.style.zIndex = 220; } }, 'Add From', h('span', { class: 'tpn-c', html: TPN_IC('<path d="m7 10 5 5 5-5"/>', 13, 1.8) }));
    const pop = h('div', { class: 'mx-tpk mx-tpk--multi oba-cpk' },
      h('div', { class: 'mx-tpk-head' }, h('span', { class: 'mx-tpk-glass', html: PB_SVG.search }), q),
      list,
      h('div', { class: 'mx-tpk-foot oba-cpk-foot' }, h('span', { class: 'mx-tpk-n' }, 'Not in the Repository?'),
        h('span', { class: 'oba-cpk-acts' }, h('button', { class: 'btn', type: 'button', onclick: () => { shut(); choose(); } }, 'From Computer'), fromB)));
    const rows = () => {
      const t0 = q.value.trim().toLowerCase();
      const shown = OB_CONTRACTS.filter(c => !t0 || (c.name + ' ' + c.party).toLowerCase().includes(t0));
      list.replaceChildren(...(shown.length ? shown.map(c => h('button', { class: 'mx-tpk-row oba-cpk-row', type: 'button', role: 'option',
        onclick: () => { shut(); setCt(c); } },
        h('img', { class: 'oba-cpk-ic', src: obFileArt(c.file), alt: '' }),
        h('span', { class: 'mx-rqf-pick-t' }, h('span', { class: 'mx-rqf-pick-n' }, c.name), h('span', { class: 'mx-rqf-pick-s' }, `Signed ${c.signed}`))))
        : [h('div', { class: 'mx-tpk-none' }, `No signed contract called “${q.value.trim()}”`)]));
    };
    q.oninput = rows; rows();
    document.body.append(pop);
    const r = anchor.getBoundingClientRect();
    pop.style.width = r.width + 'px'; pop.style.left = r.left + 'px';
    pop.style.top = (innerHeight - r.bottom > pop.offsetHeight + 16 ? r.bottom + 6 : Math.max(12, r.top - pop.offsetHeight - 6)) + 'px';
    anchor.setAttribute('aria-expanded', 'true');
    q.focus();
    const out = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target) && !e.target.closest?.('.menu')) shut(); };
    const esc = (e) => { if (e.key === 'Escape' && !document.querySelector('.menu')) { e.stopPropagation(); shut(); }
      if (e.key === 'Enter' && document.activeElement === q) { e.preventDefault(); list.querySelector('.mx-tpk-row')?.click(); } };
    function shut() { pop.remove(); anchor.setAttribute('aria-expanded', 'false'); removeEventListener('mousedown', out, true); removeEventListener('keydown', esc, true); }
    addEventListener('mousedown', out, true); addEventListener('keydown', esc, true);
  };
  const docs = h('div', { class: 'mx-rqf-stack oba-docs' });
  const docRow = (x, sub, onX) => {
    const mail = /\.(msg|eml)$/i.test(x.name), ext = mxExt(x.name);
    const from = !mail && x.src && x.src !== 'computer' ? h('span', { class: 'tpn-tile-src', 'data-tip': 'From ' + obaSrcName(x.src, [...OBA_SRC_DOCS, ...OBA_SRC_SIGNED]), html: obaSrcMark(x.src) }) : null;
    return h('div', { class: 'mx-rqf-item tpn-f oba-f' },
      h('span', { class: 'tpn-tile is-' + (ext === 'pdf' ? 'pdf' : 'doc') }, mail ? h('img', { class: 'oba-mail', src: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2ZXJzaW9uPSIxLjEiIHZpZXdCb3g9IjYwIDkwLjQgNTcwLjAyIDUzOS42NyI+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhcjAiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iOS45ODkwOCIgeTE9IjIyLjM2NDkwMSIgeDI9IjMwLjkzMjE5OSIgeTI9IjkuMzc0OTUiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMTUsMCwwLDE1LDAsMCkiPgo8c3RvcCBvZmZzZXQ9IjAiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigxMi41NDkwMiUsNjUuNDkwMTk2JSw5OC4wMzkyMTYlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPHN0b3Agb2Zmc2V0PSIwLjQiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigyMy4xMzcyNTUlLDgzLjUyOTQxMiUsMTAwJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDc2Ljg2Mjc0NSUsNjkuMDE5NjA4JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXIxIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjE3LjE5NzIwMSIgeTE9IjI2Ljc5NDUiIHgyPSIyOC44NTYxOTkiIHkyPSI4LjEyNTc1IiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwIiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoOC42Mjc0NTElLDM1LjI5NDExOCUsODUuMDk4MDM5JSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMC41MDA4IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoOS40MTE3NjUlLDUwLjE5NjA3OCUsODkuODAzOTIyJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDUyLjE1Njg2MyUsNTIuOTQxMTc2JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXIyIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjI1LjcwMDUiIHkxPSIyNy4wNDg0MDEiIHgyPSIxMi43NTYzIiB5Mj0iMTYuNTAxMzAxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwLjIzNjk0NiIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDI2LjY2NjY2NyUsNTQuMTE3NjQ3JSwxMDAlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPHN0b3Agb2Zmc2V0PSIwLjc5MjExMyIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDAlLDE5LjYwNzg0MyUsNjkuNDExNzY1JSk7c3RvcC1vcGFjaXR5OjAuMjsiLz4KPC9saW5lYXJHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXIzIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjI0LjA1MzQiIHkxPSIzMS4xMDk5IiB4Mj0iNDQuNTA5OTk4IiB5Mj0iMTguMDE3NyIgZ3JhZGllbnRUcmFuc2Zvcm09Im1hdHJpeCgxNSwwLDAsMTUsMCwwKSI+CjxzdG9wIG9mZnNldD0iMCIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDEwLjE5NjA3OCUsMjYuMjc0NTElLDY1LjA5ODAzOSUpO3N0b3Atb3BhY2l0eToxOyIvPgo8c3RvcCBvZmZzZXQ9IjAuNDkyMjY3IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoMTIuNTQ5MDIlLDMyLjE1Njg2MyUsNzkuNjA3ODQzJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDM3LjI1NDkwMiUsMTIuNTQ5MDIlLDc5LjYwNzg0MyUpO3N0b3Atb3BhY2l0eToxOyIvPgo8L2xpbmVhckdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhcjQiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iMjkuODI4MSIgeTE9IjMwLjMyNzI5OSIgeDI9IjE3LjM5NzQ5OSIgeTI9IjE5LjU3MDgwMSIgZ3JhZGllbnRUcmFuc2Zvcm09Im1hdHJpeCgxNSwwLDAsMTUsMCwwKSI+CjxzdG9wIG9mZnNldD0iMCIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDAlLDI3LjA1ODgyNCUsNzIuNTQ5MDIlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPHN0b3Agb2Zmc2V0PSIwLjY2OTg1OSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDUuMDk4MDM5JSwxMi4xNTY4NjMlLDQxLjE3NjQ3MSUpO3N0b3Atb3BhY2l0eTowLjI7Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsMCIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDAuMDAwMDAwMDAwMDAwMDI0ODAyLC00MDUuMDQwNTEyLDQzOC4zOTMwMDIsMC4wMDAwMDAwMDAwMDAwMjY4NDQsMzYwLjAyNzAwOCwxMDIuMjY4MjAyKSI+CjxzdG9wIG9mZnNldD0iMC41NjgxODIiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigxNS4yOTQxMTglLDM3LjI1NDkwMiUsOTQuMTE3NjQ3JSk7c3RvcC1vcGFjaXR5OjA7Ii8+CjxzdG9wIG9mZnNldD0iMC45OTI0MjQiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigwJSwxMi45NDExNzYlLDQ2LjY2NjY2NyUpO3N0b3Atb3BhY2l0eToxOyIvPgo8L3JhZGlhbEdyYWRpZW50Pgo8bGluZWFyR3JhZGllbnQgaWQ9ImxpbmVhcjUiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIiB4MT0iNDEuOTk4MDAxIiB5MT0iMjkuOTQzMSIgeDI9IjIzLjg1MTciIHkyPSIyOS45NDMxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwIiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoMzAuMTk2MDc4JSw3Ni44NjI3NDUlLDEwMCUpO3N0b3Atb3BhY2l0eToxOyIvPgo8c3RvcCBvZmZzZXQ9IjAuMTk2MTQ1IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoNS44ODIzNTMlLDY4LjYyNzQ1MSUsMTAwJSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsMSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDEyMi43Mzk1OSwtMTIyLjczOTU5LDEyMi43Mzk1OSwxMjIuNzM5NTksNDIxLjM5MjAwMiw1NjguNjc1NTE4KSI+CjxzdG9wIG9mZnNldD0iMC4yNTk0NzciIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigwJSwzNy42NDcwNTklLDgxLjk2MDc4NCUpO3N0b3Atb3BhY2l0eTowLjQ7Ii8+CjxzdG9wIG9mZnNldD0iMC45MDgxNjYiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigxLjE3NjQ3MSUsNTEuMzcyNTQ5JSw5NC41MDk4MDQlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPC9yYWRpYWxHcmFkaWVudD4KPHJhZGlhbEdyYWRpZW50IGlkPSJyYWRpYWwyIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgY3g9IjAiIGN5PSIwIiBmeD0iMCIgZnk9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMzU3LjQwNzAyMiwtNDY4LjQ0NTkyNiw0MjMuNTk0NTY4LDMyMy4xODcwODUsMTU5LjQ3MTAwMiw2OTcuMDgwMDAyKSI+CjxzdG9wIG9mZnNldD0iMC43MzIzMTciIHN0eWxlPSJzdG9wLWNvbG9yOnJnYig5NS42ODYyNzUlLDY1LjQ5MDE5NiUsOTYuODYyNzQ1JSk7c3RvcC1vcGFjaXR5OjA7Ii8+CjxzdG9wIG9mZnNldD0iMSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDk1LjY4NjI3NSUsNjUuNDkwMTk2JSw5Ni44NjI3NDUlKTtzdG9wLW9wYWNpdHk6MC41MDE5NjE7Ii8+CjwvcmFkaWFsR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsMyIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KC0xNzAuODYwODY4LDI1OS43MjU0MDYsLTY3NC4wMTgxMzMsLTQ0My40MDQxNTIsMjc4LjU2MjAxMiw0MTIuOTc4NTA2KSI+CjxzdG9wIG9mZnNldD0iMCIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDI4LjYyNzQ1MSUsODcuMDU4ODI0JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPHN0b3Agb2Zmc2V0PSIwLjcyNDM0OSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDE2LjA3ODQzMSUsNzYuNDcwNTg4JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPC9yYWRpYWxHcmFkaWVudD4KPGxpbmVhckdyYWRpZW50IGlkPSJsaW5lYXI2IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjMuNDU3NTYiIHkxPSIzNy44NzIyOTkiIHgyPSIyMC45MjkxIiB5Mj0iMzcuODU5Njk5IiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDE1LDAsMCwxNSwwLDApIj4KPHN0b3Agb2Zmc2V0PSIwLjIwNTg4MiIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDQyLjM1Mjk0MSUsODcuODQzMTM3JSwxMDAlKTtzdG9wLW9wYWNpdHk6MTsiLz4KPHN0b3Agb2Zmc2V0PSIwLjUzNSIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDMxLjM3MjU0OSUsODMuNTI5NDEyJSwxMDAlKTtzdG9wLW9wYWNpdHk6MDsiLz4KPC9saW5lYXJHcmFkaWVudD4KPHJhZGlhbEdyYWRpZW50IGlkPSJyYWRpYWw0IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgY3g9IjAiIGN5PSIwIiBmeD0iMCIgZnk9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMjE1Ljc2NzE5LDIzMC43NjkxMjUsLTIzMC43NjkxMjUsMjE1Ljc2NzE5LDU5LjE0MzY0OSwzNTQuMjMxMDA1KSI+CjxzdG9wIG9mZnNldD0iMC4wMzg4NzciIHN0eWxlPSJzdG9wLWNvbG9yOnJnYigwJSw1Ni44NjI3NDUlLDEwMCUpO3N0b3Atb3BhY2l0eToxOyIvPgo8c3RvcCBvZmZzZXQ9IjAuOTE5MTE5IiBzdHlsZT0ic3RvcC1jb2xvcjpyZ2IoOS40MTE3NjUlLDIzLjkyMTU2OSUsNjcuODQzMTM3JSk7c3RvcC1vcGFjaXR5OjE7Ii8+CjwvcmFkaWFsR3JhZGllbnQ+CjxyYWRpYWxHcmFkaWVudCBpZD0icmFkaWFsNSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGN4PSIwIiBjeT0iMCIgZng9IjAiIGZ5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KDAuMDAwMDAwMDAwMDAwMDEwMjg3LDE2Ny45OTk5OTcsLTE5My43ODIwMDUsMC4wMDAwMDAwMDAwMDAwMTE4NjYsMTgwLDQ5MS4xNTg1MDQpIj4KPHN0b3Agb2Zmc2V0PSIwLjU1Nzc5NiIgc3R5bGU9InN0b3AtY29sb3I6cmdiKDUuODgyMzUzJSw2NC43MDU4ODIlLDk2Ljg2Mjc0NSUpO3N0b3Atb3BhY2l0eTowOyIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0eWxlPSJzdG9wLWNvbG9yOnJnYig0NS40OTAxOTYlLDc3LjY0NzA1OSUsMTAwJSk7c3RvcC1vcGFjaXR5OjAuNTAxOTYxOyIvPgo8L3JhZGlhbEdyYWRpZW50Pgo8L2RlZnM+CjxnIGlkPSJzdXJmYWNlMSI+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjApOyIgZD0iTSA0NjMuOTg0Mzc1IDE0MC4xNDQ1MzEgTCAxMTkuNjM2NzE5IDM1OC40MTQwNjIgTCA5MC4wMjM0MzggMzExLjY5NTMxMiBMIDkwLjAyMzQzOCAyNzEuNDM3NSBDIDkwLjAyMzQzOCAyNTYuNzgxMjUgOTcuNDQ1MzEyIDI0My4xMjEwOTQgMTA5Ljc0MjE4OCAyMzUuMTQ0NTMxIEwgMzA5LjkxMDE1NiAxMDUuMjU3ODEyIEMgMzQwLjQwNjI1IDg1LjQ2ODc1IDM3OS42ODc1IDg1LjQ2NDg0NCA0MTAuMTg3NSAxMDUuMjUgWiBNIDQ2My45ODQzNzUgMTQwLjE0NDUzMSAiLz4KPHBhdGggc3R5bGU9IiBzdHJva2U6bm9uZTtmaWxsLXJ1bGU6bm9uemVybztmaWxsOnVybCgjbGluZWFyMSk7IiBkPSJNIDQwNy4xMDE1NjIgMTAzLjMzOTg0NCBDIDQwOC4xMzY3MTkgMTAzLjk1MzEyNSA0MDkuMTY0MDYyIDEwNC41OTM3NSA0MTAuMTgzNTk0IDEwNS4yNTM5MDYgTCA1NjYuMzk4NDM4IDIwNi41ODU5MzggTCAxNzkuMDYyNSA0NTIuMTA1NDY5IEwgMTE5LjYyNSAzNTguMzM1OTM4IEwgNDAzLjg5NDUzMSAxNzcuODAwNzgxIEMgNDMwLjgyMDMxMiAxNjAuNjk5MjE5IDQzMiAxMjIuMjMwNDY5IDQwNy4xMDE1NjIgMTAzLjMzOTg0NCBaIE0gNDA3LjEwMTU2MiAxMDMuMzM5ODQ0ICIvPgo8cGF0aCBzdHlsZT0iIHN0cm9rZTpub25lO2ZpbGwtcnVsZTpub256ZXJvO2ZpbGw6dXJsKCNsaW5lYXIyKTsiIGQ9Ik0gNDA3LjEwMTU2MiAxMDMuMzM5ODQ0IEMgNDA4LjEzNjcxOSAxMDMuOTUzMTI1IDQwOS4xNjQwNjIgMTA0LjU5Mzc1IDQxMC4xODM1OTQgMTA1LjI1MzkwNiBMIDU2Ni4zOTg0MzggMjA2LjU4NTkzOCBMIDE3OS4wNjI1IDQ1Mi4xMDU0NjkgTCAxMTkuNjI1IDM1OC4zMzU5MzggTCA0MDMuODk0NTMxIDE3Ny44MDA3ODEgQyA0MzAuODIwMzEyIDE2MC42OTkyMTkgNDMyIDEyMi4yMzA0NjkgNDA3LjEwMTU2MiAxMDMuMzM5ODQ0IFogTSA0MDcuMTAxNTYyIDEwMy4zMzk4NDQgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjMpOyIgZD0iTSAzMzMuNjAxNTYyIDQ5OC45ODgyODEgTCAxNzkuMDY2NDA2IDQ1Mi4xMDkzNzUgTCA1MDcuNjI4OTA2IDI0My44MzU5MzggQyA1MzUuMzAwNzgxIDIyNi4yOTY4NzUgNTM1LjIzMDQ2OSAxODUuODk4NDM4IDUwNy40OTYwOTQgMTY4LjQ1NzAzMSBMIDUwNi4wMTU2MjUgMTY3LjUyNzM0NCBMIDUxMC4yNzczNDQgMTcwLjE3NTc4MSBMIDYxMC4yNzM0MzggMjM1LjA0Mjk2OSBDIDYyMi41NzQyMTkgMjQzLjAxOTUzMSA2MjkuOTk2MDk0IDI1Ni42ODM1OTQgNjI5Ljk5NjA5NCAyNzEuMzQzNzUgTCA2MjkuOTk2MDk0IDMxMC4zMDQ2ODggWiBNIDMzMy42MDE1NjIgNDk4Ljk4ODI4MSAiLz4KPHBhdGggc3R5bGU9IiBzdHJva2U6bm9uZTtmaWxsLXJ1bGU6bm9uemVybztmaWxsOnVybCgjbGluZWFyNCk7IiBkPSJNIDMzMy42MDE1NjIgNDk4Ljk4ODI4MSBMIDE3OS4wNjY0MDYgNDUyLjEwOTM3NSBMIDUwNy42Mjg5MDYgMjQzLjgzNTkzOCBDIDUzNS4zMDA3ODEgMjI2LjI5Njg3NSA1MzUuMjMwNDY5IDE4NS44OTg0MzggNTA3LjQ5NjA5NCAxNjguNDU3MDMxIEwgNTA2LjAxNTYyNSAxNjcuNTI3MzQ0IEwgNTEwLjI3NzM0NCAxNzAuMTc1NzgxIEwgNjEwLjI3MzQzOCAyMzUuMDQyOTY5IEMgNjIyLjU3NDIxOSAyNDMuMDE5NTMxIDYyOS45OTYwOTQgMjU2LjY4MzU5NCA2MjkuOTk2MDk0IDI3MS4zNDM3NSBMIDYyOS45OTYwOTQgMzEwLjMwNDY4OCBaIE0gMzMzLjYwMTU2MiA0OTguOTg4MjgxICIvPgo8cGF0aCBzdHlsZT0iIHN0cm9rZTpub25lO2ZpbGwtcnVsZTpub256ZXJvO2ZpbGw6dXJsKCNyYWRpYWwwKTsiIGQ9Ik0gNDEwLjE4NzUgMTA1LjI1IEMgMzc5LjY4NzUgODUuNDY0ODQ0IDM0MC40MDYyNSA4NS40Njg3NSAzMDkuOTA2MjUgMTA1LjI1NzgxMiBMIDEwOS43NDIxODggMjM1LjE0NDUzMSBDIDk3LjQ0NTMxMiAyNDMuMTIxMDk0IDkwLjAyMzQzOCAyNTYuNzgxMjUgOTAuMDIzNDM4IDI3MS40Mzc1IEwgOTAuMDIzNDM4IDI3My40MDYyNSBDIDkwLjUwNzgxMiAyODguMTIxMDk0IDk4LjI1IDMwMS42Nzk2ODggMTEwLjc1NzgxMiAzMDkuNTY2NDA2IEwgMzU5LjY0NDUzMSA0NjYuNDc2NTYyIEwgNjA5LjE2MDE1NiAzMDkuODA0Njg4IEMgNjIyLjEyMTA5NCAzMDEuNjY3OTY5IDYyOS45ODQzNzUgMjg3LjQ0MTQwNiA2MjkuOTg0Mzc1IDI3Mi4xNDA2MjUgTCA2MjkuOTg0Mzc1IDMxMC4zMDg1OTQgTCA2MjkuOTkyMTg4IDI3MS4zNDM3NSBDIDYyOS45OTIxODggMjU2LjY4MzU5NCA2MjIuNTY2NDA2IDI0My4wMjM0MzggNjEwLjI2OTUzMSAyMzUuMDQyOTY5IFogTSA0MTAuMTg3NSAxMDUuMjUgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjUpOyIgZD0iTSAzMTUuNzY5NTMxIDYzMC4wNTA3ODEgTCA1MzYuMjE4NzUgNjMwLjA1MDc4MSBDIDU4Ny45OTYwOTQgNjMwLjA1MDc4MSA2MjkuOTY4NzUgNTg4LjA3ODEyNSA2MjkuOTY4NzUgNTM2LjMwMDc4MSBMIDYyOS45Njg3NSAyNzIuMTQwNjI1IEMgNjI5Ljk2ODc1IDI4Ny40NDE0MDYgNjIyLjEwNTQ2OSAzMDEuNjY3OTY5IDYwOS4xNDg0MzggMzA5LjgwNDY4OCBMIDI4MS4yNDIxODggNTE1LjY5NTMxMiBDIDI2My41NTQ2ODggNTI2LjgwNDY4OCAyNTIuODIwMzEyIDU0Ni4yMjI2NTYgMjUyLjgyMDMxMiA1NjcuMTA5Mzc1IEMgMjUyLjgyNDIxOSA2MDEuODcxMDk0IDI4MS4wMDM5MDYgNjMwLjA1MDc4MSAzMTUuNzY5NTMxIDYzMC4wNTA3ODEgWiBNIDMxNS43Njk1MzEgNjMwLjA1MDc4MSAiLz4KPHBhdGggc3R5bGU9IiBzdHJva2U6bm9uZTtmaWxsLXJ1bGU6bm9uemVybztmaWxsOnVybCgjcmFkaWFsMSk7IiBkPSJNIDMxNS43Njk1MzEgNjMwLjA1MDc4MSBMIDUzNi4yMTg3NSA2MzAuMDUwNzgxIEMgNTg3Ljk5NjA5NCA2MzAuMDUwNzgxIDYyOS45Njg3NSA1ODguMDc4MTI1IDYyOS45Njg3NSA1MzYuMzAwNzgxIEwgNjI5Ljk2ODc1IDI3Mi4xNDA2MjUgQyA2MjkuOTY4NzUgMjg3LjQ0MTQwNiA2MjIuMTA1NDY5IDMwMS42Njc5NjkgNjA5LjE0ODQzOCAzMDkuODA0Njg4IEwgMjgxLjI0MjE4OCA1MTUuNjk1MzEyIEMgMjYzLjU1NDY4OCA1MjYuODA0Njg4IDI1Mi44MjAzMTIgNTQ2LjIyMjY1NiAyNTIuODIwMzEyIDU2Ny4xMDkzNzUgQyAyNTIuODI0MjE5IDYwMS44NzEwOTQgMjgxLjAwMzkwNiA2MzAuMDUwNzgxIDMxNS43Njk1MzEgNjMwLjA1MDc4MSBaIE0gMzE1Ljc2OTUzMSA2MzAuMDUwNzgxICIvPgo8cGF0aCBzdHlsZT0iIHN0cm9rZTpub25lO2ZpbGwtcnVsZTpub256ZXJvO2ZpbGw6dXJsKCNyYWRpYWwyKTsiIGQ9Ik0gMzE1Ljc2OTUzMSA2MzAuMDUwNzgxIEwgNTM2LjIxODc1IDYzMC4wNTA3ODEgQyA1ODcuOTk2MDk0IDYzMC4wNTA3ODEgNjI5Ljk2ODc1IDU4OC4wNzgxMjUgNjI5Ljk2ODc1IDUzNi4zMDA3ODEgTCA2MjkuOTY4NzUgMjcyLjE0MDYyNSBDIDYyOS45Njg3NSAyODcuNDQxNDA2IDYyMi4xMDU0NjkgMzAxLjY2Nzk2OSA2MDkuMTQ4NDM4IDMwOS44MDQ2ODggTCAyODEuMjQyMTg4IDUxNS42OTUzMTIgQyAyNjMuNTU0Njg4IDUyNi44MDQ2ODggMjUyLjgyMDMxMiA1NDYuMjIyNjU2IDI1Mi44MjAzMTIgNTY3LjEwOTM3NSBDIDI1Mi44MjQyMTkgNjAxLjg3MTA5NCAyODEuMDAzOTA2IDYzMC4wNTA3ODEgMzE1Ljc2OTUzMSA2MzAuMDUwNzgxIFogTSAzMTUuNzY5NTMxIDYzMC4wNTA3ODEgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI3JhZGlhbDMpOyIgZD0iTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgTCAxODMuNzM4MjgxIDYzMC4wMzUxNTYgQyAxMzEuOTYwOTM4IDYzMC4wMzUxNTYgODkuOTg4MjgxIDU4OC4wNjI1IDg5Ljk4ODI4MSA1MzYuMjg1MTU2IEwgODkuOTg4MjgxIDI3MS45NDUzMTIgQyA4OS45ODgyODEgMjg3LjIxODc1IDk3LjgyNDIxOSAzMDEuNDIxODc1IDExMC43NDIxODggMzA5LjU2NjQwNiBMIDQzOC4zMjQyMTkgNTE2LjA4NTkzOCBDIDQ1Ni4yNTc4MTIgNTI3LjM5MDYyNSA0NjcuMTMyODEyIDU0Ny4xMTMyODEgNDY3LjEzMjgxMiA1NjguMzEyNSBDIDQ2Ny4xMjg5MDYgNjAyLjQwMjM0NCA0MzkuNDkyMTg4IDYzMC4wMzUxNTYgNDA1LjQwMjM0NCA2MzAuMDM1MTU2IFogTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI2xpbmVhcjYpOyIgZD0iTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgTCAxODMuNzM4MjgxIDYzMC4wMzUxNTYgQyAxMzEuOTYwOTM4IDYzMC4wMzUxNTYgODkuOTg4MjgxIDU4OC4wNjI1IDg5Ljk4ODI4MSA1MzYuMjg1MTU2IEwgODkuOTg4MjgxIDI3MS45NDUzMTIgQyA4OS45ODgyODEgMjg3LjIxODc1IDk3LjgyNDIxOSAzMDEuNDIxODc1IDExMC43NDIxODggMzA5LjU2NjQwNiBMIDQzOC4zMjQyMTkgNTE2LjA4NTkzOCBDIDQ1Ni4yNTc4MTIgNTI3LjM5MDYyNSA0NjcuMTMyODEyIDU0Ny4xMTMyODEgNDY3LjEzMjgxMiA1NjguMzEyNSBDIDQ2Ny4xMjg5MDYgNjAyLjQwMjM0NCA0MzkuNDkyMTg4IDYzMC4wMzUxNTYgNDA1LjQwMjM0NCA2MzAuMDM1MTU2IFogTSA0MDUuNDAyMzQ0IDYzMC4wMzUxNTYgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI3JhZGlhbDQpOyIgZD0iTSAxMDguNzUgMzQ1IEwgMjUxLjI1IDM0NSBDIDI3OC4xNzU3ODEgMzQ1IDMwMCAzNjYuODI0MjE5IDMwMCAzOTMuNzUgTCAzMDAgNTM2LjI1IEMgMzAwIDU2My4xNzU3ODEgMjc4LjE3NTc4MSA1ODUgMjUxLjI1IDU4NSBMIDEwOC43NSA1ODUgQyA4MS44MjQyMTkgNTg1IDYwIDU2My4xNzU3ODEgNjAgNTM2LjI1IEwgNjAgMzkzLjc1IEMgNjAgMzY2LjgyNDIxOSA4MS44MjQyMTkgMzQ1IDEwOC43NSAzNDUgWiBNIDEwOC43NSAzNDUgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDp1cmwoI3JhZGlhbDUpOyIgZD0iTSAxMDguNzUgMzQ1IEwgMjUxLjI1IDM0NSBDIDI3OC4xNzU3ODEgMzQ1IDMwMCAzNjYuODI0MjE5IDMwMCAzOTMuNzUgTCAzMDAgNTM2LjI1IEMgMzAwIDU2My4xNzU3ODEgMjc4LjE3NTc4MSA1ODUgMjUxLjI1IDU4NSBMIDEwOC43NSA1ODUgQyA4MS44MjQyMTkgNTg1IDYwIDU2My4xNzU3ODEgNjAgNTM2LjI1IEwgNjAgMzkzLjc1IEMgNjAgMzY2LjgyNDIxOSA4MS44MjQyMTkgMzQ1IDEwOC43NSAzNDUgWiBNIDEwOC43NSAzNDUgIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDpyZ2IoMTAwJSwxMDAlLDEwMCUpO2ZpbGwtb3BhY2l0eToxOyIgZD0iTSAxNzkuMzg2NzE5IDUzNCBDIDE1OS41MzkwNjIgNTM0IDE0My4yNSA1MjcuNzg5MDYyIDEzMC41MTE3MTkgNTE1LjM3NSBDIDExNy43NzM0MzggNTAyLjk2MDkzOCAxMTEuNDAyMzQ0IDQ4Ni43NTc4MTIgMTExLjQwMjM0NCA0NjYuNzY5NTMxIEMgMTExLjQwMjM0NCA0NDUuNjYwMTU2IDExNy44NjcxODggNDI4LjU4OTg0NCAxMzAuNzk2ODc1IDQxNS41NTA3ODEgQyAxNDMuNzMwNDY5IDQwMi41MTU2MjUgMTYwLjY2MDE1NiAzOTYgMTgxLjU5Mzc1IDM5NiBDIDIwMS4zNzUgMzk2IDIxNy40NzI2NTYgNDAyLjIzODI4MSAyMjkuODkwNjI1IDQxNC43MTQ4NDQgQyAyNDIuMzc1IDQyNy4xOTE0MDYgMjQ4LjYxNzE4OCA0NDMuNjQ0NTMxIDI0OC42MTcxODggNDY0LjA2NjQwNiBDIDI0OC42MTcxODggNDg1LjA1MDc4MSAyNDIuMTQ4NDM4IDUwMS45NjQ4NDQgMjI5LjIxODc1IDUxNC44MTY0MDYgQyAyMTYuMzUxNTYyIDUyNy42MDU0NjkgMTk5Ljc0MjE4OCA1MzQgMTc5LjM4NjcxOSA1MzQgWiBNIDE3OS45NjA5MzggNTA3LjY0ODQzOCBDIDE5MC43NzczNDQgNTA3LjY0ODQzOCAxOTkuNDg0Mzc1IDUwMy45NTMxMjUgMjA2LjA3ODEyNSA0OTYuNTY2NDA2IEMgMjEyLjY3MTg3NSA0ODkuMTc5Njg4IDIxNS45Njg3NSA0NzguOTAyMzQ0IDIxNS45Njg3NSA0NjUuNzQyMTg4IEMgMjE1Ljk2ODc1IDQ1Mi4wMjM0MzggMjEyLjc2NTYyNSA0NDEuMzQ3NjU2IDIwNi4zNjcxODggNDMzLjcxMDkzOCBDIDE5OS45NjQ4NDQgNDI2LjA3NDIxOSAxOTEuNDE3OTY5IDQyMi4yNTc4MTIgMTgwLjczMDQ2OSA0MjIuMjU3ODEyIEMgMTY5LjcxODc1IDQyMi4yNTc4MTIgMTYwLjg1MTU2MiA0MjYuMTk5MjE5IDE1NC4xMzI4MTIgNDM0LjA4MjAzMSBDIDE0Ny40MTAxNTYgNDQxLjkwNjI1IDE0NC4wNTA3ODEgNDUyLjI3MzQzOCAxNDQuMDUwNzgxIDQ2NS4xODM1OTQgQyAxNDQuMDUwNzgxIDQ3OC4yODUxNTYgMTQ3LjQxMDE1NiA0ODguNjUyMzQ0IDE1NC4xMzI4MTIgNDk2LjI4NTE1NiBDIDE2MC44NTE1NjIgNTAzLjg1OTM3NSAxNjkuNDYwOTM4IDUwNy42NDg0MzggMTc5Ljk2MDkzOCA1MDcuNjQ4NDM4IFogTSAxNzkuOTYwOTM4IDUwNy42NDg0MzggIi8+CjxwYXRoIHN0eWxlPSIgc3Ryb2tlOm5vbmU7ZmlsbC1ydWxlOm5vbnplcm87ZmlsbDpyZ2IoMTAwJSwxMDAlLDEwMCUpO2ZpbGwtb3BhY2l0eToxOyIgZD0iTSAxNzkuMzMyMDMxIDUzNS44NDc2NTYgQyAxNTkuNTYyNSA1MzUuODQ3NjU2IDE0My4zMzIwMzEgNTI5LjQ3MjY1NiAxMzAuNjQwNjI1IDUxNi43MTg3NSBDIDExNy45NTMxMjUgNTAzLjk2NDg0NCAxMTEuNjA1NDY5IDQ4Ny4zMjAzMTIgMTExLjYwNTQ2OSA0NjYuNzg5MDYyIEMgMTExLjYwNTQ2OSA0NDUuMTA1NDY5IDExOC4wNDY4NzUgNDI3LjU3MDMxMiAxMzAuOTI5Njg4IDQxNC4xNzk2ODggQyAxNDMuODEyNSA0MDAuNzg1MTU2IDE2MC42Nzk2ODggMzk0LjA4OTg0NCAxODEuNTMxMjUgMzk0LjA4OTg0NCBDIDIwMS4yMzQzNzUgMzk0LjA4OTg0NCAyMTcuMjczNDM4IDQwMC41IDIyOS42NDQ1MzEgNDEzLjMxNjQwNiBDIDI0Mi4wODIwMzEgNDI2LjEzNjcxOSAyNDguMjk2ODc1IDQ0My4wMzUxNTYgMjQ4LjI5Njg3NSA0NjQuMDE1NjI1IEMgMjQ4LjI5Njg3NSA0ODUuNTY2NDA2IDI0MS44NTU0NjkgNTAyLjk0NTMxMiAyMjguOTc2NTYyIDUxNi4xNDQ1MzEgQyAyMTYuMTU2MjUgNTI5LjI4MTI1IDE5OS42MDkzNzUgNTM1Ljg0NzY1NiAxNzkuMzMyMDMxIDUzNS44NDc2NTYgWiBNIDE3OS45MDIzNDQgNTA4Ljc4MTI1IEMgMTkwLjY3OTY4OCA1MDguNzgxMjUgMTk5LjM1NTQ2OSA1MDQuOTg0Mzc1IDIwNS45MjE4NzUgNDk3LjM5ODQzOCBDIDIxMi40OTIxODggNDg5LjgwODU5NCAyMTUuNzczNDM4IDQ3OS4yNTM5MDYgMjE1Ljc3MzQzOCA0NjUuNzM0Mzc1IEMgMjE1Ljc3MzQzOCA0NTEuNjQwNjI1IDIxMi41ODU5MzggNDQwLjY3NTc4MSAyMDYuMjEwOTM4IDQzMi44MzIwMzEgQyAxOTkuODMyMDMxIDQyNC45ODgyODEgMTkxLjMyMDMxMiA0MjEuMDY2NDA2IDE4MC42NzE4NzUgNDIxLjA2NjQwNiBDIDE2OS42OTkyMTkgNDIxLjA2NjQwNiAxNjAuODY3MTg4IDQyNS4xMTMyODEgMTU0LjE3MTg3NSA0MzMuMjE0ODQ0IEMgMTQ3LjQ3NjU2MiA0NDEuMjQ2MDk0IDE0NC4xMjg5MDYgNDUxLjg5ODQzOCAxNDQuMTI4OTA2IDQ2NS4xNjAxNTYgQyAxNDQuMTI4OTA2IDQ3OC42MTcxODggMTQ3LjQ3NjU2MiA0ODkuMjY1NjI1IDE1NC4xNzE4NzUgNDk3LjEwOTM3NSBDIDE2MC44NjcxODggNTA0Ljg5MDYyNSAxNjkuNDQ1MzEyIDUwOC43ODEyNSAxNzkuOTAyMzQ0IDUwOC43ODEyNSBaIE0gMTc5LjkwMjM0NCA1MDguNzgxMjUgIi8+CjwvZz4KPC9zdmc+', alt: '' }) : mxTile('file', ext), from),
      h('span', { class: 'mx-rqf-pick-t' }, h('span', { class: 'mx-rqf-pick-n' }, x.label || x.name.replace(/\.[a-z0-9]{2,4}$/i, '')), sub ? h('span', { class: 'mx-rqf-pick-s' }, sub) : null),
      h('button', { class: 'mx-rqf-file-x', type: 'button', 'aria-label': 'Remove ' + x.name, 'data-tip': 'Remove', html: OBA_X, onclick: onX }));
  };
  const paintDocs = () => {
    if (!v.contract) {
      const tileB = h('button', { class: 'mx-rqf-tile oba-ct-tile', type: 'button', 'aria-haspopup': 'listbox', onclick: (e) => { e.stopPropagation(); openPicker(tileB); } },
        h('span', { class: 'mx-rqf-tile-ic is-up', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/><path d="m9 14.5 2 2 4-4"/></svg>' }),
        h('span', { class: 'mx-rqf-tile-t' }, h('b', {}, 'Choose a Signed Contract'), h('span', {}, `${OB_CONTRACTS.length} in the Repository, or upload from your computer or a connected app`)),
        h('span', { class: 'mx-rqf-tile-go', html: OBA_CHEV }));
      return docs.replaceChildren(tileB, ...v.files.length ? [h('div', { class: 'mx-rqf-list' }, ...v.files.map(x => docRow(x, null, () => { v.files = v.files.filter(y => y !== x); paintDocs(); })))] : [], fileIn);
    }
    const c = obContract(v.contract);
    const ct = v.ctFile ? { ...v.ctFile } : { name: c.file, label: c.name, src: 'vault' };
    const more = h('button', { class: 'mx-rqf-more', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => { e.stopPropagation(); obaFromMenu(more, OBA_SRC_DOCS, choose, fromSource, true); } },
      h('span', { class: 'mx-rqf-more-ic', html: OBA_PLUS }), 'Add a Document');
    docs.replaceChildren(h('div', { class: 'mx-rqf-list' },
      docRow(ct, `${c.cp} · Signed ${c.signed}`, clearCt),
      ...v.files.map(x => docRow(x, /\.(msg|eml)$/i.test(x.name) ? 'Email' : 'Supporting document', () => { v.files = v.files.filter(y => y !== x); paintDocs(); }))), more, fileIn);
  };
  for (const ev of ['dragenter', 'dragover']) docs.addEventListener(ev, (e) => { e.preventDefault(); docs.classList.add('is-over'); });
  docs.addEventListener('dragleave', () => docs.classList.remove('is-over'));
  docs.addEventListener('drop', (e) => { e.preventDefault(); docs.classList.remove('is-over'); take([...e.dataTransfer.files].map(f => ({ name: f.name, src: 'computer', size: f.size }))); });

  /* the clause: picked from the contract's own clauses; its text shows under the field, so you can see it is the right one */
  const clause = pickBtn(() => {
    const c = v.contract && obContract(v.contract);
    if (!c) return faint('Choose the contract first');
    const x = v.clause && c.clauses.find(y => y.no === v.clause);
    return x ? `${obNoText(x.no)} · ${x.head}` : faint('Choose a clause');
  }, () => {
    const c = obContract(v.contract);
    return [...c.clauses].sort((a, b) => obNoCmp(a.no, b.no)).map(x => ({ label: `${obNoText(x.no)} · ${x.head}`, run: () => { v.clause = x.no; paintQuote(); } }));
  });
  clause.disabled = true;
  const quote = h('div', { class: 'oba-quote', hidden: true });
  const paintQuote = () => {
    const x = v.contract && v.clause && obContract(v.contract).clauses.find(y => y.no === v.clause);
    quote.hidden = !x;
    if (x) quote.replaceChildren(h('p', {}, x.text),
      h('button', { class: 'oba-quote-x', type: 'button', 'aria-label': 'Clear clause', 'data-tip': 'Clear', html: OBA_X, onclick: () => { v.clause = null; clause.paint(); paintQuote(); } }));
  };

  const type = pickBtn(() => v.type ? h('span', { class: 'oba-pick-v' }, obTypeIc(v.type), v.type) : faint('Choose a type'),
    () => OB_TYPES.map(x => ({ label: x, html: OB_TYPE_IC?.[x] ? MI(OB_TYPE_IC[x]) : undefined, run: () => { v.type = x; } })));
  const risk = pickBtn(() => h('span', { class: 'ob-risk', 'data-k': v.risk }, h('span', { class: 'ob-risk-ic', html: OB_BARS(OB_RISK[v.risk].n) }), OB_RISK[v.risk].label),
    () => Object.entries(OB_RISK).map(([k, r]) => ({ label: r.label, run: () => { v.risk = k; } })));
  /* who has to do it: us or them, side by side (the two answers there are) */
  const party = h('div', { class: 'oba-seg', role: 'radiogroup', 'aria-label': 'Responsible party' });
  const paintParty = () => party.replaceChildren(...[['us', OB_ORG.name], ['them', 'Counterparty']].map(([k, label]) =>
    h('button', { class: 'oba-seg-b', type: 'button', role: 'radio', 'aria-checked': String(v.by === k), onclick: () => { v.by = k; paintParty(); } },
      obParty({ by: k }), k === 'them' && v.contract ? h('span', { class: 'oba-seg-s' }, obContract(v.contract).cp) : null)));
  paintParty();
  const owner = h('button', { class: 'mx-rqf-in oba-pick', type: 'button', 'aria-haspopup': 'listbox' });
  const paintOwner = () => owner.replaceChildren(h('span', { class: 'oba-pick-v' }, ...(v.owner ? [obFace(v.owner, 'pb-av ob-f-av'), v.owner] : [faint('Unassigned')])), h('span', { class: 'oba-pick-c', html: OBA_CHEV }));
  owner.onclick = (e) => { e.stopPropagation(); obPeoplePick(owner, v.owner, (nm) => { v.owner = nm; paintOwner(); }); };
  paintOwner();
  const due = h('input', { class: 'mx-rqf-in oba-date', type: 'date' });
  const dueL = h('span', { class: 'mx-rqf-l' }, 'Due Date');
  const every = pickBtn(() => v.every || 'One time',
    () => [null, 'Monthly', 'Quarterly', 'Yearly'].map(x => ({ label: x || 'One time', run: () => { v.every = x; dueL.textContent = x ? 'First Due' : 'Due Date'; } })));

  paintDocs();

  const submit = h('button', { class: 'pb-btn pb-btn--primary', type: 'button', disabled: true, onclick: () => {
    const d = obData();
    const o = { id: `OB-${d.next++}`, title: title.value.trim(), contract: v.contract, clause: v.clause, type: v.type, by: v.by, due: due.value || null,
      when: due.value ? null : 'No date set', owner: v.owner, risk: v.risk, status: 'open', act: 'manual', why: 'Added by hand',
      summary: (sum.value.trim() || title.value.trim()).replace(/([^.])$/, '$1.'), hand: true };
    if (v.every) o.every = v.every;
    if (v.files.length) o.files = v.files.map(x => x.name);
    if (v.ctFile) o.ctFile = v.ctFile.name;
    d.items.unshift(o); obLog(o, USER.name, 'added this by hand');
    if (v.files.length) obLog(o, USER.name, `attached ${v.files.length === 1 ? v.files[0].name : mxPlural(v.files.length, 'document')}`);
    save(); close();
    MX.flash = o.id; MX.obligations.list.tab = 'open';
    if (t?.paint) t.paint(); else go('obligations');
    pbToast(`${o.id} added`, { label: 'Undo', run: () => { d.items = d.items.filter(x => x !== o); save(); t?.paint ? t.paint() : go('obligations'); } });
  } }, 'Add Obligation');
  const sync = () => { submit.disabled = !title.value.trim() || !v.contract || !v.type; };

  const body = h('div', { class: 'mx-rqf-body oba-body' },
    field('Obligation', title),
    field('Summary', sum, true),
    h('div', { class: 'mx-rqf-f' }, h('span', { class: 'mx-rqf-l' }, 'Contract'), docs),
    h('div', { class: 'mx-rqf-f' }, h('span', { class: 'mx-rqf-l' }, 'Clause', h('span', { class: 'mx-rqf-hint' }, 'Optional')), clause, quote),
    h('div', { class: 'mx-rqf-row' }, field('Type', type), field('Risk', risk)),
    field('Responsible Party', party),
    h('div', { class: 'mx-rqf-row' }, h('div', { class: 'mx-rqf-f' }, dueL, due), field('Repeats', every)),
    field('Owner', owner));
  dim.append(h('div', { class: 'pb-dlg mx-rqf oba-man', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Add Obligation' },
    h('header', { class: 'mx-rqf-head' },
      h('h2', { class: 'pb-dlg-t' }, 'Add Obligation'),
      h('button', { class: 'pbv-icon mx-rqf-x', type: 'button', 'aria-label': 'Close', onclick: close, html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>' })),
    body,
    h('footer', { class: 'mx-rqf-foot' },
      h('button', { class: 'pb-btn', type: 'button', onclick: close }, 'Cancel'), submit)));
  /* a hairline under the title once the fields scroll under it */
  body.addEventListener('scroll', () => body.previousElementSibling.classList.toggle('is-under', body.scrollTop > 2), { passive: true });
  document.body.append(dim);
  addEventListener('keydown', onKey, true);
  if (preset && obContract(preset)) setCt(obContract(preset));
  requestAnimationFrame(() => title.focus());
}

/* wire them in: the header menu, the empty page's button, and the old entry points */
if (OB_ADD2) {
  obPickContract = (anchor, t) => obUpload(t);
  obNewForm = (t) => obAddManual(t);
  obHeadCtas = function (t) {
    return h('div', { class: 'mx-head-ctas' },
      OB_FX_GEAR && typeof OBS_ON !== 'undefined' && OBS_ON ? h('button', { class: 'pbv-icon mx-rules-btn', type: 'button', 'aria-label': 'Obligation settings', 'data-tip': 'Obligation Settings', html: MI(GLYPHS.gear), onclick: () => stGo('ob-rules') }) : null,
      mxCta('Add Obligations', (btn, keyboard) => pbWaysMenu(btn, 'ob-add', [
        { key: 'upload', name: 'Upload Signed Contracts', desc: 'Each contract is read and every obligation in it is listed with its clause.',
          icon: () => quillEl('static', { cls: 'pb-way-quill' }) },
        { key: 'manual', name: 'Add Manually', desc: 'One obligation, such as a commitment agreed by email.',
          icon: () => { const w = h('span', { html: MX_FORM_IC }); return w.firstChild; } },
      ], (k) => k === 'upload' ? obUpload(t) : obAddManual(t), { keyboard }), true));
  };
}
