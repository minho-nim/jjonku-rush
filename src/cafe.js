// Pointer paths, taps and keyboard shortcuts dispatch the same three actions.
const counter=$('counter');
const cafe=$('cafe');
const boxButton=$('box');
const boost=$('boost');
const starIcon=picture('0 0 50 50','<path d="M25 3L32 17L47 20L36 31L38 46L25 39L11 46L14 31L3 20L18 17Z" stroke="#713613" stroke-width="3.5" fill="#ffd538"/><path d="M23 17L21 21L15 22" stroke="#fff8cb" stroke-width="3"/>','prize');
$('starCount').innerHTML=starIcon.repeat(counterRules.starGoal);
function fireFever(){
  if(state.view!=='cafe'||state.paused||dragging||boost.disabled)return;
  kitchen.activate();handleEvents();
}
boost.onclick=fireFever;
const lanes=[0,1,2];
const rowNames=['guest','bowl','pan'];
const controls=rowNames.map((row,y)=>lanes.map(i=>{
  const b=document.createElement('button');
  b.type='button'; b.className=row;
  b.dataset.row=y; b.dataset.slot=i;
  b.innerHTML=[
    '<span class="ticket"></span><span class="visitor"></span><span class="badge">'+starIcon+'</span><span class="patience"><i></i></span>',
    powderBowl(i)+'<span class="bowlLabel">'+powderNames[i]+'</span>',
    stoveImage()+'<span class="bake"></span><span class="tag"></span><span class="heatline"><i></i></span>'
  ][y];
  if(y===1)b.setAttribute('aria-label',powderNames[i]+' 가루');
  $(row+'Row').append(b);
  b.addEventListener('click',e=>{if(e.detail===0)cafeAction(y,i)});
  return b;
}));
let kitchen=null,dragging=null,tipLeft=0,tipText='',lastSecond=-1;
function openCafe(){
  sfx();
  kitchen=makeCounter();
  state.paused=false;
  show('cafe');
  clearDrag();tipLeft=0;tipText='';lastSecond=-1;
  $('flecks').replaceChildren();
  counter.classList.remove('fever');
  controls.flat().forEach(b=>{b.dataset.status='';b.dataset.order=''});
  previous=performance.now();
  renderCafe();controls[2][1].focus({preventScroll:true});
}
function cafeOver(){
  const g=kitchen.game;
  clearDrag();
  show('result');
  const best=Math.max(0,Number(read('counterBest'))||0);
  save('counterBest',Math.max(best,g.score));
  $('result').querySelector('h2').textContent=g.lives===0?'손님을 놓쳤어요':g.score>best?'최고 기록!':'영업 종료!';
  $('stars').textContent=g.sales+'개 판매 · '+g.score+'점';
  $('score').textContent='최대 '+g.peak+'콤보  ·  최고 '+Math.max(best,g.score)+'점';
  $('receipt').textContent=(g.jackpots?'별 완주 '+g.jackpots+'회 · ':'')+'상자 '+g.boxes+'개 · 반반 '+g.specials+'개 · '+(g.jackpots?'':'태움 '+g.burnt+'개 · ')+'놓친 손님 '+g.lost+'명';
  $('again').focus({preventScroll:true});
  sfx(g.sales?'yay':'oops');
}
function hintCafe(text,duration=1050){
  tipLeft=duration;tipText=text;
}
function burst(b,text,kind=''){
  const e=document.createElement('span');
  e.className='burst '+kind;
  const rect=b.getBoundingClientRect();
  const pad=Math.min(innerWidth*.19,110);
  e.style.left=Math.max(pad,Math.min(innerWidth-pad,rect.left+rect.width/2))+'px';
  e.style.top=(rect.top+rect.height*.48)+'px';
  e.textContent=text;
  $('flecks').append(e);
  setTimeout(()=>e.remove(),850);
}
function handleEvents(){
  for(const evt of kitchen.events.splice(0)){
    const {type,slot:i,points,gold,special,star,jackpot}=evt;
    const pan=controls[2][i],guest=controls[0][i];
    switch(type){
      case 'end':cafeOver();return;
      case 'cook':sfx('cook');spring(pan.querySelector('.stove'));tipLeft=0;break;
      case 'pan':if(!kitchen.game.fever&&evt.status==='gold')sfx('ready');break;
      case 'take':sfx('take');tipLeft=0;break;
      case 'early':hintCafe('조금만 더 익혀요',550);break;
      case 'plain':hintCafe('가루를 먼저 묻혀요');break;
      case 'burn':burst(pan,'탔어요','bad');sfx('oops');break;
      case 'dip':{
        const dish=controls[1][i].querySelector('.dish');
        spring(dish);crumbs(dish,cafeColors[i],7,.49);
        sfx('dip');tipLeft=0;break;
      }
      case 'sold':
        delivery(guest,evt);
        burst(guest,(star?'별! ':special?'반반! ':gold?'딱 좋아! ':'')+'+'+points);
        if(jackpot){
          burst($('guide'),'별 완주! +'+counterRules.starBonus,'jackpot');
          hintCafe('별 세 개 완성! 보너스 +'+counterRules.starBonus,1500);
        }else if(star)hintCafe('별 '+kitchen.game.stars+'개! 다음 별을 찾아요',680);
        else if(kitchen.game.sales===1)hintCafe('빈 팬을 눌러 다음 쿠키를 올려요',1200);
        else if(!kitchen.game.fever)hintCafe(kitchen.game.heat===counterRules.streak-1?'한 개 더 팔면 피버 충전!':kitchen.game.chain+'콤보!',900);
        break;
      case 'charged':spring(boost);hintCafe('피버 충전! 위쪽 버튼으로 원하는 때에 써요',2200);break;
      case 'fever':
        hintCafe('별 손님 3명에게 주면 600점 추가!',1600);
        crumbs(boost,'#ff992e',12,1.15);sfx('fever');break;
      case 'cool':tipLeft=0;break;
      case 'offer':sfx('yay');hintCafe('단체 주문! 상자를 누르면 8초 도전',1800);break;
      case 'accept':sfx();hintCafe('가루를 묻혀 위쪽 상자에 담아요');break;
      case 'packed':sfx('take');spring($('boxItems'));hintCafe('쏙! 남은 맛도 채워요',650);break;
      case 'shipped':burst(boxButton,'포장 완료! +'+points);crumbs(boxButton,'#f69c27',14,1.4);spring($('cash'));sfx('jackpot');break;
      case 'late':burst(boxButton,'포장 시간 초과','bad');sfx('oops');break;
      case 'wrong':burst(guest||boxButton,'다른 맛!','bad');hintCafe('주문을 보고 가루를 다시 묻혀요');sfx('oops');break;
      case 'leave':burst(guest,'떠났어요','bad');sfx('oops');break;
      case 'away':hintCafe('빈자리예요. 다른 손님에게 주세요',800);break;
      case 'arrive':if(!kitchen.game.fever&&kitchen.game.guests[i].flavors.length===2)hintCafe('반반 주문은 가루 두 곳을 이어요',1800);break;
    }
  }
  renderCafe();
}
function tip(g){
  const hand=g.hand;
  if(!g.started&&tipLeft<=0)return '가운데 쿠키 → 딸기 → 토끼로 끌거나 톡톡!';
  if(g.lock||tipLeft>0)return tipText;
  if(g.box?.active)return '상자에 담을 맛  ·  '+g.box.flavors.filter(f=>f!==null).map(f=>powderNames[f]).join(' + ');
  if(g.box)return '상자를 누르면 도전! 8초 안에 3개 포장';
  if(hand){
    if(!hand.flavors.length)return '손님이 원하는 가루에 쿠키를 묻혀요';
    const name=hand.flavors.map(f=>powderNames[f]).join(' + ');
    return name+'  ·  주문한 손님에게 주세요';
  }
  if(g.fever)return g.stars===counterRules.starGoal?'별 완주! 피버가 끝날 때까지 2배예요':'별 손님에게 주세요! 3명을 채우면 +600점';
  if(g.heat===counterRules.streak)return '피버를 누르면 6초간 즉시 완성, 점수 2배!';
  if(g.pans.some(p=>p.state==='hot'))return '타기 전에 빨리 꺼내요!';
  if(g.guests.some(v=>v.flavors.length===2&&!v.away))return '반반 주문은 가루 두 곳을 이어요';
  if(g.pans.some(p=>['ready','gold'].includes(p.state)))return '쿠키를 잡고 가루를 거쳐 손님까지!';
  if(g.pans.some(p=>p.state==='burnt'))return '탄 팬을 누르면 새로 구워요';
  if(g.pans.some(p=>p.state==='idle'))return '빈 팬을 누르면 동시에 구울 수 있어요';
  return '금색일 때 꺼내면 30점 추가!';
}
function paintGuest(b,g,i){
  if(b.dataset.order!==String(g.id)){
    b.dataset.order=g.id;
    const t=b.querySelector('.ticket');
    const label=g.flavors.map(f=>powderNames[f]).join(' + ');
    t.classList.toggle('special',g.flavors.length===2);
    t.innerHTML=g.flavors.map(f=>cookieImage(f,-1,false)).join('<b>+</b>')+'<span>'+label+'</span>';
    b.querySelector('.visitor').innerHTML=guestImage(g.animal);
    b.setAttribute('aria-label',(i+1)+'번 손님 '+label);
  }
  const ratio=g.wait/g.total;
  b.classList.toggle('leaving',!!g.away&&!g.wait);
  b.classList.toggle('served',!!g.away&&!!g.wait);
  b.classList.toggle('impatient',!g.away&&ratio<.3);
  b.querySelector('.patience i').style.transform='scaleX('+ratio+')';
}
function paintPan(b,p,h,i){
  const held=h?.i===i;
  const key=held?'held'+h.flavors.join(''):p.state;
  if(key!==b.dataset.status){
    const f=held?h.flavors:[];
    const label={idle:'＋ 굽기',cooking:'굽는 중',gold:'지금!',ready:'완성',hot:'빨리!',burnt:'다시 굽기'}[p.state];
    b.dataset.status=key;
    b.dataset.heat=p.state;
    b.classList.toggle('carried',held);
    b.querySelector('.tag').textContent=held?(f.length?f.map(n=>powderNames[n]).join('+'):'선택 중'):label;
    b.setAttribute('aria-label',(i+1)+'번 팬 '+label);
    b.querySelector('.bake').innerHTML=p.state==='idle'?'':cookieImage(p.state==='burnt'?4:f[0]??3,f[1],p.state!=='burnt');
  }
  const r=counterRules;
  const heat=p.state==='cooking'?p.age/r.cook:1-(p.age-r.cook)/r.burn;
  b.querySelector('.heatline i').style.transform='scaleX('+Math.max(0,Math.min(1,heat))+')';
}
function paintBox(box,fever){
  boxButton.hidden=!box;
  counter.classList.toggle('shipping',!!box);
  if(!box)return;
  const key=box.flavors.join(',')+box.active+!!fever;
  if(key!==boxButton.dataset.order){
    boxButton.dataset.order=key;
    boxButton.classList.toggle('accepted',box.active);
    const reward=counterRules.boxPoints*(fever?2:1);
    $('boxLabel').textContent=(box.active?'상자에 담기':'단체 주문 받기')+'  +'+reward;
    $('boxItems').innerHTML=box.flavors.map(f=>f===null?'<b></b>':cookieImage(f,-1,false)).join('');
    $('boxItems').setAttribute('aria-label',box.flavors.filter(f=>f!==null).map(f=>powderNames[f]).join(' '));
  }
  const t=(box.active?'포장 ':'수락 ')+Math.ceil(box.time/1000)+'초';
  if($('boxTime').textContent!==t)$('boxTime').textContent=t;
  boxButton.querySelector('i').style.transform='scaleX('+box.time/(box.active?counterRules.pack:counterRules.decide)+')';
}
function renderCafe(){
  const g=kitchen.game;
  paintBox(g.box,g.fever);
  const t=Math.ceil(g.left/1000);
  if(t!==lastSecond){
    $('seconds').textContent=t+'초';lastSecond=t;
    $('seconds').classList.toggle('urgent',t<=10);
  }
  const label=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  label($('cash'),g.score+'점');
  $('cash').classList.toggle('long',g.score>=10000);
  const charged=g.heat===counterRules.streak;
  if(boost.disabled===charged)boost.disabled=!charged;
  label($('combo'),g.fever?'피버 ×2':charged?'피버 쓰기':g.chain>=2?g.chain+'콤보':g.sales+'개 판매');
  if(g.fever){
    for(const [i,icon] of Array.from($('starCount').children).entries())icon.classList.toggle('got',i<g.stars);
  }
  label($('guide'),tip(g));
  const hearts=$('lives');
  if(hearts.dataset.count!==String(g.lives)){
    hearts.dataset.count=g.lives;
    hearts.setAttribute('aria-label','남은 기회 '+g.lives+'번');
    hearts.innerHTML=lanes.map(i=>'<svg class="'+(i<g.lives?'':'lost')+'"><use href="#heart"/></svg>').join('');
  }
  $('power').style.transform='scaleX('+(g.fever?g.fever/counterRules.fever:g.heat/counterRules.streak)+')';
  counter.classList.toggle('fever',!!g.fever);
  counter.classList.toggle('intro',!g.started);
  const coat=g.hand?.flavors||[];
  boxButton.classList.toggle('match',!!g.box&&coat.length===1&&g.box.flavors.includes(coat[0]));
  for(const i of lanes){
    const guest=g.guests[i];
    const button=controls[0][i];
    if(button.classList.contains('target')!==(g.target===i)){
      button.classList.toggle('target',g.target===i);
      if(g.target===i)button.setAttribute('aria-description','별 손님');
      else button.removeAttribute('aria-description');
    }
    controls[0][i].classList.toggle('match',!guest.away&&coat.length===guest.flavors.length&&coat.every(f=>guest.flavors.includes(f)));
    paintGuest(controls[0][i],g.guests[i],i);
    paintPan(controls[2][i],g.pans[i],g.hand,i);
    controls[1][i].classList.toggle('coated',!!g.hand?.flavors.includes(i));
  }
  if(g.hand&&dragging){
    const f=g.hand.flavors,mark=f.join(':');
    if($('carry').dataset.dip!==mark){
      $('carry').innerHTML=cookieImage(f[0],f[1]);
      $('carry').dataset.dip=mark;
    }
  }
}
function cafeAction(row,i){
  if(state.view!=='cafe'||state.paused||!kitchen)return;
  if(row===-1)kitchen.pack();
  else if(row===2)kitchen.pan(i);
  else if(!kitchen.game.hand)hintCafe('팬에서 익은 쿠키를 먼저 잡아요');
  else if(row===1)kitchen.dip(i,!!dragging);
  else kitchen.serve(i);
  handleEvents();
}
boxButton.onclick=()=>{if(!dragging)cafeAction(-1)};
function clearDrag(){
  boxButton.classList.remove('aim');
  dragging=null;
  $('carry').hidden=true;
  counter.classList.remove('dragging');
  controls[0].forEach(b=>b.classList.remove('aim'));
}
// Broad targets for taps. When swiping through a row, the centre of the bowl
// counts, so a diagonal route can pass between two unrelated powders.
function dragTo(e){
  if(!dragging||dragging.id!==e.pointerId)return;
  const {x,y,boxes}=dragging;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(!dragging.moved&&Math.hypot(dx,dy)<7)return;
  dragging.moved=true;
  counter.classList.add('dragging');
  const ghost=$('carry');ghost.hidden=false;
  const offset=e.pointerType==='touch'?'-100%':'-65%';
  ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,'+offset+')';
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
  for(let j=1;j<=n;j++){
    const xx=x+dx*j/n, yy=y+dy*j/n;
    const f=boxes[1].findIndex(b=>((xx-b.x)/(b.w*.39))**2+((yy-b.y)/(b.h*.29))**2<1);
    if(f!==-1&&!dragging.visited.has(f)){
      dragging.visited.add(f);cafeAction(1,f);
    }
  }
  dragging.x=e.clientX;dragging.y=e.clientY;
  // A new order can resize the guest row in the middle of a gesture.
  if(dragging.shipping!==!boxButton.hidden){
    dragging.shipping=!boxButton.hidden;
    boxes[0]=controls[0].map(bounds);
  }
  const rect=boxButton.getBoundingClientRect();
  const overBox=!boxButton.hidden&&e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom;
  boxButton.classList.toggle('aim',overBox);
  dragging.target=overBox?3:boxes[0].findIndex(b=>Math.abs(e.clientX-b.x)<=b.w*.5&&Math.abs(e.clientY-b.y)<=b.h*.56);
  controls[0].forEach((b,i)=>b.classList.toggle('aim',i===dragging.target));
}
function bounds(btn){
  const {left,top,width:w,height:h}=btn.getBoundingClientRect();
  return {x:left+w/2,y:top+h/2,w,h};
}
cafe.onpointerdown=e=>{
  const b=e.target.closest('button');
  if(!b||e.button!==0||dragging||state.paused)return;
  const row=+b.dataset.row,i=+b.dataset.slot;
  cafeAction(row,i);
  const g=kitchen.game;
  if(row===0||!g.hand||g.lock||(row===2&&g.hand.i!==i))return;
  const boxes=controls.map(row=>row.map(bounds));
  dragging={x:e.clientX,y:e.clientY,moved:false,id:e.pointerId,visited:new Set(row===1?[i]:[]),boxes,target:-1,shipping:!boxButton.hidden};
  delete $('carry').dataset.dip;
  renderCafe();
  cafe.setPointerCapture(e.pointerId);
};
cafe.onpointermove=dragTo;
cafe.onpointerup=e=>{
  if(!dragging||dragging.id!==e.pointerId)return;
  dragTo(e);
  const target=dragging.target;
  clearDrag();
  if(target===3)cafeAction(-1);
  else if(target>=0)cafeAction(0,target);
};
cafe.onlostpointercapture=cafe.onpointercancel=e=>{if(dragging?.id===e.pointerId)clearDrag()};
function cafeKey(e){
  if(e.code==='KeyF'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();if(!e.repeat)fireFever();return;
  }
  const key=['KeyQ','KeyW','KeyE','KeyA','KeyS','KeyD','KeyZ','KeyX','KeyC','KeyR'].indexOf(e.code);
  if(key<0||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  if(!e.repeat&&!dragging)cafeAction(key===9?-1:Math.floor(key/3),key%3);
}
function updateCafe(elapsed){
  if(state.paused||!kitchen)return;
  if(!kitchen.game.started&&tipLeft<=0)return;
  tipLeft-=elapsed;
  kitchen.advance(elapsed);handleEvents();
}

show('menu');requestAnimationFrame(tick);
