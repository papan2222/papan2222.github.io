import {resident} from './wombat.js';
let wombat;
import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {buildWorld,blobTexture} from './world.js';
import {SoftwareRenderer} from './software.js';
import {PLACES,clear,plan,segmentClear} from './nav.js';
let updateSpeech;
const $=id=>document.getElementById(id);
const specs=[
 ['Walk','歩く','🚶','Panda_Walk_V2'],['Idle','待機','🌿','Panda_Idle_V1'],['Look','見回す','👀','Panda_Look_V1'],['Wave','手を振る','👋','Panda_Wave_V2'],['Sit','座る','🪑','Panda_Sit_V1'],['Sleep','昼寝','💤','Panda_Sleep_V2'],['Eat','食事','🎋','Panda_Eat_V1'],['Jump','ジャンプ','⬆','Panda_Jump_V1']
];
const names=Object.fromEntries(specs.map(([k,n])=>[k,n]));
const phrases={Walk:'村の散歩を始めた。',Idle:'ゆっくりひと休み。',Look:'周りを見回した。',Wave:'ごきげんに手を振った。',Sit:'腰を下ろして休んだ。',Sleep:'昼寝を始めた。',Eat:'竹を食べ始めた。',Jump:'元気にジャンプ！'};
let renderer,scene,camera,controls,world,sun,ambient,fill,actor,model,mixer,active,current,bamboo,shadow,route=[],goalAction='Idle',goalPlace=null,routeStartDist=1,auto=true,paused=false,follow=false,speed=1,blinkTimer=0,blinkNext=3+Math.random()*4,blinkMeshes=[],hour=7.67,autoTime=true,lastClock='',lastLight=-1,bag=[],lastPlace=PLACES[0],loaded=false;
const clips=new Map(),buttons=new Map(),frameClock=new THREE.Clock();
for(const [key,label,emoji] of specs){const btn=document.createElement('button');btn.disabled=true;btn.setAttribute('aria-pressed','false');const icon=document.createElement('span');icon.textContent=emoji;icon.setAttribute('aria-hidden','true');btn.append(icon,document.createTextNode(label));btn.onclick=()=>manualAction(key);$('motions').append(btn);buttons.set(key,btn)}
function error(message){$('loading').hidden=true;$('errorText').textContent=message;$('error').hidden=false;console.error(message)}
function timeLabel(){const h=(hour+24)%24,m=Math.floor((h%1)*60);return String(Math.floor(h)).padStart(2,'0')+':'+String(m).padStart(2,'0')}
function log(text){const li=document.createElement('li'),time=document.createElement('time'),span=document.createElement('span');time.textContent=timeLabel();span.textContent=text;li.append(time,span);$('log').prepend(li);while($('log').children.length>4)$('log').lastChild.remove()}
function nearestPlace(){let nearest=PLACES[0];for(const p of PLACES)if(Math.hypot(actor.position.x-p.x,actor.position.z-p.z)<Math.hypot(actor.position.x-nearest.x,actor.position.z-nearest.z))nearest=p;return nearest}
function setAuto(v){auto=v;$('auto').setAttribute('aria-pressed',String(v));$('modeLabel').textContent=v?'自律中':'手動';$('auto').disabled=v}
function setFollow(v){follow=v;$('follow').setAttribute('aria-pressed',String(v));if(v&&actor){camera.position.copy(actor.position).add(new THREE.Vector3(7,7,10));controls.target.copy(actor.position).add(new THREE.Vector3(0,1.25,0));controls.update()}}
function overview(){setFollow(false);controls.target.set(0,.4,0);const aspect=$('view').clientWidth/Math.max(1,$('view').clientHeight);const s=aspect<1?1.36:aspect<1.3?1.13:1;camera.position.set(19*s,22*s,27*s);controls.update()}
function zoom(factor){const diff=camera.position.clone().sub(controls.target);diff.setLength(THREE.MathUtils.clamp(diff.length()*factor,3.5,80));camera.position.copy(controls.target).add(diff);controls.update()}
function activate(key,repeat=false){const a=clips.get(key);if(!a)return;if(active)active.stop();active=a;current=key;a.reset();a.setEffectiveTimeScale(speed);a.setEffectiveWeight(1);a.setLoop(repeat?THREE.LoopRepeat:THREE.LoopOnce,repeat?Infinity:1);a.clampWhenFinished=!repeat;a.play();mixer.update(0);for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(k===key));$('action').textContent=names[key];$('destination').textContent=key==='Walk'&&goalPlace?goalPlace.name+'へ散歩中':nearestPlace().name+'で'+(key==='Idle'?'ひと休み':names[key]);log(key==='Walk'&&goalPlace?goalPlace.name+'へ出発。':phrases[key]);updateFace(0)}
function choosePlace(key){if(key==='Eat')return PLACES[3];if(key==='Sleep')return PLACES[8];if(key==='Sit')return Math.random()<.5?PLACES[2]:PLACES[6];const choices=PLACES.filter(p=>p!==lastPlace&&Math.hypot(actor.position.x-p.x,actor.position.z-p.z)>2);return choices[Math.floor(Math.random()*choices.length)]??PLACES[0]}
function journey(key='Walk'){const dest=choosePlace(key);goalAction=key==='Walk'?'Idle':key;goalPlace=dest;let start={x:actor.position.x,z:actor.position.z};route=plan(start,dest);routeStartDist=route.reduce((a,p,i)=>a+Math.hypot(p.x-(i?route[i-1].x:start.x),p.z-(i?route[i-1].z:start.z)),0)||1;if(route.length&&Math.hypot(start.x-dest.x,start.z-dest.z)>.12)activate('Walk',true);else{goalPlace=null;lastPlace=nearestPlace();activate(goalAction,!auto)}}
function nextAuto(){if(!bag.length){bag=['Idle','Look','Wave','Sit','Sleep','Eat','Jump'];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}journey(bag.pop())}
function manualAction(key){if(!loaded)return;setAuto(false);route=[];goalPlace=null;if(key==='Walk')journey('Walk');else activate(key,true)}
function advanceRoute(dt){if(!route.length){if(auto){lastPlace=nearestPlace();activate(goalAction,false)}else journey('Walk');return}const p=route[0],dx=p.x-actor.position.x,dz=p.z-actor.position.z,d=Math.hypot(dx,dz);if(d<.06){route.shift();if(route.length)return;lastPlace=goalPlace||nearestPlace();goalPlace=null;if(auto)activate(goalAction,false);else journey('Walk');return}
const target=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(target-actor.rotation.y),Math.cos(target-actor.rotation.y));actor.rotation.y+=diff*Math.min(1,dt*5.5);
const step=Math.min(d,dt*1.28);const next={x:actor.position.x+dx/d*step,z:actor.position.z+dz/d*step};if((!wombat||wombat.allows(next))&&clear(next.x,next.z)&&segmentClear({x:actor.position.x,z:actor.position.z},next)){actor.position.x=next.x;actor.position.z=next.z}else{route=[];goalPlace=null;activate('Idle',!auto)}
}
function updateFace(dt){if(!active)return;const t=active.time;let closed=0;if(current==='Sleep'&&t>=4.15&&t<=14.5)closed=Math.min(1,(t-4.15)/.35,(14.5-t)/.4);else{blinkTimer+=dt;if(blinkTimer>=blinkNext){const b=blinkTimer-blinkNext;if(b<.1)closed=b/.1;else if(b<.15)closed=1;else if(b<.25)closed=1-(b-.15)/.1;else{blinkTimer=0;blinkNext=3+Math.random()*4}}}for(const [o,index] of blinkMeshes){o.morphTargetInfluences[index]=THREE.MathUtils.clamp(closed,0,1);if(o.name.startsWith('Highlight')||o.name.startsWith('SmallGlint'))o.visible=closed<.82;}if(bamboo)bamboo.visible=current==='Eat'&&t>=1.5&&t<=9.5}
function updateDay(dt){if(autoTime&&!paused)hour=(hour+dt*24/300)%24;const label=timeLabel();if(label!==lastClock){$('clock').textContent=label;$('phase').textContent=hour<5||hour>=20?'夜':hour<10?'朝':hour<16?'昼':'夕方';lastClock=label}
 if(Math.abs(hour-lastLight)<.025)return;lastLight=hour;
 const keys=[{h:0,sky:0x293b59,sun:0x95acd7,int:.38,hem:0x8da5d2,hemi:1.0,ex:.78},{h:5,sky:0x9eb0ba,sun:0xffbf89,int:1.25,hem:0xffdcc6,hemi:1.5,ex:1.02},{h:8,sky:0xcddecb,sun:0xffedce,int:2.25,hem:0xfff5e2,hemi:1.85,ex:1.1},{h:12,sky:0xc6e0d8,sun:0xfffbeb,int:2.8,hem:0xe9f6ff,hemi:1.9,ex:1.1},{h:17.5,sky:0xe8b996,sun:0xffaa70,int:2.05,hem:0xffd9b8,hemi:1.5,ex:1.04},{h:20,sky:0x34496d,sun:0x8da3d4,int:.55,hem:0x9caed7,hemi:1.0,ex:.8},{h:24,sky:0x293b59,sun:0x95acd7,int:.38,hem:0x8da5d2,hemi:1.0,ex:.78}];
 let i=0;while(i<keys.length-2&&hour>keys[i+1].h)i++;const a=keys[i],b=keys[i+1],t=(hour-a.h)/(b.h-a.h),lerp=(p,q)=>p+(q-p)*t;
 scene.background.set(a.sky).lerp(new THREE.Color(b.sky),t);scene.fog.color.copy(scene.background);sun.color.set(a.sun).lerp(new THREE.Color(b.sun),t);sun.intensity=lerp(a.int,b.int);ambient.color.set(a.hem).lerp(new THREE.Color(b.hem),t);ambient.intensity=lerp(a.hemi,b.hemi);renderer.toneMappingExposure=lerp(a.ex,b.ex);world.windows.emissiveIntensity=hour>=19||hour<6?.75:0;const angle=(hour-6)/24*Math.PI*2;sun.position.set(Math.cos(angle)*9,Math.max(4,Math.sin(angle)*11),6);
}
function tick(){requestAnimationFrame(tick);const dt=Math.min(frameClock.getDelta(),.35);updateDay(dt);const rt=performance.now()/1000;world.ripples.forEach((r,i)=>{r.material.opacity=.12+.12*(.5+.5*Math.sin(rt*1.3+i*1.4))});
 if(loaded){if(!paused){wombat?.update(dt*speed);mixer.update(dt);if(current==='Walk')advanceRoute(dt*speed);else if(auto&&active.time>=active.getClip().duration-.001)nextAuto();updateFace(dt*speed)}shadow.position.x=actor.position.x;shadow.position.z=actor.position.z;
 if(follow){const desired=actor.position.clone().add(new THREE.Vector3(0,1.15,0));const delta=desired.sub(controls.target).multiplyScalar(1-Math.exp(-dt*3));camera.position.add(delta);controls.target.add(delta)}
 const place=nearestPlace();$('location').textContent=place.name;
 let f=active?active.time/active.getClip().duration:0;if(current==='Walk'&&route.length){const remaining=route.reduce((a,p,i)=>a+Math.hypot(p.x-(i?route[i-1].x:actor.position.x),p.z-(i?route[i-1].z:actor.position.z)),0);f=1-remaining/routeStartDist}$('progress').style.width=THREE.MathUtils.clamp(f*100,0,100)+'%';
 }
 controls.update();renderer.render(scene,camera);updateSpeech?.();
}
try{
 try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'})}catch(e){renderer=new SoftwareRenderer();document.querySelector('footer span').textContent='軽量描画モード・ブラウザ内で自律行動'}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('view').append(renderer.domElement);
 scene=new THREE.Scene();scene.background=new THREE.Color(0xcddecb);scene.fog=new THREE.Fog(0xcddecb,46,105);
 camera=new THREE.PerspectiveCamera(38,1,.1,150);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=3.5;controls.maxDistance=80;controls.maxPolarAngle=Math.PI*.48;controls.enablePan=true;overview();
 ambient=new THREE.HemisphereLight(0xfff5e2,0x62734f,1.85);scene.add(ambient);sun=new THREE.DirectionalLight(0xffedce,2.25);sun.position.set(-8,12,7);scene.add(sun);fill=new THREE.DirectionalLight(0xe6f4ff,.48);fill.position.set(4,6,-7);scene.add(fill);
 world=buildWorld(scene);shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.75),new THREE.MeshBasicMaterial({map:blobTexture(),transparent:true,opacity:.42,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.048;scene.add(shadow);
 const resize=()=>{const w=$('view').clientWidth,h=$('view').clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe($('view'));resize();
 $('overview').onclick=overview;$('follow').onclick=()=>follow?overview():setFollow(true);$('minus').onclick=()=>zoom(1.25);$('plus').onclick=()=>zoom(.8);
 $('pause').onclick=()=>{paused=!paused;mixer.timeScale=paused?0:1;$('pause').textContent=paused?'再開':'一時停止';$('modeLabel').textContent=paused?'停止中':auto?'自律中':'手動'};
 $('auto').onclick=()=>{if(!loaded)return;setAuto(true);route=[];goalPlace=null;nextAuto()};
 $('speed').oninput=()=>{speed=Number($('speed').value);$('speedText').textContent=speed.toFixed(2).replace(/0$/,'')+'×';if(active)active.setEffectiveTimeScale(speed)};
 for(const b of $('times').querySelectorAll('button'))b.onclick=()=>{autoTime=b.dataset.hour==='auto';if(!autoTime)hour=Number(b.dataset.hour);lastLight=-1;for(const y of $('times').querySelectorAll('button'))y.setAttribute('aria-pressed',String(y===b));updateDay(0)};
 updateDay(0);tick();
 new GLTFLoader().load('./panda_v2.glb',gltf=>{try{
 model=gltf.scene;actor=new THREE.Group();actor.position.set(0,0,2.5);actor.scale.setScalar(.72);actor.add(model);scene.add(actor);model.traverse(o=>{if(o.name==='Bamboo_Prop')bamboo=o;if(o.isMesh&&o.morphTargetDictionary&&'Blink' in o.morphTargetDictionary)blinkMeshes.push([o,o.morphTargetDictionary.Blink])});if(!bamboo||blinkMeshes.length!==8)throw Error('モデル内の竹・まばたきパーツが不足しています。');bamboo.visible=false;
 mixer=new THREE.AnimationMixer(model);for(const [k,,,n] of specs){const clip=gltf.animations.find(a=>a.name===n);if(!clip)throw Error('モーション不足: '+n);clips.set(k,mixer.clipAction(clip));buttons.get(k).disabled=false}
 activate('Idle',false);model.updateMatrixWorld(true);const box=new THREE.Box3();model.traverse(o=>{if(o.isMesh&&o!==bamboo){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});if(Number.isFinite(box.min.y))model.position.y=-box.min.y/.72;
 loaded=true;setFollow(true);setAuto(true);$('pause').disabled=false;$('loading').hidden=true;
 new GLTFLoader().load('./wombat_v2.glb',data=>{
   wombat=resident(data,scene,actor,shadow);
 },undefined,console.error);
 import("./speech.js?v=4").then(({attachSpeech})=>{updateSpeech=attachSpeech(renderer.domElement,camera,model,()=>current,()=>wombat)}).catch(e=>console.warn("会話機能を読み込めません",e));
 }catch(e){error(e.message)}},undefined,e=>error('GLBファイルを読み込めませんでした。'));
}catch(e){error(e.message)}
