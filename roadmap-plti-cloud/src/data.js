const schema = /* SCHEMA */;
const symbols=schema.properties.streams.items.properties.icon.anyOf[0].enum;
const colors=['#8756dc','#367be5','#18996c','#df8b16','#e6638a','#16a6b0','#e5623c','#7166d9','#577187'];
const months='January February March April May June July August September October November December'.split(' ');
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const blank=(year=new Date().getFullYear())=>({version:4,nextYearRef:1,nextMonthRef:1,year,notes:'',hiddenMonths:[],streams:[]});
const dateSymbols=schema.properties.streams.items.properties.dates.items.properties.icon.anyOf[0].enum;
const refOrder=new Intl.Collator(undefined,{numeric:true,sensitivity:'accent'});
const byRef=(a,b)=>a.ref&&b.ref?refOrder.compare(a.ref,b.ref):Number(!!b.ref)-Number(!!a.ref);
const goalsFor=(s,month)=>s.goals.filter(g=>g.month===month).sort(byRef);
const annual=s=>goalsFor(s,null);
const streamItems=s=>[...s.goals,...s.comments,...s.dates];
const linkedItems=(s,id)=>streamItems(s).filter(item=>item.yearGoalId===id);
const itemMonth=item=>item.date?Number(item.date.slice(5,7)):item.month;
function example(){
 const d=blank();
 const samples=[
  ['Personal',['Explore three new places','Make more time for creativity'],[
    [1,'Plan Japan trip',0,1,'<p>Compare spring train routes and hotels.</p>'],[1,'Start journaling'],
    [2,'Book flights',0,1], [3,'Pottery workshop',1,0,'<p>Look for a weekend workshop.</p>'],
    [4,'Japan trip',0,0,'<ul class="tasks"><li data-checked="true">Reserve rail passes</li><li>Pack bags</li><li>Download maps</li></ul>'],
    [6,'Weekend in Lisbon',0],[8,'Go camping'],[10,'Visit Copenhagen',0],[12,'Family gathering']
  ]],
  ['Business',['Launch my studio','Grow to 10 clients','Publish a newsletter'],[
    [1,'Define Q1 strategy',0,1,'<p>Prioritize the studio launch and first two clients.</p>'],
    [2,'Launch website',0,1],[2,'Pitch 5 clients'],[3,'Onboard first client',1,0,'<ul class="tasks"><li data-checked="true">Send proposal</li><li>Schedule kickoff</li></ul>'],
    [4,'Start newsletter',2],[5,'Host a webinar',1,0,'<p>Invite a guest speaker.</p>'],[6,'Review Q2 results'],[7,'Find a partner',1],[9,'Run a workshop',1],[11,'Plan next year']
  ]],
  ['Health',['Run a half marathon','Build a strength routine'],[
    [1,'Join a gym',1,1],[2,'Run 5 km',null,1],[3,'Strength training',1],[4,'Run 10 km',0],
    [5,'Try yoga'],[6,'Half marathon',0],[9,'Join a running club'],[11,'Trail run',0]
  ]],
  ['Learning',['Reach B1 in Spanish','Read 12 books'],[
    [1,'Start Spanish',0,1],[2,'Read Atomic Habits',1,0,'<p>Write down three habits to try.</p>'],[3,'Finish A1 course',0],[5,'Join a book club',1],[6,'Language exchange',0],[8,'Finish A2 course',0],[12,'Take B1 exam',0]
  ]]
 ];
 samples.forEach(([title,targets,items],i)=>{
    const goals=targets.map(t=>({title:t,id:uid(),month:null,notes:'',status:'planned',yearGoalId:null}));
    for(const [month,t,parent,done,notes=''] of items)goals.push({title:t,id:uid(),month,notes,status:done?'done':'planned',yearGoalId:goals[parent]?.id||null});
    for(const g of goals)g.ref=formatRef(!g.month,g.month?d.nextMonthRef++:d.nextYearRef++);
    d.streams.push({id:uid(),title,hidden:false,expanded:false,dates:[],comments:[],color:colors[i],icon:symbols[i],goals,notes:''});
 });
 d.streams[0].comments.push({id:uid(),month:2,text:'Spring flights are cheaper midweek.'});
 d.streams[0].dates.push({id:uid(),date:d.year+'-04-08',title:'Flight to Tokyo',kind:'milestone',icon:'plane',description:'Arrive in time for cherry blossom season.'});
 d.streams[1].dates.push({id:uid(),date:d.year+'-03-31',title:'Quarterly review',kind:'deadline',icon:'clock',description:'Send results to the team.'});
 d.streams[2].dates.push({id:uid(),date:d.year+'-06-14',title:'Race day',kind:'milestone',icon:'flag',description:''});
 return d;
}
function formatRef(isYear,n){
 return (isYear?'Y':'M')+String(n).padStart(2,'0');
}
function usedRef(d,ref,except){
 return d.streams.some(s=>streamItems(s).some(item=>item!==except&&item.ref?.toUpperCase()===ref.toUpperCase()));
}
function suggestRef(d,isYear){
 const counter=isYear?'nextYearRef':'nextMonthRef';
 const next=n=>n===schema.properties[counter].maximum?1:n+1;
 let number=d[counter];
 while(usedRef(d,formatRef(isYear,number)))number=next(number);
 return {counter,next:next(number),ref:formatRef(isYear,number)};
}
function validDate(value,year){
 const date=new Date(value+'T00:00:00Z');
 return value.startsWith(year+'-')&&Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
function setYear(d,year){
 let adjusted=false;
 for(const s of d.streams)for(const item of s.dates){
   item.date=year+item.date.slice(4);
   if(!validDate(item.date,year)){item.date=year+'-02-28';adjusted=true}
 }
 d.year=year;
 return adjusted;
}
// A flag pair, keycap, skin tone or joined sequence can be one visible icon.
function singleEmoji(value){
 if(!value||value.length>128)return false;
 const emoji=/^(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}\uFE0F?\p{Emoji_Modifier}?)*(?:[\u{E0020}-\u{E007E}]+\u{E007F})?)$/u;
 if(!emoji.test(value))return false;
 return !Intl.Segmenter||Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(value)).length===1;
}
// Validator for the subset of JSON Schema used by the published file format.
// Returns the first problem with its location, or an empty string.
function mismatch(x,r,at=''){
 const name=at||'the file';
 const expect=text=>name+' must be '+text;
 if(r.anyOf){
   const problems=r.anyOf.map(a=>mismatch(x,a,at));
   return problems.includes('')?'':problems.join(' or ');
 }
 if(r.enum)return r.enum.includes(x)?'':expect('one of '+r.enum.join(', '));
 if('const' in r)return r.const===x?'':expect(JSON.stringify(r.const));
 switch(r.type){
 case 'boolean':return typeof x==='boolean'?'':expect('true or false');
 case 'null':return x===null?'':expect('null');
 case 'string':
   if(typeof x!=='string')return expect('a string');
   if(r.format==='single-emoji'&&!singleEmoji(x))return expect('one emoji');
   return !r.pattern||new RegExp(r.pattern).test(x)?'':expect('text that matches '+r.pattern);
 case 'integer':return Number.isInteger(x)&&x>=r.minimum&&x<=r.maximum?'':expect(`an integer from ${r.minimum} to ${r.maximum}`);
 case 'object':{
   if(x===null||typeof x!=='object'||Array.isArray(x))return expect('an object');
   const missing=r.required.find(k=>!Object.hasOwn(x,k));
   if(missing)return name+' is missing '+missing;
   for(const k of Object.keys(x)){
     if(!Object.hasOwn(r.properties,k))return name+' has an unknown field '+k;
     const problem=mismatch(x[k],r.properties[k],at?at+'.'+k:k);
     if(problem)return problem;
   }
   return '';
 }
 case 'array':
   if(!Array.isArray(x))return expect('an array');
   if(r.maxItems&&x.length>r.maxItems)return expect(`an array of at most ${r.maxItems} items`);
   if(r.uniqueItems&&new Set(x).size!==x.length)return expect('an array without duplicates');
   for(const [i,v] of x.entries()){
     const problem=mismatch(v,r.items,at+'['+i+']');
     if(problem)return problem;
   }
   return '';
 default:return name+' has an unsupported type';
 }
}
function validate(d){
 const ensure=(ok,problem)=>{if(!ok)throw Error('Not a valid Roadmap version 4 plan: '+problem+'.')};
 const problem=mismatch(d,schema);
 ensure(!problem,problem);
 const seen=new Set(),refs=new Set();
 for(const [i,s] of d.streams.entries()){
   const parents=new Set(annual(s).map(g=>g.id));
   const at='streams['+i+'] '+s.title+': ';
   for(const item of s.dates)ensure(validDate(item.date,d.year),at+item.date+' is not a date in '+d.year);
   for(const item of [s,...streamItems(s)]){
     if(item.ref){
       const key=item.ref.toUpperCase();
       ensure(!refs.has(key),at+'the reference '+item.ref+' is used more than once');
       refs.add(key);
     }
     ensure(!seen.has(item.id),at+'the id '+item.id+' is used more than once');
     seen.add(item.id);
     ensure(!item.yearGoalId||itemMonth(item),at+'the year goal '+item.id+' must have a null yearGoalId');
     ensure(!item.yearGoalId||parents.has(item.yearGoalId),at+item.id+' links to '+item.yearGoalId+', which is not a year goal in this stream');
   }
 }
 return d;
}
function placeItem(from,to,group,item){
 if(from&&from!==to){
   from[group].splice(from[group].indexOf(item),1);
   item.yearGoalId=null;
   if(group==='goals'&&item.month===null)unlink(from,item.id);
 }
 if(!to[group].includes(item))to[group].push(item);
}
const placeGoal=(from,to,g)=>placeItem(from,to,'goals',g);
function unlink(s,id){
 for(const item of linkedItems(s,id))item.yearGoalId=null;
}

// Prepare a detached stream so copies of the same backup can safely exchange items.
function transfer(source,target,from,to,item,includeLinked){
 const whole=!item;
 const moving=new Set(whole?streamItems(from):[item,...(includeLinked?linkedItems(from,item.id):[])]);
 const groups=['goals','dates','comments'];
 const incoming={...from,hidden:false};
 for(const group of groups)incoming[group]=from[group].filter(x=>moving.has(x)).map(x=>({...x}));
 if(!whole)Object.assign(incoming,{id:uid(),expanded:false,notes:''});
 const adjusted=setYear({streams:[incoming]},target.year);

 // Remap colliding IDs together, including every link to a moved annual goal.
 const taken=new Set(target.streams.flatMap(s=>[s.id,...streamItems(s).map(x=>x.id)]));
 const remap=new Map();
 for(const x of [incoming,...streamItems(incoming)]){
   const old=x.id;
   if(taken.has(old))x.id=uid();
   taken.add(x.id);
   remap.set(old,x.id);
 }
 const draft={...target,streams:[...target.streams,incoming]};
 let renamed=0;
 for(const x of streamItems(incoming)){
   if(x.yearGoalId)x.yearGoalId=remap.get(x.yearGoalId)||null;
   if(x.ref&&usedRef(draft,x.ref,x)){
     const suggestion=suggestRef(draft,x.month===null);
     x.ref=suggestion.ref;draft[suggestion.counter]=suggestion.next;
     renamed++;
   }
 }
 validate(draft);

 if(whole)source.streams.splice(source.streams.indexOf(from),1);
 else{
   if(item.month===null&&!includeLinked)unlink(from,item.id);
   for(const group of groups)from[group]=from[group].filter(x=>!moving.has(x));
 }
 if(to){
   for(const group of groups)to[group].push(...incoming[group]);
 }else target.streams.push(incoming);
 target.nextYearRef=draft.nextYearRef;
 target.nextMonthRef=draft.nextMonthRef;
 return {stream:to||incoming,adjusted,renamed};
}
