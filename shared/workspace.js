// The workspace is local to this app. Backups always contain just one plan.
// The VS Code extension replaces this module with vscode.js.
const printPage = () => window.print();

// Ask where to save a plan. Returns the chosen file name, or nothing if the user cancels.
// Browsers that do not let pages open this dialog download the file instead.
async function savePlanAs(name, label, plan) {
  return saveTextAs(name, label, JSON.stringify(plan, null, 2), 'application/json');
}

function downloadText(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function saveTextAs(name, label, text, type) {
  if (!window.showSaveFilePicker) return downloadText(name, text, type);
  let file;
  try {
    file = await window.showSaveFilePicker({
      suggestedName: name,
      types: [{ description: label, accept: { [type]: [name.slice(name.lastIndexOf('.'))] } }],
    });
  } catch (error) {
    if (error.name === 'AbortError') return;
    throw error;
  }
  const writer = await file.createWritable();
  await writer.write(text);
  await writer.close();
  return file.name;
}

function createWorkspace(key, parse, describe, activate, confirmClose) {
  const warning = $('#storageWarning');
  const bar = $('#fileTabs');
  let entries = [], active = 0, protectedCopy = false;

  function restore() {
    try {
      const raw = localStorage.getItem(key);
      const saved = raw ? JSON.parse(raw) : example();
      if (saved?.workspace === 1) {
        if (!Array.isArray(saved.files) || !Number.isInteger(saved.active) || !saved.files[saved.active]) throw Error();
        entries = saved.files.map(({ name, plan }) => {
          if (typeof name !== 'string') throw Error();
          return { name, plan: parse(plan) };
        });
        active = saved.active;
      } else {
        entries = [{ name: '', plan: parse(saved) }];
      }
    } catch {
      // Never overwrite an unreadable local copy with sample data.
      protectedCopy = true;
      warning.textContent = 'Could not restore local data. Showing an example. Save a copy of each changed plan before leaving.';
      warning.hidden = false;
      entries = [{ name: '', plan: example() }];
    }
    draw();
    return entries[active].plan;
  }

  function save() {
    if (protectedCopy) throw Error();
    const snapshot = entries.length === 1 && !entries[0].name
      ? entries[0].plan : { workspace: 1, active, files: entries };
    // Persist both sides of a transfer in one write.
    try {
      localStorage.setItem(key, JSON.stringify(snapshot));
      warning.hidden = true;
    } catch (error) {
      warning.textContent = 'Local save failed. Save a copy of each changed plan before leaving or reloading.';
      warning.hidden = false;
      throw error;
    }
  }

  function label(i) {
    const { name, plan } = entries[i];
    return (i + 1) + '. ' + (name ? name + ' · ' : '') + describe(plan);
  }

  function draw() {
    bar.hidden = entries.length === 1 && !entries[0].name;
    bar.innerHTML = entries.map((entry, i) => {
      const text = esc(label(i));
      return '<div class="fileTab">' +
        `<button data-file="${i}" aria-pressed="${i === active}" title="${text}"><span>${text}</span></button>` +
        (entries.length > 1 ? `<button data-close="${i}" aria-label="Close ${text}" title="Close file">${icon('close', 14)}</button>` : '') +
        '</div>';
    }).join('');
    const current = bar.querySelector('[aria-pressed=true]');
    if (current) {
      const tab = current.parentElement;
      if (tab.offsetLeft < bar.scrollLeft) bar.scrollLeft = tab.offsetLeft;
      else if (tab.offsetLeft + tab.offsetWidth > bar.scrollLeft + bar.clientWidth)
        bar.scrollLeft = tab.offsetLeft + tab.offsetWidth - bar.clientWidth;
    }
  }

  function select(index) {
    active = index;
    draw();
    activate(entries[active].plan);
  }

  function add(files) {
    const first = entries.length;
    entries.push(...files);
    select(first);
  }

  async function open(input) {
    const files = Array.from(input.files);
    input.value = '';
    const accepted = [], rejected = [];
    for (const file of files) {
      try {
        accepted.push({ name: file.name, plan: parse(JSON.parse(await file.text())) });
      } catch {
        rejected.push(file.name);
      }
    }
    if (accepted.length) add(accepted);
    return rejected;
  }

  bar.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-file')) {
      const index = +button.dataset.file;
      if (index !== active) select(index);
      bar.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    } else {
      const index = +button.dataset.close;
      confirmClose(label(index), () => {
        entries.splice(index, 1);
        select(index < active ? active - 1 : Math.min(active, entries.length - 1));
      });
    }
  };

  function destination() {
    const options = entries.map((entry, i) => i === active ? '' :
      `<option value="${i}">${esc(label(i))}</option>`);
    return '<label>Move to file<select id="moveFile">' + options.join('') + '</select></label>';
  }

  function bindDestination(index, refresh) {
    const field = $('#moveFile');
    field.value = String(index ?? (active === 0 ? 1 : 0));
    field.onchange = refresh;
    refresh();
  }

  function dropTarget(el) {
    const button = el?.closest('.fileTab')?.querySelector('[data-file]');
    if (button && +button.dataset.file !== active) return button;
  }

  return {
    restore, save, draw, open, select, destination, bindDestination, dropTarget,
    get multiple() { return entries.length > 1 },
    get target() { return entries[+$('#moveFile').value].plan },
    create(plan) { add([{ name: '', plan }]) },
    replace(plan) { entries[active] = { name: '', plan }; select(active) },
  };
}

// Reuse the editor's normal validation and save path before choosing a destination.
function addMoveButton(move) {
  if (!workspace.multiple) return;
  const form = $('#modal form');
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'move';
  button.textContent = 'Save & move…';
  button.onclick = () => {
    form.requestSubmit();
    if (!$('#modal').open) move();
  };
  form.querySelector('footer').firstElementChild.after(button);
}
