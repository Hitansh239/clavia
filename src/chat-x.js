/* ==================================================================
   chat-x.js — the conversation page in the shared prototype's look (4 Dec)

   CHX_ON is the switch. On, it sets html.chx (every rule in chat-x.css hangs
   off it), gives the composer in a chat the home composer's controls and
   menus (composer-x.js, docked the way the prototype docks it), lets a step
   of the working open to show what it found, and draws the prototype's line
   icons on the turn actions. Off, nothing here runs and the page is as it was.
================================================================== */
const CHX_ON = true;
if (CHX_ON) document.documentElement.classList.add('chx');

/* before initComposer: the textarea becomes composer-x's box */
function chxPrep(el) {
  if (!CHX_ON || typeof cxPrep !== 'function') return;
  const wrap = el && el.querySelector('.askwrap');
  if (wrap && wrap.querySelector('.ask textarea')) cxPrep(wrap);
}

/* after initComposer: the home controls, then + and Improve under the box (.cmpu .dk) */
function chxMount(el, comp) {
  if (!CHX_ON || typeof homeExtras !== 'function') return;
  const wrap = el && el.querySelector('.askwrap'), ask = wrap && wrap.querySelector('.ask');
  if (!ask || !ask.querySelector('.cetx') || ask.dataset.cx) return;
  homeExtras(wrap, comp);
  const under = wrap.querySelector('.hx-under'); if (!under) return;
  const dk = document.createElement('span'); dk.className = 'chx-dk';
  [ask.querySelector('.plus .iconbtn'), ask.querySelector('.hx-pen')].forEach(b => b && dk.append(b));
  under.prepend(dk);
}

/* a step with results opens to show them, one at a time or all */
document.addEventListener('click', (e) => {
  if (!CHX_ON) return;
  const hd = e.target.closest('.thread .step:not(.step-line) > .step-head'); if (!hd) return; const st = hd.parentNode;
  st.classList.toggle('chx-open');
  const body = st.closest('.trace-body');
  if (body && body.closest('.trace')?.dataset.open === 'true') {
    const was = body.style.transition; body.style.transition = 'none';
    body.style.height = 'auto'; const hgt = body.scrollHeight; body.style.height = hgt + 'px';
    void body.offsetHeight; body.style.transition = was;
  }
});

/* Open, the working takes the height of what is in it, so a row that wraps when the
   document pane narrows the chat is never cut off; the app's height animation still
   runs when you open or fold it (chx-anim holds the pixel height for that moment). */
document.addEventListener('click', (e) => {
  if (!CHX_ON) return;
  const hd = e.target.closest('.thread .trace-head'); if (!hd) return;
  const tr = hd.closest('.trace'), body = tr && tr.querySelector('.trace-body'); if (!body) return;
  if (tr.dataset.open === 'true') { const px = body.offsetHeight; tr.classList.add('chx-anim'); body.style.height = px + 'px'; void body.offsetHeight; }
  else tr.classList.add('chx-anim');
  clearTimeout(tr._chx); tr._chx = setTimeout(() => tr.classList.remove('chx-anim'), 700);
}, true);
document.addEventListener('transitionend', (e) => {
  if (e.propertyName !== 'height' || !e.target.matches?.('.trace-body')) return;
  e.target.closest('.trace')?.classList.remove('chx-anim');
});

/* the prototype's line icons on what you can do to a turn */
const CHX_IC = (() => {
  const S = (d, w = 1.5) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return {
    Copy: S('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>'),
    Retry: S('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>'),
    Edit: S('<path d="M14.5 5.5l4 4L9 19H5v-4z"/>'),
    More: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg>',
  };
})();
function chxDress() {
  document.querySelectorAll('.thread .msg-act:not([data-chx])').forEach(b => {
    b.dataset.chx = '1'; const k = b.getAttribute('aria-label'); if (CHX_IC[k]) b.innerHTML = CHX_IC[k];
  });
  document.querySelectorAll('.thread-head .icon-btn-canvas[aria-label="More actions"]:not([data-chx])').forEach(b => { b.dataset.chx = '1'; b.innerHTML = CHX_IC.More; });
}
if (CHX_ON) {
  let q = 0;
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; chxDress(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
}
