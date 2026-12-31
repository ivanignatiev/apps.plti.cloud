function topicMenu(anchor) {
  menu(
    anchor,
    option('rename', 'edit', 'Rename', 'F2') +
      option('child', 'plus', 'Add child', 'Tab') +
      option('sibling', 'plus', 'Add sibling', 'Enter') +
      option('details', 'panel', 'Details') +
      option('collapse', 'collapse', 'Collapse / expand', 'Space') +
      '<hr>' +
      option('duplicate', 'copy', 'Duplicate') +
      option('detach', 'floating', 'Detach') +
      option('delete', 'delete', 'Delete', 'Del'),
  );
}
let selecting = false;
function setSelecting(enabled) {
  selecting = enabled;
  canvas.classList.toggle('selecting', enabled);
  $('[data-act=select]').setAttribute('aria-pressed', enabled);
}
function action(act, b) {
  $('#menu').hidden = true;
  const n = current();
  if (pending && act !== 'summary' && act !== 'relationship') cancelMode();
  switch (act) {
    case 'select':
      setSelecting(!selecting);
      break;
    case 'map':
    case 'outline':
      switchView(act === 'outline');
      break;
    case 'cancel':
      b.closest('dialog').close();
      break;
    case 'undo':
    case 'redo':
      undo(act === 'redo');
      break;
    case 'child':
    case 'sibling':
    case 'floating':
      addTopic(act);
      break;
    case 'addMenu':
      menu(
        b,
        option('child', 'plus', 'Child topic', 'Tab') +
          option('sibling', 'plus', 'Sibling topic', 'Enter') +
          option('floating', 'floating', 'Floating topic') +
          option('urlTopic', 'link', 'Link topic'),
      );
      break;
    case 'urlTopic':
      linkDialog(true);
      break;
    case 'rename':
      rename();
      break;
    case 'more':
      topicMenu(b);
      break;
    case 'details':
    case 'style':
      panel(panelMode === act && b?.closest('#tools') ? '' : act);
      break;
    case 'hidePanel':
      panel('');
      break;
    case 'note':
      select([n.id]);
      panel('details');
      notes.focus();
      break;
    case 'emoji':
      panel('details');
      toggleEmoji();
      break;
    case 'link':
      linkDialog();
      break;
    case 'todo':
      edit(() =>
        selection().forEach((item) => {
          if ('todo' in item) delete item.todo;
          else item.todo = false;
        }),
      );
      break;
    case 'toggle':
      toggleTask(n);
      break;
    case 'collapse':
      edit(() =>
        selection().forEach((item) => {
          if (graph.children.get(item.id).length) item.collapsed = !item.collapsed;
        }),
      );
      break;
    case 'clearRecent':
      edit(() => delete data.newTopic);
      break;
    case 'autoColor':
      colorSelection();
      break;
    case 'arrange':
      edit(() => {
        for (const item of descendants(selection()))
          if (item.parent) {
            delete item.x;
            delete item.y;
            delete item.side;
          }
      });
      fit();
      break;
    case 'delete':
      deleteTopics();
      break;
    case 'duplicate':
      duplicate();
      break;
    case 'detach':
      if (outline) switchView(false);
      moveNodes(topNodes(), null, 0, 0, true);
      break;
    case 'relationship':
    case 'summary':
      setSelecting(false);
      annotateSelection(act, b?.dataset.index);
      break;
    case 'in':
    case 'out':
    case 'resetZoom':
      zoom(act === 'in' ? view.k * 1.2 : act === 'out' ? view.k / 1.2 : 1);
      break;
    case 'fit':
      fit();
      break;
    case 'center':
      switchView(false);
      centerOn(boxes.get('root'), 1);
      select(['root']);
      break;
    case 'help':
      help();
      break;
    case 'search':
      $('#finder').hidden = false;
      $('#query').focus();
      $('#query').select();
      search();
      break;
    case 'prev':
    case 'next':
      search(act === 'next' ? 1 : -1);
      break;
    case 'endSearch':
      $('#finder').hidden = true;
      matches = [];
      paintSelection();
      canvas.focus();
      break;
    default:
      hostAction(act, b);
  }
}
function choose(id, extend = false) {
  const ids = new Set(extend || pending ? selected : []);
  if (ids.has(id) && extend) ids.delete(id);
  else ids.add(id);
  select(ids);
  if (pending === 'relationship' && ids.size === 2) annotateSelection(pending);
}
// Defer the first resize so the second click of a rename still hits the topic.
let detailsTimer;
function clickTopic(id, extend) {
  const linking = pending;
  choose(id, extend);
  if (linking || extend || panelMode === 'details') return;
  detailsTimer = setTimeout(() => {
    if (selected.size === 1 && current().id === id && !drag && !$('.title[contenteditable]')) panel('details');
  }, 270);
}
document.addEventListener('pointerdown', (e) => {
  clearTimeout(detailsTimer);
  if (!e.target.closest('#menu')) $('#menu').hidden = true;
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  const el = e.target.closest('[data-id]');
  if (el && b) select([el.dataset.id]);
  if (b?.dataset.act) action(b.dataset.act, b);
  else if (b?.dataset.color) colorSelection(b.dataset.color);
  else if (el && outline && !e.target.closest('a,[contenteditable]'))
    clickTopic(el.dataset.id, selecting || e.shiftKey || e.ctrlKey || e.metaKey);
});
surface.ondblclick = (e) => {
  clearTimeout(detailsTimer);
  if (selecting || e.target.closest('a,button,[contenteditable]')) return;
  const el = e.target.closest('[data-id]');
  if (el) {
    select([el.dataset.id]);
    rename();
  } else if (e.target === canvas) addTopic('floating', point(e.offsetX, e.offsetY));
};
surface.oncontextmenu = (e) => {
  const el = e.target.closest('[data-id]');
  if (!el || e.target.closest('a,[contenteditable]')) return;
  e.preventDefault();
  if (!selected.has(el.dataset.id)) select([el.dataset.id]);
  topicMenu({ left: e.clientX, bottom: e.clientY });
};

let clipboard;
function copyNodes() {
  const roots = topNodes();
  if (!roots.length) return;
  const ids = new Set([...descendants(roots)].map((n) => n.id));
  clipboard = structuredClone({
    nodes: data.nodes.filter((n) => ids.has(n.id)),
    relationships: data.relationships.filter((r) => ids.has(r.from) && ids.has(r.to)),
    summaries: data.summaries.filter((s) => s.ids.every((id) => ids.has(id))),
  });
}
function pasteNodes(duplicate = false) {
  if (!clipboard) return;
  const destination = current(),
    ids = new Map(clipboard.nodes.map((n) => [n.id, uid()]));
  edit(() => {
    selected.clear();
    if (!duplicate) delete destination.collapsed;
    for (const n of clipboard.nodes) {
      const copy = { ...n, id: ids.get(n.id) };
      if (ids.has(n.parent)) copy.parent = ids.get(n.parent);
      else {
        if (!duplicate) copy.parent = destination.id;
        delete copy.side;
        delete copy.x;
        delete copy.y;
        if (!copy.parent) setPosition(copy, (n.x || 0) + 40, (n.y || 0) + 80);
        selected.add(copy.id);
      }
      data.nodes.push(copy);
    }
    for (const r of clipboard.relationships)
      data.relationships.push({ ...r, from: ids.get(r.from), to: ids.get(r.to) });
    for (const s of clipboard.summaries) data.summaries.push({ ...s, ids: s.ids.map((id) => ids.get(id)) });
  });
  reveal(current().id);
}
function duplicate() {
  if (!topNodes().length) return toast('Select a branch to duplicate.');
  const saved = clipboard;
  copyNodes();
  pasteNodes(true);
  clipboard = saved;
}
function moveNodes(nodes, target, dx, dy, detach, zone = 'target') {
  if (!nodes.length) return;
  if (target && descendants(nodes).has(target)) return refresh(false);
  edit(() => {
    if (nodes.some((n) => n.parent === 'root') || target?.parent === 'root') preserveSides();
    if (target) {
      const reorder = zone !== 'target' && target.parent;
      const parent = reorder ? target.parent : target.id;
      delete graph.byId.get(parent).collapsed;
      data.nodes = data.nodes.filter((n) => !nodes.includes(n));
      const index = reorder ? data.nodes.indexOf(target) + Number(zone === 'after') : data.nodes.length;
      data.nodes.splice(index, 0, ...nodes);
      for (const n of nodes) {
        n.parent = parent;
        delete n.x;
        delete n.y;
        delete n.side;
        if (reorder && parent === 'root' && boxes.get('root').layout === 'radiant')
          n.side = boxes.get(target.id).side;
      }
    } else {
      for (const n of nodes) {
        const pos = detach ? boxes.get(n.id) : n;
        if (detach) {
          n.parent = null;
          delete n.side;
        }
        setPosition(n, (pos.x || 0) + dx, (pos.y || 0) + dy);
      }
    }
  });
  if (target) reveal(nodes[0].id);
}

let drag = null,
  pinch = null;
const touches = new Map();
function touchPair() {
  const [a, b] = touches.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
}
function localPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
canvas.onpointerdown = (e) => {
  if (e.pointerType === 'touch' && !e.target.closest('button,a,[contenteditable]')) {
    touches.set(e.pointerId, localPoint(e));
    if (touches.size === 2) {
      if (drag) {
        const first = drag.pointer;
        endDrag({ pointerId: first }, true);
        canvas.setPointerCapture(first);
      }
      canvas.setPointerCapture(e.pointerId);
      const { x, y, distance } = touchPair();
      pinch = { origin: point(x, y), scale: view.k / distance };
      return;
    }
  }
  if (e.button !== 0 || drag || pinch) return;
  const label = e.target.closest('.annotation[data-act=relationship]');
  if (label) {
    const index = Number(label.dataset.index);
    const { labelX, labelY } = annotations.get('relationship' + index);
    drag = { ...localPoint(e), mode: 'label', pointer: e.pointerId, index, labelX, labelY };
    label.setPointerCapture(e.pointerId);
    return;
  }
  if (e.target.closest('button,a,[contenteditable]')) return;
  const id = e.target.closest('.topic')?.dataset.id;
  const extend = selecting || e.shiftKey || e.ctrlKey || e.metaKey;
  const mode = id && id !== 'root' ? 'nodes' : !id && extend ? 'box' : 'pan';
  drag = {
    ...localPoint(e),
    pointer: e.pointerId,
    id,
    extend,
    mode,
    original: { ...view },
    selection: new Set(selected),
  };
  (id ? boxes.get(id).el : canvas).setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, localPoint(e));
  if (pinch) {
    const { x, y, distance } = touchPair();
    view.k = clamp(pinch.scale * distance, 0.02, 4);
    view.x = x - pinch.origin.x * view.k;
    view.y = y - pinch.origin.y * view.k;
    transform();
    return;
  }
  if (!drag || drag.pointer !== e.pointerId) return;
  const p = localPoint(e),
    d = drag;
  const dx = p.x - d.x,
    dy = p.y - d.y;
  if (!d.started) {
    if (Math.hypot(dx, dy) < 5) return;
    d.started = true;
    canvas.classList.add('dragging');
    $('#quick').hidden = true;
    if (d.mode === 'nodes') {
      if (!selected.has(d.id)) choose(d.id, d.extend);
      d.nodes = topNodes();
      d.moving = [...descendants(d.nodes)].map((n) => boxes.get(n.id)).filter(Boolean);
      d.origins = d.moving.map((box) => ({ box, x: box.x, y: box.y }));
      for (const b of d.moving) b.el.classList.add('moving');
    }
  }
  if (d.mode === 'label') {
    const { minimum, maximum } = schema.$defs.position;
    d.offset = {
      labelX: clamp(d.labelX + dx / view.k, minimum, maximum),
      labelY: clamp(d.labelY + dy / view.k, minimum, maximum),
    };
    drawEdges(true, d);
  } else if (d.mode === 'pan') {
    view.x = d.original.x + dx;
    view.y = d.original.y + dy;
    transform();
  } else if (d.mode === 'box') {
    const l = Math.min(d.x, p.x),
      t = Math.min(d.y, p.y);
    const el = $('#marquee');
    el.hidden = false;
    Object.assign(el.style, {
      left: l + 'px',
      top: t + 'px',
      width: Math.abs(dx) + 'px',
      height: Math.abs(dy) + 'px',
    });
    const a = point(l, t),
      z = point(l + Math.abs(dx), t + Math.abs(dy));
    const ids = new Set(d.selection);
    for (const [id, b] of boxes) {
      const r = rect(b);
      if (r.r > a.x && r.l < z.x && r.b > a.y && r.t < z.y) ids.add(id);
    }
    select(ids);
  } else {
    d.dx = dx / view.k;
    d.dy = dy / view.k;
    // Preview in map coordinates, keeping the document untouched until drop.
    for (const { box, x, y } of d.origins) {
      box.x = x + d.dx;
      box.y = y + d.dy;
      box.el.style.transform = `translate(${d.dx}px,${d.dy}px)`;
    }
    drawEdges(true);
    d.target?.classList.remove('before', 'after', 'target');
    d.target = e.altKey ? null : document.elementFromPoint(e.clientX, e.clientY)?.closest('.topic:not(.moving)');
    if (d.target) {
      const r = d.target.getBoundingClientRect(),
        fraction = (e.clientY - r.top) / r.height;
      d.zone =
        d.target.dataset.id === 'root'
          ? 'target'
          : fraction < 0.21
            ? 'before'
            : fraction > 0.79
              ? 'after'
              : 'target';
      d.target.classList.add(d.zone);
    }
  }
};
function endDrag(e, cancel = false) {
  const d = drag;
  if (!d || e.pointerId !== d.pointer) return;
  drag = null;
  canvas.classList.remove('dragging');
  $('#marquee').hidden = true;
  if (d.mode === 'label') {
    if (d.started) {
      if (cancel) drawEdges();
      else edit(() => Object.assign(data.relationships[d.index], d.offset));
      positionQuick();
    }
    return;
  }
  if (cancel) {
    Object.assign(view, d.original);
    selected = d.selection;
    refresh(false);
    transform();
    return;
  }
  if (!d.started) {
    if (d.id) clickTopic(d.id, d.extend);
    else if (!pending) {
      if (panelMode === 'details') panel('');
      select([]);
    }
  } else if (d.mode === 'nodes') {
    for (const { box, x, y } of d.origins) Object.assign(box, { x, y });
    moveNodes(d.nodes, graph.byId.get(d.target?.dataset.id), d.dx, d.dy, e.altKey, d.zone);
  }
  positionQuick();
}
function releasePointer(e) {
  touches.delete(e.pointerId);
  if (touches.size < 2) pinch = null;
  endDrag(e, e.type === 'pointercancel');
}
canvas.onpointerup = canvas.onpointercancel = releasePointer;
canvas.onwheel = (e) => {
  e.preventDefault();
  if (drag) return;
  const p = localPoint(e);
  zoom(view.k * Math.exp(-clamp(e.deltaY, -150, 150) * 0.002), p.x, p.y);
};
function navigate(key, extend) {
  const origin = boxes.get(current().id);
  let nearest,
    score = Infinity;
  if (outline) {
    const ids = [...boxes.keys()];
    nearest = ids[ids.indexOf(current().id) + (['ArrowUp', 'ArrowLeft'].includes(key) ? -1 : 1)];
  } else {
    for (const [id, b] of boxes) {
      const dx = b.x - origin.x,
        dy = b.y - origin.y;
      const dist = { ArrowRight: dx, ArrowLeft: -dx, ArrowUp: -dy, ArrowDown: dy }[key];
      const cross = ['ArrowRight', 'ArrowLeft'].includes(key) ? dy : dx;
      const weight = dist + Math.abs(cross) * 2;
      if (dist > 1 && weight < score) {
        nearest = id;
        score = weight;
      }
    }
  }
  if (nearest) {
    choose(nearest, extend);
    reveal(nearest);
  }
}
document.addEventListener('keydown', (e) => {
  clearTimeout(detailsTimer);
  if (e.defaultPrevented || e.isComposing || $('dialog[open]')) return;
  if (drag && e.key !== 'Escape') return;
  const key = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey;
  if (e.target === $('#query') && key === 'enter') {
    e.preventDefault();
    search(e.shiftKey ? -1 : 1);
    return;
  }
  if (key === 'escape' && !e.target.closest('.title')) {
    if (drag) return endDrag({ pointerId: drag.pointer }, true);
    if (selecting) return setSelecting(false);
    cancelMode();
    document.activeElement.blur();
    if (!$('#finder').hidden) action('endSearch');
    else if (panelMode) panel('');
    else select([]);
    return;
  }
  if (mod && ['s', 'o'].includes(key)) return hostKey(e, key);
  if (e.target.closest('input,select,[contenteditable]')) return;
  if (mod) {
    const command = { f: 'search', k: 'link', d: 'duplicate', '=': 'in', '+': 'in', '-': 'out', 0: 'fit' }[key];
    if (command) {
      e.preventDefault();
      e.stopPropagation();
      action(command);
    } else if (['c', 'v', 'x'].includes(key)) {
      e.preventDefault();
      if (key === 'v') pasteNodes();
      else {
        copyNodes();
        if (key === 'x') deleteTopics();
      }
    } else hostKey(e, key);
    return;
  }
  if (e.altKey || (e.target.closest('button,a') && ['enter', ' '].includes(key))) return;
  if (key === 'tab' && e.target.closest('button,a')) return;
  const command = {
    tab: 'child',
    enter: 'sibling',
    f2: 'rename',
    delete: 'delete',
    backspace: 'delete',
    ' ': 'collapse',
    t: 'todo',
    n: 'note',
    1: 'fit',
    home: 'center',
    '?': 'help',
    '/': 'search',
    '+': 'in',
    '-': 'out',
  }[key];
  if (command) {
    e.preventDefault();
    action(command);
  } else if (key.startsWith('arrow')) {
    e.preventDefault();
    navigate(e.key, e.shiftKey);
  } else if (selected.size === 1 && e.key.length === 1) {
    e.preventDefault();
    rename(e.key);
  }
});
data = workspace.restore();
refresh(false);
status(!$('#storageWarning') || $('#storageWarning').hidden);
initialView();
let lastSize = size();
function resizeView() {
  const next = size();
  // The compact canvas changes text and padding as the inspector opens.
  if (!outline && next.w <= 600 !== lastSize.w <= 600) {
    for (const b of boxes.values()) {
      b.w = b.el.offsetWidth;
      b.h = b.el.offsetHeight;
    }
    layoutMap();
  }
  if (lastSize.w && lastSize.h) {
    view.x += (next.w - lastSize.w) / 2;
    view.y += (next.h - lastSize.h) / 2;
    transform();
  } else fit();
  lastSize = next;
}
new ResizeObserver(resizeView).observe(surface);
