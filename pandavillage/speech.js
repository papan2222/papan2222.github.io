import {Vector3,Raycaster} from 'three';

// All lines make sense independently. Prefer the current activity while
// unused matches exist, then draw from the rest of the same cycle.
export function makeDeck(rows, storage) {
  const key='pandavillage.speech.1';
  const groups=new Map(), seen=new Set(), en=new Set(), ja=new Set();
  const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
  const lines=rows.filter(r=>{
    if(!r?.id || !r.en?.trim() || !r.ja?.trim()) return false;
    const a=clean(r.en), b=clean(r.ja);
    if(seen.has(r.id)||en.has(a)||ja.has(b))return false;
    seen.add(r.id);en.add(a);ja.add(b);return true;
  });
  if(!lines.length)throw Error('No dialogue');
  let last, used;
  try {
    const saved=JSON.parse(storage?.getItem(key)||'{}');
    last=saved.last;
    used=new Set(saved.used);
  } catch { used=new Set(); }
  function fill(){
    groups.clear();
    for(const r of lines){
      if(used.has(r.id))continue;
      const k=r.action||'Any';
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(r);
    }
    for(const bag of groups.values()){
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      if(bag.length>1 && bag.at(-1).id===last)
        [bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]];
    }
  }
  fill();
  return action=>{
    if(!groups.size){used.clear();fill();}
    const available=[...groups.keys()].filter(k=>groups.get(k).at(-1).id!==last||groups.size===1);
    let k=action;
    if(!available.includes(action)||Math.random()>.6){
      k=available.includes('Any')?'Any':available[Math.floor(Math.random()*available.length)];
    }
    const bag=groups.get(k), line=bag.pop();
    if(!bag.length)groups.delete(k);
    last=line.id;used.add(last);
    try{storage?.setItem(key,JSON.stringify({last,used:[...used]}));}catch{}
    return line;
  };
}

export function attachSpeech(canvas,camera,model,action){
  const view=canvas.parentElement;
  const ray=new Raycaster(), pos=new Vector3();
  const meshes=[], ears=[];
  let head;
  model.traverse(m=>{
    if(!m.isMesh || m.name.startsWith('Bamboo'))return;
    meshes.push(m);
    if(/^Head/.test(m.name))head=m;
    if(/^Ear/.test(m.name))ears.push(m);
  });
  const bubble=document.createElement('div');
  bubble.id='pantaro-speech';
  bubble.role='status';
  bubble.innerHTML='<strong lang="en"></strong><span lang="ja"></span>';
  bubble.hidden=true;
  const css=document.createElement('style');
  css.textContent=`
  #pantaro-speech{position:absolute;top:0;left:0;z-index:3;pointer-events:none;
    box-sizing:border-box;width:max-content;max-width:min(355px,calc(100% - 16px));
    padding:11px 15px;background:#fffef5;color:#203e32;border-radius:17px;
    box-shadow:0 3px 16px #16322236;font:15px/1.42 system-ui,sans-serif;
    text-align:center;overflow-wrap:anywhere}
  #pantaro-speech::after{content:"";position:absolute;left:var(--tip);bottom:-9px;
    border:10px solid transparent;border-top-color:#fffef5;border-bottom:0}
  #pantaro-speech span{display:block;margin-top:4px;color:#475e4c;font-size:.92em}
  @media(max-width:500px),(max-height:480px){#pantaro-speech{font-size:13px;padding:8px 11px}}
  `;
  view.append(css,bubble);
  let pending,timer,press;
  const pointers=new Set();
  async function speak(){
    if(!pending)pending=fetch(new URL('lines.json',import.meta.url))
      .then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
      .then(rows=>{
        let storage;
        try{storage=localStorage;}catch{}
        return makeDeck(rows,storage);
      });
    try{
      const draw=await pending;
      const {en,ja}=draw(action());
      bubble.firstChild.textContent=en;
      bubble.lastChild.textContent=ja;
      bubble.hidden=false;
      update();
      clearTimeout(timer);
      timer=setTimeout(()=>bubble.hidden=true,Math.min(11000,4500+en.length*52));
    }catch(e){pending=null;console.warn('セリフを読み込めません',e);}
  }
  canvas.addEventListener('pointerdown',e=>{
    pointers.add(e.pointerId);
    press=pointers.size===1&&e.isPrimary&&e.button===0?e:null;
  },true);
  function check(e){
    if(press && (e.pointerId!==press.pointerId ||
       Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>(e.pointerType==='touch'?9:5)))press=null;
  }
  canvas.addEventListener('pointermove',check,true);
  function cancel(e){if(pointers.delete(e.pointerId))press=null;}
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,cancel,true);
  canvas.addEventListener('pointerup',e=>{
    pointers.delete(e.pointerId);
    check(e);
    const start=press;
    press=null;
    if(!start||e.timeStamp-start.timeStamp>700)return;
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    if(ray.intersectObjects(meshes,false).length)speak();
  },true);
  function update(){
    if(bubble.hidden)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    (head||model).getWorldPosition(pos).project(camera);
    const x=(pos.x+1)*w/2;
    let y=(1-pos.y)*h/2;
    const visible=Math.abs(pos.z)<=1&&x>=0&&x<=w&&y>=0&&y<=h;
    bubble.style.visibility=visible?'visible':'hidden';
    if(!visible)return;
    for(const ear of ears){
      ear.getWorldPosition(pos).project(camera);
      y=Math.min(y,(1-pos.y)*h/2);
    }
    const width=bubble.offsetWidth;
    const left=Math.max(8,Math.min(w-width-8,x-width/2));
    const top=Math.max(5,y-bubble.offsetHeight-22);
    bubble.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
    bubble.style.setProperty('--tip',Math.max(8,Math.min(width-28,x-left-10))+'px');
  }
  return update;
}
