// Draw the changing ingredients in a common 580 x 320 coordinate system.
const pot=$('pot'),melt=$('melt'),prep=$('prep'),bench=$('bench'),board=$('board'),mat=$('mat');
const arrow=(x,y,angle)=>group('class="cue" transform="translate('+x+' '+y+') rotate('+angle+')"',
  line('M-20 -9H0V-22L27 0L0 22V9H-20Z','#7c3b1c',4,'#ffdf48')+line('M6 -9L16 -1','#fff5bd',4));
function strands(n,rx,ry){
  // Interleaved, slightly curved strands keep a stable texture during each stroke.
  const paths=['','','',''];
  for(let j=0;j<n;j++){
    const a=j*2.4,r=Math.sqrt((j+.5)/n);
    const x=Math.round(rx*r*Math.cos(a)),y=Math.round(ry*r*Math.sin(a));
    const dx=Math.round(16*Math.sin(j*5.1)),dy=Math.round(10*Math.cos(j*4.9));
    paths[j%4]+='M'+(x-dx)+' '+(y-dy)+'q'+(dx+4)+' '+(dy-4)+' '+2*dx+' '+2*dy;
  }
  return paths.map((path,i)=>line(path,'#87451e88',8)+line(path,'var(--s'+i+')',4.4)).join('');
}
function kadaifBowl(){
  return group('id="supply" transform="translate(107 145)"',
    ellipse(0,83,83,14,'#8f452638')+
    line('M-92 -8 Q-78 84 0 84 Q78 84 92 -8Z',rim,6,'#85c0b3')+
    ellipse(0,-8,92,42,'#ffefce',rim,6)+ellipse(0,-8,79,33,'#c38640',rim,4)+
    group('transform="translate(0 -23)" style="--s0:#ffeead;--s1:#ffc868;--s2:#fff0ca;--s3:#ffda7d"',
      ellipse(0,1,74,36,'#e5ac4a')+strands(73,65,32))+
    line('M-23 63L-18 35L0 54L18 35L23 63','#fff7dc',9))+
    arrow(230,150,0);
}
function skillet(){
  let fire='';
  for(let x=144;x<445;x+=32)fire+=line('M'+x+' 247q-21 19 0 34q25 -9 0 -34Z','#ed7531',4,'#ffe65a');
  return picture('0 0 580 320',
    group('id="skillet"',ellipse(285,274,197,30,'#ab582641')+
    ellipse(285,254,176,48,'#dc7350',rim,6)+ellipse(285,240,181,43,'#ffad7a',rim,5)+group('id="flames"',fire)+
    line('M408 106L532 19Q558 7 569 40Q576 54 554 70L429 141Z',rim,6,'#bb6734')+
    line('M503 56l30 -22','#ffc47d',6)+ellipse(548,40,9,8,'#ffe5b1',rim,4)+
    line('M63 145V176C62 311 496 311 497 176V145Z',rim,6,'#806466')+
    ellipse(280,143,217,117,'#ddbd9b',rim,6)+ellipse(280,143,203,104,'#49393a',rim,5)+
    line('M100 141Q106 96 175 73','#957269',5)+
    group('id="shreds"',ellipse(0,0,151,67,'var(--s0)','#8e562e',5)+strands(230,158,69))+
    group('id="spatula"',line('M-19 -10L-11 -146Q0 -165 13 -146L20 -11Z',rim,5,'#ca7746')+
      line('M-2 -132V-75','#ffcb82',6)+ellipse(1,-139,5,5,'#ffe9be',rim,3)+
      line('M-36 -16Q-35 -50 0 -52Q35 -50 36 -16L40 17Q-2 32 -40 17Z',rim,5,'#eda763')+
      line('M-17 -20v21M0 -25v26M17 -20v21','#974925',6))+
    group('id="smoke"',line('M177 102q-32 -28 0 -54t0 -58M275 79q-35 -24 0 -52t0 -51M370 100q-28 -24 0 -54t0 -57','#624943',12))+
    arrow(53,160,180)+arrow(520,160,0))+
    group('id="stock"',kadaifBowl()),'prepArt');
}
function cuttingBoard(){
  return ellipse(290,281,240,24,'#ad5e373b')+
    line('M66 44Q24 44 24 81V246Q24 286 66 286H514Q556 286 556 246V81Q556 44 514 44Z',rim,6,'#c97441')+
    '<rect x="24" y="29" width="532" height="241" rx="37" fill="#ffcf8d" stroke="'+rim+'" stroke-width="6"/>'+
    '<rect x="39" y="44" width="502" height="210" rx="25" fill="#ffda99" stroke="#e2955f" stroke-width="4"/>'+
    line('M52 83h79m11 0h33m235 -15h95M81 222h73m22 0h75m211 -5h56M67 187h45m354 -70h49','#efb875',5);
}
function portions(count,draw){
  return Array.from({length:count},(_,i)=>{
    const x=(i-(count-1)/2)*145;
    const scale=[0,1,.83,.69][count];
    return group('class="portion" transform="translate('+x+' 0) scale('+scale+')"',draw());
  }).join('');
}
const roastName={soft:'덜 익음',crisp:'바삭!',uneven:'고루 저어요',burnt:'탔어요!'};
function meltingPot(icon=false){
  let pieces='';
  for(const [x,y,a] of [[199,128,-21],[284,145,25],[364,114,-7],[233,188,16],[335,186,-12]]){
    const puff='<rect x="-35" y="-26" width="70" height="55" rx="18" fill="#ffd9b4" stroke="#73381f" stroke-width="5"/>'+
      '<rect x="-33" y="-26" width="66" height="43" rx="16" fill="#fff6db"/>'+
      line('M-21 -10q4 -9 15 -7','#fff',7);
    pieces+=group('transform="translate('+x+' '+y+') rotate('+a+')"',group('class="puff"',puff));
  }
  return picture('0 0 580 320',
    ellipse(290,265,210,33,'#ad5e373b')+
    line('M116 158H47q-27 5 -14 34l93 9M464 158h69q27 5 14 34l-93 9',rim,7,'#bb5b39')+
    line('M92 132v65c0 112 396 112 396 0v-65',rim,7,'#e9744b')+
    line('M119 186q5 42 89 60','#ffba78',12)+
    ellipse(290,139,199,108,'#ffeecc',rim,6)+ellipse(290,143,179,87,'#773722',rim,6)+
    ellipse(290,153,168,74,'#a85335')+
    group('transform="translate(290 151) scale(1 .43)"',group(icon?'':'id="swirl"',
      line('M-143 0C-126 -163 132 -130 119 -5C106 90 -85 111 -79 0C-71 -79 65 -57 52 0C47 24 11 36 -5 15','#f6b47c',13)+
      line('M143 19Q118 150 -48 136','#6b3023',13)))+pieces+
    group(icon?'transform="translate(397 147) rotate(37)"':'id="ladle"',line('M-13 0L-11 -153q9 -24 24 0L14 0',rim,6,'#de8c46')+
      ellipse(0,0,29,37,'#edab66',rim,6)+ellipse(0,7,19,21,'#9a492a'))+
    (icon?'':arrow(105,137,-90)+arrow(470,140,90)),icon?'':'prepArt');
}
const fillings={
  soft:['#c3c95e','#ffe79e','#fff0ca','#e7ca87'],
  uneven:['#91a239','#ffda87','#d58d44','#fff2b6'],
  crisp:['#90b239','#f8d638','#ffef88','#c77622'],
  burnt:['#63432d','#3b221b','#251a13','#905732']
};
function filling(roast){
  const colors=fillings[roast];
  return group('style="'+colors.map((c,i)=>'--s'+i+':'+c).join(';')+'"',
    ellipse(0,4,73,52,colors[0],rim,5)+strands(57,57,33));
}
function doughArt(p){
  const n=p.portions.length;
  let pieces='';
  if(!p.shell){
    let i=0;
    pieces=n?group('transform="translate(290 150)"',portions(n,()=>{
      const portion=p.portions[i++];
      return ellipse(0,54,84,15,'#99542055')+filling(portion.roast);
    })):group('stroke="#be7539" stroke-width="5" fill="none" stroke-dasharray="11 12"',
      '<ellipse cx="178" cy="154" rx="78" ry="62"/><ellipse cx="402" cy="154" rx="78" ry="62"/>')+
      line('M270 154h40M290 134v40','#b86832',9)+
      '<g fill="#99502a" font-family="Jua" font-size="52" text-anchor="middle"><text x="178" y="173">속</text><text x="402" y="173">피</text></g>';
  }else if(!n)pieces=ellipse(290,150,138,91,'#87402b',rim,6)+ellipse(290,142,134,85,'#bb6746')+
    line('M185 116Q205 76 275 76','#fda976',9)+
    '<ellipse cx="290" cy="145" rx="74" ry="48" stroke="#ffe699" stroke-width="6" stroke-dasharray="10 14" fill="none"/>'+
    line('M260 145h60M290 119v52','#ffdf88',10);
  else{
    let i=0;
    pieces=group('transform="translate(290 150)"',portions(n,()=>{
      const portion=p.portions[i++];
      return ellipse(0,79,90,21,'#99542055')+
        group('class="rollSkin"',ellipse(0,6,99,88,'#803920',rim,6)+ellipse(0,-2,92,80,'#b7613e')+
          line('M-74 -31Q-48 -67 -20 -63M-6 -66h7','#ffab6d',8)+
          group('class="folds"',line('M-65 -26L-29 -14M-32 -59L-13 -30M55 -42L26 -21M51 39L20 12M-20 63L-9 23','#843d26',7))+
          group('class="seam"',filling(portion.roast)));
    }));
  }
  return picture('0 0 580 320',cuttingBoard()+
    (p.shell&&n&&!p.ready?'<circle id="trail" cx="290" cy="152" r="114" pathLength="1" fill="none" stroke="#fff3bc" stroke-width="10" transform="rotate(-90 290 152)"/>':'')+
    group('id="rollBall"',pieces)+
    (p.shell&&n&&!p.ready?arrow(60,154,-90)+arrow(520,154,90):''),'prepArt');
}
bench.innerHTML=skillet();
melt.innerHTML=meltingPot();
// A pointer owns one station, including its own drag preview and cancellation.
const gestures=new Map();
const stations=[prep,pot,board],surfaces=[bench,melt,mat];
const activeAt=stage=>gestures.get(stations[stage]);
const {toastMin,toastMax,toastScale}=counterRules;
prep.style.setProperty('--from',100*toastMin/toastScale+'%');
prep.style.setProperty('--to',100*toastMax/toastScale+'%');
function stationLabel(button,text){
  const title=button.querySelector('.stationTitle');
  if(title.textContent!==text){title.textContent=text;button.setAttribute('aria-label',text)}
}
function drawPan(p){
  const pos=activeAt(0);
  const ms=p.heatMs;
  const result=p.hot?kitchen.roast():p.resting?'resting':p.loaded?'loaded':'empty';
  if(prep.dataset.roast===result&&!p.hot)return;
  const t=Math.min(1,ms/toastScale);
  const color=result==='burnt'?'burnt':ms>=toastMin?'crisp':'soft';
  const x=pos?Math.min(1,Math.max(-1,(pos.x-290)/175)):Math.sin(p.progress*Math.PI*3)*.7;
  const y=pos?Math.min(196,Math.max(112,pos.y)):166;
  $('spatula').setAttribute('transform','translate('+(280+145*x)+' '+y+') rotate('+(31+x*17)+')');
  $('shreds').setAttribute('transform','translate('+(280+20*x)+' 149) skewX('+(-x*14)+')');
  for(let i=0;i<4;i++)$('shreds').style.setProperty('--s'+i,color==='burnt'?fillings.burnt[i]:
    'hsl('+(49-t*36)+' 89% '+(72+i*6-t*48)+'%)');
  prep.style.setProperty('--press',100*t+'%');
  if(prep.dataset.roast!==result){
    prep.dataset.roast=result;
    if(pos?.ghost&&!pos.ghost.hidden&&p.hot)drawIngredient(pos);
    stationLabel(prep,({empty:'카다이프 넣기',loaded:'좌우로 볶기',resting:'불 끔 · 속 1알',crisp:'지금 옮겨요!'})[result]||roastName[result]);
    if(result==='crisp')sfx('ready');
    if(result==='burnt')sfx('burn');
  }
}
function drawCircle(p){
  const t=p.progress;
  const pos=activeAt(p.stage);
  const angle=pos?Math.atan2(pos.y-150,pos.x-290):t*2*Math.PI;
  stations[p.stage].querySelector('.meter i').style.transform='scaleX('+t+')';
  if(p.stage===1){
    $('ladle').setAttribute('transform','translate('+(290+Math.cos(angle)*116)+' '+(147+Math.sin(angle)*54)+') rotate(37)');
    $('swirl').setAttribute('transform','rotate('+(angle*57.296)+')');
    melt.querySelectorAll('.puff').forEach((el,i)=>el.setAttribute('transform','scale('+Math.max(0,1-t*(1.03+i*.14))+')'));
  }else if(p.shell&&p.portions.length){
    const d=Math.sin(Math.PI*t);
    $('rollBall').setAttribute('transform','translate('+(Math.cos(angle)*26*d)+' '+(Math.sin(angle)*28*d)+')');
    mat.querySelectorAll('.rollSkin').forEach(el=>el.setAttribute('transform','rotate('+(t*360)+') scale('+(1-.14*t)+' '+(1-.09*t)+')'));
    mat.querySelectorAll('.seam').forEach(el=>el.setAttribute('transform','scale('+Math.max(0,1-t*1.15)+')'));
    mat.querySelectorAll('.folds').forEach(el=>el.setAttribute('opacity',Math.sin(Math.PI*t)));
    if(!p.ready)$('trail').setAttribute('stroke-dasharray',t+' 1');
  }
}
function renderStations(g){
  const p=g.board,n=p.portions.length;
  const key=[p.shell,p.ready,g.canPlate,...p.portions.map(v=>v.roast)].join('-');
  const fresh=board.dataset.key!==key;
  if(fresh){
    board.dataset.key=key;
    board.classList.toggle('plating',p.ready);
    board.classList.toggle('rolling',p.shell&&n&&!p.ready);
    mat.innerHTML=doughArt(p);
    board.dataset.count=n;
    const label=p.ready?(g.canPlate?'접시로!':'접시 부족'):p.shell?n?'굴리기':'속 넣기':n?'피 넣기':'도마';
    stationLabel(board,label);
    board.setAttribute('aria-label',n?label+' · '+n+'알':label);
  }
  prep.disabled=pot.disabled=board.disabled=!g.canPrep;
  drawPan(g.fire);
  if(pot.dataset.progress!==String(g.pot.progress)||fresh){
    pot.dataset.progress=g.pot.progress;
    pot.classList.toggle('melted',g.pot.ready);
    stationLabel(pot,g.pot.ready?(p.shell?'다음 피 완성':'피를 도마로!'):p.shell?'다음 피 녹이기':'마시멜로 녹이기');
    drawCircle(g.pot);
  }
  if(fresh||board.dataset.progress!==String(p.progress)){
    board.dataset.progress=p.progress;
    drawCircle(p);
  }
}
function prepGuide(g){
  const p=g.board;
  if(g.fire.hot){
    if(!g.canAdd)return '도마로 끌어 불을 끄고 팬에 보관해요';
    const r=kitchen.roast();
    if(r==='burnt')return '탔어요! 도마에 옮겨 다음 알을 준비해요';
    if(r==='crisp')return '바삭해요! 팬에서 도마로 끌어 주세요';
    return '팬을 넓게 저어 노릇해지면 도마로!';
  }
  if(p.ready)return g.canPlate?'다 굴렸어요! 빈 접시로 끌어 놓아요':'손님에게 먼저 건네 접시를 비워요';
  if(g.fire.resting&&g.canAdd)return '팬에 둔 속을 도마로 옮겨요';
  if(!p.shell&&g.pot.ready)return '녹인 피를 위쪽 도마로 끌어 주세요';
  if(p.shell&&p.portions.length){
    if(p.progress||!g.canAdd)return p.portions.length+'알을 함께! 도마에 원을 그려요';
    if(!g.fire.loaded)return '도마에 원을 그리거나 한 알 더 볶아요';
  }
  if(g.fire.loaded&&!g.fire.resting)return '팬을 좌우로 넓게 저어 볶아요';
  if(!p.shell&&(p.portions.length||g.pot.progress))return '냄비를 저어 녹인 피를 도마로 옮겨요';
  return '왼쪽 그릇을 눌러 카다이프를 넣어요';
}
function point(e,stage){
  const box=surfaces[stage].firstElementChild.getBoundingClientRect();
  const scale=Math.min(box.width/580,box.height/320);
  return {x:290+(e.clientX-box.left-box.width/2)/scale,y:160+(e.clientY-box.top-box.height/2)/scale};
}
function tapPrep(stage){
  if(state.view!=='cafe'||state.paused||dragging||gestures.size&&(stage===undefined||activeAt(stage)))return;
  kitchen.tap(stage);sfx('take');handleEvents();
}
function receiving(){
  board.classList.toggle('receiving',!!(activeAt(0)?.over||activeAt(1)?.over));
}
function cancelPrep(station){
  if(!station){
    for(const btn of stations)cancelPrep(btn);
    return;
  }
  const g=gestures.get(station);
  if(!g)return;
  g.ghost?.remove();
  gestures.delete(station);
  receiving();
  if(station===board)controls[2].forEach(b=>b.classList.remove('receiving'));
}
function inside(btn,e){
  const r=btn.getBoundingClientRect();
  return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
}
function startPrep(e){
  if(e.button!==0||dragging||state.paused||this.disabled||kitchen.game.lock||gestures.has(this))return;
  const {fire,pot:dough,board:batch}=kitchen.game;
  const p=this===prep?fire:this===pot?dough:batch;
  const {x,y}=point(e,p.stage);
  gestures.set(this,{id:e.pointerId,loading:this===prep&&!fire.loaded,task:p,stage:p.stage,x,y,min:x,max:x,moved:false,
    startX:e.clientX,startY:e.clientY,mark:Math.floor(p.progress*4)});
  tipLeft=0;
  if(this===prep&&fire.loaded&&!fire.resting){kitchen.ignite();sfx('cook')}
  this.setPointerCapture(e.pointerId);
}
function drawIngredient(g){
  if(g.loading){
    g.ghost.innerHTML=picture('-90 -72 180 144',group('style="--s0:#ffdf72;--s1:#ffcc74;--s2:#fff4c7;--s3:#ffda7d"',
      ellipse(0,0,68,37,'#eab651',rim,4)+strands(72,63,35)),'cookie');
  }else if(g.stage===0){
    g.ghost.innerHTML=picture('-85 -64 170 128',filling(kitchen.roast()),'cookie');
  }else if(g.stage===1){
    g.ghost.innerHTML=picture('-90 -67 180 134',ellipse(0,3,82,57,'#853e25',rim,5)+
      ellipse(0,-4,79,52,'#b96040')+line('M-63 -20Q-47 -46 -8 -45','#ffbc7c',8),'cookie');
  }else{
    const items=g.task.portions;
    g.ghost.innerHTML=items.map(v=>cookieImage(5,-1,true,null,v.roast)).join('');
    g.ghost.style.setProperty('--count',items.length);
    g.ghost.classList.add('batch');
  }
}
function transfer(e,g){
  if(!g.ghost){
    g.ghost=document.createElement('div');
    g.ghost.className='ingredient';
    counter.append(g.ghost);
    drawIngredient(g);
  }
  g.ghost.hidden=false;
  g.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-80%)';
  if(g.loading)return;
  if(g.stage!==2){
    g.over=inside(board,e);
    receiving();
  }else controls[2].forEach((b,i)=>b.classList.toggle('receiving',!kitchen.game.tray[i]&&inside(b,e)));
}
function movePrep(e){
  const g=gestures.get(e.currentTarget);
  if(!g||g.id!==e.pointerId||state.paused)return;
  const p=g.task;
  const {x,y}=point(e,g.stage);
  if(!g.moved&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<(e.pointerType==='touch'?6:3))return;
  g.moved=true;
  if(g.loading){
    transfer(e,g);
    return;
  }
  if(g.stage===0){
    if(inside(prep,e)){
      g.min=Math.min(g.min,x);g.max=Math.max(g.max,x);
      kitchen.work(0,Math.abs(x-g.x)/730,g);
      if(g.ghost)g.ghost.hidden=true;
      g.over=false;receiving();
    }else transfer(e,g);
  }else if(p.ready){
    if(!inside(stations[g.stage],e))transfer(e,g);
    else if(g.ghost){
      g.ghost.hidden=true;g.over=false;receiving();
      if(g.stage===2)controls[2].forEach(b=>b.classList.remove('receiving'));
    }
  }else if(p.stage===1||p.shell&&p.portions.length){
    const a=Math.atan2(g.y-150,g.x-290),b=Math.atan2(y-150,x-290);
    const rotation=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const arc=Math.abs(rotation),radius=Math.hypot(x-290,y-150);
    if(radius>30&&Math.hypot(g.x-290,g.y-150)>30&&arc<2.2)
      kitchen.work(p.stage,arc/(Math.PI*1.75),{radius,clockwise:rotation>0});
    else if(p.stage===1)kitchen.work(1,Math.abs(x-g.x)/1150);
  }
  g.x=x;g.y=y;
  if(kitchen.events.length)handleEvents();
  const mark=Math.floor(p.progress*4);
  if(mark!==g.mark){sfx(['cook','stretch','roll'][g.stage]);g.mark=mark}
  if(g.stage===0)drawPan(p);else if(!p.ready)drawCircle(p);
}
for(const station of stations){
  station.onpointerdown=startPrep;
  station.onpointermove=movePrep;
  station.onpointerup=e=>{
    const g=gestures.get(station);
    if(g?.id!==e.pointerId)return;
    movePrep(e);
    cancelPrep(station);
    if(g.loading){
      if(inside(prep,e)&&(!g.moved||point(e,0).x>210))kitchen.loadPan();
    }else if(g.stage===0&&inside(board,e))kitchen.finishPan();
    else if(g.stage===1&&g.task.ready&&inside(board,e))kitchen.pour();
    else if(g.task.ready&&g.stage===2){
      const slot=controls[2].findIndex(b=>inside(b,e));
      if(slot!==-1)kitchen.place(slot);
    }else if(!g.moved){
      // A board tap must not grab a second finger's pan or pot.
      if(station!==board||!gestures.size)kitchen.tap(g.stage);
      else if(g.task.shell&&g.task.portions.length)kitchen.work(2,.25);
    }
    handleEvents();
  };
  station.onpointercancel=station.onlostpointercapture=e=>{
    if(gestures.get(station)?.id===e.pointerId)cancelPrep(station);
  };
  station.onclick=e=>{if(!e.detail)tapPrep(stations.indexOf(station))};
}
