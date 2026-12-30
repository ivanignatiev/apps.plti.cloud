// Runs suite.cjs inside a real, isolated copy of VS Code.
// Set VSCODE_VERSION to test another version, or VSCODE_PATH to use an installed one.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runTests } = require('@vscode/test-electron');

// A short path is required for the VS Code socket on macOS and Linux.
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'pa-'));
const workspace = path.join(temp, 'work');
fs.mkdirSync(workspace);
// The chat input would take the focus, and undo with it, from the editor under test.
const settings = path.join(temp, 'user', 'User', 'settings.json');
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.writeFileSync(settings, JSON.stringify({ 'workbench.secondarySideBar.defaultVisibility': 'hidden', 'workbench.startupEditor': 'none' }));
runTests({
  version: process.env.VSCODE_VERSION,
  vscodeExecutablePath: process.env.VSCODE_PATH,
  extensionDevelopmentPath: path.join(__dirname, '..', 'dist', 'extension'),
  extensionTestsPath: path.join(__dirname, 'suite.cjs'),
  launchArgs: [workspace, `--user-data-dir=${path.join(temp, 'user')}`, '--disable-extensions', '--disable-workspace-trust'],
})
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(temp, { recursive: true, force: true }));
