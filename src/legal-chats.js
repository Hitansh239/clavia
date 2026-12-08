/* ------------------------------------------------------------------
   Legal chats for the demo (24 Nov).

   Four finished conversations, each built on records that already exist
   in the app: the Brightwell request (RQ-1049) and its documents, the
   SaaS and DPA playbooks, and two review tables. Every figure below is
   read from those records, so the chat, the request and the playbook
   agree with each other.

   History shows only these while LEGAL_HISTORY_ONLY is true. The older
   sessions stay in SESSIONS, so their #chat/ addresses still open.

   Loaded before app.js; app.js spreads LEGAL_SESSIONS into SESSIONS.
------------------------------------------------------------------ */

const LEGAL_HISTORY_ONLY = true;

/* Clavia's own records get their own line in the trace */
if (typeof SOURCES !== 'undefined' && !SOURCES.intake) SOURCES.intake = {
  label: 'Intake', verb: 'Read',
  icon: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
};

/* a session can name a playbook, template or review table; those artifacts
   are made when first asked for, so make them before the chat renders */
function lcArt(id) {
  if (!id || typeof id !== 'string') return null;
  return ARTIFACTS[id] || (typeof pbArtifactById === 'function' ? pbArtifactById(id) : null)
    || (typeof tplArtifactById === 'function' ? tplArtifactById(id) : null)
    || (typeof rtArtifactById === 'function' ? rtArtifactById(id) : null);
}
function lcResolve(ses) {
  if (!ses) return;
  lcArt(ses.artifact);
  (ses.messages || []).forEach(m => lcArt(m.artifact));
}

const LC_ME = [{ name: 'Roger Bennett', online: true, owner: true }];

/* ── the note for the Brightwell call ─────────────────────────── */
defineArtifact({
  id: 'doc-bw-fiona', kind: 'doc', ext: 'docx',
  name: 'Brightwell Energy — call note for Fiona Grant',
  sub: 'RQ-1049 · internal',
  versions: [{ name: 'Call note', when: 'Today · 11:20', by: 'Clavia', blocks: [
    { t: 'h1', v: 'Brightwell Energy — call with Fiona Grant' },
    { t: 'meta', v: 'For Daniel Okafor and Elena Petrova · RQ-1049 · Master Services Agreement v4 · internal' },
    { t: 'h2', v: 'What she asked' },
    { t: 'p', v: 'Fiona has one question on the wording of the data super-cap in clause 8. Marcus Hale has already confirmed that the 150% general cap and the 45-day payment terms work for Brightwell.' },
    { t: 'h2', v: 'What clause 8 says in v4' },
    { t: 'quote', v: 'Subject to that, each party’s total liability in each contract year is limited to one hundred and fifty per cent (150%) of the fees paid and payable in the twelve (12) months before the claim, save that Provider’s liability for breach of clause 5 (Data Protection) is limited to three million pounds (£3,000,000).' },
    { t: 'h2', v: 'How to explain it' },
    { t: 'ul', v: [
      '<b>Two caps.</b> Ordinary claims are capped at 150% of the previous twelve months’ fees, which is £930,000 at the Order Form’s £620,000 a year. Claims for breach of clause 5 (Data Protection) have their own cap of £3,000,000.',
      '<b>Why £3m.</b> Brightwell’s redline asked for unlimited liability for data protection breaches. £3m is our answer to that, and it is about 4.8 times the annual fee.',
      '<b>The likely question.</b> Whether £3m applies in each contract year or once for the whole term. As drafted it sits inside the “in each contract year” sentence, so it reads as per contract year. It also does not say whether the £3m is in addition to the general cap.',
    ] },
    { t: 'h2', v: 'Wording to offer if she wants it clearer' },
    { t: 'quote', v: 'Provider’s total liability for breach of clause 5 (Data Protection) will not exceed three million pounds (£3,000,000) in each contract year. This limit is separate from, and does not count towards, the limit in the previous sentence.' },
    { t: 'p', v: 'Confirm with Roger before offering it. He approved a £3m super-cap on the request four days ago; his note does not say whether he meant per year or in total.' },
    { t: 'h2', v: 'Fix before signature' },
    { t: 'p', v: 'Clause 5 of v4 commits us to notify a personal data breach within 48 hours. The SaaS and DPA playbooks both treat a fixed deadline of 48 hours or less as not acceptable; the fallback is 72 hours. Brightwell asked for 24.' },
    { t: 'quote', v: 'Provider will notify Customer of a Personal Data Breach without undue delay and in any event within seventy-two (72) hours of becoming aware of it.' },
    { t: 'p', v: 'Aisha Rahman needs to agree, because she offered 48 hours in her note on the DPA.' },
    { t: 'h2', v: 'Still open on the DPA' },
    { t: 'ul', v: [
      '<b>Breach notice:</b> they want 24 hours. Answer with 72, as above.',
      '<b>New subprocessors:</b> they want 60 days’ notice; ours is 30. Outside the DPA playbook’s fallback, but not on its not-acceptable list.',
      '<b>Audits:</b> one on-site audit a year on 30 days’ notice. This matches the DPA playbook’s fallback, so we can accept it.',
    ] },
    { t: 'quote', v: 'Internal. Do not send this note to Brightwell.' },
  ] }],
});

const LEGAL_SESSIONS = [

  /* the hero: the request, the playbook, and a note made from both */
  {
    id: 'ses-bw', legal: true, label: 'Brightwell MSA — prep for Fiona’s call', meta: '12m',
    artifact: 'doc-bw-fiona', people: LC_ME,
    messages: [
      { role: 'user', text: 'Where are we on the Brightwell MSA?' },
      { role: 'bot', artifact: null,
        answer: 'Close. Elena sent v4 to Brightwell two days ago, and Marcus Hale says the 150% cap and the 45-day payment terms work.[1] '
          + 'Fiona Grant has one question on the wording of the £3m data super-cap, and Daniel has a call with her tomorrow at 10:00.[2]\n\n'
          + '- **MSA:** v4 is with them. Termination for convenience and the change to the service credit remedy are struck.\n'
          + '- **DPA:** three of their comments are still open: 24-hour breach notice, 60 days’ notice of new subprocessors, and one on-site audit a year.\n'
          + '- **Order Form:** 400 users at £1,550, so £620,000 a year for 36 months, plus £48,000 for implementation.\n\n'
          + 'Salesforce has the deal at £1.86m in Negotiation. Sarah Lin has agreed the payment terms.',
        cites: [
          { source: 'intake', label: 'RQ-1049', title: 'Enterprise MSA for Brightwell Energy · Daniel Okafor, today 09:05' },
          { source: 'outlook', label: 'Email', title: 'Brightwell MSA v4 · Elena Petrova to Marcus Hale and Fiona Grant' },
        ],
        steps: [
          { source: 'intake', query: 'the Brightwell request, its documents and the latest replies', rows: [
            { source: 'intake', title: 'RQ-1049 · Enterprise MSA for Brightwell Energy', meta: 'Elena Petrova' },
            { source: 'doc', title: 'Brightwell Energy — Master Services Agreement', meta: 'v4 · our response' },
            { source: 'doc', title: 'Brightwell Energy — Data Processing Addendum', meta: 'v2 · their comments' },
            { source: 'doc', title: 'Brightwell Energy — Order Form', meta: 'v1 · from Sales' },
          ] },
          { source: 'internal', query: 'emails and the deal record', rows: [
            { source: 'outlook', title: 'Brightwell MSA v4', meta: 'Elena Petrova · 2 days ago' },
            { source: 'salesforce', title: 'Brightwell — enterprise rollout', meta: '£1,860,000 · Negotiation' },
          ] },
          { source: 'think', query: 'Separated what is agreed from what is still open.' },
        ] },

      { role: 'user', text: 'Check v4 against our SaaS playbook.' },
      { role: 'bot', artifact: 'playbook-saas',
        answer: 'Most of v4 is inside the playbook. Three points are not, and one of them needs to change.[1]\n\n'
          + '- **Breach notice is not acceptable.** Clause 5 commits us to notify a personal data breach within 48 hours. The playbook lists a fixed deadline of 48 hours or less as not acceptable; the fallback is 72 hours. Aisha offered 48 hours on the DPA, so the DPA has the same problem.\n'
          + '- **The data super-cap is above the fallback.** The fallback allows a super-cap of up to 2× annual fees, which is £1,240,000 here. v4 offers £3,000,000, about 4.8×. Roger approved it on the request four days ago, so record it as an approved exception.\n'
          + '- **Renewal notice is above the fallback.** v4 has 90 days; the fallback allows up to 60. It is not on the not-acceptable list, and Elena accepted it.\n\n'
          + 'Inside the playbook: the 150% general cap (the fallback allows up to 24 months of fees), 45-day payment, no termination for convenience, service credits as the sole remedy, and England and Wales law for a UK customer.',
        cites: [
          { source: 'playbook', label: 'Playbook', title: 'SaaS subscription agreement · v4 · 10 clauses' },
        ],
        steps: [
          { source: 'playbook', query: 'Read SaaS subscription agreement', count: '10 clauses' },
          { source: 'read', query: 'Brightwell Energy — Master Services Agreement v4', count: '10 clauses' },
          { source: 'think', query: 'Compared each changed clause with the starting position, fallback and not-acceptable wording.' },
        ] },

      { role: 'user', text: 'Write me a note for the call with Fiona.' },
      { role: 'bot', artifact: 'doc-bw-fiona',
        answer: 'Here is a one-page note for Daniel and Elena. It explains the two caps, says what Fiona is most likely to ask, gives wording to offer if she wants it clearer, '
          + 'and moves breach notice to 72 hours before anything is signed.\n\n'
          + 'Two things need a person before the call: Roger should confirm whether the £3m is per contract year, and Aisha should agree to 72 hours. Nothing has been sent.',
        cites: null,
        steps: [
          { source: 'read', query: 'Clause 8, Limitation of Liability, in v4', count: 'p. 4' },
          { source: 'skill', query: 'Call note — what was asked, what it says, what to offer', count: 'applied' },
          { source: 'doc', query: 'Wrote the call note', count: '1 page' },
        ] },
    ],
  },

  /* one position across two deals */
  {
    id: 'ses-breach', legal: true, label: 'Breach notice — what we can agree', meta: '1h',
    artifact: 'playbook-dpa', people: LC_ME,
    messages: [
      { role: 'user', text: 'Harbor Retail and Brightwell both want short breach notice. What can we agree?' },
      { role: 'bot', artifact: 'playbook-dpa',
        answer: '72 hours at the shortest. The DPA and SaaS playbooks say the same thing.[1][2]\n\n'
          + '- **Starting position:** notice without undue delay, with no fixed deadline.\n'
          + '- **Fallback:** without undue delay and in any event within 72 hours of becoming aware.\n'
          + '- **Not acceptable:** a fixed deadline of 48 hours or less, or notice of suspected incidents that are not confirmed breaches.\n\n'
          + '**Brightwell** asked for 24 hours, and our MSA v4 offers 48, which is still not acceptable (RQ-1049, Elena).\n\n'
          + '**Harbor Retail** asked for 48 hours in their redline of our DPA (RQ-1043, Grace).\n\n'
          + 'Give both the same answer, 72 hours, so the two deals stay consistent.',
        cites: [
          { source: 'playbook', label: 'DPA', title: 'Data processing addendum · Personal data breach notification' },
          { source: 'playbook', label: 'SaaS', title: 'SaaS subscription agreement · Data protection and security' },
        ],
        steps: [
          { source: 'playbook', query: 'Read Data processing addendum', count: '25 clauses' },
          { source: 'playbook', query: 'Read SaaS subscription agreement', count: '10 clauses' },
          { source: 'intake', query: 'open requests that negotiate breach notice', rows: [
            { source: 'intake', title: 'RQ-1049 · Enterprise MSA for Brightwell Energy', meta: '24 hours asked · 48 offered' },
            { source: 'intake', title: 'RQ-1043 · Harbor Retail’s changes to our DPA', meta: '48 hours asked' },
          ] },
          { source: 'think', query: 'Both asks fall in the not-acceptable range.' },
        ] },

      { role: 'user', text: 'Who agreed 48 hours on Brightwell?' },
      { role: 'bot', artifact: null,
        answer: 'Aisha Rahman, in a note on the DPA five days ago: 24 hours was not something we could commit to, and 48 hours was.[1] '
          + 'Elena carried 48 hours into clause 5 of MSA v4, which went to Brightwell two days ago.\n\n'
          + 'Nothing is signed, so it can still move to 72 hours. Raise it with Aisha before Daniel’s call with Fiona Grant tomorrow.',
        cites: [
          { source: 'intake', label: 'RQ-1049', title: 'Aisha Rahman · note on Brightwell Energy — DPA v2' },
        ],
        steps: [
          { source: 'intake', query: 'notes and versions on RQ-1049 that mention breach notice', rows: [
            { source: 'intake', title: 'Aisha Rahman · note on the DPA', meta: '5 days ago' },
            { source: 'doc', title: 'Brightwell Energy — Master Services Agreement', meta: 'v4 · clause 5' },
          ] },
        ] },
    ],
  },

  /* a review table, asked a question; three documents in the data room are newer than the table */
  {
    id: 'ses-northwind', legal: true, label: 'Northwind — who can walk away', meta: '3h',
    artifact: 'rtable-northwind', people: LC_ME,
    messages: [
      { role: 'user', text: 'If we buy Northwind, which of their contracts let the other side walk away or say no?' },
      { role: 'bot', artifact: 'rtable-northwind',
        answer: 'Two can terminate, and three need to consent first.[1] This includes three documents Grace added to the data room on 19 Nov, which the review table has not synced yet.[2]\n\n'
          + '**Can terminate**\n\n'
          + '- **Ostrava Bank** may terminate on a change of control, under its DORA obligations (Order Form, Sch. 2, 4.1).\n'
          + '- **Brightwell AB**, the Stockholm reseller: either party may terminate on 90 days’ notice after a change of control (12.2).\n\n'
          + '**Need consent first**\n\n'
          + '- **Sentinel Health:** Northwind must get consent before a change of control, and going ahead without it is a material breach (16.4).\n'
          + '- **Northgate Foods:** consent needed, not to be unreasonably withheld (17.3). This is one of the new documents.\n'
          + '- **Corvid Maps:** the map SDK licence cannot transfer by change of control without consent (11.1). It is a supplier, but the product depends on it.\n\n'
          + '**Notice only:** Harbor Retail (30 days), Vantage (30 days) and Calder Analytics (14 days).',
        cites: [
          { source: 'doc', label: 'Review table', title: 'Northwind acquisition: material contracts · change of control' },
          { source: 'sharepoint', label: 'Data room', title: 'Northwind acquisition — data room · 3 new documents' },
        ],
        steps: [
          { source: 'internal', query: 'Northwind data room', rows: [
            { source: 'sharepoint', title: 'Northwind acquisition — data room', meta: '3 new since the last sync' },
          ] },
          { source: 'read', query: 'Northwind acquisition: material contracts', count: 'Change of control column' },
          { source: 'read', query: 'Amendment 2, Northgate Foods MSA, Pennant payroll agreement', count: '3 new documents' },
          { source: 'think', query: 'Grouped the contracts by what a change of control lets the other side do.' },
        ] },

      { role: 'user', text: 'I thought Harbor Retail could terminate?' },
      { role: 'bot', artifact: null,
        answer: 'It could, under clause 18.2 of the MSA, and the review table still says so. Amendment 2 deletes clause 18.2 and replaces it with 30 days’ notice after a change of control.[1] '
          + 'It also extends the term to 31 March 2029.\n\n'
          + 'Harbor Retail is Northwind’s largest contract, worth £1.9m a year, so this changes the deal. Press **Sync** on the review table to bring the amendment and the other two new documents in.',
        cites: [
          { source: 'doc', label: 'Amendment 2', title: 'Amendment 2 – Harbor Retail MSA.pdf · clauses 2 and 3, pp. 1–2' },
        ],
        steps: [
          { source: 'read', query: 'Amendment 2 – Harbor Retail MSA.pdf', count: '4 pages' },
          { source: 'read', query: 'Customer MSA – Harbor Retail.pdf', count: 'clause 18.2, p. 27' },
        ] },
    ],
  },

  /* a deadline we already missed, and what is left */
  {
    id: 'ses-suppliers', legal: true, label: 'Supplier renewals before June', meta: '1d',
    artifact: 'rtable-supplier-renewals', people: LC_ME,
    messages: [
      { role: 'user', text: 'Which supplier contracts renew in the next two quarters, and when is notice due?' },
      { role: 'bot', artifact: 'rtable-supplier-renewals',
        answer: 'Two have a date that matters, and one of those dates has passed.[1]\n\n'
          + '- **Brightline Hosting** renews on 14 January 2027 for 12 months. Notice to stop it was due by 16 October 2026. Brightline can also change its prices on 60 days’ notice from the next renewal.\n'
          + '- **Halden Packaging** runs to 30 June 2027. To decline a further extension, we must give notice by 31 March 2027.\n'
          + '- **Ironclad Logistics** ends on 30 September 2028 with no automatic renewal, so nothing is due.\n'
          + '- **Kestrel Freight** is not signed yet. Their draft lets them change prices on 30 days’ notice; that is part of the review in RQ-1040.',
        cites: [
          { source: 'doc', label: 'Review table', title: 'Supplier renewals: next two quarters · 4 documents' },
        ],
        steps: [
          { source: 'read', query: 'Supplier renewals: next two quarters', count: '4 documents' },
          { source: 'think', query: 'Sorted by the date notice is due.' },
        ] },

      { role: 'user', text: 'What can we do about Brightline?' },
      { role: 'bot', artifact: null,
        answer: 'We cannot stop the renewal under clause 3.2, because the notice window has closed. Tom Becker has already asked legal to try, in RQ-1045, which is with Elena.\n\n'
          + 'What is left is negotiation. Any price change needs 60 days’ notice under clause 7.4, so ask Brightline to hold this year’s price or agree a shorter renewal term. '
          + 'Matt flagged the missed date on the review table on 6 Nov.',
        cites: null,
        steps: [
          { source: 'intake', query: 'requests about Brightline', rows: [
            { source: 'intake', title: 'RQ-1045 · Stop the Brightline hosting contract renewing', meta: 'Elena Petrova' },
          ] },
          { source: 'read', query: 'Brightline Hosting – Master Agreement.pdf', count: 'clauses 3.2 and 7.4' },
        ] },
    ],
  },
];
