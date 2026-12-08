/* ── Word: the document opened in Microsoft Word, with the Clavia add-in open beside it (3 Dec) ──
   "Open in Word" on a request's document opens #word/<request>/<doc>/<version>/<pane> in a new tab.
   It is the live request, not a copy: the same document and the same Playbook · Ask Clavia · Comments
   pane as Intake, so every click there works here. Word mode puts Word's window round it — the title
   bar, the ribbon with the Clavia button, the page on Word's grey canvas, the status bar — and hides
   Clavia's own rail and document bar. Nothing is opened in the real Word. */
const WD_ON = true;
/* 7 Dec: in Word the Playbook pane opens on suggestion cards (the clauses that match a playbook position,
   each with its recommended wording to Apply as a tracked change, or Ignore) instead of the run's
   verdict bar and clause list. false brings the run view back. */
const WD_SUGGEST = false;

const WD_I = (d, w = 18) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const WD = { id: null, pane: 'playbook', chrome: null };

/* the address of one document in Word */
function mxWordHref(r, docId, v, pane) {
  return `${location.pathname}#word/${encodeURIComponent(r.id)}/${encodeURIComponent(docId)}/${v}/${pane || 'playbook'}`;
}
function mxOpenWord(r, docId, v, pane) {
  const href = mxWordHref(r, docId, v, pane);
  /* a new tab, like Word opening; where the browser blocks new tabs, Word opens in this tab instead */
  let w = null;
  try { w = window.open(href, '_blank'); } catch (e) { w = null; }
  if (!w) location.assign(href);
}
/* the red light closes Word: the tab it opened in, or back to the request when it opened in this tab */
function wdClose() {
  if (window.opener) window.close();
  setTimeout(() => {
    if (window.closed) return;
    location.replace(`${location.pathname}#intake/${encodeURIComponent(WD.id || '')}`);
    location.reload();
  }, 120);
}

function wordRoute(hash) {
  const m = WD_ON && /^word\/([^/]+)(?:\/([^/]+))?(?:\/(\d+))?(?:\/(playbook|ask|comments))?$/.exec(hash);
  if (!m) return false;
  /* our own address, written back after a move inside: not a new request to open */
  if (WD.hash === hash) return true;
  const list = mxIntake();   /* first: it makes the showcase request in a fresh browser */
  const id = m[1] === 'showcase' ? mxData().showcaseId : decodeURIComponent(m[1]);
  const r = list.find(x => x.id === id);
  if (!r) return false;
  const docs = mxDocuments(r);
  const d = docs.find(x => x.id === decodeURIComponent(m[2] || '')) || docs[0];
  if (!d) return false;
  const v = Math.min(+m[3] || d.versions.length, d.versions.length);
  let pane = m[4] || 'playbook';
  /* Playbook and Ask Clavia open on any document: its latest round, or its latest version read against the playbook */
  WD.id = r.id; WD.pane = pane;
  document.body.dataset.word = 'true';
  wdChrome();
  MX.intake.open = r.id; MX.intake.tab = 'docs'; state.rqDocHidden = false;
  if (pane === 'comments') { MX.intake.round = null; MX.intake.roundTab = null; state.rqCmtPanel = true; MX.intake.focus = { doc: d.id, v }; }
  else { MX.intake.round = d.id; MX.intake.roundTab = pane; }
  go('intake');
  return true;
}

/* after every move inside (a tab in the pane, a version, a comment), keep Word's address, title and status in step */
if (WD_ON && typeof go === 'function') {
  const go0 = go;
  go = function (...a) { const out = go0.apply(this, a); if (document.body.dataset.word === 'true') requestAnimationFrame(wdSync); return out; };
}

function wdSync() {
  if (!WD.chrome) return;
  const jv = document.querySelector('.view .jv'), rq = document.querySelector('.view .rqp');
  /* the document's name, as Word's title bar shows the file */
  let name = '';
  if (jv) name = jv.querySelector('.jv-name')?.textContent || '';
  else if (rq) { const n = rq.querySelector('.rqp-doc-n')?.textContent || '', ver = rq.querySelector('.rqp-ver')?.textContent.trim() || ''; name = `${n}${ver ? ' ' + ver : ''}`; }
  const r = mxIntake().find(x => x.id === WD.id);
  const file = (name || 'Document').replace(/[’']s changes to the /i, ' – ').replace(/,\s*(v\d+)$/, ' $1');
  WD.chrome.querySelector('.wdx-file').textContent = r?.counterparty && !file.includes(r.counterparty.split(' ')[0]) ? `${r.counterparty.replace(/ (Ltd|plc|Inc\.?|LLC|GmbH)$/i, '')} – ${file}` : file;
  document.title = `${WD.chrome.querySelector('.wdx-file').textContent} — Word`;
  /* the pane: which of its three it is on, and whether it is open at all */
  const pane = jv ? (MX.intake.roundTab || 'playbook') : 'comments';
  const paneOn = jv ? !document.body.classList.contains('wd-pane-off') : !!rq?.querySelector('.rqp-right.has-cmts') && !document.body.classList.contains('wd-pane-off');
  document.body.classList.toggle('wd-no-pane', !paneOn);
  WD.chrome.querySelectorAll('.wdx-claviab').forEach(b => b.setAttribute('aria-pressed', String(paneOn)));
  const d = jv ? null : rq && ((n) => mxDocuments(r).find(x => x.title === n || x.title.replace(/\.\w+$/, '') === n || x.title.includes(n)))(rq.querySelector('.rqp-doc-n')?.textContent || '');
  WD.hash = `word/${encodeURIComponent(WD.id)}${MX.intake.round ? '/' + encodeURIComponent(MX.intake.round) : d ? '/' + encodeURIComponent(d.id) : ''}/${pane}`;
  history.replaceState(null, '', '#' + WD.hash);
  wdStatus();
}

/* Word's status bar: page, words, language, track changes, zoom */
function wdStatus() {
  const page = document.querySelector('.view .jv-paper, .view .rqp-page'), sc = document.querySelector('.view .jv-docpane, .view .rqp-scroll');
  const bar = WD.chrome?.querySelector('.wdx-status-l'); if (!bar || !page) return;
  const words = (page.innerText.replace(/\s+/g, ' ').trim().match(/\S+/g) || []).length;
  const per = 1056, pages = Math.max(1, Math.round(page.offsetHeight / per));
  const at = sc ? Math.min(pages, Math.max(1, Math.floor((sc.scrollTop + sc.clientHeight / 3) / per) + 1)) : 1;
  const track = !!page.querySelector('del, ins, .jv-del, .jv-ins, s');
  bar.replaceChildren(...[`Page ${at} of ${pages}`, `${words.toLocaleString('en-GB')} words`, 'English (United Kingdom)', track ? 'Track Changes: On' : null, 'Accessibility: Good to go']
    .filter(Boolean).map(t => h('span', {}, t)));
  if (sc && !sc._wd) { sc._wd = true; sc.addEventListener('scroll', () => requestAnimationFrame(wdStatus), { passive: true }); }
}

/* the window: title bar, ribbon tabs, the Home ribbon, the add-in pane's title, the status bar */
function wdChrome() {
  if (WD.chrome) return;
  const ib = (label, svg, cls = '', run) => h('button', { class: 'wdx-ib ' + cls, type: 'button', 'aria-label': label, 'data-tip': label, html: svg, onclick: run || (() => {}) });
  const sm = (label, inner, cls = '') => h('button', { class: 'wdx-sm ' + cls, type: 'button', 'aria-label': label, 'data-tip': label }, inner);
  const dd = (text, w) => h('button', { class: 'wdx-dd', type: 'button', style: w ? `width:${w}px` : null }, h('span', {}, text), h('span', { class: 'wdx-dd-c', html: WD_I('<path d="m7 10 5 5 5-5"/>', 12) }));
  const grp = (label, ...kids) => h('div', { class: 'wdx-grp' }, h('div', { class: 'wdx-grp-b' }, ...kids), label ? h('div', { class: 'wdx-grp-l' }, label) : null);
  const big = (label, svg, cls = '', run) => h('button', { class: 'wdx-big ' + cls, type: 'button', onclick: run || (() => {}) }, h('span', { class: 'wdx-big-i', html: svg }), h('span', { class: 'wdx-big-t' }, label));
  const togglePane = () => {
    const jv = document.querySelector('.view .jv'), rq = document.querySelector('.view .rqp');
    const off = document.body.classList.contains('wd-pane-off') || document.body.classList.contains('wd-no-pane');
    if (off) { document.body.classList.remove('wd-pane-off'); if (rq && !rq.querySelector('.rqp-right.has-cmts')) rq.querySelector('.rqp-cmt-btn')?.click(); }
    else document.body.classList.add('wd-pane-off');
    if (jv) jv.querySelector('.jv-ws')?.classList.toggle('wd-closed', !off);
    requestAnimationFrame(wdSync);
  };
  const styles = [['Normal', 'wdx-st-n'], ['No Spacing', 'wdx-st-n'], ['Heading 1', 'wdx-st-h1'], ['Heading 2', 'wdx-st-h2'], ['Title', 'wdx-st-t']];
  const top = h('header', { class: 'wdx-top' },
    /* the title bar */
    h('div', { class: 'wdx-title' },
      h('div', { class: 'wdx-tl' }, h('button', { class: 'wdx-light is-r', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', onclick: wdClose }), h('span', { class: 'wdx-light is-y' }), h('span', { class: 'wdx-light is-g' })),
      h('div', { class: 'wdx-qa' },
        h('span', { class: 'wdx-auto' }, 'AutoSave', h('span', { class: 'wdx-sw', 'aria-hidden': 'true' }, h('span', {}, 'On'))),
        ib('Home', WD_I('<path d="M4 11 12 4l8 7M6 9.5V20h12V9.5"/>', 16)),
        ib('Save', WD_I('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', 16)),
        ib('Undo', WD_I('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 16)),
        ib('Redo', WD_I('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', 16)),
        ib('More', WD_I('<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>', 16))),
      h('div', { class: 'wdx-name' }, h('img', { src: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz48c3ZnIGlkPSJ1dWlkLTcwZDM1MWMzLTlkNTItNGQ5Yy1iZjg3LWExZjBhOGViNTg1NiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayIgdmlld0JveD0iMCAwIDM1IDM2Ij4KPHRpdGxlPk1pY3Jvc29mdCBXb3JkIDIwMjUgbG9nbyAtIEJyYW5kbG9nb3MubmV0PC90aXRsZT48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtZWQyYThlYjgtZmNlMC00YmRlLTk1MmItODZlYzhlMjQxZWU5IiBjeD0iLTYxOS4yOSIgY3k9IjQ4OC44NCIgZng9Ii02MTkuMjkiIGZ5PSI0ODguODQiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjk0OTUuNzQgOTg4NS44OSkgc2NhbGUoNDcuNTcgLTIwLjE1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjE4IiBzdG9wLWNvbG9yPSIjMTY1N2Y0Ii8+PHN0b3Agb2Zmc2V0PSIuNTciIHN0b3AtY29sb3I9IiMwMDM2YzQiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0idXVpZC0wNzk0MzU4MC02NDNlLTQ2MTEtYjEwMi1mMWZjODY4YmQwMTMiIHgxPSI1IiB5MT0iOTciIHgyPSIyNy45NyIgeTI9Ijk3IiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMTE2KSBzY2FsZSgxIC0xKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzY2YzBmZiIvPjxzdG9wIG9mZnNldD0iLjI2IiBzdG9wLWNvbG9yPSIjMDA5NGYwIi8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtNDkwMWU5NWMtNTRiMS00ZDhiLWJmMTQtMGU5YzdiYjkwYjg3IiBjeD0iLTYzNy43MiIgY3k9IjUxNy45OCIgZng9Ii02MzcuNzIiIGZ5PSI1MTcuOTgiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTQwMDE3Ljk2IC0xMjIyNS4zNCkgcm90YXRlKDEzMy41NSkgc2NhbGUoMjkuMzYgLTcyLjMyKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjE0IiBzdG9wLWNvbG9yPSIjZDQ3MWZmIi8+PHN0b3Agb2Zmc2V0PSIuODMiIHN0b3AtY29sb3I9IiM1MDlkZjUiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJ1dWlkLTk5ODhiOTc0LTA3ZmUtNDdlZS05OTE5LTM2NjBjNDViZjE1MCIgY3g9Ii02MTEuNzYiIGN5PSI1MTQuMTgiIGZ4PSItNjExLjc2IiBmeT0iNTE0LjE4IiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC01MjIzNC41NyAxMTQxMS40Nykgcm90YXRlKDkwKSBzY2FsZSgxOC42MiAtMTAxLjY1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjI4IiBzdG9wLWNvbG9yPSIjNGYwMDZmIiBzdG9wLW9wYWNpdHk9IjAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM0ZjAwNmYiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0idXVpZC0wOTgzNzE0ZC02ZWZlLTQyMDMtYjhkYS0xNzBmMzhmZTcyMjUiIHgxPSI1IiB5MT0iMTA3LjIyIiB4Mj0iMzUiIHkyPSIxMDYuNzIiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMTYpIHNjYWxlKDEgLTEpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjOWRlYWZmIi8+PHN0b3Agb2Zmc2V0PSIuMiIgc3RvcC1jb2xvcj0iIzNiZDVmZiIvPjwvbGluZWFyR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJ1dWlkLWNhMmViMWMzLTRmNjItNDcxOS04ODBhLTc1YzMzNjI1Yzg3YiIgY3g9Ii02NTAuMjciIGN5PSI1MTUuMzQiIGZ4PSItNjUwLjI3IiBmeT0iNTE1LjM0IiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNjkyMS40NyAtMzEwODkuNDIpIHJvdGF0ZSgxNjYuODUpIHNjYWxlKDI5LjQ5IC03MC42NCkiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9Ii4wNiIgc3RvcC1jb2xvcj0iI2U0YTdmZSIvPjxzdG9wIG9mZnNldD0iLjU0IiBzdG9wLWNvbG9yPSIjZTRhN2ZlIiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0idXVpZC1iMDI5ODU0NC00NTI5LTQwZTktOGMyNy01N2E1NTAxZmUzOTAiIGN4PSItNjAwLjgiIGN5PSI1MTUuNTgiIGZ4PSItNjAwLjgiIGZ5PSI1MTUuNTgiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTM2My41IDE3ODc4Ljk5KSByb3RhdGUoNDUpIHNjYWxlKDIyLjYzIC0yMi42MykiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9Ii4wOCIgc3RvcC1jb2xvcj0iIzM2N2FmMiIvPjxzdG9wIG9mZnNldD0iLjg3IiBzdG9wLWNvbG9yPSIjMDAxYThmIi8+PC9yYWRpYWxHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtNmYyNTg5OWYtZmNiNS00MTQxLWFiMDctYjYxYTI1YmY5M2ZmIiBjeD0iLTU5OC4wNCIgY3k9IjU1Ny4yNCIgZng9Ii01OTguMDQiIGZ5PSI1NTcuMjQiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTcxMDUuMTIgNjcyNC42KSByb3RhdGUoOTApIHNjYWxlKDExLjIgLTEyLjc3KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjU5IiBzdG9wLWNvbG9yPSIjMjc2M2U1IiBzdG9wLW9wYWNpdHk9IjAiLz48c3RvcCBvZmZzZXQ9Ii45NyIgc3RvcC1jb2xvcj0iIzU4YWFmZSIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9Ik01LDI3LjA5bDE0LTE3LjA5LDE2LDExLjExdjExLjM5YzAsMS45My0xLjU3LDMuNS0zLjUsMy41SDExYy0zLjMxLDAtNi0yLjY5LTYtNnYtMi45MVoiIHN0eWxlPSJmaWxsOnVybCgjdXVpZC1lZDJhOGViOC1mY2UwLTRiZGUtOTUyYi04NmVjOGUyNDFlZTkpOyIvPjxwYXRoIGQ9Ik01LDE1LjA0YzAtMi40OSwyLjAxLTQuNSw0LjUtNC41aDIwLjM5bDUuMTEtMi41NHYxMi41YzAsMS45My0xLjU3LDMuNS0zLjUsMy41SDExYy0zLjMxLDAtNiwyLjY5LTYsNnYtMTQuOTZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtMDc5NDM1ODAtNjQzZS00NjExLWIxMDItZjFmYzg2OGJkMDEzKTsiLz48cGF0aCBkPSJNNSwxNS4wNGMwLTIuNDksMi4wMS00LjUsNC41LTQuNWgyMC4zOWw1LjExLTIuNTR2MTIuNWMwLDEuOTMtMS41NywzLjUtMy41LDMuNUgxMWMtMy4zMSwwLTYsMi42OS02LDZ2LTE0Ljk2WiIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLTQ5MDFlOTVjLTU0YjEtNGQ4Yi1iZjE0LTBlOWM3YmI5MGI4Nyk7IGZpbGwtb3BhY2l0eTouNjsiLz48cGF0aCBkPSJNNSwxNS4wNGMwLTIuNDksMi4wMS00LjUsNC41LTQuNWgyMC4zOWw1LjExLTIuNTR2MTIuNWMwLDEuOTMtMS41NywzLjUtMy41LDMuNUgxMWMtMy4zMSwwLTYsMi42OS02LDZ2LTE0Ljk2WiIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLTk5ODhiOTc0LTA3ZmUtNDdlZS05OTE5LTM2NjBjNDViZjE1MCk7IGZpbGwtb3BhY2l0eTouMTsiLz48cGF0aCBkPSJNNSw2QzUsMi42OSw3LjY5LDAsMTEsMGgyMC41YzEuOTMsMCwzLjUsMS41NywzLjUsMy41djVjMCwxLjkzLTEuNTcsMy41LTMuNSwzLjVIMTFjLTMuMzEsMC02LDIuNjktNiw2VjZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtMDk4MzcxNGQtNmVmZS00MjAzLWI4ZGEtMTcwZjM4ZmU3MjI1KTsiLz48cGF0aCBkPSJNNSw2QzUsMi42OSw3LjY5LDAsMTEsMGgyMC41YzEuOTMsMCwzLjUsMS41NywzLjUsMy41djVjMCwxLjkzLTEuNTcsMy41LTMuNSwzLjVIMTFjLTMuMzEsMC02LDIuNjktNiw2VjZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtY2EyZWIxYzMtNGY2Mi00NzE5LTg4MGEtNzVjMzM2MjVjODdiKTsgZmlsbC1vcGFjaXR5Oi44OyIvPjxyZWN0IHk9IjE3IiB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHJ4PSIzLjI1IiByeT0iMy4yNSIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLWIwMjk4NTQ0LTQ1MjktNDBlOS04YzI3LTU3YTU1MDFmZTM5MCk7Ii8+PHJlY3QgeT0iMTciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgcng9IjMuMjUiIHJ5PSIzLjI1IiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtNmYyNTg5OWYtZmNiNS00MTQxLWFiMDctYjYxYTI1YmY5M2ZmKTsgZmlsbC1vcGFjaXR5Oi42NTsiLz48cGF0aCBkPSJNMTMuNDksMjAuNDNsLTEuOTcsOS4xNGgtMi4zNXMtMS4xNi01LjQ4LTEuMTYtNS40OGwtMS4yMiw1LjQ5aC0yLjM4bC0xLjg5LTkuMTRoMS45NGwxLjE3LDYuMDMsMS4xNi02LjAzaDIuMzhsMS4yMSw2LjAzLDEuMTQtNi4wM2gxLjk3WiIgc3R5bGU9ImZpbGw6I2ZmZjsiLz48L3N2Zz4=', alt: '' }), h('span', { class: 'wdx-file' }, 'Document'),
        h('span', { class: 'wdx-saved' }, '· Saved to SharePoint'), h('span', { html: WD_I('<path d="m7 10 5 5 5-5"/>', 12) })),
      h('div', { class: 'wdx-tr' },
        h('label', { class: 'wdx-search' }, h('span', { html: WD_I('<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', 14) }), h('input', { type: 'text', placeholder: 'Search (Cmd + Ctrl + U)', 'aria-label': 'Search' })),
        mxFace(USER.name, 'pb-av wdx-me'))),
    /* the ribbon's tabs, with Comments, Editing and Share at the right */
    h('div', { class: 'wdx-tabs' },
      h('nav', { class: 'wdx-tabs-l' }, ...['Home', 'Insert', 'Draw', 'Design', 'Layout', 'References', 'Mailings', 'Review', 'View', 'Clavia'].map((t, i) =>
        h('button', { class: 'wdx-tab' + (i === 0 ? ' is-on' : ''), type: 'button', onclick: (e) => { if (t === 'Clavia') return togglePane(); top.querySelectorAll('.wdx-tab').forEach(b => b.classList.toggle('is-on', b === e.currentTarget)); } }, t))),
      h('div', { class: 'wdx-tabs-r' },
        h('button', { class: 'wdx-pill', type: 'button', onclick: () => { const rq = document.querySelector('.view .rqp'); if (rq) rq.querySelector('.rqp-right.has-cmts') ? null : rq.querySelector('.rqp-cmt-btn')?.click(); else document.querySelector('.view .jv-ptabs button:last-child')?.click(); document.body.classList.remove('wd-pane-off'); requestAnimationFrame(wdSync); } },
          h('span', { html: WD_I('<path d="M5 5h14v10H9l-4 4z"/>', 15) }), 'Comments'),
        h('button', { class: 'wdx-pill', type: 'button' }, h('span', { html: WD_I('<path d="M4 20h4L19 9l-4-4L4 16z"/>', 15) }), 'Editing', h('span', { html: WD_I('<path d="m7 10 5 5 5-5"/>', 11) })),
        h('button', { class: 'wdx-share', type: 'button' }, h('span', { html: WD_I('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v6h14v-6"/>', 15) }), 'Share'))),
    /* the Home ribbon */
    h('div', { class: 'wdx-ribbon' },
      grp(null, big('Paste', WD_I('<rect x="6" y="5" width="12" height="16" rx="1.5"/><path d="M9 5V3.5h6V5"/><path d="M9 11h6M9 15h4"/>', 26), 'is-paste'),
        h('div', { class: 'wdx-col' }, ib('Cut', WD_I('<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 16 17 4M16 16 7 4"/>', 15)), ib('Copy', WD_I('<rect x="8" y="8" width="11" height="12" rx="1.5"/><path d="M5 16V5.5A1.5 1.5 0 0 1 6.5 4H15"/>', 15)), ib('Format Painter', WD_I('<rect x="5" y="4" width="12" height="5" rx="1"/><path d="M17 6.5h2v5h-7v3M12 14.5V20"/>', 15)))),
      h('span', { class: 'wdx-sep' }),
      grp(null,
        h('div', { class: 'wdx-rows' },
          h('div', { class: 'wdx-row' }, dd('Aptos (Body)', 138), dd('12', 54), sm('Increase Font Size', h('span', { class: 'wdx-t' }, 'A', h('sup', {}, '^'))), sm('Decrease Font Size', h('span', { class: 'wdx-t' }, 'A', h('sup', {}, 'ˇ'))), sm('Change Case', h('span', { class: 'wdx-t' }, 'Aa')), sm('Clear Formatting', h('span', { class: 'wdx-t wdx-clear' }, 'A'))),
          h('div', { class: 'wdx-row' }, sm('Bold', h('b', { class: 'wdx-t' }, 'B')), sm('Italic', h('i', { class: 'wdx-t wdx-it' }, 'I')), sm('Underline', h('u', { class: 'wdx-t' }, 'U')), sm('Strikethrough', h('s', { class: 'wdx-t' }, 'ab')),
            sm('Subscript', h('span', { class: 'wdx-t' }, 'x', h('sub', {}, '2'))), sm('Superscript', h('span', { class: 'wdx-t' }, 'x', h('sup', {}, '2'))),
            sm('Text Highlight Color', h('span', { class: 'wdx-t wdx-hl' }, 'ab')), sm('Font Color', h('span', { class: 'wdx-t wdx-fc' }, 'A'))))),
      h('span', { class: 'wdx-sep' }),
      grp(null,
        h('div', { class: 'wdx-rows' },
          h('div', { class: 'wdx-row' }, ib('Bullets', WD_I('<circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/><path d="M9 7h11M9 12h11M9 17h11"/>', 16)), ib('Numbering', WD_I('<path d="M4 6h2v4M4 10h3M4 14h3l-3 4h3M10 7h10M10 12h10M10 17h10"/>', 16)), ib('Multilevel List', WD_I('<path d="M4 6h6M7 12h8M10 18h10"/>', 16)),
            ib('Decrease Indent', WD_I('<path d="M4 5h16M10 10h10M10 14h10M4 19h16M7 9.5 4.5 12 7 14.5"/>', 16)), ib('Increase Indent', WD_I('<path d="M4 5h16M10 10h10M10 14h10M4 19h16M4.5 9.5 7 12l-2.5 2.5"/>', 16)), ib('Show Paragraph Marks', '<span class="wdx-t">¶</span>')),
          h('div', { class: 'wdx-row' }, ib('Align Left', WD_I('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', 16), 'is-on'), ib('Center', WD_I('<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', 16)), ib('Align Right', WD_I('<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>', 16)), ib('Justify', WD_I('<path d="M4 6h16M4 10h16M4 14h16M4 18h16"/>', 16)),
            ib('Line and Paragraph Spacing', WD_I('<path d="M10 6h10M10 12h10M10 18h10M5 5v14M3 7l2-2 2 2M3 17l2 2 2-2"/>', 16)), ib('Borders', WD_I('<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="2 2.5"/><path d="M4 20h16"/>', 16))))),
      h('span', { class: 'wdx-sep' }),
      grp(null, h('div', { class: 'wdx-styles' }, ...styles.map(([t, c], i) => h('button', { class: 'wdx-style' + (i === 0 ? ' is-on' : ''), type: 'button' }, h('span', { class: 'wdx-style-s ' + c }, 'AaBbCcDd'), h('span', { class: 'wdx-style-n' }, t)))),
        big('Styles Pane', WD_I('<path d="M5 5h14M5 10h14M5 15h8M5 20h8"/><path d="m15 17 2 2 4-4"/>', 22))),
      h('span', { class: 'wdx-sep' }),
      grp(null, big('Dictate', WD_I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>', 22)), big('Editor', WD_I('<path d="M4 18 12 4l8 14"/><path d="M7.5 13h9"/><path d="m14 19 2 2 4-4"/>', 22)), big('Add-ins', WD_I('<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><path d="M16.5 13v7M13 16.5h7"/>', 22))),
      h('span', { class: 'wdx-sep' }),
      /* the add-in's own button: opens and closes the Clavia pane */
      grp(null, h('button', { class: 'wdx-big wdx-claviab', type: 'button', 'aria-pressed': 'true', onclick: togglePane },
        h('span', { class: 'wdx-big-i wdx-claviai' }, quillEl('static', { cls: 'wdx-q' })), h('span', { class: 'wdx-big-t' }, 'Clavia')))));
  /* the Simplified ribbon (3 Dec: "more vertical space for the plugin"): Word's one-line ribbon, the default here;
     the chevron at the ribbon's right switches between it and the Classic one, as in Word */
  const flip = () => { document.body.classList.toggle('wd-simple'); try { localStorage.setItem('wdSimple', document.body.classList.contains('wd-simple') ? '1' : '0'); } catch (e) {} requestAnimationFrame(wdStatus); };
  const flipBtn = (cls) => h('button', { class: 'wdx-flip ' + cls, type: 'button', 'aria-label': 'Ribbon Layout', 'data-tip': cls === 'is-up' ? 'Simplified Ribbon' : 'Classic Ribbon', onclick: flip,
    html: WD_I(cls === 'is-up' ? '<path d="m7 14 5-5 5 5"/>' : '<path d="m7 10 5 5 5-5"/>', 14) });
  const one = (label, svg) => ib(label, svg);
  const simple = h('div', { class: 'wdx-ribbon wdx-ribbon-s' },
    one('Paste', WD_I('<rect x="6" y="5" width="12" height="16" rx="1.5"/><path d="M9 5V3.5h6V5"/>', 17)), h('span', { class: 'wdx-dd-c wdx-s-c', html: WD_I('<path d="m7 10 5 5 5-5"/>', 11) }),
    h('span', { class: 'wdx-sep' }),
    dd('Aptos (Body)', 128), dd('12', 50),
    h('span', { class: 'wdx-sep' }),
    sm('Bold', h('b', { class: 'wdx-t' }, 'B')), sm('Italic', h('i', { class: 'wdx-t wdx-it' }, 'I')), sm('Underline', h('u', { class: 'wdx-t' }, 'U')),
    sm('Text Highlight Color', h('span', { class: 'wdx-t wdx-hl' }, 'ab')), sm('Font Color', h('span', { class: 'wdx-t wdx-fc' }, 'A')),
    h('span', { class: 'wdx-sep' }),
    one('Bullets', WD_I('<circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/><path d="M9 7h11M9 12h11M9 17h11"/>', 16)),
    one('Numbering', WD_I('<path d="M4 6h2v4M4 10h3M4 14h3l-3 4h3M10 7h10M10 12h10M10 17h10"/>', 16)),
    ib('Align Left', WD_I('<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', 16), 'is-on'),
    h('span', { class: 'wdx-sep' }),
    dd('Normal', 110), one('Styles Pane', WD_I('<path d="M5 5h14M5 10h14M5 15h8M5 20h8"/><path d="m15 17 2 2 4-4"/>', 16)),
    h('span', { class: 'wdx-sep' }),
    one('Dictate', WD_I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>', 16)),
    one('Editor', WD_I('<path d="M4 18 12 4l8 14"/><path d="M7.5 13h9"/><path d="m14 19 2 2 4-4"/>', 16)),
    one('More Options', WD_I('<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>', 16)),
    h('span', { class: 'pb-grow' }),
    h('button', { class: 'wdx-sbtn wdx-claviab', type: 'button', 'aria-pressed': 'true', onclick: togglePane },
      h('span', { class: 'wdx-claviai is-s' }, quillEl('static', { cls: 'wdx-q' })), 'Clavia'),
    h('span', { class: 'wdx-sep' }), flipBtn('is-down'));
  top.append(simple);
  top.querySelector('.wdx-ribbon:not(.wdx-ribbon-s)').append(h('span', { class: 'pb-grow' }), flipBtn('is-up'));
  let simpleOn = true; try { simpleOn = localStorage.getItem('wdSimple') !== '0'; } catch (e) {}
  document.body.classList.toggle('wd-simple', simpleOn);
  /* the add-in pane's own title, as Office draws it over every add-in */
  const ph = h('div', { class: 'wdx-ph' }, h('span', { class: 'wdx-ph-n' }, quillEl('static', { cls: 'wdx-ph-q' }), 'Clavia'), h('span', { class: 'pb-grow' }),
    ib('Task Pane Options', WD_I('<path d="m7 10 5 5 5-5"/>', 14)),
    ib('Close', WD_I('<path d="M6 6l12 12M18 6 6 18"/>', 14), '', togglePane));
  const status = h('footer', { class: 'wdx-status' }, h('div', { class: 'wdx-status-l' }),
    h('div', { class: 'wdx-status-r' },
      h('span', { class: 'wdx-focus', html: WD_I('<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>', 14) }), 'Focus',
      h('span', { class: 'wdx-views' }, h('span', { class: 'is-on', html: WD_I('<rect x="6" y="4" width="12" height="16" rx="1"/><path d="M9 8h6M9 11h6M9 14h4"/>', 14) }), h('span', { html: WD_I('<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 9h18"/>', 14) })),
      h('span', { class: 'wdx-zoom' }, '−', h('span', { class: 'wdx-zoom-t' }, h('span', { class: 'wdx-zoom-k' })), '+'), '100%'));
  WD.chrome = h('div', { class: 'wdx' }, top, ph, status);
  document.body.append(WD.chrome);
  addEventListener('resize', () => requestAnimationFrame(wdStatus));
}

/* 7 Dec: the built app has the sprite inline, so it boots before this file loads and a #word/ link
   landed on Home ("the mock URL is not working"). Open the address it arrived with. */
if (WD_ON && typeof window.BOOT_HASH === 'string' && /^word\//.test(window.BOOT_HASH) && document.body.dataset.word !== 'true') wordRoute(window.BOOT_HASH);
