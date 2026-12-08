/* ==================================================================
   A template, made and changed in chat (16 Nov)

   The same shape as a playbook: Describe a template drafts it, then the
   conversation opens on the left with the template beside it as an
   artifact. Ask for a change in the chat and it lands as a new version;
   type straight into the template and the current version keeps up.
   Publish lives in the pane's header, as it does for a playbook.

   Scripted for now: the asks below are read from the words, the way a
   playbook's are. Anything else is answered honestly, not faked.
================================================================== */

const TPL = { flash: null };
const TPL_SES = {};
const tplArtId = (t) => 'template-' + t.id;
const tplSnap = (t) => structuredClone({ name: t.name, fields: t.fields, body: t.body, blank: t.blank || null });

/* a template made before this had a version number but no history. As a playbook does (19 Nov), the history
   is laid out up to the number it already had (Mutual NDA is v4), each earlier version a little shorter:
   its last sections not yet written, and only the fields those sections use. Something made here starts at 1. */
const TPL_HISTORY_NAMES = ['First draft', 'Comments from Finance', 'Second draft', 'Changes from Sales', 'Final wording', 'Final wording'];
function tplEnsureVersions(t) {
  /* opened before 19 Nov, a seeded template was given a one-version history and lost its number: lay it out again */
  const V = Math.max(1, (typeof MX_TPL_VER !== 'undefined' && MX_TPL_VER[t.id]) || 1);
  if (Array.isArray(t.versions) && t.versions.length < V && t.versions.every(v => v.when === 'Just now' && v.by === 'Assistant')) t.versions = null;
  /* histories laid out before the names changed (19 Nov) take the new ones */
  t.versions?.forEach((v, i) => { if (v.name === 'Approved wording' || v.name === 'Current wording') v.name = TPL_HISTORY_NAMES[i] || v.name; });
  if (Array.isArray(t.versions) && t.versions.length) { if (t.published === undefined && t.status === 'live') t.published = t.versions.length - 1; return; }
  const end = new Date(t.updated || Date.now());
  t.versions = [];
  for (let k = 1; k <= V; k++) {
    const snap = tplSnap(t);
    if (k < V) {
      const heads = snap.body.map((b, i) => b.h !== undefined ? i : -1).filter(i => i > 0);
      const cut = heads[Math.max(0, heads.length - (V - k))];
      if (cut) snap.body = snap.body.slice(0, cut);
      const text = snap.body.map(b => b.h ?? b.p).join(' ');
      snap.fields = snap.fields.filter(f => text.includes('{{' + f.key + '}}'));
    }
    const when = new Date(end.getTime() - (V - k) * (19 * 864e5 + 97 * 6e4));   // a different hour each time
    t.versions.push({ name: TPL_HISTORY_NAMES[Math.min(k - 1, TPL_HISTORY_NAMES.length - 1)],
      when: V === 1 ? 'Just now' : (isNaN(when) ? 'Earlier' : pbWhen(when.toISOString())),
      by: V === 1 ? 'Assistant' : (k % 2 ? (t.owner || USER.name) : 'Assistant'), snap });
  }
  t.version = t.synced = V;
  /* a published seed is published at its latest version, as a playbook is */
  if (t.published == null && t.status === 'live') t.published = V - 1;
}

/* a hand edit keeps the newest version in step with the page */
function tplSync(t) {
  tplEnsureVersions(t);
  t.versions[t.versions.length - 1].snap = tplSnap(t);
}

/* a change asked for in the chat: made, then kept as a new version */
function tplBump(t, meta, change) {
  change?.(t);
  t.updated = mxNow();
  t.versions.push({ when: 'Just now', by: 'Assistant', ...meta, snap: tplSnap(t) });
  t.version = t.synced = t.versions.length;
  tplLog(t, { who: 'Clavia', ev: 'version', what: `saved v${t.versions.length}`, v: t.versions.length, name: meta?.name });
  save();
  tplArtifact(t).vi = t.versions.length - 1;
  return t.versions.length;
}

/* Restore is the artifact system's: it adds a copy of an older version as
   the newest. The template follows it the next time it is drawn. */
function tplFollowRestore(t) {
  if ((t.synced || t.versions.length) >= t.versions.length) return;
  const snap = structuredClone(t.versions[t.versions.length - 1].snap);
  Object.assign(t, { name: snap.name, fields: snap.fields, body: snap.body, blank: snap.blank || null });
  t.versions[t.versions.length - 1].snap = tplSnap(t);
  t.version = t.synced = t.versions.length;
  t.updated = mxNow(); save();
}

/* ── the artifact ─────────────────────────────────────────────── */

function tplArtifact(t) {
  tplEnsureVersions(t);
  const id = tplArtId(t);
  let a = ARTIFACTS[id];
  if (!a) {
    a = ARTIFACTS[id] = {
      id, kind: 'template', tplId: t.id, ext: 'docx',
      get name() { return mxTemplate(this.tplId)?.name || 'Untitled template'; },
      set name(v) { const x = mxTemplate(this.tplId); if (x) { x.name = v; x.updated = mxNow(); tplSync(x); save(); } },
      session: () => tplSession(mxTemplate(a.tplId)),
      onPublish: (btn, repaint) => tplPublishPop(mxTemplate(a.tplId), btn, repaint),
      pubInfo: () => tplPubInfo(mxTemplate(a.tplId)),
    };
  }
  a.versions = t.versions;
  if (a.vi != null && a.vi >= t.versions.length) a.vi = null;
  return a;
}

function tplArtifactById(id) {
  const m = /^template-(.+)$/.exec(id);
  const t = m && mxTemplate(m[1]);
  return t ? tplArtifact(t) : null;
}

/* Read it full screen, as a playbook opens (19 Nov): the list behind it, its address its own. */
function tplView(t) {
  const a = tplArtifact(t);
  a.vi = null;
  if (state.view !== 'templates' || MX.templates.open) { MX.templates.open = null; go('templates'); }
  openArtifact(a, { full: true });
  setArtifactHash(a);
}

/* Change it: the conversation on the left, the template beside it. */
function tplEditInChat(t, intro) {
  const a = tplArtifact(t);
  a.vi = null;
  openSession(tplSession(t, intro));
  queueMicrotask(() => openArtifact(a));
}

/* the side's fold button in the header: off (19 Nov), the handle on the side's edge does it. True puts it back. */
const TPL_HEAD_TOGGLE = false;
const TPL_USE_CTA = false;
function tplRender(a) {
  const t = mxTemplate(a.tplId);
  if (!t) return h('div', { class: 'pbv-gone' }, 'This template has been deleted.');
  tplEnsureVersions(t);
  tplFollowRestore(t);
  const latest = isCurrentVersion(a);
  const body = latest
    ? templatePage(t, false, { pane: true, onEdit: () => tplSync(t) })
    : templatePage(structuredClone(versionOf(a).snap), false, { pane: true, ro: true, tpl: t });
  /* just uploaded and still being read (20 Nov): the page says so until it is done; then its placeholders light up */
  if (latest && body.classList?.contains('mx-tpl')) {
    body.dataset.tplId = t.id;
    if (typeof tpnBusy === 'function' && tpnBusy(t)) tpnBusyPage(t, body);
    else if (typeof TPN !== 'undefined' && TPN.reveal === t.id) { TPN.reveal = null; body.classList.add('is-reveal'); setTimeout(() => body.classList.remove('is-reveal'), 1600); }
  }
  /* a change made from the chat is shown where it happened */
  const f = TPL.flash;
  TPL.flash = null;
  if (f && latest) requestAnimationFrame(() => {
    let el = null;
    if (f.field) {
      el = body.querySelector(`.mx-chip[data-key="${f.field}"]`);
      body.querySelector(`.mx-fi[data-key="${f.field}"]`)?.classList.add('is-flash');
      body.querySelectorAll(`.mx-chip[data-key="${f.field}"]`).forEach(c => c.classList.add('is-hit'));
    } else if (f.heading) {
      el = [...body.querySelectorAll('.mx-doc-h')].find(x => x.textContent.trim() === f.heading);
      el?.classList.add('is-flash');
    } else if (f.title) {
      el = body.querySelector('.mx-doc-title');
      el?.classList.add('is-flash');
    }
    el?.scrollIntoView({ block: 'center' });
  });
  /* opened from the list: the way back to it, and the template's own actions beside Publish.
     Beside a chat it keeps its mark and the panel's own controls, as a playbook does. */
  const listed = state.view === 'templates';
  /* the field list's fold button, in the header beside the way back (19 Nov): one place whether the list is
     open or folded, so nothing moves and the side's tabs keep its whole width */
  const tog = TPL_HEAD_TOGGLE && body.__toggleSide ? h('button', { class: 'pbv-icon tpl-side-tog', type: 'button', html: PBV_PANEL }) : null;
  if (tog) {
    const say = () => { const on = body.__sideShown(); tog.dataset.tip = on ? 'Hide Side Panel' : 'Show Side Panel'; tog.setAttribute('aria-label', tog.dataset.tip); tog.setAttribute('aria-pressed', String(!on)); };
    tog.onclick = () => { body.__toggleSide(); say(); };
    say();
  }
  /* comments (19 Nov): the icon left of Open in Word; the pane comes in from the right */
  const cmtBtn = listed && body.classList.contains('mx-tpl') ? tplCmtBtn(t, body) : null;
  if (cmtBtn) tplCommentsPane(t, body, { ro: !latest, btn: cmtBtn });
  if (!listed) return { body, lead: [h('span', { class: 'pbv-kind', 'aria-hidden': 'true', html: kindMark('template') }), tog].filter(Boolean) };
  return {
    body,
    lead: [h('button', { class: 'pbv-back', type: 'button', 'aria-label': 'Back to Templates', 'data-tip': 'Back to Templates',
      html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" '
        + 'stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>',
      onclick: () => { closeArtifact?.(); if (state.view !== 'templates') go('templates'); } }), tog].filter(Boolean),
    extras: [cmtBtn, h('button', { class: 'xp-btn tpl-word', type: 'button', onclick: () => { mxTplWord(t); tplLog(t, { ev: 'export', what: `downloaded v${mxTplVer(t)} for Word` }); } },
      h('img', { src: 'data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz48c3ZnIGlkPSJ1dWlkLTcwZDM1MWMzLTlkNTItNGQ5Yy1iZjg3LWExZjBhOGViNTg1NiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIiB4bWxuczp4bGluaz0iaHR0cDovL3d3dy53My5vcmcvMTk5OS94bGluayIgdmlld0JveD0iMCAwIDM1IDM2Ij4KPHRpdGxlPk1pY3Jvc29mdCBXb3JkIDIwMjUgbG9nbyAtIEJyYW5kbG9nb3MubmV0PC90aXRsZT48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtZWQyYThlYjgtZmNlMC00YmRlLTk1MmItODZlYzhlMjQxZWU5IiBjeD0iLTYxOS4yOSIgY3k9IjQ4OC44NCIgZng9Ii02MTkuMjkiIGZ5PSI0ODguODQiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjk0OTUuNzQgOTg4NS44OSkgc2NhbGUoNDcuNTcgLTIwLjE1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjE4IiBzdG9wLWNvbG9yPSIjMTY1N2Y0Ii8+PHN0b3Agb2Zmc2V0PSIuNTciIHN0b3AtY29sb3I9IiMwMDM2YzQiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0idXVpZC0wNzk0MzU4MC02NDNlLTQ2MTEtYjEwMi1mMWZjODY4YmQwMTMiIHgxPSI1IiB5MT0iOTciIHgyPSIyNy45NyIgeTI9Ijk3IiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMTE2KSBzY2FsZSgxIC0xKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzY2YzBmZiIvPjxzdG9wIG9mZnNldD0iLjI2IiBzdG9wLWNvbG9yPSIjMDA5NGYwIi8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtNDkwMWU5NWMtNTRiMS00ZDhiLWJmMTQtMGU5YzdiYjkwYjg3IiBjeD0iLTYzNy43MiIgY3k9IjUxNy45OCIgZng9Ii02MzcuNzIiIGZ5PSI1MTcuOTgiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTQwMDE3Ljk2IC0xMjIyNS4zNCkgcm90YXRlKDEzMy41NSkgc2NhbGUoMjkuMzYgLTcyLjMyKSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjE0IiBzdG9wLWNvbG9yPSIjZDQ3MWZmIi8+PHN0b3Agb2Zmc2V0PSIuODMiIHN0b3AtY29sb3I9IiM1MDlkZjUiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJ1dWlkLTk5ODhiOTc0LTA3ZmUtNDdlZS05OTE5LTM2NjBjNDViZjE1MCIgY3g9Ii02MTEuNzYiIGN5PSI1MTQuMTgiIGZ4PSItNjExLjc2IiBmeT0iNTE0LjE4IiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC01MjIzNC41NyAxMTQxMS40Nykgcm90YXRlKDkwKSBzY2FsZSgxOC42MiAtMTAxLjY1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjI4IiBzdG9wLWNvbG9yPSIjNGYwMDZmIiBzdG9wLW9wYWNpdHk9IjAiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM0ZjAwNmYiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0idXVpZC0wOTgzNzE0ZC02ZWZlLTQyMDMtYjhkYS0xNzBmMzhmZTcyMjUiIHgxPSI1IiB5MT0iMTA3LjIyIiB4Mj0iMzUiIHkyPSIxMDYuNzIiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAxMTYpIHNjYWxlKDEgLTEpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjOWRlYWZmIi8+PHN0b3Agb2Zmc2V0PSIuMiIgc3RvcC1jb2xvcj0iIzNiZDVmZiIvPjwvbGluZWFyR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJ1dWlkLWNhMmViMWMzLTRmNjItNDcxOS04ODBhLTc1YzMzNjI1Yzg3YiIgY3g9Ii02NTAuMjciIGN5PSI1MTUuMzQiIGZ4PSItNjUwLjI3IiBmeT0iNTE1LjM0IiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC0yNjkyMS40NyAtMzEwODkuNDIpIHJvdGF0ZSgxNjYuODUpIHNjYWxlKDI5LjQ5IC03MC42NCkiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9Ii4wNiIgc3RvcC1jb2xvcj0iI2U0YTdmZSIvPjxzdG9wIG9mZnNldD0iLjU0IiBzdG9wLWNvbG9yPSIjZTRhN2ZlIiBzdG9wLW9wYWNpdHk9IjAiLz48L3JhZGlhbEdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0idXVpZC1iMDI5ODU0NC00NTI5LTQwZTktOGMyNy01N2E1NTAxZmUzOTAiIGN4PSItNjAwLjgiIGN5PSI1MTUuNTgiIGZ4PSItNjAwLjgiIGZ5PSI1MTUuNTgiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTM2My41IDE3ODc4Ljk5KSByb3RhdGUoNDUpIHNjYWxlKDIyLjYzIC0yMi42MykiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9Ii4wOCIgc3RvcC1jb2xvcj0iIzM2N2FmMiIvPjxzdG9wIG9mZnNldD0iLjg3IiBzdG9wLWNvbG9yPSIjMDAxYThmIi8+PC9yYWRpYWxHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9InV1aWQtNmYyNTg5OWYtZmNiNS00MTQxLWFiMDctYjYxYTI1YmY5M2ZmIiBjeD0iLTU5OC4wNCIgY3k9IjU1Ny4yNCIgZng9Ii01OTguMDQiIGZ5PSI1NTcuMjQiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoLTcxMDUuMTIgNjcyNC42KSByb3RhdGUoOTApIHNjYWxlKDExLjIgLTEyLjc3KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iLjU5IiBzdG9wLWNvbG9yPSIjMjc2M2U1IiBzdG9wLW9wYWNpdHk9IjAiLz48c3RvcCBvZmZzZXQ9Ii45NyIgc3RvcC1jb2xvcj0iIzU4YWFmZSIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9Ik01LDI3LjA5bDE0LTE3LjA5LDE2LDExLjExdjExLjM5YzAsMS45My0xLjU3LDMuNS0zLjUsMy41SDExYy0zLjMxLDAtNi0yLjY5LTYtNnYtMi45MVoiIHN0eWxlPSJmaWxsOnVybCgjdXVpZC1lZDJhOGViOC1mY2UwLTRiZGUtOTUyYi04NmVjOGUyNDFlZTkpOyIvPjxwYXRoIGQ9Ik01LDE1LjA0YzAtMi40OSwyLjAxLTQuNSw0LjUtNC41aDIwLjM5bDUuMTEtMi41NHYxMi41YzAsMS45My0xLjU3LDMuNS0zLjUsMy41SDExYy0zLjMxLDAtNiwyLjY5LTYsNnYtMTQuOTZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtMDc5NDM1ODAtNjQzZS00NjExLWIxMDItZjFmYzg2OGJkMDEzKTsiLz48cGF0aCBkPSJNNSwxNS4wNGMwLTIuNDksMi4wMS00LjUsNC41LTQuNWgyMC4zOWw1LjExLTIuNTR2MTIuNWMwLDEuOTMtMS41NywzLjUtMy41LDMuNUgxMWMtMy4zMSwwLTYsMi42OS02LDZ2LTE0Ljk2WiIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLTQ5MDFlOTVjLTU0YjEtNGQ4Yi1iZjE0LTBlOWM3YmI5MGI4Nyk7IGZpbGwtb3BhY2l0eTouNjsiLz48cGF0aCBkPSJNNSwxNS4wNGMwLTIuNDksMi4wMS00LjUsNC41LTQuNWgyMC4zOWw1LjExLTIuNTR2MTIuNWMwLDEuOTMtMS41NywzLjUtMy41LDMuNUgxMWMtMy4zMSwwLTYsMi42OS02LDZ2LTE0Ljk2WiIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLTk5ODhiOTc0LTA3ZmUtNDdlZS05OTE5LTM2NjBjNDViZjE1MCk7IGZpbGwtb3BhY2l0eTouMTsiLz48cGF0aCBkPSJNNSw2QzUsMi42OSw3LjY5LDAsMTEsMGgyMC41YzEuOTMsMCwzLjUsMS41NywzLjUsMy41djVjMCwxLjkzLTEuNTcsMy41LTMuNSwzLjVIMTFjLTMuMzEsMC02LDIuNjktNiw2VjZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtMDk4MzcxNGQtNmVmZS00MjAzLWI4ZGEtMTcwZjM4ZmU3MjI1KTsiLz48cGF0aCBkPSJNNSw2QzUsMi42OSw3LjY5LDAsMTEsMGgyMC41YzEuOTMsMCwzLjUsMS41NywzLjUsMy41djVjMCwxLjkzLTEuNTcsMy41LTMuNSwzLjVIMTFjLTMuMzEsMC02LDIuNjktNiw2VjZaIiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtY2EyZWIxYzMtNGY2Mi00NzE5LTg4MGEtNzVjMzM2MjVjODdiKTsgZmlsbC1vcGFjaXR5Oi44OyIvPjxyZWN0IHk9IjE3IiB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHJ4PSIzLjI1IiByeT0iMy4yNSIgc3R5bGU9ImZpbGw6dXJsKCN1dWlkLWIwMjk4NTQ0LTQ1MjktNDBlOS04YzI3LTU3YTU1MDFmZTM5MCk7Ii8+PHJlY3QgeT0iMTciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgcng9IjMuMjUiIHJ5PSIzLjI1IiBzdHlsZT0iZmlsbDp1cmwoI3V1aWQtNmYyNTg5OWYtZmNiNS00MTQxLWFiMDctYjYxYTI1YmY5M2ZmKTsgZmlsbC1vcGFjaXR5Oi42NTsiLz48cGF0aCBkPSJNMTMuNDksMjAuNDNsLTEuOTcsOS4xNGgtMi4zNXMtMS4xNi01LjQ4LTEuMTYtNS40OGwtMS4yMiw1LjQ5aC0yLjM4bC0xLjg5LTkuMTRoMS45NGwxLjE3LDYuMDMsMS4xNi02LjAzaDIuMzhsMS4yMSw2LjAzLDEuMTQtNi4wM2gxLjk3WiIgc3R5bGU9ImZpbGw6I2ZmZjsiLz48L3N2Zz4=', alt: '', 'aria-hidden': 'true' }), 'Open in Word')],
    /* Use Template in the header is off for now (19 Nov); TPL_USE_CTA = true puts it back */
    trail: !TPL_USE_CTA ? [] : [h('button', { class: 'xp-btn tpl-use', type: 'button',
      onclick: () => { closeArtifact?.(); mxOpen('templates', t.id + '/use'); } }, 'Use Template')],
  };
}

/* ── the conversation it is made in ───────────────────────────── */

/* #chat/tpl-ses-<id>: back to the template's conversation after a reload */
function tplSessionRoute(id) {
  const m = /^tpl-ses-(.+)$/.exec(id);
  const t = m && mxTemplate(m[1]);
  if (!t) return false;
  tplEditInChat(t);
  return true;
}

function tplSession(t, intro) {
  if (!t) return null;
  tplEnsureVersions(t);
  const id = 'tpl-ses-' + t.id;
  if (TPL_SES[id] && !intro) return TPL_SES[id];
  const a = tplArtifact(t);
  TPL_SES[id] = {
    id, artifact: a.id, label: t.name || 'Untitled template', meta: 'now',
    people: [{ name: USER.name, online: true, owner: true }],
    messages: intro || [
      { role: 'user', text: `Let's work on the ${t.name || 'untitled'} template.` },
      { role: 'bot', answer: tplSummary(t), cites: null,
        steps: [{ source: 'template', query: 'Read ' + (t.name || 'the template'), count: mxPlural(t.fields.length, 'field') }],
        suggest: tplSuggest(t) },
    ],
  };
  return TPL_SES[id];
}

const tplSections = (t) => t.body.filter(b => b.h !== undefined && b.h.trim()).length;

function tplSummary(t) {
  const v = 'v' + t.versions.length;
  const pub = t.status === 'live' && t.published != null ? `v${t.published + 1} is the published version` : 'it is not published yet';
  return `The template is open beside this chat: ${mxPlural(tplSections(t), 'section')} and ${mxPlural(t.fields.length, 'field')}. `
    + `You are on ${v}, and ${pub}.\n\nTell me what to change and I will save it as a new version. The earlier versions stay in the history.`;
}

/* the intro for a template just drafted from a description or files */
function tplBuiltIntro(t, text, files) {
  return [
    { role: 'user', text: text || `Draft a template from ${files.join(', ')}.`,
      files: files.length ? files.map(name => ({ name })) : null },
    { role: 'bot', cites: null,
      answer: `I drafted ${t.name}: ${mxPlural(tplSections(t), 'section')} and ${mxPlural(t.fields.length, 'field')}. `
        + 'The fields are the blanks someone fills in when they create a document from it.\n\n'
        + 'Read it through before you publish it. Tell me what to add, remove or rename, or type straight into the template.',
      steps: [
        files.length
          ? { source: 'internal', query: 'Read the files', rows: files.map(n => ({ title: n, meta: 'reference' })) }
          : { source: 'think', query: 'Read what the template is for' },
        { source: 'template', query: `Drafted ${mxPlural(tplSections(t), 'section')}`, count: 'v1' },
      ],
      suggest: tplSuggest(t) },
  ];
}

/* the clause a template of this kind most often leaves out, with wording to start from */
const TPL_CLAUSES = {
  'non-solicitation': 'During the term and for twelve months after it ends, neither party will solicit for employment any employee of the other party who worked on the matters covered by this Agreement. General job advertisements are not solicitation.',
  insurance: 'Each party will maintain insurance appropriate to its obligations under this Agreement, including professional indemnity and cyber liability cover, and will provide evidence of it on request.',
  'ai training on personal data': 'The Processor will not use Personal Data, or anything derived from it, to train or improve artificial intelligence or machine learning models without the Controller’s prior written consent.',
  marketing: 'The Reseller may use the Supplier’s name and logo only to market the Products in the Territory, and only in line with the Supplier’s brand guidelines.',
  notices: 'Notices under this Agreement must be in writing and sent to the address of the receiving party set out above, or to another address that party gives in writing.',
  'force majeure': 'Neither party is liable for a delay or failure to perform caused by events outside its reasonable control. If the event lasts more than sixty days, either party may end this Agreement by written notice.',
  assignment: 'Neither party may assign this Agreement without the other party’s prior written consent, except to an Affiliate as part of a reorganisation, on written notice.',
  'data protection': 'Each party will comply with the data protection laws that apply to it. Where one party processes personal data for the other, the parties will sign a data processing agreement first.',
};
const tplMissing = (t) => {
  const s = `${t.name} ${t.description || ''}`;
  return /nda|non-?disclosure|confidential/i.test(s) ? 'non-solicitation'
    : /dpa|data processing|privacy/i.test(s) ? 'AI training on personal data'
    : /reseller|channel|distribut/i.test(s) ? 'marketing'
    : /letter|notice/i.test(s) ? null
    : /order form/i.test(s) ? 'force majeure'
    : 'insurance';
};

function tplSuggest(t) {
  const out = [];
  const miss = tplMissing(t);
  if (miss && !t.body.some(b => (b.h || '').toLowerCase() === miss.toLowerCase())) out.push(`Add a clause on ${miss}`);
  if (!t.fields.some(f => /notice/i.test(f.label))) out.push('Add a field for the notice address');
  const cp = t.fields.find(f => f.key === 'counterparty');
  if (cp && cp.label === 'Counterparty') out.push('Rename the Counterparty field to Other party');
  else if (t.fields[0]) out.push(`Remove the ${t.fields[t.fields.length - 1].label} field`);
  return out.slice(0, 3);
}

/* ── asking for a change ──────────────────────────────────────── */

const tplWords = (s) => (String(s).toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !/^(the|and|for|field|blank|clause|section|this|that|with)$/.test(w));
const tplCap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
const tplClean = (s) => s.trim().replace(/^["“‘']|["”’'.]+$/g, '').trim();

function tplFieldIn(t, text) {
  const ask = new Set(tplWords(text));
  let best = null, score = 0;
  for (const f of t.fields) {
    const hit = tplWords(f.label).filter(w => ask.has(w)).length;
    if (hit > score) { best = f; score = hit; }
  }
  return best;
}
function tplHeadingIn(t, text) {
  const ask = new Set(tplWords(text));
  let best = -1, score = 0;
  t.body.forEach((b, i) => {
    if (b.h === undefined) return;
    const hit = tplWords(b.h).filter(w => ask.has(w)).length;
    if (hit > score) { best = i; score = hit; }
  });
  return best;
}
/* a blank's text turned back into words, for a field that is going */
const tplUnchip = (t, key, label) => {
  for (const b of t.body) for (const k of ['h', 'p']) if (b[k] !== undefined) b[k] = b[k].split(`{{${key}}}`).join(label);
};
/* a new section sits before the last one (usually the governing law and signatures) */
const tplInsertAt = (t) => {
  let last = -1;
  t.body.forEach((b, i) => { if (b.h !== undefined) last = i; });
  return last > 0 ? last : t.body.length;
};

/* What a request does to the template. Each returns the change, what the
   version is called, what to show, and what to say, or null if it is not this kind. */
const TPL_ASKS = [
  { // rename a field
    test: (q) => /\b(rename|call)\b.+\b(field|blank)\b.*\b(to|as)\b|\brename\b.+\bto\b/.test(q),
    run: (t, q, raw) => {
      const m = /(?:rename|call)\s+(?:the\s+)?(.+?)\s+(?:field\s+|blank\s+)?(?:to|as)\s+(.+)$/i.exec(raw);
      if (!m) return null;
      const f = tplFieldIn(t, m[1]);
      if (!f) return null;
      const to = tplCap(tplClean(m[2]));
      return { name: `Renamed ${f.label} to ${to}`, flash: { field: f.key },
        change: () => { f.label = to; },
        say: `Renamed the ${f.label} field to ${to}. Its blanks in the document now read ${to}.` };
    } },
  { // rename the template
    test: (q) => /\b(rename|call)\s+(it|this|the template)\b/.test(q),
    run: (t, q, raw) => {
      const m = /(?:rename|call)\s+(?:it|this|the template)\s+(?:to\s+|as\s+)?(.+)$/i.exec(raw);
      if (!m) return null;
      const to = tplCap(tplClean(m[1]));
      return { name: `Renamed to ${to}`, flash: { title: true },
        change: () => { t.name = to; },
        say: `Renamed the template to ${to}.` };
    } },
  { // remove a field
    test: (q) => /\b(remove|delete|drop)\b.+\b(field|blank)\b/.test(q),
    run: (t, q) => {
      const f = tplFieldIn(t, q);
      if (!f) return null;
      return { name: `Removed ${f.label}`,
        change: () => { t.fields.splice(t.fields.indexOf(f), 1); tplUnchip(t, f.key, f.label); },
        say: `Removed the ${f.label} field. Where it appeared in the document, it is now plain text that reads “${f.label}”.` };
    } },
  { // add a field
    test: (q) => /\badd\b.*\b(field|blank)\b/.test(q),
    run: (t, q, raw) => {
      const m = /(?:field|blank)\s+(?:for|called|named)?\s*(?:the\s+|a\s+|an\s+)?(.+)$/i.exec(raw);
      const label = tplCap(tplClean(m ? m[1] : 'New field'));
      if (!label) return null;
      let key = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';
      while (t.fields.some(f => f.key === key)) key += '_2';
      /* it goes in the paragraph that talks about it, or the opening one */
      const ask = new Set(tplWords(label));
      const paras = t.body.filter(b => b.p !== undefined);
      const near = paras.find(b => tplWords(b.p).some(w => ask.has(w))) || paras.find(b => b.p.includes('{{')) || paras[0];
      return { name: `Added ${label}`, flash: { field: key },
        change: () => {
          t.fields.push({ key, label, hint: '' });
          if (near) near.p = near.p.replace(/\s*$/, '') + ` ${label}: {{${key}}}.`;
          else t.body.push({ p: `${label}: {{${key}}}.` });
        },
        say: `Added a ${label} field, with its blank in the paragraph that starts “${(near?.p || '').split(' ').slice(0, 6).join(' ')}…”.` };
    } },
  { // remove a clause or section
    test: (q) => /\b(remove|delete|drop|take out|cut)\b.+\b(clause|section)\b/.test(q),
    run: (t, q) => {
      const i = tplHeadingIn(t, q);
      if (i < 0) return null;
      let end = i + 1;
      while (end < t.body.length && t.body[end].h === undefined) end++;
      const head = t.body[i].h;
      return { name: `Removed ${head}`,
        change: () => { t.body.splice(i, end - i); },
        say: `Removed the ${head} section and its ${mxPlural(end - i - 1, 'paragraph')}. It is still in the earlier versions if you need it back.` };
    } },
  { // add a clause or section
    test: (q) => /\badd\b.*\b(clause|section)\b/.test(q),
    run: (t, q, raw) => {
      const m = /(?:clause|section)\s+(?:on|for|about|covering|called|named)?\s*(?:the\s+|a\s+|an\s+)?(.+)$/i.exec(raw);
      const subject = m ? tplClean(m[1]) : '';
      if (!subject) return null;
      const head = subject.split(/\s+/).map((w, i) => i && /^(of|on|and|the|to|for|in)$/i.test(w) ? w.toLowerCase() : tplCap(w)).join(' ');
      const known = TPL_CLAUSES[subject.toLowerCase()];
      const p = known || `[Write the terms on ${subject.toLowerCase()} here.]`;
      const at = tplInsertAt(t);
      return { name: `Added ${head}`, flash: { heading: head },
        change: () => { t.body.splice(at, 0, { h: head }, { p }); },
        say: known
          ? `Added a ${head} section with standard wording. Read it before you publish, and change it here or in the template.`
          : `Added a ${head} heading with a placeholder paragraph. Tell me what it should say, or type it straight into the template.` };
    } },
];

function templateTurn(a, prompt) {
  const t = mxTemplate(a.tplId);
  if (!t) return;
  const raw = prompt.trim();
  const q = raw.toLowerCase();
  let spec = null;
  for (const x of TPL_ASKS) { if (x.test(q)) { spec = x.run(t, q, raw); if (spec) break; } }

  const m = { role: 'bot', steps: [], text: '', thinking: true };
  thread.messages.push(m);
  paintThread();
  const step = { source: 'template', query: spec ? spec.name : 'Read the request against the template', count: spec ? 'new version' : 'no change' };
  setTimeout(() => { m.steps.push({ ...step, rows: [], running: true }); renderBot(m); }, 320);
  setTimeout(() => { Object.assign(m.steps[0], step, { running: false }); renderBot(m); }, 1200);
  setTimeout(() => {
    m.thinking = false;
    m.cites = null;
    if (m.traceOpen == null) m.traceOpen = false;
    if (!spec) {
      m.text = 'I could not tell what to change. I can add or remove a section, add, rename or remove a field, '
        + 'or rename the template. Say which, and I will save it as a new version. You can also type straight into the template.';
      m.suggest = tplSuggest(t);
      renderBot(m);
      return;
    }
    const n = tplBump(t, { name: spec.name }, spec.change);
    m.steps[0].count = 'Version ' + n;
    m.text = spec.say;
    m.artifact = a.id;
    renderBot(m);
    TPL.flash = spec.flash || null;
    if (thread.id === 'tpl-ses-' + t.id) thread.title = t.name;
    if (document.getElementById('main')?.dataset.artifact === 'open') openArtifact(a);
  }, 1700);
}

/* ── publishing ───────────────────────────────────────────────── */

function tplPubInfo(t) {
  const last = t.versions.length - 1;
  if (t.status === 'live' && t.published === last) return { state: 'live', label: 'Published', title: `New documents are created from v${last + 1}` };
  if (t.status === 'live' && t.published != null) {
    return { state: 'stale', label: 'Publish', title: `v${last + 1} has changes. New documents are still created from v${t.published + 1}` };
  }
  return { state: 'off', label: 'Publish', title: 'Publish this template so people can create documents from it' };
}

function tplPublishPop(t, anchor, repaint) {
  if (!t) return;
  if (openMenu && openMenu.dataset.for === 'tpl-pub') return closeMenu();
  closeMenu();
  const last = t.versions.length - 1;
  const v = 'v' + (last + 1);
  const already = t.status === 'live' && t.published === last;
  const prev = t.published != null && t.published !== last ? 'v' + (t.published + 1) : null;
  const done = (msg) => { t.updated = mxNow(); save(); repaint(); pbToast(msg); };
  const el = h('div', { class: 'menu pb-pub', role: 'dialog', 'data-for': 'tpl-pub', 'aria-label': 'Publish' },
    h('div', { class: 'pb-pub-t' }, already ? `${v} is published` : `Publish ${v}`),
    h('p', { class: 'pb-pub-p' }, already
      ? 'New documents are created from this version. Change it here and publish again when it is ready.'
      : prev
        ? `New documents are created from ${prev} today. ${v} replaces it; ${prev} stays in the history.`
        : `Once ${v} is published, people can create documents from it in Templates. Earlier versions stay in the history.`),
    h('div', { class: 'pb-pub-acts' },
      already
        ? h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => {
            closeMenu(); t.status = 'draft'; t.published = null; tplLog(t, { ev: 'unpublish', what: `unpublished ${v}`, v: last + 1 }); done('Unpublished. People can no longer create documents from this template.');
          } }, 'Unpublish')
        : h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => closeMenu() }, 'Cancel'),
      already ? null : h('button', { class: 'btn btn--primary', type: 'button', onclick: () => {
        closeMenu(); t.status = 'live'; t.published = last; tplLog(t, { ev: 'publish', what: `published ${v}`, v: last + 1 }); done(`${v} is published.`);
      } }, `Publish ${v}`)));
  document.body.append(el);
  openMenu = el;
  const r = anchor.getBoundingClientRect();
  el.style.top = (r.bottom + 8) + 'px';
  el.style.left = Math.max(12, Math.min(r.right - el.offsetWidth, innerWidth - el.offsetWidth - 12)) + 'px';
  el.classList.add('opening');
  el.addEventListener('click', e => e.stopPropagation());
}

/* ── registering the kind ─────────────────────────────────────── */

RENDER.template = tplRender;
/* the same mark as the Templates list: a sheet with two lines of text, then
   two fields, each a short label and a longer, darker rule to write on */
KIND_ICON.template =
    '<rect x="4.6" y="1.9" width="14.8" height="20.2" rx="2.6" fill="#FCFCFB" stroke="#D8D3CC" stroke-width="1"/>'
  + '<path d="M7.8 6.9h8.4M7.8 9.9h8.4M7.8 13.6h1.8M7.8 16.6h1.8" stroke="#DDD8D1" stroke-width="1" stroke-linecap="round"/>'
  + '<path d="M12 13.6h4.2M12 16.6h4.2" stroke="#C2BBB1" stroke-width="1" stroke-linecap="round"/>';
KIND_LABEL.template = 'Template';
KIND_SHORT.template = 'TEMPLATE';
NOUN.template = 'template';


/* ==================================================================
   The side of a template (19 Nov): three tabs, Fields · Details · Activity.
   Fields is the field list as it was. Details are the template's standard
   properties, each with its mark and a picker; they are a list (TPL_PROPS)
   so a customer's own properties can join it later. Activity is the audit
   trail, read the way a request's is: who did what to which version, when.
================================================================== */

const TPL_TAB_IC = {
  fields: '<path d="M8.5 4.5H7A2 2 0 0 0 5 6.5v11a2 2 0 0 0 2 2h1.5M15.5 4.5H17a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-1.5"/>',
  details: '<path d="M4.5 7.5h9M17.5 7.5h2M4.5 16.5h3M11.5 16.5h8"/><circle cx="15.5" cy="7.5" r="2"/><circle cx="9.5" cy="16.5" r="2"/>',
  activity: '<path d="M4.6 12a7.4 7.4 0 1 0 2.1-5.2"/><path d="M4.5 4.6v3.2h3.2"/><path d="M12 8.2V12l2.6 1.6"/>',
};
const tplIc = (d, n = 15) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

/* ── what a template is: the standard properties ── */
/* where a template applies (19 Nov): every jurisdiction, then the regions people file by, then the countries and
   states in the order in-house teams most often contract under them */
const TPL_JURIS_GROUPS = [
  ['', [['All', '🌐']]],
  ['Regions', [['EMEA', '🌍'], ['APAC', '🌏'], ['Americas', '🌎'], ['European Union', '🇪🇺'], ['North America', '🌎'], ['LATAM', '🌎'], ['Middle East', '🌍']]],
  ['Countries and states', [['England and Wales', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'], ['Delaware', '🇺🇸'], ['New York', '🇺🇸'], ['California', '🇺🇸'], ['Ireland', '🇮🇪'], ['Germany', '🇩🇪'],
    ['France', '🇫🇷'], ['Netherlands', '🇳🇱'], ['Switzerland', '🇨🇭'], ['Singapore', '🇸🇬'], ['Hong Kong', '🇭🇰'], ['Japan', '🇯🇵'], ['Australia', '🇦🇺'],
    ['India', '🇮🇳'], ['Canada', '🇨🇦'], ['United Arab Emirates', '🇦🇪'], ['Scotland', '🏴󠁧󠁢󠁳󠁣󠁴󠁿'], ['Spain', '🇪🇸'], ['Italy', '🇮🇹'], ['Sweden', '🇸🇪'],
    ['Luxembourg', '🇱🇺'], ['Brazil', '🇧🇷'], ['Texas', '🇺🇸'], ['Saudi Arabia', '🇸🇦'], ['South Africa', '🇿🇦']]],
];
const TPL_JURIS = TPL_JURIS_GROUPS.flatMap(g => g[1]);
/* the languages contracts are written in, the most used first */
const TPL_LANG_GROUPS = [
  ['Most used', [['English', 'EN'], ['Spanish', 'ES'], ['French', 'FR'], ['German', 'DE'], ['Portuguese', 'PT'], ['Chinese (Simplified)', 'ZH'], ['Japanese', 'JA']]],
  ['More languages', [['Arabic', 'AR'], ['Dutch', 'NL'], ['Italian', 'IT'], ['Korean', 'KO'], ['Hindi', 'HI'], ['Chinese (Traditional)', 'ZH-T'], ['Polish', 'PL'],
    ['Swedish', 'SV'], ['Danish', 'DA'], ['Norwegian', 'NO'], ['Finnish', 'FI'], ['Turkish', 'TR'], ['Hebrew', 'HE'], ['Russian', 'RU'], ['Indonesian', 'ID'],
    ['Thai', 'TH'], ['Vietnamese', 'VI'], ['Czech', 'CS'], ['Greek', 'EL']]],
];
const TPL_LANGS = TPL_LANG_GROUPS.flatMap(g => g[1]);
const TPL_PRACTICE = ['Commercial', 'Privacy and data', 'Procurement', 'Partnerships', 'Employment', 'Corporate', 'Intellectual property'];
const TPL_PARTIES = ['Customers', 'Suppliers', 'Partners', 'Employees', 'Anyone'];
const TPL_TYPES = ['Agreement', 'Addendum', 'Order form', 'Letter', 'Policy'];
/* what the seeded templates are, until someone changes it */
const TPL_SEED_PROPS = {
  'mutual-nda':  { jurisdiction: 'England and Wales', practice: 'Commercial', party: 'Anyone' },
  'one-way-nda': { jurisdiction: 'Delaware', practice: 'Commercial', party: 'Customers' },
  'msa-enterprise': { jurisdiction: 'New York', practice: 'Commercial', party: 'Customers' },
  'msa-short':   { jurisdiction: 'Delaware', practice: 'Commercial', party: 'Customers' },
  dpa:           { jurisdiction: 'Germany', practice: 'Privacy and data', party: 'Customers' },
  'order-form':  { jurisdiction: 'Delaware', practice: 'Commercial', party: 'Customers' },
  'non-renewal': { jurisdiction: 'France', practice: 'Procurement', party: 'Suppliers' },
  reseller:      { jurisdiction: 'United Arab Emirates', practice: 'Partnerships', party: 'Partners' },
};
const tplProp = (t, k) => {
  const p = t.props || {}, seed = TPL_SEED_PROPS[t.id] || {};
  if (p[k] != null) return p[k];
  if (k === 'approver') return (t.owner === 'Roger Bennett' ? 'Grace Coleman' : 'Roger Bennett');
  if (k === 'review') { const d = new Date(t.updated || Date.now()); d.setFullYear(d.getFullYear() + 1); return d.toISOString(); }
  if (k === 'jurisdiction') return seed.jurisdiction || t.fields?.find(f => f.key === 'governing_law')?.hint || 'England and Wales';
  return seed[k] ?? null;
};
const tplDate = (iso, year = true) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : '';

/* every change a person makes is said in the template's own log */
function tplLog(t, a) {
  if (!t) return;
  (t.activity ||= []).push({ who: USER.name, when: mxNow(), ...a });
  save();
  TPL.paintActivity?.();
  TPL.paintTabCounts?.();
}

/* the side's tabs in three looks, to choose between (19 Nov): seg (a segmented control, the default),
   line (an underline on a hairline that runs the side's width), pill (words on a soft fill).
   T flips them while a template is open and nothing is being typed. */
const TPL_TAB_STYLES = ['seg', 'line', 'pill'];
const tplTabsStyle = () => TPL_TAB_STYLES.includes(state.tplTabs) ? state.tplTabs : 'seg';
addEventListener('keydown', (e) => {
  if (e.key !== 't' && e.key !== 'T') return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, [contenteditable="plaintext-only"], [contenteditable="true"]')) return;
  const bars = document.querySelectorAll('.tpl-tabs');
  if (!bars.length) return;
  state.tplTabs = TPL_TAB_STYLES[(TPL_TAB_STYLES.indexOf(tplTabsStyle()) + 1) % TPL_TAB_STYLES.length]; save();
  bars.forEach(b => { b.dataset.style = state.tplTabs; });
  pbToast(`Tabs: ${({ seg: 'A · Segmented', line: 'B · Underline', pill: 'C · Soft pill' })[state.tplTabs]}`);
});

/* the properties, in the order someone reading the template wants them: what it is, where it applies,
   who answers for it, and the record (read only) */
const TPL_PROPS = [
  { k: 'type', label: 'Type', ic: '<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/>',
    get: (t) => mxTplType(t), set: (t, v) => { t.kind = v; },
    /* flat names, no groups and no marks (19 Nov); the short form still finds it */
    choices: () => [['', TPL_TYPE_GROUPS.flatMap(([, items]) => items.map(([n, a]) => ({ v: n, keys: a })))]], find: 'Find a type',
 },
  { k: 'practice', off: true, label: 'Practice area', ic: '<path d="M4.5 8.5A1.5 1.5 0 0 1 6 7h12a1.5 1.5 0 0 1 1.5 1.5V18A1.5 1.5 0 0 1 18 19.5H6A1.5 1.5 0 0 1 4.5 18z"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M4.5 12.5h15"/>',
    get: (t) => tplProp(t, 'practice'), options: () => TPL_PRACTICE.map(o => [o]) },
  { k: 'party', off: true, label: 'Used with', ic: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.2a5.5 5.5 0 0 1 3 4.8"/>',
    get: (t) => tplProp(t, 'party'), options: () => TPL_PARTIES.map(o => [o]) },
  { k: 'jurisdiction', label: 'Jurisdiction', ic: '<path d="M12 3.5v17M6 20.5h12M5.5 7.5h13"/><path d="M5.5 7.5 3 13a2.5 2.5 0 0 0 5 0zM18.5 7.5 16 13a2.5 2.5 0 0 0 5 0z"/>',
    get: (t) => tplProp(t, 'jurisdiction'), mark: (v) => h('span', { class: 'tpl-flag' }, (TPL_JURIS.find(j => j[0] === v) || [])[1] || ''),
    choices: () => TPL_JURIS_GROUPS.map(([g, items]) => [g, items.map(([n, f]) => ({ v: n, mark: () => h('span', { class: 'tpl-flag' }, f) }))]), find: 'Find a jurisdiction' },
  { k: 'language', label: 'Language', ic: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.3 3.2 5 3.2 8s-1 5.7-3.2 8c-2.2-2.3-3.2-5-3.2-8s1-5.7 3.2-8z"/>',
    get: (t) => mxTplLang(t), set: (t, v) => { t.language = v; },
    choices: () => TPL_LANG_GROUPS.map(([g, items]) => [g, items.map(([n, c]) => ({ v: n, mark: () => h('span', { class: 'tpl-lang' }, c), keys: c }))]), find: 'Find a language',
    mark: (v) => h('span', { class: 'tpl-lang' }, (TPL_LANGS.find(l => l[0] === v) || [, v.slice(0, 2).toUpperCase()])[1]) },
  { rule: true },
  { k: 'owner', label: 'Owner', person: true, ic: '<circle cx="12" cy="8.5" r="3.2"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/>',
    get: (t) => t.owner, set: (t, v) => { t.owner = v; } },
  { k: 'approver', off: true, label: 'Approver', person: true, ic: '<path d="M12 3.5 5 6.5v5c0 4.2 2.9 7.7 7 9 4.1-1.3 7-4.8 7-9v-5z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    get: (t) => tplProp(t, 'approver') },
  { k: 'status', label: 'Status', ic: '<circle cx="12" cy="12" r="7.5"/><path d="M12 7.5V12l3 2"/>',
    get: (t) => t.status, set: (t, v) => { t.status = v; if (v === 'live') t.published = t.versions ? t.versions.length - 1 : null; if (v === 'archived') t.published = null; },
    say: (v) => PB_STATUS[v]?.label || v, find: 'Find a status',
    choices: () => [['', MX_TPL_ST.map(k => ({ v: k, label: PB_STATUS[k].label, mark: () => h('span', { class: 'pb-st tpl-st', 'data-st': k }, h('span', { class: 'pb-st-ic', html: PB_STATUS[k].svg })) }))]],
    mark: (v) => h('span', { class: 'pb-st tpl-st', 'data-st': v }, h('span', { class: 'pb-st-ic', html: PB_STATUS[v]?.svg || '' })) },
  { k: 'review', off: true, label: 'Review by', date: true, ic: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    get: (t) => tplProp(t, 'review'), say: (v) => tplDate(v) },
  { rule: true },
  { k: 'version', label: 'Version', ro: true, ic: '<path d="M6 4.5v15M6 9.5c0-2 1.5-3 3.5-3h2M18 19.5v-6c0-2-1.5-3-3.5-3H12"/><circle cx="6" cy="4.5" r="1.5"/><circle cx="18" cy="19.5" r="1.5"/>',
    get: (t) => 'v' + mxTplVer(t) + (t.status === 'live' && t.published != null && t.published + 1 !== mxTplVer(t) ? ` · v${t.published + 1} published` : '') },
  { k: 'used', off: true, label: 'Drafts made', ro: true, ic: '<path d="M9 4.5h8.5A1.5 1.5 0 0 1 19 6v11.5"/><rect x="5" y="7.5" width="11" height="13" rx="1.5"/>',
    get: (t) => t.used ? mxPlural(t.used, 'draft') : 'None yet' },
  { k: 'created', label: 'Created', ro: true, ic: '<path d="M12 4.5v15M4.5 12h15"/>',
    get: (t) => { const a = tplTrail(t).at(-1); return a ? tplDate(a.when) : null; } },   // the date only (19 Nov)
  { k: 'updated', label: 'Last updated', ro: true, ic: '<path d="M4.6 12a7.4 7.4 0 1 0 2.1-5.2"/><path d="M4.5 4.6v3.2h3.2"/>',
    get: (t) => tplDate(t.updated) },
];

function tplDetails(t, { ro = false, onChange, props = TPL_PROPS, log = tplLog } = {}) {
  const box = h('div', { class: 'tpl-props' });
  /* off (19 Nov): Practice area, Used with, Approver, Review by and Drafts made; drop `off` to bring one back */
  const paint = () => box.replaceChildren(...props.filter(P => !P.off).map(P => P.rule ? h('div', { class: 'tpl-prop-rule' }) : row(P)).filter(Boolean));
  const change = (P, v, said) => {
    const was = P.get(t);
    if (v === was) return;
    P.set ? P.set(t, v) : ((t.props ||= {})[P.k] = v);
    t.updated = mxNow(); save(); onChange?.();
    log(t, { ev: 'detail', what: `changed ${P.label.toLowerCase()} to ${said || v}` });
    paint();
  };
  const row = (P) => {
    const v = P.get(t);
    if (P.ro && (v == null || v === '')) return null;
    const val = P.person
      ? h('span', { class: 'tpl-prop-who' }, mxFace(v, 'pb-av tpl-prop-av'), h('span', { class: 'tpl-prop-n' }, v))
      : h('span', { class: 'tpl-prop-who' }, P.mark ? P.mark(v) : null, h('span', { class: 'tpl-prop-n' }, P.say ? P.say(v) : v),
          P.by ? h('span', { class: 'tpl-prop-faint' }, (P.by(t) === 'Clavia' ? 'by Clavia' : `by ${P.by(t)?.split(' ')[0] || ''}`)) : null);
    const can = !ro && !P.ro;
    const cell = h(can ? 'button' : 'span', { class: 'tpl-prop-v' + (can ? ' is-act' : ''), type: can ? 'button' : null }, val,
      can ? h('span', { class: 'tpl-prop-chev', html: PB_SVG.chev }) : null);
    if (can) cell.onclick = (e) => {
      e.stopPropagation();
      if (P.person) return mxPersonPicker(cell, MX_LEGAL.map(p => ({ ...p, role: '' })), (p) => change(P, p.name));   // names only (19 Nov)
      if (P.choices) return tplPicker(cell, { groups: P.choices(), now: v, find: P.find, done: (o) => change(P, o, P.say ? P.say(o) : o) });
      if (P.date) {
        const inp = h('input', { type: 'date', class: 'tpl-prop-date', value: (v || '').slice(0, 10),
          onchange: () => { if (inp.value) change(P, new Date(inp.value + 'T12:00:00').toISOString(), tplDate(inp.value)); inp.remove(); },
          onblur: () => setTimeout(() => inp.remove(), 200) });
        cell.append(inp);
        try { inp.showPicker(); } catch { inp.focus(); }
        return;
      }
      menu(cell, P.options().map(([o, glyph]) => ({ label: P.say ? P.say(o) : o, tick: o === v,
        html: P.k === 'jurisdiction' ? `<span class="tpl-flag">${glyph}</span>` : P.k === 'language' ? `<span class="tpl-lang">${glyph}</span>`
          : P.k === 'status' ? `<span class="pb-st tpl-st" data-st="${o}"><span class="pb-st-ic">${PB_STATUS[o]?.svg || ''}</span></span>` : null,
        run: () => change(P, o, P.say ? P.say(o) : o) })));
      /* the list opens as wide as the value it changes */
      if (openMenu) { const r = cell.getBoundingClientRect(); openMenu.style.minWidth = Math.max(200, r.width) + 'px'; openMenu.style.left = r.left + 'px'; }
    };
    return h('div', { class: 'tpl-prop' + (P.ro ? ' is-ro' : '') },
      h('span', { class: 'tpl-prop-l' }, P.label), cell);   // no marks on the names (19 Nov); P.ic stays for when they return
  };
  paint();
  return box;
}

/* ── what happened to it: the audit trail ──
   What the template already carries is laid out first: when it was created, each version saved after it,
   who sent the latest for approval and who approved it, when it was published, and the requests it was
   picked for. Everything done since is in t.activity, said as it happened. Newest first. */
const TPL_TRAIL_MATCHES = false;
function tplTrail(t) {
  const out = [];
  const V = Math.max(1, (MX_TPL_VER[t.id] || 1));
  const seeded = !!MX_TPL_VER[t.id];
  const owner = t.owner || USER.name, approver = tplProp(t, 'approver');
  if (seeded) {
    const end = new Date((MX_SEED.templates.find(x => x.id === t.id) || t).updated).getTime();
    for (let k = 1; k <= V; k++) {
      const when = new Date(end - (V - k) * (19 * 864e5 + 97 * 6e4)).toISOString();
      const ver = t.versions?.[k - 1];
      const by = ver && ver.by && ver.when !== 'Just now' ? (ver.by === 'Assistant' ? 'Clavia' : ver.by) : owner;
      out.push(k === 1 ? { who: owner, when, ev: 'create', what: 'created this template', v: 1 }
        : { who: by, when, ev: 'version', what: `saved v${k}`, v: k, name: ver?.name });
    }
    const at = (ms) => new Date(end + ms).toISOString();
    const seedSt = (MX_SEED.templates.find(x => x.id === t.id) || {}).status;
    if (seedSt === 'approval' || seedSt === 'live') out.push({ who: owner, when: at(2 * 36e5), ev: 'approval', what: `sent v${V} for approval to`, to: approver, v: V });
    if (seedSt === 'live') {
      out.push({ who: approver, when: at(26 * 36e5), ev: 'approve', what: `approved v${V}`, v: V });
      out.push({ who: owner, when: at(27 * 36e5), ev: 'publish', what: `published v${V}`, v: V });
    }
    /* the requests it was matched to: off (19 Nov, "not needed"). True puts them back in the trail. */
    if (TPL_TRAIL_MATCHES) for (const r of (mxData().requests || []).filter(r => r.template === t.id))
      out.push({ who: 'Clavia', when: r.created, ev: 'use', what: 'matched it to', sub: r.counterparty, req: r.id });
  } else if (!(t.activity || []).some(a => a.ev === 'create')) {
    out.push({ who: owner, when: t.updated || mxNow(), ev: 'create', what: 'created this template', v: 1 });
  }
  return [...out, ...(t.activity || [])].sort((a, b) => new Date(b.when) - new Date(a.when));
}

const TPL_EV_IC = {
  create: '<path d="M12 5.5v13M5.5 12h13"/>',
  version: '<path d="M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z"/><path d="M14 3.5V8h4.5"/>',
  approval: '<path d="m4 12 16-7-6 16-3-6.5z"/>',
  approve: '<path d="m5.5 12.5 4 4 9-9"/>',
  publish: '<circle cx="12" cy="12" r="8"/><path d="m8.8 12.2 2.2 2.2 4.4-4.6"/>',
  unpublish: '<circle cx="12" cy="12" r="8"/><path d="M8.5 12h7"/>',
  field: '<path d="M8.5 4.5H7A2 2 0 0 0 5 6.5v11a2 2 0 0 0 2 2h1.5M15.5 4.5H17a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-1.5"/>',
  detail: '<path d="M4.5 7.5h9M17.5 7.5h2M4.5 16.5h3M11.5 16.5h8"/><circle cx="15.5" cy="7.5" r="2"/><circle cx="9.5" cy="16.5" r="2"/>',
  use: '<path d="M4 13.5 6 5h12l2 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  draft: '<path d="M9 4.5h8.5A1.5 1.5 0 0 1 19 6v11.5"/><rect x="5" y="7.5" width="11" height="13" rx="1.5"/>',
  export: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  comment: '<path d="M6.5 4.5h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.2 3.3a.5.5 0 0 1-.8-.4v-2.9h.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/>',
};

/* The trail as a timeline (19 Nov, after "make it look better"): one thread down the side, a node on it per
   event whose mark says what kind of thing happened (published and approved in green, sent for approval in
   blue, Clavia's own work with the quill), then one line: a small face, who, what, the version as a tile.
   Under it, faintly, the version's name or the request, and when. No day headings: each line carries its date. */
function tplActivity(t, trail = tplTrail) {
  const box = h('div', { class: 'tpl-tl' });
  const now = new Date();
  const whenOf = (iso) => {
    const d = new Date(iso), y = new Date(now); y.setDate(now.getDate() - 1);
    const hm = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    const day = d.toDateString() === now.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday'
      : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
    return `${day}, ${hm}`;
  };
  /* the words, with every "v4" drawn as a small version tile */
  const words = (txt) => txt.split(/\b(v\d+)\b/).map(part => /^v\d+$/.test(part) ? h('span', { class: 'tpl-ev-v' }, part) : part);
  const person = (who) => who === 'Clavia' ? null : mxFace(who, 'pb-av tpl-ev-face');
  const entry = (a) => {
    const ev = a.ev || 'detail';
    /* no product mark in the trail (19 Nov): Clavia's events take the same marks as anyone's */
    const node = h('span', { class: 'tpl-ev-node is-' + ev }, h('span', { class: 'tpl-ev-mk', html: tplIc(TPL_EV_IC[ev] || TPL_EV_IC.detail, 12) }));
    const meta = [a.name, whenOf(a.when)].filter(Boolean).join(' · ');
    return h('div', { class: 'tpl-ev' }, node,
      h('div', { class: 'tpl-ev-b' },
        h('div', { class: 'tpl-ev-line' },
          person(a.who), h('span', { class: 'tpl-ev-who' }, a.who === USER.name ? 'You' : a.who), ' ', ...words(a.what),
          ...(a.to ? [' ', h('span', { class: 'tpl-ev-to' }, mxFace(a.to, 'pb-av tpl-ev-face'), h('span', { class: 'tpl-ev-who' }, a.to))] : []),
          ...(a.req ? [' ', h('button', { class: 'tpl-ev-req', type: 'button', 'data-tip': 'Open Request', onclick: () => mxOpen('requests', a.req) },
            h('span', { class: 'tpl-ev-req-ic', html: tplIc(TPL_EV_IC.use, 12) }), h('span', { class: 'tpl-nowrap' }, a.req), a.sub ? h('span', { class: 'tpl-ev-req-s' }, a.sub) : null)] : [])),
        h('div', { class: 'tpl-ev-meta' }, meta)));
  };
  const paint = () => box.replaceChildren(...trail(t).map(entry));
  paint();
  box.__paint = paint;
  if (trail === tplTrail) TPL.paintActivity = () => { if (box.isConnected) paint(); };
  return box;
}


/* ── the contract types an in-house team keeps (19 Nov), grouped the way a contract register files them,
   each with the short form people say out loud ── */
const TPL_TYPE_GROUPS = [
  ['Confidentiality', [['Non-Disclosure Agreement', 'NDA'], ['Confidentiality Undertaking', 'CU']]],
  ['Commercial', [['Master Services Agreement', 'MSA'], ['Statement of Work', 'SOW'], ['Order Form', 'OF'], ['SaaS Subscription Agreement', 'SaaS'],
    ['Software Licence Agreement', 'LIC'], ['Service Level Agreement', 'SLA'], ['Professional Services Agreement', 'PSA'], ['Amendment', 'AMD']]],
  ['Data and privacy', [['Data Processing Addendum', 'DPA'], ['Standard Contractual Clauses', 'SCC'], ['Data Sharing Agreement', 'DSA'], ['Business Associate Agreement', 'BAA']]],
  ['Partners', [['Reseller Agreement', 'RSL'], ['Referral Agreement', 'REF'], ['Distribution Agreement', 'DIST'], ['Joint Venture Agreement', 'JV']]],
  ['Procurement', [['Supplier Agreement', 'SUP'], ['Purchase Order Terms', 'PO'], ['Consulting Agreement', 'CON'], ['Independent Contractor Agreement', 'ICA']]],
  ['Employment', [['Employment Agreement', 'EMP'], ['Offer Letter', 'OL'], ['Separation Agreement', 'SEP']]],
  ['Corporate', [['Letter of Intent', 'LOI'], ['Memorandum of Understanding', 'MOU'], ['Settlement Agreement', 'SET'], ['Power of Attorney', 'POA']]],
  ['Notices', [['Notice of Non-renewal', 'NNR'], ['Termination Notice', 'TN'], ['Notice of Breach', 'NB']]],
];
const tplTypeAbbr = (v) => TPL_TYPE_GROUPS.flatMap(g => g[1]).find(([n]) => n === v)?.[1] || (v || '').split(/\s+/).map(w => w[0]).join('').slice(0, 3).toUpperCase();

/* one picker for every choice in Details (19 Nov): the person picker's shape, a search line and then the list,
   the choices under their groups, each with its mark. Typing narrows by name, short form or group; up and down
   move, Enter picks, Escape closes. groups: [[name, [{ v, label?, mark?, keys? }]]] */
function tplPicker(anchor, { groups, now, done, find = 'Find' }) {
  document.querySelector('.mx-ap')?.remove();
  const q = h('input', { class: 'mx-ap-q', type: 'text', placeholder: 'Search', 'aria-label': find, autocomplete: 'off' });   // 'Search' everywhere (19 Nov)
  const list = h('div', { class: 'mx-ap-list tpl-tp-list', role: 'listbox' });
  const pop = h('div', { class: 'mx-ap tpl-tp', role: 'dialog', 'aria-label': find },
    h('div', { class: 'mx-ap-head' }, h('span', { class: 'mx-ap-glass', html: PB_SVG.search }), q), list);
  let rows = [], at = 0;
  const mark = () => rows.forEach((r, i) => r.classList.toggle('is-at', i === at));
  const paint = () => {
    const k = q.value.trim().toLowerCase(), out = [];
    rows = [];
    for (const [g, items] of groups) {
      const hit = items.filter(it => !k || [it.label || it.v, it.keys || '', g].join(' ').toLowerCase().includes(k));
      if (!hit.length) continue;
      /* no group headings (19 Nov): one flat list, in the groups' order */
      for (const it of hit) {
        const i = rows.length;
        const row = h('button', { class: 'mx-ap-row tpl-tp-row', type: 'button', role: 'option', 'data-v': it.v,
          onmousemove: () => { if (at !== i) { at = i; mark(); } },
          onclick: () => { close(); if (it.v !== now) done(it.v); } },
          it.mark ? it.mark() : null, h('span', { class: 'tpl-tp-n' }, it.label || it.v),
          it.v === now ? h('span', { class: 'tpl-tp-tick', html: TICK_IC }) : null);
        rows.push(row); out.push(row);
      }
    }
    list.replaceChildren(...(out.length ? out : [h('div', { class: 'mx-ap-none' }, `Nothing matches “${q.value.trim()}”`)]));
    at = Math.min(at, Math.max(rows.length - 1, 0)); mark();
  };
  q.addEventListener('input', () => { at = 0; paint(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!rows.length) return;
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; mark(); rows[at].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); rows[at]?.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  const away = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) close(); };
  const close = () => { pop.remove(); document.removeEventListener('mousedown', away, true); };
  document.body.append(pop);
  paint();
  at = Math.max(0, rows.findIndex(r => r.dataset.v === now)); mark();
  /* under the value it changes, or above it when there is no room below */
  const r = anchor.getBoundingClientRect(), H = pop.offsetHeight;
  pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left)) + 'px';
  pop.style.top = (r.bottom + 6 + H > innerHeight - 8 ? Math.max(8, r.top - H - 6) : r.bottom + 6) + 'px';
  /* the list opens at its top (19 Nov), so the first choice (All, for a jurisdiction) is always in view;
     the current one keeps its tick, and the keys start from it */
  list.scrollTop = 0;
  document.addEventListener('mousedown', away, true);
  q.focus();
}


/* ── Clone, named first (19 Nov) ──
   The confirm dialog's shape: a title, one field with a name already in it (selected, so typing replaces it),
   Cancel and Clone. The name it offers is the original's with "(copy)", counted on when that is taken. */
function tplCloneDialog(src, done) {
  const base = (src.name || 'Untitled template').replace(/\s+\((?:copy(?: \d+)?)\)$/i, '');
  const taken = new Set(mxData().templates.map(x => (x.name || '').toLowerCase()));
  let name = `${base} (copy)`, n = 2;
  while (taken.has(name.toLowerCase())) name = `${base} (copy ${n++})`;
  const dim = h('div', { class: 'pb-dim', onclick: (e) => { if (e.target === dim) close(); } });
  const inp = h('input', { class: 'tpl-clone-in', type: 'text', value: name, 'aria-label': 'Name of the clone', spellcheck: 'false',
    oninput: () => { go.disabled = !inp.value.trim(); },
    onkeydown: (e) => { if (e.key === 'Enter' && inp.value.trim()) { e.preventDefault(); ok(); } } });
  const go = h('button', { class: 'pb-btn pb-btn--primary', type: 'button', onclick: () => ok() }, 'Clone');
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
  const close = () => { removeEventListener('keydown', onKey, true); dim.classList.add('is-closing'); setTimeout(() => dim.remove(), 150); };
  const ok = () => { const v = inp.value.replace(/\s+/g, ' ').trim(); if (!v) return; close(); done(v); };
  dim.append(h('div', { class: 'pb-dlg pb-confirm tpl-clone', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Clone template' },
    h('h2', { class: 'pb-dlg-t' }, 'Clone template'),
    h('label', { class: 'tpl-clone-l' }, h('span', {}, 'Name'), inp),
    h('footer', { class: 'pb-confirm-foot' },
      h('button', { class: 'pb-btn', type: 'button', onclick: close }, 'Cancel'), go)));
  document.body.append(dim);
  addEventListener('keydown', onKey, true);
  requestAnimationFrame(() => { inp.focus(); inp.select(); });
}

/* ── Comments on a template (19 Nov) ──
   The comments pane a document has in Intake, beside the template: an icon left of Open in Word opens it from
   the right. Comments sit on words in the template, as Word comments do; one opens its thread and marks its
   words in the document. Reply, resolve, reopen and delete happen in place, with Undo. Select any words and
   Comment appears beside them. Seeded threads are laid out without saving; the first change saves them. */
const TPL_CMT_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 4.5h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.2 3.3a.5.5 0 0 1-.8-.4v-2.9h.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><path d="M8.5 9h7M8.5 12.3h4.5"/></svg>';
const TPL_CMT_SEED = {
  'mutual-nda': [
    { quote: 'is independently developed', by: 'Grace Coleman', d: 6, v: 3, text: 'Can we add “without use of the other party’s information”? As written, a counterparty can call anything independently developed.',
      thread: [{ who: 'Roger Bennett', d: 5, text: 'Agreed. I’ll add it in the next version.' }] },
    { quote: 'twelve months after the Effective date', by: 'Matt Rivera', d: 3, v: 4, text: 'Sales keep asking for 24 months on longer pilots. Should this be a field instead?', thread: [] },
    { quote: 'may keep one copy where the law requires it', by: 'Grace Coleman', d: 9, v: 2, status: 'closed', text: 'Fine as drafted. Finance needs archive copies for audit.',
      thread: [{ who: 'Roger Bennett', d: 9, text: 'Thanks. Resolving.' }] },
  ],
  'msa-short': [
    { quote: 'Neither party is liable for indirect or consequential loss', by: 'Grace Coleman', d: 2, v: 3, text: 'Before this goes for approval: carve out data breach and confidentiality from the cap, as the playbook says.', thread: [] },
    { quote: 'unless either party gives 30 days’ notice of non-renewal', by: 'Matt Rivera', d: 4, v: 3, text: 'Procurement teams push for 60 days. Do we hold at 30?',
      thread: [{ who: 'Roger Bennett', d: 4, text: 'Hold at 30 in the template. Counsel can move it per deal.' }] },
  ],
  dpa: [
    { quote: 'without undue delay', by: 'Grace Coleman', d: 5, v: 2, text: 'German customers will ask for a fixed number of hours. 48 hours is what we agree in practice.', thread: [] },
  ],
  /* the enterprise MSA, for the demo (20 Nov): the review a long template really gets, from GC, counsel, privacy, sales and legal ops */
  'msa-enterprise': [
    { quote: 'will not use Customer Data to train, retrain or improve any artificial intelligence model', by: 'Meera Nair', d: 1, v: 6,
      text: 'Enterprise security reviews now ask for this to bind subprocessors too. Suggest adding “and will ensure its subprocessors do not do so”.',
      thread: [{ who: 'Roger Bennett', d: 1, text: 'Agreed. Adding it in v7 with the other privacy changes.' }] },
    { quote: 'Except for the Excluded Claims and the Data Breach Claims', by: 'Grace Coleman', d: 2, v: 6,
      text: 'The playbook caps at 12 months’ fees. Keep 12 as the field’s default, and anything higher comes to me for approval.',
      thread: [{ who: 'Dev Anand', d: 2, text: 'Two Q4 renewals are already agreed at 24 months. Can we approve those together this week?' },
               { who: 'Grace Coleman', d: 1, text: 'Yes. Send me both order forms and I’ll sign off Thursday.' }] },
    { quote: 'Provider may increase fees on renewal', by: 'Dev Anand', d: 3, v: 5,
      text: 'Procurement pushes back on any uplift above 5%. Could the default be CPI + 2% instead of a flat percentage?',
      thread: [{ who: 'Roger Bennett', d: 3, text: 'It stays a field, so counsel can set it per deal. I’ve made 5% the example value.' }] },
    { quote: 'Customer may conduct an on-site audit', by: 'Rachel Okafor', d: 2, v: 6,
      text: 'Security asks that on-site audits be limited to once a year, at Customer’s cost unless the audit finds a material non-compliance.', thread: [] },
    { quote: 'royalty-free, perpetual licence to use and incorporate into the Services any suggestion or feedback', by: 'Meera Nair', d: 1, v: 6,
      text: 'Does “feedback” include prompts users type into the AI features? If so, this conflicts with 3.4. Suggest excluding Customer Data expressly.', thread: [] },
    { quote: 'in any three (3) months within a rolling six (6) month period', by: 'Matt Rivera', d: 4, v: 6,
      text: 'This chronic-SLA termination right isn’t in the playbook. Standard in the template, or only when a customer asks?',
      thread: [{ who: 'Grace Coleman', d: 4, text: 'Keep it standard. Every enterprise deal this year asked for it; better to offer it than trade for it.' },
               { who: 'Matt Rivera', d: 3, text: 'Makes sense. I’ll add it to the MSA playbook as our standard position.' }] },
    { quote: 'without undue delay and in any event within', by: 'Meera Nair', d: 6, v: 5, status: 'closed',
      text: 'EU customers will expect 48 hours here, not 72.',
      thread: [{ who: 'Roger Bennett', d: 5, text: 'Changed the field’s example to 48 hours. Resolving.' }] },
    { quote: 'in connection with a merger, acquisition', by: 'Matt Rivera', d: 9, v: 4, status: 'closed',
      text: 'We should not let a customer assign this to one of our competitors through an acquisition. Add a carve-out?',
      thread: [{ who: 'Roger Bennett', d: 8, text: 'Added in v5: no assignment to a direct competitor of Provider. Resolving.' }] },
  ],
};
/* a seed added after a template was first saved: laid out once more, the first time it opens since (20 Nov) */
const TPL_CMT_RESEED = ['msa-enterprise'];
function tplComments(t) {
  if (TPL_CMT_RESEED.includes(t.id) && !(state.mxAdded ||= []).includes('cmt:' + t.id)) { t.comments = null; state.mxAdded.push('cmt:' + t.id); }
  if (!t.comments) {
    const ago = (d) => new Date(Date.now() - d * 864e5 - 3.7e6 * (d % 5)).toISOString();
    t.comments = (TPL_CMT_SEED[t.id] || []).map((c, i) => ({ id: 'tc' + (i + 1), quote: c.quote, by: c.by, v: c.v, text: c.text, when: ago(c.d),
      status: c.status || 'open', thread: c.thread.map(x => ({ who: x.who, text: x.text, when: ago(x.d) })) }));
  }
  return t.comments;
}
const tplCmtOpen = (t) => tplComments(t).filter(c => c.status !== 'closed').length;

/* the header button: the icon, and how many threads are open */
function tplCmtBtn(t, body) {
  const n = h('span', { class: 'tpl-cmt-n' });
  const btn = h('button', { class: 'xp-btn tpl-cmt-btn', type: 'button', 'aria-label': 'Comments', 'data-tip': 'Comments', 'aria-pressed': 'false',
    onclick: (e) => { e.stopPropagation(); body.__cmts?.toggle(); } }, h('span', { class: 'tpl-cmt-ic', html: TPL_CMT_IC }), n);
  btn.__paint = () => { const k = tplCmtOpen(t); n.textContent = k ? String(k) : ''; n.hidden = !k; btn.setAttribute('aria-pressed', String(!!body.__cmts?.on())); };
  btn.__paint();
  return btn;
}

function tplCommentsPane(t, page, { ro = false, btn } = {}) {
  const v = mxTplVer(t);
  const aside = h('aside', { class: 'rqp-cpanel tpl-cpanel', 'aria-label': 'Comments' });
  const inner = h('div', { class: 'tpl-cp-in' });
  aside.append(inner);
  page.append(aside);
  let focus = null, filter = 'all', draft = null;   // draft: { quote } while a new comment is written
  const doc = () => page.querySelector('.mx-doc');
  const scroller = () => page.querySelector('.mx-tpl-doc');
  const you = (n) => n === USER.name ? 'You' : n;
  const grow = (ta) => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 160) + 'px'; };
  const ICO = (p, w = 14) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const touch = () => { t.updated = mxNow(); save(); btn?.__paint(); };

  /* the words a comment is on, marked in the document and brought into view */
  const rangeOf = (quote) => {
    const root = doc(); if (!root || !quote) return null;
    const nodes = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let text = '';
    while (w.nextNode()) { nodes.push([w.currentNode, text.length]); text += w.currentNode.data; }
    const at = text.indexOf(quote); if (at < 0) return null;
    const loc = (i) => { for (let k = nodes.length - 1; k >= 0; k--) if (nodes[k][1] <= i) return [nodes[k][0], i - nodes[k][1]]; };
    const [sn, so] = loc(at), [en, eo] = loc(at + quote.length);
    const rg = new Range(); rg.setStart(sn, Math.min(so, sn.length)); rg.setEnd(en, Math.min(eo, en.length));
    return rg;
  };
  const posOf = (c) => { const tx = doc()?.textContent || ''; const i = tx.indexOf(c.quote); return i < 0 ? 1e9 : i; };
  const mark = (scrollTo) => {
    if (!window.CSS?.highlights || typeof Highlight === 'undefined') return;
    CSS.highlights.delete('rqp-wc');
    const c = tplComments(t).find(x => x.id === focus); if (!c || !aside.isConnected || !on()) return;
    const rg = rangeOf(c.quote); if (!rg) return;
    CSS.highlights.set('rqp-wc', new Highlight(rg));
    if (scrollTo) { const sc = scroller(), top = rg.getBoundingClientRect().top; sc?.scrollTo({ top: sc.scrollTop + top - sc.getBoundingClientRect().top - 160, behavior: 'smooth' }); }
  };

  const setStatus = (c, s) => {
    const was = c.status; c.status = s; touch();
    tplLog(t, { ev: 'comment', what: `${s === 'closed' ? 'resolved' : 'reopened'} ${c.by === USER.name ? 'a' : c.by.split(' ')[0] + '’s'} comment on “${c.quote.slice(0, 48)}${c.quote.length > 48 ? '…' : ''}”` });
    if (s === 'closed' && focus === c.id) focus = null;
    paint(); mark();
    pbToast(s === 'closed' ? 'Thread resolved' : 'Thread reopened', { label: 'Undo', run: () => { c.status = was; (t.activity || []).pop(); touch(); paint(); } });
  };
  const del = (c) => {
    const list = tplComments(t), at = list.indexOf(c); list.splice(at, 1);
    if (focus === c.id) focus = null; touch(); paint(); mark();
    pbToast('Thread deleted', { label: 'Undo', run: () => { list.splice(at, 0, c); touch(); paint(); } });
  };
  const open = (c) => { focus = focus === c.id ? null : c.id; paint(); setTimeout(() => mark(true), 40); };

  /* a reply box: your face, the box with send inside it */
  const composer = (ph, onSend, onEsc) => {
    const ta = h('textarea', { class: 'wd-in', rows: '1', placeholder: ph, oninput: (e) => { grow(e.target); sendB.disabled = !e.target.value.trim(); } });
    const sendB = h('button', { class: 'wd-send', type: 'button', 'aria-label': 'Send', 'data-tip': 'Send', disabled: true, html: ICO('<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>', 14),
      onclick: () => { const x = ta.value.trim(); if (x) onSend(x); } });
    ta.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const x = ta.value.trim(); if (x) onSend(x); } if (e.key === 'Escape') onEsc?.(); };
    ta.onclick = (e) => e.stopPropagation();
    return { el: h('div', { class: 'wd-reply-box', onclick: (e) => { e.stopPropagation(); if (e.target === e.currentTarget) ta.focus(); } }, ta, h('div', { class: 'wd-reply-bar' }, sendB)), ta };
  };

  const card = (c) => {
    const isOn = c.id === focus;
    const replies = c.thread;
    const dots = h('button', { class: 'wd-dots', type: 'button', 'aria-label': 'More actions', 'data-tip': 'More Actions', html: PB_SVG.dots,
      onclick: (e) => { e.stopPropagation(); mxGlyphs(); menu(dots, [
        c.status === 'closed' ? { label: 'Reopen thread', icon: 'retry', run: () => setStatus(c, 'open') } : { label: 'Resolve thread', icon: 'use', run: () => setStatus(c, 'closed') },
        { label: 'Delete thread', icon: 'trash', danger: true, run: () => del(c) }]); } });
    const head = h('div', { class: 'wd-top' + (c.by === USER.name ? ' is-own' : '') }, mxFace(c.by, 'pb-av wd-av'),
      h('div', { class: 'wd-mh' }, h('b', {}, you(c.by)), h('span', { class: 'wd-when', 'data-tip': mxFullWhen(c.when) }, pbWhen(c.when).replace(/, \d\d:\d\d$/, ''))),
      h('span', { class: 'pb-grow' }), ro ? null : dots,
      c.status === 'closed' ? h('span', { class: 'wd-st wd-tag wd-tag--ic is-closed', 'data-tip': 'Resolved' }, mxStMark('closed')) : null);
    const text = h('div', { class: 'wd-t' }, c.text);
    const ctx = [c.v && c.v !== v ? `On v${c.v}` : null, replies.length ? mxPlural(replies.length, 'reply', 'replies') : null].filter(Boolean).join(' · ');
    if (!isOn) return h('div', { class: 'wd-card is-' + c.status, 'data-cid': c.id, role: 'button', tabindex: '0', onclick: () => open(c), onkeydown: (e) => { if (e.key === 'Enter') open(c); } },
      head, text, ctx ? h('div', { class: 'wd-ctx' }, ctx) : null);
    const msg = (m) => h('div', { class: 'wd-msg is-reply' + (m.who === USER.name ? ' is-own' : '') }, mxFace(m.who, 'pb-av wd-av'),
      h('div', { class: 'wd-mb' }, h('div', { class: 'wd-mh' }, h('b', {}, you(m.who)), h('span', { class: 'wd-when' }, pbWhen(m.when))), h('div', { class: 'wd-mt' }, m.text)));
    const reply = ro || c.status === 'closed' ? null : (() => {
      const cp = composer('Reply', (x) => {
        c.thread.push({ who: USER.name, text: x, when: mxNow() }); touch();
        tplLog(t, { ev: 'comment', what: `replied to ${c.by === USER.name ? 'a' : c.by.split(' ')[0] + '’s'} comment` });
        paint(); requestAnimationFrame(() => aside.querySelector(`.wd-card[data-cid="${c.id}"] .wd-in`)?.focus());
      }, () => { focus = null; paint(); mark(); });
      return h('div', { class: 'wd-msg is-reply wd-reply' }, mxFace(USER.name, 'pb-av wd-av'), h('div', { class: 'wd-reply-col' }, cp.el));
    })();
    return h('div', { class: 'wd-card is-on is-' + c.status, 'data-cid': c.id, onclick: (e) => { if (e.target === e.currentTarget) open(c); } },
      head, text, h('div', { class: 'wd-thread' }, ...replies.map(msg), reply));
  };

  /* a new comment: on the words you selected, or on the template as a whole */
  const draftCard = () => {
    if (!draft) return null;
    const cp = composer('Comment', (x) => {
      const c = { id: 'tc' + Date.now().toString(36), quote: draft.quote || '', by: USER.name, v, text: x, when: mxNow(), status: 'open', thread: [] };
      tplComments(t).push(c);
      tplLog(t, { ev: 'comment', what: c.quote ? `commented on “${c.quote.slice(0, 48)}${c.quote.length > 48 ? '…' : ''}”` : 'commented on the template' });
      draft = null; CSS.highlights?.delete('rqp-draft'); focus = c.id; filter = 'all'; touch(); paint(); setTimeout(() => mark(true), 40);
      pbToast('Comment added');
    }, () => { draft = null; CSS.highlights?.delete('rqp-draft'); paint(); });
    requestAnimationFrame(() => cp.ta.focus());
    return h('div', { class: 'wd-card is-on is-draft' },
      h('div', { class: 'wd-top' }, mxFace(USER.name, 'pb-av wd-av'), h('div', { class: 'wd-mh' }, h('b', {}, 'You')), h('span', { class: 'pb-grow' }),
        h('button', { class: 'wd-dots wd-draft-x', type: 'button', 'aria-label': 'Discard', 'data-tip': 'Discard', html: ICO('<path d="M6 6l12 12M18 6 6 18"/>', 13),
          onclick: () => { draft = null; CSS.highlights?.delete('rqp-draft'); paint(); } })),
      draft.quote ? h('div', { class: 'tpl-cp-quote' }, draft.quote) : null,
      h('div', { class: 'wd-draft-box' }, cp.el));
  };

  const paint = () => {
    const all = tplComments(t).slice().sort((a, b) => (a.status === 'closed') - (b.status === 'closed') || posOf(a) - posOf(b));
    const F = [['all', 'All', () => true], ['open', 'Open', (c) => c.status !== 'closed'], ['closed', 'Resolved', (c) => c.status === 'closed']];
    const test = F.find(x => x[0] === filter)[2];
    const list = all.filter(test);
    /* replaceChildren writes a null as the word "null", so the parts left out are filtered first */
    inner.replaceChildren(...[
      h('div', { class: 'rqp-cp-head' }, h('b', {}, 'Comments'), h('span', { class: 'pb-grow' }),
        ro ? null : h('button', { class: 'rqp-cp-add', type: 'button', onclick: () => { draft = { quote: '' }; paint(); } },
          h('span', { html: ICO('<path d="M12 6v12M6 12h12"/>', 13) }), 'Comment'),
        h('button', { class: 'pbv-icon tpl-cp-x', type: 'button', 'aria-label': 'Close Comments', 'data-tip': 'Close', html: ICO('<path d="M6 6l12 12M18 6 6 18"/>', 14),
          onclick: () => show(false) })),
      all.length ? h('div', { class: 'rqp-cp-tools' }, h('div', { class: 'rqp-cp-row rqp-cp-row2' },
        h('div', { class: 'pb-tabs rqp-cp-stabs', role: 'tablist' }, ...F.map(([k, label, f]) => h('button', { class: 'pb-tab', type: 'button', role: 'tab', 'aria-selected': String(filter === k),
          onclick: () => { filter = k; paint(); } }, label, h('span', { class: 'pb-tab-n' }, String(all.filter(f).length))))))) : null,
      h('div', { class: 'rqp-cp-list' },
        draft?.quote ? draftCard() : null,
        ...list.map(card),
        draft && !draft.quote ? draftCard() : null,
        !all.length && !draft ? h('div', { class: 'rqp-cp-empty' },
          h('span', { class: 'rqp-cp-empty-ic', html: ICO('<path d="M6.5 4.5h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.2 3.3a.5.5 0 0 1-.8-.4v-2.9h.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/>', 18) }),
          h('b', {}, 'No comments yet'), h('p', {}, 'Select any words in the template and choose Comment.')) : null,
        all.length && !list.length ? h('p', { class: 'rqp-cp-none' }, filter === 'open' ? 'No open threads.' : 'No resolved threads.') : null)].filter(Boolean));
    btn?.__paint();
    /* the line that joins a comment to its replies is measured, as on a contract's comments — without
       it each reply kept its own curve and the trunk between them was never drawn */
    requestAnimationFrame(threadLines); setTimeout(threadLines, 340);
    inner.querySelectorAll('.wd-card.is-on .wd-in, .wd-card.is-on .wd-edit').forEach(x => x.addEventListener('input', () => requestAnimationFrame(threadLines)));
  };
  /* one trunk from the comment's face down to the last reply; each reply curves off it into its own face */
  const threadLines = () => inner.querySelectorAll('.wd-card.is-on .wd-thread').forEach(th => {
    const av = th.closest('.wd-card').querySelector('.wd-top .wd-av'), rows = [...th.querySelectorAll(':scope > .wd-msg.is-reply')];
    if (!av || !rows.length) return;
    const top = th.getBoundingClientRect().top, a = av.getBoundingClientRect();
    rows.forEach((rw, i) => { const f = rw.querySelector('.wd-av').getBoundingClientRect(); rw.style.setProperty('--c', (f.top + f.height / 2 - rw.getBoundingClientRect().top) + 'px'); rw.classList.toggle('no-hook', i < rows.length - 1); });
    const lf = rows[rows.length - 1].querySelector('.wd-av').getBoundingClientRect();
    th.style.setProperty('--t-top', (a.bottom + 4 - top) + 'px');
    th.style.setProperty('--t-h', Math.max(0, lf.top + lf.height / 2 - 10 - (a.bottom + 4)) + 'px');
    th.style.setProperty('--t-x', (a.left + a.width / 2 - th.getBoundingClientRect().left - 0.75) + 'px');
  });

  const on = () => page.classList.contains('has-cmts');
  function show(v, opts = {}) {
    TPL.cmtOpen = !!v;
    /* only one side open at a time: the comments fold the field list away, and closing them brings it back */
    if (v && page.__sideShown?.()) { page.__sideBack = true; page.__setSide?.(false); }
    else if (!v && page.__sideBack) { page.__sideBack = false; if (!opts.keepSide) page.__setSide?.(true); }
    page.classList.toggle('has-cmts', !!v);
    if (opts.focus !== undefined) focus = opts.focus;
    paint(); btn?.__paint();
    if (v) setTimeout(() => mark(!!focus), 320); else { CSS.highlights?.delete('rqp-wc'); CSS.highlights?.delete('rqp-draft'); }
  }

  /* select words in the document: Comment appears above them */
  const selBtn = ro ? null : h('button', { class: 'rqp-selc', type: 'button', hidden: true, onmousedown: (e) => e.preventDefault(),
    onclick: () => {
      const s = getSelection(), q = String(s).replace(/\s+/g, ' ').trim(); selBtn.hidden = true; if (!q) return;
      try { if (s.rangeCount && window.CSS?.highlights && typeof Highlight !== 'undefined') CSS.highlights.set('rqp-draft', new Highlight(s.getRangeAt(0).cloneRange())); s.removeAllRanges(); } catch (e) {}
      draft = { quote: q.length > 300 ? q.slice(0, 300) + '…' : q };
      if (!on()) show(true); else paint();
      requestAnimationFrame(() => { const L = aside.querySelector('.rqp-cp-list'); if (L) L.scrollTop = 0; });
    } }, h('span', { html: ICO('<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-6.5L8 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/>', 14) }), 'Comment');
  if (selBtn) {
    document.querySelectorAll('.rqp-selc.is-tpl').forEach(x => x.remove());
    selBtn.classList.add('is-tpl');
    document.body.append(selBtn);
    const place = () => {
      const s = getSelection(), d = doc();
      if (!page.isConnected) { selBtn.remove(); return; }
      if (!d || !s.rangeCount || s.isCollapsed || !d.contains(s.anchorNode) || !String(s).trim() || s.anchorNode.parentElement?.closest('.mx-chip')) { selBtn.hidden = true; return; }
      const rc = s.getRangeAt(0).getBoundingClientRect();
      selBtn.hidden = false;
      selBtn.style.top = Math.max(8, rc.top - selBtn.offsetHeight - 8) + 'px';
      selBtn.style.left = Math.min(innerWidth - selBtn.offsetWidth - 8, Math.max(8, rc.left + rc.width / 2 - selBtn.offsetWidth / 2)) + 'px';
    };
    page.addEventListener('mouseup', () => setTimeout(place, 0));
    page.addEventListener('keyup', (e) => { if (e.shiftKey) place(); });
    scroller()?.addEventListener('scroll', () => { selBtn.hidden = true; }, { passive: true });
    document.addEventListener('selectionchange', () => { if (!page.isConnected) { selBtn.remove(); return; } if (getSelection().isCollapsed) selBtn.hidden = true; });
  }

  page.__cmts = { toggle: () => show(!on()), on, show };
  if (TPL.cmtOpen) { if (page.__sideShown?.()) { page.__sideBack = true; page.__setSide?.(false); } page.classList.add('has-cmts'); paint(); setTimeout(() => mark(), 360); } else paint();
  return page.__cmts;
}
