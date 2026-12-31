# Mindmap

An offline, single-user mind map and outline editor for [mindmap.plti.cloud](https://mindmap.plti.cloud). Open `index.html` in the distribution folder directly in a modern browser. All code, icons and styles are embedded. No installation, account, network or server is needed.

- [User guide](USER_GUIDE.md)
- [File format](FORMAT.md) and [JSON Schema](mindmap.schema.json)
- [MIT license](LICENSE)

## Build and check

Run `python3 build.py` from this folder. This creates the standalone page in `dist/` and copies the schema, guides and license there. Use `python3 build.py --check` to detect stale output. The other apps, the catalog and VS Code use the same build helpers.

Run `node --test tests/*.test.cjs` after building. For browser tests install the development tool with `npm install --no-save --package-lock=false playwright@1.51.1` and run `npx playwright install chromium` first. The distributed page has no third-party dependencies.
