// Header, file menu and backups for the website. VS Code uses vscode.js instead.
function saveStatus(ok){
 $('#saveState').innerHTML=ok?icon('cloud')+'Saved locally':icon('download')+'Export to save';
 $('#saveState').classList.toggle('error',!ok);
}
const heading=()=>`<h1>${['Year roadmap','Year goals','Year report'][view]}</h1>
 ${button('year',data.year+icon('edit',14),'year','title="Edit year"')}`;
function renderHeader(){
 $('#views').innerHTML=views.map((v,i)=>button('view',icon(['roadmap','target','report'][i])+v,i===view?'selected':'',`data-view="${i}" ${i===view?'aria-current="page"':''}`)).join('');
 $('#files').innerHTML=icon('file')+' File '+icon('down',14);
}
async function exportPlan(){
 try{
   const name=await savePlanAs('Roadmap-'+data.year+'.jroadmap','Roadmap',data);
   if(name)toast('Exported '+name);
 }catch{toast('The file was not exported. Try another folder.')}
}
function headerAction(act,b){
 switch(act){
 case 'files':menu(b,option('newFile','plus','New roadmap')+option('export','download','Export…')+option('import','upload','Open files…')+
   '<hr><div class="menuTitle">Print roadmap</div>'+
   option('printA4','print','A4 landscape…')+option('printSlides','report','16:9 presentation PDF…')+
   '<p class="printHint">Includes goals and colored comments for all streams and months, even hidden ones. Choose Save as PDF in the print dialog for slides.</p><hr>'+
   option('reset','reset','Reset this roadmap…','red'));break;
 case 'printA4':case 'printSlides':printRoadmap(act==='printSlides');break;
 case 'export':exportPlan();break;
 case 'import':$('#load').click();break;
 case 'newFile':workspace.create(blank(data.year));break;
 case 'reset':confirmAction('Reset this roadmap?','This permanently clears all streams, key dates, goals, comments and notes in this tab. Export a copy first to keep your work.','Reset roadmap',()=>workspace.replace(blank(data.year)));break;
 }
}
$('#load').onchange=async e=>{
 const rejected=await workspace.open(e.target);
 if(rejected.length)toast('Invalid Roadmap file. Skipped '+rejected.join(', ')+'.');
};
$('#about').onclick=()=>$('#aboutDialog').showModal();
$('#aboutDialog button').innerHTML=icon('close');
$('#aboutDialog button').onclick=()=>$('#aboutDialog').close();
