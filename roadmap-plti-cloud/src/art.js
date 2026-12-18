// Original line icons on a 24px grid.
const paths = {
  warning:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3z M12 9v5 M12 17.5v.1',
  critical:'M8 2h8l6 6v8l-6 6H8l-6-6V8z M12 7v6 M12 17v.1',
  comment:'M6 4h12q3 0 3 3v8q0 3-3 3H9l-5 4v-5q-1-1-1-3V7q0-3 3-3z M8 9h8 M8 13h5',
  arrowRight:'M4 12h16 M13 5l7 7-7 7',
  arrowLeft:'M20 12H4 M11 5l-7 7 7 7',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  roadmap:'M3 4h18v16H3z M9 4v16 M15 4v16 M3 9h18',
  target:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l6-6 M17 7V4l4-3v4h3l-4 3z',
  report:'M4 20v-8h3v8z M11 20V4h3v16z M18 20V8h3v12z',
  cloud:'M6 18a5 5 0 1 1 .3-10A7 7 0 0 1 20 10a4 4 0 0 1-1 8 M9 15l2 2 4-5',
  file:'M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7 M2 10h20',
  down:'M6 9l6 6 6-6', left:'M15 6l-6 6 6 6', right:'M9 6l6 6-6 6',
  plus:'M5 12h14 M12 5v14', close:'M6 6l12 12 M6 18 18 6',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M3 10h18 M8 3v4 M16 3v4',
  months:'M3 5h18v14H3z M9 5v14 M15 5v14',
  filter:'M3 7h3m4 0h11 M3 17h11m4 0h3 M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4.5 21v-2q0-5 7.5-5t7.5 5v2z',
  work:'M4 7h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2 M8 7V5q0-2 2-2h4q2 0 2 2v2 M2 11Q12 16 22 11 M12 12v3',
  heart:'M3 12C-1 4 8 1 12 7c5-7 14 0 8 7l-8 7-5-5 M2 13h5l2-4 3 7 2-4h3',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  home:'M3 10l9-8 9 8v11h-7v-7h-4v7H3z',
  star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
  plane:'M3 9l8 1 7-7q4-2 3 2l-7 8 1 8-2 1-3-7-5 4-3-3 5-4-5-2z',
  code:'M7 6l-6 6 6 6 M17 6l6 6-6 6 M14 3l-4 18',
  music:'M9 17V5l12-3v13 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0',
  money:'M19 6H5a2 2 0 0 1 0-4h12v4 M3 4v15q0 2 2 2h16V6 M21 11h-5v5h5',
  flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  dots:'M5 12h.1M12 12h.1M19 12h.1',
  grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
  check:'M5 12l5 5L20 6',
  notes:'M6 3h13q2 0 2 2v14q0 2-2 2H6V3 M3 7h5 M3 12h5 M3 17h5 M12 8h5 M12 12h3',
  text:'M4 6h16M4 12h16M4 18h10',
  todo:'M3 6l2 2 3-4 M3 16l2 2 3-4 M12 6h9 M12 16h9',
  link:'M10 13a5 5 0 0 1 0-7l3-3a5 5 0 0 1 7 7l-2 2 M14 11a5 5 0 0 1 0 7l-3 3a5 5 0 0 1-7-7l2-2',
  expand:'M4 10V4h6 M14 4h6v6 M20 14v6h-6 M10 20H4v-6',
  edit:'M3 21l1-5L17 3q1-1 3 1t1 3L8 20z M14 6l4 4',
  trash:'M3 6h18 M6 6l1 15h10l1-15 M9 6V3h6v3 M10 10v7 M14 10v7',
  up:'M5 11l7-7 7 7 M12 4v16', lower:'M5 13l7 7 7-7 M12 20V4',
  download:'M4 16v5h16v-5 M12 3v13 M7 11l5 5 5-5',
  upload:'M4 16v5h16v-5 M12 16V3 M7 8l5-5 5 5',
  reset:'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
  list:'M4 6h.5M4 12h.5M4 18h.5M9 6h12M9 12h12M9 18h12',
  ordered:'M3 4h1v5 M3 15q3-3 3 0l-3 4h3 M10 6h11 M10 17h11',
  snow:'M12 2v20 M3.34 7l17.32 10 M3.34 17 20.66 7 M9 4l3 3 3-3 M9 20l3-3 3 3 M4 10l4-1-1-4 M20 14l-4 1 1 4 M4 14l4 1-1 4 M20 10l-4-1 1-4',
  leaf:'M4 19C-1 1 14 9 21 3q1 23-17 16z M2 22l13-10',
  sprout:'M12 22v-6Q2 17 2 8q10-1 10 8v-4Q12 2 22 3q0 9-10 9',
  flower:'M12 7C7-4 1 8 8 10-3 9 3 21 9 15q-3 12 6 5l-1-5q10 6 7-3l-5-2c8-3 0-12-4-3 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',
  print:'M6 8V3h12v5 M6 17H2V8h20v9h-4 M6 14h12v7H6z M17 11h1',
  hide:'M3 3l18 18 M6 6l-4 6q6 9 14 6 M10 5q7-2 12 7l-3 4 M10 10a3 3 0 0 0 4 4'
};
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${['grip','dots'].includes(name)?3.3:1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

// Small, deterministic landscape illustrations. Each month fills its own column.
const seasons = [
 ['snow','#276da8','#d9edff','#93bee5','#5f96ca','#306ba4'],
 ['snow','#4e68af','#e3eafe','#a4b9e8','#748fd0','#4867a6'],
 ['sprout','#328666','#d9f3eb','#94d5bd','#63b799','#358976'],
 ['flower','#bf5386','#fbe3ef','#f2a6ca','#df7caf','#a64f81'],
 ['leaf','#498435','#e7f6d5','#aed782','#79ba69','#42834f'],
 ['sun','#b47a10','#fff1c8','#f4cd69','#ec9e44','#b86e28'],
 ['sun','#c35f1e','#ffe5be','#f5b358','#ed9041','#c76036'],
 ['sun','#b47916','#fff1c6','#edc55a','#d99341','#b06622'],
 ['leaf','#a87023','#fff0d4','#edc170','#d8933c','#99562d'],
 ['leaf','#b85125','#ffe3cc','#f6a15f','#df7036','#a94429'],
 ['leaf','#a54c43','#fce0d6','#e79678','#b96351','#833e3a'],
 ['snow','#376891','#dcedf9','#9cc4e4','#6698c4','#386e99']
];
function landscape(m){
 const [,,sky,far,mid,near]=seasons[m];
 let seed=m*23+678;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const path=(fill,d)=>`<path fill="${fill}" d="${d}"/>`;
 const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const pine=(x,y,h,c)=>`<g transform="translate(${x} ${y}) scale(${h/40})">`+path(c,'M0 -40l-7 16h3l-6 10h4l-7 11h11v5h4v-5h11l-7-11h4l-6-10h3z')+'</g>';
 const tree=(x,y,h,c)=>`<g transform="translate(${x} ${y}) scale(${h/40})">`+dot(0,-29,11,c)+dot(-6,-21,9,c)+dot(7,-20,9,c)+path(near,'M-1 0v-15l-6-8 6 6 1-13 1 11 6-5-6 8V0z')+'</g>';
 let s=`<svg class="scene" viewBox="0 0 220 96" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sky${m}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="#fffdf3"/></linearGradient></defs><rect width="220" height="96" fill="url(#sky${m})"/>`;
 const winter=m<2||m===11;
 const sx=[163,51,162,63,149,154,47,80,170,58,150,105][m];
 s+=dot(sx,winter?54:58,m>=5&&m<8?21:10,winter?'#fffef8':m===3?'#fff8e6':'#ffce66');
 for(let i=0;i<3;i++)s+=`<g opacity=".82" transform="translate(${rand()*200-15} ${36+rand()*22}) scale(${.55+rand()*.65})">${path('white','M0 5q0-5 8-5 5-12 17-3 8-3 10 5 7-1 8 3z')}</g>`;
 if(winter){
   if(m===1)s+='<g transform="translate(220 0) scale(-1 1)">';
   s+=path(far,'M0 65l24-12 10 5 27-16 20 18 14-9 29 18 16-7 14 6 30-22 36 18v32H0Z');
   s+=path('#f7fcff','M36 57l25-15 17 16-14-6-4 5-5-5-9 6 3-5z M169 57l15-11 13 7-12-2-2 5-3-3z');
   s+=path(mid,'M0 72l19-6 16 6 41-15 54 22 30-10 23 4 37-15v38H0Z');
   s+=path('#ddeffd','M0 66Q97 90 220 70v26H0Z');
   for(let i=0;i<44;i++){let x=rand()*220;s+=pine(x,87-Math.abs(110-x)/10,rand()*17+6,far)}
   s+=path('#fafdff','M0 74q60 0 117 14 53-12 103-13v21H0Z')+path('#c3def5','M0 96Q165 71 220 86v10Z');
   for(let x of [0,12,22,32,40,52,63,172,184,199,210,220])s+=pine(x,94-rand()*6,9+rand()*15+Math.pow(Math.abs(x-110)/110,3)*28,x%3?near:mid);
   s+=path('#eef8ff','M0 84q55 6 64 12H0Z M139 96q36-9 81-9v9Z');
   for(let i=0;i<48;i++)s+=dot(rand()*220,rand()*89,rand()*1.25,'white');
   if(m===1)s+='</g>';
 }else{
   const blossom=m===3, summer=m>=5&&m<8;
   if(m%2===0)s+='<g transform="translate(220 0) scale(-1 1)">';
   const colors=blossom?['#c4ddba','#93c797','#60ab7d']:[far,mid,near];
   s+=path(colors[0],'M0 65Q26 45 93 66T220 54v42H0Z')+path(colors[1],'M0 71Q61 87 124 66T220 59v37H0Z');
   if(summer){
     s+=path('#80cdd5','M0 69h220v27H0Z')+path('#50b4c6','M0 83q123 2 220-9v22H0Z');
     for(let i=0;i<22;i++)s+=`<rect x="${rand()*220}" y="${70+rand()*22}" width="${rand()*22}" height="1" fill="#ffffffaa"/>`;
     s+=path('white','M61 68l13-21v21z M76 56l7 12h-7z')+path(near,'M58 70h28l-5 4H63Z')+path(far,'M0 82q81 1 154 14H0Z M220 77l-60 19h60Z');
   }else{
     for(let i=0;i<30;i++){const x=rand()*220;s+=dot(x,73+6*Math.cos(x/44),3+rand()*5,colors[1])}
     s+=path(colors[0],'M0 63Q60 64 144 88l76-10v18H0Z');
     if(m===2||m===8){
       s+=path('#fffbed','M45 59h25v11H45z')+path('#ce7951','M40 60l7-9h19l9 9z')+path(near,'M50 63h4v5h-4z M61 63h4v7h-4z');
     }
     s+=path(colors[2],'M0 78q41 15 109 4t111-14v28H0Z');
     if(blossom){
       s+=path('#875163','M181 86l-2-24-14-15 15 10 5-16-1 24 20-15-19 20 2 16Z');
       for(let i=0;i<62;i++){let x=rand()*78-39;s+=dot(185+x,35+rand()*18+Math.abs(x)/5,rand()*10+3,[far,mid,'#ffcee0','#ef96bb'][i%4])}
     }else{
       for(let x of [0,14,30,171,187,209])s+=tree(x,84-rand()*6,rand()*28+15,x%2?far:near);
     }
     s+=path(colors[1],'M0 80q79 2 120 16H0Z');
   }
   for(let i=0;i<75;i++){let x=rand()*220,y=96-rand()*Math.abs(x-110)*.12;s+=dot(x,y,rand()*1.8,[far,'#fff9e8',mid,'#ffdc7f'][i%4])}
   if(m%2===0)s+='</g>';
   if(!blossom)s+='<path d="M92 48q4-1 6 3 2-4 6-3 M110 43q3-1 5 2 2-3 5-2" stroke="'+near+'" fill="none" stroke-width="1.3"/>';
 }
 return s+'</svg>';
}
