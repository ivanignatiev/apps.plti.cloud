const $ = (q, root=document) => root.querySelector(q);
const $$ = (q, root=document) => [...root.querySelectorAll(q)];
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function hrefOf(value) {
  let v = value.trim();
  if (/^www\./i.test(v)) v = 'https://' + v;
  if (!/^(https?:\/\/|mailto:)/i.test(v)) return '';
  try { return new URL(v).href } catch { return '' }
}
function plain(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  for (const br of t.content.querySelectorAll('br')) br.replaceWith('\n');
  for (const block of t.content.querySelectorAll('div,p,li')) block.before('\n');
  return t.content.textContent.trim();
}
// Build fresh nodes for paste, local restore and JSON import. Never keep arbitrary attributes.
function clean(html, inline=false) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const root = document.createElement('div');
  function copy(n,dest) {
    if (n.nodeType === 3) { dest.append(inline ? n.data.replace(/[\r\n]/g,' ') : n.data); return }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|SVG|MATH|IFRAME|OBJECT|TEMPLATE)$/i.test(n.tagName)) return;
    let out = dest;
    if (/^(B|STRONG|I|EM|U|S|STRIKE|A)$/.test(n.tagName) ||
        (!inline && /^(BR|DIV|P|UL|OL|LI|BLOCKQUOTE)$/.test(n.tagName))) {
      out = document.createElement(n.tagName);
      if (n.tagName === 'A') {
        const url = hrefOf(n.getAttribute('href') || '');
        if (url) { out.href=url; out.target='_blank'; out.rel='noopener noreferrer' }
        else out = dest;
      }
      if (out !== dest) dest.append(out);
    } else if (inline && /^(BR|DIV|P|LI)$/.test(n.tagName) && dest.textContent) dest.append(' ');
    n.childNodes.forEach(child => copy(child,out));
  }
  t.content.childNodes.forEach(n => copy(n,root));
  return root.textContent.trim() ? root.innerHTML : '';
}
function focusText(area, select=false, start=false) {
  area.focus();
  const s = getSelection();
  s.selectAllChildren(area);
  if (!select) start ? s.collapseToStart() : s.collapseToEnd();
}
function tools(lists) {
  const cmd = (name,label,body) => `<button title="${label}" aria-label="${label}" data-cmd="${name}">${body}</button>`;
  return cmd('bold','Bold','<b>B</b>') + cmd('italic','Italic','<em>I</em>') +
    cmd('underline','Underline','<u>U</u>') + cmd('strikeThrough','Strikethrough','<s>S</s>') +
    (lists ? '<i></i>' + cmd('insertUnorderedList','Bullet list',icon('bullet')) +
    cmd('insertOrderedList','Numbered list',icon('ordered')) : '') +
    '<i></i>' + cmd('createLink','Link',icon('link',17)) + cmd('removeFormat','Clear formatting',icon('clear',17));
}
let noteArea = null, editing = null;
const floating = $('#floating');
function positionTools() {
  if (!editing || editing.dataset.note || !editing.isConnected) { floating.hidden=true; return }
  floating.hidden = false;
  const box = editing.getBoundingClientRect();
  const above = box.top - floating.offsetHeight - 7;
  floating.style.left = Math.max(5,Math.min(box.left,innerWidth - floating.offsetWidth - 6)) + 'px';
  // Without a web header, the title toolbar can cover the next paste target.
  const below = editing.id === 'title' ? $('#description').getBoundingClientRect().bottom : box.bottom;
  floating.style.top = (above < 3 ? Math.min(below + 5, innerHeight - floating.offsetHeight - 5) : above) + 'px';
}
function format(cmd, area) {
  if (!area) return;
  if (!area.matches(':focus')) focusText(area);
  const sel = getSelection();
  if (!sel.rangeCount || !area.contains(sel.getRangeAt(0).commonAncestorContainer)) focusText(area);
  const range = sel.getRangeAt(0).cloneRange();
  function apply(value=null) {
    area.focus({preventScroll:true});
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand(cmd, false, value);
    area.dispatchEvent(new Event('input',{bubbles:true}));
  }
  if (cmd !== 'createLink') { apply(); return }
  const el = sel.anchorNode.nodeType===3 ? sel.anchorNode.parentElement : sel.anchorNode;
  const anchor = el.closest('a');
  if (anchor) range.selectNodeContents(anchor);
  openDialog('Link', `<label>Web address or email link<input id="url" type="text" placeholder="https://" value="${esc(anchor?.href || '')}" autofocus></label>`,
    'Apply', () => {
      const value = $('#url').value;
      if (!value && anchor) { dialog.close(); cmd='unlink'; apply(); return }
      const url = hrefOf(value);
      if (!url) { $('#url').setCustomValidity('Use https://, http:// or mailto:'); $('#url').reportValidity(); return false }
      dialog.close();
      if (range.collapsed) {
        cmd = 'insertHTML';
        apply(`<a href="${esc(url)}">${esc(value)}</a>`);
      } else apply(url);
    });
  $('#url').oninput = e => e.target.setCustomValidity('');
}
function setupEditing() {
  $('#noteTools').innerHTML = tools(true);
  for (const bar of $$('.toolbar')) {
    bar.onmousedown = e => e.preventDefault();
    bar.onclick = e => {
      const button = e.target.closest('[data-cmd]');
      if (!button) return;
      const area = bar === floating ? editing : (noteArea || $('#sections .rich'));
      if (area?.closest('details')) area.closest('details').open = true;
      format(button.dataset.cmd, area);
    };
  }
  document.addEventListener('focusin', e => {
    if (!e.target.matches('[contenteditable]')) return;
    editing = e.target;
    if (editing.dataset.note) noteArea = editing;
    else floating.innerHTML = tools(editing.id === 'description');
    positionTools();
  });
  document.addEventListener('focusout', e => {
    if (editing !== e.target) return;
    if (!editing.textContent.trim()) editing.replaceChildren();
    editing = null;
    floating.hidden = true;
  });
  document.addEventListener('selectionchange', () => {
    if (!editing) return;
    for (const b of $$('[data-cmd]',editing.dataset.note ? $('#noteTools') : floating))
      b.classList.toggle('active',document.queryCommandState(b.dataset.cmd));
  });
  document.addEventListener('paste', e => {
    const area = e.target.closest('[contenteditable]');
    if (!area) return;
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    const inline = area.getAttribute('aria-multiline') !== 'true';
    if (html) insertPaste(area,'insertHTML',clean(html,inline));
    else insertPaste(area,'insertText',inline ? text.replace(/[\r\n]+/g,' ') : text);
  });
  document.addEventListener('drop', e => { if (e.target.closest('[contenteditable]')) e.preventDefault() });
  document.addEventListener('keydown', e => {
    if (e.isComposing || !e.target.matches('[contenteditable]')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); format('createLink',e.target);
    }
    if (e.key === 'Escape') e.target.blur();
    if (e.target.id === 'title' && e.key === 'Enter') { e.preventDefault(); focusText($('#description')) }
  });
  window.addEventListener('resize',positionTools);
  window.addEventListener('scroll',positionTools,true);
}
