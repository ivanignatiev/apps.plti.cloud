// VS Code owns the file, tabs, save state and toolbar. The website uses web.js instead.
const saveStatus=()=>{},headerAction=()=>{};
const heading=()=>`<h1>${['Roadmap','Year goals','Year report'][view]} ${data.year}</h1>`;
function renderHeader(){
 host.status('Roadmap '+data.year,'Roadmap '+data.year);
}
function editSettings(){
 showForm('Roadmap settings',`<label>Year<input id="planYear" type="text" inputmode="numeric" required pattern="[1-9][0-9]{3}" maxlength="4" title="A year from 1000 to 9999" value="${data.year}"></label>
   <p>Goals stay in their months. Key dates move to the same day in the new year.</p>`,'Apply',()=>{
   update(setYear(data,Number($('#planYear').value))?'February 29 dates moved to February 28.':'');
 });
}
const newPlan=()=>blank();
host.commands={
 roadmap:()=>showView(0),
 goals:()=>showView(1),
 report:()=>showView(2),
 settings:editSettings,
 print:()=>host.pick([
   ['Print roadmap · A4 landscape',()=>printRoadmap(false)],
   ['Print roadmap · 16:9 presentation PDF',()=>printRoadmap(true)],
   // Printing outside the matrix view prints the page itself.
   ['Print report',()=>{const previous=view;showView(2);printPage();showView(previous)}]
 ]),
};
