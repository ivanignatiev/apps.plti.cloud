let noteDay = -1,
  reporting = false;
function render() {
  $('#weekNumber').innerHTML = 'Week ' + plan.number + icon('down', 17);
  $('#clearBlocks').disabled = !plan.blocks.length;
  $('#range').textContent = weekRange();
  $('#h12').setAttribute('aria-pressed', plan.hour12);
  $('#h24').setAttribute('aria-pressed', !plan.hour12);
  $('#plannerTab').setAttribute('aria-pressed', !reporting);
  $('#reportTab').setAttribute('aria-pressed', reporting);
  $('#planner').hidden = $('#add').hidden = reporting;
  $('#report').hidden = $('#printReport').hidden = !reporting;
  if (reporting) $('#report').innerHTML = reportHTML();
  else {
    calendar();
    breakdown();
    showNote();
  }
}
function breakdown() {
  const categories = [...plan.categories];
  if (plan.blocks.some((b) => b.category === null)) categories.push(uncategorized);
  const segments = [], rows = [];
  for (const c of categories) {
    const items = plan.blocks.filter((b) => categoryAt(b.category) === c);
    const minutes = total(items);
    const days = items.filter((b) => b.allDay).length;
    const value = duration(minutes) + (days ? ' · ' + days + ' all day' : '');
    if (minutes) {
      const label = esc(c.name + ' · ' + value);
      segments.push(
        `<span tabindex="0" role="img" aria-label="${label}" style="background:${c.color};flex:${minutes}"></span>`
      );
    }
    rows.push(
      `<div class="cat"><i style="background:${c.color}"></i><span title="${esc(c.name)}">${esc(c.name)}</span><small>${value}</small></div>`
    );
  }
  $('#totalHours').textContent = duration(total(plan.blocks));
  $('#distribution').innerHTML = `<div class="bar">${segments.join('')}</div>`;
  $('#breakdown').innerHTML = rows.join('') ||
    '<button id="firstCategory">' + icon('plus') + 'Add category</button>';
  if (!rows.length) $('#firstCategory').onclick = editCategories;
}
function showNote() {
  const title = noteDay === -1 ? 'Weekly notes' : dayName(noteDay) + ' notes';
  $('#noteChoice').innerHTML = icon('notes', 20) + title + icon('down', 20);
  $('#noteChoice').title = 'Choose weekly or daily notes';
  const day = noteDay;
  editor(
    $('#noteEditor'),
    day === -1 ? plan.weekly : plan.daily[day],
    title,
    day === -1 ? 'Write a note for the week…' : 'Write a note for ' + dayName(day) + '…',
    (value) => {
      if (day === -1) plan.weekly = value;
      else plan.daily[day] = value;
      persist();
    }
  );
  $$('#days button').forEach((el, d) => el.classList.toggle('selected', d === noteDay));
}
function chooseNote(day) {
  noteDay = day;
  showNote();
  if (innerWidth < 980) $('.notes').scrollIntoView({ behavior: 'smooth' });
  $('#noteEditor .rich').focus({ preventScroll: true });
}
// Partition overlapping intervals into columns within each connected group.
function layout(items) {
  const groups = [];
  for (const block of items) {
    let g = groups.at(-1);
    if (!g || g.end <= block.start) {
      g = { end: 0, ends: [], items: [] };
      groups.push(g);
    }
    let col = g.ends.findIndex((t) => t <= block.start);
    if (col < 0) col = g.ends.length;
    g.ends[col] = block.end;
    g.end = Math.max(g.end, block.end);
    g.items.push({ block, col });
  }
  return groups.flatMap((g) => g.items.map((entry) => ({ ...entry, count: g.ends.length })));
}
const pos = (m) => ((m - FIRST) / (END - FIRST)) * 100 + '%';
const span = (m) => (m / (END - FIRST)) * 100 + '%';
const rangeText = (b) => b.allDay ? 'All day' : time(b.start) + ' – ' + time(b.end);
function compactTime(block) {
  if (!plan.hour12) return rangeText(block);
  const a = time(block.start),
    b = time(block.end);
  const samePeriod = a.slice(-2) === b.slice(-2);
  return ((samePeriod ? a.slice(0, -3) : a) + '–' + b).replaceAll(' ', '').toLowerCase();
}
function blockHTML({ block: b, col, count }) {
  const c = categoryAt(b.category);
  const label = esc(b.title + ', ' + rangeText(b) + ', ' + c.name + ', ' + (b.done ? 'Done' : 'Planned'));
  const classes = ['block'];
  if (b.done) classes.push('done');
  let style = tint(c.color);
  let details = '', grips = '';
  if (!b.allDay) {
    const mins = b.end - b.start;
    if (mins < 45) classes.push('short');
    if (mins === STEP) classes.push('tiny');
    style += `;top:calc(${pos(b.start)} + 2px);height:calc(${span(mins)} - 4px);` +
      `left:calc(${(col / count) * 100}% + 3px);width:calc(${100 / count}% - 6px)`;
    details = `<span>${compactTime(b)}</span>`;
    grips = '<span class="grip" data-edge="start" title="Drag to change start time"></span>' +
      '<span class="grip" data-edge="end" title="Drag to change end time"></span>';
  }
  const action = b.done ? 'planned' : 'done';
  return `<article class="${classes.join(' ')}" style="${style}" data-id="${b.id}">
    <button class="editBlock" title="${label}" aria-label="${label}"><strong>${esc(b.title)}</strong>${details}</button>
    <button class="status" title="Mark ${action}" aria-label="Mark ${esc(b.title)} ${action}">${b.done ? icon('check', 12) : ''}</button>
    ${b.series ? icon('repeat', 13) : ''}${grips}</article>`;
}
function calendar() {
  const today = iso(localToday());
  let days = '<div class="clock">' + icon('clock', 18) + '</div>',
    hourLabels = '';
  for (let m = FIRST; m <= END; m += 30) {
    if (m === FIRST || m % 60 === 0) hourLabels += `<span style="top:` + pos(m) + `">` + time(m) + '</span>';
  }
  let allDay = '<div class="allDayLabel">All day</div>';
  let body = '<div class="times">' + hourLabels + '</div>';
  for (let d = 0; d < 7; d++) {
    const date = dateAt(d);
    days +=
      `<button class="` +
      (iso(date) === today ? 'today' : '') +
      `" title="Open ` +
      dayName(d) +
      ` notes">` +
      dayName(d).slice(0, 3) +
      '<b>' +
      date.getUTCDate() +
      '</b></button>';
    const items = dayBlocks(d);
    const fullDays = items.filter((b) => b.allDay);
    const addLabel = 'Add all-day block on ' + dayName(d);
    allDay += `<div class="allDayCell" data-day="${d}">
      ${fullDays.map((block) => blockHTML({ block })).join('')}
      <button class="addAllDay" aria-label="${addLabel}" title="${addLabel}">${icon('plus', 15)}</button>
    </div>`;
    body +=
      `<div class="column ` +
      ([0, 6].includes(date.getUTCDay()) ? 'weekend' : '') +
      `" data-day="` +
      d +
      `" aria-label="` +
      dayName(d) +
      `">` +
      layout(items.filter((b) => !b.allDay)).map(blockHTML).join('') +
      '</div>';
  }
  $('#days').innerHTML = days;
  $('#allDayRow').innerHTML = allDay;
  $$('.addAllDay').forEach((btn, day) => {
    btn.onclick = () => editBlock(null, { day, allDay: true });
  });
  $('#schedule').innerHTML = body;
  $$('#days button').forEach((btn, day) => {
    btn.classList.toggle('selected', day === noteDay);
    btn.onclick = () => chooseNote(day);
  });
  const byId = new Map(plan.blocks.map((b) => [b.id, b]));
  $$('.block').forEach((el) => {
    const b = byId.get(el.dataset.id);
    const button = el.querySelector('.editBlock');
    button.onclick = () => editBlock(b);
    button.onpointerdown = (e) => beginMove(e, b, el);
    el.querySelector('.status').onclick = () => {
      b.done = !b.done;
      persist();
      calendar();
    };
  });
  $$('.column').forEach(enableSelection);
}
function verticalScroll(box, y) {
  const top = $('.calendarHead').getBoundingClientRect().bottom;
  return y > box.getBoundingClientRect().bottom - 24 ? 10 : y < top + 16 ? -10 : 0;
}
// Keep the original card in place until the drop. Capture on the calendar only
// after the drag threshold so a normal click still reaches the edit button.
function beginMove(e, block, card) {
  if (e.button !== 0 || !e.isPrimary || e.pointerType === 'touch') return;
  const box = $('.calendar');
  const cells = $$(block.allDay ? '.allDayCell' : '.column');
  const source = cells[block.day];
  const initialScroll = box.scrollTop;
  const occupied = new Set(plan.blocks
    .filter((b) => block.series && b.series === block.series && b !== block)
    .map((b) => b.day));
  const ghost = document.createElement('div');
  ghost.className = 'ghost resizePreview';
  ghost.style.cssText = tint(categoryAt(block.category).color);
  const label = document.createElement('span');
  ghost.append(label);
  let frame = 0, pointer = e, day, start, end, tab;

  function preview() {
    const { clientX: x, clientY: y } = pointer;
    tab?.classList.remove('fileDrop');
    tab = workspace.dropTarget(document.elementFromPoint?.(x, y));
    tab?.classList.add('fileDrop');
    const rect = box.getBoundingClientRect();
    const head = $('.calendarHead').getBoundingClientRect();
    day = cells.findIndex((cell) => {
      const r = cell.getBoundingClientRect();
      return x >= r.left && x < r.right;
    });
    const outside = x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom;
    if (outside || day < 0 || occupied.has(day)) {
      day = -1;
      ghost.remove();
      box.classList.toggle('invalidDrop', !tab);
      return;
    }
    box.classList.remove('invalidDrop');
    if (block.allDay) {
      label.textContent = block.title;
    } else {
      const dy = y - e.clientY + box.scrollTop - initialScroll;
      const delta = Math.round(dy / source.getBoundingClientRect().height * (END - FIRST) / STEP) * STEP;
      const length = block.end - block.start;
      start = Math.max(FIRST, Math.min(END - length, block.start + delta));
      end = start + length;
      ghost.style.top = pos(start);
      ghost.style.height = span(length);
      label.textContent = rangeText({ start, end });
      // Keep the time visible when dragging a long block by its lower half.
      label.style.top = Math.max(0, head.bottom - rect.top) + 'px';
    }
    if (ghost.parentElement !== cells[day]) cells[day].append(ghost);
  }
  function scroll() {
    const { clientX: x, clientY: y } = pointer;
    const r = box.getBoundingClientRect();
    const oldLeft = box.scrollLeft, oldTop = box.scrollTop;
    if (x >= r.left && x < r.right && y >= r.top && y < r.bottom) {
      box.scrollLeft += x > r.right - 24 ? 10 : x < r.left + 24 ? -10 : 0;
      if (!block.allDay) box.scrollTop += verticalScroll(box, y);
    }
    if (oldLeft !== box.scrollLeft || oldTop !== box.scrollTop) preview();
    frame = requestAnimationFrame(scroll);
  }
  function move(ev) {
    if (ev.pointerId !== e.pointerId) return;
    pointer = ev;
    if (!frame) {
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 5) return;
      box.setPointerCapture(e.pointerId);
      card.classList.add('resizing');
      box.classList.add('moving');
      frame = requestAnimationFrame(scroll);
    }
    preview();
  }
  function release(ev) {
    if (ev.pointerId !== e.pointerId) return;
    if (frame) {
      pointer = ev;
      preview();
    }
    cleanup();
    if (frame && tab) return moveBlock(block, +tab.dataset.file);
    if (!frame || day < 0) return;
    block.day = day;
    if (!block.allDay) Object.assign(block, { start, end });
    persist();
    calendar();
  }
  function cancelKey(ev) {
    if (ev.key === 'Escape') cleanup();
  }
  function cleanup() {
    cancelAnimationFrame(frame);
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', release);
    document.removeEventListener('pointercancel', cleanup);
    document.removeEventListener('keydown', cancelKey);
    window.removeEventListener('blur', cleanup);
    box.removeEventListener('lostpointercapture', cleanup);
    ghost.remove();
    tab?.classList.remove('fileDrop');
    card.classList.remove('resizing');
    box.classList.remove('moving', 'invalidDrop');
    if (box.hasPointerCapture?.(e.pointerId)) box.releasePointerCapture(e.pointerId);
  }
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', cleanup);
  document.addEventListener('keydown', cancelKey);
  window.addEventListener('blur', cleanup);
  box.addEventListener('lostpointercapture', cleanup);
}
function enableSelection(column) {
  function minute(y) {
    const rect = column.getBoundingClientRect();
    return FIRST + ((y - rect.top) / rect.height) * (END - FIRST);
  }
  function slot(y) {
    return Math.max(FIRST, Math.min(END - STEP, Math.floor(minute(y) / STEP) * STEP));
  }
  const hint = document.createElement('span');
  hint.className = 'slotHint';
  column.prepend(hint);
  column.addEventListener('pointermove', (e) => {
    if (e.buttons || e.pointerType === 'touch' || e.target !== column) {
      hint.hidden = true;
      return;
    }
    const m = slot(e.clientY);
    hint.style.top = pos(m);
    hint.textContent = '+ ' + time(m);
    hint.hidden = false;
  });
  hint.hidden = true;
  column.onpointerleave = () => (hint.hidden = true);
  column.onpointerdown = (e) => {
    const edge = e.target.dataset.edge;
    if (e.button !== 0 || !e.isPrimary || (e.target !== column && !edge)) return;
    hint.hidden = true;
    const card = e.target.closest('.block');
    const block = card && plan.blocks.find((x) => x.id === card.dataset.id);
    const anchor = slot(e.clientY),
      origin = minute(e.clientY);
    let start = block ? block.start : anchor,
      end = block ? block.end : start + STEP;
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    const box = $('.calendar');
    if (block) {
      e.preventDefault();
      card.classList.add('resizing');
      box.classList.add('resizeActive');
      ghost.classList.add('resizePreview');
      ghost.style.cssText = tint(categoryAt(block.category).color);
    }
    const label = document.createElement('span');
    ghost.append(label);
    function paint() {
      ghost.style.top = pos(start);
      ghost.style.height = span(end - start);
      label.textContent = time(start) + ' – ' + time(end);
      // Keep the new boundary visible even when the opposite edge has scrolled out of view.
      if (edge === 'end') ghost.classList.add('atEnd');
    }
    column.append(ghost);
    paint();
    column.setPointerCapture(e.pointerId);
    let frame = 0,
      pointerY = e.clientY;
    function move() {
      if (block) {
        const delta = Math.round((minute(pointerY) - origin) / STEP) * STEP;
        if (edge === 'start') start = Math.max(FIRST, Math.min(end - STEP, block.start + delta));
        else end = Math.min(END, Math.max(start + STEP, block.end + delta));
      } else {
        const current = slot(pointerY > e.clientY ? pointerY - 1 : pointerY);
        start = Math.min(anchor, current);
        end = Math.max(anchor, current) + STEP;
      }
      paint();
    }
    function scroll() {
      const delta = verticalScroll(box, pointerY);
      if (delta) {
        box.scrollTop += delta;
        move();
      }
      frame = requestAnimationFrame(scroll);
    }
    column.onpointermove = (ev) => {
      if ((!block && e.pointerType === 'touch') || (Math.abs(ev.clientY - e.clientY) < 4 && !frame)) return;
      pointerY = ev.clientY;
      if (!frame) scroll();
      move();
    };
    function cancelKey(ev) {
      if (ev.key === 'Escape') cleanup();
    }
    function cleanup() {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', cancelKey);
      ghost.remove();
      card?.classList.remove('resizing');
      box.classList.remove('resizeActive');
      column.onpointermove = column.onpointerup = column.onpointercancel = column.onlostpointercapture = null;
      if (column.hasPointerCapture?.(e.pointerId)) column.releasePointerCapture(e.pointerId);
    }
    document.addEventListener('keydown', cancelKey);
    column.onpointercancel = column.onlostpointercapture = cleanup;
    column.onpointerup = () => {
      cleanup();
      if (!block) return editBlock(null, { day: +column.dataset.day, start, end });
      if (!frame) return editBlock(block);
      if (start === block.start && end === block.end) return;
      Object.assign(block, { start, end });
      persist();
      calendar();
      breakdown();
    };
  };
}
function reportHTML(single = null) {
  const days = single === null ? [0, 1, 2, 3, 4, 5, 6] : [single];
  const blocks = single === null ? plan.blocks : dayBlocks(single);
  const dayCount = blocks.filter((b) => b.allDay).length;
  let html =
    `<div class="summary panel"><h2>` +
    (single === null ? 'Weekly report' : dayLabel(single) + ', ' + dateAt(single).getUTCFullYear()) +
    `</h2><span>` +
    duration(total(blocks)) +
    ' scheduled</span>' +
    (dayCount ? `<span>${dayCount} all-day block${dayCount === 1 ? '' : 's'}</span>` : '') +
    '<span>' +
    blocks.filter((b) => b.done).length +
    ' of ' +
    blocks.length +
    ' done</span></div>';
  function note(label, body) {
    return (
      `<div class="reportNote"><h3>` +
      label +
      `</h3><div class="rich">` +
      (body || '<em>No notes</em>') +
      '</div></div>'
    );
  }
  if (single === null) html += '<section class="panel">' + note('Weekly notes', plan.weekly) + '</section>';
  for (const day of days) {
    const items = dayBlocks(day);
    html += '<section class="panel dayReport">' + (single === null ? '<h2>' + dayLabel(day) + '</h2>' : '');
    if (!items.length) html += '<p>No blocks planned</p>';
    for (const b of items) {
      const c = categoryAt(b.category);
      html +=
        `<article style="` +
        tint(c.color) +
        `"><div class="info"><b>` +
        rangeText(b) +
        `</b><span>` +
        esc(c.name) +
        `</span><strong>` +
        (b.done ? '✓ Done' : 'Planned') +
        `</strong></div><h3>` +
        esc(b.title) +
        `</h3><div class="rich">` +
        b.description +
        '</div>' +
        (b.notes ? note('Instance notes', b.notes) : '') +
        '</article>';
    }
    html += note('Daily notes', plan.daily[day]) + '</section>';
  }
  return html;
}
function weekHeading() {
  return `<h1>Week ${plan.number} · ${weekRange()}</h1>`;
}
function weeklyReportHTML() {
  return weekHeading() + reportHTML();
}
function weekOverviewHTML(from, until, compact) {
  // Share quarter-hour rows across all days. Outside the focus range, keep
  // only times where an event starts, so empty hours take no space.
  const starts = new Set();
  for (let m = from; m < until; m += STEP) starts.add(m);
  for (const b of plan.blocks) if (!b.allDay) starts.add(b.start);
  const rows = [...starts].sort((a, b) => a - b);
  if (plan.blocks.some((b) => b.allDay)) rows.unshift(null);
  const headings = plan.daily.map((_, day) =>
    `<th>${dayName(day)}<span>${brief(dateAt(day))}</span></th>`
  );
  const columns = plan.daily.map((_, day) => {
    const groups = new Map();
    for (const b of dayBlocks(day)) {
      if (!groups.has(b.start)) groups.set(b.start, []);
      groups.get(b.start).push(b);
    }
    const cells = [];
    for (let i = 0; i < rows.length; i++) {
      const blocks = groups.get(rows[i]);
      if (!blocks) {
        cells[i] = '<td></td>';
        continue;
      }
      // Stack simultaneous starts. Stop the cell at the next event in
      // this column so even overlapping blocks start on the right row.
      let end = 0;
      const single = blocks.length === 1;
      const cellStyle = single ? `style="${tint(categoryAt(blocks[0].category).color)}"` : '';
      const events = blocks.map((b) => {
        const short = compact.has(b.id);
        const c = categoryAt(b.category);
        const style = single ? '' : `style="${tint(c.color)}"`;
        if (!b.allDay) end = Math.max(end, short ? Math.min(b.end, b.start + 30) : b.end);
        const hours = b.allDay ? '' : `<b>${compactTime(b)}</b> `;
        return `<article class="${short ? 'compact' : ''}" ${style}>
          ${hours}${short ? '' : `<span>${esc(c.name)}</span> `}<strong>${b.done ? '✓' : '□'} ${esc(b.title)}</strong>
        </article>`;
      });
      let next = i + 1;
      while (next < rows.length && rows[next] < end && !groups.has(rows[next])) next++;
      cells[i] = `<td rowspan="${next - i}" ${cellStyle}>${events.join('')}</td>`;
      i = next - 1;
    }
    return cells;
  });
  const body = rows.map((m, i) => {
    const focus = m !== null && m >= from && m < until;
    const label = m === null ? 'All day' : !focus || m === from || m % 60 === 0 ? time(m) : '';
    const cells = columns.map((col) => col[i] || '').join('');
    return `<tr class="${focus ? 'focus' : 'outside'}${label ? ' ruled' : ''}">
      <th>${label}</th>${cells}</tr>`;
  });
  // Give the focus range a minimum share of the sheet. The table shares
  // remaining space between rows after accounting for their contents.
  const slot = Math.min(6, 64 * STEP / (until - from));
  return `<div class="weekOverview" style="--slot:${slot}mm">
    <div class="weekHeading">${weekHeading()}<span>${time(from)} – ${time(until)}</span></div>
    <table><thead><tr><th>Time</th>${headings.join('')}</tr></thead>
    <tbody>${body.join('')}</tbody></table></div>`;
}
function daySheetsHTML(days) {
  let html = '';
  for (let i = 0; i < days.length; i += 2) {
    const right = i + 1 < days.length ? reportHTML(days[i + 1]) : '';
    html += `<div class="daySheet"><div>${reportHTML(days[i])}</div><div>${right}</div></div>`;
  }
  return html;
}
function printPlan(html) {
  $('#paper').innerHTML = html;
  window.print();
}
