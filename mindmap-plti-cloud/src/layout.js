const surface = $('#surface'),
  canvas = $('#canvas'),
  world = $('#world');
const view = { x: 0, y: 0, k: 1 };
let boxes = new Map(),
  bounds;
const size = () => ({ w: surface.clientWidth, h: surface.clientHeight });
const point = (x, y) => ({ x: (x - view.x) / view.k, y: (y - view.y) / view.k });
const rect = (b) => ({ l: b.x - b.w / 2, r: b.x + b.w / 2, t: b.y - b.h / 2, b: b.y + b.h / 2 });
function union(a, b) {
  return { l: Math.min(a.l, b.l), r: Math.max(a.r, b.r), t: Math.min(a.t, b.t), b: Math.max(a.b, b.b) };
}
function transform() {
  world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.k})`;
  canvas.style.backgroundPosition = `${view.x}px ${view.y}px`;
  $('[data-act=resetZoom]').textContent = Math.round(100 * view.k) + '%';
  positionQuick();
}
function zoom(k, x = size().w / 2, y = size().h / 2) {
  const p = point(x, y);
  view.k = clamp(k, 0.02, 4);
  view.x = x - p.x * view.k;
  view.y = y - p.y * view.k;
  transform();
}
function centerOn(p, k = view.k) {
  const { w, h } = size();
  Object.assign(view, { k, x: w / 2 - p.x * k, y: h / 2 - p.y * k });
  transform();
}
function initialView() {
  fit();
  if (size().w < 600 && !outline && view.k < 0.62) centerOn(boxes.get('root'), 0.62);
}
function fitScale() {
  const { w, h } = size(),
    { l, r, t, b } = bounds;
  return clamp(Math.min((w - Math.min(w * 0.11, 154)) / (r - l), (h - 174) / (b - t)), 0.02, 1.09);
}
function fit() {
  if (outline || !bounds) return;
  const { l, r, t, b } = bounds;
  centerOn({ x: (l + r) / 2, y: (t + b) / 2 }, fitScale());
}
function reveal(id, center = false) {
  if (outline) {
    $(`.outlineRow[data-id="${id}"]`)?.scrollIntoView?.({ block: 'nearest' });
    return;
  }
  const b = boxes.get(id);
  if (!b) return;
  if (center || view.k < 0.53) return centerOn(b, Math.max(view.k, 0.86));
  const { w, h } = size(),
    x = view.x + b.x * view.k,
    y = view.y + b.y * view.k;
  const dx = Math.min(w / 2, (b.w * view.k) / 2 + 24),
    dy = Math.min(h / 2, (b.h * view.k) / 2 + 114);
  view.x += clamp(x, dx, w - dx) - x;
  view.y += clamp(y, dy, h - dy) - y;
  transform();
}
function buildTopics() {
  boxes = new Map();
  const palette = data.palette;
  function branch(n, depth, color, layout, side) {
    const major = depth < 2,
      root = n.id === 'root';
    const parentColor = boxes.get(n.parent)?.base || color;
    const custom = n.color && n.color !== 'inherit';
    const base = custom ? n.color : n.color === 'inherit' ? parentColor : color;
    const c =
      depth < 2 || custom ? base : `color-mix(in srgb,${base} ${Math.max(58, 100 - 9 * (depth - 1))}%,white)`;
    const box = {
      n,
      depth,
      major,
      root,
      c,
      base,
      parentColor,
      autoColor: color,
      side,
      border: n.border || data.border,
      shape: n.shape || data.shape,
      inheritedLayout: layout,
      layout: n.layout || layout,
      x: 0,
      y: 0,
      kids: [],
    };
    boxes.set(n.id, box);
    if (!n.collapsed) {
      graph.children.get(n.id).forEach((child, i) => {
        const radial = box.layout === 'radiant' && (depth === 0 || n.layout === 'radiant');
        const dir = radial ? child.side || (i % 2 ? side : -side) : side;
        const childColor = root && !custom ? palette[i % palette.length] : base;
        // A spine connects events or causes. Stack their details to keep
        // subsequent generations from multiplying the length of the spine.
        const next = ['fishbone', 'timeline'].includes(box.layout) ? 'logic' : box.layout;
        box.kids.push(branch(child, depth + 1, childColor, next, dir));
      });
    }
    return box;
  }
  graph.children
    .get(null)
    .forEach((n, i) =>
      branch(n, 0, n.id === 'root' ? '#7044da' : palette[i % palette.length], data.layout || 'radiant', 1),
    );
  const container = outline ? $('#outline') : $('#topics');
  const html = [...boxes.values()]
    .map((b) => {
      const { n, major, root, c } = b;
      const category = (major ? ' major' : '') + (root ? ' root' : '');
      const light =
        root &&
        [1, 3, 5].reduce((sum, i, j) => sum + [0.299, 0.587, 0.114][j] * parseInt(c.slice(i, i + 2), 16), 0) > 160;
      const indent = outline ? 'padding-left:' + (b.depth * 24 + 6) + 'px;' : '';
      return `<div class="${outline ? 'outlineRow' : 'topic'}${category}" style="${indent}${light ? 'color:#232538;' : ''}--c:${c}" data-id="${n.id}" data-border="${b.border || ''}" data-shape="${b.shape || ''}">${topicContent(b)}</div>`;
    })
    .join('');
  container.innerHTML = outline ? '<div id="paper">' + html + '</div>' : html;
  for (const el of container.querySelectorAll('[data-id]')) {
    const b = boxes.get(el.dataset.id);
    b.el = el;
    if (!outline) {
      b.w = el.offsetWidth;
      b.h = el.offsetHeight;
    }
  }
  if (!outline) layoutMap();
}
function layoutMap() {
  for (const n of graph.children.get(null)) {
    const b = boxes.get(n.id);
    arrange(b);
    place(b, 0, 0);
  }
  drawEdges();
}
// Each subtree reports its occupied rectangle around its own origin.
// Lay out siblings as whole subtrees so different charts can be nested.
function arrange(b) {
  b.x = b.y = 0;
  for (const child of b.kids) arrange(child);
  const gap = b.root ? 44 : 22;
  const horizontal = b.root ? (size().w < 600 ? 44 : 107) : 63;
  if (b.layout === 'tree') {
    // Each folder reserves its full expanded height before the next sibling.
    let top = b.h / 2 + (b.root ? 30 : 22);
    for (const c of b.kids) {
      c.dx = -b.w / 2 + 38 - c.area.l;
      c.dy = top - c.area.t;
      top += c.area.b - c.area.t + 22;
    }
  } else if (b.layout === 'org') {
    let x = 0;
    for (const c of b.kids) {
      c.dx = x - c.area.l;
      c.dy = b.h / 2 + 69 - c.area.t;
      x += c.area.r - c.area.l + 32;
    }
    for (const c of b.kids) c.dx -= (x - 32) / 2;
  } else if (['timeline', 'fishbone'].includes(b.layout)) {
    const fish = b.layout === 'fishbone';
    // Alternate above and below the spine, reusing the opposite row's space.
    const edge = [b.w / 2 + 60, b.w / 2 + 60];
    let last = 0;
    b.kids.forEach((c, i) => {
      const row = i % 2;
      const backward = b.side === 1 ? -c.area.l : c.area.r;
      const forward = b.side === 1 ? c.area.r : -c.area.l;
      const x = Math.max(edge[row] + backward, last + (fish ? 107 : 90));
      c.dx = b.side * x;
      c.dy = row === 0 ? -64 - c.area.b : 64 - c.area.t;
      edge[row] = x + forward + 50;
      last = x;
    });
  } else {
    for (const dir of [-1, 1]) {
      const group = b.kids.filter((c) => c.side === dir);
      let y = 0;
      for (const c of group) {
        c.dx = dir * (b.w / 2 + horizontal) - (dir === 1 ? c.area.l : c.area.r);
        c.dy = y - c.area.t;
        y += c.area.b - c.area.t + gap;
      }
      for (const c of group) c.dy -= (y - gap) / 2;
    }
  }
  b.area = rect(b);
  for (const c of b.kids) {
    const { l, r, t, b: bottom } = c.area;
    b.area = union(b.area, { l: l + c.dx, r: r + c.dx, t: t + c.dy, b: bottom + c.dy });
  }
}
function place(b, x, y) {
  b.x = x + (b.n.x || 0);
  b.y = y + (b.n.y || 0);
  b.el.style.left = b.x - b.w / 2 + 'px';
  b.el.style.top = b.y - b.h / 2 + 'px';
  for (const c of b.kids) place(c, b.x + c.dx, b.y + c.dy);
}
const stroke = (d, c, w = 2, extra = '') =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none" ${extra}/>`;
function ribbon(x, y, u, v, width, end, c) {
  const a = x + (u - x) * 0.48,
    b = x + (u - x) * 0.44;
  // Offset the controls across the steep part too, so near-vertical
  // branches keep a visible taper at the bend.
  const shift = Math.sign((v - y) * (u - x)) * Math.min(1, Math.abs((v - y) / (u - x || 1)));
  const d = `M${x} ${y - width} C${a + width * shift} ${y - width} ${b + end * shift} ${v - end} ${u} ${v - end}
    L${u} ${v + end} C${b - end * shift} ${v + end} ${a - width * shift} ${y + width} ${x} ${y + width}Z`;
  return `<path fill="${c}" d="${d}"/>`;
}
function branchLines(b) {
  let svg = '';
  const { x, y, layout, kids, side } = b;
  const spine = layout === 'timeline' || layout === 'fishbone';
  if (spine && kids.length) {
    const last = kids.at(-1);
    svg += stroke(`M${x} ${y}H${last.x + side * (layout === 'fishbone' ? 76 : 35)}`, b.c, 3);
  }
  for (const c of kids) {
    const dir = c.x > x ? 1 : -1;
    const underline = !c.major && !c.border && !c.shape && layout !== 'tree';
    const u = c.x - (dir * c.w) / 2,
      v = c.y + (underline ? c.h / 2 : 0);
    const start = x + dir * (b.w / 2 - (b.root ? 20 : 3)),
      sy = y + (b.major || b.border || b.shape ? 0 : b.h / 2);
    if (layout === 'tree') {
      const rail = x - b.w / 2 + 16;
      const end = c.x - c.w / 2;
      svg += stroke(`M${rail} ${y + b.h / 2}V${c.y}`, b.c, 2);
      svg += stroke(`M${rail} ${c.y}H${end}`, c.c, 2);
    } else if (layout === 'org') {
      const mid = (y + c.y) / 2;
      svg += stroke(`M${x} ${y}V${mid}H${c.x}V${c.y - c.h / 2}`, c.c, 2.4);
    } else if (spine) {
      const join = c.x + (layout === 'fishbone' ? side * 54 : 0);
      svg += stroke(`M${join} ${y}L${c.x} ${c.y + ((c.y < y ? 1 : -1) * c.h) / 2}`, c.c, 2.6);
      if (layout === 'timeline') svg += `<circle cx="${join}" cy="${y}" r="5" fill="${c.c}"/>`;
    } else if (layout === 'logic') {
      const mid = (start + u) / 2;
      svg += stroke(`M${start} ${sy}H${mid}V${v}H${u}`, c.c, 2.5);
    } else {
      svg += ribbon(start, sy, u, v, b.root ? 6 : 2.5, c.major ? 2.8 : 1.15, c.c);
    }
    if (underline) svg += stroke(`M${u} ${v}h${dir * c.w}`, c.c, 2.2);
  }
  return svg;
}
// Actual screen geometry includes manual offsets and in-flight drags. Hidden
// descendants don't contribute to either a summary or the fit bounds.
function subtreeBounds(box) {
  let area = rect(box);
  for (const child of box.kids) area = union(area, subtreeBounds(child));
  box.extent = area;
  return area;
}
// Reuse measured label elements in a drag. Only positions change until drop.
const annotations = new Map();
function drawEdges(preview = false, labelDrag = null) {
  bounds = graph.children
    .get(null)
    .map((n) => subtreeBounds(boxes.get(n.id)))
    .reduce(union);
  let svg =
    '<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4 0 8Z" fill="#7864aa"/></marker></defs>';
  for (const b of boxes.values()) svg += branchLines(b);
  const labels = $('#labels');
  if (!preview) {
    labels.innerHTML = '';
    annotations.clear();
  }
  const occupied = [...boxes.values()];
  function annotate(kind, i, text, x, y, align = 0, offset = null) {
    const key = kind + i;
    if (!annotations.has(key)) {
      const el = document.createElement('button');
      el.className = 'annotation';
      el.dataset.act = kind;
      el.dataset.index = i;
      if (kind === 'relationship') el.title = 'Drag to move · Click to edit';
      el.textContent = text;
      labels.append(el);
      annotations.set(key, { el, w: el.offsetWidth, h: el.offsetHeight });
    }
    const { el, w, h } = annotations.get(key);
    x += (align * w) / 2;
    // Keep an annotation accessible when the direct path crosses another topic.
    const overlaps = (cx, cy) =>
      occupied.some((b) => Math.abs(b.x - cx) < (b.w + w) / 2 + 4 && Math.abs(b.y - cy) < (b.h + h) / 2 + 4);
    const anchorX = x,
      anchorY = y;
    if (offset) {
      x += offset.labelX || 0;
      y += offset.labelY || 0;
    } else if (align) {
      while (overlaps(x, y)) x += align * 32;
    } else {
      const start = y;
      let step = 0;
      while (overlaps(x, y)) {
        step++;
        y = start + Math.ceil(step / 2) * (step % 2 ? -1 : 1) * 24;
      }
    }
    if (kind === 'relationship') {
      // Include any automatic collision adjustment in the initial drag position.
      const labelX = x - anchorX,
        labelY = y - anchorY;
      Object.assign(annotations.get(key), { labelX, labelY });
      if (Math.abs(labelX) > w / 2 + 5 || Math.abs(labelY) > h / 2 + 5) {
        svg += stroke(`M${anchorX} ${anchorY}L${x} ${y}`, '#9483be', 1.5, 'stroke-dasharray="2 4"');
        svg += `<circle cx="${anchorX}" cy="${anchorY}" r="3" fill="#7864aa"/>`;
      }
    }
    el.style.left = x - w / 2 + 'px';
    el.style.top = y - h / 2 + 'px';
    occupied.push({ x, y, w, h });
    bounds = union(bounds, rect({ x, y, w, h }));
  }
  data.relationships.forEach(({ from, to, label }, i) => {
    const a = boxes.get(from),
      b = boxes.get(to);
    if (!a || !b) return;
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(190, 72 + len * 0.25);
    const x = (a.x + b.x) / 2 + (dy / len) * bend,
      y = (a.y + b.y) / 2 - (dx / len) * bend;
    const edge = (n) => {
      const rx = (x - n.x) / (n.w / 2 + 4),
        ry = (y - n.y) / (n.h / 2 + 4);
      const t = 1 / (n.shape === 'ellipse' ? Math.hypot(rx, ry) || 1 : Math.max(Math.abs(rx), Math.abs(ry), 0.001));
      return { x: n.x + (x - n.x) * t, y: n.y + (y - n.y) * t };
    };
    const p = edge(a),
      q = edge(b);
    svg += stroke(
      `M${p.x} ${p.y}Q${x} ${y} ${q.x} ${q.y}`,
      '#7864aa',
      2,
      'stroke-dasharray="6 5" marker-end="url(#arrow)"',
    );
    const item = data.relationships[i];
    const offset = labelDrag?.index === i ? labelDrag.offset : 'labelX' in item || 'labelY' in item ? item : null;
    annotate('relationship', i, label || '↗', (p.x + 2 * x + q.x) / 4, (p.y + 2 * y + q.y) / 4, 0, offset);
  });
  data.summaries.forEach(({ ids, label }, i) => {
    const members = ids.map((id) => boxes.get(id)).filter(Boolean);
    if (members.length < 2) return;
    const { l, r, t, b } = members.map((box) => box.extent).reduce(union);
    const side = members[0].side;
    const dir = members.every((box) => box.side === side) ? side : l + r < 0 ? -1 : 1;
    const y = (t + b) / 2;
    let x = dir > 0 ? r + 12 : l - 12;
    // Keep the entire brace clear of adjacent subtrees and other annotations.
    const obstacles = occupied.map(rect).filter((a) => a.t < b && a.b > t);
    obstacles.sort((a, b) => dir * (a.l - b.l));
    for (const a of obstacles) {
      if (dir > 0 && a.l < x + 32 && a.r > x - 4) x = a.r + 12;
      if (dir < 0 && a.r > x - 32 && a.l < x + 4) x = a.l - 12;
    }
    const arm = dir * 14;
    svg += stroke(
      `M${x} ${t}q${arm} 0 ${arm} 12V${y - 12}q0 12 ${arm} 12q${-arm} 0 ${-arm} 12V${b - 12}q0 12 ${-arm} 12`,
      '#9483be',
      2,
      `data-summary="${i}"`,
    );
    occupied.push({ x: x + arm, y, w: 28, h: b - t });
    annotate('summary', i, label, x + dir * 37, y, dir);
  });
  $('#edges').innerHTML = svg;
}
