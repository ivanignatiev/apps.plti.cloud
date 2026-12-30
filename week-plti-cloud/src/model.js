// Keep the original key so saved plans survive the rename to Week.
const STORAGE_KEY = 'weekflow.plan.v3';
const MAX_CATEGORIES = 24;
const uncategorized = { name: 'Uncategorized', color: '#8190a3' };
const categoryAt = (index) => plan.categories[index] ?? uncategorized;
const FIRST = 390,
  END = 1440,
  STEP = 15,
  DAY = 86400000;
const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const defaults = [
  ['Deep work', '#16b398'],
  ['Meetings', '#9271e9'],
  ['Personal', '#f39546'],
  ['Health', '#ec729a'],
  ['Learning', '#4d98ed'],
  ['Errands', '#dbac37'],
];
const uid = () => [...crypto.getRandomValues(new Uint32Array(3))].map((x) => x.toString(36)).join('');
const iso = (date) => date.toISOString().slice(0, 10);
function localToday() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}
const shift = (date, days) => new Date(+date + days * DAY);
const dayOf = (start, day) => shift(new Date(start), day);
const dateAt = (day) => dayOf(plan.start, day);
const dayName = (day) => weekdays[dateAt(day).getUTCDay()];
const brief = (d) => months[d.getUTCMonth()] + ' ' + d.getUTCDate();
const dayLabel = (day) => dayName(day) + ', ' + brief(dateAt(day));
function weekRange() {
  const a = dateAt(0),
    b = dateAt(6);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  return (
    brief(a) +
    (sameYear ? '' : ', ' + a.getUTCFullYear()) +
    ' – ' +
    (a.getUTCMonth() === b.getUTCMonth() ? b.getUTCDate() : brief(b)) +
    ', ' +
    b.getUTCFullYear()
  );
}
function weekNumber(date) {
  const thu = shift(date, 3 - ((date.getUTCDay() + 6) % 7));
  return Math.ceil(((thu - Date.UTC(thu.getUTCFullYear(), 0, 1)) / DAY + 1) / 7);
}
function time(minute) {
  const h = Math.floor(minute / 60) % 24,
    m = pad(minute % 60);
  return plan.hour12 ? (h % 12 || 12) + ':' + m + (h >= 12 ? ' PM' : ' AM') : pad(h) + ':' + m;
}
function duration(m) {
  return (
    [m >= 60 ? Math.floor(m / 60) + 'h' : '', m % 60 ? (m % 60) + 'm' : ''].filter(Boolean).join(' ') || '0h'
  );
}
function blank(
  start,
  number,
  hour12 = false,
  categories = defaults.map(([name, color]) => ({ name, color }))
) {
  return { version: 3, start, number, hour12, categories, weekly: '', daily: Array(7).fill(''), blocks: [] };
}
function example() {
  const today = localToday(),
    monday = shift(today, -((today.getUTCDay() + 6) % 7));
  const data = blank(iso(monday), weekNumber(monday));
  function put(days, start, end, title, category, description = '', done = false) {
    const series = days.length > 1 ? uid() : null;
    for (const day of days)
      data.blocks.push({
        id: uid(),
        day,
        allDay: false,
        start: start * 60,
        end: end * 60,
        title,
        category,
        description,
        series,
        notes: '',
        done,
      });
  }
  put([0, 2, 4], 7, 8, 'Morning run', 3, 'Easy pace around the park.');
  put(
    [0],
    8.5,
    10.5,
    'Project brief',
    0,
    '<b>Draft the brief</b><ul><li>Define the audience</li><li>Outline the launch plan</li></ul>',
    true
  );
  put([0, 1, 2, 3, 4], 11, 12, 'Team sync', 1, 'Share progress and blockers.');
  data.blocks.find((b) => b.day === 0 && b.series && b.category === 1).notes =
    'Confirm the timeline with Alex.';
  put([0], 12.5, 13.5, 'Lunch break', 2);
  put([0], 14, 16, 'Wireframes', 0);
  put([0], 17.5, 18.5, 'Groceries', 5);
  put([1], 8, 9, 'Read & learn', 4, 'Read the next chapter on typography.');
  put([1], 9.5, 10.75, 'Design review', 1);
  put([1], 12.5, 14.5, 'Landing page', 0);
  put([1], 15, 16, 'Dentist', 2);
  put([2], 8.5, 10.5, 'User research', 0);
  put([2], 12, 13, 'Lunch with Jo', 2);
  put([2], 14, 15.5, 'Online course', 4);
  put([2], 16, 17, 'Post office', 5);
  put([3], 7.5, 8.5, 'Yoga', 3);
  put([3], 9, 10.5, 'Prototype', 0);
  put([3], 13, 14, 'Client call', 1);
  put([3], 14.5, 16.5, 'Design polish', 0);
  put([4], 9, 10, 'Weekly review', 4);
  put([4], 12.5, 14, 'Lunch out', 2);
  put([4], 14.5, 16, 'Plan launch', 0);
  put([5], 8.5, 10, 'Farmers market', 5);
  put([5], 11, 12.5, 'Brunch', 2);
  put([5], 14, 16, 'Bike ride', 3);
  put([6], 9.5, 11, 'Slow morning', 2);
  put([6], 12, 13.5, 'Photography', 4);
  put([6], 17, 18, 'Plan next week', 0);
  data.weekly =
    '<b>Top priorities</b><ul class="tasks"><li class="complete">Finish project brief</li><li>Review landing page</li><li>Book weekend trip</li></ul><div><br></div><b>Reminders</b><ul><li>Send files to Alex</li><li>Pick up dry cleaning</li></ul>';
  data.daily[0] = '<b>Follow up</b><div>Send the project brief to the team.</div>';
  return data;
}
function validate(raw) {
  const ensure = (ok, problem) => {
    if (!ok) throw Error('Not a valid Week plan: ' + problem + '.');
  };
  const string = (s) => typeof s === 'string';
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const id = (s) => string(s) && /^[a-zA-Z0-9_-]{1,80}$/.test(s);
  ensure(raw && typeof raw === 'object', 'expected a JSON object');
  ensure(raw.version === 3, 'version must be 3');
  ensure(
    string(raw.start) &&
      /^\d{4}-\d\d-\d\d$/.test(raw.start) &&
      raw.start >= '1000-01-01' &&
      raw.start <= '9999-12-25' &&
      Number.isFinite(Date.parse(raw.start)) &&
      iso(new Date(raw.start)) === raw.start,
    'start must be a real date written as YYYY-MM-DD'
  );
  ensure(int(raw.number, 1, 53), 'number must be an integer from 1 to 53');
  ensure(typeof raw.hour12 === 'boolean', 'hour12 must be true or false');
  ensure(
    Array.isArray(raw.categories) && raw.categories.length <= MAX_CATEGORIES,
    'categories must be an array of at most ' + MAX_CATEGORIES + ' items'
  );
  const categories = raw.categories.map((c, i) => {
    const at = 'categories[' + i + ']';
    ensure(c && string(c.name) && c.name.trim() && c.name.length <= 48, at + '.name must be 1 to 48 characters');
    ensure(string(c.color) && /^#[0-9a-f]{6}$/i.test(c.color), at + '.color must look like #16b398');
    return { name: c.name, color: c.color };
  });
  const clean = (html, at) => {
    ensure(string(html), at + ' must be a string, empty if there is no text');
    return sanitize(html);
  };
  const result = blank(raw.start, raw.number, raw.hour12, categories);
  ensure(Array.isArray(raw.daily) && raw.daily.length === 7, 'daily must be an array of exactly 7 strings');
  ensure(Array.isArray(raw.blocks), 'blocks must be an array');
  result.weekly = clean(raw.weekly, 'weekly');
  result.daily = raw.daily.map((html, i) => clean(html, 'daily[' + i + ']'));
  const ids = new Set();
  const seriesDays = new Set();
  result.blocks = raw.blocks.map((b, i) => {
    const at = 'blocks[' + i + ']';
    ensure(b && id(b.id), at + '.id must be 1 to 80 letters, digits, hyphens or underscores');
    ensure(!ids.has(b.id), at + '.id repeats ' + b.id);
    ensure(int(b.day, 0, 6), at + '.day must be an integer from 0 to 6');
    ensure(typeof b.allDay === 'boolean', at + '.allDay must be true or false');
    if (b.allDay) ensure(b.start === null && b.end === null, at + ' is all-day, so start and end must be null');
    else {
      ensure(
        int(b.start, FIRST, END - STEP) && b.start % STEP === 0,
        at + '.start must be minutes after midnight from ' + FIRST + ' to ' + (END - STEP) + ' in steps of ' + STEP
      );
      ensure(
        int(b.end, b.start + STEP, END) && b.end % STEP === 0,
        at + '.end must be after start and at most ' + END + ' in steps of ' + STEP
      );
    }
    ensure(string(b.title) && b.title.trim() && b.title.length <= 200, at + '.title must be 1 to 200 characters');
    ensure(typeof b.done === 'boolean', at + '.done must be true or false');
    ensure(
      b.category === null || int(b.category, 0, categories.length - 1),
      at + '.category must be null or an index into categories'
    );
    ensure(b.series === null || id(b.series), at + '.series must be null or an identifier');
    ids.add(b.id);
    if (b.series) {
      const key = b.series + ':' + b.day;
      ensure(!seriesDays.has(key), at + ' repeats day ' + b.day + ' in series ' + b.series);
      seriesDays.add(key);
    }
    const { id: key, day, start, end, title, category, done, series } = b;
    return {
      id: key,
      day,
      allDay: b.allDay,
      start,
      end,
      title,
      category,
      done,
      series,
      description: clean(b.description, at + '.description'),
      notes: clean(b.notes, at + '.notes'),
    };
  });
  return result;
}
function dayBlocks(day) {
  return plan.blocks
    .filter((b) => b.day === day)
    .sort((a, b) => b.allDay - a.allDay || a.start - b.start || a.end - b.end);
}
function total(blocks) {
  return blocks.reduce((sum, b) => b.allDay ? sum : sum + (b.end - b.start), 0);
}
function tint(color) {
  const rgb = color
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16));
  const mix = (base, amount) =>
    'rgb(' + rgb.map((x) => Math.round(x * amount + base * (1 - amount))).join(',') + ')';
  return (
    `--color:` + color + ';--wash:' + mix(255, 0.175) + ';--ink:' + mix(10, 0.5) + ';--line:' + mix(40, 0.78)
  );
}
