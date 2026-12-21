// Keep the original key so existing plans remain available after the rename.
const key='yearline.v4', modal=$('#modal'),popup=$('#popup');
const stream=id=>data.streams.find(s=>s.id===id);
const goal=(s,id)=>s?.goals.find(g=>g.id===id);
const visible=()=>months.map((_,i)=>i+1).filter(m=>!data.hiddenMonths.includes(m));
const actions=(act,attrs='')=>`type="button" data-act="${act}" ${attrs}`;
const button=(act,content,cl='',attrs='')=>`<button ${actions(act,attrs)} class="${cl}">${content}</button>`;
const ib=(act,name,title,attrs='',size=17)=>button(act,icon(name,size),'square',`title="${esc(title)}" aria-label="${esc(title)}" ${attrs}`);
const badge=s=>`<span class="badge" style="--c:${s.color}">${symbols.includes(s.icon)?icon(s.icon,19):esc(s.icon)}</span>`;
const ids=(s,g)=>`data-stream="${s.id}"${g?' data-goal="'+g.id+'"':''}`;
const views=['Roadmap','Year goals','Report'];
let data,view=0,offset=0,drag=null,toastTimer;
function toast(message){
 clearTimeout(toastTimer);
 $('#toast').textContent=message;$('#toast').hidden=false;
 toastTimer=setTimeout(()=>$('#toast').hidden=true,3600);
}
function saveStatus(ok){
 $('#saveState').innerHTML=ok?icon('cloud')+'Saved locally':icon('download')+'Export to save';
 $('#saveState').classList.toggle('error',!ok);
}
function persist(){
 try{
   workspace.save();saveStatus(true);
 }catch{saveStatus(false)}
}
const workspace=createWorkspace(key,raw=>cleanState(validate(raw)),plan=>'Roadmap '+plan.year,
 next=>{
   data=next;selectedGoals.clear();view=offset=0;update();
 },
 (name,close)=>confirmAction('Close roadmap?',`Remove “${name}” from local storage? Export first to keep changes. Downloaded files are unaffected.`,'Close roadmap',close)
);
data=workspace.restore();
persist();
const narrowNotes=window.matchMedia('(max-width: 1000px)');
let notesOpen=!narrowNotes.matches,notesPlan;
narrowNotes.onchange=()=>{notesOpen=!narrowNotes.matches;layoutNotes();if(!view)window.onresize()};
function layoutNotes(){
 const open=notesOpen&&view!==2;
 $('#workspace').classList.toggle('withNotes',open);
 $('#yearNotes').hidden=!open;
 if(!open)$('#yearNotes').classList.remove('expanded');
 $('[data-act="notes"]')?.setAttribute('aria-pressed',String(open));
}
function controls(){
 if(view===2)return button('print',icon('print')+'Print report','btn');
 const hidden=data.streams.length-shown().length;
 return `${view?'':'<div class="arrows">'+ib('prev','left','Previous months')+ib('next','right','Next months')+'</div>'}
 ${button('notes',icon('notes',17)+'Year notes','btn','aria-controls="yearNotes"')}
 ${button('streams',icon('layers',17)+'Streams'+(hidden?' ('+shown().length+')':''),'btn')}
 ${view?'':button('months',icon('months',17)+'Months'+(data.hiddenMonths.length?' ('+visible().length+')':''),'btn')+
 button('addDate',icon('flag',17)+'Key date','btn','title="Add milestone or deadline"')}
 ${button('add',icon('plus',19)+(view?'Add year goal':'Add goal'),'primary')}`;
}
// A horizontal scroll container cannot use CSS sticky against the viewport.
function pinBoardHeader(){
 const matrix=$('.matrix');
 if(!matrix)return;
 const rect=matrix.getBoundingClientRect();
 const shift=Math.max(0,Math.min(-rect.top,rect.height-$('.corner',matrix).offsetHeight));
 matrix.style.setProperty('--header-shift',shift+'px');
}
function updateTitle(){
 document.title='Roadmap · '+data.year+(view?' '+views[view]:'');
}
function render(){
 hideMenu();
 $('#yearNotes').classList.remove('expanded');
 updateTitle();
 $('#views').innerHTML=views.map((v,i)=>button('view',icon(['roadmap','target','report'][i])+v,i===view?'selected':'',`data-view="${i}" ${i===view?'aria-current="page"':''}`)).join('');
 $('#files').innerHTML=icon('file')+' File '+icon('down',14);
 $('#actions').innerHTML=`<h1>${['Year roadmap','Year goals','Year report'][view]}</h1>
 ${button('year',data.year+icon('edit',14),'year','title="Edit year"')}
 <div class="spacer"></div><div class="controls">${controls()}</div>`;
 $('#content').innerHTML=[roadmap,yearGoals,report][view]();
 const notes=$('#yearNotes');
 layoutNotes();
 if(view===0)setupScroll();
 else window.onresize=hideMenu;
 if(view!==2){
   $('#scroll').addEventListener('scroll',hideMenu);
   pinBoardHeader();
 }
 // Preserve the note editor's undo history and scroll position across table edits.
 if(notesPlan!==data){
   notesPlan=data;
   notes.innerHTML=`<div class="panelTitle">${icon('notes',21)}<h2>Year notes</h2><div class="spacer"></div>${ib('expand','expand','Toggle full screen')}${ib('notes','close','Close notes')}</div>${editor(data.notes,'Year notes')}`;
   bindEditor(notes,html=>{data.notes=html;persist()});
 }
}
function update(message){
 modal.close();persist();render();if(message)toast(message);
}
function statusButton(s,g){
 return button('toggle',g.status==='done'?icon('check',13):'','status '+g.status,`${ids(s,g)} aria-label="Mark ${esc(g.title)} ${g.status==='done'?'planned':'done'}" aria-pressed="${g.status==='done'}"`);
}
const shown=()=>data.streams.filter(s=>!s.hidden);
const selectedGoals=new Map();
const refLabel=g=>`<b class="ref">${esc(g.ref)}</b>`;
const dateItems=(s,m)=>s.dates.filter(item=>itemMonth(item)===m).sort((a,b)=>byRef(a,b)||a.date.localeCompare(b.date));
const dateText=item=>months[itemMonth(item)-1].slice(0,3)+' '+Number(item.date.slice(8));
function linkLabel(s,item){
 const parent=goal(s,item.yearGoalId);
 return parent?`<span class="linked" title="Linked to ${esc(parent.title)}">${icon('link',12)}${esc(parent.ref)}</span>`:'';
}
function highlight(s,item){
 return !view&&s.expanded&&item.yearGoalId&&selectedGoals.get(s.id)===item.yearGoalId?' highlighted':'';
}
function itemBody(s,item,text){
 const info=(item.ref?refLabel(item):'')+linkLabel(s,item);
 return `<span class="itemBody">${esc(text)}${info?'<small>'+info+'</small>':''}</span>`;
}
const itemEmoji=value=>`<span class="itemEmoji" aria-hidden="true">${esc(value)}</span>`;
function dateButton(s,item){
 const summary=dateText(item)+' · '+item.kind;
 const parent=goal(s,item.yearGoalId);
 const label=[summary,item.title,item.ref,parent&&'Linked to '+parent.ref].filter(Boolean).join(' · ');
 const symbol=dateSymbols.includes(item.icon)?icon(item.icon,16):itemEmoji(item.icon);
 return button('editDate',symbol+itemBody(s,item,item.title)+`<time datetime="${item.date}">${dateText(item)}</time>`,
   'keyDate '+item.kind+highlight(s,item),ids(s)+` data-date="${item.id}" draggable="${view===0}" aria-label="${esc(label)}" title="${esc(summary+' · '+item.title+' '+item.description)}"`);
}
const commentColors={Default:'',Warning:'#ed9500',Critical:'#df3434'};
function commentContent(s,c){
 const preset=c.color&&Object.keys(commentColors).find(name=>commentColors[name]===c.color.toLowerCase());
 const symbol=c.icon?itemEmoji(c.icon):icon(preset?preset.toLowerCase():'comment',16);
 const marker=preset?`<span class="issueIcon" role="img" aria-label="${preset}">${symbol}</span>`:symbol;
 return marker+itemBody(s,c,c.text);
}
function commentsFor(s,month,printing=false){
 return s.comments.filter(c=>c.month===month&&(!printing||c.color)).sort(byRef).map(c=>{
   const style=c.color?`style="--mark:${c.color}"`:'';
   const content=commentContent(s,c);
   if(printing)return `<div class="comment marked" ${style}>${content}</div>`;
   return button('editComment',content,'comment'+(c.color?' marked':'')+highlight(s,c),
     `${ids(s)} data-comment="${c.id}" title="Edit comment" draggable="${view===0}" ${style}`);
 }).join('');
}
function bindItemForm(s,item,group,select){
 if(item)addMoveButton(()=>moveRoadmapItem(stream(select.value),group,item));
 const link=bindYearLink(s,item);
 select.onchange=()=>link.refresh(stream(select.value));
 const isDate=group==='dates';
 const fallback=isDate?($('#kind').value==='deadline'?'clock':'flag'):'';
 const picker=bindIcon(dateSymbols.includes(item?.icon)?item.icon:fallback);
 if(isDate)$('#kind').onchange=()=>picker.setDateKind($('#kind').value);
 return fields=>{
   const ref=readReference(item);if(ref===null)return;
   const icon=picker.read();if(icon===null)return;
   const target=stream(select.value),entry=item||{id:uid()};
   placeItem(item?s:null,target,group,entry);
   Object.assign(entry,fields,{yearGoalId:link.value(target)});
   if(!isDate&&!entry.color)delete entry.color;
   if(icon)entry.icon=icon;else delete entry.icon;
   if(ref)entry.ref=ref;else delete entry.ref;
   const month=itemMonth(entry);
   update(target.hidden?'Saved in a hidden stream':!visible().includes(month)?'Saved in a hidden month':isDate?'Key date saved':'Comment saved');
   if(!view&&!target.hidden){
     reveal(month);
     if(target!==s)$('#s-'+target.id)?.scrollIntoView?.({block:'nearest'});
   }
 };
}
function commentForm(s,month,comment){
 let color=comment?.color?.toLowerCase()||'';
 showForm(comment?'Edit comment':'Add comment',`
   <label>Comment<textarea id="commentText" required rows="4" placeholder="Add context for this month…">${esc(comment?.text||'')}</textarea></label>
   <div class="label">Comment color</div>
   <div class="choices commentColors" role="group" aria-label="Comment color">
     ${Object.entries(commentColors).map(([name,value])=>button('commentColor',
       icon(value?name.toLowerCase():'comment',16)+name,'',`data-color="${value}" style="--mark:${value||'#667180'}"`)).join('')}
     <label><input id="commentColor" type="color" value="${color||'#367be5'}">Custom</label>
   </div>
   <div class="dateFields">${streamSelect('commentStream',s)}${monthSelect(month)}${referenceField(comment)}</div>
   <div id="inspire"></div>${iconFields(comment?.icon)}`,
   comment?'Save changes':'Add comment',()=>{
     const field=$('#commentText'),text=field.value.trim();
     if(!text){field.setCustomValidity('Enter a comment.');field.reportValidity();return}
     save({text,month:+$('#month').value,color});
   },comment?()=>confirmAction('Delete comment?','This comment will be permanently deleted.','Delete comment',()=>{
      s.comments.splice(s.comments.indexOf(comment),1);update();
   }):null);
 const save=bindItemForm(s,comment,'comments',$('#commentStream'));
 const field=$('#commentText'),custom=$('#commentColor'),buttons=$$('.commentColors button',modal);
 function selectColor(value){
   color=value;
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.color===color));
   custom.parentElement.classList.toggle('active',!Object.values(commentColors).includes(color));
   field.style.setProperty('--mark',color);
   field.classList.toggle('marked',!!color);
 }
 for(const b of buttons)b.onclick=()=>selectColor(b.dataset.color);
 custom.oninput=()=>selectColor(custom.value);
 selectColor(color);
 field.oninput=()=>field.setCustomValidity('');
 field.onkeydown=e=>{
   if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();field.form.requestSubmit()}
 };
 field.focus();
}
function card(s,g){
 const note=document.createElement('template');
 note.innerHTML=g.notes;
 const tasks=$$('ul.tasks>li',note.content);
 const checked=tasks.filter(x=>x.dataset.checked==='true').length;
 const info=[
   refLabel(g),linkLabel(s,g),
   tasks.length?icon('todo',14)+checked+'/'+tasks.length:note.content.textContent.trim()?icon('text',14):''
 ].join('');
 return `<div class="card ${g.status}${highlight(s,g)}" draggable="true" ${ids(s,g)}>
 ${statusButton(s,g)}${button('editGoal',`<span>${esc(g.title)}</span><small>${info}</small>`,'cardBody',ids(s,g))}</div>`;
}
function sideGoals(s){
 return `<div class="sideGoals">${annual(s).map(g=>{
   const linked=linkedItems(s,g.id);
   const count=linked.length;
   const hidden=linked.filter(a=>data.hiddenMonths.includes(itemMonth(a))).length;
   const on=selectedGoals.get(s.id)===g.id;
   const label=count+' linked'+(hidden?' · '+hidden+' hidden':'');
   return `<div class="sideItem ${on?'focused':''} ${g.status}" draggable="${workspace.multiple}" ${ids(s,g)}>${statusButton(s,g)}
    ${button('align',`<span>${esc(g.title)}</span><small>${refLabel(g)}${label}</small>`,'cardBody',ids(s,g)+' aria-pressed="'+on+'" title="Highlight linked items"')}
    ${ib('editGoal','edit','Edit '+g.ref,ids(s,g),14)}</div>`;
 }).join('')}${button('newYearGoal',icon('plus',14)+'Year goal','addAnnual',ids(s))}</div>`;
}
function streamHead(s){
 const open=!view&&s.expanded;
 const count=annual(s).length;
 return `<div class="streamHead" style="--c:${s.color}" ${ids(s)} draggable="true">
 <span class="handle" title="Drag to reorder">${icon('grip',15)}</span>
 <div class="streamName">${button('editStream',badge(s),'',ids(s)+' title="Edit stream"')}${button('rename',esc(s.title),'nameText',ids(s)+' title="Rename stream"')}</div>
 ${ib('streamMenu','dots','Options for '+s.title,ids(s))}
 ${button('showGoals',(view?'See in roadmap':count+' year goal'+(count===1?'':'s'))+icon(open?'arrowLeft':'arrowRight',16),'sub',ids(s)+(view?'':' aria-expanded="'+open+'"'))}
 ${view?button('newYearGoal',icon('plus',14)+'Year goal','addAnnual',ids(s)):''}</div>`;
}
const scenes=months.map((_,i)=>landscape(i));
function streamCell(s){
 return `<div class="sticky stream" id="s-${s.id}" style="--c:${s.color}">${streamHead(s)}</div>`;
}
function board(inner,extra=''){
 const empty=shown().length?'':data.streams.length?
   `<div class="empty"><h2>All streams are hidden</h2>${button('allStreams','Show all streams','btn below')}</div>`:
   `<div class="empty"><h2>Create your first stream</h2><p>Group your year and monthly goals under a stream like Personal or Business.</p>${button('newStream',icon('plus')+'Add stream','primary')}</div>`;
 return `<div class="panel board ${extra}"><div id="scroll" ${view?'aria-label="Year goals"':'tabindex="0" aria-label="Roadmap, scroll horizontally"'}><div class="matrix">
 <div class="corner sticky">${icon('layers',18)} Streams<div class="spacer"></div>${ib('newStream','plus','Add stream')}</div>
 ${inner}</div>${empty}</div><div class="base">${button('newStream',icon('plus')+' Add stream','addStream')}
 ${view?'':'<input id="pan" type="range" min="0" max="1000" value="0" aria-label="Scroll months">'}</div></div>`;
}
function roadmap(){
 const ms=visible(),comparing=shown().some(s=>s.expanded);
 let html=comparing?`<div class="fixedGoals goalHeader">${icon('target',17)} Year goals<div class="spacer"></div>${ib('collapseGoals','arrowLeft','Close year goals column')}</div>`:'';

 for(let q=1;q<=4;q++){
    const n=ms.filter(m=>Math.ceil(m/3)===q).length;
    if(n)html+=`<div class="quarter" style="grid-column:span ${n}">Q${q}</div>`;
 }
 for(const m of ms)html+=`<div class="month" data-month="${m}" style="color:${seasons[m-1][1]}">${scenes[m-1]}<span>${icon(seasons[m-1][0],18)}${months[m-1]}</span>${ib('hide','hide','Hide '+months[m-1],'data-month="'+m+'"',15)}</div>`;
 for(const s of shown()){
   html+=streamCell(s);
   if(comparing)html+=`<div class="fixedGoals goalSide" style="--c:${s.color}" ${ids(s)}>
     ${s.expanded?sideGoals(s):button('showGoals',icon('arrowRight',14)+'Show goals','addAnnual',ids(s))}</div>`;
   for(const m of ms){
     const goals=goalsFor(s,m);
     const attrs=ids(s)+' data-month="'+m+'"';
     const label=s.title+' in '+months[m-1];
     html+=`<div class="cell" style="--c:${s.color}" ${attrs}>
     ${commentsFor(s,m)}
     ${dateItems(s,m).map(item=>dateButton(s,item)).join('')}
     ${goals.map(g=>card(s,g)).join('')}
     <div class="cellActions">${ib('addCell','plus','Add goal to '+label,attrs,16)}${ib('addDate','flag','Add milestone or deadline to '+label,attrs,14)}${ib('addComment','comment','Add comment to '+label,attrs,15)}</div></div>`;
   }
 }
 return board(html,comparing?'comparing':'');
}
function yearGoals(){
 let html=`<div class="goalsHeader">${icon('target',18)} Goals</div>`;
 for(const s of shown()){
   const rows=annual(s).map(g=>{
     const linked=linkedItems(s,g.id);
     const goals=linked.filter(a=>a.status),other=linked.length-goals.length;
     const progress=goals.length?goals.filter(a=>a.status==='done').length+' of '+goals.length+' monthly goals done':'';
     const label=[progress,other?other+' linked '+(other===1?'item':'items'):''].filter(Boolean).join(' · ')||'No items linked';
     return `<div class="card targetRow ${g.status}" draggable="${workspace.multiple}" ${ids(s,g)}>${statusButton(s,g)}
       ${button('editGoal',`<span>${esc(g.title)}</span><small>${refLabel(g)}${g.status==='done'?'Done':'Planned'}</small>`,'cardBody',ids(s,g))}
       ${button('align',label+icon('arrowRight',15),'inspect',ids(s,g)+' title="Inspect on roadmap"')}</div>`;
   }).join('');
   html+=streamCell(s)+`<div class="annualCell" style="--c:${s.color}" ${ids(s)}>
     ${rows||button('newYearGoal',icon('plus',15)+'Add year goal','addAnnual',ids(s))}</div>`;
 }
 return board(html,'annualBoard');
}
function pinnedWidth(){
 return $('.corner').offsetWidth+($('.goalHeader')?.offsetWidth||0);
}
function setupScroll(){
 const sc=$('#scroll'),pan=$('#pan'),columns=visible().length;
 const sync=()=>{
   if(!sc.isConnected)return;
   offset=sc.scrollLeft;
   const max=sc.scrollWidth-sc.clientWidth;
   pan.value=max?1000*sc.scrollLeft/max:0;
   pan.disabled=max<=0;
   $('[data-act="prev"]').disabled=sc.scrollLeft<1;
   $('[data-act="next"]').disabled=sc.scrollLeft>=max-1;
 };
 const resize=()=>{
   const w=sc.clientWidth,side=pinnedWidth();
   const n=Math.max(1,Math.floor((w-side)/190));
   const width=Math.max(166,(w-side)/Math.min(n,columns));
   $('.matrix').style.gridTemplateColumns='var(--side) '+($('.goalHeader')?'var(--goalWidth) ':'')+'repeat('+columns+', '+width+'px)';
   pan.style.setProperty('--thumb',Math.min(100,n/columns*100)+'%');
   sc.scrollLeft=offset;sync();
 };
 sc.onscroll=sync;
 pan.oninput=()=>sc.scrollLeft=(sc.scrollWidth-sc.clientWidth)*pan.value/1000;
 window.onresize=()=>{hideMenu();if(sc.isConnected)resize()};
 resize();
}
function report(){
 const all=data.streams.flatMap(s=>s.goals);
 const rich=h=>h?`<div class="rich">${h}</div>`:'';
 return `<div class="stats">${[['All goals',all],['Year goals',all.filter(g=>!g.month)],['Monthly goals',all.filter(g=>g.month)]].map(([label,gs])=>{
 const n=gs.filter(g=>g.status==='done').length;
 return `<div class="panel"><h3>${label}</h3><b>${n}</b> done <span>·</span> <b>${gs.length-n}</b> planned<progress max="${gs.length||1}" value="${n}"></progress></div>`;
 }).join('')}</div>
 <div class="report panel"><h2>Year notes</h2>${rich(data.notes)||'<p>No notes yet.</p>'}
 ${data.streams.map(s=>`<article style="--c:${s.color}"><h2>${badge(s)}${esc(s.title)}</h2>${rich(s.notes)}
 ${[null,...months.map((_,i)=>i+1)].map(m=>{
   const goals=goalsFor(s,m);
   const dates=m?dateItems(s,m):[];
   const comments=m?commentsFor(s,m):'';
   return goals.length||dates.length||comments?`<h3>${m?months[m-1]:'Year goals'}</h3>`+comments+dates.map(item=>`<div class="reportDate">${dateButton(s,item)}<small>${item.kind}</small><div>${esc(item.description)}</div></div>`).join('')+goals.map(g=>`<div class="reportItem"><div>${statusButton(s,g)}${button('editGoal',refLabel(g)+esc(g.title),'',ids(s,g))}<small>${g.status==='done'?'Done':'Planned'}</small></div>
 ${g.yearGoalId?'<small>Linked to '+esc(goal(s,g.yearGoalId).ref+' · '+goal(s,g.yearGoalId).title)+'</small>':''}${rich(g.notes)}</div>`).join(''):'';
 }).join('')}</article>`).join('')}</div>`;
}

function showForm(title,body,save,submit,remove=null){
 hideMenu();
 modal.innerHTML=`<form><div class="panelTitle"><h2 id="modalTitle">${title}</h2><div class="spacer"></div>${ib('cancel','close','Close')}</div>
 ${body}<footer>${remove?ib('remove','trash','Delete'):''}<div class="spacer"></div>${button('cancel','Cancel','btn')}<button class="primary" type="submit">${save}</button></footer></form>`;
 $('form',modal).onsubmit=e=>{e.preventDefault();submit()};
 if(remove)$('[data-act="remove"]',modal).onclick=remove;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 const first=$('input:not([type=color]),textarea',modal);
 if(first){first.focus();if(first.tagName==='INPUT')first.select()}
}
function confirmAction(title,message,label,fn){
 const p=$('#promptBox');
 p.innerHTML=`<h2 id="promptTitle">${title}</h2><p>${esc(message)}</p><footer><div class="spacer"></div><button id="stop" class="btn">Cancel</button><button id="apply" class="danger">${label}</button></footer>`;
 $('#stop').onclick=()=>p.close();
 $('#apply').onclick=()=>{p.close();fn()};
 p.showModal();
}
const titleInput=(title,placeholder)=>`<label>Title<input id="title" type="text" required pattern=".*\\S.*" placeholder="${placeholder}" value="${esc(title)}"></label>`;
function referenceField(item,suggestion=''){
 return `<label>Reference<input type="text" id="reference" maxlength="16" placeholder="${suggestion||'Optional'}" value="${esc(item?.ref||suggestion)}"></label>`;
}
function readReference(item,fallback=''){
 const field=$('#reference'),ref=field.value.trim()||fallback;
 if(ref&&(/\s/.test(ref)||usedRef(data,ref,item))){
   field.oninput=()=>field.setCustomValidity('');
   field.setCustomValidity(/\s/.test(ref)?'Use a reference without spaces.':'This reference is already taken.');
   field.reportValidity();return null;
 }
 return ref;
}
function streamSelect(id,s){
 return `<label>Stream<select id="${id}">${data.streams.map(st=>`<option value="${st.id}" ${st===s?'selected':''}>${esc(st.title)}${st.hidden?' (hidden)':''}</option>`).join('')}</select></label>`;
}
function monthSelect(m){
 return `<label>Month<select id="month">${months.map((t,i)=>`<option value="${i+1}" ${m===i+1?'selected':''}>${t}${data.hiddenMonths.includes(i+1)?' (hidden)':''}</option>`).join('')}</select></label>`;
}
function bindYearLink(s,item,isYear=false){
 let current=s,parent=item?.yearGoalId||null;
 const box=$('#inspire');
 function refresh(target){
   if(current!==target){current=target;parent=current===s?item?.yearGoalId||null:null}
   modal.style.setProperty('--c',current.color);
   const warn=item&&s!==current&&(item.yearGoalId||(isYear&&linkedItems(s,item.id).length));
   box.innerHTML=(isYear?'':`<div class="label">Year goals <small>Choose one to link (optional)</small></div><div class="inspiration">${annual(current).map(t=>button('parent',icon(t.id===parent?'check':'link',15)+refLabel(t)+esc(t.title),t.id===parent?'chosen':'',ids(current,t)+' aria-pressed="'+(t.id===parent)+'"')).join('')||'<small>No year goals in this stream yet.</small>'}</div>`)+
     (warn?'<p class="warning">Moving streams removes the previous goal links.</p>':'');
   for(const b of $$('button',box))b.onclick=()=>{
     parent=parent===b.dataset.goal?null:b.dataset.goal;
     refresh(current);
     $('[data-goal="'+b.dataset.goal+'"]',box).focus({preventScroll:true});
   };
 }
 refresh(s);
 return {refresh,value:target=>target===current?parent:null};
}
function iconFields(value,choices=[],action='symbol'){
 const custom=value&&!choices.includes(value)?value:'';
 const buttons=choices.map(c=>button(action,icon(c),'',`data-symbol="${c}" aria-label="${c}" title="${c}"`)).join('');
 return `${buttons?'<div class="label">Icon</div><div class="choices icons">'+buttons+'</div>':''}
 <label class="emojiField">${buttons?'Or use one emoji':'Emoji (optional)'}<input id="emoji" type="text" autocomplete="off" placeholder="🌱" value="${esc(custom)}"></label>
 <small>Use your emoji keyboard or paste one emoji.</small>`;
}
function bindIcon(initial){
 const emoji=$('#emoji'),buttons=$$('.icons button',modal);
 let symbol=initial;
 function refresh(){
   const value=emoji.value.trim();
   emoji.setCustomValidity(!value||singleEmoji(value)?'':'Enter one emoji or clear this field.');
   for(const b of buttons){
     const chosen=!value&&b.dataset.symbol===symbol;
     b.classList.toggle('chosen',chosen);
     b.setAttribute('aria-pressed',String(chosen));
   }
 }
 emoji.oninput=refresh;
 emoji.onfocus=()=>emoji.select();
 for(const b of buttons)b.onclick=()=>{symbol=b.dataset.symbol;emoji.value='';refresh()};
 refresh();
 return {
   read(){
     refresh();
     if(emoji.validationMessage){emoji.reportValidity();return null}
     return emoji.value.trim()||symbol;
   },
   setDateKind(kind){
     if(['flag','clock'].includes(symbol))symbol=kind==='deadline'?'clock':'flag';
     refresh();
   }
 };
}
function streamForm(s,after){
 const i=data.streams.length;
 let color=s?.color||colors[i%colors.length];
 showForm(s?'Edit stream':'Add stream',titleInput(s?.title||'','Stream name')+`
 <div class="label">Color</div><div class="choices palette">${colors.map(c=>button('color','','',`style="--c:${c}" data-color="${c}" aria-label="Color ${c}"`)).join('')}<input type="color" aria-label="Custom color" value="${color}"></div>
 ${iconFields(s?.icon,symbols)}
 <div class="label">Notes</div>${editor(s?.notes||'')}`,s?'Save changes':'Add stream',()=>{
    const icon=picker.read();if(!icon)return;
    const item=s||{id:uid(),goals:[],hidden:false,expanded:false,dates:[],comments:[]};
    Object.assign(item,{title:$('#title').value.trim(),icon,color,notes:read()});
    if(!s)data.streams.push(item);
    update();
    if(!s)$('#s-'+item.id)?.scrollIntoView?.({block:'nearest'});
    if(after)after(item);
 },s?()=>confirmAction('Delete stream?',`“${s.title}” and its ${s.goals.length} goals, ${s.dates.length} key dates and ${s.comments.length} comments will be permanently deleted.`,'Delete stream',()=>{
   data.streams.splice(data.streams.indexOf(s),1);update();
 }):null);
 if(s)addMoveButton(()=>moveRoadmapItem(s));
 const read=bindEditor(modal),picker=bindIcon(symbols.includes(s?.icon)?s.icon:symbols[i%symbols.length]);
 const colorsInForm=$$('.palette button',modal),custom=$('[type=color]',modal);
 function refresh(){
   modal.style.setProperty('--c',color);
   for(const b of colorsInForm)b.classList.toggle('chosen',b.dataset.color===color);
 }
 for(const b of colorsInForm)b.onclick=()=>{color=custom.value=b.dataset.color;refresh()};
 custom.oninput=()=>{color=custom.value;refresh()};refresh();
}
function goalForm(s,m,g){
 if(!s)return streamForm(null,item=>goalForm(item,m));
 const isYear=!m;
 const suggestion=suggestRef(data,isYear);
 let current=s,done=g?.status==='done';
 showForm((g?'Edit ':'Add ')+(isYear?'year goal':'monthly goal'),`<div class="titleFields">${titleInput(g?.title||'','Goal title')}
 ${referenceField(g,suggestion.ref)}</div>

 <div class="fields"><div><div class="label">Stream</div><div class="streamPicker"><button id="pick" type="button" class="btn"></button>
 <div id="options" hidden>${data.streams.map(st=>button('choose',badge(st)+esc(st.title)+(st.hidden?' (hidden)':''),'',ids(st))).join('')}</div></div></div>
 ${isYear?'':monthSelect(m)}
 <div><div class="label">Status</div><button id="state" class="btn" type="button"></button></div></div>
 <div id="inspire"></div><div class="label">Notes</div>${editor(g?.notes||'')}`,g?'Save changes':'Add goal',()=>{
    const ref=readReference(g,suggestion.ref);if(!ref)return;
    const item=g||{id:uid()};
    if(ref.toUpperCase()===suggestion.ref)data[suggestion.counter]=suggestion.next;
    item.ref=ref;
    placeGoal(g?s:null,current,item);
    Object.assign(item,{title:$('#title').value.trim(),notes:read(),month:isYear?null:+$('#month').value,yearGoalId:link.value(current),status:done?'done':'planned'});
    update(current.hidden?'Saved in a hidden stream':item.month&&data.hiddenMonths.includes(item.month)?'Saved in a hidden month':g?'Goal updated':'Goal added');
    if(!current.hidden&&view===0&&item.month)reveal(item.month);
    if(!current.hidden&&view===1)$('#s-'+current.id)?.scrollIntoView?.({block:'nearest'});
 },g?()=>confirmAction('Delete goal?',`“${g.title}” and its notes will be deleted.`+(isYear?' Linked items will be kept.':''),'Delete goal',()=>{
   unlink(s,g.id);s.goals.splice(s.goals.indexOf(g),1);update();
 }):null);
 if(g)addMoveButton(()=>moveRoadmapItem(current,'goals',g));
 const read=bindEditor(modal),link=bindYearLink(s,g,isYear);
 function refresh(){
   modal.style.setProperty('--c',current.color);
   $('#pick').innerHTML=badge(current)+'<span>'+esc(current.title)+'</span>'+icon('down',14);
   $('#state').innerHTML='<span class="status '+(done?'done">'+icon('check',12):'">')+'</span>'+(done?'Done':'Planned');
 }
 refresh();
 $('#pick').onclick=()=>$('#options').hidden=!$('#options').hidden;
 modal.onclick=e=>{if(!e.target.closest('.streamPicker')&&$('#options'))$('#options').hidden=true};
 for(const b of $$('#options button'))b.onclick=()=>{
   current=stream(b.dataset.stream);link.refresh(current);
   $('#options').hidden=true;refresh();
 };
 $('#state').onclick=()=>{done=!done;refresh()};
}
function inlineEdit(b,s){
 const input=document.createElement('input');
 const before=s?s.title:String(data.year);
 input.className='inlineEdit '+(s?'':'inlineYear');
 input.id=s?'streamTitle':'year';
 input.setAttribute('aria-label',s?'Stream title':'Year');
 if(!s){input.inputMode='numeric';input.maxLength=4}
 input.value=before;
 const head=b.closest('.streamHead');
 if(head)head.draggable=false;
 b.replaceWith(input);
 let cancel=false;
 input.onkeydown=e=>{
   if(e.isComposing)return;
   if(e.key==='Escape'||e.key==='Enter'){
     e.preventDefault();cancel=e.key==='Escape';input.blur();
   }
 };
 input.onblur=()=>{
   const value=input.value.trim();
   if(head)head.draggable=true;
   input.replaceWith(b);
   if(cancel||value===before)return;
   if(s){
     if(!value)return toast('A stream needs a title.');
     s.title=value;
     b.textContent=value;
     const menuButton=$('[data-act="streamMenu"]',head);
     menuButton.title='Options for '+value;
     menuButton.setAttribute('aria-label',menuButton.title);
     for(const cell of $$('.cell[data-stream="'+s.id+'"]')){
       for(const action of $$('.cellActions button',cell)){
         action.title=action.title.replace(' to '+before+' in ',()=> ' to '+value+' in ');
         action.setAttribute('aria-label',action.title);
       }
     }
   }else{
     if(!/^[1-9]\d{3}$/.test(value))return toast('Enter a four-digit year from 1000 to 9999.');
     if(setYear(data,Number(value)))toast('February 29 dates moved to February 28.');
     b.innerHTML=value+icon('edit',14);
     updateTitle();workspace.draw();
     for(const time of $$('time[datetime]'))time.setAttribute('datetime',value+time.getAttribute('datetime').slice(4));
   }
   persist();
 };
 input.focus();input.select();
}
function streamMenu(){
 menu($('[data-act="streams"]'),`<div class="menuTitle">Visible streams</div><div class="visibility">${data.streams.map(s=>button('streamOption',icon('check',15)+badge(s)+esc(s.title),s.hidden?'off':'on',ids(s)+' aria-pressed="'+!s.hidden+'"')).join('')}</div><hr>${button('allStreams','Show all streams')}${button('newStream',icon('plus',15)+'Add stream')}`);
 popup.dataset.open='streams';popup.dataset.anchor='';
}
function inspect(s,g){
 const selected=selectedGoals.get(s.id);
 if(!view&&selected===g.id)selectedGoals.delete(s.id);
 else selectedGoals.set(s.id,g.id);
 s.expanded=true;view=0;update();
 $('#s-'+s.id).scrollIntoView?.({block:'nearest'});
 if(!selectedGoals.has(s.id))return;
 const linked=linkedItems(s,g.id);
 const first=linked.map(itemMonth).filter(m=>visible().includes(m)).sort((a,b)=>a-b)[0];
 if(first)reveal(first);
 else toast(linked.length?'Linked items are in hidden months.':'No items linked to '+g.ref+'.');
}
const initialMonth=()=>visible()[Math.round(offset/($('.month')?.offsetWidth||1))]||visible()[0];
const defaultStream=()=>shown()[0]||data.streams[0];
function dateForm(s,m,item){
 if(!s)return streamForm(null,st=>dateForm(st,m));
 const date=item?.date||data.year+'-'+String(m).padStart(2,'0')+'-01';
 showForm(item?'Edit key date':'Add key date',`<div class="titleFields">${titleInput(item?.title||'','Milestone or deadline')}${referenceField(item)}</div>
 <div class="dateFields">
 <label>Type<select id="kind"><option value="milestone">Milestone</option><option value="deadline" ${item?.kind==='deadline'?'selected':''}>Deadline</option></select></label>
 <label>Date<input type="date" id="date" required min="${data.year}-01-01" max="${data.year}-12-31" value="${date}"></label>
 ${streamSelect('dateStream',s)}</div>
 <div id="inspire"></div>
 ${iconFields(item?.icon,dateSymbols,'dateIcon')}
 <label>Description<textarea id="description" rows="4" placeholder="Add details…">${esc(item?.description||'')}</textarea></label>`,
 item?'Save changes':'Add date',()=>{
   const date=$('#date').value;
   if(!validDate(date,data.year))return $('#date').reportValidity();
   save({title:$('#title').value.trim(),date,kind:$('#kind').value,description:$('#description').value});
 },item?()=>confirmAction('Delete key date?',`Remove “${item.title}” on ${dateText(item)}?`,'Delete date',()=>{
   s.dates.splice(s.dates.indexOf(item),1);update();
 }):null);
 const save=bindItemForm(s,item,'dates',$('#dateStream'));
}
function reveal(m){
 const el=$('.month[data-month="'+m+'"]');
 if(!el)return;
 const sc=$('#scroll'),left=el.getBoundingClientRect().left,rect=sc.getBoundingClientRect(),edge=rect.left+pinnedWidth();
 if(left<edge)sc.scrollLeft+=left-edge;
 else if(left+el.offsetWidth>rect.right)sc.scrollLeft+=left+el.offsetWidth-rect.right;
}
function hideMenu(){popup.hidden=true}
function menu(anchor,html){
 popup.innerHTML=html;popup.hidden=false;
 const r=anchor.getBoundingClientRect();
 popup.style.left=Math.max(8,Math.min(innerWidth-popup.offsetWidth-8,r.right-popup.offsetWidth))+'px';
 popup.style.top=(r.bottom+popup.offsetHeight+12<innerHeight?r.bottom+6:Math.max(8,r.top-popup.offsetHeight-6))+'px';
}
function exportPlan(){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 a.download='Roadmap-'+data.year+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('#load').onchange=async e=>{
 const rejected=await workspace.open(e.target);
 if(rejected.length)toast('Invalid Roadmap JSON. Skipped '+rejected.join(', ')+'.');
};
function moveRoadmapItem(from,group,item,index){
 const label=!item?'stream':group==='dates'?'key date':group==='comments'?'comment':item.month?'monthly goal':'year goal';
 const linked=item?.month===null?linkedItems(from,item.id):[];
 showForm('Move '+label,`<p id="moveSummary"></p>${workspace.destination()}
   ${item?'<label>Destination stream<select id="moveStream"></select></label>':''}
   ${linked.length?`<label>Linked items<select id="moveLinked"><option value="all">Move all ${linked.length} with this goal</option><option value="none">Leave them here and remove their links</option></select></label>`:''}
   <p class="warning" id="moveInfo"></p>`,
   'Move '+label,()=>{
     const target=workspace.target;
     const to=item&&target.streams.find(s=>s.id===$('#moveStream').value);
     const result=transfer(data,target,from,to,item,$('#moveLinked')?.value==='all');
     workspace.select(+$('#moveFile').value);
     const month=item&&itemMonth(item);
     if(item?.month===null){view=1;render()}
     if(month)reveal(month);
     $('#s-'+result.stream.id)?.scrollIntoView?.({block:'nearest'});
     const details=['Moved to '+result.stream.title];
     if(result.stream.hidden)details.push('Hidden stream');
     if(data.hiddenMonths.includes(month))details.push('Hidden month');
     if(result.adjusted)details.push('Feb 29 changed to Feb 28');
     if(result.renamed)details.push(result.renamed===1?'1 reference changed':result.renamed+' references changed');
     toast(details.join(' · '));
   });
 $('#moveSummary').textContent=item?(item.title||item.text):from.title+' · All goals, dates, comments and stream notes';
 function refresh(){
   const target=workspace.target;
   if(item){
     const select=$('#moveStream');
     select.innerHTML=target.streams.map(s=>`<option value="${s.id}">${esc(s.title)}${s.hidden?' (hidden)':''}</option>`).join('')+
       `<option value="">New stream · ${esc(from.title)}</option>`;
     select.value=target.streams.find(s=>s.title===from.title)?.id||'';
   }
   const info=[];
   if(item?.yearGoalId)info.push('This move removes the year goal link.');
   const moving=item?[item,...linked]:streamItems(from);
   if(data.year!==target.year&&moving.some(x=>x.date))info.push('Key dates use the destination year. February 29 becomes February 28 when needed.');
   if(moving.some(x=>x.ref&&usedRef(target,x.ref)))info.push('References already in use will be reassigned.');
   $('#moveInfo').textContent=info.join(' ');
 }
 workspace.bindDestination(index,refresh);
}
function changeMonth(m){
 if(!data.hiddenMonths.includes(m)&&visible().length===1)return toast('Keep at least one month visible.');
 data.hiddenMonths=data.hiddenMonths.includes(m)?data.hiddenMonths.filter(n=>n!==m):[...data.hiddenMonths,m];
 update();
}
function monthMenu(){
 menu($('[data-act="months"]'),`<div class="menuTitle">Visible months</div><div class="monthMenu">${months.map((t,i)=>button('monthOption',icon('check',15)+t,visible().includes(i+1)?'on':'off','data-month="'+(i+1)+'" aria-pressed="'+visible().includes(i+1)+'"')).join('')}</div><hr>${button('allMonths','Show all months')}`);
}
function reorder(s,index){
 data.streams.splice(data.streams.indexOf(s),1);data.streams.splice(index,0,s);update();
}
const aboutDialog=$('#aboutDialog');
$('#about').onclick=()=>aboutDialog.showModal();
$('#aboutDialog button').innerHTML=icon('close');
$('#aboutDialog button').onclick=()=>aboutDialog.close();
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');
 if(!b||(b.closest('dialog')&&b.dataset.act!=='cancel'))return;
 const {act,stream:id,goal:gid,month}=b.dataset,s=stream(id),g=goal(s,gid);
 const option=(a,i,t,cl='',attrs='')=>button(a,icon(i,16)+t,cl,attrs);
 const old=!popup.hidden&&popup.dataset.open===act&&popup.dataset.anchor===(id||'')&&!popup.contains(b);
 hideMenu();popup.dataset.open=act;popup.dataset.anchor=id||'';
 if(old)return;
 switch(act){
 case 'cancel':modal.close();break;
 case 'view':view=+b.dataset.view;render();break;
 case 'year':case 'rename':inlineEdit(b,s);break;
 case 'streams':streamMenu();break;
 case 'streamOption':s.hidden=!s.hidden;update();streamMenu();break;
 case 'hideStream':s.hidden=true;update('Stream hidden · Restore it under Streams');break;
 case 'allStreams':for(const st of data.streams)st.hidden=false;update();break;
 case 'align':inspect(s,g);break;
 case 'addComment':commentForm(s,+month);break;
 case 'editComment':{
   const comment=s.comments.find(c=>c.id===b.dataset.comment);
   commentForm(s,comment.month,comment);break;
 }
 case 'addDate':dateForm(s||defaultStream(),+month||initialMonth());break;
 case 'editDate':dateForm(s,null,s.dates.find(item=>item.id===b.dataset.date));break;
 case 'files':menu(b,option('newFile','plus','New roadmap')+option('export','download','Export JSON')+option('import','upload','Open JSON files…')+
   '<hr><div class="menuTitle">Print roadmap</div>'+
   option('printA4','print','A4 landscape…')+option('printSlides','report','16:9 presentation PDF…')+
   '<p class="printHint">Includes goals and colored comments for all streams and months, even hidden ones. Choose Save as PDF in the print dialog for slides.</p><hr>'+
   option('reset','reset','Reset this roadmap…','red'));break;
 case 'printA4':case 'printSlides':
   prepareRoadmapPrint(act==='printSlides');
   window.print();break;
 case 'export':exportPlan();break;
 case 'import':$('#load').click();break;
 case 'newFile':workspace.create(blank(data.year));break;
 case 'reset':confirmAction('Reset this roadmap?','This permanently clears all streams, key dates, goals, comments and notes in this tab. Export a copy first to keep your work.','Reset roadmap',()=>workspace.replace(blank(data.year)));break;
 case 'months':monthMenu();break;
 case 'hide':changeMonth(+month);break;
 case 'monthOption':changeMonth(+month);monthMenu();popup.dataset.open='months';break;
 case 'allMonths':data.hiddenMonths=[];update();break;
 case 'prev':case 'next':$('#scroll').scrollBy({left:(act==='prev'?-1:1)*$('.month').getBoundingClientRect().width*3,behavior:'smooth'});break;
 case 'newStream':streamForm();break;
 case 'editStream':streamForm(s);break;
 case 'streamMenu':{
   const pos=shown().indexOf(s);
   menu(b,option('editStream','edit','Edit stream','',ids(s))+(workspace.multiple?option('moveStream','arrowRight','Move to file…','',ids(s)):'')+option('newYearGoal','target','Add year goal','',ids(s))+option('hideStream','hide','Hide stream','',ids(s))+'<hr>'+option('up','up','Move up','',ids(s)+(pos?'':' disabled'))+option('lower','lower','Move down','',ids(s)+(pos===shown().length-1?' disabled':'')));break;
 }
 case 'moveStream':moveRoadmapItem(s);break;
 case 'up':case 'lower':reorder(s,data.streams.indexOf(shown()[shown().indexOf(s)+(act==='up'?-1:1)]));break;
 case 'collapseGoals':
   for(const st of shown()){st.expanded=false;selectedGoals.delete(st.id)}
   update();break;
 case 'showGoals':{
   const fromTable=view===1;
   s.expanded=fromTable||!s.expanded;
   if(!s.expanded)selectedGoals.delete(s.id);
   view=0;update();
   if(fromTable)$('#s-'+id).scrollIntoView?.({block:'nearest'});
   break;
 }
 case 'add':goalForm(defaultStream(),view?null:initialMonth());break;
 case 'newYearGoal':goalForm(s,null);break;
 case 'addCell':goalForm(s,+month);break;
 case 'editGoal':goalForm(s,g.month,g);break;
 case 'toggle':g.status=g.status==='done'?'planned':'done';update();break;
 case 'print':window.print();break;
 case 'notes':
   notesOpen=!notesOpen;layoutNotes();
   if(view===0)window.onresize();
   if(notesOpen)$('#yearNotes .rich').focus({preventScroll:true});
   else $('[data-act="notes"]').focus({preventScroll:true});
   break;
 case 'expand':$('#yearNotes').classList.toggle('expanded');$('#yearNotes .rich').focus({preventScroll:true});break;
 }
});
document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target)&&!e.target.closest('[data-act="months"],[data-act="streams"],[data-act="files"],[data-act="streamMenu"]'))hideMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideMenu();if(!$('dialog[open]')){
 const notes=$('#yearNotes');
 if(notes.classList.contains('expanded'))notes.classList.remove('expanded');
 else if(narrowNotes.matches&&!notes.hidden){notesOpen=false;layoutNotes()}
}}});
window.addEventListener('scroll',()=>{hideMenu();pinBoardHeader()},{passive:true});
window.addEventListener('resize',pinBoardHeader);
function clearDrag(){
 document.querySelectorAll('.drop,.dragging,.fileDrop').forEach(el=>el.classList.remove('drop','dragging','fileDrop'));drag=null;
 document.body.classList.remove('fileDragging');
}
document.addEventListener('dragstart',e=>{
 const el=e.target.closest('[draggable=true]');if(!el)return;
 const {goal,comment,date,stream}=el.dataset;
 if(workspace.multiple)document.body.classList.add('fileDragging');
 drag={stream,annual:el.matches('.targetRow,.sideItem'),group:goal?'goals':comment?'comments':date?'dates':null,id:goal||comment||date};
 e.dataTransfer.setData('text/plain',drag.id||stream);
 e.dataTransfer.effectAllowed='move';el.classList.add('dragging');
});
function destination(e){
 return workspace.dropTarget(e.target)||(!drag.annual&&e.target.closest(drag.group?'.cell':'.streamHead,.cell,.annualCell,.goalSide'));
}
document.addEventListener('dragover',e=>{
 if(!drag)return;
 $$('.drop,.fileDrop').forEach(el=>el.classList.remove('drop','fileDrop'));
 const dest=destination(e);if(!dest)return;
 e.preventDefault();
 if(dest.hasAttribute('data-file')){dest.classList.add('fileDrop');return}
 dest.classList.add('drop');
 const sc=$('#scroll');
 if(e.clientY>window.innerHeight-64)window.scrollBy(0,16);
 else if(e.clientY<$('.corner').offsetHeight+30)window.scrollBy(0,-16);
 if(sc&&drag.group){
   const r=sc.getBoundingClientRect();
   if(e.clientX>r.right-35)sc.scrollLeft+=24;
   else if(e.clientX<r.left+pinnedWidth()+35)sc.scrollLeft-=24;
 }
});
document.addEventListener('drop',e=>{
 if(!drag)return;
 e.preventDefault();const dest=destination(e);
 if(dest){
   const from=stream(drag.stream),to=stream(dest.dataset.stream);
   if(dest.hasAttribute('data-file')){
     const {group,id}=drag;
     clearDrag();
     return moveRoadmapItem(from,group,group&&from[group].find(item=>item.id===id),+dest.dataset.file);
   }
   if(drag.group){
     const item=from[drag.group].find(a=>a.id===drag.id),month=+dest.dataset.month;
     const lost=item.yearGoalId&&from!==to;
     const label={goals:'Goal',comments:'Comment',dates:'Key date'}[drag.group];
     let adjusted=false;
     if(item.date){
       const day=Number(item.date.slice(8)),last=new Date(Date.UTC(data.year,month,0)).getUTCDate();
       adjusted=day>last;
       item.date=data.year+'-'+String(month).padStart(2,'0')+'-'+String(Math.min(day,last)).padStart(2,'0');
     }else item.month=month;
     placeItem(from,to,drag.group,item);
     update(label+' moved'+(adjusted?' to '+dateText(item):'')+(lost?' · Year goal unlinked':''));
   }else reorder(from,data.streams.indexOf(to));
 }
 clearDrag();
});
document.addEventListener('dragend',clearDrag);
render();
