/* ================================================================
   Review Tables — its own rail item after Repository (29 Nov), as on
   clavia-ten.

   The screens are the Review Tables design (artifact "Supplier Renewal
   Review"), kept whole in review-tables.html and shown in a frame here.
   That page hides its own rail inside Clavia, so only the review tables
   part shows: the list, a table, its document view and its chat.

   One frame for the session, so a table you opened is still there when
   you go elsewhere and come back.
================================================================ */

const RTB = { el: null };

function reviewTablesView() {
  if (!RTB.el) {
    RTB.el = h('div', { class: 'rtb-root', style: 'flex: 1; min-height: 0; display: flex' },
      h('iframe', { class: 'rtb-frame', src: 'review-tables.html', title: 'Review Tables', style: 'flex: 1; width: 100%; min-height: 0; border: 0; display: block' }));
  }
  return RTB.el;
}

/* loaded before app.js, which registers it as 'tables' before it routes the address */
