// Outline commands shared by every rich text editor.
const listCommands=['insertUnorderedList','insertOrderedList','tasks'];
const elementOf=node=>node.nodeType===3?node.parentElement:node;
function listKind(list){
 if(!list)return '';
 if(list.tagName==='OL')return 'insertOrderedList';
 return list.classList.contains('tasks')?'tasks':'insertUnorderedList';
}
function newList(kind){
 const list=document.createElement(kind==='insertOrderedList'?'ol':'ul');
 if(kind==='tasks')list.className='tasks';
 return list;
}
function setEditorRange(range){
 const selection=window.getSelection();
 selection.removeAllRanges();
 selection.addRange(range);
}
// Keep the endpoints in the text while list items move between parents.
// Inserting the end first also works when both ends are in one text node.
function markRange(range){
 const start=document.createElement('span'),end=document.createElement('span');
 const point=range.cloneRange();
 if(!range.collapsed){
   point.collapse(false);point.insertNode(end);
 }
 const first=range.cloneRange();
 first.collapse(true);first.insertNode(start);
 return {start,end,restore(){
   const parent=start.parentNode,last=end.parentNode;
   const index=node=>Array.prototype.indexOf.call(node.parentNode.childNodes,node);
   const from=index(start);start.remove();
   const to=last?index(end):from;end.remove();
   const next=document.createRange();
   next.setStart(parent,from);next.setEnd(last||parent,to);
   setEditorRange(next);
 }};
}
function listItems(range){
 const common=elementOf(range.commonAncestorContainer);
 const list=common.closest('ul,ol');
 if(!list)return [];
 const items=[...list.children].filter(li=>li.tagName==='LI'&&range.intersectsNode(li));
 // A selection ending at the start of the next row doesn't include that row.
 const last=items.at(-1);
 if(items.length>1&&range.endOffset===0&&last.contains(range.endContainer)){
   const prefix=document.createRange();prefix.selectNodeContents(last);
   prefix.setEnd(range.endContainer,0);
   if(!prefix.toString())items.pop();
 }
 return items;
}
function splitList(items,kind){
 const list=items[0].parentElement,tail=list.cloneNode(false);
 while(items.at(-1).nextElementSibling)tail.append(items.at(-1).nextElementSibling);
 const replacement=document.createDocumentFragment();
 if(kind){
   const next=newList(kind);
   next.append(...items);replacement.append(next);
 }else{
   for(const li of items){
     const block=document.createElement('div');
     while(li.firstChild)block.append(li.firstChild);
     replacement.append(block);li.remove();
   }
 }
 if(tail.children.length)replacement.append(tail);
 list.after(replacement);
 if(!list.children.length)list.remove();
}
// Select-all and drag selections can start between blocks instead of in text.
function textBoundaries(area,range){
 if(range.collapsed)return;
 const start=range.startContainer,end=range.endContainer;
 const first=start===area&&area.childNodes[range.startOffset];
 const last=end===area&&area.childNodes[range.endOffset-1];
 if(first&&first.nodeType===1&&first.tagName!=='BR')range.setStart(first,0);
 if(last&&last.nodeType===1&&last.tagName!=='BR')range.setEnd(last,last.childNodes.length);
}
function anchorItems(items,range){
 const first=items[0],last=items.at(-1);
 if(!first.contains(range.startContainer))range.setStart(first,0);
 if(!last.contains(range.endContainer))range.setEnd(last,last.childNodes.length);
}
function moveOutline(area,range,outdent){
 textBoundaries(area,range);
 const items=listItems(range);
 if(!items.length)return false;
 const first=items[0],last=items.at(-1),list=first.parentElement;
 const previous=first.previousElementSibling;
 const parent=list.parentElement.closest('li');
 if(!outdent&&!previous)return true; // No previous sibling to become the parent.
 anchorItems(items,range);
 const marks=markRange(range);
 if(!outdent){
   let child=previous.lastElementChild;
   if(!child?.matches('ol,ul')||listKind(child)!==listKind(list)){
     child=list.cloneNode(false);previous.append(child);
   }
   child.append(...items);
 }else if(parent&&area.contains(parent)){
   // Leave following siblings in reading order below the promoted item.
   if(last.nextElementSibling){
     const rest=list.cloneNode(false);
     while(last.nextElementSibling)rest.append(last.nextElementSibling);
     last.append(rest);
   }
   parent.after(...items);
 }else{
   splitList(items,null);
 }
 if(!list.children.length)list.remove();
 marks.restore();
 return true;
}
// Turn hard breaks and paragraph boundaries into individual editable rows.
// Inline wrappers are copied across breaks so links and formatting survive.
function outlineRows(root,marks){
 const rows=[];
 let row=null;
 const copies=new WeakMap();
 function line(){
   row=document.createElement('div');rows.push(row);
 }
 function append(node,wrappers){
   if(!row)line();
   let dest=row;
   for(const wrapper of wrappers){
     let copy=copies.get(wrapper);
     if(!copy||copy.parentNode!==dest){
       copy=wrapper.cloneNode(false);copies.set(wrapper,copy);
       dest.append(copy);
     }
     dest=copy;
   }
   dest.append(node);
 }
 function visit(node,wrappers=[]){
   if(node===marks.start||node===marks.end){append(node,wrappers);return}
   if(node.nodeType===3){
     node.data.split(/\r\n?|\n/).forEach((text,i)=>{
       if(i)line();
       if(text)append(document.createTextNode(text),wrappers);
     });
   }else if(node.nodeType===1){
     if(node.matches('ul,ol')){
       row=null;rows.push(node);
     }else if(node.matches('p,div,h1,h2,h3,blockquote')){
       row=null;
       for(const child of [...node.childNodes])visit(child,wrappers);
       if(!node.hasChildNodes()&&!row)line();
       row=null;
     }else if(node.tagName==='BR'){
       if(!row)line();
       row=null;
     }else{
       for(const child of [...node.childNodes])visit(child,[...wrappers,node]);
     }
   }
 }
 for(const node of [...root.childNodes])visit(node);
 return rows;
}
function formatOutline(area,range,kind){
 textBoundaries(area,range);
 const items=listItems(range);
 if(items.length){
   anchorItems(items,range);
   const marks=markRange(range);
   splitList(items,listKind(items[0].parentElement)===kind?null:kind);
   marks.restore();return;
 }
 const marks=markRange(range);
 // Limit reconstruction to the affected run of paragraphs or inline nodes.
 const block=n=>n.nodeType===1&&n.matches('p,div,h1,h2,h3,blockquote,ul,ol');
 function top(n){while(n.parentNode!==area)n=n.parentNode;return n}
 let first=top(marks.start),last=top(marks.end.parentNode?marks.end:marks.start);
 if(!block(first))while(first.previousSibling&&!block(first.previousSibling))first=first.previousSibling;
 if(!block(last))while(last.nextSibling&&!block(last.nextSibling))last=last.nextSibling;
 const stop=last.nextSibling,source=document.createDocumentFragment();
 for(let node=first;node!==stop;){
   const next=node.nextSibling;source.append(node);node=next;
 }
 const rows=outlineRows(source,marks);
 const from=rows.findIndex(r=>r.contains(marks.start));
 let to=marks.end.parentNode?rows.findIndex(r=>r.contains(marks.end)):from;
 if(to>from){
   const prefix=document.createRange();prefix.selectNodeContents(rows[to]);
   prefix.setEndBefore(marks.end);
   if(!prefix.toString())to--;
 }
 const output=document.createDocumentFragment(),list=newList(kind);
 rows.forEach((row,i)=>{
   if(i<from||i>to){output.append(row);return}
   if(!list.parentNode)output.append(list);
   if(row.matches('ul,ol')){
     list.append(...row.childNodes);
   }else{
     const li=document.createElement('li');
     li.append(...row.childNodes);
     if(!li.textContent)li.append(document.createElement('br'));
     list.append(li);
   }
 });
 area.insertBefore(output,stop);
 marks.restore();
}
