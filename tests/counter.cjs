// Pure simulation. The UI tests exercise the same rules in the standalone HTML.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const make=vm.runInNewContext(['src/config.js','src/counter.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+'\nmakeCounter');
{
  const c=make(),g=c.game;
  c.advance(60000);
  assert.equal(g.left,60000);
  c.pan(1);assert.equal(g.hand,null);
  c.work(0,1);c.work(1,1,'right');c.work(1,1,'right');
  assert.equal(g.prep.progress,.5);
  c.work(1,1,'left');c.work(2,.4);
  assert.equal(g.prep.stage,2);
  c.work(2,.6);
  assert(g.gold&&g.plates.every(Boolean));
  c.pan(1);c.dip(0);c.serve(1);c.dip(1);c.serve(1);
  assert.equal(g.score,0);
  c.advance(420);c.dip(1);c.serve(1);
  assert.equal(g.score,150);
  c.pan(1);assert.equal(g.hand,null);
  for(const i of [0,2]){c.pan(i);c.dip(i);c.serve(i)}
  assert.equal(g.prep.stage,0);
  c.advance(5100);
  batch(c);
  assert.equal(g.gold,false);
  c.advance(24000);
  assert.equal(g.lives,0);
  assert(g.ended);
  c.pan(1);c.pack();assert.equal(g.hand,null);
}
function batch(c){
  for(let i=0;i<10;i++)c.tap();
  assert(c.game.plates.every(Boolean));
}
{
  const c=make(()=>0),g=c.game;
  batch(c);
  for(const i of [0,1,2]){c.pan(i);c.dip(i);c.serve(i)}
  c.advance(1300);
  batch(c);
  c.pan(1);c.dip(g.guests[1].flavors[0]);c.serve(1);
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
  c.pan(1);
  const pair=[...g.guests[j].flavors].reverse();
  c.dip(pair[0],true);
  if(Math.abs(pair[0]-pair[1])===2)c.dip(1,true);
  c.dip(pair[1],true);c.serve(j);
  assert.equal(g.specials,1);
  assert.equal(g.score-points,580);
  assert(g.plates.every(Boolean));
  assert.equal(g.stars,0);
  c.advance(1200);
  for(const n of [1,2,3]){
    const i=g.target;
    c.pan(i);c.dip(g.guests[i].flavors[0]);c.serve(i);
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
  batch(c);c.pan(1);g.heat=4;c.dip(0);c.serve(1);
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
  c.pan(1);c.dip(1);c.dip(1);c.dip(1);c.serve(1);
  assert.equal(g.score,190);
  c.pan(2);c.dip(1);c.dip(1);c.serve(2);
  assert.equal(g.hand.extra,false);
  assert.equal(g.plates[2],true);
  c.advance(500);c.dip(2);c.serve(2);
  assert.equal(g.score,340);
}
// Same speed bonus, different technique. A missed wish never voids a correct order.
for(const [beat,grade,score,mood] of [[0,0,150,'unsure'],[240,3,270,'love']]){
  const c=make(),g=c.game;
  for(let i=0;i<10;i++){c.tap();c.advance(beat)}
  c.pan(1);c.dip(1);c.serve(1);
  assert.equal(g.guests[1].reaction.grade,grade);
  assert.equal(g.guests[1].reaction.mood,mood);
  assert.equal(g.score,score);
  assert.equal(g.pleased,grade===3?1:0);
  assert.equal(g.perfectBatches,g.pleased);
  assert.equal(g.chain,1);
}
{
  const c=make(),g=c.game;
  c.work(0,1,null,{min:60,max:510});
  for(const side of ['left','right'])c.work(1,1,side,{length:110});
  c.work(2,.5,null,{radius:100,clockwise:true});
  c.work(2,.5,null,{radius:100,clockwise:false});
  assert.deepEqual([...g.quality],[true,true,false]);
  for(const i of [1,2]){c.pan(i);c.dip(i);c.serve(i)}
  assert.equal(g.guests[1].reaction.mood,'smile');
  assert.equal(g.guests[1].reaction.tip,60);
  assert.equal(g.guests[2].reaction.mood,'unsure');
  assert.equal(g.guests[2].reaction.tip,0);
  assert.equal(g.chain,2);
}
for(const animal of [3,4])for(const extra of [true,false]){
  const c=make(),g=c.game;
  for(let i=0;i<10;i++){c.tap();c.advance(250)}
  Object.assign(g.guests[0],{animal,flavors:[3,4]});
  c.pan(0);c.dip(3);c.dip(4);if(extra)c.dip(4);
  c.serve(0);
  const match=extra===(animal===3);
  assert.equal(g.tips,+match);
  assert.equal(g.guests[0].reaction.mood,match?'love':'unsure');
  assert.equal(g.score,310+(extra?40:0)+(match?60:0));
}
const pairs=new Set();
for(let seed=1;seed<=200;seed++){
  let n=seed;
  const c=make(()=>((n=(1664525*n+1013904223)>>>0)/4294967296)),g=c.game;
  batch(c);
  for(const i of [0,1,2]){c.pan(i);c.dip(i);c.serve(i)}
  c.advance(1200);batch(c);
  c.pan(0);c.dip(g.guests[0].flavors[0]);c.serve(0);c.advance(1200);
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
  for(const start of [17000,40000]){
    while(!g.box&&!g.ended)c.advance(50);
    const when=60000-g.left;
    assert(when>=start&&when<=start+4000);
    times.add(when);
    const flavors=[...g.box.flavors];
    combos.add(flavors.join(''));
    assert.equal(new Set(flavors).size,2);
    const before=g.score;
    const chain=g.chain;
    switch(seed%3){
      case 0:c.advance(4000);assert.equal(g.chain,chain);break;
      case 1:c.pack();c.advance(12000);assert.equal(g.chain,0);assert.equal(g.score,before);break;
      case 2:
        c.pack();
        batch(c);
        c.advance(2300);
        for(let i=0;i<3;i++){c.pan(i);c.dip(flavors.pop());c.pack()}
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
