const powderNames=['코코아','딸기','말차'];
const counterRules={
  duration:60000, hearts:3,
  offers:[17000,40000], jitter:4000, decide:4000, pack:8000, boxPoints:900,
  // Three overlapping pans. A fresh cookie spends 0.9 s in the bonus zone.
  cook:2300, perfect:900, burn:4450, warning:1150,
  // Stagger the opening deadlines so a slow first sale doesn't empty all seats.
  patience:15500, stagger:3300, latePatience:10300, refill:1150,
  specialAfter:4, specialEvery:3, specialPatience:4000,
  streak:4, fever:6000, starGoal:3, starBonus:600, base:100, doubleOrder:100, golden:30,
  quickTip:20, chainStep:10, maxBonus:70, missDelay:420
};
