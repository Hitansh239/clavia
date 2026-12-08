/* ── Routing as a flow (23 Nov) ───────────────────────────────────
   The whole routing as one decision tree on a canvas, read top to bottom:
   a request comes in, is split by a field (request type, region…),
   checked yes or no (over £250,000? on their paper?), and every path
   ends in what happens (who has it, who does the work, when it's due).
   Click a step to change it in the panel on the right; the canvas narrows
   rather than being covered. ⋯ on a step adds a check above it or removes
   it. Test with a request lights the way it takes. */

const RF_W = 224, RF_GX = 26, RF_ROW = 176, RF_PAD = 40;

function rfKids(n) {
  if (n.k === 'split') return [...n.ways.map(w => ({ node: w.next, label: w.v.join(' or ') || 'Choose…', way: w })), ...(n.else ? [{ node: n.else, label: 'Anything else', isElse: true }] : [])];
  if (n.k === 'check') return [{ node: n.yes, label: 'Yes' }, { node: n.no, label: 'No' }];
  return [];
}
/* every step's place: leaves side by side, a parent over the middle of its children */
function rfLayout(root) {
  const pos = new Map(); let maxD = 0;
  const width = (n) => { const k = rfKids(n); return k.length ? k.reduce((s, c) => s + width(c.node), 0) + RF_GX * (k.length - 1) : RF_W; };
  const place = (n, left, depth) => {
    maxD = Math.max(maxD, depth);
    const k = rfKids(n), w = width(n);
    pos.set(n.id, { x: left + w / 2, depth, n });
    let x = left;
    for (const c of k) { const cw = width(c.node); place(c.node, x, depth + 1); x += cw + RF_GX; }
  };
  const W = width(root);
  place(root, RF_PAD, 1);
  return { pos, W: W + RF_PAD * 2, H: (maxD + 1) * RF_ROW + RF_PAD };
}
/* who has it, said short, for a step at the end of a path */
const rfActLines = (acts) => acts.map(a => [RR_A[a.k].label, rrSayAct(a).replace(/^(Due in|Post in|Review against|Approval from|Followed by) /, '')]);

function rrFlowPage(ctas) {
  const D = rrData();
  const st = MX.settings.rf ||= { sel: null, test: null };
  st.zoom ||= 0.85;
  let centred = false;
  const wrap = h('div', { class: 'rr-flow-wrap' });
  const canvasBox = h('div', { class: 'rr-canvas-scroll' });
  const side = h('aside', { class: 'rr-insp' });
  const bar = h('div', { class: 'rr-flow-bar' });
  const find = (id, n = D.flow, parent = null, slot = null) => {
    if (!n) return null;
    if (n.id === id) return { n, parent, slot };
    for (const [i, c] of rfKids(n).entries()) {
      const s = n.k === 'split' ? (c.isElse ? ['else'] : ['ways', n.ways.indexOf(c.way), 'next']) : [i === 0 ? 'yes' : 'no'];
      const hit = find(id, c.node, n, s); if (hit) return hit;
    }
    return null;
  };
  const setAt = (parent, slot, node) => { if (!parent) { D.flow = node; return; } if (slot[0] === 'ways') parent.ways[slot[1]].next = node; else parent[slot[0]] = node; };
  const nid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const commit = () => { save(); paint(); };

  const paintBar = () => {
    const r = st.test && mxIntake().find(x => x.id === st.test);
    const p = r ? rrFlowPath(r) : null;
    bar.replaceChildren(
      h('span', { class: 'rr-flow-l' }, 'Test with a request'),
      rrBtn(r ? [h('span', { class: 'mx-req-id' }, r.id), ' ', r.title] : h('span', { class: 'rr-ph' }, 'Choose a request…'),
        (a) => menu(a, [...(st.test ? [{ label: 'Clear test', run: () => { st.test = null; paint(); } }, { rule: true }] : []),
          ...mxIntake().slice(0, 30).map(x => ({ label: `${x.id} · ${x.title}`, tick: x.id === st.test, run: () => { st.test = x.id; paint(); } }))]), 'rr-test-pick'),
      p?.leaf ? h('span', { class: 'rr-flow-res' }, h('span', { class: 'rr-flow-arrow' }, '→'), rrSayActs(p.leaf.acts)) : h('span', { class: 'pb-grow' }),
      /* zoom: out, how far, in, and fit the whole flow */
      h('span', { class: 'rr-zoom' },
        h('button', { class: 'rr-zb', type: 'button', 'aria-label': 'Zoom out', 'data-tip': 'Zoom Out', onclick: () => { st.zoom = Math.max(.4, +(st.zoom - .1).toFixed(2)); paintCanvas(); paintBar(); } }, '−'),
        h('span', { class: 'rr-zv' }, Math.round(st.zoom * 100) + '%'),
        h('button', { class: 'rr-zb', type: 'button', 'aria-label': 'Zoom in', 'data-tip': 'Zoom In', onclick: () => { st.zoom = Math.min(1.2, +(st.zoom + .1).toFixed(2)); paintCanvas(); paintBar(); } }, '+'),
        h('button', { class: 'rr-zfit', type: 'button', onclick: () => { const { W } = rfLayout(D.flow); st.zoom = Math.max(.4, Math.min(1, +((canvasBox.clientWidth - 24) / W).toFixed(2))); centred = false; paintCanvas(); paintBar(); } }, 'Fit')));
  };

  const paintCanvas = () => {
    const { pos, W, H } = rfLayout(D.flow);
    const r = st.test && mxIntake().find(x => x.id === st.test);
    const path = r ? rrFlowPath(r) : null;
    const yOf = (d) => d * RF_ROW - 60;
    const canvas = h('div', { class: 'rr-canvas' + (path ? ' is-testing' : ''), style: `width:${W}px;height:${H}px` });
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.classList.add('rr-edges');
    /* the start */
    const top = pos.get(D.flow.id);
    canvas.append(h('div', { class: 'rr-start', style: `left:${top.x - 90}px;top:${yOf(1) - 76}px` }, h('span', { class: 'rr-start-dot' }), 'A request comes in'));
    const line = (x1, y1, x2, y2, on) => {
      const p = document.createElementNS(NS, 'path'), my = y1 + 20, rr = Math.min(10, Math.abs(x2 - x1) / 2);
      const d = x1 === x2 ? `M${x1},${y1} V${y2}`
        : `M${x1},${y1} V${my - rr} Q${x1},${my} ${x1 + Math.sign(x2 - x1) * rr},${my} H${x2 - Math.sign(x2 - x1) * rr} Q${x2},${my} ${x2},${my + rr} V${y2}`;
      p.setAttribute('d', d); p.setAttribute('class', 'rr-edge' + (on ? ' is-path' : '')); svg.append(p);
    };
    const cards = new Map();
    for (const [id, { x, depth, n }] of pos) {
      const y = yOf(depth);
      const onPath = path?.ids.includes(id);
      const kids = rfKids(n);
      const card = h('div', { class: `rr-node is-${n.k}` + (st.sel === id ? ' is-sel' : '') + (onPath ? ' is-path' : ''), style: `left:${x - RF_W / 2}px;top:${y}px;width:${RF_W}px`,
        role: 'button', tabindex: '0', onclick: () => { st.sel = st.sel === id ? null : id; paint(); }, onkeydown: (e) => { if (e.key === 'Enter') { st.sel = id; paint(); } } },
        h('div', { class: 'rr-node-h' }, h('span', { class: 'rr-node-k' }, n.k === 'split' ? 'Split' : n.k === 'check' ? 'Check' : 'Then'),
          h('button', { class: 'rr-node-m', type: 'button', 'aria-label': 'More actions', 'data-tip': 'More Actions', html: PB_SVG.dots, onclick: (e) => { e.stopPropagation(); nodeMenu(e.currentTarget, id); } })),
        h('div', { class: 'rr-node-t' }, n.label || 'Untitled'),
        n.k === 'split' ? h('div', { class: 'rr-node-s' }, `By ${RR_F[n.f].label.toLowerCase()}`)
          : n.k === 'check' ? h('div', { class: 'rr-node-s' }, rrSayGroup(n.cond))
          : h('div', { class: 'rr-node-acts' }, ...rfActLines(n.acts).map(([l, v]) => h('div', { class: 'rr-node-a' }, h('span', {}, l), h('b', {}, v)))));
      canvas.append(card); cards.set(id, card);
      for (const c of kids) {
        const cp = pos.get(c.node.id), cy = yOf(cp.depth);
        const on = path?.edges.includes(id + '>' + c.node.id);
        canvas.append(h('span', { class: 'rr-elabel' + (c.label === 'Yes' ? ' is-yes' : c.label === 'No' ? ' is-no' : '') + (on ? ' is-path' : '') + (c.isElse ? ' is-else' : ''),
          style: `left:${cp.x}px;top:${cy - 30}px` }, c.label));
      }
    }
    canvas.prepend(svg);
    canvas.style.transform = `scale(${st.zoom})`;
    const keep = [canvasBox.scrollLeft, canvasBox.scrollTop];
    canvasBox.replaceChildren(h('div', { class: 'rr-canvas-size', style: `width:${W * st.zoom}px;height:${H * st.zoom}px` }, canvas));
    /* opened, the start sits in the middle of the view; after that the view stays where you left it */
    requestAnimationFrame(() => { if (!centred && canvasBox.clientWidth) { canvasBox.scrollLeft = top.x * st.zoom - canvasBox.clientWidth / 2; centred = true; } else [canvasBox.scrollLeft, canvasBox.scrollTop] = keep; });
    /* each edge leaves from the bottom of its card, so the lines are drawn once the cards have their heights;
       the path a test takes is drawn last, over the rest */
    const draw = () => {
      svg.replaceChildren();
      const later = [];
      const edge = (x1, y1, x2, y2, on) => on ? later.push([x1, y1, x2, y2]) : line(x1, y1, x2, y2, false);
      edge(top.x, yOf(1) - 50, top.x, yOf(1), !!path);
      for (const [id, { x, depth, n }] of pos) {
        const y = yOf(depth) + (cards.get(id)?.offsetHeight || 80);
        for (const c of rfKids(n)) { const cp = pos.get(c.node.id); edge(x, y, cp.x, yOf(cp.depth), path?.edges.includes(id + '>' + c.node.id)); }
      }
      later.forEach(a => line(...a, true));
    };
    if (canvas.isConnected) draw(); else requestAnimationFrame(draw);
  };

  const nodeMenu = (anchor, id) => {
    const at = find(id); if (!at) return;
    const { n, parent, slot } = at;
    menu(anchor, [
      { label: 'Edit', icon: 'rename', run: () => { st.sel = id; paint(); } },
      { label: 'Add a check above', run: () => { const c = { id: nid(), k: 'check', label: 'New check', cond: { op: 'all', items: [{ f: 'value', o: 'gt', v: 250000 }] }, yes: n,
        no: { id: nid(), k: 'act', label: 'Whoever has the most room', acts: [{ k: 'assign' }, { k: 'handle', v: 'lawyer' }, { k: 'due', v: 4 }] } }; setAt(parent, slot, c); st.sel = c.id; commit(); } },
      n.k === 'act' ? { label: 'Split it by a field', run: () => { const s = { id: nid(), k: 'split', label: 'Counterparty region', f: 'region', ways: [{ v: ['EU'], next: { id: nid(), k: 'act', label: 'EU', acts: structuredClone(n.acts) } }],
        else: n }; setAt(parent, slot, s); st.sel = s.id; commit(); } } : null,
      parent ? { rule: true } : null,
      parent ? { label: n.k === 'act' ? 'Delete' : 'Delete, keep the first path', icon: 'trash', danger: true, run: () => {
        const was = structuredClone(D.flow);
        const keep = n.k === 'check' ? n.yes : n.k === 'split' ? (n.ways[0]?.next || n.else) : { id: nid(), k: 'act', label: 'Whoever has the most room', acts: [{ k: 'assign' }, { k: 'handle', v: 'lawyer' }, { k: 'due', v: 4 }] };
        setAt(parent, slot, keep); st.sel = null; commit();
        pbToast('Step deleted', { label: 'Undo', run: () => { D.flow = was; commit(); } }); } } : null,
    ].filter(Boolean));
  };

  const paintSide = () => {
    const at = st.sel && find(st.sel);
    wrap.classList.toggle('has-insp', !!at);
    if (!at) return side.replaceChildren();
    const { n } = at;
    const changed = () => { save(); paintCanvas(); paintBar(); };
    const body = [];
    if (n.k === 'split') {
      const pickable = Object.entries(RR_F).filter(([, F]) => F.kind === 'pick');
      body.push(h('div', { class: 'rr-sec-h' }, 'Split by'),
        rrBtn(RR_F[n.f].label, (a) => menu(a, pickable.map(([k, F]) => ({ label: F.label, tick: k === n.f, run: () => { n.f = k; n.ways.forEach(w => w.v = []); changed(); paintSide(); } })))),
        h('div', { class: 'rr-sec-h is-gap' }, 'Ways'),
        ...n.ways.map((w, i) => h('div', { class: 'rr-way' },
          rrBtn(w.v.length ? w.v.join(', ') : h('span', { class: 'rr-ph' }, 'Choose…'), (a) => rrMulti(a, RR_F[n.f].options(), w.v, (v) => { w.v = v; a.querySelector('.rr-sel-t').replaceChildren(v.join(', ') || 'Choose…'); changed(); })),
          h('button', { class: 'rr-x', type: 'button', 'aria-label': 'Remove way', 'data-tip': 'Remove', html: RR_X, onclick: () => { n.ways.splice(i, 1); changed(); paintSide(); } }))),
        h('div', { class: 'rr-adds' }, h('button', { class: 'rr-add', type: 'button', onclick: () => { n.ways.push({ v: [], next: { id: nid(), k: 'act', label: 'New path', acts: [{ k: 'assign' }, { k: 'handle', v: 'first' }, { k: 'due', v: 3 }] } }); changed(); paintSide(); } }, '+ Way')),
        h('p', { class: 'rr-insp-note' }, 'Anything that fits no way goes down Anything else.'));
    } else if (n.k === 'check') {
      body.push(h('div', { class: 'rr-sec-h' }, 'Yes when'), rrGroup(n.cond, changed));
    } else {
      body.push(h('div', { class: 'rr-sec-h' }, 'Then'), rrActs(n.acts, changed));
    }
    side.replaceChildren(
      h('header', { class: 'rr-insp-h' },
        h('span', { class: 'rr-node-k' }, n.k === 'split' ? 'Split' : n.k === 'check' ? 'Check' : 'Then'),
        h('button', { class: 'pbv-icon', type: 'button', 'aria-label': 'Close', 'data-tip': 'Close', html: PBV_X, onclick: () => { st.sel = null; paint(); } })),
      h('input', { class: 'rr-insp-name', value: n.label || '', placeholder: 'Name this step', oninput: (e) => { n.label = e.target.value; changed(); } }),
      h('div', { class: 'rr-insp-b' }, ...body));
  };

  const paint = () => { paintBar(); paintCanvas(); paintSide(); };
  paint();
  wrap.append(bar, h('div', { class: 'rr-flow-main' }, canvasBox, side));
  return h('div', { class: 'pb mx rr-flowpage' }, h('header', { class: 'lib-head pb-head' }, h('h1', { class: 'view-title' }, 'Routing rules'), ctas), wrap);
}
