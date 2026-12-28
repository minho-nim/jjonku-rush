const $=id=>document.getElementById(id);
const state={view:'menu',paused:false};
const read=(key)=>{try{return localStorage.getItem('dujjon.'+key)}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem('dujjon.'+key,value)}catch{}};
let muted=read('muted')==='true';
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
  <li>팬을 쓸어 카다이프를 볶아요.</li>
  <li>피를 양쪽으로 늘려요. 원을 그리면 세 알 완성!</li>
  <li>쿠키 → 가루 → 손님으로 쓱!</li>
  <li>반반은 두 맛! 그릇 안에서 굴리면 40점 추가.</li>
  <li>4콤보 후 피버! 6초간 자동 보충과 점수 2배.</li>
  <li>단체 주문은 12초 안에 세 알!</li></ol>
  <p>조리는 연속 탭이나 스페이스도 돼요. <br class="wrap">손님 세 명을 놓치면 마감해요.<br>쿠키 ZXC · 가루 ASD · 손님 QWE <br class="wrap">상자 R · 피버 F</p>` : '';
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
// A quick tap after a swipe may not generate a compatibility click on touch.
// Keep native keyboard and assistive clicks, and accept the touch release once.
function rushButton(button,action){
  button.onpointerup=e=>{
    if(e.pointerType!=='touch'||!e.isPrimary||button.disabled)return;
    const r=button.getBoundingClientRect();
    if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){
      button.lastTouch=e.timeStamp;
      action();
    }
  };
  button.onclick=e=>{
    if(e.detail&&e.timeStamp-button.lastTouch<500)return;
    action();
  };
}
rushButton($('pause'),()=>{sfx();dialog('pause')});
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
