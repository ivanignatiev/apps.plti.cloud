// Original line icons on a 24 x 24 grid.
const paths = {
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 14h1m4 0h3m-8 3h3',
  chart: 'M4 20V10h3v10zm7 0V4h3v16zm7 0v-7h3v7z',
  check: 'm5 12 4 4 10-10',
  checked: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0m-13 0 3 3 5-6',
  folder: 'M3 18V6q0-2 2-2h5l2 3h6q2 0 2 2v1M3 19l2-8h17l-2 8q-.3 1-2 1H5q-2 0-2-2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  filePlus: 'M14 3H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V9zm0 0v6h6m-11 5h6m-3-3v6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  printer: 'M6 9V3h12v6M6 18H4q-2 0-2-2v-5q0-2 2-2h16q2 0 2 2v5q0 2-2 2h-2M6 14h12v7H6zm11-2h1',
  plus: 'M5 12h14M12 5v14',
  down: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12M6 18 18 6',
  notes: 'M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2M8 3v18m4-13h4m-4 4h3',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  pencil: 'm4 16 13-13 4 4-13 13-5 1zm10-10 4 4',
  palette: 'M12 3a9 9 0 0 0 0 18q3 0 2-3t3-3q5 0 4-5t-9-7ZM7 11h.5M10 7.5h.5m4.5.5h.5m2 3h.5',
  repeat: 'm15 2 4 4-4 4M19 6H8q-5 0-5 6m6 10-4-4 4-4m-4 4h11q5 0 5-6',
  link: 'm9 15 6-6m-5-2 2-2a5 5 0 1 1 7 7l-2 2m-3 3-2 2a5 5 0 1 1-7-7l2-2',
  bullet: 'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
  ordered: 'M10 6h11M10 12h11M10 18h11M3 5l2-1v5m-2 0h4m-4 6q.5-2 2-1 2 1-2 5h4',
  task: 'M4 4h16v16H4zm4 8 3 3 5-6',
  bold: 'M7 4h6a4 4 0 1 1 0 8H7zm0 8h7a4 4 0 1 1 0 8H7z',
  italic: 'M10 4h8M6 20h8M14 4l-4 16',
  underline: 'M6 4v7a6 6 0 0 0 12 0V4M5 21h14',
  strike: 'M18 7q-1-4-6-4-6 0-6 4 0 3 6 5t6 5q0 4-6 4t-7-4M3 12h18',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7',
};
function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${
    name === 'bold' ? 3 : 1.85
  }" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
const pad = (n) => String(n).padStart(2, '0');
