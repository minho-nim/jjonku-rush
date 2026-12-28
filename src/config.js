const powderNames=['코코아','딸기','말차','인절미','흑임자'];
const wishes=[
  {name:'쫀득하게',okay:'쫄깃하네',best:'인생 쫀쿠!',skill:1,praise:'쫀득쫀득!',miss:'피가 덜 녹았어…'},
  {name:'바삭하게',okay:'고소하네',best:'바삭 끝판왕!',skill:0,praise:'바삭바삭!',miss:'좀 더 바삭하게'},
  {name:'동그랗게',okay:'귀엽다',best:'달님 같아!',skill:2,praise:'예쁜 동그라미!',miss:'모양이 삐뚤…'},
  {name:'가루 듬뿍',okay:'넉넉해',best:'한 입 더!',extra:true,praise:'가루 가득!',miss:'가루 더 줘요'},
  {name:'가루 살짝',okay:'깔끔해',best:'딱 내 취향!',extra:false,praise:'딱 이만큼!',miss:'가루가 많아…'}
];
const counterRules={
  duration:60000, hearts:3,
  offers:[14000,37000], jitter:3000, decide:4000, pack:15000, boxPoints:900,
  skillPoints:20, preferenceTip:60, beatMin:140, beatMax:650,
  toastMin:450, toastMax:1350, toastScale:1700,
  batchBonusTime:5000, tapSteps:[4,4,4],
  // Stagger the opening deadlines so a slow first sale doesn't empty all seats.
  patience:21000, stagger:3300, latePatience:15000, refill:1150,
  specialAfter:4, specialEvery:3, specialPatience:4000,
  streak:4, fever:6000, starGoal:3, starBonus:600, base:100, doubleOrder:100, golden:30, extraCoat:40,
  quickTip:20, chainStep:10, maxBonus:70, missDelay:420
};
