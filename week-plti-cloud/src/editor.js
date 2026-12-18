// Stored markup is rebuilt with an allowlist before it can enter the live page.
function safeURL(text) {
  const value = /^www\./i.test(text) ? 'https://' + text : text;
  try {
    const url = new URL(value);
    return ['https:', 'http:', 'mailto:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}
function sanitize(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const allowed = 'B I EM STRONG U S STRIKE BR DIV P H2 H3 UL OL LI A BLOCKQUOTE PRE CODE'.split(' ');
  function copy(parent, target) {
    for (const n of parent.childNodes) {
      if (n.nodeType === 3) {
        target.append(n.data);
        continue;
      }
      if (n.nodeType !== 1 || ['SCRIPT', 'STYLE', 'OBJECT', 'IFRAME'].includes(n.nodeName)) continue;
      let tag = n.nodeName;
      if (tag === 'SPAN') {
        if (n.style.fontWeight === 'bold' || +n.style.fontWeight >= 600) tag = 'B';
        else if (n.style.fontStyle === 'italic') tag = 'I';
        else if (n.style.textDecorationLine === 'underline') tag = 'U';
      }
      const href = tag === 'A' && safeURL(n.getAttribute('href') || '');
      if (!allowed.includes(tag) || (tag === 'A' && !href)) {
        copy(n, target);
        continue;
      }
      const child = document.createElement(tag.toLowerCase());
      if (tag === 'UL' && n.classList.contains('tasks')) child.className = 'tasks';
      if (tag === 'LI' && n.classList.contains('complete')) child.className = 'complete';
      if (href) setLink(child, href);
      target.append(child);
      copy(n, child);
    }
  }
  const out = document.createElement('div');
  copy(template.content, out);
  return out.innerHTML;
}
function setLink(a, href) {
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
}
function autoLink(root, typing = false) {
  const selection = window.getSelection();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode())
    if (!walker.currentNode.parentElement.closest('a')) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const re = /(?:^|[\s(])((?:https?:\/\/|www\.)[^\s<>"]+)/gi;
    const matches = [...node.data.matchAll(re)].reverse();
    for (const match of matches) {
      const url = match[1].replace(/[.,!?:;)\]]+$/, '');
      const start = match.index + match[0].length - match[1].length;
      const end = start + url.length;
      const href = safeURL(url);
      if (!href || (typing && end === node.length)) continue;
      const offset = selection.isCollapsed && selection.anchorNode === node ? selection.anchorOffset : -1;
      const tail = node.splitText(end);
      const link = document.createElement('a');
      setLink(link, href);
      link.textContent = node.splitText(start).data;
      node.nextSibling.replaceWith(link);
      if (offset >= end) selection.collapse(tail, offset - end);
    }
  }
}
function openLink(area, range, changed) {
  const dlg = $('#linkDialog');
  const current = window.getSelection().anchorNode;
  const a = current?.parentElement?.closest('a');
  dlg.innerHTML =
    `<form><h2 id="linkTitle">Insert link</h2>
    <label>Text<input id="caption" value="` +
    esc(a?.textContent || range.toString()) +
    `" placeholder="Use address"></label>
    <label>Address<input id="address" placeholder="https://example.com" required></label>
    <footer><button type="button" class="outline">Cancel</button><button class="primary">Apply link</button></footer></form>`;
  const address = $('#address');
  address.value = a?.href || '';
  dlg.querySelector('button').onclick = () => dlg.close();
  address.oninput = () => address.setCustomValidity('');
  dlg.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    let value = address.value.trim();
    if (!value.includes(':')) value = 'https://' + value;
    const href = safeURL(value);
    if (!href) {
      address.setCustomValidity('Enter a web or mailto address.');
      address.reportValidity();
      return;
    }
    const link = document.createElement('a');
    setLink(link, href);
    link.textContent = $('#caption').value.trim() || href;
    dlg.close();
    area.focus();
    if (a && area.contains(a)) a.replaceWith(link);
    else {
      range.deleteContents();
      range.insertNode(link);
    }
    const space = document.createTextNode('\u00a0');
    link.after(space);
    window.getSelection().collapse(space, 1);
    changed();
  };
  dlg.showModal();
  address.focus();
}
const formats = [
  ['style', 'Text style'],
  ['bold', 'Bold'],
  ['italic', 'Italic'],
  ['underline', 'Underline'],
  ['bullet', 'Bulleted list', 'insertUnorderedList'],
  ['ordered', 'Numbered list', 'insertOrderedList'],
  ['task', 'Checklist'],
  ['link', 'Insert link'],
];
function editor(container, html, label, placeholder, update) {
  container.innerHTML =
    `<div class="toolbar" role="toolbar" aria-label="Text formatting">` +
    formats
      .map(([key, title]) =>
        key === 'style'
          ? '<label class="style" title="Text style">Aa<select aria-label="Text style"><option value="div">Normal</option><option value="h2">Heading</option><option value="h3">Subheading</option><option value="strikeThrough">Strikethrough</option><option value="removeFormat">Clear formatting</option></select></label>'
          : `<button type="button" class="icon" title="` +
            title +
            `" aria-label="` +
            title +
            `">` +
            icon(key, 17) +
            '</button>'
      )
      .join('') +
    `</div><div class="rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="` +
    esc(label) +
    `" data-placeholder="` +
    esc(placeholder) +
    `"></div>`;
  const area = container.querySelector('.rich');
  area.innerHTML = html;
  let saved = null;
  const changed = () =>
    update(area.textContent.trim() || area.querySelector('li') ? sanitize(area.innerHTML) : '');
  function remember() {
    const s = getSelection();
    if (s.rangeCount && area.contains(s.anchorNode) && area.contains(s.focusNode))
      saved = s.getRangeAt(0).cloneRange();
  }
  function restore() {
    area.focus();
    const s = getSelection();
    if (saved && area.contains(saved.startContainer)) {
      s.removeAllRanges();
      s.addRange(saved);
    }
    if (!s.rangeCount || !area.contains(s.anchorNode)) s.collapse(area, area.childNodes.length);
    return s;
  }
  function activeList() {
    const node = getSelection().anchorNode;
    return (node?.nodeType === 1 ? node : node?.parentElement)?.closest('ul,ol');
  }
  function format(key, cmd) {
    const s = restore();
    if (key === 'link') return openLink(area, s.getRangeAt(0).cloneRange(), changed);
    if (key === 'task' || key === 'bullet') {
      let list = activeList();
      const tasks = key === 'task';
      if (list?.tagName !== 'UL' || list.classList.contains('tasks') === tasks) {
        document.execCommand('insertUnorderedList');
        list = activeList();
      }
      if (list?.tagName === 'UL') list.classList.toggle('tasks', tasks);
    } else document.execCommand(cmd || key);
    remember();
    changed();
  }
  const toolbar = container.querySelector('.toolbar');
  toolbar.onmousedown = (e) => {
    remember();
    if (e.target.closest('button')) e.preventDefault();
  };
  toolbar.querySelectorAll('button').forEach((btn, i) => {
    const [key, , cmd] = formats[i + 1];
    btn.onclick = () => format(key, cmd);
  });
  toolbar.querySelector('select').onchange = (e) => {
    const value = e.target.value;
    restore();
    if (['div', 'h2', 'h3'].includes(value)) document.execCommand('formatBlock', false, value);
    else document.execCommand(value);
    e.target.selectedIndex = 0;
    remember();
    changed();
  };
  area.onkeydown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      remember();
      format('link');
    }
  };
  area.onkeyup = remember;
  area.onmouseup = remember;
  area.oninput = (e) => {
    if (e.inputType === 'insertParagraph') {
      getSelection().anchorNode?.parentElement?.closest('li')?.classList.remove('complete');
      autoLink(area);
    } else if (/\s/.test(e.data || '')) autoLink(area, true);
    remember();
    changed();
  };
  area.onblur = () => {
    remember();
    autoLink(area);
    changed();
  };
  area.onpaste = (e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    autoLink(area);
    changed();
  };
  area.ondrop = (e) => e.preventDefault();
  area.onmousedown = (e) => {
    const item = e.target.closest('ul.tasks > li');
    if (item && e.clientX < item.getBoundingClientRect().left + 21) {
      e.preventDefault();
      item.classList.toggle('complete');
      changed();
    }
  };
  area.onclick = (e) => {
    const link = e.target.closest('a');
    if (link) {
      e.preventDefault();
      window.open(link.href, '_blank', 'noopener,noreferrer');
    }
  };
  return area;
}
