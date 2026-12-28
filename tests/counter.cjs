// Pure simulation. The UI tests exercise the same rules in the standalone HTML.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const make=vm.runInNewContext(['src/config.js','src/counter.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nmakeCounter');
{
  const c=make(),g=c.game;
  c.advance(60000);
  assert.equal(g.left,60000);
  assert.equal(g.hand,null);
  c.loadPan();c.work(0,1);c.loadPot();c.work(1,.4);
  assert(g.fire.hot&&g.pot.progress===.4);
  c.finishPan();c.finishPan();c.pour();c.work(2,1);
  assert(!g.fire.hot&&!g.board.shell&&g.board.portions.length===1);
  c.work(1,.6);c.work(2,1);
  assert(g.pot.ready&&!g.board.shell&&!g.board.progress);
  c.pour();c.pour();
  assert(g.board.shell&&!g.pot.ready&&g.canPrep);
  c.addSpread();c.work(2,.4);c.work(2,.6);
  assert(!g.hand&&g.board.ready);
  c.place(0);c.place(1);
  assert.equal(g.tray.filter(Boolean).length,1);
  assert(g.hand.gold);
  c.dip(0);c.serve(1);c.dip(1);c.serve(1);
  assert.equal(g.score,0);
  c.advance(420);c.dip(1);c.serve(1);
  assert.equal(g.score,150);
  assert.equal(g.hand,null);
  for(const i of [0,2]){batch(c);c.dip(i);c.serve(i)}
  assert.equal(g.prep.stage,1);
  c.tap();c.advance(5100);
  for(let i=0;i<17;i++)c.tap();
  assert.equal(g.hand.gold,false);
  c.advance(24000);
  assert.equal(g.lives,0);
  assert(g.ended);
  c.pack();assert.equal(g.hand,null);
}
function batch(c){
  for(let i=0;i<18;i++)c.tap();
  assert(c.game.hand&&!c.game.board.shell);
}
{
  const c=make(()=>0),g=c.game;
  batch(c);
  for(const i of [0,1,2]){if(i)batch(c);c.dip(i);c.serve(i)}
  c.advance(1300);
  batch(c);
  c.dip(g.guests[1].flavors[0]);c.serve(1);
  assert.equal(g.heat,4);
  assert.equal(g.fever,0);
  c.activate();
  assert.equal(g.fever,6000);
  assert.equal(g.target,0);
  c.advance(5);c.activate();
  assert.equal(g.fever,5995);
  c.advance(1150);
  const j=g.guests.findIndex(v=>v.flavors.length===2);
  const points=g.score;

  const pair=[...g.guests[j].flavors].reverse();
  c.dip(pair[0],true);
  if(Math.abs(pair[0]-pair[1])===2)c.dip(1,true);
  c.dip(pair[1],true);c.serve(j);
  assert.equal(g.specials,1);
  assert.equal(g.score-points,580);
  assert(g.hand&&!g.hand.flavors.length);
  assert.equal(g.stars,0);
  c.advance(1200);
  for(const n of [1,2,3]){
    const i=g.target;
    c.dip(g.guests[i].flavors[0]);c.serve(i);
    assert.equal(g.stars,n);
  }
  assert.equal(g.jackpots,1);
  assert.equal(g.target,-1);
  assert.equal(g.score-points,580+400+420+440+600);
  c.advance(1300);
  assert.equal(g.target,-1);
  c.advance(4000);
  assert.equal(g.fever,0);
  assert.equal(g.stars,0);
}
{
  const c=make(()=>0),g=c.game;
  c.activate();assert.equal(g.fever,0);
  batch(c);g.heat=4;c.dip(0);c.serve(1);
  assert.equal(g.heat,4);
  c.advance(500);c.dip(1);c.activate();
  assert.equal(g.hand.flavors[0],1);
  assert.equal(g.target,0);
  c.serve(1);assert.equal(g.stars,0);
  g.guests[0].wait=10;c.advance(15);
  assert.equal(g.target,2);
  c.advance(5985);assert.equal(g.target,-1);
}
{
  const c=make(()=>0),g=c.game;
  batch(c);
  c.dip(1);c.dip(1);c.dip(1);c.serve(1);
  assert.equal(g.score,190);
  batch(c);c.dip(1);c.dip(1);c.serve(2);
  assert.equal(g.hand.extra,false);
  assert(g.hand);
  c.advance(500);c.dip(2);c.serve(2);
  assert.equal(g.score,340);
}
// Same speed bonus, different technique. A missed wish never voids a correct order.
for(const [beat,grade,score,mood] of [[0,0,150,'unsure'],[240,3,270,'love']]){
  const c=make(),g=c.game;
  for(let i=0;i<18;i++){c.tap();c.advance(beat)}
  c.dip(1);c.serve(1);
  assert.equal(g.guests[1].reaction.grade,grade);
  assert.equal(g.guests[1].reaction.mood,mood);
  assert.equal(g.score,score);
  assert.equal(g.pleased,grade===3?1:0);
  assert.equal(g.perfectBatches,g.pleased);
  assert.equal(g.chain,1);
}
{
  const c=make(),g=c.game;
  for(const i of [1,2]){
    c.loadPot();c.work(1,1,{radius:100,clockwise:true});c.pour();
    c.loadPan();c.work(0,1,{min:60,max:510});c.advance(600);c.finishPan();
    c.addSpread();c.work(2,.5,{radius:100,clockwise:true});
    c.work(2,.5,{radius:100,clockwise:false});c.place(0);
    assert.deepEqual([...g.quality],[true,true,false]);
    c.dip(i);c.serve(i);assert(g.prep);
  }
  assert.equal(g.guests[1].reaction.mood,'smile');
  assert.equal(g.guests[1].reaction.tip,60);
  assert.equal(g.guests[2].reaction.mood,'unsure');
  assert.equal(g.guests[2].reaction.tip,0);
  assert.equal(g.chain,2);
}
for(const animal of [3,4])for(const extra of [true,false]){
  const c=make(),g=c.game;
  for(let i=0;i<18;i++){c.tap();c.advance(250)}
  Object.assign(g.guests[0],{animal,flavors:[3,4]});
  c.dip(3);c.dip(4);if(extra)c.dip(4);
  c.serve(0);
  const match=extra===(animal===3);
  assert.equal(g.tips,+match);
  assert.equal(g.guests[0].reaction.mood,match?'love':'unsure');
  assert.equal(g.score,310+(extra?40:0)+(match?60:0));
}
// Accepting is separate from placing a cookie, even with a coating in hand.
for(const f of [0,4]){
  const c=make(()=>0),g=c.game;
  batch(c);c.advance(14000);g.chain=2;c.dip(f);
  c.pack();
  assert(g.box.active&&g.box.time===15000);
  assert.equal(g.chain,2);assert.equal(g.hand.flavors[0],f);
  assert(!g.box.flavors.includes(null));
  if(!f){c.pack();assert(g.prep&&!g.hand&&g.box.flavors.includes(null))}
}
{
  const c=make(()=>0),g=c.game;
  batch(c);c.advance(14000);c.dip(0);c.pack(true);
  assert(g.box.active&&g.box.flavors.includes(null)&&g.prep&&!g.hand);
}
const pairs=new Set();
for(let seed=1;seed<=200;seed++){
  let n=seed;
  const c=make(()=>((n=(1664525*n+1013904223)>>>0)/4294967296)),g=c.game;
  batch(c);
  for(const i of [0,1,2]){if(i)batch(c);c.dip(i);c.serve(i)}
  c.advance(1200);batch(c);
  c.dip(g.guests[0].flavors[0]);c.serve(0);c.advance(1200);
  assert.equal(new Set(g.guests.map(v=>v.animal)).size,3);
  pairs.add([...g.guests[0].flavors].sort().join(''));
}
assert.equal(pairs.size,10);
const combos=new Set(),times=new Set();
for(let seed=0;seed<100;seed++){
  let n=seed;
  const c=make(()=>((n=(1664525*n+1013904223)>>>0)/4294967296)),g=c.game;
  c.tap();
  // Isolate the timed offers from walk-outs; these are checked separately above.
  for(const guest of g.guests){guest.wait=guest.total=90000;guest.away=0}
  for(const start of [14000,37000]){
    while(!g.box&&!g.ended)c.advance(50);
    const when=60000-g.left;
    assert(when>=start&&when<=start+3000);
    times.add(when);
    const flavors=[...g.box.flavors];
    combos.add(flavors.join(''));
    assert.equal(new Set(flavors).size,2);
    const before=g.score;
    const chain=g.chain;
    switch(seed%3){
      case 0:c.advance(4000);assert.equal(g.chain,chain);break;
      case 1:c.pack();c.advance(15000);assert.equal(g.chain,0);assert.equal(g.score,before);break;
      case 2:
        c.pack();
        for(let i=0;i<3;i++){
          batch(c);c.advance(3300);
          c.dip(flavors.pop());c.pack();
          assert(g.prep&&!g.hand);
        }
        assert.equal(g.score,before+900);break;
    }
    assert.equal(g.box,null);
  }
  c.advance(g.left);
  assert(g.ended&&g.left===0);
  assert.equal(c.events.filter(e=>e.type==='offer').length,2);
}
assert.equal(combos.size,20);assert(times.size>10);
console.log('OK: gesture steps, plate consumption, recovery, fever, half-and-half, 100 rounds with two timed offers and all twenty box recipes');

const circle={radius:100,clockwise:true},sweep={min:60,max:500};
for(const [ms,result] of [[449,'soft'],[450,'crisp'],[1350,'crisp'],[1351,'burnt']]){
  const c=make(),g=c.game;
  c.loadPot();c.work(1,1,circle);c.pour();
  c.loadPan();c.work(0,1,sweep);c.advance(ms);
  assert.equal(c.roast(),result);
  c.finishPan();c.addSpread();c.work(2,1,circle);c.place(2);
  assert.equal(g.tray[2].roast,result);
  c.dip(0);c.serve(0);
  const r=g.guests[0].reaction;
  assert.equal(r.tip,result==='crisp'?60:0);
  assert.equal(r.grade,result==='burnt'?0:result==='soft'?2:3);
  if(result==='burnt')assert.equal(r.comment,'탄 맛이 나요…');
  if(result==='soft')assert.equal(r.comment,'아직 눅눅해요');
}
for(const n of [1,2,3]){
  const c=make(),g=c.game;
  c.loadPot();c.work(1,1,circle);c.pour();
  for(let i=0;i<n;i++){
    c.loadPan();c.work(0,1,i===1?null:sweep);c.advance(600);c.finishPan();
    assert.equal(g.board.portions[i].roast,i===1?'uneven':'crisp');
  }
  c.addSpread();c.work(2,.2,circle);
  c.loadPan();c.work(0,1);c.finishPan();
  assert.equal(g.board.portions.length,n);
  c.work(2,.8,circle);
  assert(!g.hand);
  c.place(0);
  assert.equal(g.tray.filter(Boolean).length,n);
  assert.equal(g.perfectBatches,n===1?1:n-1);
  for(let i=0;i<n;i++){
    c.select(i);c.dip(i);
    assert.deepEqual([...g.hand.quality],[i!==1,true,true]);
  }
  for(let i=n-1;i>=0;i--){
    c.select(i);
    assert.deepEqual([...g.hand.flavors],[i]);
    c.serve(i);
    assert.equal(g.guests[i].reaction.grade,i===1?2:3);
    assert.equal(g.tray.filter(Boolean).length,i);
    if(i===2){c.loadPot();c.work(1,1);c.pour();c.loadPan();c.work(0,1);c.finishPan()}
  }
  assert.equal(g.sales,n);
  if(n===3)assert.equal(g.board.portions.length,1);
}
{
  const c=make(),g=c.game;
  c.loadPot();c.work(1,1);c.pour();
  for(let i=0;i<4;i++){c.loadPan();c.work(0,1);c.finishPan()}
  g.heat=4;c.activate();c.advance(6000);
  assert.equal(g.hand,null);
  assert.equal(g.board.portions.length,3);
  for(let i=0;i<6;i++)c.tap();
  assert.equal(g.tray.filter(Boolean).length,3);
}
console.log('OK: parallel prep, manual transfer, roast thresholds, 1–3 portions, separate grades, reverse service, fever recovery');
// A full board of fillings can wait for the pot. Heat stops at transfer.
{
  const c=make(),g=c.game;
  for(let i=0;i<3;i++){
    c.loadPan();c.work(0,1,sweep);c.advance(550);c.finishPan();
  }
  assert(!g.canAdd&&g.canPrep);
  c.advance(1800);
  assert(g.board.portions.every(v=>v.roast==='crisp'));
  c.loadPot();c.work(1,1,circle);c.addSpread();c.work(2,1,circle);
  assert(g.pot.ready&&!g.board.progress);
  c.pour();c.addSpread();c.work(2,1,circle);c.place(1);
  assert.equal(g.perfectBatches,3);
  assert(g.canAdd&&g.canPrep);
}
// Hold both ingredients through fever, then use the board tap shortcut.
{
  const c=make(),g=c.game;
  c.loadPan();c.loadPot();
  for(let i=0;i<4;i++){c.tap(0);c.tap(1);c.advance(200)}
  g.heat=4;c.activate();c.advance(6000);
  assert.equal(g.fire.heatMs,800);
  assert(g.pot.ready&&!g.board.shell);
  c.tap(2);
  assert.equal(g.board.portions[0].roast,'crisp');
  assert(!g.board.shell&&g.pot.ready);
  c.tap(2);
  assert(g.board.shell&&g.board.chewy);
}

// One cook can be rolling while the next two ingredients are being prepared.
{
  const c=make(),g=c.game;
  c.ignite();c.work(0,1,sweep);c.finishPan();
  assert(!g.started&&!g.fire.loaded&&!g.board.portions.length);
  c.loadPan();c.loadPan();c.advance(1700);
  assert(g.fire.loaded&&!g.fire.hot&&g.fire.heatMs===0);
  c.work(0,1,sweep);c.advance(100);c.finishPan();
  c.loadPot();c.work(1,1);c.pour();
  c.addSpread();c.work(2,.3,circle);
  c.loadPan();c.work(0,1,sweep);c.loadPot();c.work(1,1,circle);
  c.advance(700);c.pour();c.finishPan();c.finishPan();
  assert(g.fire.resting&&g.pot.ready&&g.board.portions.length===1);
  assert(!g.board.chewy&&g.board.portions[0].roast==='soft');
  c.advance(1600);assert.equal(g.fire.heatMs,700);
  c.work(2,.7,circle);c.place(0);
  assert.equal(g.tray[0].roast,'soft');
  c.finishPan();c.pour();c.addSpread();c.work(2,1,circle);c.place(2);
  assert.equal(g.tray[2].roast,'crisp');
  assert(g.tray[2].quality.every(Boolean)&&!g.tray[1]);
}
// A finished batch waits for enough free plates without overwriting any.
{
  const c=make(),g=c.game;
  batch(c);c.dip(0);
  const first=g.hand;
  c.loadPot();c.work(1,1,circle);c.pour();
  for(let i=0;i<3;i++){c.loadPan();c.work(0,1);c.finishPan()}
  c.addSpread();c.work(2,1,circle);c.place(1);
  assert(!g.canPlate&&g.board.ready&&g.hand===first&&g.tray.filter(Boolean).length===1);
  c.serve(0);assert(g.canPlate);c.place(1);
  assert.equal(g.tray.filter(Boolean).length,3);
}
console.log('OK: empty pan, parallel batches, off-heat hold, separate quality, full plates');

// Each new filling needs its own spread, even when a previous one is already coated.
{
  const c=make(),g=c.game;
  c.work(1,1,circle);c.pour();c.addSpread();
  assert(!g.board.shell&&!g.started);
  c.loadPot();c.work(1,1,circle);c.pour();
  assert(!g.pot.loaded&&g.board.shell);
  c.loadPan();c.work(0,1,sweep);c.finishPan();
  c.work(2,1,circle);
  assert(g.needsSpread&&!g.board.progress);
  c.addSpread();c.addSpread();
  c.loadPan();c.work(0,1,sweep);c.finishPan();
  assert.deepEqual(Array.from(g.board.portions,v=>!!v.spread),[true,false]);
  c.work(2,1,circle);
  assert(g.needsSpread&&!g.board.progress);
  c.addSpread();c.work(2,1,circle);c.place(0);
  assert(!g.needsSpread&&g.tray.filter(Boolean).length===2);
}

// A ready board owns its tap, even if a second portion is still roasting.
for(const action of ['board','space','pan']){
  const c=make(),g=c.game;
  for(let i=0;i<13;i++)c.tap();
  assert(g.canRoll);
  c.loadPan();
  for(let i=0;i<4;i++){c.tap(0);c.advance(160)}
  assert(g.canTapAdd);
  if(action==='pan'){
    c.tap(0);
    assert.equal(g.board.portions.length,2);
    assert(!g.fire.loaded&&g.needsSpread&&!g.canRoll);
    assert.equal(g.board.portions[1].roast,'crisp');
  }else{
    c.tap(action==='board'?2:undefined);
    assert.equal(g.board.portions.length,1);
    assert.equal(g.board.progress,.25);
    assert(g.fire.hot&&!g.canTapAdd);
  }
}
console.log('OK: board and Space roll one portion, pan tap adds one portion');
