// Draw the changing ingredients in a common 580 x 320 coordinate system.
const prep=$('prep'),bench=$('bench');
const prepTitles=['카다이프 볶기','마시멜로 피 늘리기','동글동글 굴리기'];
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
function stretchArt(){
  return picture('0 0 580 320',cuttingBoard()+
    ellipse(290,211,156,25,'#ab582632')+
    '<path id="skin" stroke="'+rim+'" stroke-width="6" fill="#ad5a3f"/>'+
    '<path id="silk" stroke="#f29063" stroke-width="9" fill="none"/>'+
    group('transform="translate(290 145)" style="--s0:#87972d;--s1:#d5e765;--s2:#ffd879;--s3:#bdc541"',
      ellipse(0,6,89,62,'#82922a',rim,5)+ellipse(0,-4,84,54,'#bece40')+strands(88,65,36))+
    group('id="leftPull"',arrow(85,154,180))+
    group('id="rightPull"',arrow(495,154,0)),'prepArt');
}
function rollingArt(){
  return picture('0 0 580 320',cuttingBoard()+
    '<circle cx="290" cy="154" r="117" fill="none" stroke="#bb7544" stroke-width="6" stroke-dasharray="5 16"/>'+
    '<circle id="trail" cx="290" cy="154" r="117" pathLength="1" fill="none" stroke="#fff6be" stroke-width="9" transform="rotate(-90 290 154)"/>'+
    group('class="cue"',arrow(407,154,90)+arrow(173,154,-90))+
    group('id="rollBall"',ellipse(0,60,83,23,'#99542055')+
      group('id="rollSkin"',ellipse(0,0,82,76,'#88402e',rim,6)+ellipse(0,-7,77,65,'#bb6845')+
        line('M-60 -30Q-48 -53 -26 -56M-14 -58h6','#fda976',9)+
        line('M-43 20Q0 48 51 7','#a74d35',6)+
        group('id="seam"',ellipse(0,0,58,48,'#a8bc38','#753b23',5)+
          group('style="--s0:#93a629;--s1:#ffec8b;--s2:#c0d544;--s3:#efb84c"',strands(38,37,28))))),'prepArt');
}
const prepArt=[skillet(),stretchArt(),rollingArt()];
let gesture=null;
function drawPrep(p){
  const stage=p.stage;
  if(prep.dataset.stage!==String(stage)){
    prep.dataset.stage=stage;
    bench.innerHTML=prepArt[stage];
    prep.setAttribute('aria-label',prepTitles[stage]);
    Array.from($('steps').children).forEach((el,i)=>{
      el.className=i===stage?'now':i<stage?(p.made[i]?'done':'missed'):'';
      el.textContent=i<stage?(p.made[i]?['바삭!','쫀득!'][i]:'아쉬워'):[ '카다이프 볶기','피 늘리기','굴리기'][i];
    });
  }
  const t=p.progress;
  $('progress').firstElementChild.style.transform='scaleX('+t+')';
  const pos=gesture?.stage===stage?gesture:null;
  if(stage===0){
    const x=pos?Math.min(1,Math.max(-1,(pos.x-290)/175)):Math.sin(t*Math.PI*3)*.72;
    const y=pos?Math.min(196,Math.max(112,pos.y)):166;
    $('spatula').setAttribute('transform','translate('+(280+145*x)+' '+y+') rotate('+(31+x*17)+')');
    $('shreds').setAttribute('transform','translate('+(280+18*x)+' 149) skewX('+(-x*12)+')');
    const hue=46-t*20;
    for(let i=0;i<4;i++)$('shreds').style.setProperty('--s'+i,'hsl('+hue+' 91% '+(70+i*6-t*26)+'%)');
  }else if(stage===1){
    const l=162-p.left*99,r=418+p.right*99;
    $('skin').setAttribute('d','M'+l+' 150 Q'+l+' 88 '+(l+54)+' 101 C230 119 221 56 290 60 C370 56 349 119 '+(r-54)+' 101 Q'+r+' 88 '+r+' 150 Q'+r+' 206 '+(r-43)+' 193 C349 176 380 240 290 237 C210 240 230 176 '+(l+43)+' 193 Q'+l+' 206 '+l+' 150Z');
    $('silk').setAttribute('d','M'+(l+18)+' 148 Q'+(l+18)+' 108 196 126 M384 126 Q'+(r-18)+' 108 '+(r-18)+' 148');
    $('leftPull').style.opacity=p.left>=1?0:1;
    $('rightPull').style.opacity=p.right>=1?0:1;
  }else{
    const angle=pos?Math.atan2(pos.y-154,pos.x-290):t*2*Math.PI;
    $('rollBall').setAttribute('transform','translate('+(290+Math.cos(angle)*42)+' '+(154+Math.sin(angle)*30)+')');
    $('rollSkin').setAttribute('transform','rotate('+(angle*57.296)+') scale('+(1.15-t*.15)+' '+(.85+t*.15)+')');
    $('seam').setAttribute('transform','scale('+(1-t)+')');
    $('trail').setAttribute('stroke-dasharray',t+' 1');
  }
}
function prepGuide(p){
  if(p.taps)return '박자를 맞춰 톡톡! 탭이나 스페이스로 계속';
  if(p.stage===0)return '팬 양 끝까지 쓱쓱! 넓게 볶으면 바삭해요';
  if(p.stage===1)return p.left>=1?'오른쪽으로 피를 쭉 당겨요!':p.right>=1?'왼쪽으로 피를 쭉 당겨요!':'양쪽을 한 번씩 길게 당기면 쫀득해요';
  return '점선을 따라 한 방향으로 동그랗게 굴려요';
}
function point(e){
  const box=bench.firstElementChild.getBoundingClientRect();
  const scale=Math.min(box.width/580,box.height/320);
  return {x:290+(e.clientX-box.left-box.width/2)/scale,y:160+(e.clientY-box.top-box.height/2)/scale};
}
function tapPrep(){
  if(state.view!=='cafe'||state.paused||!kitchen.game.prep)return;
  kitchen.tap();sfx('take');handleEvents();
}
prep.onpointerdown=e=>{
  if(e.button!==0||gesture||state.paused||!kitchen.game.prep)return;
  e.stopPropagation();
  const p=kitchen.game.prep;
  gesture={id:e.pointerId,stage:p.stage,...point(e),pull:0,moved:false,mark:Math.floor(p.progress*4)};
  prep.setPointerCapture(e.pointerId);
};
function movePrep(e){
  const g=gesture,p=kitchen?.game.prep;
  if(!g||g.id!==e.pointerId||!p||p.stage!==g.stage||state.paused)return;
  const {x,y}=point(e),dx=x-g.x,dy=y-g.y;
  if(!g.moved&&Math.hypot(dx,dy)<9)return;
  g.moved=true;
  if(p.stage===0)kitchen.work(0,Math.abs(dx)/730,null,{min:Math.min(x,g.x),max:Math.max(x,g.x)});
  else if(p.stage===1){
    // Pull outwards from the centre. A sweep back through the centre can stretch both ends.
    const right=dx>0;
    const dist=right?Math.max(0,x-Math.max(290,g.x)):Math.max(0,Math.min(290,g.x)-x);
    if(dx&&right!==g.right){g.pull=0;g.right=right}
    g.pull+=dist;
    kitchen.work(1,dist/126,right?'right':'left',{length:g.pull});
  }else{
    const a=Math.atan2(g.y-154,g.x-290),b=Math.atan2(y-154,x-290);
    const rotation=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    const arc=Math.abs(rotation);
    if(Math.hypot(x-290,y-154)>33&&Math.hypot(g.x-290,g.y-154)>33&&arc<2.2)
      kitchen.work(2,arc/(Math.PI*1.75),null,{radius:Math.hypot(x-290,y-154),clockwise:rotation>0});
  }
  g.x=x;g.y=y;
  if(g.stage===p.stage){
    const mark=Math.floor(p.progress*4);
    if(mark!==g.mark){sfx(['cook','stretch','roll'][g.stage]);g.mark=mark}
    drawPrep(p);
  }else handleEvents();
}
prep.onpointermove=movePrep;
prep.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return;
  movePrep(e);
  if(gesture&&!gesture.moved)tapPrep();
  gesture=null;
};
prep.onpointercancel=prep.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null};
prep.onclick=e=>{if(!e.detail)tapPrep()};
