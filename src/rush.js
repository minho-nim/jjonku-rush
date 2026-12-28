// A rush is one shift. Practice uses the original five untimed steps.
let shift=null;
const randInt=n=>Math.floor(Math.random()*n);
function customer(i){
  const c=['#fff9ec','#e8ad6c','#ffc088'][i];
  let ears=i===0?ellipse(23,20,10,18,c,rim)+ellipse(57,20,10,18,c,rim)+ellipse(23,20,4,11,'#ffb09e')+ellipse(57,20,4,11,'#ffb09e'):
    i===1?ellipse(17,28,13,13,c,rim)+ellipse(63,28,13,13,c,rim):
    line('M10 42L11 13Q12 8 31 25H49Q67 8 69 13L70 42Z',rim,4,c);
  return '<svg viewBox="0 0 80 80" aria-hidden="true">'+ears+ellipse(40,49,35,27,c,rim)+
    ellipse(26,46,3.5,5,rim)+ellipse(54,46,3.5,5,rim)+ellipse(18,55,6,4,'#f98f85')+ellipse(62,55,6,4,'#f98f85')+
    line('M33 54q7 9 14 0',rim,3)+'</svg>';
}
function openShop(){
  shift={left:rushRules.duration,score:0,count:0,chain:0,peak:0,lock:0,flavor:-1,roast:-1};
  sfx();state.paused=false;
  show('game');newOrder();
}
function newOrder(){
  const r=shift;
  const next=v=>v<0?randInt(3):(v+1+randInt(2))%3;
  r.flavor=next(r.flavor);r.roast=next(r.roast);
  r.guest=r.count%3;
  r.perfect=0;r.clean=true;r.lock=0;r.picked=false;
  r.folds=[0,1,2,3];
  for(let i=3;i>0;i--){
    const j=randInt(i+1);
    [r.folds[i],r.folds[j]]=[r.folds[j],r.folds[i]];
  }
  const speed=Math.min(r.count,5);
  r.steps=stages.map(s=>({...s}));
  const roast=rushRules.roasts[r.roast][0],flavor=rushRules.powder[r.flavor];
  Object.assign(r.steps[0],{center:rushRules.roasts[r.roast][1],zone:.32-speed*.02,travel:1520-90*speed,
    hint:roast+' 볶아요. 금색을 노려요!'});
  Object.assign(r.steps[1],{goal:1.5,hint:'빙글빙글 젓거나 섞기를 세 번 눌러요'});
  Object.assign(r.steps[2],{center:.5,zone:.28-speed*.014,travel:1340-70*speed,hint:'초록 칸에서 멈춰요. 금색은 보너스!'});
  Object.assign(r.steps[3],{hint:'노란 화살표를 순서대로 눌러요'});
  Object.assign(r.steps[4],{goal:1.5,title:'가루 고르기',hint:'손님이 주문한 가루를 골라요'});
  $('order').innerHTML=customer(r.guest)+'<span>'+flavor+' · '+roast+'</span>';
  updateHUD();enter(0);
}
function updateHUD(){
  $('points').textContent=shift.score+'점';
  $('points').dataset.chain=shift.chain>1?shift.chain+'콤보':shift.count+'개';
  const seconds=Math.ceil(shift.left/1000);
  if($('clock').textContent!==seconds+'초')$('clock').textContent=seconds+'초';
  $('clock').classList.toggle('urgent',seconds<=10);
}
function rushControls(){
  const s=current();
  const fold=s.kind==='fold',coat=s.kind==='roll'&&!shift.picked;
  $('action').hidden=fold||coat;
  $('choices').hidden=!fold&&!coat;
  $('meter').hidden=coat;
  if(fold||coat){
    const labels=fold?['↑','→','↓','←']:rushRules.powder;
    $('choices').innerHTML=labels.map((label,i)=>`<button data-choice="${i}" aria-label="${fold?rushRules.directions[i]:label}">${fold?'':'<i style="background:'+rushRules.colors[i][0]+'"></i>'}${label}</button>`).join('');
    $('choices').className=fold?'directions':'flavors';
    $('choices').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>choose(i));
  }
  if(coat)$('art').innerHTML=tray+group('transform="translate(300 215)"',ball);
  if(fold)highlightFold();
}
function highlightFold(){
  const wanted=shift.folds[state.progress];
  for(let i=0;i<4;i++){
    $('arrow'+i).style.opacity=state.folds.has(i)?0:(i===wanted?1:.18);
    const button=$('choices').children[i];
    button.classList.toggle('wanted',i===wanted);
    button.disabled=state.folds.has(i);
  }
}
function choose(i){
  if(!running()||!shift)return;
  if(current().kind==='fold'){
    if(state.folds.has(i))return;
    if(i!==shift.folds[state.progress]){mistake('노란 화살표부터!');return}
    progress(1,i);highlightFold();
  }else if(current().kind==='roll'&&!shift.picked){
    if(i!==shift.flavor){mistake(rushRules.powder[shift.flavor]+' 주문이에요!');return}
    shift.picked=true;
    $('art').innerHTML=rolling(i);
    $('title').textContent=rushRules.powder[i]+' 가루 묻히기';
    $('title').removeAttribute('aria-label');
    $('hint').textContent='좌우로 굴리거나 굴리기를 세 번 눌러요';
    rushControls();paint();sfx();$('action').focus({preventScroll:true});
  }
}
function mistake(message){
  shift.chain=0;shift.clean=false;shift.lock=rushRules.penalty;
  state.drag=null;
  $('feedback').textContent=message;
  $('feedback').classList.add('oops');
  updateHUD();sfx('oops');
}
function reward(){
  const r=shift;
  state.delay=rushRules.transition;
  if(current().travel){
    if(Math.abs(state.position-current().center)<=current().zone/5){
      r.perfect++;$('feedback').textContent='정중앙! +20';
    }
  }
  if(current().kind!=='roll')return;
  r.count++;r.chain=r.clean?r.chain+1:0;r.peak=Math.max(r.peak,r.chain);
  const score=orderPoints(r.chain,r.perfect);
  r.score+=score;
  $('feedback').textContent=(r.chain>1?r.chain+'콤보! ':'판매 완료! ')+'+'+score;
  state.delay=rushRules.serve;
  updateHUD();
}
function rushTick(dt){
  const r=shift;
  r.left=Math.max(0,r.left-dt);
  if(!r.left){closeShop();return false}
  if(r.lock){
    r.lock=Math.max(0,r.lock-dt);
    if(!r.lock){$('feedback').textContent='';$('feedback').classList.remove('oops')}
  }
  if(Math.ceil(r.left/1000)!==Math.ceil((r.left+dt)/1000))updateHUD();
  return true;
}
function closeShop(){
  state.done=true;
  show('result');
  const r=shift;
  const previous=Math.max(0,Number(read('rushBest'))||0);
  save('rushBest',Math.max(previous,r.score));
  $('result').querySelector('h2').textContent=r.score>previous?'최고 기록!':'영업 종료!';
  $('stars').textContent=r.count+'개 판매 · '+r.score+'점';
  $('score').textContent='최대 '+r.peak+'콤보  ·  최고 '+Math.max(previous,r.score)+'점';
  $('again').textContent='다시 도전';
  $('again').focus({preventScroll:true});sfx('yay');
}
