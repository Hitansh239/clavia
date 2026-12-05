/* ================================================================
   Settings — the Settings design from the Clavia Fields prototype
   (artifact 3dKkbZ6i, 5 Dec): Fields, Lawyers, Request Form, Routing
   rules, Complexity, SLA, Approvals and Obligations.

   The page is kept whole in settings-proto.html and shown in a frame
   over the whole window, as in the design: Settings has its own side
   list and no app rail. Its "Back to app" returns to the page you
   opened Settings from. It replaces the older settings.js page, whose
   code stays for now.
================================================================ */

const SPX = { el: null, prev: null };
window.SPX = SPX;   // the frame's Back to app calls parent.SPX.back()

/* remember where Settings was opened from, so Back to app goes there */
addEventListener('hashchange', (e) => {
  const was = (e.oldURL.split('#')[1] || '');
  const now = location.hash.slice(1);
  if (/^settings/.test(now) && !/^settings/.test(was)) SPX.prev = was;
});

SPX.back = () => {
  const to = SPX.prev && !/^settings/.test(SPX.prev) ? SPX.prev : 'home';
  if (location.hash.slice(1) === to) go(to); else location.hash = to;
};

function settingsProtoView() {
  if (!SPX.el) {
    SPX.el = h('div', { class: 'spx-root', style: 'position: fixed; inset: 0; z-index: 900; background: #fff; display: flex' },
      h('iframe', { class: 'spx-frame', src: 'settings-proto.html#settings/fields/ik', title: 'Settings', style: 'flex: 1; width: 100%; height: 100%; border: 0; display: block' }));
  }
  return SPX.el;
}

/* loaded before app.js, which registers it as 'settings' */
