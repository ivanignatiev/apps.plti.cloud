const modal = $('#modal');
function dialog(title, content, submit, accept, extra = '', kind = '') {
  modal.className = kind;
  modal.innerHTML =
    `<form><div class="dialogTitle"><h2 id="modalTitle">` +
    title +
    `</h2><button class="icon cancel" aria-label="Close" type="button">` +
    icon('close', 21) +
    `</button></div><div class="dialogBody">` +
    content +
    `</div><footer>` +
    extra +
    `<button type="button" class="outline cancel">Cancel</button><button type="submit" class="primary">` +
    submit +
    '</button></footer></form>';
  $$('#modal .cancel').forEach((button) => (button.onclick = () => modal.close()));
  modal.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    if (accept() !== false) modal.close();
  };
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function choosePrintWeek() {
  const groups = plan.daily.map((_, day) => {
    const items = dayBlocks(day);
    if (!items.length) return '';
    return `<h3>${dayLabel(day)}</h3>` + items.map((b) =>
      `<label class="inline"><input type="checkbox" value="${b.id}">
        <span>${rangeText(b)} · ${esc(b.title)}</span></label>`
    ).join('');
  });
  dialog(
    'Print week',
    `<p>Focus the time grid on these hours. Earlier and later events still print in shorter rows.</p>
    <div class="row">
      <label>From<select id="printFrom">${times()}</select></label>
      <label>Until<select id="printUntil">${times(true)}</select></label>
    </div>
    <details id="compactBlocks" ${plan.blocks.length ? '' : 'hidden'}>
      <summary>Shorten events <span></span></summary>
      <p>Checked events use less space and omit the category name. Events outside the focus hours are checked automatically.</p>
      <div>${groups.join('')}</div>
    </details>`,
    'Print',
    () => {
      if (+from.value >= +until.value) return false;
      const compact = new Set($$('#compactBlocks input:checked').map((input) => input.value));
      modal.close();
      printPlan(weekOverviewHTML(+from.value, +until.value, compact));
      return false;
    }
  );
  const from = $('#printFrom'), until = $('#printUntil');
  from.value = '480';
  until.value = '1320';
  const blocks = new Map(plan.blocks.map((b) => [b.id, b]));
  function showCount() {
    $('#compactBlocks summary span').textContent = '(' + $$('#compactBlocks input:checked').length + ')';
  }
  function updateHours() {
    if (+until.value <= +from.value) until.value = String(+from.value + STEP);
    for (const option of until.options) option.disabled = +option.value <= +from.value;
    for (const input of $$('#compactBlocks input')) {
      const b = blocks.get(input.value);
      if (!input.dataset.manual)
        input.checked = !b.allDay && (b.end <= +from.value || b.start >= +until.value);
    }
    showCount();
  }
  $('#compactBlocks').onchange = (e) => {
    e.target.dataset.manual = 'true';
    showCount();
  };
  from.onchange = until.onchange = updateHours;
  updateHours();
}
function choosePrintDays() {
  const selected = () => $$('#printDays input:checked').map((input) => +input.value);
  dialog(
    'Print days (A5)',
    `<p>Choose dates to print side by side, two A5 days per landscape A4 sheet.</p>
    <label class="inline"><input type="checkbox" id="allPrintDays">Select all days</label>
    <div id="printDays">${plan.daily.map((_, day) =>
      `<label class="inline"><input type="checkbox" value="${day}">${dayLabel(day)}</label>`
    ).join('')}</div>`,
    'Print',
    () => {
      const days = selected();
      if (!days.length) return false;
      modal.close();
      printPlan(daySheetsHTML(days));
      return false;
    }
  );
  const all = $('#allPrintDays');
  const inputs = $$('#printDays input');
  function update() {
    const count = selected().length;
    all.checked = count === inputs.length;
    all.indeterminate = count > 0 && !all.checked;
    $('#modal .primary').disabled = !count;
  }
  all.onchange = () => {
    for (const input of inputs) input.checked = all.checked;
    update();
  };
  $('#printDays').onchange = update;
  update();
}
function editWeek(reset = false) {
  const d = reset ? localToday() : new Date(plan.start);
  const first = new Date(plan.start).getUTCDay();
  const start = reset ? shift(d, -((d.getUTCDay() - first + 7) % 7)) : d;
  dialog(
    reset ? 'New week' : 'Week settings',
    `
    <div class="row"><label>First weekday<select id="first">` +
      weekdays.map((day, i) => `<option value="` + i + `">` + day + '</option>').join('') +
      `</select></label>
    <label>First date<input id="start" type="date" min="1000-01-01" max="9999-12-25" required value="` +
      iso(start) +
      `"></label></div>
    <label>Week number<input id="number" type="number" required min="1" max="53" value="` +
      (reset ? weekNumber(start) : plan.number) +
      `"></label>
    <p>` +
      (reset
        ? 'The new week opens in a separate tab with default categories and your current time format.'
        : 'Changing dates moves your blocks and notes with their columns.') +
      '</p>',
    reset ? 'Start blank week' : 'Apply',
    () => {
      const date = $('#start').value,
        number = +$('#number').value;
      if (reset) workspace.create(blank(date, number, plan.hour12));
      else {
        plan.start = date;
        plan.number = number;
        workspace.draw();
        persist();
        render();
      }
    }
  );
  $('#first').value = String(first);
  $('#first').onchange = () => {
    const date = new Date($('#start').value || iso(start));
    const delta = +$('#first').value - date.getUTCDay();
    $('#start').value = iso(shift(date, ((delta + 10) % 7) - 3));
    $('#start').onchange();
  };
  $('#start').onchange = () => {
    if (!$('#start').validity.valid) return;
    const date = new Date($('#start').value);
    $('#first').value = String(date.getUTCDay());
    $('#number').value = weekNumber(date);
  };
}
function clearBlocks() {
  const count = plan.blocks.length;
  dialog(
    'Clear all blocks?',
    '<p>Remove ' +
      (count === 1 ? 'the only block' : 'all ' + count + ' blocks') +
      ' from week ' +
      plan.number +
      ', including descriptions and occurrence notes? Your dates, daily and weekly notes, and categories will stay.</p>',
    'Clear blocks',
    () => {
      plan.blocks = [];
      persist();
      render();
      notify('All blocks cleared');
    },
    '<button type="button" class="saveCopy">Save current</button>',
    'clearDialog'
  );
  $('.saveCopy').onclick = download;
  $('#modal footer .cancel').focus();
}
function editCategories() {
  const entries = plan.categories.map((c, index) => ({ ...c, index }));
  dialog(
    'Edit categories',
    '<div id="categoryList"></div><p id="categoryImpact" role="status" hidden></p><button type="button" id="more">' +
      icon('plus') +
      'Add category</button>',
    'Save categories',
    () => {
      const rows = $$('#categoryList .row');
      const categories = rows.map((row) => ({
        name: row.children[1].value.trim(),
        color: row.firstElementChild.value,
      }));
      if (categories.some((c) => !c.name)) return false;
      const remap = new Map(entries.map((c, i) => [c.index, i]));
      for (const b of plan.blocks) b.category = remap.get(b.category) ?? null;
      plan.categories = categories;
      persist();
      render();
    }
  );
  function draw() {
    $('#categoryList').innerHTML = entries
      .map((c) => {
        return (
          `<div class="row"><input aria-label="Category color" type="color" value="` +
          c.color +
          `"><input aria-label="Category name" required pattern=".*\\S.*" maxlength="48" value="` +
          esc(c.name) +
          `"><button type="button" class="icon" title="` +
          'Remove category" aria-label="Remove ' +
          esc(c.name || 'category') +
          '">' +
          icon('trash') +
          '</button></div>'
        );
      })
      .join('');
    $$('#categoryList .row').forEach((row, i) => {
      row.children[0].oninput = (e) => (entries[i].color = e.target.value);
      row.children[1].oninput = (e) => (entries[i].name = e.target.value);
      row.children[2].onclick = () => {
        entries.splice(i, 1);
        draw();
      };
    });
    const affected = plan.blocks.filter(
      (b) => b.category !== null && !entries.some((c) => c.index === b.category)
    ).length;
    $('#categoryImpact').hidden = !affected;
    $('#categoryImpact').textContent =
      affected +
      (affected === 1 ? ' block' : ' blocks') +
      ' will become Uncategorized. All scheduled times and notes will stay.';
    $('#more').disabled = entries.length >= MAX_CATEGORIES;
  }
  $('#more').onclick = () => {
    entries.push({ name: '', color: '#5289ac' });
    draw();
    $('#categoryList .row:last-child input:nth-child(2)').focus();
  };
  draw();
}
function times(isEnd = false) {
  let html = '';
  for (let m = FIRST + (isEnd ? STEP : 0); m <= END - (isEnd ? 0 : STEP); m += STEP)
    html += `<option value="` + m + '">' + time(m) + '</option>';
  return html;
}
// Color and label stay together both in the field and the open menu.
function categoryPicker(initial) {
  const button = $('#category'),
    list = $('#categoryOptions'),
    field = $('#categoryField');
  const label = (c) => `<i style="background:${c.color}"></i><span>${esc(c.name)}</span>`;
  let selected = initial, options;
  function draw() {
    const choices = [...plan.categories, uncategorized];
    list.innerHTML = choices
      .map((c) => `<button type="button" role="option" tabindex="-1">${label(c)}${icon('check')}</button>`)
      .join('');
    if (plan.categories.length < MAX_CATEGORIES)
      list.insertAdjacentHTML('beforeend',
        `<button type="button" role="option" id="newCategory" tabindex="-1">${icon('plus')}New category</button>`);
    options = [...list.children];
    options.forEach((option, i) => {
      option.onclick = () => {
        if (option.id === 'newCategory') return createCategory();
        select(choices[i] === uncategorized ? null : i);
        button.focus();
      };
    });
  }
  function createCategory() {
    show(false);
    button.focus();
    const dialog = $('#categoryDialog');
    const form = dialog.querySelector('form');
    form.reset();
    dialog.querySelector('button[type="button"]').onclick = () => dialog.close();
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = $('#newName').value.trim();
      if (!name || plan.categories.length >= MAX_CATEGORIES) return;
      plan.categories.push({ name, color: $('#newColor').value });
      persist();
      breakdown();
      draw();
      select(plan.categories.length - 1);
      dialog.close();
      button.focus();
    };
    dialog.showModal();
  }
  function show(open) {
    list.hidden = !open;
    button.setAttribute('aria-expanded', open);
    if (open) {
      const current = options[selected ?? plan.categories.length];
      current.focus({ preventScroll: true });
      current.scrollIntoView?.({ block: 'nearest' });
      list.scrollIntoView?.({ block: 'nearest' });
    }
  }
  function select(index) {
    selected = index;
    button.innerHTML = label(categoryAt(index)) + icon('down', 20);
    options.forEach((option, i) => option.setAttribute('aria-selected', i === (index ?? plan.categories.length)));
    show(false);
  }
  draw();
  select(selected);
  // Keep the focused option inside the picker until the click has been handled.
  field.onmousedown = (e) => {
    if (!list.hidden && e.target.closest('button')) e.preventDefault();
  };
  button.onclick = () => show(list.hidden);
  field.onkeydown = (e) => {
    const index = options.indexOf(document.activeElement);
    if (e.key === 'Escape' && !list.hidden) {
      e.preventDefault();
      e.stopPropagation();
      show(false);
      button.focus();
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      if (list.hidden) return show(true);
      const next =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
          ? options.length - 1
          : (index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options[next].focus();
    }
  };
  field.onfocusout = (e) => {
    if (!field.contains(e.relatedTarget)) show(false);
  };
  field.closest('form').onpointerdown = (e) => {
    if (!field.contains(e.target)) show(false);
  };
  return () => selected;
}

// Keep each existing day's ID, notes and status. Only new dates receive copies.
function updateOccurrences(current, group, dates, fields, day, notes, done, applyAll) {
  const series = dates.length > 1 ? current?.series || uid() : null;
  const keep = new Set(dates);
  const existing = new Map(group.filter((x) => x !== current).map((x) => [x.day, x]));
  if (current) existing.set(day, current);
  for (const [d, block] of existing) {
    if (!keep.has(d)) continue;
    if (block === current || applyAll) Object.assign(block, fields);
    if (block === current) Object.assign(block, { day, notes, done });
    block.series = series;
  }
  const removed = new Set([...existing].filter(([d]) => !keep.has(d)).map(([, block]) => block));
  plan.blocks = plan.blocks.filter((x) => !removed.has(x));
  for (const d of dates) {
    if (!existing.has(d)) {
      plan.blocks.push({
        ...fields,
        id: uid(),
        series,
        day: d,
        notes: d === day ? notes : '',
        done: d === day && done,
      });
    }
  }
}

function editBlock(b = null, selection = {}) {
  const { day = 0, allDay = false } = b ?? selection;
  const start = b?.start ?? selection.start ?? 540;
  const end = b?.end ?? selection.end ?? start + STEP;
  let description = b?.description || '',
    notes = b?.notes || '';
  const group = b?.series ? plan.blocks.filter((x) => x.series === b.series) : [];
  const otherDays = new Set(group.filter((x) => x !== b).map((x) => x.day));
  const days = [0, 1, 2, 3, 4, 5, 6];
  dialog(
    b ? 'Edit block' : 'Add block',
    `<label>Block name<input required maxlength="200" pattern=".*\\S.*" placeholder="What are you planning?" id="title" value="${esc(
      b?.title || ''
    )}"></label>
    <div class="row timing">
      <label>Day<select id="day">${days
        .map((d) => `<option value="${d}" ${otherDays.has(d) ? 'disabled' : ''}>${dayLabel(d)}</option>`)
        .join('')}</select></label>
      <label>Start<select id="from">${times()}</select></label>
      <label>End<select id="until">${times(true)}</select></label>
      <label class="inline"><input id="allDay" type="checkbox">All day</label>
    </div>
    <div class="row blockOptions">
      <div id="categoryField">
        <label for="category">Category</label>
        <button id="category" type="button" aria-haspopup="listbox" aria-controls="categoryOptions"></button>
        <div id="categoryOptions" role="listbox" aria-label="Category" hidden></div>
      </div>
      <label class="inline"><input id="done" type="checkbox">Done</label>
    </div>
    <label class="inline"><input type="checkbox" id="repeat">Repeat this week</label>
    <div id="repeatDays" role="group" aria-label="Repeat days" hidden>${days
      .map(
        (d) =>
          `<label><input type="checkbox" value="${d}" aria-label="${dayLabel(d)}"><span>${dayName(d).slice(
            0,
            3
          )}</span></label>`
      )
      .join('')}</div>
    <label class="inline" id="applyRow" hidden><input type="checkbox" id="all">Apply name, time, category and description to all selected days</label>
    <p id="removedDays" role="status" hidden></p>
    <div><h3>Description</h3><div class="box" id="description"></div></div>
    <div id="instance" hidden><h3>Notes for this occurrence</h3><div class="box" id="instanceEditor"></div></div>`,
    b ? 'Save changes' : 'Add block',
    () => {
      const allDay = $('#allDay').checked;
      const fields = {
        title: $('#title').value.trim(),
        allDay,
        start: allDay ? null : +$('#from').value,
        end: allDay ? null : +$('#until').value,
        category: getCategory(),
        description,
      };
      const chosen = +$('#day').value;
      const dates = selectedDays();
      if (!fields.title || (!allDay && fields.start >= fields.end) || !dates.length || otherDays.has(chosen)) return false;
      updateOccurrences(b, group, dates, fields, chosen, notes, $('#done').checked, $('#all').checked);
      persist();
      render();
    },
    b ? '<button type="button" id="delete" class="danger">' + icon('trash') + 'Delete</button>' : '',
    'blockDialog'
  );
  $('#day').value = String(day);
  $('#from').value = String(start);
  $('#until').value = String(end);
  $('#allDay').checked = allDay;
  $('#allDay').onchange = () => {
    $('#from').parentElement.hidden = $('#until').parentElement.hidden = $('#allDay').checked;
  };
  $('#allDay').onchange();
  $('#done').checked = !!b?.done;
  $('#title').focus();
  const getCategory = categoryPicker(b ? b.category : plan.categories.length ? 0 : null);
  editor(
    $('#description'),
    description,
    'Description',
    'Add details, links or a checklist…',
    (v) => (description = v)
  );
  editor($('#instanceEditor'), notes, 'Instance notes', 'Only for this occurrence…', (v) => (notes = v));

  if (b) addMoveButton(() => moveBlock(b));
  const repeat = $('#repeat'),
    inputs = $$('#repeatDays input');
  repeat.checked = otherDays.size > 0;
  let source = day;
  function selectedDays() {
    return repeat.checked ? days.filter((d) => inputs[d].checked) : [source];
  }
  function refreshDays() {
    const dates = selectedDays();
    $('#repeatDays').hidden = !repeat.checked;
    $('#applyRow').hidden = !dates.some((d) => otherDays.has(d));
    if ($('#applyRow').hidden) $('#all').checked = false;
    $('#instance').hidden = !dates.includes(source) || (!repeat.checked && !notes);
    $('#done').disabled = !dates.includes(source);
    if ($('#move')) $('#move').disabled = $('#done').disabled;
    // New blocks always include the day chosen in the Day field.
    for (const d of days) {
      inputs[d].disabled = (!otherDays.size && d === source) || (dates.length === 1 && dates[0] === d);
    }
    const removed = group.filter((x) => !dates.includes(x === b ? source : x.day));
    const warning = $('#removedDays');
    warning.hidden = !removed.length;
    warning.textContent =
      'Saving removes the blocks and occurrence notes for ' +
      removed.map((x) => dayName(x.day)).join(', ') +
      '.';
  }
  for (const d of days) {
    inputs[d].checked = d === day || otherDays.has(d);
    inputs[d].onchange = refreshDays;
  }
  $('#day').onchange = () => {
    inputs[source].checked = false;
    source = +$('#day').value;
    inputs[source].checked = true;
    refreshDays();
  };
  repeat.onchange = () => {
    if (!repeat.checked) inputs[source].checked = true;
    refreshDays();
  };
  refreshDays();

  let length = end - start;
  function limit() {
    const from = +$('#from').value;
    for (const option of $('#until').options) option.disabled = +option.value <= from;
  }
  limit();
  $('#from').onchange = () => {
    $('#until').value = String(Math.min(END, +$('#from').value + length));
    limit();
  };
  $('#until').onchange = () => (length = +$('#until').value - $('#from').value);
  if (b)
    $('#delete').onclick = () => {
      dialog(
        'Delete block?',
        `<p>Remove “${esc(b.title)}” on ${dayLabel(day)}?</p>` +
          (group.length > 1
            ? `<label class="inline"><input type="checkbox" id="seriesDelete">Delete all ${group.length} occurrences</label>`
            : ''),
        'Delete',
        () => {
          const all = $('#seriesDelete')?.checked;
          plan.blocks = plan.blocks.filter((x) => (all ? x.series !== b.series : x !== b));
          if (!all && group.length === 2) group.find((x) => x !== b).series = null;
          persist();
          render();
        }
      );
    };
}

function moveBlock(block, index) {
  const group = block.series ? plan.blocks.filter((b) => b.series === block.series) : [block];
  dialog(
    'Move block',
    '<p>' + esc(block.title) + ' · ' + rangeText(block) + '</p>' + workspace.destination() +
      (group.length > 1 ? `<label class="inline"><input type="checkbox" id="moveSeries">Move all ${group.length} occurrences on their weekdays</label>` : '') +
      '<label>Day<select id="moveDay"></select></label><p id="moveWarning" role="status" hidden></p>',
    'Move block',
    () => {
      const target = workspace.target;
      const all = $('#moveSeries')?.checked;
      const moving = all ? group : [block];
      const categories = [...target.categories];
      const series = all ? uid() : null;
      const copies = moving.map((b) => {
        let category = null;
        if (b.category !== null) {
          const c = plan.categories[b.category];
          category = categories.findIndex((other) => other.name === c.name && other.color.toLowerCase() === c.color.toLowerCase());
          if (category < 0) category = categories.push({ ...c }) - 1;
        }
        const id = target.blocks.some((other) => other.id === b.id) ? uid() : b.id;
        const day = all ? matchingDay(b) : +$('#moveDay').value;
        return { ...b, day, category, id, series };
      });
      if (categories.length > MAX_CATEGORIES) {
        $('#moveWarning').textContent = 'No room for new categories. Free a category in the destination week or choose another week.';
        $('#moveWarning').hidden = false;
        return false;
      }
      target.categories = categories;
      target.blocks.push(...copies);
      plan.blocks = plan.blocks.filter((b) => !moving.includes(b));
      if (!all && group.length === 2) group.find((b) => b !== block).series = null;
      workspace.select(+$('#moveFile').value);
      const moved = copies[moving.indexOf(block)];
      $(`.block[data-id="${moved.id}"]`)?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      notify((all ? 'Series moved · ' : 'Block moved · ') + dayLabel(moved.day));
    }
  );
  function matchingDay(b) {
    return (dateAt(b.day).getUTCDay() - new Date(workspace.target.start).getUTCDay() + 7) % 7;
  }
  function refresh() {
    const days = $('#moveDay');
    days.innerHTML = workspace.target.daily.map((_, i) => {
      const date = dayOf(workspace.target.start, i);
      return `<option value="${i}">${weekdays[date.getUTCDay()]}, ${brief(date)}</option>`;
    }).join('');
    days.value = String(matchingDay(block));
    days.parentElement.hidden = !!$('#moveSeries')?.checked;
    $('#moveWarning').hidden = true;
  }
  if ($('#moveSeries')) $('#moveSeries').onchange = refresh;
  workspace.bindDestination(index, refresh);
}
