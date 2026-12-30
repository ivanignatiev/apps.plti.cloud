// Connects an app to its VS Code editor. Replaces workspace.js, so each editor
// holds one plan and VS Code handles opening, saving, undo and file tabs.
const host = (() => {
  const api = acquireVsCodeApi();
  let choices = [];
  addEventListener('message', ({ data }) => {
    // An open dialog keeps references to the current plan. Finish it first.
    if (data.type === 'command' && !$('dialog[open]')) host.commands[data.id]?.();
    if (data.type === 'picked') choices[data.index]?.[1]();
  });
  return {
    // Each app assigns the commands listed for it in shared/apps.json.
    commands: {},
    // True while the file cannot be read. The page then holds a placeholder plan.
    unreadable: false,
    post: (message) => api.postMessage(message),
    // The title goes in the editor tab, next to the file name. The text goes in the status bar.
    status(title, text) {
      api.postMessage({ type: 'status', ...(this.unreadable ? { title: '', text: '' } : { title, text }) });
    },
    // Offer [label, action] pairs in a native VS Code menu.
    pick(options) {
      choices = options;
      api.postMessage({ type: 'pick', items: options.map(([label]) => label) });
    },
  };
})();

function createWorkspace(key, parse, describe, activate) {
  const TYPING_PAUSE = 500;
  let plan, synced, problem = false, applying = false, timer;
  const serialize = (value) => JSON.stringify(value, null, 2);
  // A new, empty file starts as a blank plan. The app supplies newPlan().
  const read = (text) => parse(text.trim() ? JSON.parse(text) : newPlan());
  const pending = () => !problem && serialize(plan) !== synced;

  function restore() {
    try {
      plan = read(JSON.parse($('#document').textContent));
    } catch (error) {
      plan = newPlan();
      showProblem(error);
    }
    // Opening a file never changes it, even if the app would format it differently.
    synced = serialize(plan);
    host.post({ type: 'ready' });
    return plan;
  }

  // A new file is written even though its plan is still blank.
  function flush(create = false) {
    clearTimeout(timer);
    if (applying || problem || (!create && !pending())) return;
    synced = serialize(plan);
    host.post({ type: 'edit', text: synced });
  }

  function save() {
    clearTimeout(timer);
    // Group continuous typing in the page notes into one undo step.
    if (document.activeElement?.closest('[contenteditable="true"]')) timer = setTimeout(() => flush(), TYPING_PAUSE);
    else flush();
  }

  // The file changed outside this page: undo, redo, revert, Git or another editor.
  function receive(text) {
    let next;
    try {
      next = read(text);
    } catch (error) {
      return showProblem(error);
    }
    if (!problem && serialize(next) === synced) return;
    clearTimeout(timer);
    // Leaving a field can write its old value, so ignore saves until the new plan is in place.
    applying = true;
    problem = host.unreadable = false;
    const restoreCaret = rememberCaret();
    document.activeElement?.blur();
    for (const open of document.querySelectorAll('dialog[open]')) open.close();
    plan = next;
    synced = serialize(plan);
    activate(plan, true);
    restoreCaret();
    applying = false;
  }

  function rememberCaret() {
    const area = document.activeElement?.closest('.rich');
    const selection = getSelection();
    if (!area || area.closest('dialog') || !document.hasFocus() || !selection.rangeCount) return () => {};
    const range = selection.getRangeAt(0).cloneRange();
    range.setStart(area, 0);
    let left = range.toString().length;
    const label = area.getAttribute('aria-label'), scroll = area.scrollTop;
    return () => {
      const next = [...document.querySelectorAll('.rich')].find((el) => el.getAttribute('aria-label') === label);
      if (!next) return;
      next.focus({ preventScroll: true });
      const walker = document.createTreeWalker(next, NodeFilter.SHOW_TEXT);
      let node = null, offset = 0;
      while (walker.nextNode()) {
        node = walker.currentNode;
        // Text removed by an undo can leave the caret at the end.
        offset = Math.min(left, node.length);
        if (left <= node.length) break;
        left -= node.length;
      }
      if (node) getSelection().collapse(node, offset);
      next.scrollTop = scroll;
    };
  }

  // Never replace content that the app cannot read.
  function showProblem(error) {
    clearTimeout(timer);
    problem = host.unreadable = true;
    host.status('', '');
    for (const open of document.querySelectorAll('dialog[open]')) if (open.id !== 'fileProblem') open.close();
    let box = $('#fileProblem');
    if (!box) {
      box = document.createElement('dialog');
      box.id = 'fileProblem';
      box.innerHTML = '<h2>This file cannot be opened here</h2>' +
        '<p id="fileProblemReason"></p><p>The file has not been changed. Correct it as text to open it here.</p>' +
        '<button type="button" class="primary">Open as text</button>';
      box.querySelector('button').onclick = () => host.post({ type: 'openText' });
      box.onclose = () => problem && box.showModal();
      document.body.append(box);
    }
    $('#fileProblemReason').textContent = error.message;
    if (!box.open) box.showModal();
  }

  addEventListener('message', ({ data }) => {
    if (data.type === 'update') receive(data.text);
    if (data.type === 'flush') {
      flush(data.create);
      host.post({ type: 'flushed', id: data.id });
    }
  });
  addEventListener('blur', () => flush());
  document.addEventListener('visibilitychange', () => flush());

  // VS Code listens on the window, so stopping an event here keeps it in the page.
  document.addEventListener('keydown', (e) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    const inDialog = !!e.target.closest('dialog');
    const input = e.target.matches('input, textarea');
    const rich = e.target.closest('[contenteditable="true"]');
    if (key === 'z' || key === 'y') {
      const type = key === 'y' || e.shiftKey ? 'redo' : 'undo';
      if (input || (inDialog && rich)) document.execCommand(type);
      else if (pending()) {
        flush();
        host.post({ type });
      } else return;
      e.preventDefault();
      e.stopPropagation();
    } else if (key === 's') {
      // Commit an inline title before VS Code saves.
      if (input && !inDialog) e.target.blur();
      flush();
    } else if (rich && 'biuk'.includes(key)) e.stopPropagation();
  });

  // Dragging between files and file tabs exist only on the website.
  return { restore, save, draw() {}, dropTarget: () => null, multiple: false };
}
const addMoveButton = () => {};

// Webviews cannot open a print dialog. Send a static copy to the browser instead.
function printPage() {
  dispatchEvent(new Event('beforeprint'));
  const page = document.documentElement.cloneNode(true);
  dispatchEvent(new Event('afterprint'));
  for (const el of page.querySelectorAll('script, meta[http-equiv], #_defaultStyles, dialog')) el.remove();
  page.removeAttribute('style');
  host.post({ type: 'print', html: '<!doctype html>\n' + page.outerHTML });
}
