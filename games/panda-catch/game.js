'use strict';
const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const panda = [
 '   ###       ###',
 '  #####*****#####',
 '  ####*******####',
 '  ###*********###',
 ' ##***********##',
 ' #***##***##***#',
 ' #**#*#***#*#**#',
 ' #**###***###**#',
 ' #*pp***#***pp*#',
 ' ##****#*#****##',
 '  ###*********###',
 ' ####*******####',
 ' ######***######',
 ' ###*********###',
 '  ###*********###',
 '  ####*****####',
 '   ####***####',
 '   ####   ####'
];
const leaf = [
 '       ggggg','    g glllg','   glggllg','   glgggg',
 '   ggg','    gggggg','   g glllg','  g   ggggg',' g','g'
];
const rock = [
 '   #####','  #wwsss#',' #wwsssss#',' #sssssssd#',
 '#sssssssdd#','#ssssssddd#','#ssddddddd#',' #########'
];
const colors = {'#':'#202335','*':'#fffdf0',p:'#ff9395',g:'#125e37',l:'#91ed35',w:'#e3ecf2',s:'#8f98ac',d:'#505875'};
function box(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function sprite(rows,x,y,size=1) {
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) {
      if(row[i]!==' ') box(x+i*size,y+j*size,size,size,colors[row[i]]);
    }
  });
}
let x=96, items=[], score=0, best=0, running=false, muted=false, audio;
let begin,last,nextDrop, direction=0, target=null, flashUntil=0, delta;
const storageKey='panda-catch-best';
try { best=Number(localStorage.getItem(storageKey)) || 0; } catch {}
$('#best').textContent=best;

function draw(now) {
  box(0,0,192,176,'#99e3ee');
  for(const a of [16,118]) {
    box(a,22,46,6,'#fffde7');
    box(a+8,17,30,6,'#fffde7');
    box(a+14,12,12,6,'#fffde7');
  }
  for(let i=0;i<192;i+=4) {
    const h=Math.round(6*Math.sin(i/17));
    box(i,97+h*2,4,60,'#70ccc0');
    box(i,118-h,4,44,'#52b593');
  }
  for(const a of [2,14,173,185]) {
    for(let y=a%5-18;y<160;y+=22) {
      box(a,y,5,21,'#379e78');
      box(a+1,y,2,20,'#83d888');
      box(a-1,y,7,2,'#26866c');
      box(a-4,y+6,5,3,'#379e78');
      box(a+5,y+12,5,3,'#379e78');
    }
  }
  box(0,156,192,20,'#a06947');
  box(0,156,192,8,'#4c9d46');
  box(0,156,192,4,'#b5ea52');
  for(let i=0;i<192;i+=12) box(i,166+i%7,5,2,'#db985a');
  box(x-17,157,34,3,'#48853e');
  sprite(panda,x-17,122,2);
  for(const item of items) sprite(item.stone?rock:leaf,item.x-6,item.y);
  if(now<flashUntil) {
    ctx.font='bold 11px monospace';
    ctx.fillStyle=delta>0?'#105329':'#a31a28';
    ctx.fillText(delta>0?'+10':'-10',x-10,118);
  }
}
function beep(hz) {
  if(muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if(audio.state==='suspended') audio.resume();
  const tone=audio.createOscillator(), gain=audio.createGain();
  tone.type='square';
  tone.frequency.value=hz;
  gain.gain.value=0.045;
  gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.14);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime+0.15);
}
$('#sound').onclick=()=>{
  muted=!muted;
  $('#sound').textContent=muted?'音 OFF':'音 ON';
  beep(650);
};
function frame(now) {
  const elapsed=(now-begin)/1000;
  const dt=Math.min(0.1,(now-last)/1000);
  last=now;
  $('#time').textContent=Math.max(0,Math.ceil(60-elapsed));
  if(elapsed>=60) {
    running=false;
    $('strong').textContent='終了！ '+score+'点';
    $('#start').textContent='リトライ';
    $('aside').hidden=false;
    beep(330);
    return;
  }
  const speed=elapsed/60;
  x=target ?? x+direction*145*dt;
  x=Math.max(17,Math.min(175,x));
  if(now>=nextDrop) {
    items.push({x:8+Math.random()*176,y:-10,stone:Math.random()<0.25});
    nextDrop=now+920-550*speed;
  }
  items=items.filter(item=>{
    item.y+=dt*(54+77*speed);
    if(item.y>=114 && item.y<155 && Math.abs(item.x-x)<20) {
      delta=item.stone?-10:10;
      score+=delta;
      flashUntil=now+350;
      $('#score').textContent=score;
      beep(item.stone?135:880);
      if(score>best) {
        best=score;
        $('#best').textContent=best;
        try { localStorage.setItem(storageKey,best); } catch {}
      }
      return false;
    }
    return item.y<156;
  });
  draw(now);
  requestAnimationFrame(frame);
}
$('#start').onclick=()=>{
  if(running) return;
  running=true;
  $('aside').hidden=true;
  x=96;
  items=[];
  score=direction=flashUntil=0;
  target=null;
  $('#score').textContent=0;
  begin=last=nextDrop=performance.now();
  requestAnimationFrame(frame);
  beep(530);
};
const arrows={ArrowLeft:-1,ArrowRight:1};
window.onkeydown=e=>{
  if(running && arrows[e.key]) {
    e.preventDefault();
    direction=arrows[e.key];
  }
};
window.onkeyup=e=>{ if(direction===arrows[e.key]) direction=0; };
function release() { direction=0; target=null; }
window.onblur=release;
document.querySelectorAll('footer button').forEach((button,i)=>{
  button.onpointerdown=e=>{
    button.setPointerCapture(e.pointerId);
    direction=i?1:-1;
  };
  button.onlostpointercapture=release;
});
function drag(e) {
  const rect=canvas.getBoundingClientRect();
  target=(e.clientX-rect.left)*192/rect.width;
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag(e);
};
canvas.onpointermove=e=>{ if(canvas.hasPointerCapture(e.pointerId)) drag(e); };
canvas.onlostpointercapture=release;
items=[{x:48,y:15},{x:151,y:97,stone:true},{x:41,y:109},{x:164,y:31}];
draw(0);
