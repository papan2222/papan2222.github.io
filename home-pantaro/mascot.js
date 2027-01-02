import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const phrases = [
  ["Hello! I’m Pantaro.", "こんにちは！ぼくはパン太郎。"],
  ["Let’s take a little break.", "ちょっとひと休みしよう。"],
  ["Wander — to walk without a fixed destination.", "wander：あてもなく歩き回る。"],
  ["Stretch — to extend your body.", "stretch：体を伸ばす。"],
  ["Rest — to relax for a while.", "rest：少し休む。"],
  ["I love bamboo!", "竹が大好き！"],
  ["Let’s learn one word today.", "今日は単語をひとつ覚えよう。"],
  ["Take your time.", "ゆっくりでいいよ。"],
  ["Stroll — to walk slowly for pleasure.", "stroll：のんびり散歩する。"],
  ["See you again!", "また会おうね！"],
  ["Was that my tummy?", "今の、ぼくのおなかの音？"],
  ["I packed a snack. I ate it.", "おやつを持ってきたよ。もう食べたよ。"],
  ["One more leaf, please!", "もう一枚、葉っぱをください！"],
  ["My ears are listening.", "お耳をすませてるよ。"],
  ["I’m round on purpose.", "わざと丸くしてるんだよ。"],
  ["My tail is white. Surprise!", "しっぽは白いんだ。意外でしょ？"],
  ["I dreamed of a bamboo bath.", "竹のお風呂の夢を見たよ。"],
  ["Do pandas snore? Ask my pillow.", "パンダはいびきをかく？枕に聞いてね。"],
  ["Shh! My paws are asleep.", "しーっ、肉球がお昼寝中。"],
  ["I lost a race to a snail.", "カタツムリにかけっこで負けたよ。"],
  ["Which way to the bamboo grove?", "竹林はどっちかな？"],
  ["I found a shortcut to lunch.", "お昼ごはんへの近道を見つけたよ。"],
  ["I’m exploring the edges.", "すみっこを探検中だよ。"],
  ["You found me again!", "また見つかっちゃった！"],
  ["Is there room for two?", "ふたりで入れるかな？"],
  ["Let’s take the long way home.", "遠回りして帰ろうよ。"],
  ["I like this little spot.", "このすき間、気に入ったよ。"],
  ["I wonder what’s down there.", "この下には何があるのかな。"],
  ["My feet know the way.", "足が道を覚えてるんだ。"],
  ["Wait up! I have short legs.", "待って！ぼく、足が短いんだ。"],
  ["What made you smile today?", "今日は何で笑った？"],
  ["What’s your favorite sound?", "どんな音が好き？"],
  ["Tea or cocoa?", "お茶とココア、どっちにする？"],
  ["Can you wiggle your ears?", "耳をぴくぴく動かせる？"],
  ["What color is your sky today?", "今日の空は何色？"],
  ["What would you name a cloud?", "雲に名前をつけるなら？"],
  ["What’s for lunch?", "お昼ごはんは何かな？"],
  ["Do you like rainy days?", "雨の日は好き？"],
  ["What shall we read together?", "一緒に何を読もうか？"],
  ["Can you spot a circle?", "丸いもの、見つけられる？"],
  ["A tiny step still counts.", "小さな一歩も、ちゃんと一歩だよ。"],
  ["I’ll wait right here.", "ここで待ってるね。"],
  ["Mistakes are welcome here.", "ここでは間違えてもいいんだよ。"],
  ["Let’s try that again together.", "一緒にもう一度やってみよう。"],
  ["Give your eyes a little rest.", "目をちょっと休ませてね。"],
  ["I’m glad you stopped by.", "遊びに来てくれてうれしいな。"],
  ["You can start on any page.", "どのページから始めてもいいよ。"],
  ["Let’s take one deep breath.", "一緒に一回、深呼吸しよう。"],
  ["I’m rooting for you!", "応援してるよ！"],
  ["We can learn at our own pace.", "自分のペースで学ぼうね。"],
  ["A quick nap is a catnap.", "短いお昼寝は catnap だよ。"],
  ["I’m all ears.", "じっくり聞くよ。"],
  ["Let’s call it a day.", "今日はここまでにしよう。"],
  ["Bamboo leaves rustle.", "竹の葉がさらさら鳴るよ。"],
  ["A puddle holds a little sky.", "水たまりに小さな空がある。"],
  ["The moon forgot its umbrella.", "月が傘を忘れたよ。"],
  ["A breeze turned the page.", "そよ風がページをめくったよ。"],
  ["Rain taps on the roof.", "雨が屋根をトントンたたく。"],
  ["My shadow walks for free.", "ぼくの影はタダで散歩する。"],
  ["A star fell into my tea.", "お茶に星がひとつ落ちたよ。"],
  ["I sat on my lunch.", "お弁当の上に座っちゃった。"],
  ["I waved at a statue.", "銅像に手を振っちゃった。"],
  ["My hat is in the pond.", "帽子が池に浮かんでるよ。"],
  ["I got stuck in a hug.", "ぎゅっとされて抜け出せないよ。"],
  ["I sneezed and lost my place.", "くしゃみで読む場所を見失ったよ。"],
  ["I tried to tiptoe. Thump!", "抜き足、差し足、どすん！"],
  ["I hid behind a twig.", "小枝の後ろに隠れてみたよ。"],
  ["I brought a fork for soup.", "スープにフォークを持ってきちゃった。"],
  ["I forgot my hiding spot.", "隠れ場所を忘れちゃった。"],
  ["I put my socks on my ears.", "靴下を耳にかぶせちゃった。"],
  ["My kite caught a tree.", "たこが木を釣っちゃった。"],
  ["I thanked the echo.", "こだまにお礼を言ったよ。"],
  ["I yawned in my own photo.", "写真を撮る瞬間にあくびが出たよ。"],
  ["I just tripped over a dot.", "今、点につまずいたよ。"],
  ["I mistook the moon for a bun.", "月をおまんじゅうと間違えたよ。"],
  ["My lunch box has two floors.", "お弁当箱は二階建てだよ。"],
  ["I saved you the last bite.", "最後のひと口、残しておいたよ。"],
  ["Crunch! That’s fresh bamboo.", "シャキッ！採れたての竹だよ。"],
  ["I smell toast. Is it yours?", "トーストの香り。きみのかな？"],
  ["Let’s split this peach.", "この桃、半分こしよう。"],
  ["My rice ball has ears!", "おにぎりに耳がついてる！"],
  ["I like the crust best.", "パンは耳がいちばん好き。"],
  ["A picnic indoors? Why not!", "おうちでピクニック？いいね！"],
  ["I made a pancake tower.", "パンケーキの塔を作ったよ。"],
  ["Just a sip. It’s hot!", "ひと口だけね。熱いよ！"],
  ["I can peel my own banana.", "バナナの皮は自分でむけるよ。"],
  ["Bamboo for dessert? Yes!", "デザートも竹？やった！"],
  ["I brought an extra spoon.", "スプーンをもう一本持ってきたよ。"],
  ["My cookie looks like a map.", "クッキーが地図みたいだよ。"],
  ["That plum woke me right up!", "あの梅で目がぱっちり覚めたよ！"],
  ["Can you draw me in ten seconds?", "ぼくを10秒で描ける？"],
  ["What would a cloud taste like?", "雲ってどんな味かな？"],
  ["Would you live in a tree?", "木の上に住んでみたい？"],
  ["What’s in your pocket?", "ポケットに何が入ってる？"],
  ["Which animal would you be?", "動物になるなら何がいい？"],
  ["Can you hear a bird right now?", "今、鳥の声が聞こえる？"],
  ["What rhymes with moon?", "moon と韻を踏む言葉は何かな？"],
  ["Where would you fly first?", "飛べたら最初にどこへ行く？"],
  ["What’s your secret talent?", "きみの隠れた特技は？"],
  ["Can you wink with both eyes?", "左右どっちの目でもウインクできる？"],
  ["What would you ask a whale?", "クジラに何を聞いてみたい？"],
  ["What’s the fastest thing here?", "ここでいちばん速いものは何？"],
  ["Who taught you to whistle?", "口笛は誰に教わった？"],
  ["What would you put on a flag?", "旗に何を描く？"],
  ["Can you find three blue things?", "青いものを3つ見つけられる？"],
  ["Paws or pause? Let’s stop!", "肉球の paws と休止の pause は同じ音！"],
  ["I see the sea!", "海が見える！see と sea は同じ音だよ。"],
  ["Two pears make a pair.", "梨が2個でひと組。pears と pair！"],
  ["A bee can be busy.", "ハチは忙しい。bee と be は同じ音！"],
  ["I knew it was new.", "新品だと知ってたよ。knew と new！"],
  ["Here, I can hear you.", "ここなら聞こえるよ。here と hear！"],
  ["Night, knight!", "おやすみ、騎士さん！同じ音だよ。"],
  ["A bear with bare feet!", "裸足のクマだ！bear と bare は同じ音。"],
  ["I ate eight grapes.", "ぶどうを8粒食べたよ。ate と eight！"],
  ["One sun, one son.", "太陽ひとつ、息子ひとり。sun と son！"],
  ["I won by one point.", "1点差で勝ったよ。won と one！"],
  ["The blue bird blew a kiss.", "青い鳥が投げキスしたよ。blue と blew！"],
  ["Write with your right hand.", "右手で書いてね。write と right！"],
  ["I know no shortcuts.", "近道は知らないよ。know と no！"],
  ["Dear deer, how are you?", "親愛なるシカさん、お元気？dear と deer！"],
  ["The wind smells like spring.", "風が春のにおいだよ。"],
  ["A petal landed on my nose.", "鼻に花びらが一枚のったよ。"],
  ["The pond is wearing pink.", "池がピンクに染まってる。"],
  ["A frog just cleared its throat.", "カエルが今、せき払いしたよ。"],
  ["The sun is drying my ears.", "お日さまが耳を乾かしてくれるよ。"],
  ["My shade is getting smaller.", "ぼくの日陰が小さくなってきた。"],
  ["Fireflies light the way.", "ホタルが道を照らしてくれる。"],
  ["The sea left me a shell.", "海が貝殻を置いていったよ。"],
  ["An acorn knocked on my roof.", "どんぐりが屋根をノックしたよ。"],
  ["The path crunches underfoot.", "歩くと道がカサカサ鳴るよ。"],
  ["The hills are turning red.", "山が赤く色づいてきたね。"],
  ["My breath looks like a cloud.", "吐く息が雲みたい。"],
  ["Snow makes the world quiet.", "雪が降ると世界が静かになるね。"],
  ["A mitten is waiting for its twin.", "手袋が片割れを待ってるよ。"],
  ["The first star is out!", "一番星が出たよ！"],
  ["I’ll save your seat.", "きみの席、取っておくね。"],
  ["Want to trade bookmarks?", "しおりを交換しない？"],
  ["Let’s read it in a tiny voice.", "小さな声で読んでみよう。"],
  ["Which word sounds funny?", "どの言葉が面白い響きかな？"],
  ["I like the way you say that.", "その言い方、好きだな。"],
  ["Your turn to tell a story!", "次はきみがお話をする番だよ！"],
  ["Let’s invent a new word.", "新しい言葉を作ろう。"],
  ["A doodle counts as art.", "落書きだってアートだよ。"],
  ["I’ll be your audience.", "ぼくがお客さんになるよ。"],
  ["Let’s clap out the rhythm.", "手拍子でリズムをとろう。"],
  ["We can skip the tricky bit.", "難しいところは飛ばしていいよ。"],
  ["That word took me three tries.", "その単語、ぼくは3回で言えたよ。"],
  ["I left a bookmark for you.", "きみのためにしおりを挟んだよ。"],
  ["Tell me one good thing.", "よかったことをひとつ教えて。"],
  ["Thanks for walking with me.", "一緒に歩いてくれてありがとう。"],
];
const rand = (a,b) => a + Math.random()*(b-a);
const style = `
:host{all:initial;position:absolute;width:0;height:0;pointer-events:none;z-index:10;font-family:system-ui,sans-serif}
*{box-sizing:border-box}
button,.bubble{position:absolute;top:0;left:0;margin:0}
button{pointer-events:auto;cursor:pointer;touch-action:manipulation;padding:0;border:none}
.actor{background:transparent;filter:drop-shadow(0 1px 2px #fff9)}
canvas{display:block;width:100%;height:100%}
.toggle{width:28px;height:28px;background:#fffc;color:#244132;border:1px solid #24413244;border-radius:50%;font:18px system-ui}
.bubble{width:max-content;max-width:min(250px,92vw);background:#fff;color:#244132;border:1px solid #b6c9b7;border-radius:12px;padding:8px 10px;text-align:center;font:14px/1.35 system-ui}
.bubble strong,.bubble span{display:block}
@media(max-width:768px){.bubble{max-width:96vw;font-size:12px;padding:3px 6px}}
`;
export async function mountPantaro(options = {}) {
  const host = document.getElementById('pantaro-walk');
  let inView = false;
  const mobile = matchMedia('(pointer: coarse), (max-width: 768px)');
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>${style}</style><button class="toggle" aria-pressed="false" hidden title="パン太郎を隠す" aria-label="パン太郎を隠す">×</button><button class="actor" aria-label="パン太郎に話しかける" hidden></button><div class="bubble" role="status" aria-live="polite" hidden><strong lang="en"></strong><span lang="ja"></span></div>`;

  const actor = root.querySelector('.actor'), bubble = root.querySelector('.bubble'), toggle = root.querySelector('.toggle');
  const deck=[];
  let speechTimer=0;
  let renderer, mixer, model, turn, camera, scene, raf=0, previous=0, x=0, target=0, direction=1, state='idle', deadline=0, nextSpeech=0, bubbleUntil=0, lastPhrase=-1, hidden=false, destroyed=false;
  const actions = {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lane, blocks=[], pending=0;
  const box=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height});
  const viewport=()=>document.documentElement.clientWidth;
  function obstacles(){
    const rects=[];
    const add=r=>{
      if(r.width && r.height && r.bottom>0 && r.top<innerHeight)
        rects.push(box(r.left-3,r.top-3,r.width+6,r.height+6));
    };
    document.querySelectorAll('a,img,button,input,video,svg,iframe,canvas').forEach(el=>{
      for(const r of el.getClientRects())add(r);
    });
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    const range=document.createRange();
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.data.trim()||node.parentElement.closest('script,style'))continue;
      range.selectNodeContents(node);
      for(const r of range.getClientRects())add(r);
    }
    return rects;
  }
  // Scan rows and columns for uninterrupted paths between occupied rectangles.
  function find(w,h,vertical=false,near=null){
    const length=vertical?innerHeight:viewport(), depth=vertical?viewport():innerHeight;
    const size=vertical?h:w, thick=vertical?w:h;
    let best=null, score=-Infinity;
    for(let cross=4;cross+thick<=depth-4;cross+=3){
      const spans=[];
      for(const r of blocks){
        if(vertical ? r.left<cross+thick&&r.right>cross : r.top<cross+thick&&r.bottom>cross)
          spans.push(vertical?[r.top,r.bottom]:[r.left,r.right]);
      }
      spans.sort((a,b)=>a[0]-b[0]);
      spans.push([length-4,length]);
      let start=4;
      for(const [end,next] of spans){
        const run=end-start-size;
        if(run>=0){
          const along=near?Math.max(start,Math.min(end-size,near.x-w/2)):start;
          const merit=near?-Math.hypot(along+w/2-near.x,cross+h/2-near.y):
            Math.min(run,340)+cross/depth*32+start/length*12;
          if(merit>score){
            score=merit;best={vertical,cross,start:along,run,size};
          }
        }
        start=Math.max(start,next);
      }
    }
    return best;
  }
  function place(el,left,top){
    el.style.transform='translate('+left+'px,'+top+'px)';
  }
  function point(){
    return lane.vertical?[lane.cross,lane.start+x]:[lane.start+x,lane.cross];
  }
  // Turn a corner only when the entire new segment is clear.
  function turnCorner(){
    const [left,top]=point();
    const {size}=lane, vertical=!lane.vertical;
    const along=vertical?top:left, cross=vertical?left:top;
    let start=4,end=(vertical?innerHeight:viewport())-4-size;
    for(const r of blocks){
      if(vertical ? r.left>=cross+size||r.right<=cross : r.top>=cross+size||r.bottom<=cross)continue;
      const lo=vertical?r.top:r.left, hi=vertical?r.bottom:r.right;
      if(hi<=along)start=Math.max(start,hi);
      else if(lo>=along+size)end=Math.min(end,lo-size);
      else return;
    }
    if(end-start<44)return;
    lane={vertical,cross,start,run:end-start,size};
    x=along-start;
  }
  function position(){if(lane)place(actor,...point());}
  function resize(){
    if(!renderer||destroyed||document.hidden)return;
    host.style.top=scrollY+'px';
    host.style.left=scrollX+'px';
    blocks=obstacles();
    const control=find(28,28,false,{x:viewport()-18,y:innerHeight-20});
    toggle.hidden=!control;
    if(control){
      place(toggle,control.start,control.cross);
      blocks.push(box(control.start-2,control.cross-2,32,32));
    }
    lane=null;
    if(!hidden){
      for(const size of mobile.matches?[68,54,40,34]:[132,112,88,64,44]){
        const row=find(size,size),col=find(size,size,true);
        lane=row?.run>=Math.min(size,70)?row:col?.run>=45?col:null;
        if(lane)break;
      }
    }
    inView=!!lane;
    actor.hidden=!inView;
    bubble.hidden=true;
    if(inView){
      actor.style.width=actor.style.height=lane.size+'px';
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
      if(renderer.domElement.clientWidth!==lane.size || renderer.domElement.width!==Math.floor(lane.size*renderer.getPixelRatio()))
        renderer.setSize(lane.size,lane.size,false);
      x=lane.run*.85;
      idle(performance.now());deadline=performance.now()+1400;
      position();
    }
    host.style.visibility='visible';
    onVisibility();
  }
  function reflow(){
    host.style.visibility='hidden';
    inView=false;onVisibility();
    clearTimeout(pending);
    pending=setTimeout(resize,110);
  }
  function play(name){
    if(!actions[name]||state===name)return;
    const old=actions[state], next=actions[name];
    next.reset().setEffectiveWeight(1).play();
    if(old) next.crossFadeFrom(old,0.18,false);
    state=name;
  }
  function idle(now){play('idle');deadline=now+rand(2000,5500);}
  function chooseWalk(now){
    if(!lane||reduced.matches)return;
    if(Math.random()<.55)turnCorner();
    direction=x<lane.run*.3?1:x>lane.run*.7?-1:Math.random()<.5?-1:1;
    target=direction>0?rand(x+(lane.run-x)*.65,lane.run):rand(0,x*.35);
    play('walk');deadline=now+12000;
  }
  function talk(){
    if(hidden||destroyed)return;
    const now=performance.now();
    if(!lane)return;
    if(!deck.length){
      deck.push(...phrases.keys());
      for(let j=deck.length-1;j>0;j--){
        const k=Math.floor(Math.random()*(j+1));
        [deck[j],deck[k]]=[deck[k],deck[j]];
      }
      if(deck[0]===lastPhrase)[deck[0],deck[1]]=[deck[1],deck[0]];
    }
    const i=deck.shift();
    lastPhrase=i;
    bubble.querySelector('strong').textContent=phrases[i][0];
    bubble.querySelector('span').textContent=phrases[i][1];
    bubble.hidden=false;
    const [left,top]=point();
    blocks.push(box(left,top,lane.size,lane.size));
    let slot;
    for(const width of ['max-content','180px','124px','94px']){
      bubble.style.width=width;
      slot=find(bubble.offsetWidth,bubble.offsetHeight,false,{x:left+lane.size/2,y:top});
      if(slot)break;
    }
    blocks.pop();
    if(!slot){bubble.hidden=true;nextSpeech=now+9000;return;}
    place(bubble,slot.start,slot.cross);
    bubbleUntil=now+5200;nextSpeech=now+rand(16000,30000);
    clearTimeout(speechTimer);speechTimer=setTimeout(()=>{bubble.hidden=true;},5200);
    idle(now);deadline=now+5500;position();
  }
  function frame(now){
    raf=0;
    if(hidden||destroyed||!inView||document.hidden)return;
    const interval = 1000 / (mobile.matches ? 20 : 24);
    if(previous && now-previous < interval-0.1){
      raf=requestAnimationFrame(frame);
      return;
    }
    const dt=previous?Math.min((now-previous)/1000,.067):0;previous=now;
    if(!bubble.hidden&&now>=bubbleUntil)bubble.hidden=true;
    if(!reduced.matches){
      if(now>=nextSpeech)talk();
      if(state==='idle'&&now>=deadline&&bubble.hidden)chooseWalk(now);
      if(state==='walk'){
        const step=Math.min(Math.abs(target-x),dt*(mobile.matches?30:46));
        x+=step*direction;
        if(Math.abs(x-target)<1||now>=deadline)idle(now);
      }
      mixer.update(dt);
      const angle=state==='walk'?(lane.vertical?(direction>0?0:Math.PI):direction*Math.PI*.48):0;
      const diff=Math.atan2(Math.sin(angle-turn.rotation.y),Math.cos(angle-turn.rotation.y));
      turn.rotation.y+=diff*Math.min(1,dt*8);
    }
    position();renderer.render(scene,camera);
    if(!reduced.matches)raf=requestAnimationFrame(frame);
  }
  function start(){
    if(hidden||destroyed||!inView||document.hidden||raf)return;
    previous=0;raf=requestAnimationFrame(frame);
  }
  function setHidden(value){
    hidden=Boolean(value);actor.hidden=hidden;bubble.hidden=true;clearTimeout(speechTimer);
    toggle.textContent=hidden?'🐼':'×';
    toggle.title=hidden?'パン太郎を表示':'パン太郎を隠す';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-pressed',String(hidden));
    nextSpeech=performance.now()+18000;
    resize();
    options.onVisibilityChange?.(hidden);
  }
  const onVisibility=()=>{if(!inView||document.hidden){cancelAnimationFrame(raf);raf=0;}else start();};
  const observer=new ResizeObserver(reflow);
  const visibility=()=>document.hidden?onVisibility():reflow();
  const onResize=reflow;
  const onMotion=()=>{idle(performance.now());turn.rotation.y=0;cancelAnimationFrame(raf);raf=0;start();};
  try{
    const gltf=await new GLTFLoader().loadAsync(options.modelUrl||new URL('./panda_v2.glb',import.meta.url).href);
    model=gltf.scene;
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
    actor.append(renderer.domElement);
    scene=new THREE.Scene();
    camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,50);
    camera.position.set(0,0.65,5);camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xffffff,0xb4b6a9,2.0));
    const light=new THREE.DirectionalLight(0xfff4df,2.1);light.position.set(3,5,4);scene.add(light);
    const fill=new THREE.DirectionalLight(0xdbeaff,.75);fill.position.set(-3,1,4);scene.add(fill);
    const bamboo=model.getObjectByName('Bamboo_Prop');if(bamboo)bamboo.visible=false;
    turn=new THREE.Group();turn.add(model);scene.add(turn);
    model.updateMatrixWorld(true);
    const bounds=new THREE.Box3();
    model.traverse(o=>{if(o.isMesh&&o!==bamboo&&o.visible){let parent=o;while(parent&&parent!==bamboo)parent=parent.parent;if(parent===bamboo&&bamboo)return; if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
    if(bounds.isEmpty())throw Error('3Dモデルの形状がありません。');
    const size=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
    const scale=1.62/Math.max(size.x,size.y,size.z);
    model.scale.multiplyScalar(scale);model.position.sub(center.multiplyScalar(scale));
    mixer=new THREE.AnimationMixer(model);
    for(const [key,name] of [['walk','Panda_Walk_V2'],['idle','Panda_Idle_V1']]){
      const clip=gltf.animations.find(a=>a.name===name);if(!clip)throw Error('モーション不足: '+name);
      actions[key]=mixer.clipAction(clip).setLoop(THREE.LoopRepeat,Infinity);
    }
    state='';play('idle');mixer.update(0);
    host.style.visibility="hidden";
    deadline=performance.now()+1800;nextSpeech=performance.now()+8000;
    actor.addEventListener('click',talk);
    toggle.addEventListener('click',()=>setHidden(!hidden));
    window.addEventListener('resize',onResize);
    document.addEventListener('visibilitychange',visibility);
    reduced.addEventListener('change',onMotion);
    observer.observe(document.body);
    document.querySelectorAll('img,.card,nav').forEach(el=>observer.observe(el));
    window.addEventListener('scroll',reflow,{passive:true});
    reflow();
  }catch(error){renderer?.dispose();host.remove();throw error;}
  return {talk,setHidden,get hidden(){return hidden;},destroy(){
    window.removeEventListener('scroll',reflow);clearTimeout(pending);observer.disconnect();destroyed=true;cancelAnimationFrame(raf);clearTimeout(speechTimer);
    window.removeEventListener('resize',onResize);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',onMotion);
    mixer.stopAllAction();mixer.uncacheRoot(model);
    const geometries=new Set(),materials=new Set(),textures=new Set();
    model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[])){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();host.remove();
  }};
}
