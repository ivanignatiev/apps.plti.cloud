// SVG previews are shared by the closed control and its list of choices.
const names = {
  layout: {
    radiant: 'Radiant mind map',
    logic: 'Logic chart',
    tree: 'Tree chart',
    org: 'Org chart',
    timeline: 'Timeline',
    fishbone: 'Fishbone',
  },
  shape: { rounded: 'Rounded', rectangle: 'Rectangle', pill: 'Capsule', ellipse: 'Ellipse', leaf: 'Leaf' },
  border: { none: 'None', solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted', double: 'Double' },
};
const diagrams = {
  radiant: 'M12 9h8v6h-8zM2 4h3c4 0 3 8 7 8M2 20h3c4 0 3-8 7-8M30 4h-3c-4 0-3 8-7 8M30 20h-3c-4 0-3-8-7-8',
  logic: 'M2 9h9v6H2zM11 12h6M29 4H17v16h12M17 12h12',
  tree: 'M3 3h12M6 4v13h10M6 10h10M13 11v3h12M13 17v4h12',
  org: 'M11 2h10v5H11zM16 7v9M5 16v-5h22v5M1 16h8v5H1zM12 16h8v5h-8zM23 16h8v5h-8z',
  timeline: 'M2 12h28M7 12V5h5M16 12v7h5M24 12V5h5',
  fishbone: 'M2 12h28M5 4l6 8-6 8M14 4l6 8-6 8M26 8l4 4-4 4',
  automatic: 'M4 13V6q0-3 3-3h18q3 0 3 3v7q0 3-3 3H7q-3 0-3-3M4 21h24',
  text: 'M6 4h20M16 4v16M11 20h10',
  underline: 'M4 20h24M11 16l5-12 5 12M13 12h6',
  mixed: 'M4 6h24M9 12h14M4 18h24',
};
function preview(key, value) {
  let drawing;
  if (diagrams[value]) drawing = `<path d="${diagrams[value]}"/>`;
  else if (key === 'shape') {
    const radius = { rounded: 4, rectangle: 0, pill: 8 }[value];
    if (value === 'ellipse') drawing = '<ellipse cx="16" cy="12" rx="14" ry="9"/>';
    else if (value === 'leaf') drawing = '<path d="M3 4H17Q29 4 29 16V20H15Q3 20 3 8Z"/>';
    else drawing = `<rect x="3" y="4" width="26" height="16" rx="${radius}"/>`;
    drawing = `<g fill="currentColor" fill-opacity=".09">${drawing}</g>`;
  } else {
    const dash = { dotted: '0.2 3.8', dashed: '4 4' }[value] || 'none';
    drawing = `<rect x="3" y="4" width="26" height="16" rx="3" stroke-dasharray="${dash}"/>`;
    if (value === 'double') drawing += '<rect x="6" y="7" width="20" height="10" rx="1"/>';
    if (value === 'none')
      drawing =
        '<rect x="3" y="4" width="26" height="16" rx="3" fill="currentColor" opacity=".12" stroke="none"/><path d="M5 20L27 4"/>';
  }
  return `<svg class="preview" width="28" height="22" viewBox="0 0 32 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg>`;
}

// Resolve the fallback even when an explicit override is currently selected.
function inheritedStyle(n, key) {
  const box = boxes.get(n.id);
  if (key === 'layout') return box.inheritedLayout;
  if (data[key]) return data[key];
  if (key === 'shape') return box.major || (box.border && box.border !== 'none') ? 'rounded' : 'text';
  if (box.major || box.shape) return 'solid';
  return boxes.get(n.parent)?.layout === 'tree' ? 'none' : 'underline';
}
function common(values) {
  return values.every((v) => v === values[0]) ? values[0] : 'mixed';
}
function styleChoices(key, global) {
  const items = Object.entries(names[key]).map(([value, name]) => ({ value, name, image: value }));
  if (global && key === 'layout') return items;
  const image = global ? 'automatic' : common(selection().map((n) => inheritedStyle(n, key)));
  const label =
    names[key][image] || { text: 'Text', underline: 'Underline', mixed: 'Mixed', automatic: 'Automatic' }[image];
  items.unshift({ value: '', image, name: global ? label : 'Inherited · ' + label });
  return items;
}
function choiceContent(key, item) {
  return preview(key, item.image) + '<span>' + item.name + '</span>';
}
function styleFields(global) {
  const fields = global
    ? { layout: 'Default layout', shape: 'Default topic shape', border: 'Default topic border' }
    : { layout: 'Branch layout', shape: 'Topic shape', border: 'Topic border' };
  return Object.entries(fields)
    .map(([key, label]) => {
      const value = global
        ? data[key] || (key === 'layout' ? 'radiant' : '')
        : common(selection().map((n) => n[key] || ''));
      const item = styleChoices(key, global).find((opt) => opt.value === value) || {
        name: 'Mixed',
        image: 'mixed',
      };
      return `<label for="${key}">${label}</label>
      <button class="styleField" id="${key}" aria-label="${label}, ${item.name}" aria-haspopup="listbox"
        aria-controls="styleOptions" aria-expanded="false" data-value="${value}">
        ${choiceContent(key, item)}${icon('down', 15)}</button>`;
    })
    .join('');
}
const styleOptions = $('#styleOptions');
let styleAnchor, styleAnchorTop;
function closeChoices(restore = false) {
  styleOptions.hidden = true;
  styleAnchor?.setAttribute('aria-expanded', 'false');
  if (restore) styleAnchor?.focus({ preventScroll: true });
  styleAnchor = null;
}
function openChoices(button, global) {
  if (button === styleAnchor) return closeChoices(true);
  closeChoices();
  styleAnchor = button;
  const key = button.id;
  const choices = styleChoices(key, global);
  button.setAttribute('aria-expanded', 'true');
  styleOptions.setAttribute('aria-label', button.previousElementSibling.textContent);
  styleOptions.innerHTML = choices
    .map((item) => {
      const checked = button.dataset.value === item.value;
      return `<button role="option" tabindex="-1" aria-selected="${checked}" data-value="${item.value}">
      ${choiceContent(key, item)}${checked ? icon('check', 16) : ''}</button>`;
    })
    .join('');
  const r = button.getBoundingClientRect();
  styleAnchorTop = r.top;
  styleOptions.style.width = r.width + 'px';
  styleOptions.style.left = r.left + 'px';
  styleOptions.hidden = false;
  const h = styleOptions.offsetHeight;
  const above = r.bottom + h + 8 > innerHeight && r.top > innerHeight - r.bottom;
  styleOptions.style.top = clamp(above ? r.top - h - 5 : r.bottom + 5, 6, innerHeight - h - 6) + 'px';
  (styleOptions.querySelector('[aria-selected=true]') || styleOptions.firstElementChild).focus({
    preventScroll: true,
  });
  styleOptions.onclick = (e) => {
    const option = e.target.closest('[role=option]');
    if (!option) return;
    const value = option.dataset.value;
    closeChoices();
    edit(() => {
      if (key === 'border' || key === 'shape') {
        if (!global && value) (data.newTopic ??= {})[key] = value;
        else if (data.newTopic) {
          delete data.newTopic[key];
          if (!Object.keys(data.newTopic).length) delete data.newTopic;
        }
      }
      for (const target of global ? [data] : selection()) {
        if (value) target[key] = value;
        else delete target[key];
      }
    });
    if (key === 'layout') fit();
    $('#' + key).focus({ preventScroll: true });
  };
}
styleOptions.onkeydown = (e) => {
  e.stopPropagation();
  const options = [...styleOptions.children];
  const index = options.indexOf(document.activeElement);
  if (e.key === 'Escape' || e.key === 'Tab') return closeChoices(true);
  const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: options.length - 1 }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  options[clamp(next, 0, options.length - 1)].focus();
};
document.addEventListener('pointerdown', (e) => {
  if (styleAnchor && !styleOptions.contains(e.target) && !styleAnchor.contains(e.target)) closeChoices();
});
addEventListener('resize', () => closeChoices());
$('aside').addEventListener('scroll', () => {
  // The scroll event that brought the button into view can arrive after its click.
  if (styleAnchor && styleAnchor.getBoundingClientRect().top !== styleAnchorTop) closeChoices();
});
function bindStyleFields(global) {
  for (const field of document.querySelectorAll('.styleField')) {
    field.onclick = () => openChoices(field, global);
    field.onkeydown = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openChoices(field, global);
      }
    };
  }
}
