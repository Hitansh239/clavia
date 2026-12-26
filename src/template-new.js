/* ==================================================================
   New Template, three ways in (19 Nov)
   For in-house counsel and legal ops building the team's template library.

   Describe   the standard chat: say what you need; Clavia asks only what it must
              (three questions at most, rising above the box, each skippable but
              the first), drafts it, and the template opens beside the chat to
              change by asking or by typing into it.
   Upload     upload first: a dialog that is one drop zone, a quiet row of other
              sources under it. Each file is read as it lands: what kind of
              document, the blanks it already has, the ones Clavia suggests, and
              anything wrong with it. Create makes the drafts; one opens, several
              flash in the list. Suggested fields are marked in the template until
              someone keeps or removes them.
   Extract    the same upload-first dialog for signed contracts, then a chat:
              Clavia sorts them by kind, asks what it must (which wording wins where
              they differ, whether to use contracts on the other side's paper,
              whether to add to an existing template), and builds one template
              per kind, each a card in the chat, the first open beside it.

   Scripted for the demo: a file's kind comes from its name (MX_TPL_KINDS) and its
   wording from the nearest seeded template. Nothing is read from the files.
================================================================== */

const TPN_FLOWS = true;   // false: the New Template menu goes back to the create page and source menus
const TPN = { s: null, n: 0 };
/* the trace names what it read: "Read the contracts" */
if (typeof SOURCES !== 'undefined' && !SOURCES.contracts) SOURCES.contracts = { label: 'the contracts', verb: 'Read', icon: '<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/><path d="M9 13h6M9 16.5h4"/>' };
const tpnCap = (x) => x ? x[0].toUpperCase() + x.slice(1) : x;
const TPN_WAIT = (ms) => new Promise(r => setTimeout(r, ms));
const TPN_IC = (p, w = 16, sw = 1.6) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const TPN_DOC_IC = '<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/>';

/* ── the menu's three choices land here ── */
function tpnStart(k) {
  /* Describe opens Create New Template, as a playbook starts; what you send carries on in the chat */
  if (k === 'ai') return mxOpen('templates', 'new');
  if (k === 'upload') return tpnDrop('upload');
  if (k === 'signed') return tpnDrop('signed');
}

/* ================================================================
   Reading a file (scripted from its name)
================================================================ */
const TPN_TYPES = { upload: /\.(docx?|dotx?)$/i, signed: /\.(docx?|pdf)$/i, uploadPdf: /\.pdf$/i };
function tpnRead(name, mode) {
  const out = { name, mode };
  const base = name.replace(/\.[a-z0-9]+$/i, '');
  if (mode === 'upload' && !TPN_TYPES.upload.test(name) && !TPN_TYPES.uploadPdf.test(name)) return { ...out, error: 'Not a Word document' };
  if (mode === 'signed' && !TPN_TYPES.signed.test(name)) return { ...out, error: 'Not a contract: add Word or PDF files' };
  if (/password|protected|locked|encrypted/i.test(name)) return { ...out, error: 'Password protected. Remove the password and add it again.' };
  const id = (MX_TPL_KINDS.find(([re]) => re.test(base)) || [])[1] || 'msa-short';
  const seed = MX_SEED.templates.find(t => t.id === id);
  out.seed = id; out.kind = mxTplType(seed); out.fields = seed.fields.length;
  if (mode === 'upload') {
    /* a filled-in or signed copy has no blanks of its own: the names, dates and amounts become suggestions */
    const filled = /final|signed|executed|completed|\(.*?\)/i.test(base);
    out.title = base.replace(/\s*[–-]\s*(our paper|standard terms|template)\b.*$/i, '').replace(/\s*\b(template|v\d+)\b\s*$/i, '').trim() || seed.name;
    out.blanks = filled ? 0 : Math.max(1, out.fields - 2);
    out.sugg = filled ? out.fields : 2;
    if (TPN_TYPES.uploadPdf.test(name)) out.warn = 'A PDF: check the formatting came across';
    else if (filled) out.warn = 'Filled in: its names, dates and amounts are suggested as fields';
    /* the same document as a template you already keep */
    const same = mxData().templates.find(t => t.name.toLowerCase() === out.title.toLowerCase() || (t.id === id && new RegExp(t.name.replace(/[—–-].*$/, '').trim(), 'i').test(out.title)));
    /* a filled-in copy is not the template's next version, so it stays separate unless you say so */
    if (same) { out.same = same.id; out.into = filled ? 'new' : 'version'; }
  } else {
    /* "Northwind Ltd – Master Services Agreement (completed).pdf": who it is with, and whose paper */
    const parts = base.split(/\s+[–-]\s+/);
    out.party = (parts.length > 1 ? parts[0] : base.split(/\s+/).slice(0, 2).join(' ')).replace(/^Northwind$/, 'Northwind Ltd').trim();
    out.theirs = /supplier|their paper|vendor|procurement|kestrel|ironclad|halden/i.test(base);
    /* a supplier's agreement is its own kind, built on our MSA's bones */
    if (/supplier|supply agreement/i.test(base)) { out.kind = 'Supplier Agreement'; out.tname = 'Supplier Agreement'; }
    if (/scan/i.test(base)) out.warn = 'A scan: read with text recognition';
  }
  return out;
}

/* ================================================================
   The upload-first dialog, for templates and for signed contracts
================================================================ */
/* Vault's mark is the rail's own (20 Nov), in ink like the other rows */
const TPN_VAULT_IC = '<svg class="ico tpn-vault-ic" width="16" height="16" aria-hidden="true"><use href="#i-vault"/></svg>';
const TPN_SRC = {
  upload: [['vault', 'Repository'], ['sharepoint', 'SharePoint'], ['onedrive', 'OneDrive'], ['drive', 'Google Drive'], ['imanage', 'iManage']],
  signed: [['vault', 'Repository'], ['docusign', 'DocuSign'], ['sharepoint', 'SharePoint'], ['imanage', 'iManage']],
};
function tpnDrop(mode, preset = []) {
  const up = mode === 'upload';
  const rows = [];   // { id, name, src, r: what Upload will read }
  let n = 0;
  const dim = h('div', { class: 'pb-dim tpn-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const onKey = (e) => { if (e.key === 'Escape' && !e.target?.isContentEditable && !document.querySelector('.pb-dim:not(.tpn-dim)')) { e.stopPropagation(); close(); } };
  const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  addEventListener('keydown', onKey, true);
  const pick = h('input', { type: 'file', multiple: true, hidden: true, accept: up ? '.doc,.docx,.dotx,.pdf' : '.doc,.docx,.pdf',
    onchange: () => { add([...pick.files].map(f => ({ name: f.name, src: 'computer' }))); pick.value = ''; } });
  const choose = () => pick.click();

  /* files in: listed by name only; the reading happens after Upload (20 Nov, "we will do processing after
     someone has submitted"). A file that isn't Word or PDF is turned away at the door. */
  const add = (files) => {
    let dup = 0, bad = 0;
    for (const f of files) {
      if (rows.some(r => r.name === f.name)) { dup++; continue; }
      if (!/\.(docx?|dotx|pdf)$/i.test(f.name)) { bad++; continue; }
      rows.push({ id: 'f' + (++n), name: f.name, src: f.src, state: 'ready', r: tpnRead(f.name, mode), fresh: true });
    }
    if (bad) pbToast(bad === 1 ? 'Only Word or PDF files can be added' : `${bad} files weren’t Word or PDF`);
    else if (dup) pbToast(dup === 1 ? 'That file is already here' : `${dup} files were already here`);
    paint();
  };
  const fromSource = (id) => {
    if (id === 'vault') return mxPick({ title: 'From Repository', sub: up ? 'Choose templates' : 'Choose signed contracts', action: 'Add',
      groups: mxData().vaults.map(v => ({ label: v.name, items: v.files.map(f => ({ id: f.name, label: f.name, sub: f.size })) })),
      onDone: (names) => add(names.map(nm => ({ name: nm, src: 'vault' }))) });
    sourcePicker(id, (names) => add(names.map(nm => ({ name: nm, src: id }))));
  };

  const zone = h('div', { class: 'tpn-zone', role: 'button', tabindex: '0', onclick: choose, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } } });
  ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'dragleave' && zone.contains(e.relatedTarget)) return; zone.classList.remove('is-over'); }));
  /* files dropped anywhere on the dialog land in it, never in the browser */
  dim.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-over'); });
  dim.addEventListener('dragleave', (e) => { if (!e.relatedTarget || !dim.contains(e.relatedTarget)) zone.classList.remove('is-over'); });
  dim.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('is-over'); add([...(e.dataTransfer?.files || [])].map(f => ({ name: f.name, src: 'computer' }))); });
  const list = h('div', { class: 'tpn-files' });
  const foot = h('div', { class: 'tpn-foot' });
  /* Add Context (20 Nov): an optional note for Clavia before it starts, behind a quiet button in the footer.
     It goes into the chat as your message and Clavia works to it. */
  let ctx = '';   // the box is there from the start (20 Nov, "should be there upfront"): no button, no x
  /* a plain line (20 Nov, "boxy"): no border and no label, typed straight onto the dialog above the footer's hairline */
  /* its own box with its own label (23 Nov, "this is getting lost"): a field you can see, two lines tall */
  const ctxIn = h('textarea', { class: 'tpn-ctx-in', rows: '2', id: 'tpn-ctx-' + mode, 'aria-label': 'Context, optional',
    placeholder: up ? 'e.g. Keep governing law as a field' : 'e.g. Prefer our playbook where they differ',
    oninput: (e) => { ctx = e.target.value; } });
  const ctxEl = h('div', { class: 'tpn-ctx' },
    h('label', { class: 'tpn-ctx-l', for: 'tpn-ctx-' + mode }, 'Context', h('span', { class: 'tpn-ctx-o' }, 'Optional')), ctxIn);
  /* Vault and the connected apps are one click away, beside Choose Files: a peer, not a footnote (20 Nov) */
  const fromMenu = (e) => { e.stopPropagation(); const [v, ...apps] = TPN_SRC[mode];
    menu(e.currentTarget, [
      { label: v[1], html: TPN_VAULT_IC, run: () => fromSource(v[0]) }, { rule: true },
      ...apps.map(([id, label]) => ({ label, html: pbBrand(id, 16), run: () => fromSource(id) }))]); };
  const acts = () => h('span', { class: 'tpn-acts' },
    h('button', { class: 'btn', type: 'button', onclick: (e) => { e.stopPropagation(); choose(); } }, 'Choose Files'),
    h('button', { class: 'btn', type: 'button', 'aria-haspopup': 'menu', onclick: fromMenu }, 'Add From',
      h('span', { class: 'tpn-c', html: TPN_IC('<path d="m7 10 5 5 5-5"/>', 13, 1.8) })));

  const ICON_UP = TPN_IC('<path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9"/><path d="M4.5 14.5v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>', 20, 1.5);
  /* each file a row of the same list a request's Documents use: a tile and the name, nothing more */
  const fileRow = (r) => {
    /* 20 Nov: the name without its extension (the tile says DOC or PDF, in Word blue or PDF red), a small mark at the
       tile's corner when it came from Vault or an app, and the name can be changed before upload: it becomes the template's */
    const ext = mxExt(r.name);
    const from = r.src && r.src !== 'computer' ? h('span', { class: 'tpn-tile-src', 'data-tip': 'From ' + ((TPN_SRC[mode].find(([id]) => id === r.src) || [])[1] || r.src),
      html: r.src === 'vault' ? TPN_VAULT_IC : pbBrand(r.src, 10) }) : null;
    const shown = r.label ?? r.name.replace(/\.[a-z0-9]{2,4}$/i, '');
    const nm = h('span', { class: 'mx-rqf-pick-n tpn-nm', role: 'textbox', tabindex: '0', 'aria-label': 'Name', 'data-tip': 'Rename',
      onclick: (e) => { e.stopPropagation(); edit(); }, onkeydown: (e) => {
        if (nm.isContentEditable) {
          if (e.key === 'Enter') { e.preventDefault(); done(); nm.blur(); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); nm.textContent = r.label ?? shown; done(); nm.blur(); }
        } else if (e.key === 'Enter') { e.preventDefault(); edit(); }
      } }, shown);
    const edit = () => {
      if (nm.isContentEditable) return;
      nm.contentEditable = 'plaintext-only'; nm.removeAttribute('data-tip'); nm.focus();
      const rg = document.createRange(); rg.selectNodeContents(nm); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg);
      nm.addEventListener('blur', done, { once: true });
    };
    /* kept on Enter or on leaving the name; an empty name goes back to what it was */
    const done = () => {
      if (!nm.isContentEditable) return;
      nm.contentEditable = 'false'; nm.dataset.tip = 'Rename';
      const v = nm.textContent.replace(/\s+/g, ' ').trim();
      if (v && v !== shown) { r.label = v; if (r.r) r.r.title = v; } else nm.textContent = r.label ?? shown;
    };
    const row = h('div', { class: 'mx-rqf-item tpn-f', role: 'listitem', 'data-id': r.id },
      h('span', { class: 'tpn-tile is-' + (ext === 'pdf' ? 'pdf' : 'doc') }, mxTile('file', ext), from),
      h('span', { class: 'mx-rqf-pick-t' }, nm),
      h('button', { class: 'mx-rqf-file-x', type: 'button', 'aria-label': 'Remove ' + r.name, 'data-tip': 'Remove',
        html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>',
        onclick: (e) => { e.stopPropagation(); rows.splice(rows.indexOf(r), 1); paint(); } }));
    r.fresh = false;
    return row;
  };
  /* with files in, one "Add" under the list: your computer, Vault, or a connected app */
  const more = h('button', { class: 'mx-rqf-more', type: 'button', 'aria-haspopup': 'menu', onclick: (e) => {
    e.stopPropagation(); const [v, ...apps] = TPN_SRC[mode];
    menu(more, [
      { label: 'From Computer', html: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 14.5v4A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-4"/></svg>', run: choose },
      { rule: true },
      { label: v[1], html: TPN_VAULT_IC, run: () => fromSource(v[0]) },
      ...apps.map(([id, label]) => ({ label, html: pbBrand(id, 16), run: () => fromSource(id) }))]);
    if (openMenu) { openMenu.classList.add('mx-add-menu'); openMenu.style.left = more.getBoundingClientRect().left + 'px'; openMenu.style.zIndex = 200; } } },
    h('span', { class: 'mx-rqf-more-ic', html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>' }), 'Add');

  const paint = () => {
    const has = rows.length > 0;
    dlg.classList.toggle('has-files', has);
    if (!has) zone.replaceChildren(
      /* a Word page and a PDF fanned behind the upload tile; they spread when files come near (20 Nov, "a little dull") */
      h('span', { class: 'tpn-fan', 'aria-hidden': 'true' },
        h('span', { class: 'tpn-page is-l' }, h('i'), h('i'), h('i'), h('b', { class: 'is-pdf' }, 'PDF')),
        h('span', { class: 'tpn-page is-r' }, h('i'), h('i'), h('i'), h('b', {}, 'DOC')),
        h('span', { class: 'tpn-zone-ic', html: ICON_UP })),
      h('span', { class: 'tpn-zone-t' }, up ? 'Drop your templates here' : 'Drop your signed contracts here'),
      acts());
    list.replaceChildren(...(has ? [h('div', { class: 'mx-rqf-list' }, ...rows.map(fileRow)), more] : []));
    const ready = rows;
    const go = !up ? 'Continue in Chat' : ready.length > 1 ? `Upload ${ready.length} Templates` : 'Upload';
    foot.replaceChildren(
      h('span', { class: 'tpn-foot-l' }),
      h('button', { class: 'btn btn-quiet', type: 'button', onclick: close }, 'Cancel'),
      h('button', { class: 'btn btn--primary', type: 'button', disabled: !ready.length, onclick: () => {
        close();
        /* read now: a file that can't be opened is named after the rest are made */
        const ok = ready.filter(r => !r.r.error).map(r => r.r), bad = ready.filter(r => r.r.error);
        const note = !bad.length ? '' : bad.length === 1 ? `Couldn’t read ${bad[0].name}: ${bad[0].r.error.replace(/\..*$/, '').toLowerCase()}` : `Couldn’t read ${bad.length} files`;
        const said = ctx.trim();
        if (up && TPN_UPLOAD_CHAT) { if (ok.length) tpnUploadChat(ok, said, note); else if (note) pbToast(note); return; }
        if (up && ok.length > 1) return tpnCreateFromUpload(ok, note);
        if (ok.length) (up ? tpnCreateFromUpload : tpnExtract)(ok, said);
        if (note) setTimeout(() => pbToast(note), ok.length ? 900 : 0);
      } }, go));
  };

  const dlg = h('div', { class: 'pb-dlg tpn-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': up ? 'Upload templates' : 'Extract from signed contracts' },
    h('header', { class: 'pb-dlg-head tpn-head' },
      h('h2', { class: 'pb-dlg-t' }, up ? 'Upload Templates' : 'Extract from Signed Contracts'),
      h('button', { class: 'pbv-icon', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: TPN_IC('<path d="M6 6l12 12M18 6 6 18"/>', 15, 1.6), onclick: close })),
    zone, list, ctxEl, foot, pick);
  dim.append(dlg);
  document.body.append(dim);
  paint();
  if (preset.length) add(preset);
}

/* ================================================================
   Upload: the drafts, made
================================================================ */
function tpnCreateFromUpload(files, note = '') {
  const made = [];
  const now = Date.now();
  for (const [i, x] of files.entries()) {
    const seed = MX_SEED.templates.find(t => t.id === x.seed);
    const same = x.same && x.into === 'version' && mxTemplate(x.same);
    /* each file takes its own time to read, so they finish one after another (20 Nov) */
    const until = now + 5200 + i * 2600 + Math.round(Math.random() * 900);
    if (same) {
      /* the file is the template's next version: saved, not published, the history kept */
      tplEnsureVersions(same);
      tplBump(same, { name: 'Uploaded from Word' }, () => {});
      tplLog(same, { ev: 'version', what: `uploaded ${x.name} as v${mxTplVer(same)}`, v: mxTplVer(same) });
      same.analyzeUntil = until; same.analyzeNote = null;
      made.push(same); continue;
    }
    const keys = seed.fields.map(f => f.key);
    const t = { id: pbUid('tpl'), status: 'draft', owner: USER.name, updated: mxNow(), used: 0, version: 1, language: mxTplLang(seed),
      name: x.title, kind: mxTplType(seed), description: seed.description, fields: structuredClone(seed.fields), body: structuredClone(seed.body),
      suggested: keys.slice(keys.length - x.sugg), activity: [], analyzeUntil: until,
      analyzeNote: x.sugg ? `found ${mxPlural(x.blanks, 'blank')} and suggested ${x.sugg} more` : `found ${mxPlural(x.blanks || keys.length, 'blank')}` };
    t.activity.push({ who: USER.name, when: mxNow(), ev: 'create', what: `uploaded ${x.name}` });
    mxData().templates.unshift(t);
    made.push(t);
  }
  save();
  made.forEach(tpnWatch);
  /* the list takes them at once; each reads as Analyzing until it is done */
  MX.flash = made.map(t => t.id);
  mxClose('templates'); go('templates');
  const one = made.length === 1;
  pbToast((one ? `Analyzing ${made[0].name}` : `Analyzing ${mxPlural(made.length, 'template')}`) + (note ? ` · ${note.replace(/^Couldn’t/, 'couldn’t')}` : ''),
    { label: one ? 'Open' : 'Open First', run: () => tplView(made[0]) });
}

/* ================================================================
   Upload, as the agent does it (20 Nov, "the same agentic flow"): the chat opens on your files and your note,
   Clavia reads each in the trace, asks only what it must (a file you already keep: next version or alongside),
   then the drafts open beside the chat, one card each. TPN_UPLOAD_CHAT false: back to reading in the list.
================================================================ */
const TPN_UPLOAD_CHAT = true;
function tpnUploadChat(files, said = '', note = '') {
  const id = 'tpn-' + Date.now().toString(36) + (++TPN.n);
  const s = TPN.s = { id, mode: 'upload', phase: 'working', files, said };
  const one = files.length === 1;
  mxClose('templates');
  openSession({ id, label: one ? files[0].title : 'Uploaded templates', people: [{ name: USER.name, online: true, owner: true }],
    messages: [{ role: 'user', text: said || (one ? 'Turn this into a template.' : `Turn these ${files.length} documents into templates.`), files: files.map(f => ({ name: f.name })) }] });
  const blanks = files.reduce((n, f) => n + f.blanks, 0), sugg = files.reduce((n, f) => n + f.sugg, 0);
  const same = files.filter(f => f.same);
  const warned = files.filter(f => f.warn);
  setTimeout(() => tpnBot([
    ...(said ? [{ source: 'think', query: 'Read your note' }] : []),
    { source: 'template', query: `Read ${one ? files[0].name : mxPlural(files.length, 'document')}`, rows: one ? null : files.map(f => ({ title: f.name, meta: f.kind })), count: one ? files[0].kind : null, ms: 900 },
    { source: 'template', query: blanks ? `Found ${mxPlural(blanks, 'blank')} already marked` : 'Found no blanks marked', count: sugg ? `${sugg} more suggested` : null },
    ...(same.length ? [{ source: 'think', query: same.length === 1 ? `Matched it to ${mxTemplate(same[0].same)?.name}, which you keep` : `Matched ${mxPlural(same.length, 'file')} to templates you keep` }] : []),
  ], (m) => {
    const qs = [];
    if (same.length) {
      const kept = same.map(f => mxTemplate(f.same)?.name).filter(Boolean);
      const filled = same.every(f => f.into === 'new');
      qs.push({ title: kept.length === 1 ? `You already keep ${kept[0]}. What should this become?` : `You already keep ${listOf(kept)}. What should these become?`, short: 'Existing', must: true, other: false,
        options: filled
          ? [{ k: 'new', label: kept.length === 1 ? 'A new template, alongside it' : 'New templates, alongside them', rec: true }, { k: 'version', label: kept.length === 1 ? 'Its next version' : 'Their next versions' }]
          : [{ k: 'version', label: kept.length === 1 ? 'Its next version' : 'Their next versions', rec: true }, { k: 'new', label: kept.length === 1 ? 'A new template, alongside it' : 'New templates, alongside them' }] });
    }
    /* the kind only where the name doesn't already say it: "Mutual NDA – UK" needs no "(non-disclosure agreement)" */
    const said2 = (f) => { const k = f.kind, ini = k.split(/[\s-]+/).map(w => w[0]).join('').toUpperCase(), tl = f.title.toLowerCase();
      return tl.includes(k.toLowerCase()) || new RegExp('\\b' + ini + '\\b', 'i').test(f.title) ? f.title : `${f.title} (${k.toLowerCase()})`; };
    m.text = (one ? `${files[0].title} is a ${files[0].kind.toLowerCase()}` : `${tpnCap(listOf(files.map(said2)))}`)
      + `. ${blanks ? `${mxPlural(blanks, 'blank')} ${blanks === 1 ? 'is' : 'are'} already marked` : 'Nothing is marked as a blank yet'}`
      + (sugg ? `, and I’d turn ${sugg} more ${sugg === 1 ? 'detail' : 'details'} into fields: the names, dates and amounts written into the text.` : '.')
      + (warned.length ? ' ' + warned.map(f => `${f.title}: ${f.warn.toLowerCase()}.`).join(' ') : '');
    const next = (pairs) => TPN_PH_REVIEW ? tpnMapUpload(pairs) : tpnUploadBuild(pairs);
    if (!qs.length) return setTimeout(() => next([]), 200);
    tpnAsk(s, qs, (ans) => next(qs.map((q, i) => ({ q, a: ans[i] }))), TPN_PH_REVIEW ? 'Next' : one ? 'Make It' : `Make ${files.length} Templates`);
  }), 250);
  if (note) setTimeout(() => pbToast(note), 900);
}
function tpnMapUpload(pairs) {
  const s = TPN.s;
  const asVersion = pairs.find(p => p.q.short === 'Existing')?.a?.k === 'version';
  const items = s.files.map((x, i) => ({ x, i })).filter(({ x }) => !(x.same && asVersion)).map(({ x, i }) => {
    const keys = MX_SEED.templates.find(t => t.id === x.seed).fields.map(f => f.key);
    return { id: i, seed: x.seed, name: x.title, marked: new Set(keys.slice(0, keys.length - x.sugg)) };
  });
  if (!items.length) return tpnUploadBuild(pairs);
  tpnMap(s, items, () => tpnUploadBuild(pairs));
}
function tpnUploadBuild(pairs) {
  const s = TPN.s;
  const asVersion = pairs.find(p => p.q.short === 'Existing')?.a?.k === 'version';
  const law = (TPN_LAW_RE.exec(s.said) || [])[0];
  const made = [];
  const grpOf = (x) => s.map?.groups.find(g => g.id === s.files.indexOf(x));
  const steps = s.files.map(x => ({ source: 'template', query: x.same && asVersion ? `Saved ${x.title} as the next version of ${mxTemplate(x.same)?.name}` : `Made ${x.title}`, count: `${grpOf(x) && !(x.same && asVersion) ? tpnOn(grpOf(x)) : x.fields} fields`, ms: 800 }));
  tpnBot(steps, (m) => {
    for (const x of s.files) {
      const seed = MX_SEED.templates.find(t => t.id === x.seed);
      const kept = x.same && asVersion && mxTemplate(x.same);
      if (kept) {
        tplEnsureVersions(kept);
        tplBump(kept, { name: 'Uploaded from Word' }, () => {});
        tplLog(kept, { ev: 'version', what: `uploaded ${x.name} as v${mxTplVer(kept)}`, v: mxTplVer(kept) });
        made.push({ t: kept, x, version: true }); continue;
      }
      const keys = seed.fields.map(f => f.key);
      const ap = grpOf(x) ? tpnApply(seed, grpOf(x)) : { fields: structuredClone(seed.fields), body: structuredClone(seed.body), suggested: keys.slice(keys.length - x.sugg) };
      const t = { id: pbUid('tpl'), status: 'draft', owner: USER.name, updated: mxNow(), used: 0, version: 1, language: mxTplLang(seed),
        name: x.title, kind: mxTplType(seed), description: seed.description, fields: ap.fields, body: ap.body,
        suggested: ap.suggested, activity: [], props: law ? { jurisdiction: TPN_LAW_NAME[law.toLowerCase()] } : {} };
      if (mxData().templates.some(o => o.name.toLowerCase() === t.name.toLowerCase())) t.name = `${t.name} (uploaded)`;
      t.activity.push({ who: USER.name, when: mxNow(), ev: 'create', what: `uploaded ${x.name}` });
      t.activity.push({ who: 'Clavia', when: mxNow(), ev: 'field', what: x.sugg ? `found ${mxPlural(x.blanks, 'blank')} and suggested ${x.sugg} more` : `found ${mxPlural(x.blanks || keys.length, 'blank')}` });
      mxData().templates.unshift(t);
      made.push({ t, x });
    }
    save();
    const first = made[0];
    m.text = (made.length === 1
        ? (first.version ? `Saved **${first.t.name}** v${mxTplVer(first.t)} from ${first.x.name}.` : `Made **${first.t.name}** as a draft.`)
        : `Made ${mxPlural(made.length, 'template')}${made.some(y => y.version) ? ', as new versions where you keep one already' : ' as drafts'}.`)
      + (s.said ? ' I worked to your note.' : '')
      + (made.some(y => !y.version && y.x.sugg) ? ' The fields I suggested are marked until you keep or remove them.' : '')
      + '\n\nTell me what to change, or type straight into it, and publish it when it reads right.';
    m.artifact = tplArtifact(first.t).id; m.suggest = made.length === 1 ? tplSuggest(first.t) : null;
    s.phase = 'done'; s.tpl = first.t.id; MX.flash = made.map(y => y.t.id);
    tpnRetitle(made.length === 1 ? first.t.name : 'Uploaded templates');
    setTimeout(() => {
      for (const y of made.slice(1)) tpnSay(`**${y.t.name}**, from ${y.x.name}${y.version ? `, saved as v${mxTplVer(y.t)}` : ''}.`, { artifact: tplArtifact(y.t).id });
      openArtifact(tplArtifact(first.t));
    }, 200);
  });
}

/* ================================================================
   Analyzing (20 Nov): a template just uploaded is in the list at once; its fields and placeholders arrive when the
   reading is done. Open it meanwhile and the fields side says it is finding them, the page reads as being read.
================================================================ */
const tpnBusy = (t) => !!t?.analyzeUntil && t.analyzeUntil > Date.now();
const TPN_TIMERS = new Map();
function tpnWatch(t) {
  if (!t.analyzeUntil || TPN_TIMERS.has(t.id)) return;
  TPN_TIMERS.set(t.id, setTimeout(() => tpnDone(t.id), Math.max(0, t.analyzeUntil - Date.now())));
}
function tpnDone(id) {
  TPN_TIMERS.delete(id);
  const t = mxTemplate(id);
  if (!t || !t.analyzeUntil) return;
  delete t.analyzeUntil;
  if (t.analyzeNote) tplLog(t, { who: 'Clavia', ev: 'field', what: t.analyzeNote });
  delete t.analyzeNote;
  t.updated = mxNow();
  save();
  /* the row turns to Draft where it stands */
  const row = document.querySelector(`.pb-row[data-id="${id}"]`);
  if (row) { MX.flash = id; MX.templates.repaint?.(); }
  /* open beside or full screen: drawn again with its fields, the placeholders lighting up in the text */
  const page = document.querySelector(`#artifactPanel [data-tpl-id="${id}"]`);
  if (page) {
    const full = !!document.querySelector('#artifactPanel .deck-title-btn');
    const main = document.getElementById('main'), keep = main.dataset.expanded;
    TPN.reveal = id;
    openArtifact(tplArtifact(t), { full });
    main.dataset.expanded = keep;
  } else if (!row) pbToast(`${t.name} is ready`, { label: 'Open', run: () => tplView(t) });
}
/* a reload mid-reading picks the clocks up again */
setTimeout(() => { try { (mxData().templates || []).forEach(t => t.analyzeUntil && (t.analyzeUntil > Date.now() ? tpnWatch(t) : tpnDone(t.id))); } catch {} }, 0);

/* the list's status cell while it reads */
function tpnBusyStatus() {
  return h('span', { class: 'pb-st tpn-busy-st' }, h('span', { class: 'tpn-spin', 'aria-hidden': 'true' }), 'Analyzing');
}

/* the open template while it reads: the fields side finding them, the page faded and still */
function tpnBusyPage(t, page) {
  page.classList.add('is-analyzing');
  const fs = page.querySelector('.mx-fs');
  if (fs) {
    fs.inert = true;
    fs.replaceChildren(
      h('div', { class: 'tpn-find' }, h('span', { class: 'tpn-spin' }), 'Finding fields'),
      ...[84, 62, 76, 54, 70, 60].map((w, i) => h('div', { class: 'tpn-sk', style: `--w:${w}%; --d:${i * 90}ms` }, h('i'), h('b'), h('u'))));
  }
  const n = page.querySelector('.tpl-tab[data-k="fields"] .tpl-tab-n');
  if (n) n.replaceChildren(h('span', { class: 'tpn-spin is-sm', 'aria-label': 'Analyzing' }));
  const sheet = page.querySelector('.mx-doc');
  if (sheet) sheet.inert = true;   /* still, no sweep (20 Nov): the faded page and the pill say it */
  const doc = page.querySelector('.mx-tpl-doc');
  doc?.prepend(h('div', { class: 'tpn-reading' }, h('span', { class: 'tpn-spin' }), 'Reading the document. Fields and placeholders appear when it’s done.'));
}

/* ================================================================
   The chat: questions that rise above the box
================================================================ */
/* a bot turn: steps that run one after another, then the words */
async function tpnBot(steps, done) {
  const m = { role: 'bot', steps: [], text: '', thinking: true, cites: null };
  thread.messages.push(m); paintThread();
  for (const st of steps) {
    await TPN_WAIT(380);
    m.steps.push({ ...st, running: true }); renderBot(m);
    await TPN_WAIT(st.ms || 720);
    Object.assign(m.steps[m.steps.length - 1], { running: false }); renderBot(m);
  }
  await TPN_WAIT(300);
  m.thinking = false; if (m.traceOpen == null) m.traceOpen = steps.length > 2 ? false : true;
  done(m); renderBot(m);
  return m;
}
const tpnSay = (text, extra = {}) => { const m = { role: 'bot', steps: [], text, cites: null, ...extra }; thread.messages.push(m); paintThread(); return m; };
const tpnRetitle = (name) => {
  if (!thread || !name) return;
  thread.title = name;
  const el = document.querySelector('.thread-title .thread-title-text'); if (el) el.textContent = name;
};

/* the question card, in the thread's dock just above the box */
function tpnPaintQ() {
  document.querySelectorAll('.tpn-q').forEach(x => x.remove());
  const s = TPN.s;
  if (!s || s.phase !== 'asking' || thread?.id !== s.id) return;
  const wrap = document.querySelector('.thread-dock .askwrap'), box = wrap?.querySelector('.ask');
  if (!box) return;
  const q = s.qs[s.q], last = s.q === s.qs.length - 1, pick = s.pick[s.q];
  const radio = '<svg viewBox="0 0 16 16" width="16" height="16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.3"/><circle class="agb-radio-dot" cx="8" cy="8" r="3.4" fill="currentColor"/></svg>';
  const other = h('input', { class: 'jv-aq-in', placeholder: 'Something else', value: s.other[s.q] || '',
    oninput: (e) => { s.other[s.q] = e.target.value; s.pick[s.q] = e.target.value.trim() ? -1 : 0;
      card.querySelectorAll('.agb-opt:not(.agb-opt-other)').forEach((o, i) => o.classList.toggle('is-on', s.pick[s.q] === i));
      card.querySelector('.agb-opt-other').classList.toggle('is-on', s.pick[s.q] === -1); },
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); tpnNext(); } } });
  const card = h('div', { class: 'agb-q tpn-q', role: 'group', 'aria-label': q.title },
    h('div', { class: 'agb-q-top' },
      s.q > 0 ? h('button', { class: 'agb-q-back', type: 'button', 'aria-label': 'Previous question', 'data-tip': 'Back', html: TPN_IC('<path d="m15 6-6 6 6 6"/>', 15, 1.8),
        onclick: () => { s.q -= 1; tpnPaintQ(); } }) : null,
      h('b', {}, q.title),
      s.qs.length > 1 ? h('span', { class: 'agb-q-steps', 'aria-label': `${s.q + 1} of ${s.qs.length}` }, ...s.qs.map((_, i) => h('i', { class: i === s.q ? 'is-on' : i < s.q ? 'is-done' : '' }))) : null),
    /* what the question is about, in the document's own words (a chat redline, 30 Nov) */
    q.quote ? h('div', { class: 'tpn-q-quote' }, q.quote) : null,
    ...q.options.map((o, i) => h('button', { class: 'agb-opt' + (pick === i ? ' is-on' : '') + (o.sub ? ' has-sub' : ''), type: 'button', role: 'radio', 'aria-checked': String(pick === i),
      onclick: () => { s.pick[s.q] = i; s.other[s.q] = ''; tpnPaintQ(); } },
      h('span', { class: 'agb-radio', html: radio }), h('span', { class: 'agb-opt-l' }, o.label, o.rec ? h('span', { class: 'tpn-rec' }, 'Recommended') : null,
        o.sub ? h('span', { class: 'tpn-opt-sub' }, o.sub) : null), h('span', { class: 'agb-opt-n' }, String(i + 1)))),
    q.other === false ? null : h('label', { class: 'agb-opt agb-opt-other' + (pick === -1 ? ' is-on' : '') }, h('span', { class: 'agb-radio', html: radio }), other),
    h('div', { class: 'agb-q-foot' },
      q.must ? null : h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => tpnNext(true) }, 'Skip'),
      h('button', { class: 'btn btn--primary', type: 'button', onclick: () => tpnNext() }, last ? (s.go || 'Draft It') : 'Next')));
  wrap.insertBefore(card, box);
}
/* 1–4 pick while a question is up and nothing is being typed */
addEventListener('keydown', (e) => {
  const s = TPN.s;
  if (!s || s.phase !== 'asking' || thread?.id !== s.id || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest?.('input, textarea, [contenteditable]')) return;
  const i = +e.key - 1, q = s.qs[s.q];
  if (i >= 0 && i < q.options.length) { e.preventDefault(); s.pick[s.q] = i; s.other[s.q] = ''; tpnPaintQ(); }
  else if (e.key === 'Enter') { e.preventDefault(); tpnNext(); }
});
function tpnAsk(s, qs, after, go) {
  s.qs = qs; s.q = 0; s.pick = qs.map(q => q.def ?? 0); s.other = qs.map(() => ''); s.after = after; s.go = go; s.phase = 'asking';
  tpnPaintQ();
}
function tpnNext(skip) {
  const s = TPN.s; if (!s || s.phase !== 'asking') return;
  if (skip) { s.pick[s.q] = null; s.other[s.q] = ''; }
  if (s.q < s.qs.length - 1) { s.q += 1; tpnPaintQ(); return; }
  /* the answers go into the thread as your message, one line each */
  const ans = s.qs.map((q, i) => s.other[i]?.trim() ? { k: 'other', label: s.other[i].trim() } : s.pick[i] == null ? null : q.options[s.pick[i]]);
  s.phase = 'working'; tpnPaintQ();
  say('user', s.qs.map((q, i) => `${q.short || q.title}: ${ans[i] ? tpnCap(ans[i].say || ans[i].label) : 'Skipped'}`).join('\n'));
  paintThread();
  s.after(ans);
}

/* typing while a question is up answers it; anything else is the brief, or (once built) goes to the template */
function tpnTurn(prompt) {
  const s = TPN.s;
  if (!s || thread?.id !== s.id) return false;
  if (s.phase === 'asking') {
    if (/^(skip|just draft it|draft it|go ahead|build it)$/i.test(prompt.trim())) {
      const ans = s.qs.map((q, i) => i < s.q ? (s.other[i] ? { k: 'other', label: s.other[i] } : s.pick[i] == null ? null : q.options[s.pick[i]]) : null);
      s.phase = 'working'; tpnPaintQ(); s.after(ans); return true;
    }
    s.other[s.q] = prompt.trim(); s.pick[s.q] = -1;
    /* the typed line is already in the thread; move on without saying it twice */
    if (s.q < s.qs.length - 1) { s.q += 1; tpnPaintQ(); return true; }
    const ans = s.qs.map((q, i) => s.other[i]?.trim() ? { k: 'other', label: s.other[i].trim() } : s.pick[i] == null ? null : q.options[s.pick[i]]);
    s.phase = 'working'; tpnPaintQ(); s.after(ans); return true;
  }
  if (s.phase === 'mapping') {
    if (/^(apply|go ahead|build it|make it|looks good|yes|ok(ay)?)\b/i.test(prompt.trim())) tpnMapGo(true);
    else tpnSay('Untick or rename them in the list above, then Apply. Or say “apply” and I’ll use the list as it is.');
    return true;
  }
  if (s.phase === 'brief') { tpnBrief(prompt); return true; }
  if (s.phase === 'working') { tpnSay('One moment: I am still working on the last step.'); return true; }
  return false;   // done: the template answers (templateTurn)
}

/* ================================================================
   Describe
================================================================ */
const TPN_STARTS = [
  'A mutual NDA for early partnership talks',
  'A short-form MSA for SaaS customers',
  'A DPA for EU customers, with hosting in the EU',
];
function tpnDescribe() {
  const id = 'tpn-' + Date.now().toString(36) + (++TPN.n);
  TPN.s = { id, mode: 'describe', phase: 'brief' };
  mxClose('templates');
  openSession({ id, label: 'New template', people: [{ name: USER.name, online: true, owner: true }],
    messages: [{ role: 'bot', steps: [], cites: null, artifact: null,
      answer: 'What should the template be? Say what kind of document it is, who it is with, and anything it must cover. Attach a past version if you have one.',
      suggest: TPN_STARTS }] });
}

/* sent from Create New Template: the chat opens on what you wrote and the files you added */
function tpnFromCreate(text, files = []) {
  const id = 'tpn-' + Date.now().toString(36) + (++TPN.n);
  TPN.s = { id, mode: 'describe', phase: 'brief', files };
  MX.templates.open = null;
  openSession({ id, label: 'New template', people: [{ name: USER.name, online: true, owner: true }],
    messages: [{ role: 'user', text: text || `Draft a template from ${listOf(files)}.`, files: files.length ? files.map(name => ({ name })) : null }] });
  setTimeout(() => tpnBrief(text || files.join(' ')), 250);
}

/* the questions a kind of template needs answered, skipping what the brief already says */
const TPN_LAW = [{ k: 'England and Wales', label: 'England and Wales' }, { k: 'Delaware', label: 'Delaware' }, { k: 'New York', label: 'New York' }];
const TPN_LAW_NAME = { english: 'England and Wales', england: 'England and Wales', 'uk law': 'England and Wales', german: 'Germany', germany: 'Germany', french: 'France', france: 'France', irish: 'Ireland', ireland: 'Ireland', delaware: 'Delaware', 'new york': 'New York', singapore: 'Singapore' };
const TPN_LAW_RE = /\b(english|england|uk law|delaware|new york|german|germany|french|france|singapore|irish|ireland)\b/i;
function tpnQuestions(seed, brief, files) {
  const qs = [];
  const has = (re) => re.test(brief);
  const law = { title: 'Which law governs it?', short: 'Governing law', options: [...TPN_LAW, { k: 'field', label: 'Leave it as a field' }] };
  if (/nda/.test(seed)) {
    if (!has(/\b(mutual|one[- ]?way|unilateral|both sides)\b/i)) qs.push({ title: 'Who shares confidential information?', short: 'Who shares', must: true,
      options: [{ k: 'mutual', label: 'Both sides', rec: true }, { k: 'we', label: 'Only we do' }, { k: 'they', label: 'Only they do' }] });
    if (!has(TPN_LAW_RE)) qs.push(law);
    if (!has(/\b\d+\s*(year|month)s?\b|\b(two|three|five)\s+years?\b/i)) qs.push({ title: 'How long does confidentiality last?', short: 'Confidentiality',
      options: [{ k: 'three years', label: 'Three years from each disclosure', say: 'three years', rec: true }, { k: 'two years', label: 'Two years', say: 'two years' }, { k: 'five years', label: 'Five years', say: 'five years' }, { k: 'field', label: 'Leave it as a field' }] });
  } else if (seed === 'dpa') {
    if (!has(/\b(processor|controller)\b/i)) qs.push({ title: 'Which side are we?', short: 'Our role', must: true,
      options: [{ k: 'processor', label: 'The processor: we hold customers’ data', say: 'processor', rec: true }, { k: 'controller', label: 'The controller: a supplier holds ours', say: 'controller' }] });
    if (!has(/\b(eu|europe|uk|united states|us)\b/i)) qs.push({ title: 'Where is the data hosted?', short: 'Hosting',
      options: [{ k: 'the European Union', label: 'The European Union' }, { k: 'the United Kingdom', label: 'The United Kingdom' }, { k: 'the United States', label: 'The United States' }, { k: 'field', label: 'Leave it as a field' }] });
    qs.push({ title: 'How soon do we tell them about a breach?', short: 'Breach notice',
      options: [{ k: 'without undue delay and within 48 hours', label: 'Within 48 hours', say: '48 hours', rec: true }, { k: 'without undue delay and within 72 hours', label: 'Within 72 hours', say: '72 hours' }, { k: 'without undue delay', label: 'Without undue delay, no hours', say: 'without undue delay' }] });
  } else if (seed === 'order-form') {
    qs.push({ title: 'How are fees billed?', short: 'Billing', options: [{ k: 'annually in advance', label: 'Annually in advance', rec: true }, { k: 'quarterly in advance', label: 'Quarterly in advance' }, { k: 'monthly in arrears', label: 'Monthly in arrears' }] });
    if (!has(TPN_LAW_RE)) qs.push(law);
  } else if (seed === 'non-renewal') {
    qs.push({ title: 'How is the notice sent?', short: 'Delivery', options: [{ k: 'email and post', label: 'By email and by post', rec: true }, { k: 'post', label: 'By post only' }, { k: 'email', label: 'By email only' }] });
  } else if (seed === 'reseller') {
    qs.push({ title: 'Where can the reseller sell?', short: 'Territory', options: [{ k: 'field', label: 'Set per reseller, as a field', rec: true }, { k: 'EMEA', label: 'EMEA' }, { k: 'worldwide', label: 'Worldwide' }] });
    if (!has(TPN_LAW_RE)) qs.push(law);
  } else {
    qs.push({ title: 'How is liability capped?', short: 'Liability cap', options: [{ k: '12', label: 'Fees paid in the 12 months before the claim', say: '12 months of fees', rec: true }, { k: '24', label: 'Fees paid in the 24 months before', say: '24 months of fees' }, { k: 'field', label: 'Leave it as a field' }] });
    if (!has(TPN_LAW_RE)) qs.push(law);
    if (!has(/renew/i)) qs.push({ title: 'Does it renew on its own?', short: 'Renewal', options: [{ k: 'auto', label: 'Yes, for 12 months unless either side gives notice', say: 'renews for 12 months', rec: true }, { k: 'none', label: 'No, it ends at the end of the term', say: 'no renewal' }] });
  }
  return qs.slice(0, 3);
}

function tpnBrief(text) {
  const s = TPN.s;
  const brief = text.trim();
  /* too little to go on: ask what kind of document first */
  const vague = brief.split(/\s+/).length < 3 && !/\b(nda|msa|dpa|order form|notice|reseller|agreement|addendum)\b/i.test(brief);
  if (vague) {
    s.phase = 'working';
    return tpnBot([{ source: 'think', query: 'Read what you asked for' }], (m) => {
      m.text = 'What kind of document should it be?';
      tpnAsk(s, [{ title: 'What kind of document is it?', short: 'Kind', must: true, options: [
        { k: 'mutual NDA', label: 'An NDA' }, { k: 'short-form MSA', label: 'A master services agreement' }, { k: 'DPA', label: 'A data processing addendum' }, { k: 'order form', label: 'An order form' }] }],
        (ans) => { s.phase = 'brief'; tpnBrief(`${ans[0]?.k || ans[0]?.label || brief} ${brief}`); }, 'Next');
    });
  }
  s.brief = brief;
  const seedId = MX_TPL_KINDS.find(([re]) => re.test(brief))[1];
  const seed = MX_SEED.templates.find(t => t.id === seedId);
  s.seed = seedId;
  const pkind = (PB_KINDS.find(k => k.re.test(brief + ' ' + seed.name)) || {}).id;
  const pb = pkind && pbList().find(p => p.id === pkind);
  /* a template of this kind you already keep: start from it, or write a new one */
  const kept = mxData().templates.find(t => mxTplType(t) === mxTplType(seed) && t.status !== 'archived');
  s.pb = pb || null; s.kept = kept?.id || null;
  const steps = [
    ...(s.files?.length ? [{ source: 'contracts', query: s.files.length === 1 ? `Read ${s.files[0]}` : `Read ${mxPlural(s.files.length, 'file')}`, rows: s.files.length > 1 ? s.files.map(f => ({ title: f, meta: 'reference' })) : undefined }] : []),
    { source: 'think', query: 'Read what the template is for' },
    { source: 'template', query: 'Looked through your templates', count: kept ? `${kept.name} v${mxTplVer(kept)}` : 'none of this kind' },
    ...(pb ? [{ source: 'playbook', query: pb.name, count: 'will follow' }] : [])];
  s.phase = 'working';
  const qs = tpnQuestions(seedId, brief);
  if (kept) qs.unshift({ title: `You already have ${kept.name}. Start from it?`, short: 'Start from', must: true, other: false,
    options: [{ k: 'kept', label: `Start from ${kept.name} v${mxTplVer(kept)}`, say: `${kept.name} v${mxTplVer(kept)}`, rec: true }, { k: 'new', label: 'Write a new one', say: 'A new one' }] });
  const ask = qs.slice(0, 3);
  tpnBot(steps, (m) => {
    if (!ask.length) { m.text = 'That is everything I need. Drafting it now.'; setTimeout(() => tpnDraft([]), 200); return; }
    m.text = ask.length === 1 ? 'One question before I draft it.' : `${ask.length === 2 ? 'Two' : 'Three'} questions before I draft it. Only the first is needed; skip the rest and they stay as fields.`;
    tpnAsk(s, ask, (ans) => tpnDraft(ans.map((a, i) => ({ q: ask[i], a }))));
  });
}

/* the answers, written into the draft */
function tpnDraft(pairs) {
  const s = TPN.s;
  const get = (short) => pairs.find(p => p.q.short === short)?.a || null;
  const start = get('Start from')?.k === 'kept' ? mxTemplate(s.kept) : null;
  const who = get('Who shares')?.k;
  const seedId = who === 'we' || who === 'they' ? 'one-way-nda' : s.seed;
  const seed = start || MX_SEED.templates.find(t => t.id === seedId);
  const said = templateFrom(s.brief, null);
  const t = { id: pbUid('tpl'), status: 'draft', owner: USER.name, updated: mxNow(), used: 0, version: 1, language: mxTplLang(seed),
    name: start ? said.name : (who === 'they' ? 'One-way NDA (they disclose)' : who === 'we' ? 'One-way NDA' : said.name),
    kind: mxTplType(seed), description: seed.description, fields: structuredClone(seed.fields), body: structuredClone(seed.body), activity: [], props: {} };
  /* a fixed answer becomes wording; "Leave it as a field" keeps the blank */
  const fix = (key, words) => {
    const f = t.fields.find(x => x.key === key); if (!f) return false;
    for (const b of t.body) for (const k of ['h', 'p']) if (b[k] !== undefined) b[k] = b[k].split(`{{${key}}}`).join(words);
    t.fields.splice(t.fields.indexOf(f), 1); return true;
  };
  const law = get('Governing law');
  const lawSaid = (TPN_LAW_RE.exec(s.brief) || [])[0];
  const lawName = law && law.k !== 'field' ? (law.k === 'other' ? law.label : law.k)
    : lawSaid ? ({ english: 'England and Wales', england: 'England and Wales', 'uk law': 'England and Wales', german: 'Germany', germany: 'Germany', french: 'France', france: 'France', irish: 'Ireland', ireland: 'Ireland', delaware: 'Delaware', 'new york': 'New York', singapore: 'Singapore' })[lawSaid.toLowerCase()] : null;
  if (lawName) { fix('governing_law', lawName); t.props.jurisdiction = lawName; }
  const conf = get('Confidentiality'); if (conf && conf.k !== 'field') fix('term_years', conf.k === 'other' ? conf.label : conf.k);
  const host = get('Hosting'); if (host && host.k !== 'field') fix('hosting_region', host.k === 'other' ? host.label : host.k);
  const breach = get('Breach notice'); if (breach) for (const b of t.body) if (b.p) b.p = b.p.replace('without undue delay', breach.k === 'other' ? breach.label : breach.k);
  const cap = get('Liability cap'); if (cap && cap.k !== 'field') fix('cap_months', cap.k === 'other' ? cap.label : cap.k);
  const ren = get('Renewal'); if (ren?.k === 'none') for (const b of t.body) if (b.p) b.p = b.p.replace(/ It then renews for periods of twelve months unless either party gives 30 days’ notice of non-renewal\./, '');
  const bill = get('Billing'); if (bill) for (const b of t.body) if (b.p) b.p = b.p.replace(/annually in advance/i, bill.k === 'other' ? bill.label : bill.k);
  /* a name you keep already takes what it is for: "Mutual NDA (early partnership talks)" */
  if (mxData().templates.some(x => x.name.toLowerCase() === t.name.toLowerCase())) {
    const why = (/\bfor\s+(.+?)(?:[,.;]|$)/i.exec(s.brief) || [])[1];
    t.name = why && why.split(/\s+/).length <= 5 ? `${t.name} (${why.trim()})` : `${t.name} (new)`;
  }
  t.activity.push({ who: USER.name, when: mxNow(), ev: 'create', what: start ? `drafted this in chat from ${start.name} v${mxTplVer(start)}` : 'drafted this in chat' });
  const sections = t.body.filter(b => b.h !== undefined).length;
  s.phase = 'working';
  tpnBot([
    { source: 'template', query: start ? `Started from ${start.name} v${mxTplVer(start)}` : `Drafted ${mxPlural(sections, 'section')}`, count: 'v1' },
    ...(s.pb ? [{ source: 'playbook', query: `Checked it against ${s.pb.name}`, count: 'in line' }] : []),
    { source: 'template', query: `Marked ${mxPlural(t.fields.length, 'field')} to fill in` },
  ], (m) => {
    mxData().templates.unshift(t); save();
    const a = tplArtifact(t);
    /* what was decided is written into the wording: "governing law (England and Wales) and confidentiality (three years)" */
    const fixed = pairs.filter(p => p.a && p.a.k !== 'field' && !['Start from', 'Who shares', 'Kind'].includes(p.q.short))
      .map(p => `${p.q.short.toLowerCase()} (${p.a.say || p.a.label})`);
    const list = fixed.length > 1 ? fixed.slice(0, -1).join(', ') + ' and ' + fixed.at(-1) : fixed[0];
    m.text = `Drafted **${t.name}**: ${mxPlural(sections, 'section')} and ${mxPlural(t.fields.length, 'field')}. `
      + (fixed.length ? `${tpnCap(list)} ${fixed.length === 1 ? 'is' : 'are'} written in; the rest are fields someone fills in.\n\n` : 'The blanks are fields someone fills in.\n\n')
      + 'It is a draft. Tell me what to change, or type straight into it, and publish it when it reads right.';
    m.artifact = a.id; m.suggest = tplSuggest(t);
    s.phase = 'done'; s.tpl = t.id; MX.flash = t.id;
    tpnRetitle(t.name);
    setTimeout(() => openArtifact(a), 120);
  });
}

/* ================================================================
   Placeholders, checked before they are made (20 Nov): after the questions, Clavia lists what it found written
   into the document, each with the placeholder it would become. Untick what stays as written, rename one, add
   one it missed; Apply builds the template from exactly that list. TPN_PH_REVIEW false: straight to the build.
================================================================ */
const TPN_PH_REVIEW = true;
const TPN_TICK = '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-6.5"/></svg>';
const tpnEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tpnTexts = (body) => body.map(b => b.p ?? b.h ?? '');
const tpnCount = (body, re) => tpnTexts(body).reduce((n, x) => n + (x.match(re) || []).length, 0);
/* periods written into the clauses that no blank covers: offered unticked, named by what they sit in */
const TPN_DUR_RE = /\b(?:\d+|one|two|three|four|five|six|seven|ten|twelve|fourteen|thirty|sixty|ninety)(?:\s*\(\d+\))?\s+(?:business\s+)?(?:days|months|years)\b/gi;
function tpnExtras(body) {
  const out = [];
  body.forEach((b, i) => {
    if (b.p == null) return;
    for (const mm of b.p.matchAll(TPN_DUR_RE)) {
      const before = b.p.slice(Math.max(0, mm.index - 44), mm.index), after = b.p.slice(mm.index + mm[0].length, mm.index + mm[0].length + 24);
      const label = /^’?s?’?\s*(?:prior\s+|written\s+)?notice/i.test(after) ? 'Notice period' : /cure/i.test(before + after) ? 'Cure period'
        : /renew|periods? of/i.test(before) ? 'Renewal period' : /invoice|pay/i.test(before) ? 'Payment period'
        : /disclos/i.test(before + after) ? 'Disclosure period' : /notify|breach/i.test(before + after) ? 'Breach notice period' : null;
      if (!label || out.some(x => x.label === label && x.value !== mm[0])) continue;
      let r = out.find(x => x.label === label);
      if (!r) out.push(r = { key: 'x_' + label.toLowerCase().replace(/\W+/g, '_'), label, ph: label, value: mm[0], at: [], n: 0, extra: true, on: false });
      if (!r.at.includes(i)) r.at.push(i);
      r.n += 1;
    }
  });
  return out.slice(0, 3);
}
/* every blank of the template, as the document has it: a filled-in value, or the blank its author marked */
function tpnMapRows(seed, it) {
  const rows = seed.fields.map(f => {
    const blank = !!it.marked?.has(f.key), party = f.key === 'counterparty' && it.party;
    /* a bare number reads as the text has it: "30" is "30 days" */
    const unit = /^\d+$/.test(f.hint || '') && (tpnTexts(seed.body).join(' ').match(new RegExp(`\\{\\{${f.key}\\}\\}(\\s+[a-z]+)`)) || [])[1] || '';
    return { key: f.key, label: f.label, ph: f.label, value: blank ? `[${f.label.toUpperCase()}]` : party || f.hint + unit, write: party || f.hint, blank,
      others: party ? it.others || [] : [], n: Math.max(1, tpnCount(seed.body, new RegExp(`\\{\\{${f.key}\\}\\}`, 'g'))), on: true };
  });
  return [...rows, ...tpnExtras(seed.body)];
}
/* the list, applied: unticked blanks are written in as the document has them, ticked finds become fields */
function tpnApply(seed, grp) {
  const body = structuredClone(seed.body), fields = [];
  const swap = (idx, from, to) => idx.forEach(i => { for (const k of ['h', 'p']) if (body[i][k] !== undefined) body[i][k] = body[i][k].split(from).join(to); });
  const every = body.map((_, i) => i);
  for (const r of grp.rows) {
    const f = seed.fields.find(x => x.key === r.key);
    if (f) {
      if (r.on) fields.push({ ...f, label: r.ph.trim() || f.label });
      else swap(every, `{{${f.key}}}`, r.write || f.hint);
    } else if (r.on) {
      const key = r.key, re = new RegExp(tpnEsc(r.value.trim()), 'gi');
      (r.at || every).forEach(i => { for (const k of ['h', 'p']) if (body[i][k] !== undefined) body[i][k] = body[i][k].replace(re, `{{${key}}}`); });
      fields.push({ key, label: r.ph.trim() || r.label, hint: r.value.trim() });
    }
  }
  return { fields, body, suggested: grp.rows.filter(r => r.on && !r.blank).map(r => r.key) };
}
const tpnOn = (grp) => grp.rows.filter(r => r.on).length;

function tpnMap(s, items, then) {
  s.map = { done: false, groups: items.map(it => { const seed = MX_SEED.templates.find(t => t.id === it.seed);
    return { id: it.id, name: it.name, seed, rows: tpnMapRows(seed, it), more: false, adding: null }; }) };
  s.mapThen = then;
  const all = s.map.groups.flatMap(g => g.rows), extra = all.filter(r => r.extra).length, blanks = all.filter(r => r.blank).length;
  const many = s.files.length > 1;
  tpnBot([{ source: 'template', query: `Found ${mxPlural(all.length - extra, 'detail')} to turn into placeholders`, count: extra ? `${extra} more you might want` : null }], (m) => {
    m.text = `Here is what I’d turn into placeholders, as each reads in ${many ? 'the documents' : 'the document'}`
      + (blanks && blanks < all.length - extra ? `: ${blanks} ${blanks === 1 ? 'is' : 'are'} already marked as blanks, the rest are written into the text.` : '.')
      + ' Untick any that should stay as written, rename a placeholder, or add one I missed.'
      + (extra ? ` The periods at the end are written into the clauses; tick them if they change from deal to deal.` : '');
    m.widget = () => tpnMapCard(s);
    s.phase = 'mapping';
    setTimeout(() => threadScroll?.scrollTo({ top: threadScroll.scrollHeight, behavior: 'smooth' }), 80);
  });
}
function tpnMapGo(typed) {
  const s = TPN.s; if (!s?.map || s.map.done) return;
  for (const g of s.map.groups) if (g.adding) tpnMapAdd(g, true);
  s.map.done = true; s.phase = 'working';
  document.querySelectorAll('.tpn-map').forEach(x => x.replaceWith(tpnMapCard(s)));
  const all = s.map.groups.flatMap(g => g.rows), on = all.filter(r => r.on).length, off = all.filter(r => !r.on && !r.extra).length;
  if (!typed) { say('user', `Placeholders: ${on} applied` + (off ? `, ${off} kept as written` : '')); paintThread(); }
  s.mapThen();
}
/* a detail you add: found in the text as you type it, or it can't be added */
const tpnFind = (seed, txt) => txt.trim().length < 2 ? 0 : tpnCount(seed.body, new RegExp(tpnEsc(txt.trim()), 'gi'));
function tpnMapAdd(g, quiet) {
  const a = g.adding; if (!a) return;
  const n = tpnFind(g.seed, a.value);
  if (n && a.ph.trim()) g.rows.push({ key: 'c_' + Date.now().toString(36) + g.rows.length, label: a.ph.trim(), ph: a.ph.trim(), value: a.value.trim(), n, on: true, custom: true });
  else if (!quiet) return false;
  g.adding = null; return true;
}
function tpnMapCard(s) {
  const map = s.map, done = map.done, many = map.groups.length > 1;
  const all = map.groups.flatMap(g => g.rows), on = all.filter(r => r.on).length;
  const paint = () => { const old = document.querySelector('.tpn-map'); if (old) old.replaceWith(tpnMapCard(s)); };
  const cb = (state, click, tip) => h('button', { class: 'tpn-cb', type: 'button', role: 'checkbox', 'aria-checked': state === 'mixed' ? 'mixed' : String(!!state), 'aria-label': tip, disabled: done || null,
    html: state === 'mixed' ? '<i></i>' : TPN_TICK, onclick: click });
  const row = (g, r) => {
    const ph = h('span', { class: 'tpn-map-ph-t', contenteditable: done ? null : 'plaintext-only', spellcheck: 'false',
      oninput: (e) => { r.ph = e.target.textContent; },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); } },
      onblur: (e) => { if (!r.ph.trim()) { r.ph = r.label; e.target.textContent = r.label; } } }, r.ph);
    return h('div', { class: 'tpn-map-r' + (r.on ? '' : ' is-off') },
      cb(r.on, () => { r.on = !r.on; paint(); }, r.on ? 'Keep as written' : 'Make a placeholder'),
      h('span', { class: 'tpn-map-v' },
        h('span', { class: 'tpn-map-vt' + (r.blank ? ' is-blank' : ''), title: r.value }, r.value),
        r.others?.length ? h('span', { class: 'tpn-map-more-n', 'data-tip': `Also ${listOf(r.others)}` }, `+${r.others.length}`) : null,
        r.n > 1 ? h('span', { class: 'tpn-map-n', 'data-tip': `Appears ${r.n} times` }, `${r.n}×`) : null),
      h('span', { class: 'tpn-map-ph', 'data-tip': done ? null : 'Rename' }, ph));
  };
  const group = (g) => {
    const lim = many ? 5 : 8, rows = g.more || g.rows.length <= lim + 1 ? g.rows : g.rows.slice(0, lim);
    const a = g.adding;
    let cnt;
    const addRow = a && h('div', { class: 'tpn-map-r is-new' },
      cb(true, null, 'New placeholder'),
      h('span', { class: 'tpn-map-v' },
        h('input', { class: 'tpn-map-in', placeholder: 'Text as it reads, e.g. 30 days', value: a.value, autofocus: true,
          oninput: (e) => { a.value = e.target.value; const n = tpnFind(g.seed, a.value); cnt.textContent = !a.value.trim() ? '' : n ? `${n}×` : 'Not in the document'; cnt.classList.toggle('is-miss', !n); },
          onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.closest('.tpn-map-r').querySelector('.tpn-map-in-ph').focus(); } if (e.key === 'Escape') { g.adding = null; paint(); } } }),
        cnt = h('span', { class: 'tpn-map-n' })),
      h('span', { class: 'tpn-map-ph is-new' }, h('input', { class: 'tpn-map-in tpn-map-in-ph', placeholder: 'Placeholder', value: a.ph,
        oninput: (e) => { a.ph = e.target.value; },
        onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); if (tpnMapAdd(g) !== false) paint(); } if (e.key === 'Escape') { g.adding = null; paint(); } } })));
    return [
      many ? h('div', { class: 'tpn-map-g' }, h('b', {}, g.name), h('span', {}, `${tpnOn(g)} of ${g.rows.length}`)) : null,
      ...rows.map(r => row(g, r)),
      rows.length < g.rows.length ? h('button', { class: 'tpn-map-r tpn-map-act', type: 'button', onclick: () => { g.more = true; paint(); } },
        h('span'), h('span', {}, `Show ${g.rows.length - rows.length} more`)) : null,
      addRow || null,
      done || a ? null : h('button', { class: 'tpn-map-r tpn-map-act', type: 'button', onclick: () => { map.groups.forEach(x => x.adding = null); g.adding = { value: '', ph: '' }; g.more = true; paint(); requestAnimationFrame(() => document.querySelector('.tpn-map .is-new .tpn-map-in')?.focus()); } },
        h('span', { class: 'tpn-map-plus', html: TPN_IC('<path d="M12 5v14M5 12h14"/>', 14, 1.8) }), h('span', {}, 'Add a placeholder')),
    ];
  };
  /* applied, it folds to one line (20 Nov, "taking up ton of space"): what was applied, open it to see the list */
  const kept = all.filter(r => !r.on && !r.extra).length;
  const sum = done && h('button', { class: 'tpn-map-r tpn-map-sum', type: 'button', 'aria-expanded': String(!!map.open), onclick: () => { map.open = !map.open; paint(); } },
    h('span', { class: 'tpn-map-sum-t' }, h('b', {}, `Applied ${mxPlural(on, 'placeholder')}`), kept ? h('span', {}, ` · ${kept} kept as written`) : null),
    h('span', { class: 'tpn-map-chev', html: TPN_IC('<path d="m6 9 6 6 6-6"/>', 15, 1.8) }));
  if (done && !map.open) return h('div', { class: 'tpn-map is-done is-folded' }, sum);
  return h('div', { class: 'tpn-map' + (done ? ' is-done' : '') },
    sum || null,
    h('div', { class: 'tpn-map-r tpn-map-hd' },
      cb(on === all.length ? true : on ? 'mixed' : false, () => { const to = on !== all.length; all.forEach(r => r.on = to); paint(); }, 'Select all'),
      h('span', {}, 'In the document'), h('span', {}, 'Placeholder')),
    ...map.groups.flatMap(group),
    done ? null : h('div', { class: 'tpn-map-ft' },
      h('button', { class: 'btn btn--primary', type: 'button', disabled: !on || null, onclick: () => tpnMapGo() }, on ? `Apply ${on} Placeholder${on === 1 ? '' : 's'}` : 'Apply')));
}

/* ================================================================
   Extract from signed contracts
================================================================ */
function tpnExtract(files, said = '') {
  const id = 'tpn-' + Date.now().toString(36) + (++TPN.n);
  const s = TPN.s = { id, mode: 'signed', phase: 'working', files, said };
  mxClose('templates');
  openSession({ id, label: files.length === 1 ? 'Template from a signed contract' : 'Templates from signed contracts', people: [{ name: USER.name, online: true, owner: true }],
    messages: [{ role: 'user', text: said || (files.length === 1 ? 'Build a template from this signed contract.' : `Build templates from these ${files.length} signed contracts.`), files: files.map(f => ({ name: f.name })) }] });
  /* what the note already settles is not asked again */
  const pre = { wording: /\b(most recent|latest|newest)\b/i.test(said) ? 'recent' : /\bplaybook\b/i.test(said) ? 'playbook' : /\bmost of them|majority\b/i.test(said) ? 'most' : null };
  /* sorted by kind: one template from each */
  const groups = [];
  for (const f of files) { let g = groups.find(x => x.kind === f.kind); if (!g) groups.push(g = { seed: f.seed, kind: f.kind, tname: f.tname, files: [] }); g.files.push(f); }
  s.groups = groups;
  const theirs = files.filter(f => f.theirs);
  const kept = groups.map(g => mxData().templates.find(t => mxTplType(t) === g.kind && t.status !== 'archived')).filter(Boolean);
  const plural = (k) => k.replace(/Addendum$/, 'Addenda').replace(/(Agreement|Form|Notice|Letter)$/, '$1s').replace(/(Notice of .+)$/, 'Notices');
  const label = (g) => `${g.files.length} ${g.files.length === 1 ? g.kind : plural(g.kind)}`;
  setTimeout(() => tpnBot([
    ...(said ? [{ source: 'think', query: 'Read your note', count: pre.wording ? 'wording settled' : null }] : []),
    { source: 'contracts', query: `Read ${mxPlural(files.length, 'signed contract')}`, rows: files.map(f => ({ title: f.name, meta: f.party })), ms: 900 },
    ...(groups.length > 1 || files.length > 1 ? [{ source: 'think', query: `Sorted them into ${mxPlural(groups.length, 'kind')}`, rows: groups.map(g => ({ title: g.kind, meta: mxPlural(g.files.length, 'contract') })) }] : []),
    ...(groups.some(g => g.files.length > 1) ? [{ source: 'think', query: 'Compared the wording within each kind', count: 'differences found' }] : []),
  ], (m) => {
    const qs = [];
    if (groups.some(g => g.files.length > 1) && !pre.wording) qs.push({ title: 'Where the signed versions differ, which wording should each template keep?', short: 'Wording',
      options: [{ k: 'most', label: 'What most of them agreed', rec: true }, { k: 'recent', label: 'The most recently signed' }, { k: 'playbook', label: 'Our playbook position, where we have one' }] });
    if (theirs.length && theirs.length < files.length) qs.push({ title: `${theirs.length === 1 ? 'One is' : mxPlural(theirs.length, 'contract') + ' are'} on the other side’s paper. Use ${theirs.length === 1 ? 'it' : 'them'} too?`, short: 'Their paper', must: true, other: false,
      options: [{ k: 'out', label: theirs.length === 1 ? 'Leave it out' : 'Leave them out', rec: true }, { k: 'in', label: theirs.length === 1 ? 'Use it as well' : 'Use them as well' }] });
    if (kept.length) qs.push({ title: `You already keep ${listOf(kept.map(t => t.name))}. What should these become?`, short: 'Existing', must: true, other: false,
      options: [{ k: 'new', label: 'New templates, alongside them', rec: true }, { k: 'version', label: 'New versions of the ones we keep' }] });
    if (qs.length < 3 && !TPN_PH_REVIEW) qs.push({ title: 'What becomes a field?', short: 'Fields', options: [{ k: 'all', label: 'Names, dates, amounts and addresses', rec: true }, { k: 'some', label: 'Only names and dates' }] });
    const many = groups.length > 1;
    m.text = files.length === 1
      ? `${files[0].name.replace(/\.[a-z0-9]+$/i, '')} is a ${files[0].kind.toLowerCase()} with ${files[0].party}. I will turn its names, dates and amounts into fields.`
      : `${mxPlural(files.length, 'contract')}, ${many ? `${groups.length} kinds: ` + groups.map(label).join(', ') + '. One template from each kind.' : `all ${plural(groups[0].kind)}. One template from them.`}`;
    if (theirs.length && theirs.length === files.length) m.text += ` They are all on the other side’s paper, so the templates will start from their wording.`;
    const preset = pre.wording ? [{ q: { short: 'Wording' }, a: { k: pre.wording } }] : [];
    const next = (pairs) => TPN_PH_REVIEW ? tpnMapSigned(pairs) : tpnBuild(pairs);
    if (!qs.length) return setTimeout(() => next(preset), 200);
    tpnAsk(s, qs.slice(0, 3), (ans) => next([...preset, ...qs.slice(0, 3).map((q, i) => ({ q, a: ans[i] }))]), TPN_PH_REVIEW ? 'Next' : many ? `Build ${groups.length} Templates` : 'Build It');
  }), 250);
}

/* the answers settle which templates get made; their placeholders are checked before any is built */
function tpnMapSigned(pairs) {
  const s = TPN.s;
  const get = (short) => pairs.find(p => p.q.short === short)?.a?.k || null;
  const items = s.groups.map(g => ({ g, use: g.files.filter(f => !(get('Their paper') === 'out' && f.theirs)) }))
    .filter(({ g, use }) => use.length && !(get('Existing') === 'version' && mxData().templates.find(t => mxTplType(t) === g.kind && t.status !== 'archived')))
    .map(({ g, use }) => ({ id: g.kind, seed: g.seed, name: g.tname || MX_SEED.templates.find(t => t.id === g.seed).name.replace(/\s+[—–-]\s+short form$/i, ''), party: use[0].party, others: use.slice(1).map(f => f.party) }));
  if (!items.length) return tpnBuild(pairs);
  tpnMap(s, items, () => tpnBuild(pairs));
}

function tpnBuild(pairs) {
  const s = TPN.s;
  const get = (short) => pairs.find(p => p.q.short === short)?.a?.k || null;
  const leaveTheirs = get('Their paper') === 'out';
  const asVersion = get('Existing') === 'version';
  const wording = get('Wording') || 'most';
  const groups = s.groups.map(g => ({ ...g, use: g.files.filter(f => !(leaveTheirs && f.theirs)) })).filter(g => g.use.length);
  if (!groups.length) {
    s.phase = 'asking';
    return tpnBot([{ source: 'think', query: 'Left out the contracts on their paper' }], (m) => {
      m.text = 'That leaves nothing to build from: every contract here is on the other side’s paper.';
      tpnAsk(s, [{ title: 'Use them after all?', short: 'Their paper', must: true, other: false, options: [{ k: 'in', label: 'Use them as well' }, { k: 'stop', label: 'Stop here' }] }],
        (ans) => ans[0]?.k === 'in' ? tpnBuild([{ q: { short: 'Their paper' }, a: { k: 'in' } }, ...pairs.filter(p => p.q.short !== 'Their paper')]) : (s.phase = 'done', tpnSay('Stopped. Nothing was created.')));
    });
  }
  const made = [];
  const grpOf = (g) => s.map?.groups.find(x => x.id === g.kind);
  const steps = groups.map(g => ({ source: 'template', query: `Built ${g.tname || MX_SEED.templates.find(t => t.id === g.seed).name} from ${mxPlural(g.use.length, 'contract')}`, count: `${grpOf(g) ? tpnOn(grpOf(g)) : MX_SEED.templates.find(t => t.id === g.seed).fields.length - (get('Fields') === 'some' ? 2 : 0)} fields`, ms: 900 }));
  tpnBot(steps, (m) => {
    for (const g of groups) {
      const seed = MX_SEED.templates.find(t => t.id === g.seed);
      const kept = asVersion && mxData().templates.find(t => mxTplType(t) === g.kind && t.status !== 'archived');
      const from = `${mxPlural(g.use.length, 'signed contract')} (${g.use.map(f => f.party).join(', ')})`;
      if (kept) {
        tplEnsureVersions(kept);
        tplBump(kept, { name: `From ${mxPlural(g.use.length, 'signed contract')}` }, () => {});
        tplLog(kept, { ev: 'version', what: `saved v${mxTplVer(kept)} from ${from}`, v: mxTplVer(kept) });
        made.push({ t: kept, g, version: true }); continue;
      }
      let fields = structuredClone(seed.fields), body;
      if (grpOf(g)) ({ fields, body } = tpnApply(seed, grpOf(g)));
      else {
        if (get('Fields') === 'some') fields = fields.filter(f => /party|date|name|signatory/i.test(f.key + f.label));
        const keep = new Set(fields.map(f => f.key));
        body = structuredClone(seed.body);
        /* a detail that is no longer a field is written in as the signed contracts have it */
        for (const f of seed.fields) if (!keep.has(f.key)) for (const b of body) for (const k of ['h', 'p']) if (b[k] !== undefined) b[k] = b[k].split(`{{${f.key}}}`).join(f.hint || f.label);
      }
      const t = { id: pbUid('tpl'), status: 'draft', owner: USER.name, updated: mxNow(), used: 0, version: 1, language: mxTplLang(seed),
        name: g.tname || seed.name.replace(/\s+[—–-]\s+short form$/i, ''), kind: g.kind, description: seed.description, fields, body, suggested: fields.map(f => f.key), activity: [],
        props: { jurisdiction: tplProp(seed, 'jurisdiction') } };
      t.activity.push({ who: USER.name, when: mxNow(), ev: 'create', what: `built this from ${from}` });
      t.activity.push({ who: 'Clavia', when: mxNow(), ev: 'field', what: wording === 'most' ? 'kept the wording most of them agreed' : wording === 'recent' ? 'kept the wording of the most recent' : 'kept the playbook position where they differed' });
      /* a name already taken gets the counterparty-neutral "(from signed)" */
      if (mxData().templates.some(x => x.name === t.name)) t.name = `${t.name} (as signed)`;
      mxData().templates.unshift(t);
      made.push({ t, g });
    }
    save();
    const dropped = s.files.length - groups.reduce((n, g) => n + g.use.length, 0);
    m.text = (made.length === 1 ? `Built **${made[0].t.name}**` : `Built ${mxPlural(made.length, 'template')}`)
      + (made.some(x => x.version) ? ' (as new versions where you keep one already)' : ' as drafts')
      + `. Where the signed versions differed, I kept ${wording === 'most' ? 'what most of them agreed' : wording === 'recent' ? 'the most recent wording' : 'our playbook position'}.`
      + (dropped ? ` ${mxPlural(dropped, 'contract')} on the other side’s paper ${dropped === 1 ? 'was' : 'were'} left out.` : '')
      + '\n\nThe fields are marked as suggestions until you keep them. Open one beside this chat to check it, or ask me to change it.';
    m.artifact = tplArtifact(made[0].t).id;
    s.phase = 'done'; s.tpl = made[0].t.id; MX.flash = made.map(x => x.t.id);
    tpnRetitle(made.length === 1 ? made[0].t.name : 'Templates from signed contracts');
    /* the others, each its own card under the first */
    setTimeout(() => {
      for (const x of made.slice(1)) tpnSay(`**${x.t.name}**, from ${mxPlural(x.g.use.length, 'contract')}${x.version ? `, saved as v${mxTplVer(x.t)}` : ''}.`, { artifact: tplArtifact(x.t).id });
      openArtifact(tplArtifact(made[0].t));
    }, 200);
  });
}

/* the question card goes again whenever the thread's dock is drawn again */
new MutationObserver(() => { if (TPN.s?.phase === 'asking' && !document.querySelector('.tpn-q') && document.querySelector('.thread-dock .askwrap .ask')) tpnPaintQ(); })
  .observe(document.getElementById('view') || document.body, { childList: true, subtree: false });

/* drag Word files onto the Templates list and the upload dialog opens to take them */
addEventListener('dragenter', (e) => {
  if (!TPN_FLOWS || state.view !== 'templates' || !e.dataTransfer?.types?.includes('Files')) return;
  if (document.querySelector('.pb-dim') || document.getElementById('main')?.dataset.artifact === 'open') return;
  tpnDrop('upload');
});
