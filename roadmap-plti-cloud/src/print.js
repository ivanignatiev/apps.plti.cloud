// Print from the plan so scrolling, hidden months and collapsed columns don't affect the matrix.
function printStatus(done){
 return `<span class="printStatus${done?' complete':''}" aria-label="${done?'Done':'Planned'}">${done?icon('check',13):''}</span>`;
}
function printGoals(s,m){
 return goalsFor(s,m).map(g=>`<div class="printGoal">
   ${printStatus(g.status==='done')}<div>${esc(g.title)}<small>${refLabel(g)}${linkLabel(s,g)}</small></div>
 </div>`).join('');
}
function quarterTable(q){
 const start=(q-1)*3,ms=[start+1,start+2,start+3];
 const labels=ms.map(m=>`<th scope="col" class="printMonth">
   ${scenes[m-1].replaceAll('sky','printSky')}<span>${months[m-1]}</span></th>`).join('');
 const rows=data.streams.map(s=>`<tr style="--c:${s.color}">
   <th scope="row"><div class="printStream">${badge(s)}${esc(s.title)}</div></th>
   ${[null,...ms].map(m=>`<td>${m?commentsFor(s,m,true):''}${printGoals(s,m)}</td>`).join('')}
 </tr>`).join('');
 return `<section><table>
   <colgroup><col style="width:16%"><col style="width:24%"><col span="3"></colgroup>
   <thead><tr><th colspan="5"><div class="printTitle">
     <strong>Q${q}</strong> ${data.year} Roadmap
     <div class="spacer"></div><span>${printStatus(false)} Planned</span>
     <span>${printStatus(true)} Done</span><span>${icon('link',16)} Year goal</span>
   </div></th></tr>
   <tr><th scope="col">Streams</th><th scope="col">Year goals</th>${labels}</tr></thead>
   <tbody>${rows||'<tr><td colspan="5">No streams yet</td></tr>'}</tbody>
 </table></section>`;
}
function prepareRoadmapPrint(slides=false){
 $('#printRoadmap')?.remove();
 const root=document.createElement('div');
 root.id='printRoadmap';
 const paper=slides?'1280px 720px':'A4 landscape',margin=slides?'32px':'10mm';
 root.innerHTML=`<style>@page{size:${paper};margin:${margin}}</style>`+[1,2,3,4].map(quarterTable).join('');
 document.body.append(root);

 // Measure the printable area at full size, keeping the same type scale across quarters.
 // Beyond the readable minimum, let tables paginate with repeating column headers.
 root.style.width=`calc(${slides?'1280px':'297mm'} - 2 * ${margin})`;
 root.style.height=`calc(${slides?'720px':'210mm'} - 2 * ${margin})`;
 const tables=$$('table',root),limit=root.clientHeight-5;
 const tallest=()=>Math.max(...tables.map(t=>t.offsetHeight));
 const min=slides?14:12;
 for(let size=min+5;size>=min;size--){
   root.classList.toggle('compact',size<=min+2);
   root.style.fontSize=size+'px';
   if(tallest()<=limit)break;
 }
 if(data.streams.length){
   const extra=Math.min(24,Math.floor((limit-tallest())/(2*data.streams.length)));
   if(extra>0)root.style.setProperty('--extra',extra+'px');
 }
 root.style.removeProperty('width');
 root.style.removeProperty('height');
}
window.addEventListener('beforeprint',()=>{
 if(view===0&&!$('#printRoadmap'))prepareRoadmapPrint();
});
window.addEventListener('afterprint',()=>$('#printRoadmap')?.remove());
