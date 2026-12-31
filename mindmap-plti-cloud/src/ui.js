const $ = (selector) => document.querySelector(selector);
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const paths = {
  map: 'M3 5h4v4H3zM3 15h4v4H3zM16 9h6v6h-6zM7 7c6 0 3 5 9 5M7 17c6 0 3-5 9-5',
  list: 'M4 5h.3M4 12h.3M4 19h.3M9 5h12M9 12h12M9 19h12',
  ordered: 'M3 4h1v5M3 9h2M2 15q1-3 3-1t-3 5h4M10 6h11M10 16h11',
  file: 'M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2zM2 10h20',
  cloud: 'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13.5 1A4.5 4.5 0 0 1 18 18M8 14l3 3 5-6',
  plus: 'M5 12h14M12 5v14',
  sibling: 'M5 3v11q0 2 2 2h3m6-6v12m-6-6h12',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  right: 'M9 6l6 6-6 6',
  undo: 'M9 4 3 10l6 6M3 10h11q7 0 7 7v2',
  redo: 'M15 4l6 6-6 6M21 10H10q-7 0-7 7v2',
  select: 'M6 4H3v3M10 4h4M18 4h2v3M20 10v1M3 11v3M3 18v2h3M10 20h1M11 10l10 5-5 1-1 5z',
  floating: 'M6 4H4v3M10 4h4M18 4h2v3M20 11v2M20 17v3h-2M14 20h-4M6 20H4v-3M4 13v-2M9 12h6M12 9v6',
  connect:
    'M6 17C8 3 14 21 18 7M14 8l4-2 2 4M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M22 4.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  summary: 'M4 5h7M4 12h7M4 19h7M14 3c6 0 0 9 7 9-7 0-1 9-7 9',
  palette: 'M12 2a10 10 0 1 0 0 20c4 0-1-6 4-6h2c6 0 5-14-6-14zM6 12h1m1-5h1m4-1h1m3 4h1',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  panel: 'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M15 3v18',
  fit: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  center: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 2v4m0 12v4M2 12h4m12 0h4m-10 0h.1',
  keyboard:
    'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M9 15h6',
  note: 'M4 4q0-1 1-1h14q1 0 1 1v10l-6 7H5q-1 0-1-1zM14 21v-7h6M8 8h8M8 12h3',
  emoji: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 9h.3M16 9h.3M8 14q4 5 8 0',
  link: 'M10 13q3 3 6 0l4-4a4 4 0 0 0-6-6l-3 3M14 11q-3-3-6 0l-4 4a4 4 0 0 0 6 6l3-3',
  task: 'M4 3h14M3 4v15q0 2 2 2h14q2 0 2-2v-8M8 11l4 4 10-11',
  check: 'M5 12l5 5L20 7',
  more: 'M5 12h.5M12 12h.5M19 12h.5',
  delete: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  edit: 'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',
  save: 'M4 3h12l5 5v13H3V3zM8 3v6h7V3M7 21v-7h10v7',
  export: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
  copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  collapse: 'M5 8l7 6 7-6M5 18h14',
};
function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === 'more' ? 3.5 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
for (const el of document.querySelectorAll('[data-icon]')) {
  el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
  if (!el.textContent.trim()) el.setAttribute('aria-label', el.title);
}
const tool = (action, symbol, title) =>
  `<button data-act="${action}" title="${title}" aria-label="${title}">${icon(symbol, 17)}</button>`;
const option = (action, symbol, title, key = '') =>
  `<button data-act="${action}">${icon(symbol, 16)}${title}<span class="space"></span><small>${key}</small></button>`;
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));

function sanitize(html) {
  const box = document.createElement('template');
  box.innerHTML = html;
  function clean(parent) {
    return Array.from(parent.childNodes, (node) => {
      if (node.nodeType === 3) return esc(node.textContent);
      const tag = node.nodeName.toLowerCase();
      if (tag === 'br') return '<br>';
      if (['script', 'style', 'template'].includes(tag)) return '';
      const inner = clean(node);
      return /^(b|strong|i|em|u|s|div|p|ul|ol|li)$/.test(tag) ? '<' + tag + '>' + inner + '</' + tag + '>' : inner;
    }).join('');
  }
  return clean(box.content);
}
function parse(plan) {
  validate(plan);
  for (const n of plan.nodes) if (n.notes) n.notes = sanitize(n.notes);
  return plan;
}
function plain(html) {
  const el = document.createElement('div');
  el.innerHTML = (html || '').replace(/<br>|<\/(div|p|li)>/g, '\n');
  return el.textContent.trim();
}
let toastTimer;
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3200);
}
function menu(anchor, html) {
  const el = $('#menu');
  el.innerHTML = html;
  el.hidden = false;
  const r = anchor.getBoundingClientRect?.() || anchor;
  el.style.left = clamp(r.left, 8, innerWidth - el.offsetWidth - 8) + 'px';
  el.style.top = clamp(r.bottom + 7, 8, innerHeight - el.offsetHeight - 8) + 'px';
}
function dialog(title, content, submit, accept = 'Apply', removable) {
  const box = $('#modal');
  box.innerHTML = `<form><div class="row"><h2 id="modalTitle">${esc(title)}</h2><span class="space"></span>${tool('cancel', 'close', 'Close')}</div>
    ${content}<footer>${removable ? '<button type="button" class="danger">Remove</button>' : ''}<span class="space"></span>
    <button type="button" data-act="cancel">Cancel</button><button class="primary">${accept}</button></footer></form>`;
  box.setAttribute('aria-labelledby', 'modalTitle');
  if (removable)
    $('#modal .danger').onclick = () => {
      box.close();
      removable();
    };
  $('#modal form').onsubmit = (e) => {
    e.preventDefault();
    if (submit() !== false) box.close();
  };
  $('#modal [data-act=cancel]').type = 'button';
  box.showModal();
  $('#modal input')?.select();
}
