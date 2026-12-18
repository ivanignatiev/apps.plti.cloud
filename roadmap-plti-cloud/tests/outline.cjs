const assert=require('node:assert/strict');
const {Window}=require('happy-dom');
const html=require('node:fs').readFileSync(__dirname+'/../dist/index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const win=new Window({url:'https://test.invalid/'});
const doc=win.document;
win.addEventListener('error',event=>{console.error(event.error);process.exitCode=1});
doc.write(html.replace('<script>'+code+'</script>',''));
win.eval(code+'\nwindow.plan=()=>data;');
const root=doc.querySelector('#yearNotes'),area=root.querySelector('.rich');
function select(start,from,end=start,to=from){
 const range=doc.createRange();
 range.setStart(start,from);range.setEnd(end,to);
 const sel=win.getSelection();sel.removeAllRanges();sel.addRange(range);
}
function command(name,scope=root){
 const button=scope.querySelector('[data-cmd="'+name+'"]');
 button.dispatchEvent(new win.MouseEvent('mousedown',{bubbles:true,cancelable:true}));
 button.click();
}
function tab(back=false,editor=area){
 const e=new win.KeyboardEvent('keydown',{key:'Tab',shiftKey:back,bubbles:true,cancelable:true});
 editor.dispatchEvent(e);return e.defaultPrevented;
}
const tests=[['insertUnorderedList','ul'],['insertOrderedList','ol'],['tasks','ul.tasks']];
for(const [cmd,selector] of tests){
 area.innerHTML='<div>Keep</div><div>One</div><p><b>Two</b></p><div>Three</div><div>After</div>';
 // Simulate a stale caret and a newer mouse drag with no mouseup inside the editor.
 select(area.lastChild.firstChild,4);
 area.dispatchEvent(new win.MouseEvent('mouseup',{bubbles:true}));
 select(area.children[1].firstChild,1,area.children[3].firstChild,3);
 command(cmd);
 const list=area.querySelector(selector);
 assert.ok(list,area.innerHTML);
 assert.deepEqual([...list.children].map(c=>c.textContent),['One','Two','Three']);
 assert.ok(list.querySelector('b'));
 assert.equal(area.firstChild.textContent,'Keep');
 assert.equal(area.lastChild.textContent,'After');
 const second=list.children[1],third=list.children[2];
 select(second,0,third,third.childNodes.length);
 assert.ok(tab());
 assert.equal(list.children.length,1);
 assert.equal(list.querySelector(selector).children.length,2);
 assert.ok(tab(true));
 assert.equal(list.children.length,3);
 select(third.firstChild,1);
 assert.ok(tab());assert.ok(second.querySelector(selector));
 assert.ok(tab(true));
 assert.equal(list.children.length,3);
 assert.equal(win.plan().notes,area.innerHTML);
 select(area.firstChild.firstChild,2);
 assert.equal(tab(),false);
 for(const text of ['A<br>B<br>C','A\nB\nC','<p>A</p><p>B</p><p>C</p>','A<div>B</div><div>C</div>']){
   area.innerHTML=text;
   select(area,0,area,area.childNodes.length);command(cmd);
   assert.deepEqual([...area.querySelector(selector).children].map(li=>li.textContent),['A','B','C'],area.innerHTML);
 }
}
area.innerHTML='<ul class="tasks"><li>Parent</li><li data-checked="true">Child</li><li>Sibling</li></ul>';
select(area.querySelectorAll('li')[1].firstChild,2);
assert.ok(tab());
assert.match(win.plan().notes,/Parent<ul class="tasks"><li data-checked="true">Child/);
assert.ok(tab(true));
assert.equal(area.querySelectorAll('li')[1].dataset.checked,'true');
area.innerHTML='before<br>one<br>two<br>after';
select(area.childNodes[2],0,area.childNodes[4],3);
command('tasks');
assert.deepEqual([...area.querySelectorAll('li')].map(li=>li.textContent),['one','two']);
assert.equal(area.textContent,'beforeonetwoafter');
command('insertOrderedList');
assert.equal(area.querySelectorAll('ol>li').length,2);
command('insertOrderedList');
assert.equal(area.querySelectorAll('li').length,0);
area.innerHTML='';
select(area,0);command('tasks');assert.ok(area.querySelector('ul.tasks>li>br'));
// Shared behavior in both types of modal editor.
for(const action of ['editStream','editGoal']){
 doc.querySelector('[data-act="'+action+'"]').click();
 const modal=doc.querySelector('#modal'),editor=modal.querySelector('.rich');
 editor.innerHTML='<div>Write</div><div>Review</div>';
 select(editor,0,editor,2);command('tasks',modal);
 const child=editor.querySelectorAll('li')[1];
 select(child.firstChild,1);assert.ok(tab(false,editor));
 child.click();
 modal.querySelector('[type=submit]').click();
 const stream=win.plan().streams[0];
 const notes=action==='editStream'?stream.notes:stream.goals.find(g=>g.month===1).notes;
 assert.match(notes,/Write<ul class="tasks"><li data-checked="true">Review/);
}
const saved=win.localStorage.getItem('yearline.v4');
const secondWindow=new Window({url:'https://test.invalid/'});
secondWindow.localStorage.setItem('yearline.v4',saved);
secondWindow.document.write(html.replace('<script>'+code+'</script>',''));
secondWindow.eval(code+'\nwindow.plan=()=>data;');
assert.equal(JSON.stringify(secondWindow.plan()),saved);
secondWindow.close();
console.log('PASS: selected paragraphs, breaks, text, inline markup, list conversion, Tab/Shift+Tab, nested checklists');
win.close();
