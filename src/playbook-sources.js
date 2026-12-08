/* ------------------------------------------------------------------
   Where a playbook's positions came from (25 Nov).

   A playbook built from documents keeps, for each position, the passages
   it was written from. The sheet shows none of this until asked:
     · off (default) — hovering a position shows "2 sources" at its right
     · on (the Sources button in the Clauses bar) — every position carries
       its sources as small marks under the text
   A mark opens the document beside the playbook, at the passage, marked.

   Hand-seeded for the SaaS playbook and the one built from uploads in the
   demo (#playbooks/new/upload); every other playbook gets its own standard
   terms, fallback library rows and owner's notes (pbSrcAuto). The documents are written from the
   shipped clauses, so every quote is the wording the position came from.
   PB_SRC_ON = false takes all of it away.
------------------------------------------------------------------ */

const PB_SRC_ON = true;

/* ── the documents ─────────────────────────────────────────────── */

/* our standard terms: clause number and heading, by the playbook topic they hold */
const PB_SRC_TERMS = [
  ['Term and renewal', '3', 'Term and Renewal'],
  ['Fees and payment', '5', 'Fees and Payment'],
  ['Warranties', '9', 'Warranties'],
  ['Data protection and security', '10', 'Data Protection and Security'],
  ['Indemnification', '11', 'Indemnities'],
  ['Limitation of liability', '12', 'Limitation of Liability'],
  ['Termination', '13', 'Termination'],
  ['Assignment', '16', 'Assignment'],
  ['Governing law and venue', '17', 'Governing Law and Jurisdiction'],
  ['Service levels', 'Sch. 2', 'Service Levels'],
];

/* the fallback library: who signs off each fallback, and where it was last given */
const PB_SRC_LIB = {
  'Limitation of liability': ['FB-01', 'General Counsel', 'Northwind, Mar 2026'],
  'Indemnification': ['FB-02', 'General Counsel', 'Trellis Health, Jan 2026'],
  'Fees and payment': ['FB-03', 'Head of Legal', 'Northwind, Mar 2026'],
  'Term and renewal': ['FB-04', 'Head of Legal', 'Northwind, Mar 2026'],
  'Termination': ['FB-05', 'General Counsel', 'Sentinel Health, Aug 2025'],
  'Warranties': ['FB-06', 'Head of Legal', 'Vantage GmbH, Feb 2026'],
  'Service levels': ['FB-07', 'Head of Legal', 'Ostrava Bank, Jun 2026'],
  'Data protection and security': ['FB-08', 'General Counsel', 'Harbor Retail, Apr 2026'],
  'Governing law and venue': ['FB-09', 'Head of Legal', 'Vantage GmbH, Feb 2026'],
  'Assignment': ['FB-10', 'Head of Legal', 'Calder Analytics, May 2026'],
};

/* the deals we signed on our fallbacks, newest first: which clause of each holds which fallback */
const PB_SRC_DEALS = [
  { id: 'ostrava', party: 'Ostrava Bank a.s.', short: 'Ostrava Bank MSA', date: '30 June 2026', sig: 'Tomáš Novák, Chief Procurement Officer',
    at: { 'Fees and payment': '5.3', 'Data protection and security': '8.4', 'Limitation of liability': '11.2', 'Service levels': 'Sch. 2 · 3.1' } },
  { id: 'calder', party: 'Calder Analytics Ltd', short: 'Calder Analytics MSA', date: '19 May 2026', sig: 'Imogen Hale, Chief Executive',
    at: { 'Fees and payment': '6.1', 'Assignment': '17.2' } },
  { id: 'harbor', party: 'Harbor Retail Group Inc', short: 'Harbor Retail MSA', date: '3 April 2026', sig: 'Dana Whitfield, General Counsel',
    at: { 'Term and renewal': '3.1', 'Data protection and security': '9.2', 'Limitation of liability': '12.2' } },
  { id: 'northwind', party: 'Northwind Ltd', short: 'Northwind MSA', date: '14 March 2026', sig: 'Helen Marsh, Chief Operating Officer',
    at: { 'Term and renewal': '2.1', 'Fees and payment': '6.2', 'Limitation of liability': '11.1' } },
  { id: 'vantage', party: 'Vantage GmbH', short: 'Vantage GmbH MSA', date: '12 February 2026', sig: 'Jonas Richter, Head of Legal',
    at: { 'Warranties': '8.2', 'Limitation of liability': '12.1', 'Governing law and venue': '18.1' } },
  { id: 'trellis', party: 'Trellis Health Inc', short: 'Trellis Health MSA', date: '9 January 2026', sig: 'Priya Raman, VP Legal',
    at: { 'Data protection and security': '7.3', 'Indemnification': '9.1', 'Limitation of liability': '10.2' } },
  { id: 'sentinel', party: 'Sentinel Health Ltd', short: 'Sentinel Health MSA', date: '21 August 2025', sig: 'Owen Price, Chief Financial Officer',
    at: { 'Limitation of liability': '12.1', 'Termination': '14.2', 'Service levels': 'Sch. 2 · 4.2' } },
];
const pbSrcDealFile = (d) => ({ name: `${d.short} – Executed.pdf`, src: 'sharepoint', kind: 'pdf' });

/* the notes on what we will not give, in the author's own words */
const PB_SRC_NOTES = {
  'Limitation of liability': 'Never uncapped, except fraud and wilful misconduct. Anything above 24 months of fees goes to the General Counsel, and the indirect damages exclusion always stays.',
  'Indemnification': 'We only stand behind IP infringement. No indemnity for any breach of the agreement, and nothing outside the cap.',
  'Fees and payment': 'Nothing beyond 60 days. No paying in arrears, and payment is never conditional on their acceptance of the services.',
  'Term and renewal': 'Auto-renewal stays in. We do not freeze renewal pricing for the life of the deal.',
  'Termination': 'No termination for convenience mid-term, and no refunds of prepaid fees if they leave early.',
  'Warranties': 'We do not promise the service is error-free or uninterrupted, and we never give fitness for their particular purpose.',
  'Service levels': 'Credits are the only remedy for downtime and they are capped. No right to walk away after one bad month.',
  'Data protection and security': 'No fixed breach deadline of 48 hours or less. No audits on demand, and no residency outside the regions we host in.',
  'Governing law and venue': 'US or UK law only. No arbitration seated outside the US.',
  'Assignment': 'They cannot assign to whoever they like, and we must stay free to assign on a merger or sale.',
};

/* one set per playbook that was built from documents */
/* ── each playbook's corpus (25 Nov, round 4) ─────────────────────
   A position is usually backed by several documents, not one: the standard terms and the
   template it is drafted from, the fallback library and the approval to offer it, the signed
   deals that took it, the counterparty redlines we turned down, the contracting policy and
   the author's notes. Every playbook gets that corpus, written from its own clauses, so each
   position cites four to nine passages. Which deal took which position is fixed per playbook
   (a hash), so the list and the documents always agree. */

const PB_SRC_SETS = {
  saas: { form: 'SaaS Subscription Agreement – Standard Terms v5.docx', tpl: 'SaaS Subscription Agreement template v3.docx', suffix: 'MSA', prefix: 'FB', notes: 'Negotiation positions', author: 'Roger Bennett' },
  'pb-reseller-upload': { form: 'Reseller Agreement – Standard Terms v3.docx', tpl: 'Reseller Agreement template v2.docx', suffix: 'Reseller Agreement', prefix: 'FB', notes: 'Reseller positions', author: 'Grace Coleman', seedOf: 'saas' },
  nda: { form: 'Mutual NDA – Standard Form v4.docx', tpl: 'Mutual NDA template v4.docx', suffix: 'NDA', prefix: 'NDA', notes: 'NDA positions' },
  dpa: { form: 'Data Processing Addendum – Standard v3.docx', tpl: 'Data Processing Addendum template v3.docx', suffix: 'DPA', prefix: 'DPA', notes: 'DPA positions' },
  services: { form: 'Professional Services Agreement – Standard Terms v2.docx', tpl: 'Statement of Work template v2.docx', suffix: 'SOW', prefix: 'PS', notes: 'Services positions' },
  supplier: { form: 'Supplier Agreement – Standard Terms v4.docx', tpl: 'Supplier Agreement template v4.docx', suffix: 'Supplier Agreement', prefix: 'SUP', notes: 'Supplier positions', suppliers: true },
};

/* the suppliers we buy from, for the supplier playbook's signed deals */
const PB_SRC_SUPPLIERS = [
  { id: 'ironclad', party: 'Ironbridge Logistics Ltd', short: 'Ironbridge Logistics', date: '2 September 2026', sig: 'Mark Ellison, Commercial Director' },
  { id: 'halden', party: 'Halden Freight Ltd', short: 'Halden Freight', date: '28 March 2026', sig: 'Ruth Calloway, Managing Director' },
  { id: 'brightline', party: 'Brightline Hosting Ltd', short: 'Brightline Hosting', date: '16 October 2025', sig: 'Sam Okoye, Chief Executive' },
  { id: 'norland', party: 'Norland Cloud Ltd', short: 'Norland Cloud', date: '4 June 2026', sig: 'Elif Demir, Head of Sales' },
  { id: 'quarry', party: 'Quarry Print Services Ltd', short: 'Quarry Print', date: '11 February 2026', sig: 'Neil Hart, Director' },
  { id: 'tessel', party: 'Tessel Facilities Ltd', short: 'Tessel Facilities', date: '20 November 2025', sig: 'Anna Kowalski, Operations Director' },
  { id: 'kestrel', party: 'Kestrel Industries plc', short: 'Kestrel Industries', date: '9 July 2026', sig: 'David Lowe, Company Secretary' },
  { id: 'cobalt', party: 'Cobalt Security Ltd', short: 'Cobalt Security', date: '17 April 2026', sig: 'Lena Fischer, Managing Director' },
  { id: 'granite', party: 'Granite Data Centres Ltd', short: 'Granite Data Centres', date: '25 January 2026', sig: 'Chris Mendez, Sales Director' },
  { id: 'fernhill', party: 'Fernhill Workplace Services Ltd', short: 'Fernhill Workplace', date: '8 August 2026', sig: 'Joanna Price, Director' },
];
/* customers we signed beyond the seven in the fallback library, so each clause has the spread a real book has */
const PB_SRC_MORE = [
  { id: 'marlow', party: 'Marlow Insurance plc', short: 'Marlow Insurance', date: '7 August 2026', sig: 'Fiona Shaw, Chief Risk Officer' },
  { id: 'pellucid', party: 'Pellucid Media Ltd', short: 'Pellucid Media', date: '26 May 2026', sig: 'Ravi Menon, Chief Operating Officer' },
  { id: 'arden', party: 'Arden Logistics Ltd', short: 'Arden Logistics', date: '2 December 2025', sig: 'Claire Dunn, Finance Director' },
];

/* a small, stable hash: the same playbook, party and clause always give the same answer */
const pbSrcH = (s) => { let x = 2166136261; for (const ch of s) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
const pbSrcCap = (t) => t[0].toUpperCase() + t.slice(1);
const pbSrcFirst = (t = '') => (t.match(/^.*?[.;](?=\s|$)/) || [t])[0].trim();
const PB_SRC_GC = /liabil|indemn|data|security|breach|confidential|transfer|subprocess/i;
const PB_SRC_MONTHS = ['14 Jan 2026', '3 Feb 2026', '19 Feb 2026', '10 Mar 2026', '27 Mar 2026', '15 Apr 2026', '6 May 2026', '22 May 2026', '11 Jun 2026', '30 Jun 2026', '21 Jul 2026', '12 Aug 2026'];

const pbSrcSeedOf = (id) => (typeof PLAYBOOK_SEED !== 'undefined' ? PLAYBOOK_SEED : []).find(p => p.id === id);
const pbSrcSeed = (topic) => pbSrcSeedOf('saas')?.clauses.find(c => c.topic === topic);

const pbSrcGen = {};
function pbSrcAuto(pb) {
  if (!pb?.clauses?.length) return null;
  const base = PB_SRC_SETS[pb.id], seed = pbSrcSeedOf(base?.seedOf || pb.id);
  const owner = base?.author || pb.owner || seed?.owner || 'Roger Bennett';
  const name = (pb.name || 'Playbook').replace(/\s*\/.*$/, '');
  const set = pbSrcGen[pb.id] ||= {
    id: pb.id, author: owner, suffix: base?.suffix || 'Agreement', prefix: base?.prefix || name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(),
    parties: base?.suppliers ? PB_SRC_SUPPLIERS : [...PB_SRC_DEALS, ...PB_SRC_MORE],
    files: {
      terms: { name: base?.form || `${pbSrcCap(name)} – Standard Terms.docx`, src: 'sharepoint', kind: 'word' },
      tpl: { name: base?.tpl || `${pbSrcCap(name)} template.docx`, src: 'sharepoint', kind: 'word' },
      lib: { name: 'Fallback Clause Library.xlsx', src: 'sharepoint', kind: 'excel' },
      policy: { name: 'Contracting Policy 2026.pdf', src: 'sharepoint', kind: 'pdf' },
      notes: { name: `${base?.notes || name + ' positions'} – ${owner.split(' ')[0]}’s notes.docx`, src: 'upload', kind: 'word' },
    } };
  set.clauses = (seed?.clauses || pb.clauses).filter(c => c.topic);
  return set;
}

/* the clause number a topic has in our paper */
function pbSrcNo(set, topic) {
  const t = set.id === 'saas' || set.id === 'pb-reseller-upload' ? PB_SRC_TERMS.find(x => x[0] === topic) : null;
  if (t) return t[1];
  return String(set.clauses.findIndex(c => c.topic === topic) + 1);
}
const pbSrcFbs = (c) => c.fallbacks?.length ? c.fallbacks : (c.fallback ? [{ text: c.fallback, language: c.fallback_language }] : []);
const pbSrcFbText = (c, n) => { const f = pbSrcFbs(c)[n]; return f ? (f.language || f.text || '') : ''; };
const pbSrcFbPlain = (c, n) => pbSrcFbs(c)[n]?.text || '';
const pbSrcNote = (set, c) => (set.id === 'saas' && PB_SRC_NOTES[c.topic]) || c.walkaway || '';

/* what a signed deal took on a clause: -1 left out, 0 our standard, n the nth fallback (1-based) */
function pbSrcTook(set, party, c) {
  const x = pbSrcH(`${set.id}|${party.id}|${c.topic}`);
  if (x % 8 === 0) return -1;
  const m = pbSrcFbs(c).length;
  return m ? (x >> 3) % (m + 1) : 0;
}
/* which counterparties pushed for what we will not give, and in which round we said no */
const pbSrcPushed = (set, party, c) => (pbSrcH(`${set.id}|push|${party.id}|${c.topic}`) % 9) < 4;
const pbSrcRound = (set, party, c) => 1 + pbSrcH(`${set.id}|round|${party.id}|${c.topic}`) % 3;
const pbSrcParty = (d) => d.short.replace(/ MSA$/, '');
const pbSrcDealName = (set, d) => `${pbSrcParty(d)} ${set.suffix} – Executed.pdf`;
const pbSrcRedName = (set, d) => `${pbSrcParty(d)} – redline to our ${set.suffix}.docx`;
const pbSrcMailDate = (set, c) => PB_SRC_MONTHS[pbSrcH(`${set.id}|mail|${c.topic}`) % PB_SRC_MONTHS.length];
const pbSrcApprover = (set, c) => PB_SRC_GC.test(c.topic) ? 'Roger Bennett' : set.author;

/* each document as the reader shows it: blocks (Word, PDF, mail) or a sheet (Excel); `at` marks a passage */
const pbSrcDocCache = {};
/* a signed copy names the party, and the template holds its placeholder, where the standard terms say "Customer" */
const pbSrcAs = (text, who) => (text || '').replace(/\b(?:the )?(Customer|Supplier)\b/g, who);
const PB_SRC_WHY = ['Our group policy requires this wording for every vendor.', 'Our regulator expects this in all outsourcing contracts.',
  'Procurement will not sign without this change.', 'Our insurers asked for this change at renewal.', 'Our auditors flagged the current wording last year.',
  'This is how we contract with all our technology suppliers.', 'Our board approved this position for all new agreements.', 'We need this to match our other providers.',
  'Our data protection officer requires this position.', 'Our legal team uses this wording in every renewal.'];
/* each signed copy opens the clause in its own words, so no two read the same (one lead per party) */
/* "clause 12", or "Schedule 2" where the number is a schedule's */
const pbSrcRef = (no) => /^Sch/.test(String(no)) ? String(no).replace(/^Sch\.?\s*/, 'Schedule ') : `clause ${no}`;
const pbSrcPoss = (p) => p + (/s$/.test(p) ? '’' : '’s');
function pbSrcLead(set, d, c, text) {
  if (!text) return text;
  const p = pbSrcParty(d), rest = text.startsWith(p) ? text : text[0].toLowerCase() + text.slice(1);
  const leads = [`As between Lumen Analytics and ${p}`, `For the services ordered by ${p}`, `In respect of ${pbSrcPoss(p)} subscription`,
    `Subject to the Order Form signed by ${p}`, 'With effect from the Effective Date', 'For the term of this agreement',
    'Save as set out in Schedule 2', 'For the purposes of this agreement', `In relation to the Services provided to ${p}`, 'Throughout the Subscription Term'];
  const fit = text.startsWith(p) ? leads.filter(l => !l.includes(p)) : leads;   // never the name twice in a row
  return `${fit[(set.parties.indexOf(d) + pbSrcH(set.id + c.topic)) % fit.length]}, ${rest}`;
}
function pbSrcDoc(set, key) {
  const ck = set.id + '|' + key;
  if (pbSrcDocCache[ck]) return pbSrcDocCache[ck];
  const [kind, arg] = key.split(':');
  const cl = set.clauses, f = set.files[kind];
  let doc;
  if (kind === 'terms' || kind === 'tpl') {
    const title = f.name.replace(/ –.*$/, '').replace(/ template.*$/, '');
    const blocks = [{ t: 'h1', v: title },
      { t: 'meta', v: kind === 'tpl' ? `Template · placeholders in square brackets · ${f.name.match(/v\d+/)?.[0] || 'v1'}` : f.name.replace(/^.*?– /, '').replace(/\.docx$/, '') }];
    if (kind === 'tpl') blocks.push({ t: 'p', v: `This agreement is made on [Date] between Lumen Analytics Ltd and [Counterparty], of [Address].` });
    for (const c of cl) {
      const no = pbSrcNo(set, c.topic);
      blocks.push({ t: 'h2', v: `${no}. ${pbSrcCap(c.topic)}` });
      const std = c.preferred_language || c.preferred || '';
      blocks.push({ t: 'p', v: kind === 'tpl' ? `[Drafting note: keep as drafted; any change goes to the playbook owner.] ${pbSrcAs(std, '[Counterparty]')}` : std, at: 'p|' + c.topic, loc: `Clause ${no}${kind === 'terms' ? '.1' : ''}` });
    }
    /* 26 Nov: the standard terms come back to some clauses in their schedule, so a position can sit in two places */
    if (kind === 'terms') {
      const again = cl.filter(c => (c.preferred_language || c.preferred) && pbSrcH(set.id + '|sch|' + c.topic) % 3 === 0);
      if (again.length) {
        blocks.push({ t: 'h2', v: 'Schedule 1. Order Forms' });
        again.forEach((c, i) => { const no = pbSrcRef(pbSrcNo(set, c.topic));
          blocks.push({ t: 'p', v: `1.${i + 1} An Order Form cannot change ${no} (${pbSrcCap(c.topic)}). Where an Order Form conflicts with ${no}, ${no} prevails.`, at: 'p|' + c.topic, loc: `Schedule 1, para 1.${i + 1}` }); });
      }
    }
    doc = { ...f, blocks };
  } else if (kind === 'lib') {
    const rows = [];
    cl.forEach(c => pbSrcFbs(c).forEach((x, n) => {
      const lib = set.id === 'saas' || set.id === 'pb-reseller-upload' ? PB_SRC_LIB[c.topic] : null;
      const ref = (lib ? lib[0] : `${set.prefix}-${String(cl.indexOf(c) + 1).padStart(2, '0')}`) + (pbSrcFbs(c).length > 1 ? 'abc'[n] : '');
      rows.push({ at: `f${n}|${c.topic}`, loc: `Row ${ref}`, cells: [ref, c.topic, pbSrcFbText(c, n), PB_SRC_GC.test(c.topic) ? 'General Counsel' : 'Head of Legal'] });
    }));
    rows.sort((a, b) => a.cells[0].localeCompare(b.cells[0]));
    doc = { ...f, sheet: { cols: ['Ref', 'Clause', 'Fallback wording', 'Sign-off'], rows } };
  } else if (kind === 'policy') {
    const blocks = [{ t: 'h1', v: 'Contracting Policy' }, { t: 'meta', v: 'Legal · approved by the General Counsel · 2026 edition' },
      { t: 'h2', v: '4. What we do not agree' },
      { t: 'p', v: 'The positions below need the General Counsel’s written approval in every case. Counsel may not offer them, and a request for any of them goes to the General Counsel with the counterparty’s reasons.' }];
    cl.forEach((c, i) => { if (!c.walkaway) return;
      blocks.push({ t: 'h2', v: `4.${i + 1} ${pbSrcCap(c.topic)}` });
      blocks.push({ t: 'p', v: `4.${i + 1} Red line – ${pbSrcCap(c.topic)}. Do not agree to the following without the General Counsel’s written approval: ${c.walkaway[0].toLowerCase() + c.walkaway.slice(1)}`, at: 'w|' + c.topic, loc: `Section 4.${i + 1}` }); });
    doc = { ...f, blocks };
  } else if (kind === 'notes') {
    const blocks = [{ t: 'h1', v: f.name.replace(/\.docx$/, '').replace(/ – .*$/, '') },
      { t: 'meta', v: `${set.author} · what we will not give, and when to offer a fallback` }];
    for (const c of cl) { const v = pbSrcNote(set, c); if (!v) continue;
      blocks.push({ t: 'h2', v: pbSrcCap(c.topic) });
      blocks.push({ t: 'p', v, at: 'w|' + c.topic, loc: pbSrcCap(c.topic) }); }
    doc = { ...f, blocks };
  } else if (kind === 'mail') {
    const c = cl.find(x => x.topic === arg), who = pbSrcApprover(set, c), date = pbSrcMailDate(set, c);
    const asker = who === set.author ? 'Daniel Okafor' : set.author;
    doc = { name: `RE: ${pbSrcCap(c.topic)} – fallback we can offer.msg`, src: 'outlook', kind: 'outlook', blocks: [
      { t: 'h1', v: `RE: ${pbSrcCap(c.topic)} – fallback we can offer` },
      { t: 'meta', v: `From ${who} to ${asker} · ${date}` },
      { t: 'p', v: `${asker.split(' ')[0]}, yes. You can offer this without coming back to me:` },
      { t: 'quote', v: pbSrcFbText(c, 0), at: 'f0|' + c.topic, loc: date },
      { t: 'p', v: 'Anything beyond it comes to me with their reasons. Please add it to the fallback library so the team uses the same wording.' },
      { t: 'p', v: who.split(' ')[0] }] };
  } else if (kind === 'deal') {
    const d = set.parties.find(x => x.id === arg);
    const blocks = [{ t: 'h1', v: set.suffix === 'MSA' ? 'Master Subscription Agreement' : set.suffix.replace(/^SOW$/, 'Statement of Work').replace(/^DPA$/, 'Data Processing Addendum').replace(/^NDA$/, 'Mutual Non-Disclosure Agreement') },
      { t: 'meta', v: `Lumen Analytics Ltd and ${d.party} · executed ${d.date}` },
      { t: 'p', v: `This agreement is made on ${d.date} between Lumen Analytics Ltd and ${d.party}.` }];
    for (const c of cl) {
      const took = pbSrcTook(set, d, c); if (took < 0) continue;
      const no = pbSrcNo(set, c.topic), sub = 1 + pbSrcH(`${set.id}|sub|${d.id}|${c.topic}`) % 3;
      blocks.push({ t: 'h2', v: `${no}. ${pbSrcCap(c.topic)}` });
      blocks.push({ t: 'p', v: pbSrcLead(set, d, c, pbSrcAs(took ? pbSrcFbText(c, took - 1) : (c.preferred_language || c.preferred || ''), pbSrcParty(d))),
        at: (took ? `f${took - 1}|` : 'p|') + c.topic, loc: `Clause ${no}.${sub}` });
    }
    /* 26 Nov: some signed copies carry an Order Form that comes back to the clause, so it is cited in two or three places */
    const back = cl.filter(c => pbSrcTook(set, d, c) >= 0 && pbSrcH(`${set.id}|of|${d.id}|${c.topic}`) % 3 === 0);
    if (back.length) {
      const k = 1 + pbSrcH(set.id + d.id) % 3;
      blocks.push({ t: 'h2', v: `Order Form ${k}` });
      back.forEach((c, i) => { const no = pbSrcRef(pbSrcNo(set, c.topic)), took = pbSrcTook(set, d, c);
        blocks.push({ t: 'p', v: `${i + 2}. ${pbSrcCap(no)} (${pbSrcCap(c.topic)}) applies to the Services in this Order Form ${took ? 'as agreed in the signed agreement, with no further change' : 'as written, with no special terms'}.`,
          at: (took ? `f${took - 1}|` : 'p|') + c.topic, loc: `Order Form ${k}, para ${i + 2}` });
        if (pbSrcH(`${set.id}|of2|${d.id}|${c.topic}`) % 2 === 0)
          blocks.push({ t: 'p', v: `${i + 2}A. ${pbSrcParty(d)} confirms it has read ${no} and that no side letter or purchase order term changes it.`,
            at: (took ? `f${took - 1}|` : 'p|') + c.topic, loc: `Order Form ${k}, para ${i + 2}A` }); });
    }
    blocks.push({ t: 'meta', v: `Signed for Lumen Analytics by Roger Bennett, General Counsel · Signed for ${pbSrcParty(d)} by ${d.sig}` });
    doc = { ...pbSrcDealFile(d), name: pbSrcDealName(set, d), deal: d, blocks };
  } else if (kind === 'red') {
    const d = set.parties.find(x => x.id === arg);
    const blocks = [{ t: 'h1', v: `${pbSrcParty(d)} – comments on our ${set.suffix}` }, { t: 'meta', v: `Their redline with our replies · ${d.party}` }];
    for (const c of cl) { if (!c.walkaway || !pbSrcPushed(set, d, c)) continue;
      const no = pbSrcNo(set, c.topic), r = pbSrcRound(set, d, c);
      blocks.push({ t: 'h2', v: `${no}. ${pbSrcCap(c.topic)}` });
      const why = (k) => PB_SRC_WHY[(set.parties.indexOf(d) + pbSrcH(set.id + c.topic) + k) % PB_SRC_WHY.length];
      blocks.push({ t: 'p', v: `${r > 1 ? 'Round 1. ' : ''}${why(0)} Proposed wording: “${c.walkaway.replace(/\.$/, '')}.”`, at: 'w|' + c.topic, loc: `Clause ${no} · round 1` });
      if (r > 1) {
        blocks.push({ t: 'p', v: 'Our reply (round 1): Not accepted. This clause stays as drafted.' });
        blocks.push({ t: 'p', v: `Round ${r}. They raised it again: ${why(3)} They asked us to look at the same wording once more.`, at: 'w|' + c.topic, loc: `Clause ${no} · round ${r}` });
      }
      const t = pbSrcTook(set, d, c);
      blocks.push({ t: 'p', v: `Our reply (round ${r}): Not accepted. ` + (t > 0 ? 'We can offer our fallback instead.' : t === 0 ? 'This clause stays as drafted.' : 'We suggest the clause is removed.') }); }
    doc = { name: pbSrcRedName(set, d), src: 'sharepoint', kind: 'word', blocks };
  }
  return (pbSrcDocCache[ck] = doc);
}

/* ── which passages back which position ───────────────────────── */

const pbSrcSet = (pb) => (PB_SRC_ON && pb && pbSrcAuto(pb)) || null;
const pbHasSources = (pb) => !!pbSrcSet(pb);

const PB_SRC_GROUPS = { terms: 'Standard terms', tpl: 'Template', lib: 'Fallback library', mail: 'Approvals', deal: 'Signed agreements', red: 'Counterparty redlines', policy: 'Policy', notes: 'Notes' };
const PB_SRC_ORDER = Object.keys(PB_SRC_GROUPS);
const pbSrcDateN = (s) => Date.parse(s.replace(/(\d+) (\w+) (\d{4})/, '$2 $1, $3')) || 0;
const pbSrcShortDate = (s) => s.replace(/^(\d+) (\w{3})\w* (\d{4})$/, '$1 $2 $3');

/* kind: preferred | fallback | walkaway; n: which fallback */
function pbCites(pb, clause, kind, n = 0) {
  const set = pbSrcSet(pb);
  if (!set || !clause) return [];
  const c = set.clauses.find(x => x.topic === clause.topic);
  if (!c) return [];
  const want = []; /* [doc key, brief, when] */
  const no = pbSrcNo(set, c.topic);
  const parties = [...set.parties].sort((a, b) => pbSrcDateN(b.date) - pbSrcDateN(a.date));
  if (kind === 'preferred') {
    want.push(['terms', pbSrcFirst(c.preferred)]);
    want.push(['tpl', `The template carries the same wording in clause ${no}.`]);
    for (const d of parties) if (pbSrcTook(set, d, c) === 0)
      want.push(['deal:' + d.id, ['Signed as drafted, with no changes.', 'Accepted in the first round.', 'Accepted after one comment; wording unchanged.'][pbSrcH(d.id + c.topic) % 3], pbSrcShortDate(d.date)]);
  } else if (kind === 'fallback') {
    const plain = pbSrcFbPlain(c, n);
    if (!plain && !pbSrcFbText(c, n)) return [];
    want.push(['lib', `Approved fallback: ${pbSrcFirst(plain || pbSrcFbText(c, n))}`]);
    if (n === 0) want.push(['mail:' + c.topic, `${pbSrcApprover(set, c)} approved offering it without further sign-off.`]);
    for (const d of parties) if (pbSrcTook(set, d, c) === n + 1)
      want.push(['deal:' + d.id, ['Agreed this fallback after two rounds.', 'Agreed this fallback in the first round.', 'Agreed this fallback; General Counsel signed off.', 'Agreed this fallback to close before quarter end.'][pbSrcH(d.id + c.topic + n) % 4], pbSrcShortDate(d.date)]);
  } else {
    if (!c.walkaway) return [];
    want.push(['policy', 'Listed as a red line: needs the General Counsel’s written approval.']);
    for (const d of parties) if (pbSrcPushed(set, d, c))
      want.push(['red:' + d.id, (() => { const t = pbSrcTook(set, d, c), r = pbSrcRound(set, d, c);
        return `Refused in round ${r}. ` + (t > 0 ? 'They signed our fallback instead.' : t === 0 ? 'They signed our standard wording.' : 'They dropped the clause.'); })()]);
    want.push(['notes', pbSrcFirst(pbSrcNote(set, c))]);
  }
  const at = (kind === 'preferred' ? 'p|' : kind === 'fallback' ? `f${n}|` : 'w|') + c.topic;
  return want.map(([k, brief, when]) => {
    const doc = pbSrcDoc(set, k);
    /* every place in the document that backs the position (26 Nov): a document can cite it two or three times */
    const hits = doc.sheet ? doc.sheet.rows.filter(r => r.at === at) : doc.blocks.filter(b => b.at === at);
    const hit = hits[0], text = (x) => doc.sheet ? x.cells[2] : x.v;
    return hit ? { key: k, doc, hit, hits, loc: hit.loc, brief, when: when ? (k.startsWith('mail') ? when : 'Signed ' + when) : null,
      quote: text(hit), quotes: hits.map(text), group: PB_SRC_GROUPS[k.split(':')[0]] } : null;
  }).filter(Boolean).sort((a, b) => PB_SRC_ORDER.indexOf(a.key.split(':')[0]) - PB_SRC_ORDER.indexOf(b.key.split(':')[0]));
}

/* ── the marks ────────────────────────────────────────────────── */

const PB_SRC_IC = {
  word: () => `<img src="${brandSrc('word')}" alt="">`,
  excel: () => `<img src="${brandSrc('excel')}" alt="">`,
  outlook: () => `<img src="${brandSrc('outlook')}" alt="">`,
  pdf: () => '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M4 1.8h5.2L12.5 5v9.2H4z"/><path d="M9 1.8V5h3.5"/><path d="M6 9.6h4.5M6 11.8h3"/></svg>',
};
const PB_SRC_TOGGLE = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 4.2h3.6v3.6c0 1.7-1 3-2.6 3.6"/><path d="M9.2 4.2h3.6v3.6c0 1.7-1 3-2.6 3.6"/></svg>';
const pbSrcShort = (doc) => doc.name.replace(/\.(docx|xlsx|pdf|msg)$/, '').replace(/ – Standard Terms v\d+$/, ' terms').replace(/ – Executed$/, '');

/* the marks under a position, when sources are on */
function pbSrcMarks(cites, open) {
  return h('div', { class: 'pbs-marks' }, cites.map((c, i) => h('button', { class: 'pbs-mark', type: 'button',
      'data-tip': `${c.doc.name} · ${c.loc}`,
      onclick: (e) => { e.stopPropagation(); open(cites, i); } },
    h('span', { class: 'pbs-mark-ic', html: PB_SRC_IC[c.doc.kind]() }),
    h('span', { class: 'pbs-mark-t' }, pbSrcShort(c.doc)),
    h('span', { class: 'pbs-mark-loc' }, c.loc))));
}

/* 25 Nov, round 3: a position carries one quiet mark, the kinds of document behind it and how
   many. One source opens straight at the passage; more open as a list beside the sheet, and a
   row of that list opens its document. true brings back the named marks of round 1. */
const PB_SRC_NAMES = false;
const PB_SRC_GROUPED = false;   // 26 Nov: the list is flat; true brings back the group headings
/* where the count sits (26 Nov): 'foot', right under the position's text, on the text's left edge; 'head' puts it back after the label */
const PB_SRC_AT = 'foot';
const PB_SRC_UP = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10l4-4 4 4"/></svg>';
const PB_SRC_DOWN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>';
const PB_SRC_BACK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4 5.5 8l4 4"/></svg>';

/* one hover card for every mark: which documents, and where in each */
let pbsHc = null, pbsHcT = 0;
function pbSrcHover(btn, cites) {
  clearTimeout(pbsHcT);
  pbsHcT = setTimeout(() => {
    if (!btn.isConnected) return;
    pbsHc ||= document.body.appendChild(h('div', { class: 'pbs-hc', role: 'tooltip' }));
    const MAX = 4, one = cites.length === 1;
    pbsHc.replaceChildren(...[
      ...cites.slice(0, MAX).map(c => h('div', { class: 'pbs-hc-head' },
        h('span', { class: 'pbs-mark-ic', html: PB_SRC_IC[c.doc.kind]() }),
        h('span', { class: 'pbs-hc-t' }, pbSrcShort(c.doc)),
        h('span', { class: 'pbs-hc-loc' }, c.loc))),
      cites.length > MAX ? h('p', { class: 'pbs-hc-more' }, `and ${cites.length - MAX} more`) : null,
      one ? h('p', { class: 'pbs-hc-q' }, cites[0].quote) : null].filter(Boolean));
    const r = btn.getBoundingClientRect(), w = 300;
    pbsHc.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.right - w)) + 'px';
    pbsHc.style.top = (r.bottom + 6) + 'px';
    pbsHc.classList.add('is-on');
  }, 220);
}
function pbSrcHoverOff() { clearTimeout(pbsHcT); pbsHc?.classList.remove('is-on'); }
/* it never outlives what it describes: a scroll, a click or a new page takes it away */
['scroll', 'mousedown', 'hashchange'].forEach(ev => addEventListener(ev, pbSrcHoverOff, true));

/* the mark (round 4): "5 sources" in words, beside the position's label; no logos */
function pbSrcCites(cites, open) {
  return h('span', { class: 'pbs-cites' }, h('button', { class: 'pbs-cite', type: 'button',
      'aria-label': cites.length === 1 ? `Source: ${cites[0].doc.name}, ${cites[0].loc}` : `${cites.length} sources`,
      onmouseenter: (e) => pbSrcHover(e.currentTarget, cites), onmouseleave: pbSrcHoverOff,
      onclick: (e) => { e.stopPropagation(); pbSrcHoverOff(); open(cites, cites.length === 1 ? 0 : -1); } },
    cites.length === 1 ? '1 source' : `${cites.length} sources`));
}

/* the count at a position's right edge, on hover, when sources are off */
function pbSrcPeek(cites, open) {
  return h('button', { class: 'pbs-peek', type: 'button',
      onclick: (e) => { e.stopPropagation(); open(cites, cites.length === 1 ? 0 : -1); } },
    cites.length === 1 ? '1 source' : `${cites.length} sources`);
}

/* ── the reader beside the playbook: the list, then a document ─── */

function pbSrcReader(onClose, onStep) {
  const head = h('div', { class: 'pbs-r-head' });
  const body = h('div', { class: 'pbs-r-body' });
  const el = h('aside', { class: 'pbs-r', 'aria-label': 'Sources' }, head, body);
  let list = [], at = -1, ctx = {}, hi = 0;   // hi: which of the document's places is in front
  const closeBtn = () => h('button', { class: 'pbv-icon pbs-r-x', type: 'button', 'aria-label': 'Close sources', 'data-tip': 'Close', html: PBV_X, onclick: onClose });

  const paintList = () => {
    el.classList.add('is-list');
    head.replaceChildren(
      h('div', { class: 'pbs-r-names' },
        h('span', { class: 'pbs-r-t' }, `${list.length} sources`),
        PB_SRC_GROUPED ? h('span', { class: 'pbs-r-loc' }, [ctx.label, ctx.topic && pbSrcCap(ctx.topic)].filter(Boolean).join(' · ')) : null),
      closeBtn());
    /* 26 Nov: one flat list, no group headings; under each name, two lines of the document's own words.
       PB_SRC_GROUPED brings back the grouped list with the one-line briefs. */
    /* one place: two lines of its words. Two or three places (26 Nov): a line for each, and a line opens the document there */
    const row = (c, i) => {
      const many = !PB_SRC_GROUPED && c.hits.length > 1;
      const openAt = (k) => { at = i; hi = k; paint(); };
      return h('div', { class: 'pbs-li' + (many ? ' has-many' : ''), role: 'button', tabindex: '0',
          onclick: () => openAt(0), onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) openAt(0); } },
        h('span', { class: 'pbs-li-ic', html: PB_SRC_IC[c.doc.kind]() }),
        h('span', { class: 'pbs-li-main' },
          h('span', { class: 'pbs-li-top' },
            h('span', { class: 'pbs-li-t' }, pbSrcShort(c.doc)),
            many ? h('span', { class: 'pbs-li-n' }, `${c.hits.length} places`) : null,
            h('span', { class: 'pbs-li-loc' }, [c.loc, c.when].filter(Boolean).join(' · '))),
          many ? h('span', { class: 'pbs-li-qs' }, ...c.quotes.map((q, k) => h('button', { class: 'pbs-li-q1', type: 'button',
              onclick: (e) => { e.stopPropagation(); openAt(k); } }, q)))
            : h('span', { class: 'pbs-li-q' }, PB_SRC_GROUPED ? (c.brief || c.quote) : c.quote)));
    };
    if (!PB_SRC_GROUPED) { body.replaceChildren(h('div', { class: 'pbs-flat' }, ...list.map(row))); body.scrollTop = 0; onStep?.(-1); return; }
    const groups = [];
    list.forEach((c, i) => { let g = groups.find(x => x.name === c.group); if (!g) groups.push(g = { name: c.group, rows: [] }); g.rows.push([c, i]); });
    body.replaceChildren(...groups.map(g => h('section', { class: 'pbs-grp' },
      h('h3', { class: 'pbs-grp-h' }, g.name, g.rows.length > 1 ? h('span', { class: 'pbs-grp-n' }, String(g.rows.length)) : null),
      ...g.rows.map(([c, i]) => row(c, i)))));
    body.scrollTop = 0;
    onStep?.(-1);
  };

  const paint = () => {
    if (at < 0) { stepFn = null; return paintList(); }
    el.classList.remove('is-list');
    const c = list[at]; if (!c) return;
    const hits = c.hits || [c.hit];
    hi = Math.max(0, Math.min(hi, hits.length - 1));
    const cur = hits[hi];
    const step = (d) => { hi = (hi + d + hits.length) % hits.length; paint(); };
    stepFn = hits.length > 1 ? step : null;
    head.replaceChildren(...[
      list.length > 1 ? h('button', { class: 'pbv-icon pbs-r-back', type: 'button', 'aria-label': 'All sources', 'data-tip': 'All Sources',
        html: PB_SRC_BACK, onclick: () => { at = -1; paint(); } }) : null,
      h('span', { class: 'pbs-r-ic', html: PB_SRC_IC[c.doc.kind]() }),
      h('div', { class: 'pbs-r-names' },
        h('span', { class: 'pbs-r-t' }, c.doc.name),
        h('span', { class: 'pbs-r-loc' }, [cur.loc, c.when, ({ sharepoint: 'SharePoint', outlook: 'Outlook' })[c.doc.src] || 'Uploaded'].filter(Boolean).join(' · '))),
      /* two or three places in this document: step through them here, or with the arrow keys */
      hits.length > 1 ? h('div', { class: 'pbs-r-nav', role: 'group', 'aria-label': 'Places in this document' },
        h('button', { class: 'pbv-icon pbs-r-nav-b', type: 'button', 'aria-label': 'Previous place', 'data-tip': 'Previous (↑)', html: PB_SRC_UP, onclick: () => step(-1) }),
        h('span', { class: 'pbs-r-nav-n', 'aria-live': 'polite' }, `${hi + 1} of ${hits.length}`),
        h('button', { class: 'pbv-icon pbs-r-nav-b', type: 'button', 'aria-label': 'Next place', 'data-tip': 'Next (↓)', html: PB_SRC_DOWN, onclick: () => step(1) })) : null,
      closeBtn()].filter(Boolean));
    onStep?.(at);
    let mark;
    if (c.doc.sheet) {
      const s = c.doc.sheet;
      body.replaceChildren(h('div', { class: 'pbs-sheet' }, h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, ''), ...s.cols.map(x => h('th', {}, x)))),
        h('tbody', {}, s.rows.map((r, i) => { const tr = h('tr', { class: r === cur ? 'is-hit' : hits.includes(r) ? 'is-hit-alt' : '' },
          h('td', { class: 'pbs-sheet-n' }, String(i + 2)), ...r.cells.map(x => h('td', {}, x)));
          if (r === cur) mark = tr; return tr; })))));
    } else {
      body.replaceChildren(h('div', { class: 'pbs-page' }, c.doc.blocks.map(b => {
        const k = hits.indexOf(b);
        const n = h(b.t === 'h1' ? 'h1' : b.t === 'h2' ? 'h2' : b.t === 'quote' ? 'blockquote' : 'p', { class: 'pbs-' + b.t + (b === cur ? ' is-hit' : k >= 0 ? ' is-hit-alt' : ''),
          onclick: k >= 0 && b !== cur ? () => { hi = k; paint(); } : null }, b.v);
        if (b === cur) mark = n; return n;
      })));
    }
    /* the passage comes to the middle of the reader, then settles its mark */
    requestAnimationFrame(() => {
      if (!mark) return;
      const top = mark.offsetTop - body.clientHeight / 2 + mark.offsetHeight / 2;
      body.scrollTo({ top: Math.max(0, top), behavior: moved ? 'smooth' : 'auto' });
      moved = false;
      mark.classList.remove('is-flash'); void mark.offsetWidth; mark.classList.add('is-flash');
    });
  };

  /* ↑ and ↓ step through the places while a document with more than one is open */
  let stepFn = null, moved = false;
  addEventListener('keydown', (e) => {
    if (!stepFn || !el.isConnected || !el.classList.contains('is-on') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault(); moved = true; stepFn(e.key === 'ArrowDown' ? 1 : -1);
  });
  return {
    el,
    open(cites, i = -1, c = {}) { list = cites; at = cites.length === 1 ? 0 : i; hi = 0; ctx = c; paint(); el.classList.add('is-on'); },
    close() { el.classList.remove('is-on'); },
  };
}
