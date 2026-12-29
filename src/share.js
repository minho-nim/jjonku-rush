// A shared score is just an invitation. Never use it as a local high score.
const sharePanel=$('sharePanel');
const scoreCredit=$('brand').textContent;
const scoreTitle='쫀쿠러쉬 '+scoreCredit;
const formatPoints=score=>score.toLocaleString('ko-KR')+'점';
let challengeScore=null;
function readChallenge(){
  const match=/^#score=(0|[1-9]\d{0,6})$/.exec(location.hash);
  challengeScore=match?Number(match[1]):null;
  $('playCafe').classList.toggle('challenge',!!match);
  $('startText').textContent=match?formatPoints(challengeScore)+' 도전':'러쉬 시작';
}
readChallenge();
window.addEventListener('hashchange',readChallenge);

function scoreMessage({score,sales,peak}){
  return {
    title:scoreTitle,
    text:'쫀쿠러쉬에서 '+formatPoints(score)+' 달성!\n두쫀쿠 '+sales+'개 판매 · 최대 '+peak+'콤보\n내 기록에 도전해 봐!',
    url:'https://minho-nim.github.io/jjonku-rush/#score='+score
  };
}

// Render the same illustrations and lettering as the counter, entirely offline.
async function drawScoreCard({score,sales,peak,perfectBatches}){
  const logo=document.querySelector('h1 img'),hero=document.querySelector('#hero img');
  await Promise.all([logo.decode(),hero.decode(),document.fonts.load('48px Jua')]);
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1350;
  const c=canvas.getContext('2d');
  const ink='#562d1d';
  c.textAlign='center';
  c.textBaseline='middle';
  c.lineJoin='round';
  function lettering(text,x,y,size,color=ink,width=890){
    c.font=size+'px Jua, sans-serif';
    c.fillStyle=color;
    c.fillText(text,x,y,width);
  }
  function line(y){
    c.strokeStyle='#dfaa69';c.lineWidth=4;
    c.setLineDash([14,12]);c.beginPath();c.moveTo(128,y);c.lineTo(952,y);c.stroke();c.setLineDash([]);
  }
  function sparkle(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    c.beginPath();c.moveTo(0,-36);
    for(let i=0;i<4;i++){c.quadraticCurveTo(5,-6,36,0);c.rotate(Math.PI/2)}
    c.closePath();c.fillStyle='#ffcf47';c.fill();
    c.strokeStyle='#d07126';c.lineWidth=4;c.stroke();c.restore();
  }
  c.fillStyle='#ffebce';c.fillRect(0,0,1080,1350);
  c.fillStyle='#ef79574d';
  for(let i=0;i<1350;i+=108){
    c.fillRect(i,0,54,1350);c.fillRect(0,i,1080,54);
  }
  // Rounded receipt with a row of cutouts along the bottom.
  c.beginPath();c.moveTo(112,55);c.arcTo(1008,55,1008,1300,46);
  c.lineTo(1008,1286);
  for(let x=982;x>72;x-=52)c.arc(x,1286,26,0,Math.PI,true);
  c.arcTo(72,55,1008,55,46);c.closePath();
  c.shadowColor='#a75b42';c.shadowOffsetY=12;
  c.fillStyle='#fff8df';c.fill();c.shadowOffsetY=0;
  c.strokeStyle=ink;c.lineWidth=9;c.stroke();
  lettering(scoreCredit,540,128,48);
  c.drawImage(logo,215,147,650,254);
  c.drawImage(hero,227,383,626,431);
  sparkle(215,531,.95);sparkle(270,477,.44);
  sparkle(862,642,.58);sparkle(810,545,1.2);
  lettering(formatPoints(score),540,905,164,'#853a22',840);
  line(1004);
  const stats=[['판매',sales+'개'],['최대 콤보',peak+'콤보'],['명품',perfectBatches+'알']];
  stats.forEach(([label,value],i)=>{
    const x=254+i*286;
    lettering(label,x,1066,39,'#795335');
    lettering(value,x,1132,62,ink,250);
  });
  line(1186);
  lettering('minho-nim.github.io/jjonku-rush',540,1228,36,'#8a5035');
  return canvas.toDataURL('image/png');
}

let sharedRound=null;
function notifyShare(message){
  $('shareStatus').textContent=message;
}
$('shareScore').onclick=async()=>{
  if(state.view!=='result'||sharePanel.open)return;
  const round=sharedRound=kitchen.game;
  const card=$('scoreCard');
  card.hidden=true;
  $('cardWait').hidden=false;
  $('cardWait').textContent='기록을 그리고 있어요';
  $('manualScore').hidden=true;
  $('saveScore').disabled=true;
  $('sendScore').hidden=typeof navigator.share!=='function';
  $('copyScore').classList.toggle('primary',$('sendScore').hidden);
  notifyShare('친구가 링크를 열면 내 점수에 도전해요.');
  sharePanel.showModal();
  try{
    const image=await drawScoreCard(round);
    if(round!==sharedRound)return;
    card.src=image;
    card.alt=scoreTitle+' · '+formatPoints(round.score)+' · '+round.sales+'개 판매 · 최대 '+round.peak+'콤보 · 명품 '+round.perfectBatches+'알';
    card.hidden=false;
    $('cardWait').hidden=true;
    $('saveScore').disabled=false;
  }catch{
    if(round===sharedRound)$('cardWait').textContent=formatPoints(round.score)+' · 이미지 준비 실패';
  }
};
$('closeShare').onclick=()=>sharePanel.close();
sharePanel.onclose=()=>{
  sharedRound=null;
  $('scoreCard').removeAttribute('src');
  $('shareScore').focus({preventScroll:true});
};
$('sendScore').onclick=async()=>{
  const round=sharedRound;
  try{
    await navigator.share(scoreMessage(round));
  }catch(error){
    if(round===sharedRound&&error.name!=='AbortError')notifyShare('공유 메뉴를 열 수 없어요. 아래에서 복사해 주세요.');
  }
};
$('copyScore').onclick=async()=>{
  const round=sharedRound;
  const {text,url}=scoreMessage(round);
  const message=text+'\n'+url;
  try{
    await navigator.clipboard.writeText(message);
    if(round===sharedRound)notifyShare('기록과 링크를 복사했어요!');
  }catch{
    if(round!==sharedRound)return;
    const field=$('manualScore');
    field.value=message;field.hidden=false;field.focus();field.select();
    notifyShare('아래 글을 선택해 직접 복사해 주세요.');
  }
};
$('saveScore').onclick=()=>{
  const link=document.createElement('a');
  link.href=$('scoreCard').src;
  link.download='jjonku-rush-'+sharedRound.score+'.png';
  link.click();
  notifyShare('저장이 안 되면 이미지를 길게 눌러 주세요.');
};
