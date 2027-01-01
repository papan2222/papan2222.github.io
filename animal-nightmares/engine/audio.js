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
  function load(file,loop){
    if(!cache.has(file)){
      const task=fetch(asset(file)).then(r=>{
        if(!r.ok)throw Error()
        return r.arrayBuffer()
      }).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>({
        buffer,start:loop?prepareLoop(buffer):0
      })).catch(e=>{cache.delete(file);throw e})
      cache.set(file,task)
    }
    return cache.get(file)
  }
  function volume(){
    if(!ctx)return
    for(const [bus,key] of [[music,'bgm'],[fx,'sfx']]){
      bus.gain.setTargetAtTime(voice||p[key+'Mute']?0:p[key]/100,ctx.currentTime,.012)
    }
  }
  function enable(){
    if(p.bgmMute&&p.sfxMute){volume();change(null);return}
    if(!window.AudioContext){notice('このブラウザでは音源を再生できません');return}
    if(!ctx){
      ctx=new AudioContext()
      music=ctx.createGain();fx=ctx.createGain()
      music.connect(ctx.destination);fx.connect(ctx.destination)
      music.gain.value=fx.gain.value=0
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>notice('音声を有効にできません'))
    volume()
    change(current?.bgm)
  }
  function fadeOut(){
    if(!track)return
    const {node,gain}=track,t=ctx.currentTime
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(gain.value,t)
    gain.linearRampToValueAtTime(0,t+.65)
    node.stop(t+.66)
    track=null
  }
  async function change(id){
    if(!ctx)return
    const file=media.bgm[id]
    if(!file||p.bgmMute){pending=null;fadeOut();return}
    if(track?.file===file){pending=null;return}
    if(pending===file)return
    pending=file
    try{
      const {buffer,start}=await load(file,true)
      if(pending!==file)return
      pending=null
      fadeOut()
      const node=ctx.createBufferSource(),bus=ctx.createGain()
      node.buffer=buffer;node.loop=true;node.loopStart=start
      node.connect(bus).connect(music)
      const t=ctx.currentTime
      bus.gain.setValueAtTime(0,t)
      bus.gain.linearRampToValueAtTime(1,t+.7)
      node.start(t)
      track={node,gain:bus.gain,file}
    }catch{
      if(pending===file){pending=null;fadeOut();notice('BGMを再生できません')}
    }
  }
  async function scene(n,skip=false){
    current=n
    const token=++revision
    effect?.stop();effect=null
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
    if(voice){voice=null;speechSynthesis.cancel();volume()}
  }
  return {scene,stop,enable,
    get talking(){return !!voice},
    speak(n,finish){
      const u=new SpeechSynthesisUtterance(n.pairs.map(x=>x.en).join(' '))
      u.lang='en-US';u.rate=p.rate;u.volume=p.voice/100
      voice=u;volume()
      u.onend=u.onerror=e=>{
        if(voice!==u)return
        voice=null;volume();finish()
        if(e.type==='error')notice('英語の読み上げ音声を利用できません')
      }
      speechSynthesis.speak(u)
    }}
}
