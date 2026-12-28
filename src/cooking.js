// All geometry stays in the same 600 by 420 drawing space, including touch input.
const rim='#552e20';
const group=(attrs,content)=>'<g '+attrs+'>'+content+'</g>';
const ellipse=(x,y,rx,ry,c,s='none',w=4)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const line=(d,c,w=4,f='none')=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
function scatter(count,x,y,rx,ry,colors,type='strand'){
  let out='';
  for(let i=0;i<count;i++){
    let r=Math.sqrt((i+.5)/count),a=i*2.4;
    let px=Math.round(x+Math.cos(a)*r*rx), py=Math.round(y+Math.sin(a)*r*ry);
    let c=colors[(i*7)%colors.length];
    if(type==='dot')out+=ellipse(px,py,1+i%3,1+i%3,c);
    else{
      const d='M-14 -1q14 '+((i%5)*3-6)+' 27 1';
      out+=group(`transform="translate(${px} ${py}) rotate(${i*i*31%180})"`,line(d,'#775120',7)+line(d,c,4));
    }
  }
  return out;
}
const greens=['#cee050','#a8c438','#f8d353','#f8f182','#99ac27'];
const shadow=ellipse(300,367,222,35,'#97482740');
const tray=shadow+ellipse(300,270,262,119,'#a0cdb6',rim,6)+ellipse(300,257,268,116,'#fffdee',rim,6)+ellipse(300,258,240,97,'#cbebd4','#81b99c',4);
const shine=line('M113 218q37 -30 94 -36m20 -4 14 -2','#fffef8',7);
function pan(melt){
  let stove=ellipse(300,355,197,41,'#92431f47')+
    line('M124 271Q104 272 104 298V343Q104 379 300 379T496 343V298Q496 271 475 271Z',rim,6,'#fb9a83')+
    ellipse(300,295,195,62,'#ffe5bd',rim,5)+ellipse(300,303,135,42,'#83503c',rim,5)+
    ellipse(300,359,20,17,'#fff9e2',rim,4)+line('M300 349v8',rim);
  let fire='';
  for(let x=160;x<=440;x+=35){
    fire+=line(`M${x} 293q-21 22 -2 36q26 -4 2 -36Z`,'#f3732c',3,'#ffda4c');
  }
  let handle=line('M411 172L543 89C584 63 608 111 573 132L449 215Z',rim,7,'#c37946')+
    line('M500 134L562 96','#f8bc79',7)+ellipse(568,109,10,8,'#ffe3b5',rim);
  let base=line('M75 192Q82 323 289 324Q496 327 515 192Z',rim,7,'#605052')+
    ellipse(295,188,221,112,'#a59286',rim,6)+ellipse(295,188,209,101,'#534044',rim,5)+
    line('M120 149Q166 99 310 96','#ba9e91',5);
  const filling=melt?meltArt():ellipse(295,207,180,76,'#bf692d')+scatter(260,295,205,167,65,['#ffe3a0','#eaa34a','#ffbf51','#fbd560']);
  return stove+group('id="fire"',fire)+handle+base+group('id="food"',filling)+
    line('M125 265Q260 346 457 268','#e8cec0',5)+
    [198,284,376].map((x,i)=>group(`class="steam" style="animation-delay:-${i*.61}s"`,line('M'+x+' 120q-25 -23 0 -48q23 -20 5 -40','#d08e59a6',13)+line('M'+x+' 120q-25 -23 0 -48q23 -20 5 -40','#ffffef',8))).join('');
}
function meltArt(){
  let bits='';
  for (let i=0;i<13;i++){
    let x=177+(i%5)*57+(i>9?58:0),y=160+Math.floor(i/5)*42;
    bits+=group(`transform="translate(${x} ${y}) rotate(${i*43%70-35})"`,line('M-24 -13V15C-24 28 24 28 24 15V-13Z','#87533e',3.5,'#ffe1cb')+ellipse(0,-13,24,10,'#fffaf2','#87533e',3.5)+line('M-14 6v4','white',5));
  }
  return ellipse(295,205,183,75,'#ae6040')+group('id="marsh"',bits+scatter(75,298,202,127,57,['#89482a','#ae6945'],'dot'))+
  line('M166 234q-16 24 67 36m14 2 18 2','#d7895b',7);
}
function mixing(){
  const bowl=line('M74 178Q81 367 300 369Q519 367 526 178Z',rim,7,'#fa9f9a')+
    line('M135 283Q298 376 476 273Q447 338 300 342Q185 342 135 283Z','none',0,'#ed7d77')+
    ellipse(300,178,226,115,'#ffeccf',rim,6)+ellipse(300,178,207,99,'#d67965','#864731',5)+
    ellipse(300,194,197,82,'#a2b72e',rim,4)+
    line('M150 212q-23 -53 82 -68M253 140l15 -2','#e0ef73',9);
  const noodle=scatter(131,301,199,154,59,['#f9c354','#f5ad44','#ffe189']);
  const paste=ellipse(300,192,169,69,'#abc83a')+scatter(145,301,196,163,63,greens)+
     line('M179 193C227 100 485 178 346 214Q247 231 253 186','#dcf273',8);
  const spoon=line('M284 197L416 31Q436 8 454 26Q466 39 450 55L322 216Z',rim,5,'#d88a4c')+
   line('M368 110l63 -77','#ffce8e',6)+ellipse(305,207,42,31,'#be733c',rim,4)+
   line('M252 210Q295 194 350 218Q309 245 251 230Z','none',0,'#adc938')+
   line('M252 210Q295 194 350 218','#e5ee85',6);
  return shadow+bowl+group('id="swirl"',noodle+group('id="paste" opacity="0"',paste))+group('id="spoon"',spoon)+
   line('M286 313Q302 296 309 318Q323 305 333 319Q336 332 308 345Q281 333 286 313Z','none',0,'#fff1d4');
}
const ball=ellipse(0,0,100,94,'#723520',rim,6)+ellipse(-3,-11,94,77,'#985033')+line('M-70 -40Q-60 -60 -29 -68m14 -2 6 -1','#e2905d',8);
function wrapArt(){
  let folds='',arrows='';
  for(let i=0;i<4;i++){
    let tr=`transform="translate(300 225) rotate(${i*90})"`;
    folds+=group(`id="fold${i}" opacity="0" `+tr,line('M-101 -60Q-60 -146 55 -115Q119 -83 27 -12Q-8 24 -53 -10Z',rim,4,'#a65637')+line('M-62 -84Q-40 -106 14 -99','#db8a5a',7));
    arrows+=group(`id="arrow${i}" `+tr,group('class="arrow"',line('M0 -166v46m-18 -17 18 17 18 -17',rim,16)+line('M0 -166v46m-18 -17 18 17 18 -17','#ffed9b',9)));
  }
  return tray+shine+ellipse(300,225,175,149,'#894024',rim,6)+ellipse(300,221,165,137,'#b16443')+
    ellipse(300,218,92,84,'#859426',rim,5)+scatter(150,300,216,78,69,greens)+folds+arrows+
    group('id="wrapped" opacity="0"',tray+group('transform="translate(300 216)"',ball));
}
function rolling(index=0){
  const [base,dark,light]=rushRules.colors[index];
  return tray+ellipse(300,259,223,84,base,dark,4)+
    scatter(240,300,259,215,78,[light,dark,dark],'dot')+
    group('id="roller" transform="translate(300 225)"',ellipse(0,72,98,23,'#4922165e')+
      group('id="spin"',ball+group('id="powder" opacity="0"',ellipse(0,0,97,91,base)+
        scatter(315,0,0,94,88,[light,dark,base],'dot'))))+
    line('M208 96h184m-160 -18 -24 18 24 18m136 -36 24 18 -24 18',rim,14)+
    line('M208 96h184m-160 -18 -24 18 24 18m136 -36 24 18 -24 18','#ffe190',8);
}
function drawStage(kind){
  document.querySelector('#art').innerHTML=({toast:()=>pan(false),melt:()=>pan(true),mix:mixing,fold:wrapArt,roll:rolling})[kind]();
}

// The recipe doubles as a visual step indicator.
function recipeIcon(i){
  const stroke='#68331e', cream='#fff7e6', green='#abcb4b';
  const icons=[
    line('M40 31L63 13Q68 12 68 19L49 39Z',stroke,4,'#df9253')+
    line('M5 31Q5 59 29 59T54 31',stroke,4,'#795957')+ellipse(29,32,24,11,'#eab358',stroke,4)+line('M14 32l9 -4 10 7 11 -5M20 36l11 -7 10 6','#fff7b7',3),
    line('M5 31Q10 61 36 59Q63 59 67 31Z',stroke,4,'#ff988a')+ellipse(36,30,31,11,green,stroke,4)+line('M34 31L54 7',stroke,9)+line('M34 31L54 7','#ffbf74',3)+line('M32 48l4 4 4 -4',cream,4),
    [0,1].map(j=>group(`transform="translate(${j?47:20} ${j?30:19}) rotate(${j?20:-13})"`,line('M-15 0v25c0 10 30 10 30 0V0',stroke,4,'#ffdfcd')+ellipse(0,0,15,7,cream,stroke,4))).join(''),
    ellipse(36,42,32,17,'#af603a',stroke,4)+ellipse(36,30,22,19,green,stroke,4)+line('M24 28l9 -5m3 12 9 -6m-1 -9 3 3','#fff193',4)+line('M5 42Q23 47 35 39Q50 46 67 42',stroke,3,'#af603a'),
    ellipse(36,36,29,24,'#a85534',stroke,4)+line('M23 34v4m25 -4v4M31 39q5 6 10 0','#47211b',4)+line('M17 27l7 -6m7 -2h1','#f7af68',4)+line('M15 42h6m29 0h6','#ffac90',4)
  ];
  return '<svg viewBox="0 0 72 68" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+icons[i]+'</svg>';
}
