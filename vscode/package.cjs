// Pack dist/extension into the .vsix file that is uploaded to a marketplace.
const path = require('node:path');
const { createVSIX } = require('@vscode/vsce');
const { name, version } = require('./package.json');

const packagePath = path.join(__dirname, 'dist', `${name}-${version}.vsix`);
// The package has no links, so it has no repository address either.
createVSIX({
  cwd: path.join(__dirname, 'dist', 'extension'),
  packagePath,
  dependencies: false,
  allowMissingRepository: true,
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
