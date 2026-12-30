// Checks plan files with the same rules as the apps: node validate.cjs <file>...
// The build adds the rules of each app. It needs only Node.js.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const validators = {
  /* VALIDATORS */
};

const files = process.argv.slice(2);
if (!files.length) {
  console.error(`Usage: node validate.cjs <file>...  Supported: ${Object.keys(validators).join(', ')}`);
  process.exitCode = 1;
}
for (const file of files) {
  try {
    const validate = validators[path.extname(file)];
    if (!validate) throw Error(`Unsupported file type. Use ${Object.keys(validators).join(' or ')}`);
    const text = fs.readFileSync(file, 'utf8');
    // An empty file opens as a blank plan.
    if (text.trim()) validate(JSON.parse(text));
    console.log(`OK ${file}`);
  } catch (error) {
    console.log(`ERROR ${file}: ${error.message}`);
    process.exitCode = 1;
  }
}
