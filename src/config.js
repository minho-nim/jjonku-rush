const stages = [
  {title:'카다이프 볶기',hint:'바늘이 초록 칸에 오면 불을 꺼요', button:'불 끄기', kind:'toast',
   travel:1800, zone:.32}, // 첫 도전은 576ms 동안 성공
  {title:'피스타치오 속 만들기',hint:'그릇 안을 세 바퀴 저어요',button:'섞기',kind:'mix',
   goal:3}, // 세 바퀴를 돌면 골고루 섞인다
  {title:'마시멜로 녹이기',hint:'이번엔 조금 빨라요. 초록 칸에서 멈춰요',button:'불 끄기',kind:'melt',
   travel:1500,zone:.24}, // 두 번째 타이밍은 360ms
  {title:'쫀득하게 감싸기',hint:'화살표를 눌러 반죽을 접어요',button:'감싸기',kind:'fold',
   goal:4}, // 반죽 위, 아래, 양쪽
  {title:'코코아 가루 묻히기',hint:'쿠키를 잡고 좌우로 굴려요',button:'굴리기',kind:'roll',
   goal:3} // 작업대 너비 세 배
];
const rules = {
  step:.5, // 버튼 한 번에 반 바퀴 또는 작업대 너비 절반
  maxStars:3, minStars:1, // 완성하면 별 하나는 보장
  transition:870 // 성공 장면과 다음 재료를 구분하는 짧은 여유
};

// A fixed shift makes scores comparable. No bonus time or points for retries.
const rushRules={
  duration:60000, transition:410, serve:800, penalty:480,
  base:100, bullseye:20, streakBonus:20, streakLimit:5,
  roasts:[['살짝',.28],['노릇하게',.5],['바싹',.72]],
  powder:['코코아','딸기','말차'],
  colors:[['#a45630','#77361e','#c4794e'],['#fa989e','#d05369','#ffd0bb'],['#a9c74a','#668232','#e3e983']],
  directions:['위','오른쪽','아래','왼쪽']
};
function orderPoints(chain,perfect){
  const r=rushRules;
  return r.base+r.bullseye*perfect+r.streakBonus*Math.max(0,Math.min(r.streakLimit,chain-1));
}
