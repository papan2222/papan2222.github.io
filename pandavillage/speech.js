import {Vector3,Raycaster} from 'three';

// All lines make sense independently. Prefer the current activity while
// unused matches exist, then draw from the rest of the same cycle.
export function makeDeck(rows, storage,key='pandavillage.speech.1') {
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
  const recent=[];
  fill();
  return action=>{
    if(!groups.size){used.clear();fill();}
    const available=[...groups.keys()].filter(k=>groups.get(k).at(-1).id!==last||groups.size===1);
    let k=action;
    if(!available.includes(action)||Math.random()>.6){
      k=available.includes('Any')?'Any':available[Math.floor(Math.random()*available.length)];
    }
    const bag=groups.get(k);
    // Avoid familiar setups and punchlines while alternatives remain.
    if(key==='wombat.speech.1'){
      const i=bag.findLastIndex(row=>!recent.some(prev=>
        prev.term===row.term || prev.en.split('.')[0]===row.en.split('.')[0]));
      if(i>=0)[bag[i],bag[bag.length-1]]=[bag.at(-1),bag[i]];
      recent.push(bag.at(-1));
      if(recent.length>12)recent.shift();
    }
    const line=bag.pop();
    if(!bag.length)groups.delete(k);
    last=line.id;used.add(last);
    try{storage?.setItem(key,JSON.stringify({last,used:[...used]}));}catch{}
    return line;
  };
}

export function attachSpeech(canvas,camera,model,action,guest){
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
  bubble.innerHTML='<div class="reading" tabindex="0"><strong lang="en"></strong><div class="translation" lang="ja"></div><div class="study" lang="ja"><b lang="en"></b><span></span></div></div>';
  const reading=bubble.firstChild;
  bubble.hidden=true;
  const css=document.createElement('style');
  css.textContent=`
  #pantaro-speech{position:absolute;top:0;left:0;z-index:3;
    box-sizing:border-box;width:max-content;max-width:min(660px,calc(100% - 20px));
    background:#fffef5;color:#203e32;border-radius:18px;
    box-shadow:0 4px 20px #16322238;font:30px/1.3 system-ui,sans-serif;
    text-align:left;overflow-wrap:anywhere}
  #pantaro-speech .reading{box-sizing:border-box;max-height:var(--room);overflow:auto;
    touch-action:pan-y;overscroll-behavior:contain;padding:14px 20px;border-radius:inherit}
  #pantaro-speech::after{content:"";position:absolute;left:var(--tip);bottom:-9px;
    border:10px solid transparent;border-top-color:#fffef5;border-bottom:0}
  #pantaro-speech.side{width:var(--side-width)}
  #pantaro-speech.side::after{top:50%;left:100%;bottom:auto;border:10px solid transparent;border-left-color:#fffef5}
  #pantaro-speech.side.right::after{left:auto;right:100%;border-color:transparent #fffef5 transparent transparent}
  #pantaro-speech.detached::after{display:none}
  #pantaro-speech .translation{margin-top:6px;color:#364e3c;font-size:.92em}
  #pantaro-speech .study{margin-top:10px;border-top:1px solid #c6d8bb;padding-top:8px;
    font:18px/1.48 system-ui,sans-serif;color:#304b3a}
  #pantaro-speech .study b{color:#116345;margin-right:.55em}
  #pantaro-speech .study b::before{content:"英語メモ";display:inline-block;
    font:bold 12px/1.6 system-ui;background:#dcecd1;color:#245136;
    border-radius:5px;padding:1px 6px;vertical-align:middle;margin-right:7px}
  @media(max-width:600px),(max-height:480px){
    #pantaro-speech{font-size:26px}
    #pantaro-speech .reading{padding:10px 13px}
    #pantaro-speech .study{font-size:16px}}
  `;
  view.append(css,bubble);
  const decks=new Map();
  let speaker;
  let press,version=0;
  function dismiss(e){
    if(bubble.contains(e.target) && e.key!=='Escape')return;
    version++;
    bubble.hidden=true;
  }
  for(const event of ['pointerdown','wheel','keydown'])
    document.addEventListener(event,dismiss,{capture:true,passive:true});
  const pointers=new Set();
  async function speak(other){
    const file=other?"wombat.json":"lines.json?v=3";
    const request=++version;
    if(!decks.has(file))decks.set(file,fetch(new URL(file,import.meta.url))
      .then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
      .then(rows=>{
        let storage;
        try{storage=localStorage;}catch{}
        return makeDeck(rows,storage,other?'wombat.speech.1':undefined);
      }));
    try{
      const draw=await decks.get(file);
      if(request!==version)return;
      const {en,ja,term,note}=draw(other?other.action():action());
      speaker=other;
      reading.querySelector('strong').textContent=en;
      reading.querySelector('.translation').textContent=ja;
      reading.querySelector('b').textContent=term||'';
      reading.querySelector('span').textContent=note||'';
      reading.querySelector('.study').hidden=!note;
      bubble.hidden=false;
      update();
      reading.scrollTop=0;
    }catch(e){decks.delete(file);console.warn('セリフを読み込めません',e);}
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
    const panda=ray.intersectObjects(meshes,false)[0];
    const other=guest?.();
    const hit=other&&ray.intersectObject(other.model,true)[0];
    if(hit&&(!panda||hit.distance<panda.distance))speak(other);
    else if(panda)speak();
  },true);
  let side=false, right=false, layoutKey;
  function update(){
    if(bubble.hidden)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(speaker){
      speaker.model.getWorldPosition(pos);
      pos.y+=1;
      pos.project(camera);
    }else (head||model).getWorldPosition(pos).project(camera);
    const x=(pos.x+1)*w/2;
    let y=(1-pos.y)*h/2;
    const visible=Math.abs(pos.z)<=1&&x>=0&&x<=w&&y>=0&&y<=h;
    // Keep the text readable even if autonomous walking takes the head off camera.
    const key=w+','+h;
    if(key!==layoutKey){
      layoutKey=key;
      side=h<510 && w>=550;
      bubble.classList.toggle('side',side);
      bubble.style.setProperty('--side-width',Math.floor(w*.40)+'px');
      bubble.style.setProperty('--room',Math.max(100,Math.floor(side?h-78:h*.43))+'px');
    }
    if(side){
      // A little hysteresis keeps the card from switching sides at every step.
      if(x<w*.47)right=true;
      if(x>w*.53)right=false;
      bubble.classList.toggle('right',right);
      bubble.classList.toggle('detached',!visible);
      const left=right?w-bubble.offsetWidth-8:8;
      bubble.style.transform='translate('+left+'px,'+Math.floor((h-bubble.offsetHeight)/2)+'px)';
      return;
    }
    if(!speaker)for(const ear of ears){
      ear.getWorldPosition(pos).project(camera);
      y=Math.min(y,(1-pos.y)*h/2);
    }
    const width=bubble.offsetWidth;
    const left=visible?Math.max(8,Math.min(w-width-8,x-width/2)):(w-width)/2;
    const top=visible?Math.max(6,y-bubble.offsetHeight-22):6;
    bubble.classList.toggle('detached',!visible||top+bubble.offsetHeight>y);
    bubble.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
    bubble.style.setProperty('--tip',Math.max(8,Math.min(width-28,x-left-10))+'px');
  }
  return update;
}
