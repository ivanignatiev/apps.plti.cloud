const dialog = $('#dialog'), popup = $('#popup');
let meeting, lastTick = null, timerId, lastRefresh, toastTimer;
const current = () => meeting.agenda[meeting.current];
const titleOf = m => plain(m.title) || 'Untitled meeting';
const running = () => lastTick !== null;
const dateText = () => new Date(meeting.date+'T12:00').toLocaleDateString('en-US',
  {month:'short',day:'numeric',year:'numeric'});
function scheduleText() {
  const {start, duration} = meeting;
  if (!start) return duration + ' min';
  const end = minutesOf(start) + duration;
  return start + ' – ' + hm(end) + (end >= 1440 ? ' (+1 day)' : '');
}
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').hidden = true, 3800);
}
function openDialog(title, body, label, action, danger=false) {
  closePopup();
  dialog.innerHTML = `<form><div class="line"><h2 id="dialogTitle">${esc(title)}</h2>
    <div class="spacer"></div><button type="button" class="icon" aria-label="Close">${icon('close')}</button></div>
    ${body}<footer>${action ? '<button type="button" class="outline">Cancel</button>' : ''}
    <button class="${danger ? 'danger' : 'primary'}">${esc(label)}</button></footer></form>`;
  for (const b of $$('[type=button]',dialog)) b.onclick = () => dialog.close();
  $('form',dialog).onsubmit = e => {
    e.preventDefault();
    if (action?.() !== false) dialog.close();
  };
  dialog.showModal();
}
function confirmAction(title,message,label,action) {
  openDialog(title,`<p>${esc(message)}</p>`,label,action,true);
}
let opener;
function closePopup() {
  popup.hidden = true;
  opener?.setAttribute('aria-expanded','false');
  opener = null;
}
function showPopup(button,html) {
  if (opener === button) { closePopup(); return false }
  closePopup();
  opener = button;
  button.setAttribute('aria-expanded','true');
  popup.innerHTML = html;
  popup.hidden = false;
  placePopup();
  return true;
}
function placePopup() {
  if (!opener) return;
  const r = opener.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) { closePopup(); return }
  popup.style.left = Math.max(6, Math.min(innerWidth-popup.offsetWidth-6,r.right-popup.offsetWidth))+'px';
  const top = r.bottom+6+popup.offsetHeight <= innerHeight ? r.bottom+6 : r.top-popup.offsetHeight-6;
  popup.style.top = Math.max(6,top)+'px';
}
function menu(button,actions) {
  const html = actions.map((a,i) => a ? `<button data-index="${i}" class="${a[0]==='trash'?'red':''}" ${a[3]?'disabled':''}>${icon(a[0],17)}${a[1]}</button>` : '<hr>').join('');
  if (!showPopup(button,html)) return;
  for (const b of $$('button',popup)) b.onclick = () => { closePopup(); actions[+b.dataset.index][2]() };
  $('button:not(:disabled)',popup)?.focus({preventScroll:true});
}
document.addEventListener('pointerdown', e => {
  if (!popup.contains(e.target) && !opener?.contains(e.target)) closePopup();
});
window.addEventListener('resize',closePopup);
window.addEventListener('scroll',placePopup);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !dialog.open) {
    if (opener) { opener.focus(); closePopup() }
    else if ($('#minutes').classList.contains('expanded')) toggleExpanded();
  }
});
const workspace = createWorkspace('plti.meeting.v1', parseMeeting, titleOf, m => {
  const paused = running();
  tick();
  setRunning(false);
  meeting = m;
  render();
  showReport(false);
  persist();
  if (paused) toast('Previous meeting paused');
}, confirmClose);

function renderSchedule() {
  $('#dateBtn').innerHTML = icon('calendar',17)+dateText()+icon('down',15);
  $('#durationBtn').innerHTML = icon('clock',17)+scheduleText()+icon('down',15);
}
$('#dateBtn').onclick = () => {
  const button = $('#dateBtn');
  if (!showPopup(button,`<div id="calendar" role="dialog" aria-label="Meeting date">
    <div class="line">
      <button class="icon" aria-label="Previous month" id="prevMonth">${icon('down')}</button>
      <strong aria-live="polite"></strong>
      <button class="icon" aria-label="Next month" id="nextMonth">${icon('down')}</button>
    </div>
    <div class="weekdays" aria-hidden="true">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(day=>`<span>${day}</span>`).join('')}</div>
    <div id="days"></div>
    <button id="today">Today</button>
  </div>`)) return;
  // Use UTC throughout the grid so time zone offsets never change the selected day.
  const cursor = new Date(meeting.date);
  const today = localDate();
  function choose(date) {
    meeting.date = date;
    closePopup(); renderSchedule(); persist();
    button.focus({preventScroll:true});
  }
  function draw(focusDay) {
    const first = new Date(cursor);
    first.setUTCDate(1);
    const offset = (first.getUTCDay()+6)%7;
    const month = first.getUTCMonth();
    $('#calendar strong').textContent = first.toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
    $('#prevMonth').disabled = first.toISOString().startsWith('0001-01');
    $('#nextMonth').disabled = first.toISOString().startsWith('9999-12');
    const days = [];
    for (const d = new Date(first); d.getUTCMonth()===month; d.setUTCDate(d.getUTCDate()+1)) {
      const date = d.toISOString().slice(0,10);
      days.push(`<button data-date="${date}" aria-label="${date}" tabindex="${+d===+cursor?0:-1}"
        aria-pressed="${date===meeting.date}" ${date===today?'aria-current="date"':''}>${d.getUTCDate()}</button>`);
    }
    $('#days').innerHTML = days.join('');
    $('#days button').style.gridColumnStart = offset+1;
    placePopup();
    if (focusDay) $('#days [tabindex="0"]').focus({preventScroll:true});
  }
  function changeMonth(delta) {
    cursor.setUTCMonth(cursor.getUTCMonth()+delta,1);
    draw(false);
  }
  $('#prevMonth').onclick = () => changeMonth(-1);
  $('#nextMonth').onclick = () => changeMonth(1);
  $('#today').onclick = () => choose(today);
  $('#days').onclick = e => { if (e.target.dataset.date) choose(e.target.dataset.date) };
  $('#days').onkeydown = e => {
    const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    if (!delta) return;
    e.preventDefault();
    const date = new Date(e.target.dataset.date);
    date.setUTCDate(date.getUTCDate()+delta);
    if (date.getUTCFullYear()<1 || date.getUTCFullYear()>9999) return;
    cursor.setTime(+date);
    draw(true);
  };
  draw(true);
};
$('#durationBtn').onclick = e => {
  const {start,duration} = meeting;
  if (!showPopup(e.currentTarget,`<form>
    <label>Set meeting time<select id="mode"><option value="times">Start and end times</option><option value="duration">Total duration</option></select></label>
    <div id="times" class="line">
      <label>Start<input id="from" type="time" required value="${start || '10:00'}"></label>
      <label>End<input id="until" type="time" required value="${hm(minutesOf(start || '10:00')+duration)}"></label>
    </div>
    <label id="length">Duration in minutes<input id="duration" type="number" min="1" max="1440" required value="${duration}"></label>
    <div class="line"><small id="span"></small><div class="spacer"></div><button class="primary">Apply</button></div>
    </form>`)) return;
  const mode = $('#mode'), from = $('#from'), until = $('#until'), length = $('#duration');
  mode.value = start ? 'times' : 'duration';
  function calculate() {
    const diff = minutesOf(until.value) - minutesOf(from.value);
    return diff <= 0 ? diff+1440 : diff;
  }
  function update() {
    const timed = mode.value === 'times';
    $('#times').hidden = from.disabled = until.disabled = !timed;
    $('#length').hidden = length.disabled = timed;
    $('#span').textContent = timed && from.value && until.value ?
      calculate()+' min'+(until.value <= from.value ? ' · next day' : '') : '';
  }
  update();
  $('form',popup).oninput = update;
  $('form',popup).onsubmit = e => {
    e.preventDefault();
    meeting.start = mode.value === 'times' ? from.value : null;
    meeting.duration = meeting.start ? calculate() : +length.value;
    closePopup(); renderSchedule(); refreshTime(); persist();
  };
};

// Measure wall time between samples. A throttled tab catches up on the next sample.
function setRunning(active) {
  clearInterval(timerId);
  lastTick = active ? Date.now() : null;
  if (active) {
    lastRefresh = lastTick;
    timerId = setInterval(refreshTimer, 200);
  }
}
function tick() {
  if (!running()) return;
  const now = Date.now();
  current().elapsed += Math.max(0,now-lastTick);
  lastTick = now;
}
function transition(action) {
  tick();
  action();
  if (!current()) setRunning(false);
  renderAgenda();
  persist();
}
function advance() {
  transition(() => {
    current().covered = true;
    meeting.current = nextOpen(meeting,meeting.current+1);
  });
}
function selectItem(i) {
  transition(() => {
    meeting.current = i;
    current().covered = false;
  });
}
function resetTimers() {
  confirmAction('Reset timers?', 'All elapsed times and covered statuses will be reset. Your agenda, targets and minutes will stay in place.', 'Reset timers', () => {
    transition(() => {
      setRunning(false);
      meeting.removedTime = 0;
      for (const a of meeting.agenda) { a.covered=false; a.elapsed=0 }
      meeting.current = meeting.agenda.length ? 0 : -1;
    });
  });
}
function clearAgenda() {
  confirmAction('Clear agenda?', 'This removes every agenda item and resets all timers. Meeting minutes will stay in place.', 'Clear agenda', () => {
    transition(() => { meeting.agenda=[]; meeting.current=-1; meeting.removedTime=0 });
  });
}
function clearMinutes() {
  confirmAction('Clear meeting minutes?', 'This removes notes from all five sections. The agenda and timers will stay in place.', 'Clear minutes', () => {
    meeting.minutes = emptyNotes(); renderMinutes(); persist();
  });
}
$('#fit').onclick = () => {
  const targets = fitTargets(meeting);
  const changes = targets.map((n,i) => {
    const item = meeting.agenda[i];
    if (item.target === n) return '';
    return `<li>${esc(plain(item.title)||'Untitled item')} <b>${item.target} → ${n} min</b></li>`;
  }).join('');
  openDialog('Fit agenda to time?', `<p>Adjust targets to fill ${meeting.duration} minutes. Every item gets at least one minute.</p><ul class="changes">${changes}</ul>`,
    'Apply targets', () => transition(() => meeting.agenda.forEach((a,i) => a.target = targets[i])));
};
$('#start').onclick = () => {
  if (!current()) { addItem(); return }
  tick();
  setRunning(!running());
  updateFocus(); refreshTime(); persist();
};
$('#next').onclick = advance;
$('#reset').onclick = resetTimers;

function updateFocus() {
  const a = current(), finished = !a && meeting.agenda.length;
  const active = running();
  $('#timer').classList.toggle('running',active);
  $('#stage').textContent = finished ? 'Meeting complete' : a ? 'Current item' : 'Agenda';
  const index = numbers(meeting.agenda)[meeting.current];
  $('#topic').textContent = a ? index+(a.depth ? ' ' : '. ')+(plain(a.title)||'Untitled item') :
    finished ? 'All items covered' : 'Add your first item';
  $('#topic').title = $('#topic').textContent;
  $('#start').innerHTML = !a ? icon('plus')+'Add item' : active ? icon('pause',15)+'Pause' :
    icon('play',15)+(totalElapsed(meeting) ? 'Resume' : 'Start meeting');
  $('#start').hidden = !!finished;
  if (a) {
    const status = $('.current .status');
    status.title = active ? 'Pause' : 'Start or resume';
    status.setAttribute('aria-label',status.title+' item '+index);
    status.innerHTML = icon(active?'pause':'play',11);
  }
  const last = a && meeting.agenda.every(b => b===a || b.covered);
  $('#next').hidden = !a;
  $('#next').innerHTML = last ? icon('check',16)+'Finish meeting' : icon('skip',15)+'Next item';
  $('#next').title = last ? 'Mark this item covered and stop timing' : 'Mark covered and move to the next open item';
  $('#reset').hidden = !meeting.agenda.length;
  $('#reset').innerHTML = icon('reset',18)+(finished ? ' Reset timers' : '');
  $('#reset').className = finished ? 'outline' : 'icon';
}
function displayClock(id, name, target, elapsed) {
  const box = $(id);
  const left = target*MINUTE - elapsed;
  const state = target ? urgency(left,target) : '';
  box.dataset.state = state;
  $('.clockLabel span',box).textContent = name+(left<0 ? ' overtime' : ' remaining');
  const digits = $('.digits',box);
  digits.textContent = target ? clockText(left,left>0) : '–:––';
  digits.classList.toggle('long',digits.textContent.length > 6);
  $('.track div',box).style.width = target ? Math.max(0, left/(target*MINUTE)*100)+'%' : '0';
  return state;
}
function refreshTime() {
  const a = current();
  const state = displayClock('#itemClock','Item',a?.target||0,a?.elapsed||0);
  displayClock('#meetingClock','Meeting',meeting.duration,totalElapsed(meeting));
  $('#agenda').dataset.state = $('#timer').dataset.state = state;
  if (a) {
    const row = $('.row.current');
    $('.used',row).textContent = clockText(a.elapsed);
    $('.used',row).classList.toggle('red',a.elapsed > a.target*MINUTE);
  }
  const plan = planned(meeting), diff = plan - meeting.duration;
  const budget = $('#budget');
  const summary = plan+' / '+meeting.duration+' min planned';
  budget.className = diff > 0 ? 'red' : diff < 0 ? 'amber' : 'green';
  budget.title = diff ? Math.abs(diff)+' min '+(diff>0 ? 'over target' : 'unallocated') : 'Agenda matches meeting duration';
  if (budget.textContent !== summary) budget.innerHTML = icon(diff ? 'warning' : 'good',16)+summary;
  const forecast = $('#projection');
  const gap = projected(meeting) - meeting.duration*MINUTE;
  const started = totalElapsed(meeting)>0 || meeting.agenda.some(a => a.covered);
  forecast.hidden = !meeting.agenda.length || (!diff && Math.abs(gap)<1000 && !!a);
  if (!forecast.hidden) {
    forecast.className = gap>0 ? 'red' : gap<0 ? 'amber' : 'green';
    $('#fit').hidden = started || running() || meeting.agenda.length > meeting.duration;
    $('span',forecast).textContent = !started ? budget.title : (a ? 'Projected finish' : 'Finished') +
      (Math.abs(gap)<1000 ? ' on time' : ' '+clockText(Math.abs(gap))+(gap>0 ? ' late' : ' early'));
  }
}
function refreshTimer() {
  tick();
  refreshTime();
  if (Date.now()-lastRefresh >= 1000) {
    lastRefresh = Date.now();
    checkpointTimer();
    if (!$('#report').hidden) renderReport();
  }
}
document.addEventListener('visibilitychange', () => { tick(); refreshTime(); persist() });

function renderAgenda() {
  const {agenda,current:index} = meeting;
  const labels = numbers(agenda);
  $('#count').textContent = agenda.length;
  $('#rows').innerHTML = agenda.map((a,i) => {
    const isCurrent = i===index;
    const label = labels[i];
    const action = isCurrent ? 'Start or resume' : a.covered ? 'Reopen' : 'Make current';
    return `<div class="row item ${isCurrent?'current':a.covered?'covered':''}" data-i="${i}">
      <div class="name">
        <span draggable="true" class="grip" title="Drag to reorder">${icon('grip',16)}</span>
        <button class="status" title="${action}" aria-label="${action} ${label}">${isCurrent?icon('play',11):a.covered?icon('check',14):''}</button>
        <span class="number" style="--level:${a.depth}">${label}</span>
        <div class="rich itemTitle" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Topic ${label}" data-placeholder="Untitled item">${a.title}</div>
      </div>
      <label class="target"><input type="number" aria-label="Target minutes ${label}" min="1" max="1440" required style="width:${String(a.target).length+.3}ch" value="${a.target}"> min</label>
      <span class="used ${a.elapsed > a.target*MINUTE?'red':''}">${clockText(a.elapsed)}</span>
      <button class="icon options" title="Item options" aria-label="Options for ${label}" aria-haspopup="true">${icon('dots',17)}</button>
    </div>`;
  }).join('') || '<p class="empty">No items yet</p>';
  positionTools();
  updateFocus(); refreshTime();
}
function addItem(i=-1, child=false, title='') {
  const items = meeting.agenda;
  const to = i < 0 ? items.length : child ? i+1 : branchEnd(items,i);
  transition(() => {
    const active = current();
    items.splice(to,0,topic(title,5, i<0 ? 0 : items[i].depth+Number(child)));
    meeting.current = active ? items.indexOf(active) : to;
  });
  focusRow(to,true);
}
function focusRow(i, start=false) {
  const field = $(`[data-i="${i}"] .rich`);
  if (!field) return;
  focusText(field,false,start);
  field.scrollIntoView({block:'nearest'});
  if (field.getBoundingClientRect().top < $('#timer').getBoundingClientRect().bottom+48)
    field.scrollIntoView({block:'center'});
}
function removeItem(i) {
  const items = meeting.agenda, end = branchEnd(items,i);
  const remove = () => {
    transition(() => {
      const active = current();
      const cut = items.splice(i,end-i);
      for (const a of cut) meeting.removedTime += a.elapsed;
      meeting.current = items.includes(active) ? items.indexOf(active) : nextOpen(meeting,i);
    });
  };
  if (end===i+1 && !items[i].elapsed && !plain(items[i].title) && !(running() && i===meeting.current)) remove();
  else confirmAction('Delete item?', 'This removes the item and its subitems. Any time already spent still counts toward the meeting.', 'Delete', remove);
}
function changeDepth(i,delta) {
  if (!indent(meeting.agenda,i,delta)) return;
  renderAgenda(); persist(); focusRow(i);
}
function itemMenu(button,i) {
  const items = meeting.agenda;
  const a = items[i], end = branchEnd(items,i);
  let prev = i-1;
  while (prev>=0 && items[prev].depth>a.depth) prev--;
  menu(button, [
    i===meeting.current ? ['check','Mark covered',advance] : ['play',a.covered?'Reopen item':'Make current',()=>selectItem(i)],
    ...(i!==meeting.current && !a.covered ? [['check','Mark covered',()=>transition(()=>{a.covered=true})]] : []),
    null, ['plus','Add item below',()=>addItem(i)],['indent','Add subitem',()=>addItem(i,true)],
    ['indent','Indent',()=>changeDepth(i,1),!canIndent(items,i,1)],
    ['outdent','Outdent',()=>changeDepth(i,-1),!a.depth],
    ['up','Move up',()=>transition(()=>moveBranch(meeting,i,prev,false)),items[prev]?.depth!==a.depth],
    ['lower','Move down',()=>transition(()=>moveBranch(meeting,i,end,true)),items[end]?.depth!==a.depth],
    null,['trash','Delete item',()=>removeItem(i)]
  ]);
}
$('#agendaMenu').onclick = e => menu(e.currentTarget, [
  ['plus','Add item',()=>addItem()],['reset','Reset timers',resetTimers],
  ['trash','Clear agenda',clearAgenda]
]);
$('#add').onclick = () => addItem();
const rows = $('#rows');
rows.onclick = e => {
  const row = e.target.closest('.item');
  if (!row) return;
  const i = +row.dataset.i;
  if (e.target.closest('.status')) i===meeting.current ? $('#start').click() : selectItem(i);
  if (e.target.closest('.options')) itemMenu($('.options',row),i);
  if (e.target.matches('input')) e.target.select();
};
rows.onchange = e => {
  if (!e.target.matches('input')) return;
  const item = meeting.agenda[+e.target.closest('.item').dataset.i];
  if (!e.target.checkValidity()) { e.target.value=item.target; toast('Enter a whole number from 1 to 1440 minutes'); return }
  item.target = +e.target.value;
  e.target.value = item.target;
  e.target.style.width = (String(item.target).length + .3) + 'ch';
  $('.used',e.target.closest('.item')).classList.toggle('red',item.elapsed>item.target*MINUTE);
  refreshTime(); persist();
};
function splitItem(field,i) {
  const sel = getSelection();
  let title = '';
  if (sel.rangeCount && field.contains(sel.getRangeAt(0).commonAncestorContainer)) {
    const r = sel.getRangeAt(0);
    r.deleteContents();
    r.setEnd(field,field.childNodes.length);
    const rest = document.createElement('div');
    rest.append(r.extractContents());
    title = clean(rest.innerHTML);
    meeting.agenda[i].title = clean(field.innerHTML);
  }
  addItem(i,false,title);
}
rows.onkeydown = e => {
  if (e.isComposing) return;
  if (e.target.matches('input') && e.key === 'Enter') { e.target.blur(); return }
  if (!e.target.matches('.itemTitle')) return;
  const i = +e.target.closest('.item').dataset.i;
  if (e.key === 'Enter') {
    e.preventDefault();
    if (e.shiftKey) document.execCommand('insertLineBreak');
    else splitItem(e.target,i);
  } else if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault(); changeDepth(i,e.shiftKey?-1:1);
  } else if (e.key === 'Backspace' && !plain(e.target.innerHTML) && branchEnd(meeting.agenda,i)===i+1 &&
      !meeting.agenda[i].elapsed && !(running() && i===meeting.current)) {
    e.preventDefault(); removeItem(i); focusRow(Math.max(0,i-1));
  }
};
rows.addEventListener('beforeinput',e => {
  if (e.isComposing || !e.target.matches('.itemTitle')) return;
  if (e.inputType === 'insertParagraph') {
    e.preventDefault(); splitItem(e.target,+e.target.closest('.item').dataset.i);
  }
});
let dragging;
function clearDrop() {
  for (const row of $$('.dropBefore,.dropAfter')) row.classList.remove('dropBefore','dropAfter');
}
rows.ondragstart = e => {
  if (!e.target.matches('.grip')) { e.preventDefault(); return }
  dragging = +e.target.closest('.item').dataset.i;
  e.dataTransfer.setData('text/plain',String(dragging));
  e.dataTransfer.effectAllowed = 'move';
};
rows.ondragover = e => {
  if (dragging == null) return;
  e.preventDefault(); clearDrop();
  const row = e.target.closest('.item');
  if (!row) return;
  const box = row.getBoundingClientRect();
  row.classList.add(e.clientY > box.top+box.height/2 ? 'dropAfter' : 'dropBefore');
};
rows.ondragend = () => { dragging=null; clearDrop() };
rows.ondrop = e => {
  e.preventDefault();
  const row=e.target.closest('.item');
  if (dragging != null && row) transition(()=>moveBranch(meeting,dragging,+row.dataset.i,row.classList.contains('dropAfter')));
  dragging=null; clearDrop();
};

function renderMinutes() {
  noteArea = null;
  $('#sections').innerHTML = sections.map(([id,label,symbol,hint,color]) => `<details open>
    <summary style="--note:${color}">${icon(symbol,18)}${label}<span class="spacer"></span>${icon('down',16)}</summary>
    <div class="rich" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${label}" data-note="${id}" data-placeholder="${hint}">${meeting.minutes[id]}</div>
  </details>`).join('');
}
function toggleExpanded() {
  const on = $('#minutes').classList.toggle('expanded');
  $('#expand').innerHTML = icon(on?'shrink':'expand');
  $('#expand').title = on ? 'Restore minutes' : 'Expand minutes';
  $('#expand').setAttribute('aria-label',$('#expand').title);
  for (const el of $$('header,#fileTabs,.summary,#timer,#agenda,.siteFooter')) el.inert = on;
}
$('#expand').onclick = toggleExpanded;
$('#notesMenu').onclick = e => menu(e.currentTarget, [
  ['expand','Expand all sections',()=>$$('#sections details').forEach(el => el.open=true)],
  ['shrink','Collapse all sections',()=>$$('#sections details').forEach(el => el.open=false)],
  ['trash','Clear minutes',clearMinutes]
]);
$('#editTitle').onclick = () => focusText($('#title'),true);
$('#room').oninput = e => {
  const el = e.target;
  if (!el.matches('[contenteditable]')) return;
  const value = clean(el.innerHTML,el.getAttribute('aria-multiline')!=='true');
  if (el.dataset.note) meeting.minutes[el.dataset.note] = value;
  else if (el.classList.contains('itemTitle')) {
    const i = +el.closest('.item').dataset.i;
    meeting.agenda[i].title = value;
    if (i===meeting.current) updateFocus();
  } else {
    meeting[el.id] = value;
    if (el.id==='title') { workspace.draw(); document.title=titleOf(meeting)+' · Meeting' }
  }
  persist();
};
function render() {
  document.title=titleOf(meeting)+' · Meeting';
  $('#title').innerHTML = meeting.title;
  $('#description').innerHTML = meeting.description;
  renderSchedule(); renderAgenda(); renderMinutes();
}
function renderReport() {
  const {title,description,agenda,duration,minutes,removedTime} = meeting;
  const labels = numbers(agenda);
  const used = totalElapsed(meeting), left = duration*MINUTE-used;
  const status = (a,i) => a.covered ? 'Covered' : i===meeting.current ?
    running() ? 'Current · running' : 'Current' : a.elapsed ? 'Paused' : 'Upcoming';
  $('#reportBody').innerHTML = `<h1 class="rich">${title || 'Untitled meeting'}</h1>
    <div class="reportDate">${dateText()} · ${scheduleText()}</div>
    <div class="rich">${description}</div>
    <div class="stats">
      <div>Meeting target<strong>${duration} min</strong></div>
      <div>Agenda planned<strong>${planned(meeting)} min</strong></div>
      <div>Elapsed<strong>${clockText(used)}</strong></div>
      <div class="${left<0?'red':''}">${left<0?'Overtime':'Remaining'}<strong>${clockText(Math.abs(left),left>0)}</strong></div>
    </div>
    <h2>Agenda</h2>
    <table><thead><tr><th>Topic</th><th>Target</th><th>Elapsed</th><th>Status</th></tr></thead><tbody>
    ${agenda.map((a,i)=>`<tr><td class="rich" style="padding-left:${Math.min(a.depth,4)*12}px">${labels[i]} &nbsp;${a.title||'Untitled item'}</td>
    <td>${a.target} min</td><td class="${a.elapsed>a.target*MINUTE?'red':''}">${clockText(a.elapsed)}</td>
    <td class="${a.covered?'green':i===meeting.current?'blue':''}">${status(a,i)}</td></tr>`).join('')}
    </tbody></table>
    ${removedTime ? `<p>Time spent on deleted items — ${clockText(removedTime)}</p>` : ''}
    <h2>Meeting minutes</h2>
    ${sections.map(([key,label,symbol,,color])=>`<h3 style="--note:${color}">${icon(symbol,17)}${label}</h3>
      <div class="rich">${minutes[key]||'—'}</div>`).join('')}`;
}
function showReport(show) {
  tick();
  closePopup();
  if ($('#minutes').classList.contains('expanded')) toggleExpanded();
  renderHeader(show);
  $('#room').hidden = show;
  $('#report').hidden = !show;
  if (show) renderReport();
  else refreshTime();
}
function printReport() {
  printPage();
}
$('#report').innerHTML = `<div class="line"><h2>Meeting report</h2><div class="spacer"></div>
  <button class="primary" id="print">${icon('print')}Print report</button></div><article class="panel" id="reportBody"></article>`;
$('#print').onclick = printReport;
window.addEventListener('beforeprint',()=>{ tick(); renderReport() });
for (const el of $$('[data-icon]')) el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon,el.tagName==='SPAN'?15:18));
setupEditing();
meeting = workspace.restore();
render();
persist();
