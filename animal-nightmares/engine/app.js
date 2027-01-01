import {enter,advance} from './routes.js'
import {sound} from './audio.js?v=ga4-1'
const $=s=>document.querySelector(s), body=document.body, main=$('main'), foot=$('footer'), modal=$('dialog')
const root=new URL(body.hasAttribute('data-episode')?'./':'episode01/',location.href).href
const key='animal-nightmares:01:v1'
const warning=t=>$('#warning').textContent=t
let toast
function notice(t){
  clearTimeout(toast)
  $('output').textContent=t
  toast=setTimeout(()=>$('output').textContent='',2600)
}
const btn=(id,label,attrs='')=>`<button id="${id}" ${attrs}>${label}</button>`
const pair=x=>`<span class="ja">${x.ja}</span><span class="en" lang="en">${x.en}</span>`
const prose=n=>n.pairs.map(x=>'<p>'+pair(x)+'</p>').join('')
const caution='怪奇ホラー ｜ 死と喪失を扱います。流血描写なし。'
const primary='class="primary"'
async function init(){
 const d=await (await fetch(root+'story.json')).json(), nodes=d.nodes
 const media=await (await fetch(root+'assets/media.json')).json()
 const asset=file=>root+'assets/'+file
 const picture=new Image()
 picture.id='scene'
 picture.alt=''
 picture.onerror=()=>{picture.hidden=true;notice('背景を読み込めません')}
 main.before(picture)
 const cover='url("'+root+'assets/cover.webp")'
 body.style.setProperty('--cover',cover)
 const defaults={lang:'both',delay:12,rate:1,bgm:15,sfx:30,voice:80,bgmMute:true,sfxMute:true,voiceMute:false}
 let state={version:1,path:[],manual:[],read:[],ends:{},prefs:{...defaults}}
 function valid(path){
   if(!Array.isArray(path)||path.length>Object.keys(nodes).length)return false
   let test=[enter(nodes,d.start)]
   return path.every((s,i)=>{
     if(i)test=advance(nodes,test,path[i-1].choice)
     return test[i].id===s.id&&JSON.stringify(test[i].flags)===JSON.stringify(s.flags)
   })
 }
 try{
   const saved=localStorage.getItem(key)
   if(saved){
     const a=JSON.parse(saved)
     if(a.version!==1||!valid(a.path)||!valid(a.manual)||!a.read.every(id=>nodes[id]?.pairs)||
       !Object.entries(a.ends).every(([k,v])=>Object.hasOwn(d.endings,k)&&v.every(id=>nodes[id]?.chapter===5))||
       !Object.keys(defaults).every(k=>typeof defaults[k]===typeof a.prefs[k])||
       !['both','ja','en'].includes(a.prefs.lang)||![5,12,20,30,60].includes(a.prefs.delay)||
       ![.65,.8,1,1.2].includes(a.prefs.rate)||!['voice','bgm','sfx'].every(k=>a.prefs[k]>=0&&a.prefs[k]<=100))throw Error()
     state=a
   }
 }catch(e){warning(e.name==='SecurityError'?'ブラウザで保存が禁止されています。':'保存データを読み込めないため初期状態で開始します。')}
 function save(){
   try{localStorage.setItem(key,JSON.stringify(state));return true}
   catch{warning('ブラウザの保存制限または容量不足により、この画面を閉じると進行が失われます。');return false}
 }
 const p=state.prefs, audio=sound(media,asset,p,notice)
 let n,mode='',timer,selected,studyOpen=true
 // Keep analytics independent of the save format and the playback loop.
 function track(event,params={}){
   try{
     window.gtag?.('event','an_'+event,{
       send_to:'G-ECLQS369ZP',episode_id:'episode01',...params
     })
   }catch{/* Analytics must never interrupt play. */}
 }
 const chapters=new Set(), pages=new Set(), endings=new Set()
 function reached(node,emit){
   const chapter_id='chapter_'+node.chapter
   if(emit && !chapters.has(node.chapter))track('chapter_reached',{chapter_id})
   chapters.add(node.chapter)
   if(emit && !pages.has(node.id))track('page_reached',{chapter_id,story_page:node.id})
   pages.add(node.id)
   if(node.ending_id){
     if(emit && !endings.has(node.ending_id))track('ending_reached',{ending_id:node.ending_id})
     endings.add(node.ending_id)
   }
 }
 function resume(source){
   render()
   for(const step of state.path)reached(nodes[step.id],false)
   track('resume',{resume_source:source,story_page:n.id})
 }
 const viewed=new Set()
 const studyObserver=window.IntersectionObserver && new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting || !entry.target.isConnected || !n || viewed.has(n.id))continue
     viewed.add(n.id)
     track('study_view',{story_page:n.id})
   }
 })
 const tools=()=>btn('archive','結末 '+Object.keys(state.ends).length+' / 5')+btn('settings','設定')
 function home(){
   studyObserver?.disconnect()
   n=null;mode='';clearTimeout(timer);audio.stop();audio.scene(null)
   body.className='';foot.innerHTML=''
   $('nav').innerHTML=tools()+ (state.manual.length?btn('load','保存から再開'):'')
   main.innerHTML=`<div class="hero"><div class="kicker">EPISODE 01</div>
   <h1 tabindex="-1">${d.title.ja}</h1><div class="sub">${d.title.en}</div>
   <p>${d.tagline.ja}</p><div class="row">${btn('start','はじめから　→',primary)}
   ${btn('resume','続きから',state.path.length?'':'disabled')}</div>
   <button id="mix" aria-pressed="${!p.bgmMute||!p.sfxMute}">${p.bgmMute&&p.sfxMute?"♪ 音をオンにする":"♪ 音をオフにする"}</button><small>日英対訳　／　英語学習 B2–C1<br>${caution}</small></div>`
   scrollTo(0,0)
 }
 function controls(){
   if(!n)return
   foot.innerHTML=btn('back','‹ 前のページ',state.path.length===1?'disabled':'')+
     (n.ending_id?btn('homeEnd','タイトルへ',primary):btn('next',n.choices?'選択肢へ ↓':'次のページ ›',primary))+
     ['auto','skip'].map((m,i)=>btn(m,['自動で次へ','一度読んだページを飛ばす'][i]+(mode===m?' ■ 停止':''),`aria-pressed="${m===mode}" ${n.chapter===5||n.choices?'disabled':''}`)).join('')
 }
 function schedule(){
   clearTimeout(timer)
   if(!n||!n.next||n.chapter===5||mode==='skip'&&!state.read.includes(n.id)){
     mode='';controls();return
   }
   if(mode&&!modal.open&&!document.hidden&&!audio.talking)
     timer=setTimeout(()=>forward(),mode==='skip'?850:p.delay*1000)
 }
 function halt(){mode='';clearTimeout(timer);controls()}
 document.addEventListener('visibilitychange',schedule)
 function forward(choice){
   const path=advance(nodes,state.path,choice)
   if(!state.read.includes(n.id))state.read.push(n.id)
   state.path=path
   render()
   reached(n,true)
 }
 function render(){
   audio.stop();selected=undefined
   const path=state.path
   n=nodes[path.at(-1).id]
   if(n.ending_id)state.ends[n.ending_id]=[...new Set([...(state.ends[n.ending_id]||[]),...path.filter(s=>nodes[s.id].chapter===5).map(s=>s.id)])]
   save()
   body.className='read'+(n.background.includes('dawn')?' dawn':'')
   const bg=media.backgrounds[n.background]
   if(picture.dataset.bg!==n.background||picture.hidden){
     picture.dataset.bg=n.background
     picture.hidden=!bg
     if(bg)picture.src=asset(bg)
     body.style.setProperty('--scene',bg?'url("'+picture.src+'")':cover)
   }
   main.dataset.lang=p.lang
   $('nav').innerHTML=btn('home','タイトル')+btn('history','閲覧履歴')+btn('save','保存')+btn('settings','設定')
   main.innerHTML=`<div class="row"><b>${p.lang==='en'?d.chapters[n.chapter].en:d.chapters[n.chapter].ja}　·　${path.length} ページ</b>
   ${btn('voice','▷ 英文読み上げ',p.voiceMute||!p.voice?'disabled':'')}</div>
   <h1 tabindex="-1">${pair(n.ending_id?d.endings[n.ending_id]:n.title)}</h1>
   <article>${prose(n)}</article>
   <details ${studyOpen?'open':''}><summary>英語学習</summary><dl>${n.study.vocabulary.map(v=>`<div><dt lang="en">${v.expression}</dt><dd>${v.meaning_ja}</dd></div>`).join('')}</dl>
   ${n.study.grammar_ja?'<b>文法のポイント</b><br>'+n.study.grammar_ja:''}</details>
   ${n.choices?`<section><h2 tabindex="-1">どうする？</h2>${n.choices.map((c,i)=>btn('pick'+i,'<b>0'+(i+1)+'</b><span>'+pair(c)+'</span>','class="choice" aria-pressed="false"')).join('')}
   ${btn('confirm','この行動を選ぶ',primary+' disabled')}</section>`:''}
   ${n.ending_id?'<section><b>END　／　'+Object.keys(state.ends).length+' of 5</b><p>'+caution+'</p>'+btn('archive','到達した結末')+'</section>':''}
   <small>自動で次へ ｜ ${p.delay}秒後に進みます。<br>一度読んだページを飛ばす ｜ 未読・選択肢・結末で停止します。</small>`
   const study=main.querySelector('details')
   studyObserver?.disconnect()
   const term=study.querySelector('dt')
   if(term)studyObserver?.observe(term)
   study.ontoggle=()=>studyOpen=study.open
   // The panel starts open. Only count an intentional reopening.
   study.querySelector('summary').onclick=()=>{
     if(!study.open)track('study_open',{story_page:n.id})
   }
   $('h1').focus({preventScroll:true});scrollTo(0,0)
   // Resolve inherited cues from this run, including after back/load.
   const cue=path.map(s=>nodes[s.id].bgm).filter(Boolean).at(-1) || 'silence'
   audio.scene({...n,bgm:cue},mode==='skip')
   controls();schedule()
 }
 function show(title,html){
   halt();audio.stop()
   if(n)$('#voice').textContent='▷ 英文読み上げ'
   modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close','閉じる')+'</div>'+html
   if(!modal.open)modal.showModal()
   modal.scrollTop=0
 }
 function settings(){
   const select=(k,name,values)=>`<label>${name}<select id="${k}">${Object.entries(values).map(([v,t])=>`<option value="${v}" ${String(p[k])===v?'selected':''}>${t}</option>`).join('')}</select></label>`
   show('設定',select('lang','本文と選択肢',{both:'日英対訳',ja:'日本語',en:'English'})+
     select('delay','自動送り',{5:'5秒',12:'12秒',20:'20秒',30:'30秒',60:'60秒'})+
     select('rate','英語の読み上げ速度',{'0.65':'0.65倍','0.8':'0.8倍',1:'標準','1.2':'1.2倍'})+
     ['bgm','sfx','voice'].map((k,i)=>`<label>${['BGM','効果音','読み上げ'][i]}<input type="range" id="${k}Level" value="${p[k]}"></label><label>ミュート<input id="${k}Mute" type="checkbox" ${p[k+'Mute']?'checked':''}></label>`).join('')+
     (!Object.keys(media.bgm).length?'<small>試遊版はBGM・効果音未収録です。</small>':'')+
     btn('reset','全保存データを初期化'))
   $('#rate').value=p.rate
 }
 modal.oninput=e=>{
   const el=e.target,k=el.id.replace('Level','')
   p[k]=el.type==='checkbox'?el.checked:k==='lang'?el.value:Number(el.value)
   main.dataset.lang=p.lang;save();audio.enable()
 }
 modal.onclose=()=>{
   main.dataset.lang=p.lang
   if(!n)home()
   if(n){
     $('#voice').disabled=p.voiceMute||!p.voice
     $('main small').innerHTML=$('main small').innerHTML.replace(/\d+秒/,p.delay+'秒')
     $('main b').textContent=(p.lang==='en'?d.chapters[n.chapter].en:d.chapters[n.chapter].ja)+'　·　'+state.path.length+' ページ'
   }
 }
 document.addEventListener('pointerdown',e=>{if(e.target.closest('details'))halt()})
 document.addEventListener('focusin',e=>{if(e.target.closest('details'))halt()})
 document.onclick=e=>{
   const id=e.target.closest('button')?.id
   if(!id)return
   if(id==='mix'){
     p.bgmMute=p.sfxMute=!(p.bgmMute&&p.sfxMute)
     save();audio.enable();home();$('#mix').focus()
   }else if(id==='start'){
     if(state.path.length&&!confirm('現在の自動保存を置き換えて、最初から始めますか？'))return
     const replay=state.path.length>0
     state.path=[enter(nodes,d.start)];render()
     chapters.clear();pages.clear();endings.clear();viewed.clear()
     track('game_start',{start_type:replay?'replay':'new'})
     reached(n,true)
   }else if(id==='resume')resume('auto')
   else if(id==='load'&&confirm('自動保存を手動保存の内容に置き換えますか？')){state.path=state.manual.slice();resume('manual')}
   else if(id==='home'||id==='homeEnd'){halt();if(confirm('タイトルに戻りますか？'))home()}
   else if(id==='close')modal.close()
   else if(id==='settings')settings()
   else if(id==='reset'&&confirm('既読・結末・設定を含む全保存データを消去しますか？')){
     try{localStorage.removeItem(key);location.reload()}catch{notice('消去できません')}
   }else if(id==='history')show('閲覧履歴',state.path.map(({id,choice},i)=>`<details><summary>${i+1}　${nodes[id].title.ja}</summary>${prose(nodes[id])}${choice!=null?'<b>選択</b> '+pair(nodes[id].choices[choice]):''}</details>`).join(''))
   else if(id==='archive')show('到達した結末',Object.entries(state.ends).map(([k,ids])=>`<details><summary>${pair(d.endings[k])}</summary>${ids.map(id=>prose(nodes[id])).join('<hr>')}</details>`).join('')||'まだ結末に到達していません。')
   else if(id==='save'){halt();state.manual=state.path.slice();if(save())notice('保存しました')}
   else if(id==='back'){halt();state.path=structuredClone(state.path.slice(0,-1));delete state.path.at(-1).choice;render()}
   else if(id==='next'){
     halt()
     if(n.choices){$('section h2').focus();$('section').scrollIntoView()}else forward()
   }else if(id.startsWith('pick')){
     selected=Number(id.slice(4))
     document.querySelectorAll('.choice').forEach((el,i)=>el.setAttribute('aria-pressed',i===selected))
     $('#confirm').disabled=false
   }else if(id==='confirm'&&selected!==undefined)forward(selected)
   else if(id==='auto'||id==='skip'){
     if(id==='skip'&&!state.read.includes(n.id))notice('未読のページで停止しました')
     mode=mode===id?'':id;controls();schedule();$('#'+id).focus({preventScroll:true})
   }else if(id==='voice'){
     halt()
     const done=()=>$('#voice').textContent='▷ 英文読み上げ'
     if(audio.talking){audio.stop();done()}
     else{$('#voice').textContent='■ 読み上げ停止';audio.speak(n,done,()=>track('narration_start',{story_page:n.id}))}
   }
 }
 home()
}
init().catch(()=>warning('物語を読み込めません。ページを再読み込みしてください。'))
