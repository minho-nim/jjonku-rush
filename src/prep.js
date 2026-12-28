// Draw the changing ingredients in a common 580 x 320 coordinate system.
const prep=$('prep'),bench=$('bench'),board=$('board'),mat=$('mat');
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
function skillet(){
  let fire='';
  for(let x=144;x<445;x+=32)fire+=line('M'+x+' 247q-21 19 0 34q25 -9 0 -34Z','#ed7531',4,'#ffe65a');
  return picture('0 0 580 320',
    ellipse(285,274,197,30,'#ab582641')+
    ellipse(285,254,176,48,'#dc7350',rim,6)+ellipse(285,240,181,43,'#ffad7a',rim,5)+fire+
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
    arrow(53,160,180)+arrow(520,160,0),'prepArt');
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
    return group('class="portion" transform="translate('+x+' 0) scale('+scale+')"',draw);
  }).join('');
}
function stretchArt(n){
  const filling=ellipse(0,6,83,59,'#82922a',rim,5)+ellipse(0,-4,78,51,'#bece40')+strands(54,61,33);
  // Each portion sits on its own sheet. As the edges fold in the opening narrows.
  const sheet=ellipse(0,12,103,92,'#85432f',rim,6)+ellipse(0,2,100,88,'#b96342')+
    line('M-80 -24Q-63 -62 -25 -68M-10 -70h9','#f49967',8);
  const folds=line('M-84 -23Q-68 -2 -47 6M-46 -61Q-42 -39 -22 -23M63 -51Q55 -25 34 -18M67 43Q53 19 31 16M-8 73Q-19 44 -7 26','#813c29',7)+
    line('M-74 -25Q-60 -11 -48 -9M-35 -60L-24 -39M58 46L39 30','#f69561',6);
  return picture('0 0 580 320',cuttingBoard()+
    group('transform="translate(290 149)" style="--s0:#87972d;--s1:#d5e765;--s2:#ffd879;--s3:#bdc541"',
      portions(n,ellipse(0,86,102,22,'#954d333a')+group('class="sheet"',sheet)+
        group('class="folds" opacity="0"',folds)+group('class="core"',filling)))+
    group('id="leftPull"',arrow(75,150,180))+
    group('id="rightPull"',arrow(505,150,0))+
    group('id="pinch" opacity="0"',arrow(63,150,0)+arrow(517,150,180)),'prepArt');
}
function pressing(){
  return gesture?.press!==undefined?performance.now()-gesture.press:0;
}
function drawSkin(p){
  const cfg=counterRules,ms=pressing();
  const t=Math.min(1,ms/cfg.sealMax);
  const size=1+(p.left+p.right)*.24*(1-t);
  const offset=38*(p.right-p.left);
  const n=p.portions.length;
  mat.querySelectorAll('.portion').forEach((part,i)=>{
    // On a crowded board stretch the two outside edges, keeping the fillings centred.
    const edge=i===0?-p.left:i===n-1?p.right:0;
    const shift=n===1?offset:(1-t)*edge*24;
    const stretch=n===1?size:1+Math.abs(shift)/105;
    const lift=n===1?1:1+.3*(size-1);
    part.querySelector('.sheet').setAttribute('transform','translate('+shift+' 0) scale('+stretch+' '+lift+')');
    part.querySelector('.core').setAttribute('transform','scale('+(1-.95*t)+')');
    part.querySelector('.folds').setAttribute('opacity',t*1.5);
  });
  $('leftPull').style.opacity=p.sealing||p.left>=1?0:1;
  $('rightPull').style.opacity=p.sealing||p.right>=1?0:1;
  $('pinch').style.opacity=p.sealing&&!ms?1:0;
  if(!p.sealing)return;
  const good=ms>=cfg.sealMin&&ms<=cfg.sealMax;
  const label=ms>cfg.sealMax?'너무 얇아요':good?'지금 떼요!':ms?'꾹…':'꾹 눌러 감싸기';
  const title=board.querySelector('.stationTitle');
  if(title.textContent!==label)title.textContent=label;
  board.dataset.pressure=good?'good':ms>cfg.sealMax?'late':'early';
  board.style.setProperty('--press',Math.min(100,100*ms/cfg.sealDuration)+'%');
  if(good&&!gesture.cued){gesture.cued=true;sfx('ready')}
}
function rollingArt(n){
  return picture('0 0 580 320',cuttingBoard()+
    '<circle cx="290" cy="154" r="117" fill="none" stroke="#bb7544" stroke-width="6" stroke-dasharray="5 16"/>'+
    '<circle id="trail" cx="290" cy="154" r="117" pathLength="1" fill="none" stroke="#fff6be" stroke-width="9" transform="rotate(-90 290 154)"/>'+
    group('class="cue"',arrow(407,154,90)+arrow(173,154,-90))+
    group('id="rollBall"',portions(n,ellipse(0,60,83,23,'#99542055')+
      group('class="rollSkin"',ellipse(0,0,82,76,'#88402e',rim,6)+ellipse(0,-7,77,65,'#bb6845')+
        line('M-60 -30Q-48 -53 -26 -56M-14 -58h6','#fda976',9)+
        line('M-43 20Q0 48 51 7','#a74d35',6)+
        group('class="seam"',ellipse(0,0,58,48,'#a8bc38','#753b23',5)+
          group('style="--s0:#93a629;--s1:#ffec8b;--s2:#c0d544;--s3:#efb84c"',strands(38,37,28)))))),'prepArt');
}
bench.innerHTML=skillet();
let gesture=null;
function drawPrep(p){
  const {stage,progress:t}=p;
  const button=stage?board:prep;
  button.querySelector('.meter i').style.transform='scaleX('+t+')';
  const pos=gesture?.task===p&&gesture.stage===stage?gesture:null;
  if(stage===0){
    const x=pos?Math.min(1,Math.max(-1,(pos.x-290)/175)):Math.sin(t*Math.PI*3)*.72;
    const y=pos?Math.min(196,Math.max(112,pos.y)):166;
    $('spatula').setAttribute('transform','translate('+(280+145*x)+' '+y+') rotate('+(31+x*17)+')');
    $('shreds').setAttribute('transform','translate('+(280+18*x)+' 149) skewX('+(-x*12)+')');
    const hue=46-t*20;
    for(let i=0;i<4;i++)$('shreds').style.setProperty('--s'+i,'hsl('+hue+' 91% '+(70+i*6-t*26)+'%)');
  }else if(stage===1){
    drawSkin(p);
  }else{
    const angle=pos?Math.atan2(pos.y-154,pos.x-290):t*2*Math.PI;
    $('rollBall').setAttribute('transform','translate('+(290+Math.cos(angle)*42)+' '+(154+Math.sin(angle)*30)+')');
    mat.querySelectorAll('.rollSkin').forEach(el=>el.setAttribute('transform','rotate('+(angle*57.296)+') scale('+(1.15-t*.15)+' '+(.85+t*.15)+')'));
    mat.querySelectorAll('.seam').forEach(el=>el.setAttribute('transform','scale('+((1-t)*(p.chewy ? .25 : .78))+')'));
    $('trail').setAttribute('stroke-dasharray',t+' 1');
  }
}
function renderStations(g){
  const p=g.board,n=p?.portions.length||0;
  const stage=p?.stage||0;
  const key=g.batches+'-'+stage+'-'+n;
  if(board.dataset.key!==key){
    board.dataset.key=key;
    board.dataset.stage=stage;
    mat.innerHTML=stage===2?rollingArt(n):stage===1?stretchArt(n):picture('0 0 580 320',
      cuttingBoard()+'<circle cx="290" cy="150" r="84" fill="none" stroke="#c08047" stroke-width="6" stroke-dasharray="6 17"/>'+
      line('M278 117Q317 117 318 153Q316 187 281 183Q253 181 257 150Q260 129 282 134Q297 137 296 153','#c08047',7),'prepArt');
    const title=stage?(stage===1?'피 늘리기':'굴리기')+' · '+n+'알':'피 늘리기 · 굴리기';
    board.querySelector('.stationTitle').textContent=title;
    board.setAttribute('aria-label',title);
    if(!p)board.querySelector('.meter i').style.transform='scaleX(0)';
  }
  prep.disabled=!g.canCook;
  board.disabled=!p||!!g.fever||n+g.tray.filter(Boolean).length>3;
  if(prep.dataset.progress!==String(g.fire.progress)){
    prep.dataset.progress=g.fire.progress;
    drawPrep(g.fire);
  }
  if(board.classList.contains('sealing')!==!!p?.sealing){
    board.classList.toggle('sealing',!!p?.sealing);
    if(p?.sealing){
      const {sealMin,sealMax,sealDuration}=counterRules;
      board.style.setProperty('--from',100*sealMin/sealDuration+'%');
      board.style.setProperty('--to',100*sealMax/sealDuration+'%');
      board.setAttribute('aria-label','도마를 꾹 누르고 초록 구간에서 손 떼기');
    }
  }
  const progress=key+'-'+p?.progress;
  if(p?.sealing&&gesture?.press!==undefined)drawSkin(p);
  if(p&&board.dataset.progress!==progress){
    board.dataset.progress=progress;
    drawPrep(p);
  }
}
function prepGuide(g){
  const p=g.prep;
  if(p.stage===0)return '팬을 좌우로 쓸어 한 알 볶아요';
  if(p.stage===1){
    if(p.sealing)return '도마를 꾹 누르고 초록에서 떼요';
    if(p.left>=1)return '오른쪽으로 피를 쭉 당겨요!';
    if(p.right>=1)return '왼쪽으로 피를 쭉 당겨요!';
    return g.canCook?'더 볶거나 도마에서 피를 양쪽으로 쭉!':'도마에서 피를 양쪽으로 늘려요';
  }
  return (p.portions.length===1?'동글동글! ':p.portions.length+'알을 함께! ')+'도마에 원을 그려요';
}
function point(e,stage){
  const box=(stage?mat:bench).firstElementChild.getBoundingClientRect();
  const scale=Math.min(box.width/580,box.height/320);
  return {x:290+(e.clientX-box.left-box.width/2)/scale,y:160+(e.clientY-box.top-box.height/2)/scale};
}
function tapPrep(stage=kitchen.game.prep.stage){
  if(state.view!=='cafe'||state.paused||dragging)return;
  kitchen.tap(stage);sfx('take');handleEvents();
}
// Two pointers may stretch one sheet. No other task shares this gesture.
function cancelPrep(){
  gesture=null;
  if(kitchen?.game.board?.sealing)drawSkin(kitchen.game.board);
}
function finger(e,p){
  return {id:e.pointerId,task:p,stage:p.stage,...point(e,p.stage),pull:0,moved:false,
    startX:e.clientX,startY:e.clientY,mark:Math.floor(p.progress*4)};
}
function startPrep(e){
  if(e.button!==0||dragging||state.paused||this.disabled)return;
  const p=this===prep?kitchen.game.fire:kitchen.game.board;
  if(!p)return;
  if(gesture){
    if(p.stage!==1||p.sealing||gesture.task!==p||gesture.second||gesture.id===e.pointerId)return;
    gesture.second=finger(e,p);
    gesture.paired=gesture.second.paired=true;
  }else{
    gesture=finger(e,p);
    if(p.sealing){
      gesture.press=performance.now();
      tipLeft=0;
      sfx('stretch');
    }
  }
  this.setPointerCapture(e.pointerId);
}
function activeFinger(e){
  if(gesture?.id===e.pointerId)return gesture;
  if(gesture?.second?.id===e.pointerId)return gesture.second;
}
function movePrep(e){
  const g=activeFinger(e);
  if(!g||state.paused||!kitchen||g.press!==undefined)return;
  const p=g.task;
  if(g.stage!==p.stage||p.sealing||p!==(g.stage?kitchen.game.board:kitchen.game.fire))return;
  const {x,y}=point(e,g.stage),dx=x-g.x,dy=y-g.y;
  if(!g.moved&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<(e.pointerType==='touch'?6:3))return;
  // A continuous sweep starts the next portion only on the return stroke.
  if(g.finishedDirection){
    if(dx*g.finishedDirection>=0){g.x=x;return}
    g.finishedDirection=0;
  }
  g.moved=true;
  if(p.stage===0)kitchen.work(0,Math.abs(dx)/730,null,{min:Math.min(x,g.x),max:Math.max(x,g.x)});
  else if(p.stage===1){
    // Pull outwards from the centre. A sweep back through the centre can stretch both ends.
    const right=dx>0;
    const dist=right?Math.max(0,x-Math.max(290,g.x)):Math.max(0,Math.min(290,g.x)-x);
    if(dx&&right!==g.right){g.pull=0;g.right=right}
    g.pull+=dist;
    const reach=g.paired?80:126;
    kitchen.work(1,dist/reach,right?'right':'left',{length:g.pull*126/reach});
  }else{
    const a=Math.atan2(g.y-154,g.x-290),b=Math.atan2(y-154,x-290);
    const rotation=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const arc=Math.abs(rotation);
    if(Math.hypot(x-290,y-154)>33&&Math.hypot(g.x-290,g.y-154)>33&&arc<2.2)
      kitchen.work(2,arc/(Math.PI*1.75),null,{radius:Math.hypot(x-290,y-154),clockwise:rotation>0});
  }
  g.x=x;g.y=y;
  if(!p.sealing&&g.stage===p.stage&&p===(g.stage?kitchen.game.board:kitchen.game.fire)){
    const mark=Math.floor(p.progress*4);
    if(mark!==g.mark){sfx(['cook','stretch','roll'][g.stage]);g.mark=mark}
    drawPrep(p);
  }else{
    handleEvents();
    if(!g.stage&&kitchen.game.canCook){
      g.task=kitchen.game.fire;
      g.finishedDirection=Math.sign(dx);
      g.mark=0;
    }
  }
}
for(const station of [prep,board]){
  station.onpointerdown=startPrep;
  station.onpointermove=movePrep;
  station.onpointerup=e=>{
    const g=activeFinger(e);
    if(!g)return;
    movePrep(e);
    const ms=pressing();
    if(gesture===g)gesture=g.second||null;
    else gesture.second=null;
    if(g.press!==undefined){
      if(ms<140&&g.task.taps===2)kitchen.tap(1);
      else kitchen.seal(ms);
      handleEvents();
    }else if(!g.moved&&!g.paired)tapPrep(g.stage);
  };
  station.onpointercancel=station.onlostpointercapture=e=>{if(activeFinger(e))cancelPrep()};
  station.onclick=e=>{if(!e.detail)tapPrep(station===prep?0:kitchen.game.board?.stage)};
}
