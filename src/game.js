'use strict';
const $=id=>document.getElementById(id);
const state={view:'menu',paused:false};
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
  state.view=view;
  document.querySelector('main').dataset.view=view;
  $('menu').hidden=view==='cafe';
  $('menuButtons').hidden=$('menu').querySelector('h1').hidden=view!=='menu';
  $('counter').hidden=$('pause').hidden=view!=='cafe';
  $('result').hidden=view!=='result';
  if(view==='menu')kitchen=null;
}
function dialog(mode){
  if($('panel').open)return;
  clearDrag();
  state.paused=true;
  const help=mode==='help';
  $('panelHeading').textContent=help?'60초 쫀쿠러쉬':'잠깐 쉬는 중';
  $('panelText').innerHTML=help?`<ol>
  <li>빈 팬을 누르면 굽기 시작! 세 개까지 동시에 구워요.</li>
  <li>‘지금!’이 뜰 때 집으면 30점 추가! 늦으면 타요.</li>
  <li>쿠키 → 가루 → 손님 순서로 끌거나 눌러요.</li>
  <li>반반 주문은 가루 두 가지를 묻혀요.</li>
  <li>4연속 성공하면 6초간 바로 구워지고 점수 2배!</li>
  <li>단체 주문은 선택! 상자를 누르고 8초 안에 3개를 담아요.</li></ol>
  <p>손님 세 명을 놓치면 조기 마감해요.<br>팬 ZXC · 가루 ASD · 손님 QWE · 상자 R</p>` : '';
  $('version').hidden=!help;

  if(help) $('panelText').querySelectorAll('li').forEach((item,i)=>item.insertAdjacentHTML('afterbegin',[stoveImage(),cookieImage(),powderBowl(1),cookieImage(1,2),guestImage(0),cookieImage(2)][i]));
  $('resume').textContent=help?'알겠어요':'계속하기';
  $('quit').hidden=help;
  $('panel').dataset.mode=mode;
  $('panel').showModal();
  $('resume').focus({preventScroll:true});
  $('panel').scrollTop=0;
}
function closePanel(home=false){
  $('panel').close();state.paused=false;sfx();
  if(home){show('menu');$('playCafe').focus();return}
  previous=performance.now();
}
$('panel').oncancel=e=>{e.preventDefault();closePanel()};
$('resume').onclick=()=>closePanel();
$('quit').onclick=()=>closePanel(true);
$('pause').onclick=()=>{sfx();dialog('pause')};
$('help').onclick=()=>{sfx();dialog('help')};
$('toMenu').onclick=()=>{sfx();show('menu');$('playCafe').focus()};
$('playCafe').onclick=$('again').onclick=openCafe;
document.addEventListener('keydown',e=>{
  if($('panel').open)return;
  if(state.view==='cafe'){
    if(e.code==='Escape'){e.preventDefault();dialog('pause')}
    else cafeKey(e);
  }else if(e.code==='Space'&&!e.target.matches('button')){
    e.preventDefault();
    if(!e.repeat)openCafe();
  }
});
function autoPause(){if(state.view==='cafe'&&!state.paused)dialog('pause')}
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
let previous=performance.now();
function tick(t){
  const elapsed=Math.max(0,t-previous);
  previous=t;
  if(state.view==='cafe')updateCafe(elapsed);
  requestAnimationFrame(tick);
}
