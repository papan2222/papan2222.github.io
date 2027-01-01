// Overlap the short fades already present in the MP3s, then loop in PCM.
function prepareLoop(buffer){
  const overlap=Math.round(buffer.sampleRate*.12)
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    const data=buffer.getChannelData(ch)
    for(let i=0;i<overlap;i++){
      const j=data.length-overlap+i, angle=i/(overlap-1)*Math.PI/2
      data[j]=data[j]*Math.cos(angle)+data[i]*Math.sin(angle)
    }
  }
  return overlap/buffer.sampleRate
}

export function sound(media,asset,p,notice){
  let ctx,music,fx,track,effect,voice,current,revision=0,pending
  const cache=new Map()
  let cue='silence'
  const player=new Audio()
  player.preload='none'
  function recover(){
    if(!current||document.hidden||!ctx)return
    if(ctx.state!=='running'||(!pending&&!p.bgmMute&&media.bgm[cue]&&track?.file!==media.bgm[cue]))enable()
  }
  for(const event of ['pageshow','focus','pointerdown','keydown','visibilitychange']){
    window.addEventListener(event,recover,true)
  }
  async function fetchBuffer(file,loop){
    for(let attempt=0;attempt<2;attempt++){
      const controller=new AbortController()
      const timeout=setTimeout(()=>controller.abort(),loop?12000:4000)
      try{
        const r=await fetch(asset(file),{signal:controller.signal,cache:attempt?'reload':'default'})
        if(!r.ok)throw Error('HTTP '+r.status)
        const buffer=await ctx.decodeAudioData(await r.arrayBuffer())
        return {buffer,start:loop?prepareLoop(buffer):0}
      }catch(err){
        console.warn('Audio load',file,err)
        if(attempt)throw err
      }finally{clearTimeout(timeout)}
    }
  }
  function load(file,loop){
    if(!cache.has(file)){
      const task=fetchBuffer(file,loop).catch(e=>{cache.delete(file);throw e})
      cache.set(file,task)
    }
    return cache.get(file)
  }
  function volume(){
    if(!ctx)return
    for(const [bus,key] of [[music,'bgm'],[fx,'sfx']]){
      const factor = voice ? (key==='bgm' ? .18 : .25) : 1
      bus.gain.setTargetAtTime(p[key+'Mute']?0:p[key]/100*factor,ctx.currentTime,.045)
    }
  }
  function enable(){
    if(p.bgmMute&&p.sfxMute){volume();change('silence');return}
    if(!window.AudioContext){notice('このブラウザでは音源を再生できません');return}
    if(!ctx||ctx.state==='closed'){
      track=null;pending=null
      try{ctx=new AudioContext()}catch{notice('音声を開始できません。もう一度操作してください');return}
      ctx.onstatechange=()=>{if(ctx.state==='interrupted')recover()}
      music=ctx.createGain();fx=ctx.createGain()
      // The tracks are dominated by 46–65 Hz. Lift the existing harmonics
      // a little on playback so smaller speakers reproduce more of the score.
      const presence=ctx.createBiquadFilter()
      presence.type='highshelf'
      presence.frequency.value=160
      presence.gain.value=8
      music.connect(presence).connect(ctx.destination)
      fx.connect(ctx.destination)
      music.gain.value=fx.gain.value=0
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>notice('音声を有効にできません'))
    volume()
    change(cue)
  }
  function fadeOut(){
    if(!track)return
    const {node,gain}=track,t=ctx.currentTime
    const level=gain.value
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(level,t)
    gain.linearRampToValueAtTime(0,t+.65)
    node.stop(t+.66)
    track=null
  }
  async function change(id){
    if(!ctx)return
    const file=media.bgm[id]
    if(id!=='silence'&&!file){notice('BGMの指定を確認してください');return}
    if(!file||p.bgmMute){pending=null;fadeOut();return}
    if(track?.file===file){pending=null;return}
    if(pending===file)return
    pending=file
    try{
      const {buffer,start}=await load(file,true)
      if(pending!==file)return
      const node=ctx.createBufferSource(),bus=ctx.createGain()
      node.buffer=buffer;node.loop=true;node.loopStart=start
      node.connect(bus).connect(music)
      const t=ctx.currentTime
      bus.gain.setValueAtTime(0,t)
      bus.gain.linearRampToValueAtTime(1,t+.7)
      node.start(t)
      fadeOut()
      pending=null
      track={node,gain:bus.gain,file}
      node.onended=()=>{
        node.disconnect();bus.disconnect()
        if(track?.node===node){track=null;recover()}
      }
    }catch{
      if(pending===file){pending=null;notice('BGMの読み込みに失敗しました。次の操作で再試行します')}
    }
  }
  async function scene(n,skip=false){
    stop()
    current=n
    cue=n?(n.bgm||cue):'silence'
    const token=++revision
    if(effect){effect.stop();effect.disconnect();effect=null}
    enable()
    const file=media.sfx[n?.sfx_on_enter]
    if(!ctx||!file||skip||voice||p.sfxMute)return
    try{
      const {buffer}=await load(file,false)
      if(token!==revision||voice||p.sfxMute)return
      effect=ctx.createBufferSource()
      effect.buffer=buffer;effect.connect(fx);effect.start()
    }catch{notice('効果音を再生できません')}
  }
  function stop(){
    if(!voice)return
    clearTimeout(voice.timer)
    voice=null
    player.onended=player.onerror=player.ontimeupdate=player.onplaying=player.onpause=null
    player.pause()
    player.removeAttribute('src')
    player.load()
    volume()
  }
  return {scene,stop,enable,
    get talking(){return !!voice},
    speak(n,finish,onStart){
      stop()
      const session=voice={}
      function done(error){
        if(voice!==session)return
        stop()
        finish()
        if(error)notice('朗読を再生できません。もう一度お試しください')
      }
      function watch(){
        if(voice!==session)return
        clearTimeout(session.timer)
        session.timer=setTimeout(()=>done(true),15000)
      }
      player.onplaying=()=>{
        if(voice!==session)return
        volume();watch()
        if(!session.started){session.started=true;onStart?.()}
      }
      player.ontimeupdate=watch
      player.onended=()=>done(false)
      player.onpause=()=>{if(player.paused)done(false)}
      player.onerror=()=>{if(player.error)done(true)}
      player.src=asset('narration/'+encodeURIComponent(n.id)+'.mp3')
      player.volume=p.voice/100
      player.playbackRate=p.rate
      player.preservesPitch=true
      watch()
      player.play().catch(()=>done(true))
    }}
}
