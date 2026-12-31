const $=(q,root=document)=>root.querySelector(q);
const $$=(q,root=document)=>[...root.querySelectorAll(q)];
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function hrefOf(value){
 let v=value.trim();
 if(/^www\./i.test(v))v='https://'+v;
 if(!/^(https?:\/\/|mailto:)/i.test(v))return '';
 try{return new URL(v).href}catch{return ''}
}
function autoLink(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];
 while(walker.nextNode())if(!walker.currentNode.parentElement?.closest('a'))nodes.push(walker.currentNode);
 for(const n of nodes){
   const parts=[];let last=0;
   for(const hit of n.data.matchAll(/\b(?:https?:\/\/|www\.)[^\s<>"']+[^\s.,;:!?<>"')\]]/gi)){
     const url=hrefOf(hit[0]);if(!url)continue;
     const a=document.createElement('a');
     a.href=url;a.textContent=hit[0];a.target='_blank';a.rel='noopener noreferrer';
     parts.push(n.data.slice(last,hit.index),a);last=hit.index+hit[0].length;
   }
   if(parts.length)n.replaceWith(...parts,n.data.slice(last));
 }
}
// Reconstruct only formatting and trusted attributes, including on file import.
function clean(html,link=true){
 const t=document.createElement('template');t.innerHTML=html;
 function copy(n,dest){
   if(n.nodeType===3){dest.append(n.data);return}
   if(n.nodeType!==1||['SCRIPT','STYLE','SVG','MATH','IFRAME','OBJECT','TEMPLATE'].includes(n.tagName))return;
   let out=dest;
   if(/^(P|DIV|BR|B|STRONG|I|EM|U|S|STRIKE|H[1-3]|UL|OL|LI|A|BLOCKQUOTE)$/.test(n.tagName)){
     out=document.createElement(n.tagName);
     if(n.tagName==='A'){
       const url=hrefOf(n.getAttribute('href')||'');
       if(url){out.href=url;out.target='_blank';out.rel='noopener noreferrer'}else out=dest;
     }
     if(n.tagName==='UL'&&n.classList.contains('tasks'))out.className='tasks';
     if(n.tagName==='LI'&&n.dataset.checked==='true')out.dataset.checked='true';
     if(out!==dest)dest.append(out);
   }
   n.childNodes.forEach(child=>copy(child,out));
 }
 const root=document.createElement('div');
 t.content.childNodes.forEach(n=>copy(n,root));
 if(link)autoLink(root);
 return root.innerHTML;
}
function cleanState(d){
 for(const item of [d,...d.streams,...d.streams.flatMap(s=>s.goals)])item.notes=clean(item.notes);
 return d;
}
function editor(value,label='Notes'){
 const cmd=(c,l,body)=>`<button type="button" title="${l}" aria-label="${l}" data-cmd="${c}">${body}</button>`;
 return `<div class="editor"><div class="toolbar">
 <select aria-label="Text style"><option value="p">Normal text</option><option value="h2">Heading</option><option value="h3">Subheading</option><option value="blockquote">Quote</option></select><i></i>
 ${cmd('bold','Bold','<b>B</b>')}${cmd('italic','Italic','<em>I</em>')}${cmd('underline','Underline','<u>U</u>')}${cmd('strikeThrough','Strikethrough','<s>S</s>')}<i></i>
 ${cmd('insertUnorderedList','Bullet list',icon('list'))}${cmd('insertOrderedList','Numbered list',icon('ordered'))}${cmd('tasks','Checklist',icon('todo'))}<i></i>
 ${cmd('createLink','Link',icon('link',16))}${cmd('unlink','Remove link','<s>↗</s>')}</div>
 <div role="textbox" aria-multiline="true" aria-label="${label}" contenteditable="true" class="rich" data-placeholder="${label==='Year notes'?'Write your thoughts, ideas, and plans for the year…':'Add notes…'}">${value}</div></div>`;
}
function bindEditor(parent,onEdit=()=>{}){
 const box=$('.editor',parent),area=$('.rich',box),sel=()=>window.getSelection();
 let range;
 const remember=()=>{
   const s=sel();
   if(s.rangeCount&&area.contains(s.anchorNode)&&area.contains(s.focusNode)){
     range=s.getRangeAt(0).cloneRange();
     const el=s.anchorNode.nodeType===3?s.anchorNode.parentElement:s.anchorNode;
     const tag=el.closest('h2,h3,blockquote')?.tagName.toLowerCase()||'p';
     $('select',box).value=tag;
     for(const b of $$('[data-cmd]',box)){
        const c=b.dataset.cmd;
        const active=listCommands.includes(c)?listKind(el.closest('ul,ol'))===c:
          ['bold','italic','underline','strikeThrough'].includes(c)&&document.queryCommandState?.(c);
        b.classList.toggle('active',active);
     }
   }
 };
 const restore=()=>{
   const saved=range?.cloneRange();
   area.focus({preventScroll:true});
   if(saved&&area.contains(saved.commonAncestorContainer))setEditorRange(saved);
   else if(!sel().rangeCount||!area.contains(sel().anchorNode))sel().collapse(area,area.childNodes.length);
 };
 const changed=()=>{remember();onEdit(clean(area.innerHTML,false))};
 const recognize=()=>{
   const s=sel();
   if(!s.isCollapsed||!area.contains(s.anchorNode))return;
   const mark=document.createElement('span');
   s.getRangeAt(0).insertNode(mark);
   autoLink(area);
   s.collapse(mark.parentNode,[...mark.parentNode.childNodes].indexOf(mark));
   mark.remove();area.normalize();remember();
 };
 area.oninput=e=>{
   if(e.inputType==='insertParagraph'){
     const item=sel().anchorNode&&elementOf(sel().anchorNode).closest('ul.tasks>li');
     if(item)delete item.dataset.checked;
   }
   if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'||/\s$/.test(e.data||''))recognize();
   changed();
 };
 area.onblur=()=>{if(!box.matches(':hover')){autoLink(area);onEdit(clean(area.innerHTML))}};
 area.onkeyup=area.onmouseup=remember;
 area.onpaste=e=>{
   e.preventDefault();
   const h=e.clipboardData.getData('text/html');
   const html=h?clean(h):clean(esc(e.clipboardData.getData('text/plain')).replaceAll('\n','<br>'));
   insertPaste(area,'insertHTML',html,changed);
 };
 area.ondrop=e=>e.preventDefault();
 area.onkeydown=e=>{
   if(e.key==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing){
     const s=sel();
     if(s.rangeCount&&area.contains(s.getRangeAt(0).commonAncestorContainer)&&
        moveOutline(area,s.getRangeAt(0).cloneRange(),e.shiftKey)){
       e.preventDefault();changed();
     }
     return;
   }
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();linkDialog()}
 };
 area.onclick=e=>{
   const li=e.target.closest('li'),a=e.target.closest('a');
   if(li?.matches('ul.tasks>li')&&e.clientX<li.getBoundingClientRect().left+21){
     e.preventDefault();
     li.dataset.checked==='true'?delete li.dataset.checked:li.dataset.checked='true';
     changed();
   }
   if(a){
     e.preventDefault();
     if(e.metaKey||e.ctrlKey)window.open(a.href,'_blank','noopener,noreferrer');
     // VS Code opens any link whose click reaches the window.
     else{e.stopPropagation();linkDialog(a)}
   }
 };
 function linkDialog(a){
   remember();
   const saved=range?.cloneRange();
   const p=$('#promptBox');
   p.innerHTML=`<h2 id="promptTitle">Link</h2><label>Web address<input type="text" id="url" placeholder="https://…" value="${esc(a?.href||'')}"></label><p class="error"></p><footer>${a?'<a class="btn" target="_blank" rel="noopener noreferrer" href="'+esc(hrefOf(a.href))+'">Open link ↗</a>':''}<div class="spacer"></div><button id="stop">Cancel</button><button class="primary" id="apply">Apply</button></footer>`;
   p.showModal();
   $('#stop').onclick=()=>p.close();
   $('#url').onkeydown=e=>{if(e.key==='Enter')$('#apply').click()};
   $('#apply').onclick=()=>{
     const raw=$('#url').value.trim(),url=hrefOf(raw.includes(':')?raw:'https://'+raw);
     if(!url){$('.error',p).textContent='Enter an HTTP, HTTPS, or mailto address.';return}
     p.close();range=saved;restore();
     if(a)a.href=url;
     else if(sel().isCollapsed)document.execCommand('insertHTML',false,'<a href="'+esc(url)+'">'+esc(raw)+'</a>&nbsp;');
     else document.execCommand('createLink',false,url);
     changed();
   };
 }
 $('select',box).onchange=e=>{const tag=e.target.value;restore();document.execCommand('formatBlock',false,tag);changed()};
 // Save the live selection before the browser changes focus to a toolbar control.
 const toolbar=$('.toolbar',box);
 toolbar.onpointerdown=remember;
 toolbar.onmousedown=e=>{remember();if(e.target.closest('button'))e.preventDefault()};
 toolbar.onclick=e=>{
   const c=e.target.closest('button')?.dataset.cmd;if(!c)return;
   if(area.contains(sel().anchorNode)&&!sel().isCollapsed)remember();
   restore();
   if(c==='createLink')return linkDialog();
   if(listCommands.includes(c)){
     const selected=sel().getRangeAt(0).cloneRange();
     if(!area.contains(selected.commonAncestorContainer))return;
     formatOutline(area,selected,c);
   }else document.execCommand(c);
   changed();
 };
 return ()=>clean(area.innerHTML);
}
