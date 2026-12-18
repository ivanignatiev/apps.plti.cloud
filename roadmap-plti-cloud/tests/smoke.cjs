// Runs in Node 22+ with happy-dom installed as a test-only dependency.
const {Window}=require('happy-dom');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../dist/index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
function openPlan(saved){
 const win=new Window({url:'https://roadmap.invalid/'});
 const doc=win.document;
 win.addEventListener('error',event=>{console.error(event.error);process.exitCode=1});
 if(saved)win.localStorage.setItem('yearline.v4',saved);
 doc.write(html.replace('<script>'+code+'</script>',''));
 win.eval(code+'\nwindow.api={validate,clean,cleanState,placeGoal,getData:()=>data};');
 return win;
}
function testMatrixItems(){
 const seed=openPlan(),plan=JSON.parse(seed.localStorage.getItem('yearline.v4'));
 seed.close();
 plan.year=2032;
 plan.streams.length=2;
 for(const s of plan.streams){
   s.comments=[];s.dates=[];s.goals=s.goals.slice(0,1);
 }
 const win=openPlan(JSON.stringify(plan)),doc=win.document;
 const [a,b]=win.api.getData().streams,[parent]=a.goals,[other]=b.goals;
 const $=q=>{const el=doc.querySelector(q);assert.ok(el,q);return el};
 const click=q=>$(q).click();
 const submit=()=>click('form [type="submit"]');
 const change=(selector,value,event='change')=>{
   const el=$(selector);el.value=value;el.dispatchEvent(new win.Event(event,{bubbles:true}));
 };
 const cell=(s,m)=>'.cell[data-stream="'+s.id+'"][data-month="'+m+'"]';
 const drag=(q,s,m)=>{
   const start=new win.Event('dragstart',{bubbles:true,cancelable:true});
   start.dataTransfer={setData(){}};
   assert.equal($(q).getAttribute('draggable'),'true');
   $(q).dispatchEvent(start);
   $(cell(s,m)).dispatchEvent(new win.Event('drop',{bubbles:true,cancelable:true}));
 };
 for(const suffix of ['','10','2']){
   click('[data-act="addComment"]');$('#commentText').value='Context '+suffix;
   if(suffix)$('#reference').value='I'+suffix;
   if(suffix==='2'){
     click('.commentColors [data-color="#ed9500"]');
     assert.ok($('#commentText').classList.contains('marked'));
     click('.commentColors [data-color="#df3434"]');
     change('#emoji','🌲🌲','input');assert.ok($('#emoji').validationMessage);
     change('#emoji','🧑🏽‍🚀','input');click('#inspire button');
   }
   submit();
   click('[data-act="addDate"]');$('#title').value='Review '+suffix;
   $('#date').value='2032-01-'+(suffix==='2'?'31':suffix==='10'?'05':'01');
   if(suffix)$('#reference').value='D'+suffix;
   if(suffix==='2'){
     change('#emoji','📅','input');change('#kind','deadline');click('#inspire button');
   }
   submit();
   if(suffix){
     click('[data-act="addCell"]');$('#title').value='Task '+suffix;
     $('#reference').value='G'+suffix;submit();
   }
 }
 const c=a.comments.at(-1),d=a.dates.at(-1);
 const cq='[data-comment="'+c.id+'"]',dq='[data-date="'+d.id+'"]';
 const order=()=>[...$(cell(a,1)).children].slice(0,-1).map(el=>[el.classList[0],el.querySelector('.ref')?.textContent]);
 assert.deepEqual(order(),[['comment','I2'],['comment','I10'],['comment',undefined],['keyDate','D2'],['keyDate','D10'],['keyDate',undefined],['card','G2'],['card','G10']]);
 assert.equal($(cq+' .itemEmoji').textContent,'🧑🏽‍🚀');
 assert.equal(c.color,'#df3434');
 assert.equal($(cq).style.getPropertyValue('--mark'),c.color);
 assert.equal(a.comments[0].color,undefined);
 win.dispatchEvent(new win.Event('beforeprint'));
 assert.equal(doc.querySelectorAll('#printRoadmap .comment').length,1);
 assert.equal($('#printRoadmap .comment').style.getPropertyValue('--mark'),c.color);
 assert.match($('#printRoadmap .comment').textContent,/Context 2/);
 win.dispatchEvent(new win.Event('afterprint'));
 assert.equal($(dq+' .itemEmoji').textContent,'📅');
 assert.equal($(dq+' .linked').textContent,parent.ref);
 assert.equal(c.yearGoalId,parent.id);assert.equal(d.yearGoalId,parent.id);
 click('[data-view="1"]');assert.equal($('.inspect').textContent,'2 linked items');
 click('.inspect');assert.equal(doc.querySelectorAll('.highlighted').length,2);
 assert.match($('.sideItem').textContent,/2 linked/);
 click('[data-view="2"]');
 assert.equal($(cq).style.getPropertyValue('--mark'),c.color);
 click(cq);assert.equal($('.commentColors [aria-pressed=true]').dataset.color,c.color);
 change('#commentColor','#284ced','input');click('[data-act="cancel"]');
 assert.equal(c.color,'#df3434');
 click(cq);change('#commentColor','#284ced','input');submit();
 assert.equal(c.color,'#284ced');
 assert.equal($(dq).getAttribute('draggable'),'false');assert.equal($(cq+' .linked').textContent,parent.ref);
 assert.equal(doc.querySelectorAll('.reportItem').length,4);
 click('[data-view="0"]');
 const raw=win.localStorage.getItem('yearline.v4'),reload=openPlan(raw);
 assert.equal(JSON.stringify(reload.api.getData()),raw);
 reload.close();
 for(const group of ['comments','dates']){
   for(const invalid of [{ref:'g2'},{ref:'two words'},{yearGoalId:other.id},{yearGoalId:a.goals[1].id},{icon:'ab'},{color:'red;display:none'},{unexpected:true}]){
     const bad=JSON.parse(raw);
     Object.assign(bad.streams[0][group][2],invalid);
     assert.throws(()=>win.api.validate(bad));
   }
 }
 drag(dq,a,2);assert.equal(d.date,'2032-02-29');assert.equal(d.yearGoalId,parent.id);
 click('.month[data-month="2"] [data-act="hide"]');assert.match($('.sideItem').textContent,/2 linked · 1 hidden/);
 click('[data-act="months"]');click('[data-act="allMonths"]');
 drag(dq,b,2);assert.equal(d.yearGoalId,null);assert.ok(b.dates.includes(d));assert.ok(!a.dates.includes(d));
 click(dq);change('#dateStream',a.id);click('#inspire button');submit();
 assert.ok(a.dates.includes(d));assert.equal(d.yearGoalId,parent.id);
 click(cq);change('#commentStream',b.id);assert.ok($('#inspire .warning'));
 click('#inspire button');$('#month').value='3';submit();
 assert.equal(c.month,3);assert.ok(b.comments.includes(c));assert.equal(c.yearGoalId,other.id);
 drag(cq,a,2);assert.equal(c.yearGoalId,null);assert.equal(c.ref,'I2');
 assert.equal(c.color,'#284ced');
 click(cq);click('#inspire button');change('#reference','D2','input');submit();
 assert.ok($('#reference').validationMessage);assert.equal(c.ref,'I2');
 click('.commentColors [data-color=""]');
 change('#reference','','input');change('#emoji','','input');submit();
 assert.ok(!Object.hasOwn(c,'color'));assert.ok(!$(cq).classList.contains('marked'));
 assert.equal(c.icon,undefined);assert.equal(c.ref,undefined);assert.equal(c.yearGoalId,parent.id);
 click(dq);click('[data-symbol="star"]');assert.equal($('#emoji').value,'');submit();
 assert.equal(d.icon,'star');assert.equal(d.ref,'D2');
 click('.sideItem [data-act="editGoal"]');click('#pick');click('#options [data-stream="'+b.id+'"]');submit();
 assert.equal(c.yearGoalId,null);assert.equal(d.yearGoalId,null);
 assert.ok(a.comments.includes(c)&&a.dates.includes(d));
 click('.sideGoals [data-act="newYearGoal"]');$('#title').value='Replacement';submit();
 for(const query of [cq,dq]){
   click(query);click('#inspire button');submit();
 }
 assert.equal(c.yearGoalId,d.yearGoalId);assert.ok(c.yearGoalId);
 click('.sideItem [data-act="editGoal"]');click('[data-act="remove"]');click('#apply');
 assert.equal(c.yearGoalId,null);assert.equal(d.yearGoalId,null);
 assert.ok($(cq));assert.ok($(dq));
 win.api.validate(win.api.getData());
 win.close();
 console.log('PASS: grouped reference sorting, item links, highlights, emoji, moves, short months and legacy backups');
}
async function test(){
testMatrixItems();
const win=openPlan(),doc=win.document;
const $=q=>{const el=doc.querySelector(q);assert.ok(el,q);return el};
const all=q=>[...doc.querySelectorAll(q)];
const click=q=>$(q).click();
const act=a=>click('[data-act="'+a+'"]');
const submit=()=>click('form [type="submit"]');
const data=()=>win.api.getData();
const stored=()=>win.localStorage.getItem('yearline.v4');
assert.equal($('.brand').textContent.trim(),'Roadmap');
assert.equal($('.siteFooter a').href,'https://roadmap.plti.cloud/');
assert.equal($('.siteFooter a[href*="github.com"]').href,'https://github.com/ivanignatiev/apps.plti.cloud');
click('#about');
assert.ok($('#aboutDialog').open);
assert.equal($('#aboutTitle').textContent,'About Roadmap');
click('#aboutDialog button');
assert.ok(!$('#aboutDialog').open);
assert.equal(all('.cell').length,48);
assert.equal(all('.quarter').length,4);
assert.equal(all('.month').length,12);
assert.equal(all('.scene').length,12);
win.api.validate(data());
const example=require('node:fs').readFileSync(__dirname+'/../dist/FORMAT.md','utf8').split('```json')[1].split('```')[0];
win.api.validate(JSON.parse(example));

act('year');$('#year').value='2031';$('#year').blur();
assert.equal(data().year,2031);
assert.equal(doc.title,'Roadmap · 2031');
// Inline editing, stream visibility and alignment in both tables.
const personal=data().streams[0];
assert.ok($('#workspace.withNotes > #yearNotes'));
// Check the desktop sizing rules. The DOM simulator does not calculate pixel geometry.
const style=q=>win.getComputedStyle($(q));
assert.equal(style('#workspace').alignItems,'stretch');
assert.match(style('#workspace').gridTemplateRows,/minmax\(.*auto\)/);
assert.equal(style('#scroll').overflowX,'auto');
assert.equal(style('#scroll').overflowY,'hidden');
assert.equal(style('#scroll').flexShrink,'0');
assert.equal(style('#yearNotes .rich').overflow,'visible');
const matrix=$('.matrix');
matrix.getBoundingClientRect=()=>({top:-250,height:1520});
win.dispatchEvent(new win.Event('scroll'));
assert.equal(matrix.style.getPropertyValue('--header-shift'),'250px');
matrix.getBoundingClientRect=()=>({top:150,height:1520});
win.dispatchEvent(new win.Event('scroll'));
assert.equal(matrix.style.getPropertyValue('--header-shift'),'0px');
act('notes');assert.equal($('#yearNotes').hidden,true);
act('notes');assert.equal($('#yearNotes').hidden,false);
act('expand');assert.ok($('#yearNotes.expanded'));act('expand');
act('editStream');
const emoji=$('#emoji');
for(const invalid of ['ab','3','🥐🍵','🌳a']){
 emoji.value=invalid;emoji.dispatchEvent(new win.InputEvent('input',{bubbles:true}));
 assert.ok(emoji.validationMessage,invalid);
}
for(const valid of ['🇫🇷','🧑🏽‍💻','🍵','❤️','🏳️‍🌈','1️⃣','🧑🏽‍🚀']){
 emoji.value=valid;emoji.dispatchEvent(new win.InputEvent('input',{bubbles:true}));
 assert.equal(emoji.validationMessage,'',valid);
}
submit();assert.equal(personal.icon,'🧑🏽‍🚀');
assert.equal($('.streamName .badge').textContent,personal.icon);
act('editStream');assert.equal($('#emoji').value,personal.icon);act('symbol');
assert.equal($('#emoji').value,'');act('cancel');
act('addCell');assert.equal($('#pick .badge').textContent,personal.icon);act('cancel');

act('rename');$('#streamTitle').value='Creative';$('#streamTitle').blur();
assert.equal(personal.title,'Creative');
act('rename');$('#streamTitle').value='Cancelled';
$('#streamTitle').dispatchEvent(new win.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
assert.equal(personal.title,'Creative');
act('streamMenu');act('hideStream');
assert.equal(all('.stream').length,3);assert.ok(personal.hidden);
act('streams');act('streamOption');
assert.equal(all('.stream').length,4);assert.ok(!personal.hidden);
act('showGoals');
assert.equal(all('.fixedGoals.goalSide').length,4);
assert.equal(all('.stream .sideItem').length,0);
assert.ok($('.corner + .goalHeader'));
assert.ok($('.stream + .goalSide'));
assert.equal($('.streamHead .sub').getAttribute('aria-expanded'),'true');
assert.equal(all('.sideItem').length,2);
assert.equal(all('.month').length,12);
act('align');assert.equal(all('.highlighted').length,5);
act('align');assert.equal(all('.highlighted').length,0);
act('showGoals');
assert.equal(all('.sideItem').length,0);
assert.equal(all('.fixedGoals').length,0);
act('showGoals');all('.streamHead .sub')[1].click();
assert.equal(all('.sideItem').length,5);
act('collapseGoals');assert.equal(all('.fixedGoals').length,0);
click('[data-view="1"]');
assert.equal(all('.annualCell').length,4);
assert.equal($('.goalsHeader').textContent.trim(),'Goals');
assert.equal(all('.annualCell')[0].querySelectorAll('.targetRow').length,2);
assert.equal(all('.annualCell')[1].querySelectorAll('.targetRow').length,3);
assert.equal(all('.annualBoard .quarter, #pan, [data-act="next"]').length,0);
assert.equal($('#yearNotes').hidden,false);
assert.equal(all('.month').length,0);
click('.annualCell .inspect');
assert.equal(all('.sideItem').length,2);assert.equal(all('.highlighted').length,5);
act('showGoals');
const firstGoal=personal.goals[0];
click('[data-view="1"]');
act('editGoal');
$('#reference').value='TRAVEL';
submit();assert.equal(firstGoal.ref,'TRAVEL');
click('[data-view="0"]');
assert.ok($('.linked').textContent.includes('TRAVEL'));
// Two informational notes can share the same month without changing goal counts.
const originalGoals=personal.goals.length;
assert.equal(all('.cell [data-act="addComment"]').length,48);
act('addComment');$('#commentText').value='Temporary comment';submit();
const temp=personal.comments.at(-1);
act('addComment');$('#commentText').value='Second comment';click('.commentColors [data-color="#ed9500"]');submit();
const kept=personal.comments.at(-1);
const commentQuery=c=>'[data-comment="'+c.id+'"]';
assert.equal(all('.cell[data-stream="'+personal.id+'"][data-month="1"] .comment').length,2);
click(commentQuery(kept));$('#commentText').value='Schedule depends on <travel> & weather.\nConfirm in June.';submit();
assert.ok($(commentQuery(kept)).textContent.includes('<travel>'));
assert.equal($(commentQuery(kept)).querySelector('travel'),null);
click(commentQuery(temp));act('remove');click('#apply');
assert.equal(doc.querySelector(commentQuery(temp)),null);
assert.equal(personal.goals.length,originalGoals);
const dragEvent=new win.Event('dragstart',{bubbles:true,cancelable:true});
dragEvent.dataTransfer={setData(){}};
$(commentQuery(kept)).dispatchEvent(dragEvent);
const dropCell=all('.cell[data-month="1"]')[1];
dropCell.dispatchEvent(new win.Event('drop',{bubbles:true,cancelable:true}));
assert.ok(data().streams[1].comments.includes(kept));
assert.equal($(commentQuery(kept)).closest('.cell').dataset.stream,data().streams[1].id);
// Dated items follow the planner year and can move to another stream.
act('year');$('#year').value='2032';$('#year').blur();
act('addDate');
$('#title').value='Leap milestone';$('#date').value='2032-02-29';
$('#description').value='Bring documents & photos';
click('[data-symbol="star"]');submit();
const milestone=personal.dates.at(-1);
assert.equal(milestone.icon,'star');assert.equal(milestone.kind,'milestone');
const dateSelector='.keyDate[data-date="'+milestone.id+'"]';
assert.ok($(dateSelector).textContent.includes('Leap milestone'));
act('year');$('#year').value='2031';$('#year').blur();
assert.equal(milestone.date,'2031-02-28');
click(dateSelector);
$('#kind').value='deadline';$('#kind').dispatchEvent(new win.Event('change'));
$('#dateStream').value=data().streams[2].id;
$('#date').value='2031-10-12';submit();
assert.ok(data().streams[2].dates.includes(milestone));assert.ok(!personal.dates.includes(milestone));
assert.equal($(dateSelector).closest('.cell').dataset.month,'10');
assert.equal(milestone.kind,'deadline');
act('addDate');$('#title').value='Temporary';submit();
const tmp=personal.dates.at(-1);
click('.keyDate[data-date="'+tmp.id+'"]');act('remove');click('#apply');
assert.ok(!personal.dates.includes(tmp));
win.api.validate(data());
act('months');act('monthOption');
assert.equal(all('.month').length,11);
act('allMonths');
assert.equal(all('.month').length,12);
act('streamMenu');act('lower');
assert.equal(data().streams[0].title,'Business');
act('toggle');
assert.equal(data().streams[0].goals.find(g=>g.month===1).status,'planned');
act('editGoal');
assert.equal(all('#inspire button').length,3);
$('#month').value='3';submit();
const moved=data().streams[0].goals.find(g=>g.title==='Define Q1 strategy');
const oldRef=moved.ref;assert.equal(moved.month,3);assert.ok(moved.yearGoalId);
click('.cardBody[data-goal="'+moved.id+'"]');click('#pick');all('#options button')[1].click();submit();
assert.equal(moved.ref,oldRef);assert.equal(moved.yearGoalId,null);assert.ok(data().streams[1].goals.includes(moved));
click('[data-view="1"]');act('newYearGoal');$('#title').value='New annual goal';submit();
assert.equal(all('.targetRow').length,10);
click('[data-view="0"]');act('addCell');$('#title').value='Sample monthly goal';
$('#reference').value='travel';submit();
assert.ok($('#reference').validationMessage);
$('#reference').value='MY-5';$('#reference').dispatchEvent(new win.InputEvent('input',{bubbles:true}));all('#inspire button').at(-1).click();click('#state');
$('#modal .rich').innerHTML='<p><b>Important</b> https://example.com/</p>';submit();
const item=data().streams[0].goals.at(-1);
assert.equal(item.ref,'MY-5');assert.ok(item.yearGoalId);assert.equal(item.status,'done');assert.match(item.notes,/<a /);
click('[data-view="2"]');
assert.ok($('.report').textContent.includes(item.title));
assert.equal(all('.reportItem').length,data().streams.flatMap(s=>s.goals).length);
click('[data-view="0"]');
const yearNotes=$('#yearNotes .rich');
yearNotes.innerHTML='<h2>Principles</h2><ul class="tasks"><li>Review monthly</li></ul>';
yearNotes.dispatchEvent(new win.InputEvent('input',{bubbles:true}));
assert.match(data().notes,/Review monthly/);
click('[data-view="1"]');
assert.equal($('#yearNotes .rich'),yearNotes);
assert.ok($('#yearNotes .rich').textContent.includes('Review monthly'));
click('[data-view="0"]');
act('editStream');$('#modal .rich').innerHTML='<b>Stream notes</b>';submit();
act('months');act('monthOption');
act('showGoals');
act('streamMenu');act('hideStream');
assert.equal(all('.stream').length,3);
const saved=stored();
// Print the complete plan even with a hidden stream, a hidden month and collapsed goals.
let prints=0;
win.print=()=>{prints++;win.dispatchEvent(new win.Event('beforeprint'))};
const finishPrint=()=>{
 win.dispatchEvent(new win.Event('afterprint'));
 assert.equal(doc.querySelector('#printRoadmap'),null);
};
for(const [action,size] of [['printA4','A4 landscape'],['printSlides','1280px 720px']]){
 act('files');act(action);
 assert.ok($('#printRoadmap style').textContent.includes('size:'+size));
 const pages=all('#printRoadmap table');
 assert.equal(pages.length,4);
 assert.equal(all('#printRoadmap button,#printRoadmap .rich').length,0);
 pages.forEach((page,q)=>{
   assert.match(page.querySelector('.printTitle').textContent,new RegExp('Q'+(q+1)+' 2031'));
   const rows=page.querySelectorAll('tbody tr');
   assert.equal(rows.length,data().streams.length);
   data().streams.forEach((stream,i)=>{
     assert.ok(rows[i].querySelector('th').textContent.includes(stream.title));
     const cells=rows[i].querySelectorAll('td');
     assert.equal(cells.length,4);
     [null,q*3+1,q*3+2,q*3+3].forEach((month,j)=>{
       const goals=stream.goals.filter(g=>g.month===month);
       assert.equal(cells[j].querySelectorAll('.printGoal').length,goals.length);
       for(const g of goals)assert.ok(cells[j].textContent.includes(g.title));
     });
   });
 });
 assert.ok($('#printRoadmap .linked'));
 assert.ok($('#printRoadmap .printGoal .complete'));
 finishPrint();
}
assert.equal(prints,2);
win.dispatchEvent(new win.Event('beforeprint'));
assert.match($('#printRoadmap style').textContent,/A4 landscape/);
finishPrint();
click('[data-view="2"]');act('print');
assert.equal(prints,3);
assert.equal(doc.querySelector('#printRoadmap'),null);
click('[data-view="0"]');
assert.equal(stored(),saved);
console.log('PASS: A4 and widescreen roadmap printing, hidden items, cleanup and report isolation');
let download;
win.URL.createObjectURL=blob=>{download=blob;return 'blob:test'};
win.URL.revokeObjectURL=()=>{};
win.HTMLAnchorElement.prototype.click=function(){assert.equal(this.download,'Roadmap-2031.json');};
const realTimeout=win.setTimeout;
win.setTimeout=(fn,ms)=>realTimeout.call(win,fn,ms===30000?0:ms);
act('files');act('export');
win.setTimeout=realTimeout;
assert.deepEqual(JSON.parse(await download.text()),JSON.parse(saved));
const reload=openPlan(saved);
assert.equal(JSON.stringify(reload.api.getData()),saved);
act('files');act('reset');click('#apply');
assert.equal(data().streams.length,0);
assert.equal(data().year,2031);
act('newStream');$('#title').value='Studio';act('symbol');submit();
assert.equal(data().streams[0].title,'Studio');
assert.equal(all('.cell').length,12);
act('addCell');assert.equal($('#reference').value,'M01');$('#title').value='First';submit();
act('addCell');assert.equal($('#reference').value,'M02');act('cancel');
act('streamMenu');act('hideStream');
assert.equal(all('.cell').length,0);
act('allStreams');assert.equal(all('.cell').length,12);
const load=$('#load');
async function loadJSON(text){
 Object.defineProperty(load,'files',{value:[new win.File([text],'roadmap.json')],configurable:true});
 await load.onchange({target:load});
}
await loadJSON('{}');
assert.equal(data().streams[0].title,'Studio');
await loadJSON(await download.text());
click('#apply');
assert.equal(stored(),saved);
assert.equal(all('.month').length,11);
click('[data-view="2"]');
assert.ok($('.report').textContent.includes('Stream notes'));
assert.ok($('.report').textContent.includes('Bring documents & photos'));
assert.ok($('.report').textContent.includes('MY-5'));
assert.ok($('.report').textContent.includes('Confirm in June.'));
assert.equal($(commentQuery(kept)).style.getPropertyValue('--mark'),'#ed9500');
assert.equal($(commentQuery(kept)+' .issueIcon').getAttribute('aria-label'),'Warning');
const badComment=JSON.parse(saved);
badComment.streams[0].comments[0].month=13;
assert.throws(()=>win.api.validate(badComment));
badComment.streams[0].comments[0].month=1;
badComment.streams[0].comments[0].text='  ';
assert.throws(()=>win.api.validate(badComment));
const badIcon=JSON.parse(saved);
badIcon.streams[0].icon='🌱🌱';
assert.throws(()=>win.api.validate(badIcon));
assert.ok(data().streams.some(s=>s.icon==='🧑🏽‍🚀'));
const badDate=JSON.parse(saved);
badDate.streams[0].dates[0].date='2031-02-29';
assert.throws(()=>win.api.validate(badDate));
const duplicate=JSON.parse(saved);
duplicate.streams[0].goals[0].ref='my-5';
assert.throws(()=>win.api.validate(duplicate));
assert.ok($('.report').textContent.includes('Review monthly'));
assert.ok($('.report').textContent.includes('Sample monthly goal'));
const unsafe=win.api.clean('<p onclick="bad()">hi</p><img src="bad"><script>bad()</script><a href="javascript:bad()">X</a>');
assert.doesNotMatch(unsafe,/bad|onclick|javascript|img/);
for(const corrupt of [{version:1},{year:0},{hiddenMonths:[1,1]},{streams:[{}]}]){
 assert.throws(()=>win.api.validate({...data(),...corrupt}));
}
const badLink=JSON.parse(saved);
badLink.streams[0].goals.at(-1).yearGoalId='missing';
assert.throws(()=>win.api.validate(badLink));
console.log('PASS: comments, side notes, emoji, two-column year goals, pinned goals, alignment, inline edits, references, milestones, deadlines, visibility, stream order, moves, links, notes, report, reload, reset, JSON export/import, validation');
win.close();reload.close();
}
test().catch(error=>{console.error(error);process.exit(1)});
