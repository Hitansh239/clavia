/* ==================================================================
   Redline in chat (30 Nov)
   For counsel doing an ad hoc review: drop a contract into New Chat and ask
   for it to be redlined against the playbook.

   The chat    Clavia reads the document, finds the playbook it belongs to and
               compares them, then asks up to three questions that come out of
               that comparison: the worst clause outside the playbook, in their
               words, with our starting position and fallback as the answers;
               clauses the playbook needs that their draft leaves out; and how
               far to go on the rest. A file it cannot place gets "which
               playbook?" first. The question card is the one New Template uses.
   The redline One artifact, kind 'redline': the document with our changes as
               tracked changes, and beside it the playbook pane the Contracts
               page uses (review.js), so each clause can still be switched,
               edited or commented on. The chat can change a clause too.

   Scripted for the demo: a file's kind comes from its name (CRL_KINDS) and its
   text from the saved review of that kind (reviews-data.js). Nothing is read
   from the file itself. demo-files/ holds the five contracts it knows.
================================================================== */

const CRL = { n: 0, s: {} };
/* a file's kind, from its name: the saved review it is read as */
const CRL_KINDS = [
  [/\bnda\b|non[- ]?disclosure|confidentiality agreement/i, 'birch-nda'],
  [/\bdpa\b|data processing|processing addendum/i, 'harbor-dpa'],
  [/\bsow\b|statement of work|implementation|professional services/i, 'acme-sow'],
  [/supplier|vendor|purchas|procurement|logistics|freight/i, 'kestrel'],
  [/\bmsa\b|master (services|subscription)|saas|subscription/i, 'acme-msa'],
];
/* what each saved review is, said the way counsel would */
const CRL_META = {
  'acme-msa':   { what: 'redline of our MSA', paper: 'ours', side: 'the provider' },
  'acme-sow':   { what: 'redline of our implementation SOW', paper: 'ours', side: 'the provider' },
  'birch-nda':  { what: 'mutual NDA', paper: 'theirs', side: null },
  'kestrel':    { what: 'supplier agreement', paper: 'theirs', side: 'the buyer' },
  'harbor-dpa': { what: 'redline of our DPA', paper: 'ours', side: 'the processor' },
};
const CRL_ASK = /redline|red-line|mark ?up|review|check|against|playbook|negotiat|turn (it|this)|comment|go through|look at|what do you think/i;
const crlPoss = (n) => /s$/i.test(n) ? n + '’' : n + '’s';
const crlLower = (t) => t ? t[0].toLowerCase() + t.slice(1) : t;
const crlBare = (h) => String(h || '').replace(/^\d+\.\s*/, '');
const crlList = (xs) => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1) : xs[0] || '';
const crlOr = (xs) => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' or ' + xs.at(-1) : xs[0] || '';
const crlClip = (t, n = 150) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t; };

/* the other side, from the file name: "Kestrel Freight – Supplier Agreement.docx" → Kestrel Freight */
function crlParty(file) {
  const base = file.replace(/\.\w+$/, '').split(/\s+[–—-]\s+|_/)[0].replace(/\b(redline|draft|v\d+|final|clean|signed|their paper)\b/gi, '').trim();
  if (!base || CRL_KINDS.some(([re]) => re.test(base)) || /^(the|our|a)\b/i.test(base)) return null;
  return base;
}

/* ── in: a file in the New Chat box, or in a chat ── */
function crlFromComposer(text, pills, inThread) {
  const files = (pills || []).filter(p => p.kind === 'file').map(p => p.label);
  if (!files.length) return false;
  const words = String(text || '').trim();
  /* a file with some other ask is an ordinary message, with the file on it */
  if (words && !CRL_ASK.test(words)) {
    if (inThread) { say('user', words, { files: files.map(name => ({ name })) }); paintThread(); answer(words); return true; }
    startThread(words);
    const m = thread.messages.find(x => x.role === 'user'); if (m) { m.files = files.map(name => ({ name })); paintThread(); }
    return true;
  }
  const file = files.find(f => CRL_KINDS.some(([re]) => re.test(f))) || files[0];
  const said = words || 'Redline this against our playbook.';
  if (inThread && thread) {
    say('user', said, { files: files.map(name => ({ name })) }); paintThread();
  } else {
    const id = 'crl-' + Date.now().toString(36) + (++CRL.n);
    thread = { id, title: 'Redline · ' + file.replace(/\.\w+$/, ''), messages: [], live: true };
    LIVE[id] = thread;
    HISTORY.unshift({ id, label: thread.title, meta: 'now' });
    say('user', said, { files: files.map(name => ({ name })) });
    mountNav(); mountFolds(); go('thread');
  }
  const s = CRL.s[thread.id] = { id: thread.id, file, files, said, phase: 'working' };
  setTimeout(() => crlRead(s), 250);
  return true;
}

/* ── read it, find the playbook, compare, then ask ── */
function crlRead(s, kindKey) {
  const key = kindKey || (CRL_KINDS.find(([re]) => re.test(s.file)) || [])[1];
  if (!key) {
    /* nothing in the name says what it is: ask which playbook, then carry on */
    return tpnBot([{ source: 'contracts', query: `Read ${s.file}` }, { source: 'think', query: 'Could not tell which kind of contract it is' }], (m) => {
      m.text = `I can’t tell from **${s.file}** which playbook it falls under.`;
      const opts = CRL_KINDS.map(([, k]) => JV_REVIEWS[k]?.playbook).filter(Boolean)
        .filter((p, i, all) => all.findIndex(x => x.id === p.id) === i)
        .map(p => ({ k: p.id, label: p.name, review: CRL_KINDS.find(([, k]) => JV_REVIEWS[k]?.playbook.id === p.id)[1] }));
      crlAsk(s, [{ title: 'Which playbook should I check it against?', short: 'Playbook', must: true, other: false, options: opts }],
        (ans) => crlRead(s, ans[0]?.review || opts[0].review), 'Next');
    });
  }
  const base = JV_REVIEWS[key], meta = CRL_META[key] || {};
  s.key = key; s.meta = meta;
  s.party = crlParty(s.file) || (key === 'kestrel' ? 'Kestrel Freight' : key === 'birch-nda' ? 'Birch Labs' : key === 'harbor-dpa' ? 'Harbor Retail' : 'Acme');
  /* this chat's own copy of the review: what is applied here stays here */
  const rid = 'crl:' + s.id;
  const a = JV_REVIEWS[rid] = JSON.parse(JSON.stringify(base));
  a.id = rid; a.name = s.file.replace(/\.\w+$/, '');
  if (typeof RP_REVIEW !== 'undefined' && RP_REVIEW[key]) RP_REVIEW[rid] = RP_REVIEW[key];
  if (typeof JV_REVIEW_EXTRA !== 'undefined' && JV_REVIEW_EXTRA[key]) JV_REVIEW_EXTRA[rid] = JV_REVIEW_EXTRA[key];
  s.rid = rid;
  const pb = pbList().find(p => p.id === a.playbook.id);
  const k = a.counts || {};
  const u = k.unacceptable || 0, f = k.fallback || 0, miss = a.missing.length, none = a.clauses.filter(c => c.status === 'none').length;
  const steps = [
    { source: 'contracts', query: `Read ${s.file}`, count: mxPlural(a.clauses.length, 'clause') },
    { source: 'think', query: meta.paper === 'ours' ? `${crlPoss(s.party)} changes to our draft` : `${crlPoss(s.party)} paper${meta.side ? `, with us as ${meta.side}` : ''}` },
    { source: 'playbook', query: pb ? pb.name : a.playbook.name, count: pb ? `v${pb.versions?.length || 1}` : 'matched' },
    { source: 'think', query: 'Compared each clause with the playbook', count: `${u} outside it` },
  ];
  s.phase = 'working';
  tpnBot(steps, (m) => {
    const said = [u && `${mxPlural(u, 'clause')} ${u === 1 ? 'is' : 'are'} outside it`, f && `${f} ${f === 1 ? 'sits' : 'sit'} within a fallback`,
      miss && `${miss === 1 ? 'one clause' : mxPlural(miss, 'clause')} it requires ${miss === 1 ? 'is' : 'are'} missing`, none && `${none} ${none === 1 ? 'is' : 'are'} not covered by it`].filter(Boolean);
    const qs = crlQuestions(a, s);
    m.text = `This is ${crlPoss(s.party)} ${meta.what}${meta.paper === 'theirs' && meta.side ? `, on their paper, with us as ${meta.side}` : meta.paper === 'theirs' ? ', on their paper' : ''}. `
      + `Against the ${a.playbook.name} playbook, ${crlList(said)}.`
      + (qs.length ? `\n\n${qs.length === 1 ? 'One question' : qs.length === 2 ? 'Two questions' : 'Three questions'} before I redline it.` : '');
    if (!qs.length) return setTimeout(() => crlBuild(s, []), 300);
    crlAsk(s, qs, (ans) => crlBuild(s, ans.map((x, i) => ({ q: qs[i], a: x }))), 'Redline It');
  });
}

/* the questions this document raises against this playbook, three at most */
function crlQuestions(a, s) {
  const out = [];
  const bad = a.clauses.filter(c => c.status === 'unacceptable' && c.suggestions?.length)
    .sort((x, y) => (y.position?.red_flag || 0) - (x.position?.red_flag || 0));
  const clauseQ = (c) => {
    const by = (key) => c.suggestions.find(o => o.key === key);
    const opts = [];
    if (by('preferred')) opts.push({ k: 'preferred', label: 'Our starting position', say: 'starting position', sub: crlClip(by('preferred').text, 120), rec: true });
    if (by('fallback')) opts.push({ k: 'fallback', label: 'Our fallback', say: 'fallback', sub: crlClip(by('fallback').text, 120) });
    if (by('original')) opts.push({ k: 'original', label: 'Our original wording', say: 'our original wording', sub: crlClip(by('original').text, 120) });
    opts.push({ k: 'flag', label: 'Leave their wording, and flag it', say: 'left as theirs, flagged' });
    return { kind: 'clause', n: c.n, title: `${crlBare(c.heading)} is outside the playbook. What should the redline say?`, short: crlBare(c.heading),
      quote: `“${crlClip(c.their_text || c.text, 220)}”`, options: opts.slice(0, 4) };
  };
  if (bad[0]) out.push(clauseQ(bad[0]));
  if (a.missing.length) {
    const names = a.missing.map(m => crlBare(m.heading || m.topic));
    out.push({ kind: 'missing', other: false, title: names.length > 1 ? `Their draft is missing ${mxPlural(names.length, 'clause')} the playbook requires. Add ours?` : `Their draft has no ${names[0]} clause. Add ours?`,
      short: names.length > 1 ? 'Missing clauses' : names[0],
      quote: names.length > 1 ? names.join('; ') : `The playbook asks for: ${crlLower(a.missing[0].why || a.missing[0].need || '')}`,
      options: [{ k: 'preferred', label: names.length > 1 ? 'Add them in our starting wording' : 'Add it in our starting wording', say: 'added, starting wording', rec: true },
        { k: 'fallback', label: names.length > 1 ? 'Add them in our fallback wording' : 'Add it in our fallback wording', say: 'added, fallback wording' },
        { k: 'flag', label: 'Leave them out, and flag it', say: 'left out, flagged' }] });
  } else if (bad[1] && bad.length === 2) out.push(clauseQ(bad[1]));
  const rest = bad.slice(out.filter(q => q.kind === 'clause').length);
  if (rest.length) out.push({ kind: 'rest', other: false, ns: rest.map(c => c.n), title: rest.length === 1 ? `${crlBare(rest[0].heading)} is outside the playbook too. How far should the redline go?` : `${rest.length} more clauses are outside the playbook. How far should the redline go?`,
    short: rest.length === 1 ? crlBare(rest[0].heading) : 'The rest', quote: crlList(rest.map(c => crlBare(c.heading))),
    options: [{ k: 'preferred', label: 'Our starting position on each', say: 'starting position', rec: true },
      { k: 'fallback', label: 'Our fallback, where the playbook has one', say: 'fallback' },
      { k: 'flag', label: 'Leave them as they are, and flag each one', say: 'flagged' }] });
  return out.slice(0, 3);
}

/* the house question card (template-new.js), docked above this chat's box */
function crlAsk(s, qs, after, go) {
  TPN.s = s;
  tpnAsk(s, qs, after, go);
}

/* ── the answers, written into the document as tracked changes ── */
function crlBuild(s, pairs) {
  const a = JV_REVIEWS[s.rid];
  const applied = {}, notes = {};
  const opt = (c, key) => c.suggestions.find(o => o.key === key) || (key === 'fallback' ? c.suggestions.find(o => o.key === 'preferred') : null);
  const flag = (n, text) => { (notes[n] ||= []).push({ id: Math.random().toString(36).slice(2, 9), text, internal: true, by: USER.name, when: mxNow() }); };
  const pick = (p) => p.a ? p.a : p.q.options.find(o => o.rec) || p.q.options[0];   // skipped: the recommended answer
  const lines = [], flagged = [];
  for (const p of pairs) {
    const ans = pick(p), q = p.q;
    if (q.kind === 'clause') {
      const c = a.clauses.find(x => x.n === q.n);
      if (ans.k === 'other') {
        /* their own words for the clause */
        const o = { key: 'custom', label: 'Your wording', text: ans.label, summary: '', segments: [['del', c.text], ['ins', ans.label]] };
        c.suggestions.push(o); applied[c.n] = o.text; lines.push(`**${q.short}:** your wording.`);
      } else if (ans.k === 'flag') { flag(c.n, 'Left as they wrote it, to discuss.'); flagged.push(q.short); }
      else { const o = opt(c, ans.k); if (o) { applied[c.n] = o.text; lines.push(`**${q.short}:** ${ans.k === 'preferred' ? 'our starting position' : ans.k === 'fallback' ? 'our fallback' : 'our original wording back'}.`); } }
    } else if (q.kind === 'missing') {
      if (ans.k === 'flag') { flagged.push(q.short); }
      else {
        for (const m of a.missing) { const o = opt(m, ans.k); if (o) applied[m.n] = o.text; }
        lines.push(`**Added:** ${a.missing.map(m => crlBare(m.heading || m.topic)).join('; ')}, in our ${ans.k === 'fallback' ? 'fallback' : 'starting'} wording.`);
      }
    } else if (q.kind === 'rest') {
      const cs = q.ns.map(n => a.clauses.find(x => x.n === n));
      if (ans.k === 'flag') { for (const c of cs) flag(c.n, 'Left as they wrote it, to discuss.'); flagged.push(...cs.map(c => crlBare(c.heading))); }
      else {
        for (const c of cs) { const o = opt(c, ans.k); if (o) applied[c.n] = o.text; }
        lines.push(`**${q.short === 'The rest' ? crlList(cs.map(c => crlBare(c.heading))) : q.short}:** our ${ans.k === 'fallback' ? 'fallback where there is one' : 'starting position'}.`);
      }
    }
  }
  const none = a.clauses.filter(c => c.status === 'none').map(c => crlBare(c.heading));
  if (flagged.length) lines.push(`**Flagged for you:** ${crlList(flagged)}, as they wrote ${flagged.length === 1 ? 'it' : 'them'}.`);
  if (none.length) lines.push(`**Not in the playbook:** ${crlList(none)}. Worth a read before it goes.`);
  const changes = Object.keys(applied).length;
  s.work = { applied, mode: {}, notes, edits: {} };
  s.phase = 'working';
  tpnBot([
    { source: 'playbook', query: `Applied the ${a.playbook.name} positions`, count: mxPlural(changes, 'change') },
    { source: 'edit', query: 'Wrote each change as a tracked change', count: 'v1' },
    ...(flagged.length ? [{ source: 'think', query: `Flagged ${mxPlural(flagged.length, 'clause')} to discuss` }] : []),
  ], (m) => {
    const art = crlArtifact(s);
    m.text = `Redlined **${a.name}** against the ${a.playbook.name} playbook: ${mxPlural(changes, 'change')}, each a tracked change.\n\n`
      + lines.map(l => '- ' + l).join('\n')
      + '\n\nChange any clause in the pane beside it, or tell me here.';
    m.artifact = art.id;
    m.suggest = null;
    s.phase = 'done'; if (TPN.s === s) TPN.s = null;
    if (thread?.id === s.id) { thread.title = 'Redline · ' + a.name; }
    setTimeout(() => openArtifact(art), 120);
  });
}

/* ── the artifact: the redline and the playbook pane, one document ── */
function crlArtifact(s) {
  const id = 'redline-' + s.id;
  if (ARTIFACTS[id]) return ARTIFACTS[id];
  const req = { id: s.party, title: JV_REVIEWS[s.rid].name, review: s.rid, embed: true, activity: [], counterparty: s.party, requester: USER.name,
    get work() { return s.work; }, set work(w) { s.work = w; } };
  const a = ARTIFACTS[id] = { id, kind: 'redline', ext: 'docx', req, chat: s.id,
    get name() { return JV_REVIEWS[s.rid].name; }, set name(v) { JV_REVIEWS[s.rid].name = v; req.title = v; } };
  return a;
}
function crlRender(a) {
  const body = reviewPage(a.req);
  body.classList.add('crl-embed');
  return { body };
}
if (typeof RENDER !== 'undefined') RENDER.redline = crlRender;
if (typeof NOUN !== 'undefined') NOUN.redline = 'redline';
if (typeof EXPORT !== 'undefined') EXPORT.redline = EXPORT.doc;
if (typeof KIND_ART !== 'undefined') KIND_ART.redline = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTIiIGhlaWdodD0iNTIiIHZpZXdCb3g9IjAgMCA1MiA1MiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTAgNS45MDkxQzAgMi42NDU2IDIuOTE4MzIgMCA2LjUxODI2IDBIMzEuNDk2NUw1MS4yMzYzIDE3LjAzNUM1MS43MjUzIDE3LjQ3ODIgNTIgMTguMDc5NCA1MiAxOC43MDYzVjQ2LjA5MDlDNTIgNDkuMzU0NCA0OS4wODE3IDUyIDQ1LjQ4MTcgNTJINi41MTgyNkMyLjkxODMzIDUyIDAgNDkuMzU0NCAwIDQ2LjA5MDlWNS45MDkxWiIgZmlsbD0idXJsKCNwYWludDBfcmFkaWFsXzczMDI2XzM1NDc5KSIvPgo8cGF0aCBkPSJNMzEuNDkyMiAxMi42NDQxVjAuMDEwMjUzOUw1MC43NzMxIDE2LjY3NzdIMzUuOTQxNkMzMy40ODQzIDE2LjY3NzcgMzEuNDkyMiAxNC44NzE4IDMxLjQ5MjIgMTIuNjQ0MVoiIGZpbGw9InVybCgjcGFpbnQxX2xpbmVhcl83MzAyNl8zNTQ3OSkiLz4KPHBhdGggZD0iTTcgMjJDNyAyMC44OTU0IDcuODk1NDMgMjAgOSAyMEgzMUMzMi4xMDQ2IDIwIDMzIDIwLjg5NTQgMzMgMjJWMjguNjY2N0g3VjIyWiIgZmlsbD0iI0MwRUVGMiIvPgo8cmVjdCB3aWR0aD0iMjYiIGhlaWdodD0iOC42NjY2NyIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNyAyOC42NjY3KSIgZmlsbD0iIzJFNkZGMSIvPgo8cGF0aCBkPSJNNyAzNy4zMzMzSDMzVjQ0QzMzIDQ1LjEwNDUgMzIuMTA0NiA0NiAzMSA0Nkg5QzcuODk1NDMgNDYgNyA0NS4xMDQ1IDcgNDRWMzcuMzMzM1oiIGZpbGw9IiMxNThERUYiLz4KPGRlZnM+CjxyYWRpYWxHcmFkaWVudCBpZD0icGFpbnQwX3JhZGlhbF83MzAyNl8zNTQ3OSIgY3g9IjAiIGN5PSIwIiByPSIxIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgZ3JhZGllbnRUcmFuc2Zvcm09InRyYW5zbGF0ZSg0NCA1MC40NzA2KSBzY2FsZSg1MiAzOS43NjQ3KSI+CjxzdG9wIHN0b3AtY29sb3I9IiMwRTUzREQiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDkyMDkwIi8+CjwvcmFkaWFsR3JhZGllbnQ+CjxsaW5lYXJHcmFkaWVudCBpZD0icGFpbnQxX2xpbmVhcl83MzAyNl8zNTQ3OSIgeDE9IjUxLjkxNTciIHkxPSIxNi42Nzc3IiB4Mj0iMzQuNTQzNyIgeTI9Ii0xLjkyOTU1IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+CjxzdG9wIHN0b3AtY29sb3I9IiNFMkY5RkQiLz4KPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjOUZFQUY5Ii8+CjwvbGluZWFyR3JhZGllbnQ+CjwvZGVmcz4KPC9zdmc+Cg==';
if (typeof KIND_LABEL !== 'undefined') KIND_LABEL.redline = 'Redline';

/* ── typed into a redline chat: answers a question that is up, or changes a clause ── */
function crlAnswer(prompt) {
  const s = thread && CRL.s[thread.id];
  if (!s) return false;
  if (s.phase === 'asking') { TPN.s = s; return tpnTurn(prompt); }
  if (s.phase === 'working') { tpnSay('One moment: I am still working on the last step.'); return true; }
  const art = ARTIFACTS['redline-' + s.id];
  if (!art) return false;
  return crlTurn(art, s, prompt);
}
function crlTurn(art, s, prompt) {
  const a = JV_REVIEWS[s.rid], t = prompt.toLowerCase();
  const all = [...a.clauses, ...a.missing];
  /* which clause: by its name, or by a word of it */
  const c = all.find(x => t.includes(crlBare(x.heading).toLowerCase()) || (x.topic && t.includes(x.topic.toLowerCase())))
    || all.find(x => (x.topic || crlBare(x.heading)).toLowerCase().split(/\s+/).some(w => w.length > 4 && t.includes(w)));
  const key = /fallback/.test(t) ? 'fallback' : /starting|preferred|our position/.test(t) ? 'preferred' : /original|put ours back|restore/.test(t) ? 'original'
    : /accept|their wording|leave it|undo|remove (the|our) change/.test(t) ? 'theirs' : null;
  if (!c || !key) {
    tpnSay('I can change a clause from here. Say which clause, and whether it should take our starting position, our fallback, or their wording. For example: “use the fallback on payment”.');
    return true;
  }
  const w = s.work || (s.work = { applied: {}, mode: {}, notes: {}, edits: {} });
  const name = crlBare(c.heading || c.topic);
  if (key === 'theirs') {
    delete w.applied[c.n];
    tpnBot([{ source: 'edit', query: `Took our change off ${name}` }], (m) => { m.text = `**${name}** is back to their wording.`; crlReopen(art); });
    return true;
  }
  const o = c.suggestions?.find(x => x.key === key);
  if (!o) { tpnSay(`The playbook has no ${key === 'preferred' ? 'starting position' : key} wording for ${crlLower(name)}.`); return true; }
  w.applied[c.n] = o.text;
  tpnBot([{ source: 'playbook', query: `${name}: ${key === 'preferred' ? 'starting position' : key === 'fallback' ? 'fallback' : 'original wording'}` },
    { source: 'edit', query: 'Wrote it as a tracked change' }], (m) => {
    m.text = `**${name}** now has our ${key === 'preferred' ? 'starting position' : key === 'fallback' ? 'fallback' : 'original wording'}.`;
    crlReopen(art);
  });
  return true;
}
/* the open redline, drawn again from what is applied, at the clause that changed */
function crlReopen(art) {
  const main = document.getElementById('main');
  if (main?.dataset.artifact !== 'open') return openArtifact(art);
  const keep = main.dataset.expanded;
  openArtifact(art);
  main.dataset.expanded = keep;
}
