// Pointer paths, taps and keyboard shortcuts dispatch the same three actions.
const counter=$('counter');
const cafe=$('cafe');
const boxButton=$('box');
const boost=$('boost');
const starIcon=picture('0 0 50 50','<path d="M25 3L32 17L47 20L36 31L38 46L25 39L11 46L14 31L3 20L18 17Z" stroke="#713613" stroke-width="3.5" fill="#ffd538"/><path d="M23 17L21 21L15 22" stroke="#fff8cb" stroke-width="3"/>','prize');
$('starCount').innerHTML=starIcon.repeat(counterRules.starGoal);
function fireFever(){
  if(state.view!=='cafe'||state.paused||dragging||gestures.size||boost.disabled)return;
  kitchen.activate();handleEvents();
}
rushButton(boost,fireFever);
const lanes=[0,1,2];
const rowNames=['guest','bowl','pan'];
const powders=powderNames.map((_,i)=>i);
const controls=rowNames.map((row,y)=>[lanes,powders,lanes][y].map(i=>{
  const b=document.createElement('button');
  b.type='button'; b.className=row;
  b.dataset.row=y; b.dataset.slot=i;
  b.innerHTML=y===0?
    '<span class="ticket"></span><span class="visitor"></span><span class="badge">'+starIcon+'</span><span class="patience"><i></i></span>':y===1?
    powderBowl(i)+'<span class="bowlLabel">'+powderNames[i]+'</span>':
    plateImage()+'<span class="bake"></span><span class="tag"></span>'
  ;
  if(y===1)b.setAttribute('aria-label',powderNames[i]+' 가루');
  $(row+'Row').append(b);
  b.addEventListener('click',e=>{if(e.detail===0)cafeAction(y,i)});
  return b;
}));
let kitchen=null,dragging=null,serving=false,tipLeft=0,tipText='',lastSecond=-1;
function openCafe(){
  sfx();
  kitchen=makeCounter();
  state.paused=false;
  show('cafe');
  clearDrag();serving=false;tipLeft=0;tipText='';lastSecond=-1;
  $('flecks').replaceChildren();
  counter.classList.remove('fever');
  controls.flat().forEach(b=>{b.dataset.order=''});
  previous=performance.now();
  renderCafe();
  if(matchMedia('(pointer:fine)').matches)pot.focus({preventScroll:true});
}
function cafeOver(){
  const g=kitchen.game;
  clearDrag();
  show('result');
  const best=Math.max(0,Number(read('singleBest'))||0);
  save('singleBest',Math.max(best,g.score));
  $('result').querySelector('h2').textContent=g.lives===0?'손님을 놓쳤어요':g.score>best?'최고 기록!':'영업 종료!';
  $('stars').textContent=g.sales+'개 판매 · '+g.score+'점';
  $('score').textContent='최대 '+g.peak+'콤보  ·  최고 '+Math.max(best,g.score)+'점';
  $('receipt').textContent='명품 '+g.perfectBatches+'알 · 취향 적중 '+g.tips+'명 · 하트 눈 '+g.pleased+'명';
  if(challengeScore!==null){
    const difference=g.score-challengeScore;
    $('result').querySelector('h2').textContent=difference>0?'친구 기록 돌파!':difference===0?'동점이에요!':'다시 도전해요!';
    $('score').textContent='최대 '+g.peak+'콤보 · 친구 기록 '+formatPoints(challengeScore);
  }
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
    const guest=controls[0][i];
    switch(type){
      case 'end':cafeOver();return;
      case 'loaded':
        tipLeft=0;sfx('take');spring(i===1?melt:bench);break;
      case 'spread':
        tipLeft=0;sfx('dip');spring(jar);crumbs(mat,'#94b534',7,.4);break;
      case 'rest':
        hintCafe('불 끄기 완료! 팬에 보관해요',850);sfx('seal');break;
      case 'melt':
        tipLeft=0;sfx('seal');break;
      case 'poured':
        tipLeft=0;sfx('take');break;
      case 'added':
        hintCafe((evt.roast==='crisp'?'바삭!':evt.roast==='burnt'?'탄 카다이프':'덜 바삭해요')+' 도마에 '+kitchen.game.board.portions.length+'알',720);
        sfx(evt.roast==='burnt'?'oops':'take');break;
      case 'rolled':
        tipLeft=0;sfx('ready');break;
      case 'batch':
        sfx('yay');
        tipLeft=0;
        break;
      case 'plain':hintCafe('가루를 먼저 묻혀요');break;
      case 'dip':{
        const dish=controls[1][i].querySelector('.dish');
        spring(dish);crumbs(dish,cafeColors[i],7,.49);
        sfx('dip');tipLeft=0;break;
      }
      case 'extra':{
        const dish=controls[1][i].querySelector('.dish');
        crumbs(dish,cafeColors[i],12,.6);spring(dish);sfx('stretch');
        burst(dish,'듬뿍!');
        hintCafe('듬뿍! 손님에게 주면 40점 추가',850);break;
      }
      case 'sold':
        serving=false;
        delivery(guest,evt);

        if(jackpot){
          burst($('guide'),'별 완주! +'+counterRules.starBonus,'jackpot');
          hintCafe('별 세 개 완성! 보너스 +'+counterRules.starBonus,1500);
        }else if(star)hintCafe('별 '+kitchen.game.stars+'개! 다음 별을 찾아요',680);
        else if(!kitchen.game.fever)hintCafe(kitchen.game.heat===counterRules.streak-1?'한 개 더 팔면 피버 충전!':kitchen.game.chain+'콤보!',900);
        break;
      case 'charged':spring(boost);hintCafe('피버 충전! 위쪽 버튼으로 원하는 때에 써요',2200);break;
      case 'fever':
        hintCafe('별 손님 3명에게 주면 600점 추가!',1600);
        crumbs(boost,'#ff992e',12,1.15);sfx('fever');break;
      case 'cool':
        if(!kitchen.game.hand)clearCarry();
        tipLeft=0;break;
      case 'offer':sfx('yay');hintCafe('단체 주문! 상자를 누르면 15초 도전',1800);break;
      case 'accept':spring($('boxSeal').firstElementChild);sfx();hintCafe('가루를 묻혀 위쪽 상자에 담아요');break;
      case 'packed':serving=false;sfx('take');spring($('boxItems'));hintCafe('쏙! 남은 맛도 채워요',650);break;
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
  const cooking=g.fire.hot||g.needsSpread||gestures.size||g.board.ready&&g.canPlate;
  if(!g.fever&&!g.lock&&!dragging&&!(serving&&hand)&&cooking)return prepGuide(g);
  if(!serving&&g.board.ready&&!g.canPlate&&hand&&!hand.flavors.length&&!g.fever)return '손님에게 먼저 건네 접시를 비워요';
  if(!hand)return tipLeft>0&&!g.prep.progress?tipText:prepGuide(g);
  if(g.lock||tipLeft>0)return tipText;
  if(!serving&&!g.fever&&!dragging&&!g.board.ready&&(g.board.portions.length||g.board.shell||g.pot.loaded||g.fire.loaded))return prepGuide(g);
  if(hand.flavors.length){
    const order=g.guests.find(v=>!v.away&&v.flavors.length===hand.flavors.length&&v.flavors.every(f=>hand.flavors.includes(f)));
    if(g.box?.active&&hand.flavors.length===1&&g.box.flavors.includes(hand.flavors[0]))return order?'상자에 담거나 손님에게 주세요':'위쪽 상자를 눌러 담아요';
    if(order?.animal===3&&!hand.extra)return '판다는 듬뿍! 같은 가루를 한 번 더 눌러요';
    if(order?.animal===4&&!hand.extra)return '돼지는 가루를 살짝만! 바로 주세요';
    if(order)return '체크 표시가 뜬 손님에게 주세요';
    if(hand.flavors.length===1&&g.guests.some(v=>!v.away&&v.flavors.length===2&&v.flavors.includes(hand.flavors[0])))return '반반 주문은 다른 가루도 한 번 더!';
    return '주문을 보고 가루를 다시 골라요';
  }
  if(g.box?.active)return '상자에 담을 맛  ·  '+g.box.flavors.filter(f=>f!==null).map(f=>powderNames[f]).join(' + ');
  if(g.box)return '상자를 누르면 도전! 15초 안에 3개 포장';
  if(g.fever)return g.stars===counterRules.starGoal?'별 완주! 피버가 끝날 때까지 2배예요':'별 손님에게 주세요! 3명을 채우면 +600점';
  if(g.heat===counterRules.streak)return '피버를 누르면 6초간 즉시 완성, 점수 2배!';
  if(g.guests.some(v=>v.flavors.length===2&&!v.away))return '반반 주문은 가루 두 곳을 이어요';
  return g.tray.filter(Boolean).length>1?'접시를 골라 가루를 묻혀 주세요':'가루를 찍고 손님을 눌러 주세요';
}
function paintGuest(b,g,i){
  const reaction=g.reaction;
  if(b.dataset.order!==String(g.id)){
    b.dataset.order=g.id;
    const t=b.querySelector('.ticket');
    const label=g.flavors.map(f=>powderNames[f]).join(' + ');
    const wish=wishes[g.animal].name;
    t.classList.toggle('special',g.flavors.length===2);
    t.innerHTML='<strong>'+g.flavors.map(f=>cookieImage(f,-1,false)).join('<b>+</b>')+
      (g.flavors.length===1?label:'')+'</strong><small>'+wish+'</small>';
    b.querySelector('.visitor').innerHTML=guestImage(g.animal);
    b.setAttribute('aria-label',(i+1)+'번 손님 '+label+' · '+wish);
    b.dataset.mood='';
    delete b.dataset.grade;
  }
  if(reaction&&!b.dataset.mood){
    b.dataset.mood=reaction.mood;
    b.dataset.grade=reaction.grade;
    b.querySelector('.visitor').innerHTML=guestImage(g.animal,reaction);
    const praise=reaction.comment;
    b.querySelector('.ticket').innerHTML='<strong>'+praise+'</strong><small>'+
      (reaction.tip?'팁 포함 ':'')+'+'+reaction.points+'</small>';
    b.setAttribute('aria-label',praise+' '+reaction.points+'점');
  }
  const ratio=g.wait/g.total;
  b.classList.toggle('leaving',!!g.away&&!g.wait);
  b.classList.toggle('served',!!g.away&&!!g.wait);
  b.classList.toggle('impatient',!g.away&&ratio<.3);
  b.querySelector('.patience i').style.transform='scaleX('+ratio+')';
}
function paintPlate(b,g,i){
  const cookie=g.tray[i];
  const selected=!!cookie&&cookie===g.hand;
  b.setAttribute('aria-pressed',String(selected));
  const open=!cookie&&g.canPlate&&!g.fever;
  b.classList.toggle('vacant',open);
  if(!cookie){
    b.disabled=!open;
    if(b.dataset.status||!b.hasAttribute('aria-label')){
      b.dataset.status='';
      b.querySelector('.bake').replaceChildren();
      b.querySelector('.tag').textContent='';
      b.classList.remove('carried');
      delete b.dataset.roast;
    }
    b.setAttribute('aria-label',open?'여기에 담기':'빈 접시');
    return;
  }
  b.disabled=false;
  const {flavors:f,extra,quality:skills}=cookie;
  const burnt=cookie.roast==='burnt';
  b.dataset.roast=cookie.roast;
  const grade=burnt?0:skills.filter(Boolean).length;
  const key=cookie.roast+skills.join('')+'-'+f.join('')+extra;
  if(key===b.dataset.status)return;
  b.dataset.status=key;
  b.dataset.quality=grade;
  b.classList.toggle('carried',!!f.length);
  const quality=burnt?'탄 맛':['투박','보통','우수','명품'][grade];
  const label=f.length?(f.length===2?'반반':powderNames[f[0]])+(extra?' 듬뿍':''):quality;
  b.querySelector('.tag').textContent=label;
  b.setAttribute('aria-label',quality+' 쿠키'+(f.length?' · '+f.map(n=>powderNames[n]).join(' + '):'')+(extra?' 듬뿍':''));
  b.querySelector('.bake').innerHTML=cookieImage(f[0],f[1],true,skills,cookie.roast);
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
  renderStations(g);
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
  }
  for(const i of lanes)paintPlate(controls[2][i],g,i);
  for(const i of powders)controls[1][i].classList.toggle('coated',coat.includes(i));
  $('carry').classList.toggle('extra',!!dragging&&!!g.hand?.extra);
  if(g.hand&&dragging){
    const f=g.hand.flavors,mark=f.join(':');
    if($('carry').dataset.dip!==mark){
      $('carry').innerHTML=cookieImage(f[0],f[1],true,g.quality,g.hand.roast);
      $('carry').dataset.dip=mark;
    }
  }
}
function cafeAction(row,i){
  if(state.view!=='cafe'||state.paused||!kitchen)return;
  serving=!!kitchen.game.hand&&(row!==2||!!kitchen.game.tray[i]);
  if(serving&&!kitchen.game.lock)tipLeft=0;
  if(row===-1)kitchen.pack();
  else if(row===2&&!kitchen.game.tray[i])kitchen.place(i);
  else if(row===2){kitchen.select(i);sfx('take');tipLeft=0}
  else if(!kitchen.game.hand){hintCafe('먼저 도마에서 쿠키를 완성해요',800)}
  else if(row===1)kitchen.dip(i,!!dragging);
  else kitchen.serve(i);
  handleEvents();
}
rushButton(boxButton,()=>{if(!dragging)cafeAction(-1)});
function clearDrag(){
  cancelPrep();
  clearCarry();
}
// Only a pause, restart or game over should also release the cooking fingers.
function clearCarry(){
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
  // A coated cookie can cross the entire powder shelf on its way to a guest.
  // Only dropping it onto a bowl intentionally applies another coat.
  const n=dragging.coated?0:Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));
  for(let j=1;j<=n;j++){
    const xx=x+dx*j/n, yy=y+dy*j/n;
    const f=boxes[1].findIndex(b=>((xx-b.x)/(b.w*.39))**2+((yy-b.y+b.h*.06)/(b.h*.19))**2<1);
    if(f!==-1&&!dragging.visited.has(f)){
      dragging.visited.add(f);cafeAction(1,f);
    }
    // Require a short pass in both directions inside one bowl. A straight
    // diagonal swipe to a guest still yields just the normal coating.
    if(f!==-1&&Math.abs(dx)>Math.abs(dy)*1.4&&!kitchen.game.hand.extra){
      const rub=dragging.rub[f],delta=dx/n/boxes[1][f].w;
      if(delta>0)rub.right+=delta;else rub.left-=delta;
      if(rub.right>.17&&rub.left>.17&&kitchen.game.hand.flavors.includes(f))cafeAction(1,f);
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
  if(!b||b.closest("#stations")||b.disabled||e.button!==0||dragging||state.paused)return;
  const row=+b.dataset.row,i=+b.dataset.slot;
  const placing=row===2&&!kitchen.game.tray[i];
  cafeAction(row,i);
  if(placing)return;
  const g=kitchen.game;
  if(row===0||!g.hand||g.lock)return;
  const boxes=controls.map(row=>row.map(bounds));
  dragging={x:e.clientX,y:e.clientY,moved:false,id:e.pointerId,
    coated:row===2&&g.hand.flavors.length>0,visited:new Set(row===1?[i]:[]),
    boxes,target:-1,rub:powders.map(()=>({left:0,right:0})),shipping:!boxButton.hidden};
  delete $('carry').dataset.dip;
  renderCafe();
  cafe.setPointerCapture(e.pointerId);
};
cafe.onpointermove=dragTo;
cafe.onpointerup=e=>{
  if(!dragging||dragging.id!==e.pointerId)return;
  dragTo(e);
  const {target,coated,moved,boxes}=dragging;
  const bowl=moved&&target===-1?boxes[1].findIndex(b=>Math.abs(e.clientX-b.x)<b.w/2&&Math.abs(e.clientY-b.y)<b.h/2):-1;
  const dip=bowl>=0&&(coated||!dragging.visited.has(bowl));
  clearCarry();
  if(target===3){kitchen.pack(true);handleEvents()}
  else if(target>=0)cafeAction(0,target);
  else if(dip)cafeAction(1,bowl);
};
cafe.onlostpointercapture=cafe.onpointercancel=e=>{if(dragging?.id===e.pointerId)clearCarry()};
function cafeKey(e){
  if(e.code==='KeyF'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();if(!e.repeat)fireFever();return;
  }
  if(['KeyZ','KeyX','KeyC'].includes(e.code)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    if(!dragging&&!e.repeat)cafeAction(2,[1,0,2][['KeyZ','KeyX','KeyC'].indexOf(e.code)]);
    return;
  }
  if(e.code==='Space'&&!e.shiftKey&&e.target.matches('#pause,#audio,#full,#box,#boost,.bowl,.pan,.guest,#spread'))return;
  if(['Space','KeyV','KeyB'].includes(e.code)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!kitchen.game.fever){
    e.preventDefault();if(!e.repeat)tapPrep(e.code==='KeyB'?3:e.code==='KeyV'?1:e.shiftKey?0:undefined);return;
  }
  const powder=['KeyA','KeyS','KeyD','KeyG','KeyH'].indexOf(e.code);
  const num=['Digit1','Digit2','Digit3','Digit4','Digit5'].indexOf(e.code);
  if(Math.max(powder,num)>=0&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();if(!e.repeat&&!dragging)cafeAction(1,Math.max(powder,num));return;
  }
  const key=['KeyQ','KeyW','KeyE','KeyR'].indexOf(e.code);
  if(key<0||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  if(!e.repeat&&!dragging)cafeAction(key===3?-1:0,key);
}
function updateCafe(elapsed){
  if(state.paused||!kitchen)return;
  if(!kitchen.game.started&&tipLeft<=0)return;
  tipLeft-=elapsed;
  kitchen.advance(elapsed);handleEvents();
}

show('menu');requestAnimationFrame(tick);
