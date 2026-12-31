'use strict';
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vscode = require('vscode');
const apps = require('./apps.json');
const { changedLines } = require('./lines');

const FLUSH_TIMEOUT = 1000;
const viewType = (app) => `productivityApps.${app.id}`;
const commandId = (app, id) => `${viewType(app)}.${id}`;
const normalize = (text) => text.replaceAll('\r\n', '\n');

/** Printed plans are private, so keep them in one folder and remove it on exit. */
let printFolder;

/** Links one open file to the app shown in its editor tab. */
class PlanEditor {
  constructor(app, document, panel, onStatus) {
    Object.assign(this, { app, document, panel, onStatus });
    this.status = '';
    // The text that the page already shows. Changes to anything else are sent to it.
    this.known = normalize(document.getText());
    this.queue = Promise.resolve();
    this.flushes = new Map();
    this.ready = new Promise((resolve) => (this.markReady = resolve));
  }

  post(message) {
    return this.panel.webview.postMessage(message);
  }

  receive(message) {
    switch (message.type) {
      case 'ready':
        // VS Code may reload the page later. Its embedded document is then out of date.
        this.sync(true);
        this.markReady();
        break;
      case 'edit':
        return this.enqueue(() => this.edit(message.text));
      case 'undo':
      case 'redo':
        return this.enqueue(() => vscode.commands.executeCommand(message.type));
      case 'flushed':
        this.flushes.get(message.id)?.();
        break;
      case 'status':
        this.status = message.text;
        this.panel.title = [message.title, path.posix.basename(this.document.uri.path)].filter(Boolean).join(' · ');
        this.onStatus();
        break;
      case 'pick':
        return this.pick(message.items);
      case 'markdown':
        if (this.app.id === 'mindmap' && typeof message.text === 'string') {
          return this.enqueue(() => this.exportMarkdown(message.text));
        }
        break;
      case 'print':
        return this.print(message.html);
      case 'openText':
        return vscode.commands.executeCommand('vscode.openWith', this.document.uri, 'default');
    }
  }

  /** Apply edits one at a time and in order. */
  enqueue(task) {
    this.queue = this.queue.then(task).catch((error) => {
      vscode.window.showErrorMessage(`${this.app.name}: ${error.message}`);
    });
    return this.queue;
  }

  async edit(text) {
    const current = this.document.getText();
    // Keep the final newline that many editors and formatters add.
    const next = text + (/\n$/.test(current) ? '\n' : '');
    const change = changedLines(current, next);
    if (!change) return;
    const { start, end } = change;
    const range = new vscode.Range(start, 0, end, this.document.lineAt(end).text.length);
    const edit = new vscode.WorkspaceEdit();
    edit.replace(this.document.uri, range, change.text);
    this.known = next;
    let applied = false;
    try {
      applied = await vscode.workspace.applyEdit(edit);
    } finally {
      if (!applied) this.sync(true);
    }
    if (!applied) throw Error('The file could not be changed. Your last change was reverted.');
  }

  /** Show the document again after a change that did not come from the page. */
  sync(force = false) {
    const text = normalize(this.document.getText());
    if (!force && text === this.known) return;
    this.known = text;
    this.post({ type: 'update', text });
  }

  /** Wait for text typed just before a save, or for the blank plan of a new file. */
  async flush(create = false) {
    const id = randomBytes(8).toString('hex');
    let timer;
    await new Promise((resolve) => {
      timer = setTimeout(resolve, FLUSH_TIMEOUT);
      this.flushes.set(id, resolve);
      this.post({ type: 'flush', id, create });
    });
    clearTimeout(timer);
    this.flushes.delete(id);
    await this.queue;
  }

  async pick(items) {
    const options = items.map((label, index) => ({ label, index }));
    const choice = await vscode.window.showQuickPick(options, { title: this.app.name });
    if (choice) this.post({ type: 'picked', index: choice.index });
  }

  async exportMarkdown(text) {
    const source = this.document.uri;
    const name = path.posix.basename(source.path, '.jmindmap') + '.md';
    const folder = this.document.isUntitled
      ? vscode.workspace.workspaceFolders?.[0]?.uri ?? vscode.Uri.file(os.homedir())
      : vscode.Uri.joinPath(source, '..');
    const target = await vscode.window.showSaveDialog({
      title: 'Export Markdown',
      defaultUri: vscode.Uri.joinPath(folder, name),
      filters: { Markdown: ['md'] },
    });
    if (!target) return;
    if (!target.path.toLowerCase().endsWith('.md')) throw Error('Choose a file ending in .md.');
    await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(text));
  }

  async print(html) {
    printFolder ??= fs.mkdtempSync(path.join(os.tmpdir(), 'productivity-apps-'));
    const file = path.join(printFolder, `${this.app.id}-${randomBytes(4).toString('hex')}.html`);
    await fs.promises.writeFile(file, printable(html), { mode: 0o600 });
    if (!(await vscode.env.openExternal(vscode.Uri.file(file))))
      vscode.window.showErrorMessage(`Could not open a browser. To print, open ${file} yourself.`);
  }
}

/** Turn the static copy into a page that opens the print dialog by itself. */
function printable(html) {
  const nonce = randomBytes(16).toString('hex');
  const head = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'nonce-${nonce}'">
<style>
@media screen {
  body > * { display: none !important }
  body::before { content: 'Choose a printer or Save as PDF. To print again, use Print in your browser.'; padding: 32px }
}
</style>
<script nonce="${nonce}">addEventListener('load', () => print())</script>
</head>`;
  return html.replace('</head>', () => head);
}

function pageFor(template, text) {
  const nonce = randomBytes(16).toString('hex');
  const json = JSON.stringify(text).replaceAll('<', '\\u003c');
  // Fill in the document last, so its content is never treated as a placeholder.
  return template.replaceAll('{{NONCE}}', nonce).replace('{{DOCUMENT}}', () => json);
}

async function createFile(app, editors) {
  const { extension, label } = app.file;
  const folder = vscode.workspace.workspaceFolders?.[0]?.uri ?? vscode.Uri.file(os.homedir());
  let uri = await vscode.window.showSaveDialog({
    title: `New ${label}`,
    defaultUri: vscode.Uri.joinPath(folder, `${app.name}.${extension}`),
    filters: { [label]: [extension] },
  });
  if (!uri) return;
  if (!uri.path.endsWith(`.${extension}`)) {
    uri = uri.with({ path: `${uri.path}.${extension}` });
    // The dialog did not ask about replacing this name.
    if (await exists(uri)) return vscode.window.showErrorMessage(`${path.posix.basename(uri.path)} already exists.`);
  }
  await vscode.workspace.fs.writeFile(uri, new Uint8Array());
  await vscode.commands.executeCommand('vscode.openWith', uri, viewType(app));
  // Store a complete blank plan, so the file is valid and keeps its week or year.
  const editor = editors.get(uri.toString());
  await editor?.ready;
  if (!editor || editor.document.getText().trim()) return;
  await editor.flush(true);
  await editor.document.save();
}

async function exists(uri) {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

function activate(context) {
  const editors = new Map();
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  context.subscriptions.push(status);

  const activeEditor = (app) =>
    [...editors.values()].find((editor) => editor.panel.active && (!app || editor.app === app));
  function showStatus() {
    const editor = activeEditor();
    if (!editor?.status) return status.hide();
    const { app } = editor;
    status.text = editor.status;
    status.name = app.name;
    status.command = app.statusCommand && commandId(app, app.statusCommand);
    status.tooltip = app.commands.find((command) => command.id === app.statusCommand)?.title;
    status.show();
  }

  function register(app) {
    const media = vscode.Uri.joinPath(context.extensionUri, 'apps');
    const template = fs.readFileSync(path.join(context.extensionPath, 'apps', `${app.id}.html`), 'utf8');
    const provider = {
      resolveCustomTextEditor(document, panel) {
        const key = document.uri.toString();
        const editor = new PlanEditor(app, document, panel, showStatus);
        const events = [
          panel.webview.onDidReceiveMessage((message) => editor.receive(message)),
          panel.onDidChangeViewState(showStatus),
          vscode.workspace.onDidChangeTextDocument((e) => {
            if (e.document === document) editor.sync();
          }),
          vscode.workspace.onWillSaveTextDocument((e) => {
            if (e.document === document) e.waitUntil(editor.flush().then(() => []));
          }),
        ];
        editors.set(key, editor);
        panel.onDidDispose(() => {
          for (const event of events) event.dispose();
          if (editors.get(key) === editor) editors.delete(key);
          showStatus();
        });
        panel.iconPath = vscode.Uri.joinPath(media, `${app.id}.svg`);
        panel.webview.options = { enableScripts: true, localResourceRoots: [] };
        panel.webview.html = pageFor(template, document.getText());
      },
    };
    context.subscriptions.push(
      vscode.window.registerCustomEditorProvider(viewType(app), provider, {
        supportsMultipleEditorsPerDocument: false,
        // Keep the scroll position, view and open dialogs when switching tabs.
        webviewOptions: { retainContextWhenHidden: true, enableFindWidget: true },
      }),
      vscode.commands.registerCommand(commandId(app, 'new'), () => createFile(app, editors)),
      ...app.commands.map(({ id }) =>
        vscode.commands.registerCommand(commandId(app, id), (uri) => {
          // Toolbar buttons pass their file, which may be in a group without focus.
          const editor = editors.get(uri?.toString()) ?? activeEditor(app);
          editor?.panel.reveal();
          return editor?.post({ type: 'command', id });
        })
      )
    );
  }
  apps.forEach(register);
  return { editors };
}

function deactivate() {
  if (printFolder) fs.rmSync(printFolder, { recursive: true, force: true });
}

module.exports = { activate, deactivate };
