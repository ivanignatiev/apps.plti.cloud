// The extension's command-line validator also runs this module without a DOM.
const schema = /* SCHEMA */;
const palettes = {
  Bloom: ['#9362ee', '#438bf2', '#ed659e', '#12b59a', '#f69442', '#e7ac21'],
  Coast: ['#3a8bdf', '#14b1c6', '#725ee6', '#129c88', '#575cc5', '#61aa48'],
  Orchard: ['#dd5864', '#91ae2e', '#f49736', '#1d9979', '#b35ab6', '#e1ae31'],
  Ink: ['#597195', '#678ca4', '#6a6d9d', '#527b77', '#877782', '#646a73'],
};
const uid = () => crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
function blank(title = 'Central topic') {
  return {
    version: 1,
    palette: [...palettes.Bloom],
    nodes: [{ id: 'root', parent: null, title }],
    relationships: [],
    summaries: [],
  };
}
function example() {
  const map = blank('Product launch');
  map.nodes[0].emoji = '🚀';
  const branches = [
    ['🎯', 'Strategy', 'Vision & goals', 'Success metrics', 'Positioning'],
    ['📦', 'Product', 'Core features', 'Beta testing', 'Pricing plans'],
    ['👥', 'Audience', 'User personas', 'Pain points', 'Customer interviews'],
    ['📣', 'Marketing', 'Landing page', 'Social media', 'Email campaign'],
    ['🎨', 'Branding', 'Visual identity', 'Tone of voice', 'Brand guidelines'],
    ['🗓️', 'Launch day', 'Final checks', 'Go live', 'Collect feedback'],
  ];
  branches.forEach(([emoji, title, ...items], i) => {
    const id = 'b' + i;
    const topic = { id, parent: 'root', title, emoji };
    if (title === 'Launch day') topic.todo = false;
    map.nodes.push(topic);
    items.forEach((title, j) => {
      const node = { id: id + '-' + j, parent: id, title };
      if (title === 'Vision & goals')
        node.notes = '<b>Launch goal</b><div>Invite our first 100 customers and learn what brings them back.</div>';
      if (title === 'Social media') node.notes = 'Share a short demo and a behind-the-scenes post.';
      if (title === 'Final checks' || title === 'Go live' || title === 'Collect feedback') node.todo = j === 0;
      map.nodes.push(node);
    });
  });
  return map;
}
function singleEmoji(value) {
  if (!value || value.length > 128) return false;
  const emoji =
    /^(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*(?:[\u{E0020}-\u{E007E}]+\u{E007F})?)$/u;
  if (!emoji.test(value)) return false;
  return (
    !Intl.Segmenter ||
    Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value)).length === 1
  );
}

// Interpret the schema keywords used by this format, then check graph invariants.
function validate(map) {
  function check(value, rule, path) {
    const fail = (why) => {
      throw Error(path + ' ' + why);
    };
    if (rule.$ref) return check(value, schema.$defs[rule.$ref.split('/').pop()], path);
    if (rule.anyOf) return check(value, rule.anyOf[value === null ? 0 : 1], path);
    if ('const' in rule && value !== rule.const) fail('must be ' + rule.const);
    if (rule.enum && !rule.enum.includes(value)) fail('must be one of ' + rule.enum.join(', '));
    if (!rule.type) return;
    if (rule.type === 'array') {
      if (!Array.isArray(value) || value.length < rule.minItems || value.length > rule.maxItems)
        fail('must be an array of the specified length');
      if (rule.uniqueItems && new Set(value).size !== value.length) fail('must have distinct items');
      value.forEach((item, i) => check(item, rule.items, path + '[' + i + ']'));
      return;
    }
    const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
    if (type !== rule.type) fail('must be ' + rule.type);
    if (rule.type === 'object') {
      for (const key of rule.required) if (!Object.hasOwn(value, key)) fail('is missing ' + key);
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(rule.properties, key)) fail('has an unknown field ' + key);
        check(value[key], rule.properties[key], path + '.' + key);
      }
    }
    if (rule.pattern && !new RegExp(rule.pattern).test(value)) fail('must match ' + rule.pattern);
    if (rule.format === 'single-emoji' && !singleEmoji(value)) fail('must be one emoji');
    if (type === 'number' && !(value >= rule.minimum && value <= rule.maximum)) fail('is out of range');
  }
  check(map, schema, 'map');
  const byId = new Map();
  for (const [i, n] of map.nodes.entries()) {
    if (byId.has(n.id)) throw Error('nodes[' + i + '].id repeats ' + n.id);
    if (n.url) {
      try {
        new URL(n.url);
      } catch {
        throw Error('nodes[' + i + '].url is invalid');
      }
    }
    byId.set(n.id, n);
  }
  // The schema's contains/maxContains check is covered by this and ID uniqueness.
  if (byId.get('root')?.parent !== null) throw Error('nodes must include root with parent null');
  const checked = new Set();
  for (const n of map.nodes) {
    const path = new Set();
    for (let p = n; p && !checked.has(p); p = byId.get(p.parent)) {
      if (path.has(p)) throw Error('Cycle at ' + p.id + '.parent');
      if (p.parent !== null && !byId.has(p.parent)) throw Error(p.id + '.parent does not exist');
      path.add(p);
    }
    for (const p of path) checked.add(p);
  }
  for (const [i, r] of map.relationships.entries()) {
    if (r.from === r.to || !byId.has(r.from) || !byId.has(r.to))
      throw Error('relationships[' + i + '] needs two different existing topics');
  }
  for (const [i, s] of map.summaries.entries()) {
    if (s.ids.some((id) => !byId.has(id))) throw Error('summaries[' + i + '].ids contains an unknown topic');
  }
  return map;
}

function indexMap(map) {
  const byId = new Map(map.nodes.map((n) => [n.id, n]));
  const children = new Map([[null, []], ...map.nodes.map((n) => [n.id, []])]);
  for (const n of map.nodes) children.get(n.parent).push(n);
  const progress = new Map();
  // Count each terminal task once, even through intermediate non-task topics.
  function count(n) {
    let done = 0,
      total = 0;
    for (const child of children.get(n.id)) {
      const part = count(child);
      done += part.done;
      total += part.total;
    }
    if (!total && 'todo' in n) {
      done = Number(n.todo);
      total = 1;
    }
    const result = { done, total };
    progress.set(n.id, result);
    return result;
  }
  for (const n of children.get(null)) count(n);
  return { byId, children, progress };
}
