// The pan adds one portion. A shared pull and roll finish only the portions on the board.
function makeCounter(random=Math.random){
  const cfg=counterRules;
  const tastes=powderNames.length;
  const slots=[0,1,2];
  const game={
    left:cfg.duration, lives:cfg.hearts, sales:0, score:0, chain:0, peak:0,
    heat:0, fever:0, target:-1, stars:0, jackpots:0, lock:0, started:false, ended:false, lost:0,
    quality:[false,false,false], perfectBatches:0, pleased:0, tips:0,
    fire:beginBatch(), board:null, tray:[null,null,null], batches:0,
    get prep(){return this.board||this.fire},
    get canCook(){
      const board=this.board;
      return !this.fever&&(!board||board.stage===1&&!board.progress)&&
        this.tray.filter(Boolean).length+(board?.portions.length||0)<3;
    },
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
      portions:[],edges:[false,false],pulls:[false,false],turn:[0,0],
      taps:0,onBeat:0,lastTap:0};
  }
  function select(i){
    if(game.ended||game.lock||!game.tray[i])return;
    game.hand=game.tray[i];
    game.quality=game.hand.quality;
  }
  function readyCookie(quality,gold,thin=false){
    const i=game.tray.indexOf(null);
    if(i<0)return;
    game.tray[i]={flavors:[],gold,extra:false,quality,thin};
    if(!game.hand)select(i);
  }
  function refill(){
    game.hand=null;
    const i=game.tray.findIndex(Boolean);
    if(i>=0)select(i);
    else if(game.fever)readyCookie(game.quality,true);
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
    const p=stage===0?game.fire:game.board;
    if(!p||game.ended||game.lock||game.fever||stage!==p.stage||!(amount>0))return;
    if(p.sealing)return;
    if(stage===2&&p.portions.length>game.tray.filter(v=>!v).length)return;
    if(stage===0&&!game.canCook)return;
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
    const skill=earned(p);
    if(stage===0){
      const board=game.board??={...beginBatch(),stage:1};
      board.portions.push({crisp:skill,start:board.elapsed-p.elapsed});
      game.fire=beginBatch();
      emit('step',1);
    }else if(stage===1){
      p.stretched=skill;
      p.sealing=true;
      emit('wrap',1);
    }else{
      for(const portion of p.portions){
        const quality=[portion.crisp,p.chewy,skill];
        if(quality.every(Boolean))game.perfectBatches++;
        readyCookie(quality,p.elapsed-portion.start<=cfg.batchBonusTime,p.thin);
      }
      game.batches++;
      game.board=null;
      emit('batch',-1);
    }
  }
  // A cancelled press leaves the filling open. Only a release commits the seal.
  function seal(duration,beat=false){
    const p=game.board;
    if(!p?.sealing||game.ended||game.lock||game.fever)return;
    const timed=duration>=cfg.sealMin&&duration<=cfg.sealMax;
    p.chewy=p.stretched&&(timed||beat);
    p.thin=!beat&&duration>cfg.sealMax;
    p.sealing=false;
    p.stage=2;p.taps=p.onBeat=p.progress=0;
    emit('step',2,{chewy:p.chewy,thin:p.thin});
  }
  function tap(stage=game.prep.stage){
    const p=stage===0?game.fire:game.board;
    if(!p||p.stage!==stage||game.ended||game.lock||game.fever||(!stage&&!game.canCook))return;
    const interval=p.elapsed-p.lastTap;
    if(p.sealing){
      const beat=p.taps===2&&p.onBeat===2&&interval>=cfg.beatMin&&interval<=cfg.beatMax;
      seal(0,beat);
      return;
    }
    p.lastTap=p.elapsed;
    if(!p.taps||(interval>=cfg.beatMin&&interval<=cfg.beatMax))p.onBeat++;
    p.taps++;
    if(p.stage===1){
      const side=p.left<1?'left':'right';
      work(1,1,side);
    }else work(p.stage,1/cfg.tapSteps[p.stage]);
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
    game.tray[game.tray.indexOf(game.hand)]=null;
    refill();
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
    if(game.ended||game.lock||game.heat!==cfg.streak||game.fever)return;
    game.heat=0;game.fever=cfg.fever;game.stars=0;
    if(!game.hand)refill();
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
  function pack(drop=false){
    const box=game.box,h=game.hand;
    if(!box||game.ended||game.lock)return;
    if(!box.active){
      box.active=true;box.time=cfg.pack;emit('accept',-1);
      if(!drop||!h?.flavors.length)return;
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
    const mood=match?['unsure','content','smile','love'][grade]:'unsure';
    const miss=h.thin&&wish.skill===1?'피가 얇아요…':wish.miss;
    const comment=match?['조금 아쉬워',wish.okay,wish.praise,wish.best][grade]:miss;
    const tip=match?cfg.preferenceTip:0;
    if(match)game.tips++;
    if(mood==='love')game.pleased++;
    const points=(cfg.base+grade*cfg.skillPoints+tip+(h.extra?cfg.extraCoat:0)+(special?cfg.doubleOrder:0)+(h.gold?cfg.golden:0)+
      (g.wait>g.total*.6?cfg.quickTip:0)+Math.min(cfg.maxBonus,game.chain*cfg.chainStep))*(game.fever?2:1);
    game.score+=points;
    g.away=cfg.refill;
    g.reaction={mood,comment,points,tip,grade,flavors:h.flavors,quality:game.quality};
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
    if(game.board)game.board.elapsed+=dt;
    if(game.canCook&&(!game.hand&&!game.board||game.fire.progress))game.fire.elapsed+=dt;
    const wasFever=game.fever>0;
    game.fever=Math.max(0,game.fever-dt);
    if(wasFever&&!game.fever){
      game.stars=0;
      // A temporary fever cookie never displaces a full board of real dough.
      if(game.board?.portions.length===3&&game.hand&&!game.hand.flavors.length){
        game.tray[game.tray.indexOf(game.hand)]=null;
        refill();
      }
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
  return {game,events,advance,work,tap,seal,select,dip,serve,pack,activate};
}
