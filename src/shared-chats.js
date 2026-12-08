/* ------------------------------------------------------------------
   Three saved chats from the shared Clavia prototype (7 Dec).

   "Mimic the chat flows of this and add it in the session as history …
   these journeys as is … should be presaved."

   The journeys are the prototype's own: proto/journeys.html is a copy of
   that artifact, opened in a frame with ?embed (no sidebar of its own, no
   feature guide, the green theme) and ?saved (played to its end with no
   motion, each question answered the way the demo does). Nothing in them
   is rebuilt here; this file only puts them in History.

     · Mark up the Northwind MSA: playbook + a file from this laptop, and
       the redlined MSA in the document editor (toolbar, tracked changes,
       Playbook · Changes · Comments)
     · What changed between v2 and their markup: two versions, a comparison
     · Mutual NDA from the deal sheet: draft with the values in a spreadsheet

   JR_ON = false takes them out of History.
   Loaded before app.js; app.js spreads LEGAL_SESSIONS into SESSIONS.
------------------------------------------------------------------ */

const JR_ON = true;
const JOURNEYS = [
  { id: 'jr-markup', flow: 'flow-markup', label: 'Mark up the Northwind MSA against the SaaS playbook', meta: '5m' },
  { id: 'jr-compare', flow: 'flow-compare', label: 'What changed between v2 and the markup they sent back', meta: '25m' },
  { id: 'jr-draft', flow: 'flow-draft', label: 'Draft a mutual NDA for Northwind from the deal sheet', meta: '40m' },
];
const JR = { cur: null };

if (JR_ON && typeof LEGAL_SESSIONS !== 'undefined') {
  LEGAL_SESSIONS.unshift(...JOURNEYS.map(j => ({ id: j.id, legal: true, label: j.label, meta: j.meta, journey: j.flow })));
}

/* the chat, as the prototype draws it, filling the room a chat has */
function jrView() {
  const j = JR.cur;
  if (!j) return h('div', {});
  return h('div', { class: 'jr-wrap' },
    h('iframe', { class: 'jr-frame', title: j.label, src: `proto/journeys.html?embed&saved#chat/${j.journey}` }));
}
