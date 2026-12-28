// All durations are in active milliseconds. Only the cooker being carried is off the heat.
function makeCounter(random=Math.random){
  const cfg=counterRules;
  const slots=[0,1,2];
  const game={
    left:cfg.duration, lives:cfg.hearts, sales:0, score:0, chain:0, peak:0,
    heat:0, fever:0, target:-1, stars:0, jackpots:0, lock:0, started:false, ended:false, lost:0, burnt:0,
    pans:slots.map(i=>({state:i===1?'gold':'idle',age:i===1?cfg.cook:0})),
    guests:[], hand:null, specials:0, box:null, boxes:0
  };
  const events=[];
  const emit=(type,slot,data={})=>events.push({type,slot,...data});
  const pick=n=>Math.floor(random()*n);
  // Separate windows cannot overlap and even the last box can be filled before closing.
  const offers=cfg.offers.map(start=>start+pick(cfg.jitter+1));
  let serial=0,nextSpecial=cfg.specialAfter;
  function customerAt(i,first=false){
    const other=game.guests[i];
    const special=!first && game.sales>=nextSpecial && !game.guests.some(v=>!v.away&&v.flavors.length===2);
    if(special)nextSpecial=game.sales+cfg.specialEvery;
    const f=first?i:(other.flavors[0]+1+pick(2))%3;
    const flavors=special?[f,(f+1+pick(2))%3]:[f];
    const total=first?cfg.patience+[1,0,2][i]*cfg.stagger:
      cfg.latePatience+(cfg.patience-cfg.latePatience)*game.left/cfg.duration+(special?cfg.specialPatience:0);
    return {id:++serial,animal:first?[1,0,2][i]:(other.animal+1+pick(4))%5,flavors,total,wait:total,away:0};
  }
  for(const i of slots)game.guests.push(customerAt(i,true));
  function breakChain(){
    game.chain=0;
    if(game.heat<cfg.streak)game.heat=0;
  }
  function end(){
    game.ended=true;game.hand=null;
    emit('end',-1);
  }
  function phase(age){
    if(age<cfg.cook)return 'cooking';
    if(age<cfg.cook+cfg.perfect)return 'gold';
    if(age<cfg.cook+cfg.burn-cfg.warning)return 'ready';
    if(age<cfg.cook+cfg.burn)return 'hot';
    return 'burnt';
  }
  function setPan(i,status,age){
    const pan=game.pans[i];
    if(pan.state!==status)emit('pan',i,{status});
    Object.assign(pan,{state:status,age});
  }
  function pan(i){
    if(game.ended||game.lock)return;
    const p=game.pans[i];
    game.started=true;
    if(p.state==='idle'||p.state==='burnt'){
      setPan(i,'cooking',0);emit('cook',i);return;
    }
    if(p.state==='cooking'){emit('early',i);return}
    if(game.hand?.i===i){game.hand.flavors=[];emit('take',i);return}
    game.hand={i,flavors:[],gold:p.state==='gold'};
    emit('take',i);
  }
  function dip(f,sliding=false){
    if(game.ended||game.lock||!game.hand)return;
    const h=game.hand;
    // A second dip makes a two-flavour cookie only while a special is on the board.
    const special=game.guests.some(g=>!g.away&&g.flavors.length===2);
    const first=h.flavors[0];
    // Swiping across three bowls keeps the endpoints, skipping the middle bowl.
    const mix=special&&first!==undefined&&first!==f&&(sliding||h.flavors.length===1);
    h.flavors=mix?[first,f]:[f];
    emit('dip',f);
  }
  function wrong(i){
    breakChain();game.lock=cfg.missDelay;game.hand.flavors=[];emit('wrong',i);
  }
  function useCookie(){
    const i=game.hand.i;
    game.hand=null;
    setPan(i,game.fever?'gold':'idle',game.fever?cfg.cook:0);
  }
  function countOrder(count){
    game.sales+=count;game.chain++;
    game.peak=Math.max(game.peak,game.chain);
    if(!game.fever&&game.heat<cfg.streak&&++game.heat===cfg.streak)emit('charged',-1);
  }
  function assignStar(){
    if(!game.fever||game.stars>=cfg.starGoal){
      game.target=-1;
      return;
    }
    if(game.target>=0&&!game.guests[game.target].away)return;
    const waiting=slots.filter(i=>!game.guests[i].away);
    game.target=waiting.length?waiting[pick(waiting.length)]:-1;
  }
  function activate(){
    if(game.ended||game.heat!==cfg.streak||game.fever)return;
    game.heat=0;game.fever=cfg.fever;game.stars=0;
    for(const i of slots)setPan(i,'gold',cfg.cook);
    assignStar();
    emit('fever',-1);
  }
  function updateBox(dt){
    const box=game.box;
    if(!box){
      if(!offers.length||cfg.duration-game.left<offers[0])return;
      offers.shift();
      const f=pick(3);
      game.box={flavors:[f,f,(f+1+pick(2))%3],active:false,time:cfg.decide};
      emit('offer',-1);
      return;
    }
    box.time-=dt;
    if(box.time<=0){
      if(box.active){breakChain();emit('late',-1)}
      game.box=null;
    }
  }
  function pack(){
    const box=game.box,h=game.hand;
    if(!box||game.ended||game.lock)return;
    if(!box.active){
      box.active=true;box.time=cfg.pack;emit('accept',-1);
      if(!h?.flavors.length)return;
    }
    if(!h)return;
    if(!h.flavors.length){emit('plain',-1);return}
    const slot=box.flavors.indexOf(h.flavors[0]);
    if(slot===-1||h.flavors.length!==1){wrong(-1);return}
    box.flavors[slot]=null;
    useCookie();
    if(box.flavors.some(f=>f!==null)){emit('packed',-1);return}
    const points=cfg.boxPoints*(game.fever?2:1);
    game.box=null;game.boxes++;game.score+=points;
    emit('shipped',-1,{points});
    countOrder(box.flavors.length);
  }
  function serve(i){
    const h=game.hand,g=game.guests[i];
    if(game.ended||game.lock||!h)return;
    if(g.away){emit('away',i);return}
    if(!h.flavors.length){emit('plain',i);return}
    if(g.flavors.length!==h.flavors.length||!g.flavors.every(f=>h.flavors.includes(f))){
      wrong(i);return;
    }
    const special=g.flavors.length===2;
    if(special)game.specials++;
    const points=(cfg.base+(special?cfg.doubleOrder:0)+(h.gold?cfg.golden:0)+
      (g.wait>g.total*.6?cfg.quickTip:0)+Math.min(cfg.maxBonus,game.chain*cfg.chainStep))*(game.fever?2:1);
    game.score+=points;
    g.away=cfg.refill;
    useCookie();
    const star=game.target===i;
    const jackpot=star&&++game.stars===cfg.starGoal;
    if(jackpot){
      game.score+=cfg.starBonus;
      game.jackpots++;
    }
    emit('sold',i,{points,gold:h.gold,special,flavors:h.flavors,star,jackpot});
    if(star)assignStar();
    countOrder(1);
  }
  function advance(dt){
    if(game.ended||!game.started||dt<=0)return;
    game.left=Math.max(0,game.left-dt);
    if(!game.left){end();return}
    updateBox(dt);
    game.lock=Math.max(0,game.lock-dt);
    const cookingTime=Math.max(0,dt-game.fever);
    const wasFever=game.fever>0;
    game.fever=Math.max(0,game.fever-dt);
    if(wasFever&&!game.fever){
      game.stars=0;
      emit('cool',-1);
    }
    for(const i of slots){
      const p=game.pans[i],g=game.guests[i];
      if(i!==game.hand?.i&&cookingTime&&p.state!=='idle'&&p.state!=='burnt'){
        const age=p.age+cookingTime;
        const status=phase(age);
        setPan(i,status,age);
        if(status==='burnt'){game.burnt++;breakChain();emit('burn',i)}
      }
      if(g.away){
        g.away=Math.max(0,g.away-dt);
        if(!g.away){game.guests[i]=customerAt(i);emit('arrive',i)}
      }else{
        g.wait=Math.max(0,g.wait-dt);
        if(!g.wait){
          g.away=cfg.refill;game.lost++;game.lives--;breakChain();emit('leave',i);
          if(!game.lives){end();return}
        }
      }
    }
    assignStar();
  }
  return {game,events,advance,pan,dip,serve,pack,activate};
}
