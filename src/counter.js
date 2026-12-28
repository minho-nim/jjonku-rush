// Prepare the two ingredients independently. Only the board joins them.
function makeCounter(random=Math.random){
  const cfg=counterRules;
  const tastes=powderNames.length;
  const slots=[0,1,2];
  const game={
    left:cfg.duration, lives:cfg.hearts, sales:0, score:0, chain:0, peak:0,
    heat:0, fever:0, target:-1, stars:0, jackpots:0, lock:0, started:false, ended:false, lost:0,
    roast:null,quality:[false,false,false], perfectBatches:0, pleased:0, tips:0,
    fire:beginBatch(), pot:beginBatch(1), board:beginBatch(2), tray:[null,null,null], batches:0,
    get prep(){
      if(this.board.progress||this.canRoll)return this.board;
      if(this.fire.hot||this.fire.resting&&this.canAdd)return this.fire;
      if(!this.board.shell)return this.pot;
      return this.board.portions.length?this.board:this.fire;
    },
    get canPrep(){return !this.ended&&!this.fever},
    get needsSpread(){return this.board.portions.some(v=>!v.spread)},
    get canRoll(){return !!(this.board.shell&&this.board.portions.length&&!this.needsSpread&&!this.board.ready)},
    get canTapAdd(){
      const f=this.fire;
      return this.canRoll&&this.canAdd&&(f.resting||f.hot&&(f.taps>=cfg.tapSteps[0]||f.wide&&f.progress>=1));
    },
    get canAdd(){return !this.board.progress&&this.board.portions.length<3},
    get canPlate(){return this.board.ready&&this.tray.filter(v=>!v).length>=this.board.portions.length},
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
  function beginBatch(stage=0){
    return {stage,progress:0,elapsed:0,
      portions:[],shell:false,loaded:false,hot:false,resting:false,heatMs:0,wide:false,ready:false,turn:[0,0],
      taps:0,onBeat:0,lastTap:0};
  }
  function select(i){
    if(game.ended||game.lock||!game.tray[i])return;
    game.hand=game.tray[i];
    game.quality=game.hand.quality;game.roast=game.hand.roast;
  }
  function readyCookie(quality,gold,roast,i=game.tray.indexOf(null)){
    if(i<0)return;
    game.tray[i]={flavors:[],gold,extra:false,quality,roast};
    if(!game.hand)select(i);
  }
  function refill(){
    game.hand=null;
    const i=game.tray.findIndex(Boolean);
    if(i>=0)select(i);
    else if(game.fever)readyCookie(game.quality,true,game.roast);
  }
  // Adding a portion and starting the heat are separate actions.
  function loadPan(){
    if(!game.canPrep||game.lock||game.fire.loaded)return;
    game.started=game.fire.loaded=true;
    emit('loaded',0);
  }
  function loadPot(){
    if(!game.canPrep||game.lock||game.pot.loaded)return;
    game.started=game.pot.loaded=true;
    emit('loaded',1);
  }
  function addSpread(){
    if(!game.canPrep||game.lock||game.board.progress||!game.needsSpread)return;
    for(const v of game.board.portions)v.spread=true;
    emit('spread',2);
  }
  function ignite(){
    if(!game.canPrep||game.lock||!game.fire.loaded||game.fire.resting)return;
    game.started=game.fire.hot=true;
  }
  function roast(){
    const p=game.fire;
    if(p.heatMs>cfg.toastMax)return 'burnt';
    if(p.heatMs<cfg.toastMin)return 'soft';
    return p.wide||p.taps>=3&&p.onBeat===p.taps?'crisp':'uneven';
  }
  function finishPan(){
    const p=game.fire,b=game.board;
    if(!game.canPrep||game.lock||!(p.hot||p.resting))return;
    if(!game.canAdd){
      // A drop on a busy board takes the pan off the heat without adding
      // a portion to a batch already being rolled.
      if(p.hot){
        p.hot=false;p.resting=true;
        emit('rest',0);
      }
      return;
    }
    const result=roast();
    if(!b.portions.length)b.elapsed=Math.max(b.elapsed,p.elapsed);
    b.portions.push({roast:result,spread:false,start:b.portions.length?b.elapsed-p.elapsed:0});
    game.fire=beginBatch();
    emit('added',1,{roast:result});
  }
  function pour(){
    if(!game.canPrep||game.lock||game.board.shell||!game.pot.ready)return;
    game.board.elapsed=Math.max(game.board.elapsed,game.pot.elapsed);
    game.board.shell=true;
    game.board.chewy=game.pot.chewy;
    game.pot=beginBatch(1);
    emit('poured',1);
  }
  function place(slot){
    const b=game.board;
    if(!b.ready||game.ended||game.lock||game.fever||game.tray[slot]!==null)return;
    const empty=slots.filter(i=>i!==slot&&!game.tray[i]);
    if(b.portions.length>empty.length+1)return;
    const destinations=[slot,...empty];
    b.portions.forEach((portion,i)=>{
      const quality=[portion.roast==='crisp',b.chewy,b.round];
      if(quality.every(Boolean))game.perfectBatches++;
      readyCookie(quality,b.elapsed-portion.start<=cfg.batchBonusTime,portion.roast,destinations[i]);
    });
    game.batches++;
    game.board=beginBatch(2);
    emit('batch',-1);
  }
  function station(stage){
    return stage===0?game.fire:stage===1?game.pot:game.board;
  }
  function work(stage,amount,sample){
    const p=station(stage);
    if(game.ended||game.lock||game.fever||stage!==p.stage||!(amount>0)||p.ready)return;
    if(stage===0){
      if(!p.loaded||p.resting)return;
      ignite();
      if(sample)p.wide ||= sample.min<=180&&sample.max>=400;
      p.progress=Math.min(1,p.progress+amount);
      return;
    }
    if(stage===1&&!p.loaded)return;
    if(stage===2&&!game.canRoll)return;
    game.started=true;
    if(sample&&sample.radius>=55&&sample.radius<=180)
      p.turn[sample.clockwise?0:1]+=Math.min(amount,1-p.progress);
    p.progress=Math.min(1,p.progress+amount);
    if(p.progress<1-1e-6)return;
    const skill=Math.max(...p.turn)>=.70||p.taps>=cfg.tapSteps[stage]&&p.onBeat===p.taps;
    if(stage===1){
      p.chewy=skill;
      p.ready=true;
      emit('melt',1,{chewy:skill});
    }else{
      p.round=skill;
      p.ready=true;
      emit('rolled',2);
    }
  }
  function tap(stage){
    if(game.ended||game.lock||game.fever)return;
    const b=game.board;
    if(stage===undefined){
      if(b.ready){place(game.tray.indexOf(null));return}
      if(!game.canRoll&&(game.fire.hot&&game.fire.taps>=cfg.tapSteps[0]||game.fire.resting&&game.canAdd)){finishPan();return}
      stage=game.prep.stage;
      if(stage===2&&game.needsSpread){addSpread();return}
    }
    if(stage===3){addSpread();return}
    if(stage===1&&!game.pot.loaded){loadPot();return}
    if(stage===0&&!game.fire.loaded){loadPan();return}
    if(stage===0&&(game.fire.resting||game.canTapAdd)){finishPan();return}
    if(stage===2&&!game.canRoll&&game.canAdd&&(game.fire.hot||game.fire.resting)){finishPan();return}
    if((stage===1||stage===2&&!b.shell)&&game.pot.ready){pour();return}
    if(stage===2&&(!b.shell||game.needsSpread))return;
    const p=station(stage);
    if(p.stage!==stage||p.ready||stage===2&&!p.portions.length)return;
    const interval=p.elapsed-p.lastTap;
    p.lastTap=p.elapsed;
    if(!p.taps||interval>=cfg.beatMin&&interval<=cfg.beatMax)p.onBeat++;
    p.taps++;
    work(stage,1/cfg.tapSteps[stage]);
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
    const burnt=h.roast==='burnt';
    const match=!burnt&&(wish.skill===undefined?h.extra===wish.extra:game.quality[wish.skill]);
    const grade=burnt?0:game.quality.filter(Boolean).length;
    const mood=match?['unsure','content','smile','love'][grade]:'unsure';
    const miss=burnt?'탄 맛이 나요…':wish.skill===0&&h.roast==='soft'?'아직 눅눅해요':wish.miss;
    const comment=match?['조금 아쉬워',wish.okay,wish.praise,wish.best][grade]:miss;
    const tip=match?cfg.preferenceTip:0;
    if(match)game.tips++;
    if(mood==='love')game.pleased++;
    const points=(cfg.base+grade*cfg.skillPoints+tip+(h.extra?cfg.extraCoat:0)+(special?cfg.doubleOrder:0)+(h.gold?cfg.golden:0)+
      (g.wait>g.total*.6?cfg.quickTip:0)+Math.min(cfg.maxBonus,game.chain*cfg.chainStep))*(game.fever?2:1);
    game.score+=points;
    g.away=cfg.refill;
    g.reaction={mood,comment,points,tip,grade,flavors:h.flavors,quality:game.quality,roast:h.roast};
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
    if(!game.fever){
      if(game.board.shell||game.board.portions.length)game.board.elapsed+=dt;
      if(game.pot.loaded)game.pot.elapsed+=dt;
      if(game.fire.loaded)game.fire.elapsed+=dt;
      if(game.fire.hot)game.fire.heatMs+=dt;
    }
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
  return {game,events,advance,work,tap,loadPan,loadPot,addSpread,ignite,roast,finishPan,pour,place,select,dip,serve,pack,activate};
}
