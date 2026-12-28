// One shared workstation. Each batch fills the three serving plates.
function makeCounter(random=Math.random){
  const cfg=counterRules;
  const tastes=powderNames.length;
  const slots=[0,1,2];
  const game={
    left:cfg.duration, lives:cfg.hearts, sales:0, score:0, chain:0, peak:0,
    heat:0, fever:0, target:-1, stars:0, jackpots:0, lock:0, started:false, ended:false, lost:0,
    quality:[false,false,false], perfectBatches:0, pleased:0, tips:0,
    plates:[false,false,false], prep:beginBatch(), batches:0, gold:false,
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
    const f=first?i:(other.flavors[0]+1+pick(tastes-1))%tastes;
    const flavors=special?[f,(f+1+pick(tastes-1))%tastes]:[f];
    const total=first?cfg.patience+[1,0,2][i]*cfg.stagger:
      cfg.latePatience+(cfg.patience-cfg.latePatience)*game.left/cfg.duration+(special?cfg.specialPatience:0);
    // Each seat shows a different preference, including after simultaneous refills.
    const available=wishes.map((_,j)=>j).filter(j=>!game.guests.some(g=>g.animal===j));
    const animal=first?[1,0,2][i]:available[pick(available.length)];
    return {id:++serial,animal,flavors,total,wait:total,away:0};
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
  function beginBatch(){
    return {stage:0,progress:0,left:0,right:0,elapsed:0,
      made:[],edges:[false,false],pulls:[false,false],turn:[0,0],
      taps:0,onBeat:0,lastTap:0};
  }
  function fillPlates(gold){
    game.gold=gold;
    game.plates.fill(true);
    game.prep=null;
  }
  // Stage 0 uses travel across the pan, stage 1 uses two independent pulls,
  // stage 2 uses angular travel. Values are fractions of the gesture goal.
  function earned(p){
    // Rhythm and path are two ways to earn the same characteristic.
    if(p.taps>=cfg.tapSteps[p.stage]&&p.onBeat===p.taps)return true;
    if(p.stage===0)return p.edges.every(Boolean);
    if(p.stage===1)return p.pulls.every(Boolean);
    return Math.max(...p.turn)>=.75;
  }
  function work(stage,amount,side,sample){
    const p=game.prep;
    if(!p||game.ended||stage!==p.stage||!(amount>0))return;
    game.started=true;
    if(sample){
      if(stage===0){
        p.edges[0] ||= sample.min<=145;
        p.edges[1] ||= sample.max>=435;
      }else if(stage===1){
        p.pulls[side==='left'?0:1] ||= sample.length>=100;
      }else if(sample.radius>=67&&sample.radius<=166){
        p.turn[sample.clockwise?0:1]+=Math.min(amount,1-p.progress);
      }
    }
    if(stage===1){
      if(side!=='left'&&side!=='right')return;
      p[side]=Math.min(1,p[side]+amount);
      p.progress=(p.left+p.right)/2;
    }else p.progress=Math.min(1,p.progress+amount);
    if(p.progress<1-1e-6)return;
    p.made.push(earned(p));
    p.taps=p.onBeat=0;
    p.progress=0;
    if(++p.stage===3){
      game.batches++;
      game.quality=p.made;
      if(game.quality.every(Boolean))game.perfectBatches++;
      fillPlates(p.elapsed<=cfg.batchBonusTime);
      emit('batch',-1);
    }else emit('step',p.stage);
  }
  function tap(){
    const p=game.prep;
    if(!p||game.ended)return;
    const interval=p.elapsed-p.lastTap;
    p.lastTap=p.elapsed;
    if(!p.taps||(interval>=cfg.beatMin&&interval<=cfg.beatMax))p.onBeat++;
    p.taps++;
    if(p.stage===1){
      const side=p.left<1?'left':'right';
      work(1,1,side);
    }else work(p.stage,1/cfg.tapSteps[p.stage]);
  }
  function pan(i){
    if(game.ended||game.lock||game.prep||!game.plates[i])return;
    game.hand={i,flavors:[],gold:game.gold,extra:false};
    emit('take',i);
  }
  function dip(f,sliding=false){
    if(game.ended||game.lock||!game.hand)return;
    const h=game.hand;
    if(h.flavors.includes(f)){
      if(!h.extra){h.extra=true;emit('extra',f)}
      return;
    }
    // A second dip makes a two-flavour cookie only while a special is on the board.
    const special=game.guests.some(g=>!g.away&&g.flavors.length===2);
    const first=h.flavors[0];
    // Swiping across three bowls keeps the endpoints, skipping the middle bowl.
    const mix=special&&first!==undefined&&first!==f&&(sliding||h.flavors.length===1);
    if(!mix)h.extra=false;
    h.flavors=mix?[first,f]:[f];
    emit('dip',f);
  }
  function wrong(i){
    breakChain();game.lock=cfg.missDelay;game.hand.flavors=[];game.hand.extra=false;emit('wrong',i);
  }
  function useCookie(){
    const i=game.hand.i;
    game.hand=null;
    if(game.fever)return;
    game.plates[i]=false;
    if(!game.plates.some(Boolean))game.prep=beginBatch();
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
    fillPlates(true);
    assignStar();
    emit('fever',-1);
  }
  function updateBox(dt){
    const box=game.box;
    if(!box){
      if(!offers.length||cfg.duration-game.left<offers[0])return;
      offers.shift();
      const f=pick(tastes);
      game.box={flavors:[f,f,(f+1+pick(tastes-1))%tastes],active:false,time:cfg.decide};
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
    const wish=wishes[g.animal];
    const match=wish.skill===undefined?h.extra===wish.extra:game.quality[wish.skill];
    const grade=game.quality.filter(Boolean).length;
    const mood=!match||grade===0?'unsure':grade===3?'love':'smile';
    const comment=!match?wish.miss:grade===0?'조금 아쉬워':grade===3?'인생 쫀쿠!':wish.praise;
    const tip=match?cfg.preferenceTip:0;
    if(match)game.tips++;
    if(mood==='love')game.pleased++;
    const points=(cfg.base+grade*cfg.skillPoints+tip+(h.extra?cfg.extraCoat:0)+(special?cfg.doubleOrder:0)+(h.gold?cfg.golden:0)+
      (g.wait>g.total*.6?cfg.quickTip:0)+Math.min(cfg.maxBonus,game.chain*cfg.chainStep))*(game.fever?2:1);
    game.score+=points;
    g.away=cfg.refill;
    g.reaction={mood,comment,points,tip,grade};
    useCookie();
    const star=game.target===i;
    const jackpot=star&&++game.stars===cfg.starGoal;
    if(jackpot){
      game.score+=cfg.starBonus;
      game.jackpots++;
    }
    emit('sold',i,{points,mood,tip,grade,gold:h.gold,extra:h.extra,special,flavors:h.flavors,star,jackpot});
    if(star)assignStar();
    countOrder(1);
  }
  function advance(dt){
    if(game.ended||!game.started||dt<=0)return;
    game.left=Math.max(0,game.left-dt);
    if(!game.left){end();return}
    updateBox(dt);
    game.lock=Math.max(0,game.lock-dt);
    if(game.prep)game.prep.elapsed+=dt;
    const wasFever=game.fever>0;
    game.fever=Math.max(0,game.fever-dt);
    if(wasFever&&!game.fever){
      game.stars=0;
      emit('cool',-1);
    }
    for(const i of slots){
      const g=game.guests[i];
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
  return {game,events,advance,work,tap,pan,dip,serve,pack,activate};
}
