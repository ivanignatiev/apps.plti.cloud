function topicContent({ n, side, root }) {
  const count = graph.children.get(n.id).length;
  const fold = count
    ? `<button data-act="collapse" class="fold ${side < 0 ? 'left' : ''} ${n.collapsed ? 'closed' : ''}" title="${n.collapsed ? 'Expand' : 'Collapse'} branch" aria-expanded="${!n.collapsed}">${outline ? icon(n.collapsed ? 'right' : 'down', 15) : n.collapsed ? icon('plus', 13) + count : icon('minus', root ? 16 : 12)}</button>`
    : '';
  let html = outline ? fold : '';
  if ('todo' in n) {
    const { done, total } = graph.progress.get(n.id);
    const complete = done === total;
    const parent = graph.children.get(n.id).some((c) => graph.progress.get(c.id).total);
    const percent = Math.round((done * 100) / total);
    const state = complete ? 'complete' : done ? 'partial' : '';
    const label = `${done} of ${total} complete`;
    html += `<button data-act="toggle" role="checkbox" aria-checked="${complete || (!done ? false : 'mixed')}"
      aria-label="${label}" title="${label}" class="task ${state} ${parent ? 'ring' : ''}" style="--done:${percent}%">
      ${complete ? icon('check', 14) : ''}</button>`;
    if (parent) html += `<span class="progress" title="${label}">${percent}%</span>`;
  }
  if (n.emoji) html += '<span class="emoji">' + esc(n.emoji) + '</span>';
  html += '<span class="title">' + esc(n.title) + '</span>';
  if (n.notes && plain(n.notes))
    html += `<button class="part" data-act="note" title="${esc(plain(n.notes).slice(0, 200))}">${icon('note', 16)}</button>`;
  if (n.url)
    html += `<a class="part" href="${esc(n.url)}" title="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${icon('link', 16)}</a>`;
  if (outline) return html;
  const child = `<span class="addNearby ${side < 0 ? 'onLeft' : ''}">${tool('child', 'plus', 'Add subtopic (Tab)')}</span>`;
  const sibling = n.parent
    ? `<span class="addNearby below">${tool('sibling', 'sibling', 'Add sibling topic (Enter)')}</span>`
    : '';
  return html + fold + child + sibling;
}
function markdown(map) {
  const { byId, children, progress } = indexMap(map);
  const escapeMD = (text) => text.replace(/([\\`*_{}\[\]<>#|])/g, '\\$1').replace(/[\r\n]+/g, ' ');
  const name = (id) => escapeMD(byId.get(id).title);
  const lines = [];
  function append(n, level) {
    const indent = '  '.repeat(Math.max(0, level - 1));
    const { done, total } = progress.get(n.id);
    const box = 'todo' in n ? '[' + (done === total ? 'x' : ' ') + '] ' : '';
    const title = (n.emoji ? n.emoji + ' ' : '') + name(n.id);
    const link = n.url ? '[' + title + '](<' + n.url + '>)' : title;
    lines.push((level ? indent + '- ' : n.id === 'root' ? '# ' : '## ') + box + link);
    if (n.notes) {
      lines.push('');
      for (const line of plain(n.notes).split('\n'))
        lines.push(indent + (level ? '  ' : '') + '> ' + escapeMD(line));
      lines.push('');
    }
    for (const c of children.get(n.id)) append(c, level + 1);
  }
  append(byId.get('root'), 0);
  for (const n of children.get(null))
    if (n.id !== 'root') {
      lines.push('');
      append(n, 0);
    }
  if (map.relationships.length) lines.push('', '## Relationships');
  for (const r of map.relationships)
    lines.push('- ' + name(r.from) + ' → ' + name(r.to) + (r.label ? ' — ' + escapeMD(r.label) : ''));
  if (map.summaries.length) lines.push('', '## Summaries');
  for (const s of map.summaries) lines.push('- **' + escapeMD(s.label) + '** — ' + s.ids.map(name).join(', '));
  return lines.join('\n') + '\n';
}
