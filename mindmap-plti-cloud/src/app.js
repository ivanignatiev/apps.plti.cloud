let data,
  graph,
  outline = false,
  panelMode = '',
  selected = new Set(),
  pending = '',
  matches = [],
  matchIndex = 0;
const current = () => graph.byId.get([...selected].at(-1)) || graph.byId.get('root');
const selection = () => (selected.size ? [...selected].map((id) => graph.byId.get(id)) : [current()]);
const workspace = createWorkspace(
  'mindmap-v1',
  parse,
  (map) => map.nodes.find((n) => n.id === 'root').title,
  activate,
  confirmClose,
);
function persist() {
  let ok = true;
  try {
    workspace.save();
  } catch {
    ok = false;
  }
  workspace.draw();
  status(ok);
}
function activate(map, external = false) {
  data = map;
  writing = false;
  if (!external) {
    selected.clear();
    setSelecting(false);
    panelMode = '';
    outline = false;
    $('#finder').hidden = true;
  }
  cancelMode();
  refresh(!external);
  if (external) status(true);
  else {
    resizeView();
    initialView();
  }
}
function refresh(save = true) {
  graph = indexMap(data);
  canvas.hidden = outline;
  $('#outline').hidden = !outline;
  $('#zoom').hidden = outline;
  for (const b of document.querySelectorAll('nav button')) {
    if (b.dataset.act === (outline ? 'outline' : 'map')) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  buildTopics();
  selected = new Set([...selected].filter((id) => boxes.has(id)));
  paintSelection();
  drawPanel();
  if (save) persist();
}
function edit(change) {
  const before = JSON.stringify(data);
  change();
  if (JSON.stringify(data) !== before) checkpoint(before);
  refresh();
}
function switchView(next) {
  if (outline === next) return;
  outline = next;
  refresh(false);
  if (outline) reveal(current().id);
  else initialView();
}
function select(ids) {
  selected = new Set(ids);
  paintSelection();
  drawPanel();
}
function paintSelection() {
  for (const [id, b] of boxes) {
    b.el.classList.toggle('chosen', selected.has(id));
    b.el.classList.toggle('found', !$('#finder').hidden && matches.includes(id));
  }
  const quick = $('#quick');
  if (selected.size === 1) {
    quick.innerHTML =
      tool('emoji', 'emoji', 'Emoji') +
      tool('todo', 'task', 'Toggle task') +
      tool('note', 'note', 'Notes') +
      tool('link', 'link', 'Link') +
      tool('more', 'more', 'More actions');
  } else {
    quick.innerHTML =
      tool('todo', 'task', 'Toggle tasks') +
      tool('summary', 'summary', 'Summary') +
      tool('details', 'palette', 'Topic styles') +
      tool('duplicate', 'copy', 'Duplicate') +
      tool('delete', 'delete', 'Delete');
  }
  positionQuick();
}
function positionQuick() {
  const el = $('#quick'),
    b = boxes.get(current().id);
  el.hidden =
    outline ||
    !selected.size ||
    !!pending ||
    !b ||
    !!$('.title[contenteditable]') ||
    canvas.classList.contains('dragging');
  if (el.hidden) return;
  const { w, h } = size(),
    x = view.x + b.x * view.k,
    y = view.y + (b.y - b.h / 2) * view.k;
  const width = el.offsetWidth,
    height = el.offsetHeight;
  const left = clamp(x - width / 2, 4, w - width - 4);
  const above = y - height - 12,
    below = y + (b.h + 24) * view.k + 4;
  // Keep the actions clear of nearby siblings, especially during multi-select.
  const available = (top) => {
    if (top < 75 || top + height > h - 68) return false;
    for (const other of boxes.values()) {
      const r = rect(other);
      if (
        view.x + r.l * view.k < left + width &&
        view.x + r.r * view.k > left &&
        view.y + r.t * view.k < top + height &&
        view.y + r.b * view.k > top
      )
        return false;
    }
    return true;
  };
  const top = [above, below, above - 48, below + 48, above - 96, below + 96].find(available);
  el.style.left = (top === undefined ? (w - width) / 2 : left) + 'px';
  el.style.top = (top ?? (w > 670 ? h - height - 20 : 76)) + 'px';
  if (x < 0 || x > w || y < 0 || y > h) el.hidden = true;
}
function rename(first) {
  const n = current(),
    b = boxes.get(n.id);
  if (!b) return;
  reveal(n.id);
  const el = b.el.querySelector('.title');
  if (el.isContentEditable) return;
  // Older Firefox releases don't recognize plaintext-only.
  el.setAttribute('contenteditable', 'plaintext-only');
  if (!el.isContentEditable) el.contentEditable = 'true';
  el.onpaste = (e) => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/[\r\n]+/g, ' '));
  };
  el.ondrop = (e) => e.preventDefault();
  el.setAttribute('aria-label', 'Topic title');
  $('#quick').hidden = true;
  el.focus({ preventScroll: true });
  getSelection().selectAllChildren(el);
  if (typeof first === 'string') {
    el.textContent = first;
    getSelection().collapse(el, el.childNodes.length);
  }
  el.onblur = () => {
    el.removeAttribute('contenteditable');
    el.onkeydown = null;
    const title = el.textContent.trim() || n.title;
    if (title !== n.title) edit(() => (n.title = title));
    else {
      el.textContent = n.title;
      positionQuick();
    }
  };
  el.onkeydown = (e) => {
    if (e.isComposing) return;
    if (['Enter', 'Tab', 'Escape'].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') el.textContent = n.title;
      el.blur();
      if (e.key === 'Tab') addTopic('child');
    }
  };
}
// Keep existing radiant branches on their side when inserting or moving siblings.
function preserveSides() {
  const root = boxes.get('root');
  if (root.layout === 'radiant') for (const c of root.kids) c.n.side = c.side;
}
function setPosition(n, x, y) {
  const { minimum, maximum } = schema.$defs.position;
  n.x = clamp(Math.round(x), minimum, maximum);
  n.y = clamp(Math.round(y), minimum, maximum);
}
function addTopic(kind, where) {
  const base = current(),
    parent = kind === 'floating' ? null : kind === 'sibling' && base.parent ? base.parent : base.id;
  const n = { ...data.newTopic, id: uid(), parent, title: parent ? 'New topic' : 'Floating topic' };
  if (!parent) {
    const { w, h } = size();
    const pos = where || point(w / 2, h / 2 + 100);
    if (!where) {
      while (
        [...boxes.values()].some(
          (b) => Math.abs(pos.x - b.x) < b.w / 2 + 90 && Math.abs(pos.y - b.y) < b.h / 2 + 32,
        )
      )
        pos.y += 70;
    }
    setPosition(n, pos.x, pos.y);
  }
  edit(() => {
    if (parent) delete graph.byId.get(parent).collapsed;
    if (kind === 'sibling' && base.parent) {
      if (base.parent === 'root') preserveSides();
      data.nodes.splice(data.nodes.indexOf(base) + 1, 0, n);
      if (base.parent === 'root' && boxes.get('root').layout === 'radiant') n.side = boxes.get(base.id).side;
    } else data.nodes.push(n);
    selected = new Set([n.id]);
  });
  rename();
}
function descendants(nodes) {
  const all = new Set(nodes);
  for (const n of all) for (const c of graph.children.get(n.id)) all.add(c);
  return all;
}
function topNodes() {
  const nodes = selection().filter((n) => n.id !== 'root');
  const ids = new Set(nodes.map((n) => n.id));
  return nodes.filter((n) => {
    for (let p = n.parent; p; p = graph.byId.get(p).parent) if (ids.has(p)) return false;
    return true;
  });
}
function deleteTopics() {
  const nodes = topNodes();
  if (!nodes.length) return toast('The central topic stays on the map.');
  const ids = new Set([...descendants(nodes)].map((n) => n.id));
  edit(() => {
    if (nodes.some((n) => n.parent === 'root')) preserveSides();
    data.nodes = data.nodes.filter((n) => !ids.has(n.id));
    data.relationships = data.relationships.filter((r) => !ids.has(r.from) && !ids.has(r.to));
    for (const s of data.summaries) s.ids = s.ids.filter((id) => !ids.has(id));
    data.summaries = data.summaries.filter((s) => s.ids.length >= 2);
    selected = new Set(nodes[0].parent ? [nodes[0].parent] : []);
  });
}
function toggleTask(n) {
  const { done, total } = graph.progress.get(n.id);
  edit(() => {
    for (const item of descendants([n])) if ('todo' in item) item.todo = done !== total;
  });
}
function panel(mode) {
  const wasOpen = !!panelMode;
  const fitted = !outline && Math.abs(view.k - fitScale()) < 0.01;
  panelMode = mode;
  drawPanel();
  if (wasOpen !== !!mode) {
    resizeView();
    if (fitted && innerWidth > 820) fit();
  }
  if (mode === 'details' && !outline) reveal(current().id);
}
const notes = $('.rich');
const emojiList = '💡 🎯 🚀 ⭐️ 🔥 📌 ✅ 🧠 📝 📅 💬 💎 🏆 ⚡️ 📣 ❤️ 👥 🎨 📦 🌱 🛠️ 🔍 📊 💰 💻 ⚙️ 🌍 🏁 🕒 📚 ☕️ 🎉';

function mapSettings() {
  const recent = Object.entries(data.newTopic || {})
    .map(([key, value]) => names[key][value])
    .join(' · ');
  return `${styleFields(true)}
    ${recent ? `<div class="recentStyle"><span>New topics use ${recent}</span><button data-act="clearRecent">Reset</button></div>` : ''}
    <h3>Color scheme</h3>
    ${schemeList()}
    <p>These defaults apply across the map. Select a topic to customize its shape, border, branch layout or color.</p>`;
}

function topicSettings(n, many) {
  const identity = many
    ? ''
    : `<label for="name">Title</label>
    <div class="identity">
      <button id="emojiButton" title="Choose emoji" aria-label="Choose emoji" aria-expanded="false">${n.emoji ? esc(n.emoji) : icon('emoji', 19)}</button>
      <input id="name" value="${esc(n.title)}">
    </div>
    <div id="emojiOptions" hidden>
      <div class="emojiGrid">${emojiList
        .split(' ')
        .map((e) => `<button data-emoji="${e}">${e}</button>`)
        .join('')}</div>
      <form class="row"><input id="symbol" aria-label="System emoji" placeholder="Paste an emoji" value="${esc(n.emoji || '')}">
      <button class="primary">Apply</button><button type="button" data-emoji="">Clear</button></form>
    </div>`;
  return `${identity}
    <div class="row"><button data-act="todo">${icon('task', 16)} ${'todo' in n ? 'Remove task' : 'Make task'}</button>
    ${many ? '' : `<button data-act="link">${icon('link', 16)} ${n.url ? 'Edit link' : 'Add link'}</button>`}</div>
    ${styleFields(false)}
    ${branchColors()}
    <div class="row resets"><button data-act="arrange">Reset positions</button></div>`;
}

function toggleEmoji() {
  const picker = $('#emojiOptions');
  picker.hidden = !picker.hidden;
  $('#emojiButton').setAttribute('aria-expanded', !picker.hidden);
  if (!picker.hidden) $('#symbol').select();
}

function bindIdentity(n) {
  $('#name').onchange = (e) => {
    const title = e.target.value.trim() || n.title;
    e.target.value = title;
    if (title === n.title) return;
    // Keep the next click's target mounted while leaving the title field.
    checkpoint(JSON.stringify(data));
    n.title = title;
    buildTopics();
    paintSelection();
    persist();
  };
  $('#name').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) e.target.blur();
  };
  $('#emojiButton').onclick = toggleEmoji;
  function setEmoji(value) {
    if (value && !singleEmoji(value)) return invalid($('#symbol'), 'Choose a single emoji.');
    edit(() => {
      if (value) n.emoji = value;
      else delete n.emoji;
    });
  }
  $('#emojiOptions form').onsubmit = (e) => {
    e.preventDefault();
    setEmoji($('#symbol').value.trim());
  };
  $('#emojiOptions').onclick = (e) => {
    const b = e.target.closest('[data-emoji]');
    if (b) setEmoji(b.dataset.emoji);
  };
}

function drawPanel() {
  closeChoices();
  const n = current(),
    many = selected.size > 1,
    global = panelMode === 'style';
  $('aside').hidden = !panelMode;
  $('#notes').hidden = panelMode !== 'details' || many;
  $('#insert [data-act=style]').setAttribute('aria-pressed', global);
  $('#viewTools [data-act=details]').setAttribute('aria-pressed', panelMode === 'details');
  if (!many && document.activeElement !== notes) notes.innerHTML = n.notes || '';
  if (!panelMode) return;
  const el = $('#properties');
  $('aside h2').textContent = global ? 'Map style' : many ? selected.size + ' topics' : 'Topic details';
  el.innerHTML = global ? mapSettings() : topicSettings(n, many);
  bindStyleFields(global);
  if (global) bindSchemes();
  else {
    if (!many) bindIdentity(n);
    el.querySelector('[type=color]').onchange = (e) => colorSelection(e.target.value);
  }
}
function colorSelection(color) {
  edit(() =>
    selection().forEach((n) => {
      if (color && (n.parent || color !== 'inherit')) n.color = color;
      else delete n.color;
    }),
  );
}
let writing = false;
notes.oninput = () => {
  const n = current();
  if (!writing) checkpoint(JSON.stringify(data));
  writing = true;
  n.notes = sanitize(notes.innerHTML);
  persist();
};
notes.onblur = () => {
  if (!writing) return;
  writing = false;
  const n = current(),
    b = boxes.get(n.id);
  if (!b) return;
  // Update just the edited topic so the next click keeps its pointer target.
  b.el.innerHTML = topicContent(b);
  if (!outline) {
    b.w = b.el.offsetWidth;
    b.h = b.el.offsetHeight;
    layoutMap();
    positionQuick();
  }
};
notes.onpaste = (e) => {
  e.preventDefault();
  document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
};
notes.ondrop = (e) => e.preventDefault();
for (const b of document.querySelectorAll('[data-format]')) {
  b.onmousedown = (e) => e.preventDefault();
  b.onclick = () => {
    notes.focus();
    document.execCommand(b.dataset.format);
  };
}
function invalid(input, message) {
  input.setCustomValidity(message);
  input.reportValidity();
  input.oninput = () => input.setCustomValidity('');
  return false;
}
function linkDialog(create = false) {
  const base = current();
  const n = create ? { ...data.newTopic, id: uid(), title: '', parent: base.id } : base;
  const title = create
    ? '<label>Title<input id="linkTitle" placeholder="Use the address as the title"></label>'
    : '';
  dialog(
    'Topic link',
    title +
      `<label>Web address<input id="url" type="url" required pattern="https?://[^\\s&lt;&gt;]+" placeholder="https://…" value="${esc(n.url || '')}"></label>`,
    () => {
      const value = $('#url').value;
      try {
        new URL(value);
      } catch {
        return invalid($('#url'), 'Enter a valid web address.');
      }
      edit(() => {
        n.url = value;
        if (create) {
          n.title = $('#linkTitle').value.trim() || value;
          delete base.collapsed;
          data.nodes.push(n);
          selected = new Set([n.id]);
        }
      });
      reveal(n.id);
    },
    'Apply',
    n.url ? () => edit(() => delete n.url) : null,
  );
}
function cancelMode() {
  pending = '';
  $('#hint').hidden = true;
  $('#menu').hidden = true;
}
function annotateSelection(kind, index) {
  const summary = kind === 'summary',
    list = summary ? data.summaries : data.relationships;
  const item = list[index],
    ids = [...selected];
  if (!item && (ids.length < 2 || (!summary && ids.length !== 2))) {
    pending = kind;
    $('#hint').hidden = false;
    $('#hint').textContent = summary
      ? 'Select topics, then click Summary again · Esc to cancel'
      : 'Select two topics to connect · Esc to cancel';
    select(ids.slice(0, 1));
    return;
  }
  cancelMode();
  const members = item ? (summary ? item.ids : [item.from, item.to]) : ids;
  dialog(
    summary ? 'Summary' : 'Relationship',
    `<p>${members.map((id) => esc(graph.byId.get(id).title)).join(summary ? ', ' : ' → ')}</p>
    <label>${summary ? 'Summary text' : 'Label (optional)'}<input id="label" value="${esc(item?.label ?? (summary ? 'Summary' : ''))}" ${summary ? 'required' : ''}></label>
    ${!summary && item && ('labelX' in item || 'labelY' in item) ? '<label class="row"><input type="checkbox" id="resetLabel"> Reset label position</label>' : ''}`,
    () => {
      const label = $('#label').value.trim();
      if (summary && !label) return invalid($('#label'), 'Enter a summary.');
      edit(() => {
        if (item) {
          item.label = label;
          if ($('#resetLabel')?.checked) {
            delete item.labelX;
            delete item.labelY;
          }
        } else if (summary) list.push({ ids, label });
        else {
          list.push({ from: ids[0], to: ids[1], label });
          // The two endpoints were selected to connect them, not to move them as a group.
          selected.clear();
        }
      });
      if (summary && !outline) fit();
    },
    item ? 'Apply' : 'Create',
    item ? () => edit(() => list.splice(index, 1)) : null,
  );
}
function search(step = 0) {
  const text = $('#query').value.toLowerCase().trim();
  matches = text
    ? data.nodes
        .filter((n) => [n.title, plain(n.notes), n.url, n.emoji].join(' ').toLowerCase().includes(text))
        .map((n) => n.id)
    : [];
  matchIndex = step && matches.length ? (matchIndex + matches.length + step) % matches.length : 0;
  $('#result').textContent = text ? (matches.length ? matchIndex + 1 : 0) + ' / ' + matches.length : '';
  const id = matches[matchIndex];
  if (!id) return paintSelection();
  if (!boxes.has(id))
    edit(() => {
      for (let p = graph.byId.get(id).parent; p; p = graph.byId.get(p).parent) delete graph.byId.get(p).collapsed;
    });
  select([id]);
  reveal(id, true);
}
$('#query').oninput = () => search();
function help() {
  const keys = [
    ['Edit topic', 'Double-click / F2'],
    ['Add child · sibling', 'Tab · Enter'],
    ['Select adjacent topic', 'Arrow keys'],
    ['Select multiple', 'Select tool or Shift + click / drag'],
    ['Move · reconnect', 'Drag onto space · topic'],
    ['Detach branch', 'Alt + drag'],
    ['Pan map', 'Drag background'],
    ['Zoom', 'Scroll'],
    ['Collapse or expand', 'Space'],
    ['Task · notes · link', 'T · N · ⌘/Ctrl K'],
    ['Copy · paste · duplicate', '⌘/Ctrl C · V · D'],
    ['Search', '⌘/Ctrl F'],
    ['Undo · redo', '⌘/Ctrl Z · Shift Z'],
    ['Fit · central topic', '1 · Home'],
    ['Cancel · deselect', 'Esc'],
  ];
  dialog(
    'Keyboard & mouse',
    keys
      .map(([label, key]) => `<div class="row">${label}<span class="space"></span><kbd>${key}</kbd></div>`)
      .join(''),
    () => {},
    'Done',
  );
}
