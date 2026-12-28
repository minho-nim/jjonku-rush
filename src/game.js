'use strict';
const $=id=>document.getElementById(id);
const state={view:'menu', stage:0, progress:0, misses:0, folds:new Set(),elapsed:0,
  position:0,paused:false,done:false,drag:null,roll:0,delay:0};
const current=()=> (shift?.steps||stages)[state.stage];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const running=()=>state.view==='game'&&!state.paused&&!state.done&&!shift?.lock;
const read=(key)=>{try{return localStorage.getItem('dujjon.'+key)}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem('dujjon.'+key,value)}catch{}};
let muted=read('muted')==='true', audioContext;
function sfx(type='pop'){
  if(muted)return;
  try{
    const ac=audioContext??=new AudioContext();
    if(ac.state==='suspended')ac.resume();
    const t=ac.currentTime, osc=ac.createOscillator(),gain=ac.createGain();
    const [a,b,length]=({pop:[430,780,.105],yay:[540,1350,.24],oops:[270,95,.22],mix:[230,410,.065]})[type];
    osc.frequency.setValueAtTime(a,t);
    osc.frequency.exponentialRampToValueAtTime(b,t+length);
    gain.gain.setValueAtTime(.001,t);
    gain.gain.exponentialRampToValueAtTime(.095,t+.01);
    gain.gain.exponentialRampToValueAtTime(.001,t+length);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);osc.stop(t+length);
  }catch{} // Audio is optional on older browsers.
}
function soundIcon(){
  $('audio').setAttribute('aria-pressed',String(!muted));
  $('audio').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');
}
$('audio').onclick=()=>{muted=!muted;save('muted',muted);soundIcon();sfx()};
soundIcon();
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{$('full').hidden=true}
};
document.addEventListener('fullscreenchange',()=>{
  const yes=!!document.fullscreenElement;
  $('full').setAttribute('aria-label',yes?'전체 화면 종료':'전체 화면');
  $('full').querySelector('path').setAttribute('d',yes?'M5 12H12V5M20 5V12H27M27 20H20V27M12 27V20H5':'M5 12V5H12M20 5H27V12M27 20V27H20M12 27H5V20');
});
function show(view){
  if(view==='menu')shift=null;
  state.view=view;
  document.querySelector('main').classList.toggle('rush',!!shift);
  $('steps').hidden=!!shift;
  $('hud').hidden=!shift;
  state.drag=null;
  document.querySelector('main').dataset.view=view;
  $('menu').hidden=view==='game';
  $('menuButtons').hidden=$('menu').querySelector('h1').hidden=view!=='menu';
  $('game').hidden=$('pause').hidden=view!=='game';
  $('result').hidden=view!=='result';
  if(view!=='game')$('art').replaceChildren();
}
function start(){
  shift=null;
  sfx();state.misses=0;state.paused=false;
  show('game');enter(0);
}
function enter(index){
  if(index===stages.length){if(shift)newOrder();else finish();return}
  Object.assign(state,{stage:index,progress:0,motion:null,angle:0,done:false,elapsed:0,roll:0,position:0,drag:null});
  state.folds.clear();
  const step=current();
  $('title').setAttribute('aria-label', (index+1)+'단계 '+step.title);
  $('steps').innerHTML=stages.map((s,i)=>`<span class="${index===i?'active':i<index?'past':''}">${recipeIcon(i)}</span>`).join('');
  $('steps').setAttribute('aria-label',`전체 ${stages.length}단계 중 ${index+1}단계`);
  $('title').textContent=step.title;
  $('hint').textContent=step.hint;
  $('feedback').textContent='';
  $('feedback').classList.remove('oops');
  $('action').hidden=$('meter').hidden=false;
  $('choices').hidden=true;
  $('action').textContent=step.button;
  $('action').disabled=false;
  $('action').focus({preventScroll:true});
  $('meter').className=step.travel?'timing':'';
  $('target').style.left=(step.center??.5)*100+'%';
  $('target').style.width=(step.zone||0)*100+'%';
  $('work').className=step.kind;
  document.querySelector('main').dataset.kind=step.kind;
  drawStage(step.kind);
  paint();
  if(shift)rushControls();
}
function finish(){
  show('result');
  $('result').querySelector('h2').textContent='두쫀쿠 완성!';
  $('again').textContent='한 번 더 만들기';
  const stars=Math.max(rules.minStars,rules.maxStars-state.misses);
  const best=Math.max(stars,Math.min(rules.maxStars,Number(read('best'))||0));
  save('best',best);
  $('stars').innerHTML=Array.from({length:rules.maxStars},(_,i)=>`<svg viewBox="0 0 80 76" class="${i<stars?'earned':''}"><path d="M36 7Q40 0 44 7L53 24L72 27Q80 28 74 35L60 49L63 68Q64 75 57 72L40 63L23 72Q16 75 17 68L20 49L6 35Q0 28 8 27L27 24Z"/><path d="M31 31l8 -15" stroke="white" stroke-width="5"/></svg>`).join('');
  $('score').textContent=`별 ${stars}개  ·  최고 기록 ${best}개`;
  $('again').focus({preventScroll:true});
  sfx('yay');
}
function dialog(mode){
  if($('panel').open)return;
  state.drag=null;
  state.paused=true;
  const help=mode==='help',miss=mode==='miss';
  $('panelHeading').textContent=help?'두쫀쿠 레시피':miss?'한 번 더':'잠깐 쉬는 중';
  $('panelText').innerHTML=help?`<p>60초 동안 두쫀쿠를 많이 팔아 보세요.<br>금색은 20점 추가, 연속 성공은 콤보!</p><ol>
  <li>카다이프를 볶다가 초록 칸에서 멈춰요</li>
  <li>피스타치오 크림을 빙글빙글 저어요</li>
  <li>마시멜로도 초록 칸에서 멈춰요</li>
  <li>노란 화살표부터 차례로 접어요</li>
  <li>주문한 가루를 골라 쿠키를 굴려요</li></ol>
  <p>손가락이나 마우스로 재료를 움직여요.<br>키보드는 스페이스바, 방향키, 숫자 1~3을 써요.<br>연습하기는 시간 제한이 없어요.</p>`:
  miss?`<p>${state.position<.5?'조금 빨랐어요.':'조금 늦었어요.'}<br>바늘이 가운데 초록 칸에 들어오면<br>불을 꺼 주세요.</p>`:'';
  $('version').hidden=!help;

  if(help) $('panelText').querySelectorAll('li').forEach((item,i)=>item.insertAdjacentHTML('afterbegin',recipeIcon(i)));
  $('resume').textContent=help?'알겠어요':miss?'다시 도전':'계속하기';
  $('quit').hidden=help;
  $('panel').dataset.mode=mode;
  $('panel').showModal();
  $('resume').focus();
}
function closePanel(home=false){
  const retry=$('panel').dataset.mode==='miss';
  $('panel').close();state.paused=false;sfx();
  if(home){show('menu');$('start').focus();return}
  if(retry)enter(state.stage);
  else if(running())$('action').focus();
}
$('panel').oncancel=e=>{e.preventDefault();closePanel()};
$('resume').onclick=()=>closePanel();
$('quit').onclick=()=>closePanel(true);
$('pause').onclick=()=>{sfx();dialog('pause')};
$('help').onclick=()=>{sfx();dialog('help')};
$('toMenu').onclick=()=>{sfx();show('menu');$('start').focus()};
$('start').onclick=start;
$('rush').onclick=openShop;
$('again').onclick=()=>shift?openShop():start();
function paint(phase=state.angle,roll=state.roll){
  const s=current(),f=state.progress/s.goal;
  if(s.travel){
    const x=state.position;
    $('needle').style.left=x*100+'%';
    $('food').style.filter=`brightness(${1.35-x*.68}) saturate(${.63+x*.85})`;
    if($('marsh'))$('marsh').style.opacity=1-x;
    return;
  }
  $('fill').style.width=f*100+'%';
  if(s.kind==='mix'){
    const a=2*Math.PI*phase;
    $('swirl').setAttribute('transform',`translate(300 195) scale(1 .4) rotate(${360*phase}) scale(1 2.5) translate(-300 -195)`);
    $('spoon').setAttribute('transform',`translate(${100*Math.sin(a)} ${-36*Math.cos(a)}) rotate(${16*Math.sin(a)} 300 200)`);
    $('paste').style.opacity=f;
  }else if(s.kind==='fold'){
    for(let i=0;i<s.goal;i++){
      $('fold'+i).style.opacity=Number(state.folds.has(i));
      $('arrow'+i).style.opacity=Number(!state.folds.has(i));
    }
    $('wrapped').style.opacity=Number(f>=1);
  }else{
    $('roller').setAttribute('transform',`translate(${300+roll*135} 225)`);
    $('spin').setAttribute('transform',`rotate(${roll*85})`);
    $('powder').style.opacity=f;
  }
}
function bounce(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('art').animate([{scale:'1'},{scale:'1.034 .96',offset:.35},{scale:'1'}],{duration:210});
}
function complete(){
  state.done=true;state.drag=null;state.delay=rules.transition;
  $('action').disabled=true;
  if($('fire'))$('fire').style.opacity=0;
  $('feedback').textContent=['노릇노릇!','바삭한 속 완성!','쫀득쫀득!','동글동글!','완벽해요!'][state.stage];
  if(shift)reward();
  bounce();sfx('yay');
}
function progress(amount,part,arc=amount){
  const s=current(),prev=state.progress;
  if(s.kind==='fold'){
    if(state.folds.has(part))return;
    state.folds.add(part);
  }
  if(s.kind==='mix')state.angle+=arc;
  state.progress=Math.min(s.goal,state.progress+amount);
  if(s.goal-state.progress<1e-6)state.progress=s.goal;
  if(!state.motion)paint();
  if(state.progress>=s.goal){complete();return}
  if(Math.floor(prev*2)!==Math.floor(state.progress*2)){sfx('mix');bounce()}
}
function act(){
  if(!running())return;
  const s=current();
  if(shift&&(s.kind==='fold'||(s.kind==='roll'&&!shift.picked)))return;
  if(s.travel){
    if(Math.abs(state.position-(s.center??.5))<=s.zone/2)complete();
    else if(shift)mistake(state.position<s.center?'덜 익었어요!':'너무 익었어요!');
    else{state.misses++;sfx('oops');dialog('miss')}
  }else if(s.kind==='fold'){
    progress(1,[0,2,1,3].find(i=>!state.folds.has(i)));
  }else{
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      state.motion={from:state.angle,x:state.roll,elapsed:0};
    if(s.kind==='roll')state.roll=state.roll>0?-1:1;
    progress(rules.step);
  }
}
$('action').onclick=act;
function coords(e){
  const r=$('art').getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width*600-300;
  const y=(e.clientY-r.top)/r.height*420-210;
  return {x,y,angle:Math.atan2(y,x),id:e.pointerId};
}
$('work').onpointerdown=e=>{
  if(!running()||e.button!==0||state.drag)return;
  const p=coords(e);
  if(current().travel){act();return}
  if(current().kind==='fold'){
    const part=(Math.round(p.angle/(Math.PI/2))+5)%4;
    if(shift){if(Math.hypot(p.x,p.y)>42)choose(part);return}
    if(Math.hypot(p.x,p.y)<42)act();else progress(1,part);
    return;
  }
  if(shift&&current().kind==='roll'&&!shift.picked)return;
  state.motion=null;state.drag=p;
  $('work').setPointerCapture(e.pointerId);
};
$('work').onpointermove=e=>{
  if(!running()||state.drag?.id!==e.pointerId)return;
  const p=coords(e),old=state.drag;
  state.drag=p;
  if(current().kind==='mix'){
    if(Math.hypot(p.x,p.y)<25)return;
    const arc=p.angle-old.angle;
    const turns=Math.atan2(Math.sin(arc),Math.cos(arc))/(2*Math.PI);
    progress(Math.abs(turns),null,turns);
  }else{
    state.roll=clamp(p.x/145,-1,1);
    progress(Math.abs(p.x-old.x)/600);
  }
};
for(const name of ['pointerup','pointercancel','lostpointercapture'])
  $('work').addEventListener(name,e=>{if(e.pointerId===state.drag?.id)state.drag=null});
document.addEventListener('keydown',e=>{
  if($('panel').open)return;
  if(e.code==='Escape'&&state.view==='game'){dialog('pause');return}
  if(shift&&running()&&!$('choices').hidden){
    const i=(current().kind==='fold'?['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']:['Digit1','Digit2','Digit3']).indexOf(e.code);
    if(i>=0){e.preventDefault();if(!e.repeat)choose(i);return}
  }
  if(e.code!=='Space'||e.target.matches('button:not(#action,#rush,#again)'))return;
  e.preventDefault();if(e.repeat)return;
  if(state.view==='game')act();else if(state.view==='result')$('again').click();else openShop();
});
function autoPause(){if(state.view==='game'&&!state.paused)dialog('pause')}
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
let previous=performance.now();
function tick(t){
  const elapsed=Math.max(0,t-previous);
  const dt=Math.min(elapsed,60);
  previous=t;
  if(state.view==='game'&&!state.paused){
    if(shift&&!rushTick(elapsed)){requestAnimationFrame(tick);return}
    const s=current();
    if(state.motion){
      const m=state.motion;
      m.elapsed+=dt;
      const f=1-Math.pow(1-clamp(m.elapsed/230,0,1),2);
      paint(m.from+(state.angle-m.from)*f,m.x+(state.roll-m.x)*f);
      if(f===1)state.motion=null;
    }
    if(state.done){
      state.delay-=dt;
      if(state.delay<=0)enter(state.stage+1);
    }else if(s.travel){
      state.elapsed+=dt;
      state.position=1-Math.abs(1-(state.elapsed/s.travel)%2);
      paint();
    }
  }
  requestAnimationFrame(tick);
}
show('menu');requestAnimationFrame(tick);
