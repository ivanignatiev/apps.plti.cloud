const sections = [
  ['information', 'Information', 'info', 'Add information…', '#2869df'],
  ['decisions', 'Decisions', 'gavel', 'Record a decision…', '#8051d1'],
  ['actions', 'Action items', 'action', 'Add an action item…', '#e08022'],
  ['next', 'Next steps', 'arrowRight', 'Outline next steps…', '#098874'],
  ['misc', 'Misc', 'misc', 'Add other notes…', '#67758d']
];
const MINUTE = 60000;
const two = n => String(n).padStart(2, '0');
const hm = minutes => two(Math.floor(minutes / 60) % 24) + ':' + two(minutes % 60);
const minutesOf = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const topic = (title='', target=5, depth=0) => ({ title, target, depth, elapsed: 0, covered: false });
const emptyNotes = () => Object.fromEntries(sections.map(([id]) => [id, '']));
function localDate() {
  const d = new Date();
  return [d.getFullYear(), two(d.getMonth()+1), two(d.getDate())].join('-');
}
function blank() {
  return {
    format: 'plti-meeting', version: 1, title: '', description: '', date:localDate(), duration: 45,
    start: null, agenda: [topic()], current: 0, removedTime: 0, minutes: emptyNotes()
  };
}
function example() {
  const data = blank();
  data.title = 'Weekly team sync';
  data.description = 'Review progress, align on priorities, and agree on next steps.';
  data.start = '10:00';
  data.agenda = [
    topic('Welcome & check-in'), topic('Project updates'), topic('Design & research',5,1),
    topic('Engineering',5,1), topic('Blockers & dependencies',10),
    topic('Priorities for the week',10), topic('Wrap-up & next steps')
  ];
  return data;
}
// The editor and the command-line validator use the same schema and agenda rules.
const schema = /* SCHEMA */;
function validate(data) {
  function check(value, rule, path) {
    const fail = why => { throw Error(path+' '+why) };
    if (rule.$ref) return check(value, schema.$defs[rule.$ref.split('/').pop()], path);
    if ('const' in rule) {
      if (value !== rule.const) fail('must be '+rule.const);
      return;
    }
    if (rule.type === 'integer') {
      if (!Number.isInteger(value) || value < rule.minimum || value > rule.maximum)
        fail('must be an integer from '+rule.minimum+(rule.maximum == null ? ' upwards' : ' to '+rule.maximum));
      return;
    }
    const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
    const types = [rule.type].flat();
    if (!types.includes(type)) fail('must be '+types.join(' or '));
    if (type === 'object') {
      for (const key of rule.required) if (!Object.hasOwn(value,key)) fail('is missing '+key);
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(rule.properties,key)) fail('has an unknown field '+key);
        check(value[key],rule.properties[key],path+'.'+key);
      }
    } else if (type === 'array') {
      value.forEach((item,i) => check(item,rule.items,path+'['+i+']'));
    } else if (type === 'string') {
      if (rule.pattern && !new RegExp(rule.pattern).test(value)) fail('must match '+rule.pattern);
      if (rule.format === 'date' && (!Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value))
        fail('must be a calendar date');
    }
  }
  check(data,schema,'meeting');
  const {agenda,current} = data;
  agenda.forEach(({depth},i) => {
    if (depth > (i ? agenda[i-1].depth+1 : 0)) throw Error('agenda['+i+'].depth skips a level');
  });
  if (current === -1 ? agenda.some(a => !a.covered) : agenda[current]?.covered !== false)
    throw Error('current must point to an open item, or be -1 when none remain');
  return data;
}
function parseMeeting(data) {
  validate(data);
  // Snapshot metadata never restarts a timer. Clean all HTML before rendering it.
  const {savedAt, running, ...plan} = data;
  plan.title = clean(data.title,true);
  plan.description = clean(data.description);
  plan.agenda = data.agenda.map(item => ({...item, title:clean(item.title)}));
  plan.minutes = Object.fromEntries(sections.map(([id]) => [id,clean(data.minutes[id])]));
  return plan;
}
const totalElapsed = m => m.agenda.reduce((sum,a) => sum + a.elapsed, m.removedTime);
const planned = m => m.agenda.reduce((sum,a) => sum + a.target, 0);
function projected(m) {
  return totalElapsed(m) + m.agenda.reduce((sum,a) =>
    sum + (a.covered ? 0 : Math.max(0, a.target * MINUTE - a.elapsed)), 0);
}
function clockText(ms, remaining=false) {
  const s = (remaining ? Math.ceil : Math.floor)(Math.abs(ms) / 1000);
  return (ms < 0 ? '+' : '') + (s >= 3600 ? two(Math.floor(s/3600))+':' : '') +
    two(Math.floor(s/60) % 60) + ':' + two(s % 60);
}
function urgency(left, target) {
  if (left < 0) return 'over';
  if (left <= Math.min(MINUTE * 5, target * MINUTE * .2)) return 'near';
  return '';
}
function numbers(items) {
  const levels = [];
  return items.map(({depth}) => {
    levels.length = depth + 1;
    levels[depth] = (levels[depth] || 0) + 1;
    return levels.join('.');
  });
}
function branchEnd(items, i) {
  let end = i + 1;
  while (end < items.length && items[end].depth > items[i].depth) end++;
  return end;
}
function canIndent(items, i, delta) {
  return delta > 0 ? i > 0 && items[i].depth <= items[i-1].depth : items[i].depth > 0;
}
function indent(items, i, delta) {
  if (!canIndent(items, i, delta)) return false;
  const end = branchEnd(items, i);
  for (let j=i; j<end; j++) items[j].depth += delta;
  return true;
}
function moveBranch(m, i, to, after) {
  const items = m.agenda, current = items[m.current];
  const end = branchEnd(items, i);
  if (to >= i && to < end) return;
  const depth = items[to].depth;
  let dest = after ? branchEnd(items, to) : to;
  const branch = items.splice(i, end - i);
  const delta = depth - branch[0].depth;
  for (const a of branch) a.depth += delta;
  if (dest >= end) dest -= branch.length;
  items.splice(dest, 0, ...branch);
  m.current = items.indexOf(current);
}
function nextOpen(m, from) {
  const i = m.agenda.findIndex((a,j) => j >= from && !a.covered);
  return i === -1 ? m.agenda.findIndex(a => !a.covered) : i;
}

// Divide the available minutes proportionally. Resolve whole-minute rounding by
// largest remainder, protecting the one-minute minimum for short items.
function fitTargets(m) {
  const targets = m.agenda.map(a => a.target);
  const total = planned(m);
  if (!total || m.duration < targets.length) throw Error('Not enough minutes for this agenda');
  const weights = targets.map(n => m.duration < total ? n-1 : n);
  const sum = weights.reduce((s,n) => s+n,0);
  const delta = Math.abs(m.duration-total);
  const portions = weights.map((w,i) => ({i, exact:delta*w/sum}));
  const minutes = portions.map(p=>Math.floor(p.exact));
  const left = delta - minutes.reduce((s,n) => s+n,0);
  const rest = p => p.exact - minutes[p.i];
  portions.sort((a,b) => rest(b)-rest(a));
  for (const {i} of portions.slice(0,left)) minutes[i]++;
  return targets.map((n,i) => n + Math.sign(m.duration-total)*minutes[i]);
}
