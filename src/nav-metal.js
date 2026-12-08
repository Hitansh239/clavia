/* ==================================================================
   Match the shared Clavia prototype (4 Dec 2026): metallic nav icons.
   The prototype strokes its main nav icons with a champagne-to-grey
   gradient (#metal, 0.9px line). Our sprite paths set stroke="currentColor",
   which a <use> copy cannot override, so the main nav icons are copied
   inline from the sprite and stroked with the same gradient in match.css.
================================================================== */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  /* the prototype's gradient runs 3→21 on a 24 grid; our sprite is a 16 grid, so 2→14 */
  defs.innerHTML = '<defs><linearGradient id="metal" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="14" y2="14">' +
    '<stop offset="0" stop-color="#ececec"/><stop offset=".45" stop-color="#cfcfcf"/><stop offset="1" stop-color="#9c9c9c"/></linearGradient></defs>';
  document.body.prepend(defs);

  const inline = (root) => {
    root.querySelectorAll('svg.ico > use').forEach((u) => {
      const sym = document.querySelector((u.getAttribute('href') || '').replace(/^(?!#)/, '#'));
      if (!sym || sym.tagName.toLowerCase() !== 'symbol') return;
      const svg = u.parentNode;
      svg.setAttribute('viewBox', sym.getAttribute('viewBox') || '0 0 16 16');
      /* carry the symbol's own fill="none" and line caps, or the shapes fill black inside */
      ['fill', 'stroke-linecap', 'stroke-linejoin'].forEach((a) => { const v = sym.getAttribute(a); if (v) svg.setAttribute(a, v); });
      svg.innerHTML = sym.innerHTML;
      svg.classList.add('mt'); svg.setAttribute('width', '16'); svg.setAttribute('height', '16');
    });
  };
  const run = () => { const n = document.getElementById('navPrimary'); if (n) inline(n); };
  const start = () => {
    run();
    const n = document.getElementById('navPrimary');
    if (n) new MutationObserver(run).observe(n, { childList: true, subtree: true });
  };
  /* in dev the sprite arrives by fetch; wait for it */
  const wait = () => document.querySelector('symbol[id^="i-"]') ? start() : setTimeout(wait, 60);
  wait();
})();

/* 4 Dec: the Create New Playbook / Agent / … pages use the New Chat composer.
   cxAdoptPrep swaps the page's textarea for the New Chat field before initComposer;
   the old textarea stays as a stand-in, so the page's own code (ta.value, ta.disabled,
   ta.focus, its input listeners) keeps working against the new field.
   cxAdoptMount adds @, Improve, Dictate, Prompts and the + menu, as on New Chat. */
function cxAdoptPrep(page) {
  const old = page.querySelector('.ask textarea');
  if (!old || typeof cxPrep !== 'function' || typeof HX_ON === 'undefined' || !HX_ON) return;
  const start = old.value;
  cxPrep(page);
  const el = page.querySelector('.ask .cetx'); if (!el) return;
  el.value = start;
  Object.defineProperty(old, 'value', { get: () => el.value, set: (v) => { el.value = v; } });
  let off = false;
  Object.defineProperty(old, 'disabled', { get: () => off, set: (v) => { off = !!v; el.contentEditable = off ? 'false' : 'true'; } });
  old.focus = (o) => el.focus(o);
  el.addEventListener('input', () => old.dispatchEvent(new Event('input')));
}
function cxAdoptMount(page, composer) {
  if (typeof homeExtras === 'function' && page.querySelector('.ask .cetx')) homeExtras(page, composer);
}

/* 4 Dec: the white rail (see match.css). ?rail=white or ?rail=green, remembered */
const RAIL_WHITE_DEFAULT = false;
(() => {
  const q = new URLSearchParams(location.search).get('rail');
  if (q === 'white' || q === 'green') localStorage.setItem('clavia-rail', q);
  const white = (localStorage.getItem('clavia-rail') || (RAIL_WHITE_DEFAULT ? 'white' : 'green')) === 'white';
  if (!white) return;
  document.documentElement.classList.add('rail-white');
  /* the quill in the brand: the green one on paper, not the cream one for the dark rail */
  let tries = 0;
  const swap = () => {
    const s = document.querySelector('.rail .brand-symbol');
    if (!s || typeof quillEl !== 'function' || !s.classList.contains('cq-t-rail')) { if (++tries < 80) setTimeout(swap, 60); return; }
    s.replaceWith(quillEl('static', { tone: 'paper', cls: 'brand-symbol' }));
  };
  swap();
})();
