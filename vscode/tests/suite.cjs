const assert = require('node:assert/strict');
const vscode = require('vscode');

const { Uri, window, workspace, commands } = vscode;
const { fs } = workspace;
const folder = () => workspace.workspaceFolders[0].uri;
const read = async (uri) => new TextDecoder().decode(await fs.readFile(uri));
const activeTab = () => window.tabGroups.activeTabGroup.activeTab;

async function until(check, message) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail(message);
}

exports.run = async function () {
  const extension = vscode.extensions.all.find(({ packageJSON }) => packageJSON.name === 'productivity-apps');
  const { editors } = await extension.activate();
  const apps = require(`${extension.extensionPath}/apps.json`);

  for (const app of apps) {
    const uri = Uri.joinPath(folder(), `plan.${app.file.extension}`);
    await fs.writeFile(uri, new Uint8Array());
    await commands.executeCommand('vscode.open', uri);
    await until(() => activeTab()?.input?.viewType === `productivityApps.${app.id}`, `${app.name} opens its files`);
    const editor = editors.get(uri.toString());
    await editor.ready;
    assert.equal(editor.document.isDirty, false, 'Opening keeps a file clean');

    await editor.receive({ type: 'edit', text: '{\n  "a": 1\n}' });
    assert.equal(editor.document.isDirty, true);
    // Undo belongs to the part of the window that has focus.
    await commands.executeCommand('workbench.action.focusActiveEditorGroup');
    await editor.receive({ type: 'undo' });
    assert.equal(editor.document.getText(), '', 'Undo works in the app editor');
    await editor.receive({ type: 'redo' });
    assert.ok(await editor.document.save());
    assert.equal(await read(uri), '{\n  "a": 1\n}');
    console.log(`PASS: ${app.name} opens, edits, undoes, redoes and saves *.${app.file.extension}`);
  }

  assert.equal(editors.size, apps.length, 'Every file has its own editor');

  for (const app of apps) {
    const view = `productivityApps.${app.id}`;
    const blank = Uri.joinPath(folder(), `blank.${app.file.extension}`);
    await fs.writeFile(blank, new TextEncoder().encode('\n'));
    // A name that does not exist yet, as in: code new.jweek
    const unsaved = Uri.joinPath(folder(), `new.${app.file.extension}`).with({ scheme: 'untitled' });
    for (const uri of [blank, unsaved]) {
      await commands.executeCommand('vscode.openWith', uri, view);
      await until(() => editors.has(uri.toString()), `${app.name} opens ${uri}`);
      const editor = editors.get(uri.toString());
      await editor.ready;
      assert.equal(editor.document.getText().trim(), '', 'Opening an empty file does not fill it');
      await until(() => /\d/.test(editor.status), 'The page reports its week or year');
      await editor.flush(true);
      assert.ok(JSON.parse(editor.document.getText()).version, 'A blank plan is complete');
      assert.ok(await editor.document.save());
    }
    assert.ok(JSON.parse(await read(unsaved.with({ scheme: 'file' }))).version);
    console.log(`PASS: ${app.name} starts empty and new files as blank plans, tab: ${activeTab().label}`);
  }

  const known = await commands.getCommands(true);
  for (const { command } of extension.packageJSON.contributes.commands) assert.ok(known.includes(command), command);
  await commands.executeCommand('workbench.action.closeAllEditors');
  await until(() => editors.size === 0, 'Closed editors are released');
  console.log('PASS: separate editors, registered commands and cleanup');

  // Only recent versions of VS Code list the skills of extensions.
  if ((await commands.getCommands()).includes('_listExtensionPromptFiles')) {
    const list = await commands.executeCommand('_listExtensionPromptFiles');
    if (list.some(({ type }) => type === 'skill')) {
      assert.ok(list.some(({ type, uri }) => type === 'skill' && uri.path.endsWith('/productivity-apps/SKILL.md')));
      console.log('PASS: VS Code lists the agent skill');
    }
  }
};
