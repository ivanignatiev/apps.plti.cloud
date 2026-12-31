const newPlan = () => blank();
const checkpoint = () => {},
  confirmClose = () => {};
function hostKey(e, key) {
  if (key === 's') $('.title[contenteditable]')?.blur();
}
// A native save or editor action may start while an inline edit is active.
addEventListener(
  'message',
  ({ data }) => {
    if (data.type === 'flush' || data.type === 'command') $('.title[contenteditable]')?.blur();
  },
  true,
);
function undo(redo = false) {
  host.post({ type: redo ? 'redo' : 'undo' });
}
function status() {
  const count = data.nodes.length + ' topic' + (data.nodes.length === 1 ? '' : 's');
  host.status(graph.byId.get('root').title + ' · ' + count, 'Mindmap · ' + count);
}
function hostAction(action) {
  if (action === 'markdown') host.post({ type: 'markdown', text: markdown(data) });
}
host.commands = {
  map: () => switchView(false),
  outline: () => switchView(true),
  add: () => addTopic('child'),
  fit: () => {
    switchView(false);
    fit();
  },
  style: () => panel('style'),
  markdown: () => hostAction('markdown'),
};
