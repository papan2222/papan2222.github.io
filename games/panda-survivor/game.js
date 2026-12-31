const field=bake(384,384,meadow),music=new Audio('theme.mp3')
music.loop=true;music.volume=.38
let audio,muted=false,best=0,state='title',p,enemies,hazards,shots,drops,fx,time,kills,level,xp,need,skills,timers,spawn,nextBoss,walk,inv,shake,joy,keys={},choices,clock=0
try{best=+localStorage.pandaSurvivorBest||0}catch{}
function sync(){
 if(!muted&&state==='play')music.play().catch(()=>{})
 else music.pause()
 sound.innerText=muted?'♪ OFF':'♪ ON'
 pause.hidden=state!=='play'
}
sound.onclick=()=>{muted=!muted;sync();sound.blur()}
function tone(freq,end,len=.09,type='square'){
 if(!audio||muted||audio.state!=='running')return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+len)
 g.gain.value=.034;g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+len)
}
function resize(){
 unit=Math.max(.8,Math.min(innerWidth/245,innerHeight/215,3))
 W=screenGame.width=round(innerWidth/unit);H=screenGame.height=round(innerHeight/unit)
 c.imageSmoothingEnabled=false;scene=bake(W,H,landscape);joy=null
}
onresize=resize;resize()
const names=['笹ミサイル','回転する竹','笹爆弾','ウォンバット','ナマケモノ','磁石のお守り','風の足袋','おにぎり']
const desc=['近い敵を狙う笹の数と威力がアップ','周囲を回る竹で敵をなぎ倒す','敵の群れをまとめて爆破','仲間が貫通する石を投げる','仲間の冷気で敵を遅くする','経験値を遠くから吸い寄せる','移動速度が上がる','最大HPを増やし、HPを40回復']
function show(s){
 state=s;joy=null;keys={};sync();menu.style.display=s==='play'?'none':'flex'
 if(s==='play'){menu.innerHTML='';return}
 if(s==='title'){
 menu.innerHTML='<h1>パンダサバイバー<small>PANDA SURVIVOR</small></h1><footer><b>BEST　'+best+'</b><button class="start">▶　スタート</button>矢印キー・WASD・ドラッグで移動　｜　自動攻撃</footer>'
 }else{
 let msg=s==='up'?'レベルアップ！　Lv.'+level:s==='pause'?'ひと休み':s==='win'?'生存成功！':'ゲームオーバー'
 menu.innerHTML='<section class="panel"><h2>'+msg+'</h2>'+(s==='up'?choices.map((v,i)=>'<button class="choice"><b>'+(i+1)+'　</b>'+names[v]+'　Lv.'+(skills[v]+1)+'<small>'+desc[v]+'</small></button>').join(''):
 format(time)+'　／　'+kills+' 体撃破<p>SCORE '+score()+'　 BEST '+best+'</p><button class="start">'+(s==='pause'?'再開':'リトライ')+'</button>')+'</section>'
 }
 menu.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(i))
}
function choose(i){
 if(!audio&&window.AudioContext)audio=new AudioContext()
 audio?.resume()
 if(state==='up'){
 let k=choices[i];skills[k]++;timers[k]=0
 if(k===7){p.max+=15;p.hp=Math.min(p.max,p.hp+40)}
 inv=.8
 }else if(state!=='pause'){
 p={x:0,y:0,hp:100,max:100,face:1};skills=[1,0,0,0,0,0,0,0];timers=skills.slice().fill(0)
 enemies=[];hazards=[];shots=[];drops=[];fx=[];time=kills=xp=spawn=walk=inv=shake=0;level=1;need=4;nextBoss=60;music.currentTime=0
 }
 show('play');tone(400,900,.2)
}
function toggle(){if(state==='play')show('pause');else if(state==='pause')choose(0)}
pause.onclick=toggle
document.onvisibilitychange=()=>{if(document.hidden&&state==='play')show('pause')}
onblur=()=>{keys={};joy=null}
onkeydown=e=>{
 let k=e.key.toLowerCase();keys[k]=1
 if(e.repeat)return
 if(k==='escape'||k==='p')toggle()
 else if(state==='up'&&['1','2','3'].includes(k))choose(+k-1)
 else if(k==='enter'&&state!=='play'&&state!=='up'&&document.activeElement!==sound)choose(0)
}
onkeyup=e=>delete keys[e.key.toLowerCase()]
screenGame.onpointerdown=e=>{
 if(joy||state!=='play')return
 screenGame.setPointerCapture(e.pointerId)
 joy={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0}
}
screenGame.onpointermove=e=>{
 if(joy?.id!==e.pointerId)return
 let x=e.clientX-joy.x,y=e.clientY-joy.y,d=Math.max(42,hypot(x,y))
 joy.u=x/d;joy.v=y/d
}
screenGame.onlostpointercapture=e=>{if(joy?.id===e.pointerId)joy=null}
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const format=t=>String(floor(t/60)).padStart(2,'0')+':'+String(floor(t%60)).padStart(2,'0')
const score=()=>kills*10+floor(time)*2+(time>=300?1000:0)
function addEnemy(boss=false){
 let a=random()*PI*2,x=cos(a),y=sin(a),d=Math.min((W/2+20)/Math.abs(x),(H/2+20)/Math.abs(y))
 let k=boss?5:time>45&&random()<.22?2:time>15&&random()<.3?1:0
 let hp=boss?320+time*5:(k===2?33:k===1?8:10)+floor(time/22)*4
 enemies.push({x:p.x+x*d,y:p.y+y*d,k,hp,max:hp,r:boss?20:8,speed:(boss?32:k===1?70:k===2?18:24)+time*.13,hit:0,cold:0,spin:0,alarm:1.5,phase:a})
 if(boss)tone(190,42,.8,'sawtooth')
}
function effect(o,color,r,label='',life=.32,vx=0,vy=0){
 fx.push({x:o.x,y:o.y,color,r,label,life,max:life,vx,vy})
}
function hit(e,n){
 if(e.hp<=0)return
 e.hp-=n;e.hit=.09
 effect(e,'#fff2a5',0,n,.42,random()*24-12,-40)
 if(e.hp<=0){
 kills++;let boss=e.k===5
 drops.push({x:e.x,y:e.y,value:boss?12:e.k===2?2:1})
 if(boss){p.hp=Math.min(p.max,p.hp+30);shake=.3}
 for(let i=0;i<7;i++)effect(e,i%2?'#fff696':'#ff9972',-1,'',.28,random()*110-55,random()*110-55)
 tone(210,75,.1,'triangle')
 }
}
function bambooAt(i){
 let a=time*4+PI*2*i/Math.min(6,skills[1])
 return {x:p.x+cos(a)*43,y:p.y+sin(a)*43,a}
}
function ally(k){return {x:p.x+(k===3?-25:25),y:p.y+14+3*sin(time*5+k)}}
function update(dt){
 time=Math.min(300,time+dt);inv-=dt;shake=Math.max(0,shake-dt)
 let x=joy?.u||(+!!(keys.d||keys.arrowright)-!!(keys.a||keys.arrowleft)),y=joy?.v||(+!!(keys.s||keys.arrowdown)-!!(keys.w||keys.arrowup))
 let d=hypot(x,y),move=(92+skills[6]*10)*dt/Math.max(1,d)
 p.x+=x*move;p.y+=y*move;if(x)p.face=Math.sign(x);walk=d?walk+dt*12:0
 if((spawn-=dt)<=0){
 spawn=Math.max(.105,.64-time*.002)
 if(enemies.length<155){addEnemy();if(time>90&&time%30<5)for(let i=0;i<3;i++)addEnemy()}
 }
 if(time>=nextBoss&&nextBoss<300){addEnemy(true);nextBoss+=60}
 for(let e of enemies){
 let l=dist(e,p)||1,v=e.speed*dt*(e.cold>0?.37:1)
 e.hit-=dt;e.cold-=dt;e.spin-=dt
 e.x+=(p.x-e.x)/l*v;e.y+=(p.y-e.y)/l*v
 if(e.k===5&&(e.alarm-=dt)<=0){
 e.alarm=3.1;hazards.push({x:p.x,y:p.y,t:1.15});tone(360,210,.22)
 }
 if(l<e.r+8&&inv<=0){p.hp-=e.k===5?25:12;inv=.85;shake=.19;tone(145,35,.27,'sawtooth')}
 }
 for(let a of hazards){
 if((a.t-=dt)<=0){
 effect(a,'#ff6043',48);tone(98,30,.24)
 if(dist(a,p)<48&&inv<=0){inv=.85;p.hp-=22;shake=.24}
 }}
 hazards=hazards.filter(a=>a.t>0)
 enemies=enemies.filter(e=>e.k===5||dist(e,p)<hypot(W,H)*.78+55)
 for(let i=0;i<Math.min(skills[1],6);i++){
 let b=bambooAt(i)
 for(let e of enemies)if(e.spin<=0&&dist(b,e)<e.r+12){hit(e,8+5*skills[1]);e.spin=.28}
 }
 for(let k of [0,2,3,4]){
 let n=skills[k]
 if(!n||(timers[k]-=dt)>0||!enemies.length)continue
 let origin=k>=3?ally(k):p
 let targets=enemies.filter(e=>e.hp>0&&dist(origin,e)<Math.max(126,Math.min(190,W*.48))).sort((a,b)=>dist(a,origin)-dist(b,origin))
 if(!targets.length)continue
 timers[k]=[.55,0,2.6,1.1,3.4][k]/(1+.09*(n-1))
 if(k===2||k===4){
 let o=k===2?targets[Math.min(targets.length-1,3)]:origin,r=(k===2?52:100)+n*6
 effect(o,k===2?'#ffd44d':'#87ffff',r)
 for(let e of enemies)if(dist(o,e)<r+e.r){hit(e,(k===2?14:5)*n);if(k===4)e.cold=1.9}
 if(k===2)shake=.12
 tone(k===2?150:800,55,.3,'triangle')
 }else{
 for(let i=0;i<Math.min(k===0?n:1,6);i++){
 let target=targets[i%targets.length]
 shots.push({x:origin.x,y:origin.y,target,k,n,life:1.35,seen:new Set(),a:Math.atan2(target.y-origin.y,target.x-origin.x)})}
 tone(790,280,.07,'triangle')
 }
 }
 for(let s of shots){
 s.life-=dt
 if(!s.k&&s.target.hp>0)s.a=Math.atan2(s.target.y-s.y,s.target.x-s.x)
 s.x+=cos(s.a)*dt*260;s.y+=sin(s.a)*dt*260
 for(let e of enemies)if(e.hp>0&&!s.seen.has(e)&&dist(e,s)<e.r+5){
 hit(e,s.k?14+7*s.n:9+s.n*2);s.seen.add(e)
 if(!s.k){s.life=0;break}}
 }
 enemies=enemies.filter(e=>e.hp>0);shots=shots.filter(s=>s.life>0)
 for(let o of drops){
 let l=dist(o,p)
 if(l<14){xp+=o.value;o.value=0;tone(870,1350,.12,'sine')}
 else if(l<58+skills[5]*28||o.pull){o.pull=true;o.x+=(p.x-o.x)/l*dt*218;o.y+=(p.y-o.y)/l*dt*218}}
 drops=drops.filter(o=>o.value).slice(-400)
 for(let f of fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt}
 fx=fx.filter(f=>f.life>0).slice(-280)
 if(p.hp<=0||time>=300){
 best=Math.max(best,score());try{localStorage.pandaSurvivorBest=best}catch{}
 show(p.hp<=0?'lose':'win')
 }else if(xp>=need){
 xp-=need;level++;need=4+level*3;p.hp=Math.min(p.max,p.hp+5)
 let pool=names.map((_,i)=>i).filter(i=>skills[i]<[6,6,99,99,6,4,4,99][i])
 choices=[]
 while(choices.length<3)choices.push(pool.splice(floor(random()*pool.length),1)[0])
 show('up');tone(550,1650,.45)
 }
}
function place(x,y,scale,draw,face=1){
 c.save();c.translate(round(x),round(y));c.scale(scale*face,scale);draw();c.restore()
}
function label(v,x,y,size=10,col=cream,align='center'){
 c.font='bold '+size+'px monospace';c.textAlign=align;c.lineWidth=2;c.strokeStyle=ink;c.fillStyle=col
 c.strokeText(v,round(x),round(y));c.fillText(v,round(x),round(y))
}
function draw(){
 if(state==='title'){
 c.drawImage(scene,0,0)
 let s=Math.max(1,floor(Math.min(W/52,H*.3/30)))
 oval(W/2,H*.7,14*s,2*s,'#163641')
 place(W/2,H*.696-14*s+sin(clock*3),s,()=>panda(0,clock))
 for(let i=0;i<32;i++){
 let x=(i*97+clock*19)%W,y=(i*43+clock*10+7*sin(i+clock))%H
 rect(x,y,4,2,'#fbad82');rect(x+3,y-1,2,1,'#ffdf94')}
 return
 }
 let X=round(W/2-p.x+shake*16*(random()-.5)),Y=round(H/2-p.y+shake*16*(random()-.5))
 c.save();c.translate(X,Y)
 for(let x=floor(-X/384)*384;x<W-X;x+=384)
 for(let y=floor(-Y/384)*384;y<H-Y;y+=384)c.drawImage(field,x,y)
 for(let a of hazards){
 c.beginPath();c.arc(a.x,a.y,48,0,2*PI);c.fillStyle='#fa302553';c.fill()
 c.strokeStyle='#ffdda3';c.lineWidth=2;c.stroke()
 c.beginPath();c.arc(a.x,a.y,48*(1-a.t/1.15),0,2*PI);c.strokeStyle='#ff4526';c.stroke()
 label('!',a.x,a.y-18,16)
 }
 for(let o of drops){
 let y=o.y+sin(time*6+o.x)
 oval(o.x,y,4,5,'#155059');oval(o.x,y,3,4,o.value>1?'#ffcf49':'#44edff');rect(o.x-1,y-3,2,4,'white')}
 for(let e of enemies){
 if(e.x+X < -38||e.x+X>W+38||e.y+Y< -38||e.y+Y>H+38)continue
 oval(e.x,e.y+e.r,e.r,3,'#274f45')
 place(e.x,e.y+sin(time*9+e.phase),e.k===5?3:1,()=>{
 critter(e.k,time+e.phase)
 if(e.hit>0||e.cold>0)oval(0,0,8,7,e.hit>0?'#ffffffac':'#55dfff88')})}
 for(let k of [3,4])if(skills[k]){let o=ally(k);place(o.x,o.y,1,()=>critter(k,time))}
 oval(p.x,p.y+13,14,4,'#244c40')
 if(inv<=0||floor(inv*12)%2)c.globalAlpha=1
 else c.globalAlpha=.5
 place(p.x,p.y,1,()=>panda(sin(walk),time),p.face);c.globalAlpha=1
 for(let i=0;i<Math.min(6,skills[1]);i++){
 let b=bambooAt(i)
 place(b.x,b.y,1,()=>{c.rotate(b.a);rect(-4,-12,8,24,ink);rect(-3,-11,6,22,'#9dec50');rect(-2,-11,2,22,cream)
 for(let j of [-8,0,8])rect(-4,j,8,2,'#459b42')})}
 for(let s of shots)place(s.x,s.y,1,()=>{
 c.rotate(s.a);rect(-15,-1,15,2,'#fff88980')
 if(s.k)ball(0,0,5,5,'#ccb8a1','#817083')
 else{oval(0,0,7,3,'#beff49');rect(-5,-1,13,1,'white')}})
 for(let f of fx){
 c.globalAlpha=Math.min(1,f.life*6)
 if(f.label)label(f.label,f.x,f.y-8,10,f.color)
 else if(f.r<0)rect(f.x,f.y,3,3,f.color)
 else{
 c.beginPath();c.arc(f.x,f.y,f.r*(1-(f.life/f.max)**3),0,2*PI)
 c.fillStyle=f.color+'55';c.fill();c.strokeStyle=f.color;c.lineWidth=f.life*14;c.stroke()}}
 c.restore();c.globalAlpha=1
 rect(0,0,W,26,'#112531cf')
 rect(6,6,60,6,ink);rect(7,7,58*Math.max(0,p.hp)/p.max,4,'#ff635c')
 label('Lv.'+level+'  '+kills+'体',6,22,9,cream,'left')
 label(format(time),W/2,17,14)
 rect(0,26,W,3,ink);rect(0,26,W*Math.min(1,xp/need),3,'#62f2ee')
 let boss=enemies.find(e=>e.k===5)
 if(boss){
 rect(W/2-54,34,108,5,ink);rect(W/2-53,35,106*boss.hp/boss.max,3,'#ff5066')
 label('BOSS',W/2,49,9)}
 if(time<5)label('5分間生き延びよう！',W/2,H*.27,12,'#ffe275')
 if(joy){
 for(let n of [0,1]){
 c.beginPath();c.arc((joy.x+n*joy.u*42)/unit,(joy.y+n*joy.v*42)/unit,(n?19:53)/unit,0,PI*2)
 c.fillStyle=n?'#ffffffad':'#13293666';c.fill();c.strokeStyle=cream;c.lineWidth=1;c.stroke()}}
}
let last=performance.now()
function frame(now){
 let dt=Math.min(.06,(now-last)/1000);last=now;clock+=dt
 while(dt>0&&state==='play'){update(Math.min(dt,1/60));dt-=1/60}
 draw();requestAnimationFrame(frame)
}
show('title');requestAnimationFrame(frame)
