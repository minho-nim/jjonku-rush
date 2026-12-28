const rim='#552e20';
const group=(attrs,content)=>'<g '+attrs+'>'+content+'</g>';
const ellipse=(x,y,rx,ry,c,s='none',w=4)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
const line=(d,c,w=4,f='none')=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`;
// The serving counter uses separate little illustrations so each pan and guest
// can change expression or temperature independently.
const picture=(box,content,cls='')=>`<svg aria-hidden="true" class="${cls}" viewBox="${box}" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
const cafeColors=['#985033','#fa8e9f','#9fbe46','#f6bf51','#514959','#bb643e'];
const cafeShade=['#65301d','#c45267','#648125','#bb732d','#29212d','#7e3d24'];
const cafeLight=['#e79959','#ffe0cb','#e2f889','#fff1a7','#e2d7ce','#ffc178'];
function cookieImage(f=5,second=-1,expression=true,quality=null,roast=null){
  const c=cafeColors[f],dark=cafeShade[f];
  let art=ellipse(50,53,44,38,dark,rim,4)+ellipse(50,48,42,34,c);
  if(second>=0){
    art+=line('M50 15C77 15 91 32 92 51Q87 78 52 82Q40 68 52 52T50 15Z','none',0,cafeColors[second]);
  }
  for(let j=0;j<21;j++){
    const a=j*2.4;
    const x=50+Math.round(Math.sin(a)*(j%3?36:29)),y=48+Math.round(Math.cos(a)*(j%3?29:23));
    art+=ellipse(x,y,2.2,1.8,j%3?cafeShade[x>50&&second>=0?second:f]:cafeLight[f]);
  }
  art+=line('M22 37Q26 29 36 26M43 24h1',cafeLight[f],4);
  if(quality){
    if(!quality[0]&&f===5)art+=ellipse(50,48,42,34,'#ffe2a54d');
    if(!quality[1])art+=line('M17 36L27 41L23 47L30 50M69 72L65 66L72 60','#732f20',3);
    if(quality.every(Boolean))art+=line('M74 17L76 25L84 28L76 30L74 38L71 30L63 28L71 25Z','#b87524',1.6,'#ffffc3');
  }
  if(expression)art+=ellipse(34,49,4,5,rim)+ellipse(66,49,4,5,rim)+ellipse(24,58,7,4,'#ff997f')+ellipse(76,58,7,4,'#ff997f')+line('M44 54q6 8 12 0',rim,3);
  if(quality&&!quality[2])art=group('transform="translate(4 20) rotate(-9 50 50) scale(.96 .74)"',art);
  return picture('0 0 100 100',art,roast==='burnt'?'cookie burnt':'cookie');
}
function guestImage(animal,reaction=null){
  const c=['#fff8ec','#e4a26b','#ffbb74','#faf1d4','#f5a9a4'][animal];
  const cheek='#fe978a',cream='#fff2da',outline='#673822';
  const e=(x,y,a,b,col)=>ellipse(x,y,a,b,col,outline,4);
  let ears='';
  for(const side of [1,-1]){
    const ear=[
      e(45,37,15,34,c)+ellipse(45,33,7,21,'#ffb6a7'),
      e(38,49,20,19,c)+ellipse(37,47,11,10,'#a76237'),
      line('M25 71L24 25Q26 15 65 46',outline,4,c)+line('M33 53L34 34L49 46','none',0,cheek),
      e(36,50,21,22,'#694637'),
      e(35,45,18,23,c)+ellipse(35,46,10,13,'#d27169')
    ][animal];
    ears+=group('transform="translate('+(side===1?0:180)+' 0) scale('+side+' 1)"',ear);
  }
  let face=group('class="ears"',ears)+e(90,90,70,55,c);
  if(animal===2)face+=line('M76 40l3 13m11 -14v16m13 -15 -2 13','#c97c3d',6);
  if(animal===1)face+=ellipse(90,106,27,20,cream);
  if(animal===3)face+=ellipse(61,86,17,20,'#6e4534')+ellipse(119,86,17,20,'#6e4534');
  if(animal===4)face+=e(90,103,19,13,'#f4868b')+ellipse(84,103,2.5,5,rim)+ellipse(96,103,2.5,5,rim);
  const mouth=art=>animal===4?group('transform="translate(18 52) scale(.8 .69)"',art):art;
  const ink=animal===3?cream:rim;
  const {mood,grade}=reaction||{};
  let eyes='',paws='';
  for(const x of [61,119]){
    const left=x===61,b=left?44:136;
    face+=group('class="blush"',ellipse(b,102,mood==='love'?16:12,mood==='love'?10:7,cheek)+line('M'+(b-4)+' 100l-2 4m8 -4 -2 4','#ffd9bd',2));
    if(mood==='love'){
      eyes+=group('transform="translate('+x+' 86)"',line('M0 13Q-21 0 -12 -10Q-6 -16 0 -7Q6 -16 12 -10Q21 0 0 13Z','#853121',2.6,'#ff6472')+ellipse(-7,-6,2,2,'#fff'));
    }else if(mood==='smile'){
      eyes+=line('M'+(x-10)+' 87q10 -18 20 0',ink,5);
    }else if(mood==='unsure'){
      eyes+=line('M'+(x-8)+' 87h16M'+(x-6)+' 75l9 -3',ink,4);
    }else{
      eyes+=ellipse(x,86,6.7,9,'#452118')+ellipse(x-2,82,2.6,3,'white');
    }
    paws+=group('class="paw" style="--reach:'+(left?22:-22)+'px"',e(left?42:138,136,17,12,c));
  }
  const grin=line('M79 97Q90 103 101 97Q90 125 79 97Z',rim,3.4,'#ff816d');
  if(!reaction){
    face+=eyes+group('class="glad"',mouth(grin))+
      group('class="sad"',mouth(line('M80 106Q90 93 100 106',rim,4))+line('M49 68l15 6m67 -6 -15 6',rim,4));
  }else{
    const expressions={
      unsure:line('M79 106q5 -5 11 0t11 0',rim,3.7),
      content:line('M80 101q10 12 20 0',rim,4),
      smile:grin,
      love:line('M74 98Q90 104 106 98Q103 119 90 120Q77 119 74 98Z',rim,3.4,'#ff7963')
    };
    if(mood==='unsure')eyes+=line('M140 63q-15 20 0 21q13 -2 0 -21','#357794',2,'#93e0ff');
    if(mood==='love')eyes+=group('class="twinkle"',line('M14 52l4 11 9 3-9 3-4 11-4-11-8-3 8-3ZM163 39l4 12 10 4-10 3-4 12-4-12-9-3 9-4Z','#a34c19',2.4,'#fff45d'));
    face+=group('class="verdict"',eyes+mouth(expressions[mood]))+
      group('class="chew"',line('M51 77l17 9-17 5M129 77l-17 9 17 5',ink,4.5)+mouth(line('M81 103q5 6 9 0q4 6 9 0',rim,4)));
    // Keep the served portion here. The next plate may already be selected.
    const [a,b]=reaction.flavors;
    face+=group('class="morsel"',cookieImage(a,b,false,reaction.quality,reaction.roast).replace('<svg ','<svg x="53" y="74" width="74" height="74" '));
    for(let i=0;i<2+grade*3;i++){
      const dx=(i%2?1:-1)*(45+grade*9+(i*7)%24),dy=28-(i*37)%92;
      const color=[cafeColors[i%2?b??a:a],'#f7ce68','#acd05c'][i%3];
      face+=group('class="crunch" style="--dx:'+dx+'px;--dy:'+dy+'px"',ellipse(90,109,5,3.7,color,rim,1.4));
    }
  }
  return picture('0 0 180 154',face+paws,'animal');
}
function powderBowl(i){
  const c=cafeColors[i],light=cafeLight[i],shadow=cafeShade[i];
  let a=ellipse(100,114,78,11,'#a7583640')+
    line('M14 54Q20 117 100 117Q180 117 186 54Z',rim,5,'#fff9dd')+
    line('M28 80Q103 115 172 80Q153 113 100 113Q47 113 28 80Z','none',0,'#efc691')+
    ellipse(100,52,87,35,'#fffbed',rim,5)+ellipse(100,52,77,27,shadow,rim,3)+
    line('M25 55Q99 -18 175 55C165 82 41 90 25 55Z',shadow,3,c)+
    line('M54 41Q74 29 91 29M101 29h4',light,5);
  for(let n=0;n<42;n++){
    const x=100+Math.cos(n*2.4)*Math.sqrt(n)*10,y=55+Math.sin(n*2.4)*Math.sqrt(n)*3;
    a+=ellipse(x,y,n%2+1.5,n%2+1,n%4===0?light:shadow);
  }
  return picture('0 0 200 130',a,'dish');
}
function stoveImage(){
  const base=ellipse(116,145,98,17,'#89411f44')+
    line('M19 96V126Q22 157 116 157T213 126V96Z',rim,5,'#e0765f')+
    ellipse(116,99,97,40,'#ffbd94',rim,5)+ellipse(116,100,80,31,'#653b2d',rim,4)+
    ellipse(116,143,14,10,'#fff4de',rim,3)+line('M116 137v5',rim,3);
  let fire='';
  for(let x=49;x<200;x+=22)fire+=line(`M${x} 98q-15 18 1 27q18 -7 -1 -27Z`,'#f36729',3,'#ffe466');
  return picture('0 0 240 166',base+group('class="flame"',fire)+
    line('M159 51L212 9Q234 -4 236 20L193 72Z',rim,5,'#cf8049')+
    line('M197 31l18 -13','#ffcf91',5)+ellipse(223,17,5,4,'#fff3c6',rim,2)+
    line('M14 61Q17 121 116 121Q215 121 218 61Z',rim,5,'#7e6260')+
    ellipse(116,61,102,47,'#b99a86',rim,5)+ellipse(116,62,93,39,'#453638',rim,3)+
    line('M42 45Q72 27 108 29','#896f6a',4),'stove');
}

function plateImage(){
  return picture('0 0 240 166',ellipse(120,123,108,31,'#ac592b4d')+
    ellipse(120,104,109,44,'#dbab7c',rim,5)+
    ellipse(120,96,111,44,'#fff6e1',rim,5)+
    ellipse(120,97,97,36,'#fffbed','#77b09b',6)+
    ellipse(120,101,73,23,'#efcf9e'),'plate');
}
