import * as T from 'three';
import {segmentClear} from './nav.js';

export function resident({scene:model,animations},scene,panda,shadow){
  const body=new T.Group(), shade=shadow.clone();
  body.add(model);
  body.scale.setScalar(.52);
  body.position.set(.35,0,.25);
  shade.scale.set(.62,.85,1);
  scene.add(body,shade);
  const mixer=new T.AnimationMixer(model);
  const actions={};
  for(const key of ['Walk','Idle','Look','Sleep','Dig','Eat']){
    actions[key]=mixer.clipAction(animations.find(c=>c.name==='Wombat_'+key+'_V1'));
  }
  const pos=body.position;
  let current,remaining,heading=0;
  function play(key){
    actions[current]?.stop();
    current=key;
    const a=actions[key].reset().play();
    remaining=a.getClip().duration*(key==='Walk'?1+Math.floor(Math.random()*3):1);
  }
  function choose(){
    const pool=['Walk','Walk','Walk','Idle','Look','Sleep','Dig','Eat'].filter(k=>k!==current);
    play(pool[Math.floor(Math.random()*pool.length)]);
    heading=Math.random()*Math.PI*2;
  }
  function safe(a,b,c){
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=T.MathUtils.clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
    return Math.hypot(a.x+t*dx-c.x,a.z+t*dz-c.z)>=1.9;
  }
  play('Idle');
  function update(dt){
    remaining-=dt;
    if(remaining<=0)choose();
    if(current==='Walk'){
      const diff=heading-body.rotation.y;
      body.rotation.y+=T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-4*dt,4*dt);
      const next={x:pos.x+Math.sin(body.rotation.y)*dt*.91,z:pos.z+Math.cos(body.rotation.y)*dt*.91};
      if(segmentClear(pos,next)&&safe(pos,next,panda.position))body.position.set(next.x,0,next.z);
      else play('Look');
    }
    shade.position.set(pos.x,.048,pos.z);
    shade.rotation.z=body.rotation.y;
    mixer.update(dt);
  }
  update(0);
  return {model,action:()=>current,update,allows:next=>safe(panda.position,next,pos)};
}
