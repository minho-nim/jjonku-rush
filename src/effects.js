// Short Web Audio transients for the pan, powder and cookie. No sampled assets.
let audioContext,noiseBuffer,output;
function sfx(kind='pop',streak=0,grade=2){
  if(muted)return;
  try{
    const ac=audioContext??=new AudioContext();
    if(ac.state==='suspended')ac.resume();
    if(!output){
      output=ac.createDynamicsCompressor();
      output.threshold.value=-13;
      output.ratio.value=5;
      output.attack.value=.002;
      output.release.value=.09;
      output.connect(ac.destination);
      noiseBuffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*.4),ac.sampleRate);
      const samples=noiseBuffer.getChannelData(0);
      for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
    }
    const now=ac.currentTime;
    function play(src,node,t,length,level){
      const gain=ac.createGain();
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(level,t+.004);
      gain.gain.exponentialRampToValueAtTime(.0001,t+length);
      node.connect(gain).connect(output);
      src.start(t);src.stop(t+length+.004);
    }
    function pulse(a,b,len,level,delay=0){
      const osc=ac.createOscillator(),t=now+delay;
      osc.frequency.setValueAtTime(a,t);
      osc.frequency.exponentialRampToValueAtTime(b,t+len);
      play(osc,osc,t,len,level);
    }
    function grit(hz,len,level,delay=0){
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter();
      src.buffer=noiseBuffer;
      filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.8;
      src.connect(filter);
      play(src,filter,now+delay,len,level);
    }
    switch(kind){
      case 'burn':grit(2100,.38,.27);pulse(161,65,.18,.19);break;
      case 'cook':pulse(245,91,.13,.21);grit(4600,.31,.095,.015);break;
      case 'seal':pulse(225,90,.105,.23);grit(920,.094,.19);pulse(506,950,.125,.13,.05);break;
      case 'stretch':pulse(190,605,.19,.13);grit(970,.08,.12);break;
      case 'roll':pulse(360,126,.103,.17);grit(740,.11,.14);break;
      case 'dip':grit(1650,.12,.27);pulse(370,144,.085,.085);break;
      case 'take':pulse(225,610,.085,.18);grit(3100,.05,.1);break;
      case 'ready':pulse(1020,850,.17,.095);break;
      case 'oops':pulse(218,74,.23,.18);grit(510,.125,.13);break;
      case 'fever':grit(2400,.38,.23);pulse(145,1270,.29,.23);pulse(210,75,.19,.2,.12);break;
      case 'sell':case 'star':case 'jackpot':{
        const pitch=750+Math.min(streak,12)*46;
        // The jaws close 110 ms after the plate leaves the player's hand.
        pulse(325,540,.072,.09);
        pulse(186+grade*47,72,.135,.17+grade*.045,.11);
        grit(840+grade*600,.103,.19+grade*.065,.11);
        for(let i=0;i<grade;i++){
          grit(4800-i*930,.058,.17+i*.039,.135+i*.023);
        }
        if(grade>0)pulse(310,126,.085,.11,.214);
        if(grade>=2)pulse(pitch,pitch*1.17,.16,.106,.265);
        if(grade===3||kind!=='sell')pulse(2010,1960,.17,.082,.318);
        if(kind==='jackpot'){grit(3500,.23,.18,.15);pulse(540,1630,.23,.15,.18)}
        break;
      }
      case 'yay':pulse(575,1230,.24,.13);break;
      default:pulse(410,745,.095,.13);
    }
  }catch{} // Gameplay remains available without Web Audio.
}
const calm=matchMedia('(prefers-reduced-motion: reduce)');
function motion(el,frames,ms,remove=false){
  if(calm.matches||!el.animate){
    if(remove)el.remove();
    return;
  }
  const animation=el.animate(frames,{duration:ms,easing:'ease-out'});
  if(remove)animation.onfinish=()=>el.remove();
}
function spring(el){
  motion(el,[{transform:'scale(.86,1.14)'},{transform:'scale(1.16,.9)',offset:.35},{transform:'scale(1)'}],250);
}
function crumbs(el,color,count,spread){
  if(calm.matches)return;
  const rect=el.getBoundingClientRect();
  const distance=Math.min(rect.width,rect.height)*spread;
  for(let i=0;i<count;i++){
    const dot=document.createElement('i');
    const angle=Math.PI*2*i/count;
    const r=distance*(.65+.35*Math.random());
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.72;
    dot.className='crumb';
    dot.style.left=(rect.left+rect.width/2)+'px';
    dot.style.top=(rect.top+rect.height*.52)+'px';
    dot.style.backgroundColor=i%3===0?'#fff4ad':color;
    $('flecks').append(dot);
    motion(dot,[
      {transform:'scale(.55)'},
      {transform:'translate('+x+'px,'+(y-r*.25)+'px) rotate(90deg)',offset:.46,opacity:1},
      {transform:'translate('+x*1.35+'px,'+(y+r*.4)+'px) scale(.3) rotate(180deg)',opacity:0}
    ],365+i*9,true);
  }
}
function delivery(guest,order){
  const {star,jackpot,grade}=order;
  spring($('cash'));
  sfx(jackpot?'jackpot':star?'star':'sell',kitchen.game.chain,grade);
  if(calm.matches)return;
  const face=guest.querySelector('.visitor');
  const rect=face.getBoundingClientRect();
  if(star){
    const target=$('starCount').children[kitchen.game.stars-1].getBoundingClientRect();
    const token=document.createElement('span');
    token.className='token';
    token.innerHTML=starIcon;
    const x=rect.left+rect.width/2,y=rect.top+rect.height*.5;
    token.style.left=x+'px';token.style.top=y+'px';
    $('flecks').append(token);
    const dx=target.left+target.width/2-x,dy=target.top+target.height/2-y;
    motion(token,[{transform:'scale(.6)'},{transform:'translate('+dx*.5+'px,'+dy*.8+'px) scale(1.2)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.4)'}],385,true);
  }
}
