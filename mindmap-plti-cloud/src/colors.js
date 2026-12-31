function branchColors() {
  const nodes = selection();
  const colors = nodes.map((n) => boxes.get(n.id));
  const value = common(nodes.map((n) => n.color || ''));
  const inherited = common(colors.map((b) => b.parentColor));
  const automatic = common(colors.map((b) => b.autoColor));
  const hasParent = nodes.some((n) => n.parent);
  const usesScheme = nodes.some((n) => !n.parent || n.parent === 'root');
  const inheritActive = value === 'inherit' || (!value && !usesScheme);
  const chip = (c) => (c === 'mixed' ? 'Mixed' : `<i style="background:${c}"></i>${c.toUpperCase()}`);
  return `<h3>Branch color</h3>
    <div class="colorSources">
      ${usesScheme ? `<button data-act="autoColor" aria-pressed="${!value}">Auto ${chip(automatic)}</button>` : ''}
      ${hasParent ? `<button data-color="inherit" aria-pressed="${inheritActive}">${inheritActive ? 'Inherited' : 'Inherit'} ${chip(inherited)}</button>` : ''}
    </div>
    <div class="swatches">${data.palette.map((c) => `<button title="${c}" aria-label="Set branch color ${c}" class="${value === c ? 'active' : ''}" style="--swatch:${c}" data-color="${c}"></button>`).join('')}
      <input type="color" aria-label="Custom branch color" value="${colors.at(-1).base}">
    </div>`;
}

function schemeList() {
  const custom = data.schemes || [];
  const schemes = [...Object.entries(palettes).map(([name, colors]) => ({ name, colors })), ...custom];
  const active = data.palette.join().toLowerCase();
  return (
    schemes
      .map(({ name, colors }, i) => {
        const index = i - Object.keys(palettes).length;
        return `<div class="schemeRow">
      <button class="scheme" aria-pressed="${colors.join().toLowerCase() === active}" data-scheme="${index < 0 ? name : index}">
        <span title="${esc(name)}">${esc(name)}</span>
        <span class="samples">${colors.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
      </button>
      ${index < 0 ? '' : `<button data-edit-scheme="${index}" title="Edit color scheme" aria-label="Edit ${esc(name)}">${icon('edit', 16)}</button>`}
    </div>`;
      })
      .join('') + `<button id="newScheme">${icon('plus', 16)}Create color scheme</button>`
  );
}

function bindSchemes() {
  $('#newScheme').onclick = () => schemeEditor();
  for (const button of document.querySelectorAll('[data-scheme]')) {
    button.onclick = () => {
      const key = button.dataset.scheme;
      edit(() => (data.palette = [...(palettes[key] || data.schemes[key].colors)]));
    };
  }
  for (const button of document.querySelectorAll('[data-edit-scheme]')) {
    button.onclick = () => schemeEditor(Number(button.dataset.editScheme));
  }
}

function schemeEditor(index) {
  const existing = data.schemes?.[index];
  const colors = [...(existing?.colors || data.palette)];
  const { minItems, maxItems } = schema.$defs.palette;
  dialog(
    existing ? 'Edit color scheme' : 'Create color scheme',
    `<label>Name<input id="schemeName" required value="${esc(existing?.name || '')}" placeholder="My color scheme"></label>
     <p>Branches cycle through these colors in order. Save up to ${maxItems} colors with this map.</p>
     <div id="schemeColors"></div>
     <button type="button" id="addColor">${icon('plus', 16)}Add color</button>`,
    () => {
      const name = $('#schemeName').value.trim();
      if (!name) return invalid($('#schemeName'), 'Enter a name.');
      if (
        Object.keys(palettes).some((n) => n.toLowerCase() === name.toLowerCase()) ||
        data.schemes?.some((s, i) => i !== index && s.name.toLowerCase() === name.toLowerCase())
      )
        return invalid($('#schemeName'), 'Choose a different name.');
      edit(() => {
        const schemes = (data.schemes ??= []);
        schemes[index ?? schemes.length] = { name, colors };
        data.palette = [...colors];
      });
    },
    'Save & apply',
    existing
      ? () =>
          edit(() => {
            data.schemes.splice(index, 1);
            if (!data.schemes.length) delete data.schemes;
            if (data.palette.join().toLowerCase() === existing.colors.join().toLowerCase())
              data.palette = [...palettes.Bloom];
          })
      : null,
  );
  const list = $('#schemeColors');
  function rows() {
    $('#addColor').disabled = colors.length >= maxItems;
    list.innerHTML = colors
      .map((c, i) => {
        const control = (key, title, disabled) =>
          `<button type="button" title="${title}" aria-label="${title} ${i + 1}" data-op="${key}" ${disabled ? 'disabled' : ''}>${icon(key, 16)}</button>`;
        return `<div class="row">
        <input type="color" value="${c}" aria-label="Color ${i + 1}">
        <input type="text" required pattern="#[a-fA-F0-9]{6}" value="${c}" aria-label="Hex color ${i + 1}" title="Use a six-digit hex color such as #4378ca">
        ${control('up', 'Move up', i === 0)}${control('down', 'Move down', i === colors.length - 1)}${control('delete', 'Remove color', colors.length === minItems)}
      </div>`;
      })
      .join('');
    for (const [i, row] of [...list.children].entries()) {
      const [picker, hex] = row.querySelectorAll('input');
      picker.oninput = () => {
        colors[i] = hex.value = picker.value;
      };
      hex.oninput = () => {
        if (hex.validity.valid) colors[i] = picker.value = hex.value;
      };
      row.onclick = (e) => {
        const op = e.target.closest('button')?.dataset.op;
        if (!op) return;
        if (!validColors(op === 'delete' ? hex : null)) return;
        if (op === 'delete') colors.splice(i, 1);
        else {
          const j = i + (op === 'up' ? -1 : 1);
          [colors[i], colors[j]] = [colors[j], colors[i]];
        }
        rows();
      };
    }
  }
  function validColors(skip) {
    return ![...list.querySelectorAll('input')].some((input) => input !== skip && !input.reportValidity());
  }
  $('#addColor').onclick = () => {
    if (!validColors()) return;
    colors.push(palettes.Bloom[colors.length % palettes.Bloom.length]);
    rows();
    const hex = list.lastElementChild.querySelector('[type=text]');
    hex.focus();
    hex.select();
  };
  rows();
}
