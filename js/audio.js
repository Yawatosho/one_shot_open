const Sound = (() => {
  let ctx,master,music,voice,release,enabled=true,volume=.36;
  const replacements={}; // e.g. {paper: 'assets/sfx/paper.wav', bgm: 'assets/bgm.wav'}
  const clips={};
  const voices=new Audio();
  voices.volume=.82;
  voices.preload='auto';
  const Context=window.AudioContext||window.webkitAudioContext;
  const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  let player,sessionOwned=false;
  const mobileMix=location.protocol==='https:'&&(appleMobile||navigator.maxTouchPoints>0);
  const voiceData=new Map();
  let speech,voiceToken=0;
  function loadVoice(id){
    if(!voiceData.has(id)){
      const data=fetch('assets/voice/'+id+'.wav').then(r=>{
        if(!r.ok)throw Error(r.status);
        return r.arrayBuffer();
      }).catch(()=>{voiceData.delete(id);return null});
      voiceData.set(id,data);
    }
    return voiceData.get(id);
  }
  if(mobileMix){
    loadVoice('detective_title_01');
    loadVoice('librarian_reveal_01');
  }
  function mediaSession(active){
    // Put the synth on the same media channel as the spoken WAVs on iOS.
    if(!appleMobile||!navigator.audioSession)return false;
    try{
      if(active){
        navigator.audioSession.type='playback';
        sessionOwned=navigator.audioSession.type==='playback';
      }else if(sessionOwned){
        navigator.audioSession.type='auto';
        sessionOwned=false;
      }
    }catch{sessionOwned=false}
    return sessionOwned;
  }
  function connectOutput(){
    // Older iOS has no Audio Session API. Play the actual mix as media there.
    if(appleMobile&&!sessionOwned&&ctx.createMediaStreamDestination){
      try{
        const stream=ctx.createMediaStreamDestination();
        player=new Audio();
        player.setAttribute('playsinline','');
        player.srcObject=stream.stream;
        master.connect(stream);
        return;
      }catch{player=null}
    }
    master.connect(ctx.destination);
  }
  function resume(){
    if(!ctx||!enabled||document.hidden)return;
    if(!sessionOwned&&!player)mediaSession(true);
    if(ctx.state!=='running'&&ctx.state!=='closed'){
      ctx.resume().catch(()=>{});
    }
    if(player?.paused){
      const output=player;
      output.play().catch(err=>{
        if(err.name==='NotAllowedError'||err.name==='AbortError'||output!==player)return;
        master.disconnect();
        master.connect(ctx.destination);
        player=null;
      });
    }
  }
  function unlock(){
    if(!enabled||!Context||document.hidden)return;
    if(!ctx){
      mediaSession(true);
      ctx=new Context({latencyHint:'interactive'});
      master=ctx.createGain();master.gain.value=.85;
      connectOutput();
      music=ctx.createGain();music.gain.value=volume;music.connect(master);
      resume();
      for(const [k,url] of Object.entries(replacements))fetch(url).then(r=>r.arrayBuffer())
        .then(data=>ctx.decodeAudioData(data)).then(buffer=>{clips[k]=buffer;if(k==='bgm')loop()}).catch(()=>{});
      loop();
    }else resume();
  }
  function playBuffer(buffer,dest,looping=false){
    const source=ctx.createBufferSource();source.buffer=buffer;source.loop=looping;
    source.connect(dest);source.start();return source;
  }
  // C. Petzold, G major minuet, BWV Anh. 114. First strain of the
  // 1725 Anna Magdalena notebook, arranged for plucked keys.
  const melody=[
    [74,67,69,71,72],[74,67,67],[76,72,74,76,78],[79,67,67],
    [72,71,72,74,72],[71,69,71,72,71],[69,67,69,71,67],[66,67,69],
    [74,67,69,71,72],[74,67,67],[76,72,74,76,78],[79,67,67],
    [72,71,72,74,72],[71,69,71,72,71],[69,71,69,67,66],[67]
  ];
  const bass=[43,47,48,47,45,43,50,38,43,47,48,47,45,43,50,43];
  function renderMinuet(finale){
    const beat=finale?.29:.475, rate=24000;
    const samples=new Float32Array(Math.round(rate*beat*(finale?7:48)));
    function pluck(time,note,gain){
      const step=2*Math.PI*440*2**((note-69)/12)/rate;
      for(let i=0,k=Math.floor(time*rate);i<rate*1.3&&k<samples.length;i++,k++){
        const t=i/rate,x=i*step;
        samples[k]+=gain*Math.min(1,t*240)*Math.exp(-5*t)*
          (Math.sin(x)+.27*Math.sin(2*x)+.15*Math.sin(3.003*x)*Math.exp(-8*t));
      }
    }
    melody.slice(finale?14:0).forEach((bar,j)=>{
      pluck(j*3*beat,bass[finale?14+j:j],.19);
      bar.forEach((n,i)=>{
        const t=(3*j+(bar.length===5&&i>0?.5+i/2:i))*beat;
        pluck(t,n,.26);if(finale)pluck(t,n+12,.105);
      });
    });
    return samples;
  }
  // Render ahead of the first gesture. No context, playback or permission is
  // requested until a real user action.
  const backing=renderMinuet(false);
  function minuet(finale){
    const samples=finale?renderMinuet(true):backing;
    const buffer=ctx.createBuffer(1,samples.length,24000);
    buffer.getChannelData(0).set(samples);
    return buffer;
  }
  let bg;
  function loop(){
    bg?.stop();bg=playBuffer(clips.bgm||minuet(false),music,true);fade(volume);
  }
  function fade(v){
    volume=v;if(ctx)music.gain.setTargetAtTime(v,ctx.currentTime,.09);
  }
  // Noise through a moving bandpass for paper, short impacts for the desk and UI.
  function noise(freq,end,time,gain,delay=0,q=1){
    const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*time),ctx.sampleRate);
    const raw=b.getChannelData(0);
    for(let i=0;i<raw.length;i++)raw[i]=Math.random()*2-1;
    const start=ctx.currentTime+delay+.025;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
    source.buffer=b;filter.type='bandpass';filter.Q.value=q;
    filter.frequency.setValueAtTime(freq,start);filter.frequency.exponentialRampToValueAtTime(end,start+time);
    env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(gain,start+time*.13);
    env.gain.exponentialRampToValueAtTime(.0001,start+time);
    source.connect(filter).connect(env).connect(master);source.start(start);
  }
  function impact(freq,end,time,gain,delay=0){
    const o=ctx.createOscillator(),env=ctx.createGain(),start=ctx.currentTime+delay+.025;
    o.frequency.setValueAtTime(freq,start);o.frequency.exponentialRampToValueAtTime(end,start+time*.75);
    env.gain.setValueAtTime(.001,start);env.gain.linearRampToValueAtTime(gain,start+.004);
    env.gain.exponentialRampToValueAtTime(.0001,start+time);
    o.connect(env).connect(master);o.start(start);o.stop(start+time);
  }
  function fx(name){
    if(!enabled||!ctx)return;
    if(clips[name]){playBuffer(clips[name],master);return}
    switch(name){
      case 'touch':impact(1150,440,.09,.15);break;
      case 'desk':impact(145,43,.25,.27);noise(550,140,.24,.4);break;
      case 'slide':noise(2700,1700,.09,.11);break;
      case 'lock':impact(420,1540,.14,.22);noise(4100,810,.16,.26);break;
      case 'paper':
        noise(520,4300,.72,.45);
        for(let i=0;i<11;i++)noise(3500,620,.13,.22,.18+i*.05,1.6);
        break;
      case 'zoom':noise(200,2800,.92,.23);break;
      case 'pulse':impact(125,48,.21,.27);impact(98,45,.16,.13,.116);break;
      case 'focus':impact(450,1900,.19,.24);noise(5800,3400,.31,.19);break;
      case 'perfect':playBuffer(clips.jingle||minuet(true),master);noise(7600,650,.68,.29);break;
      case 'near':impact(1420,440,.31,.22);break;
      case 'great':case 'medium':impact(290,1300,.25,.25);break;
      case 'far':impact(350,54,.42,.22);break;
      case 'retry':noise(500,3600,.34,.4);impact(260,920,.17,.23);break;
    }
  }
  function stop(){
    voiceToken++;
    if(speech){speech.stop();speech.disconnect();speech=null}
    voice=null;voices.pause();clearTimeout(release);
  }
  async function speak(id){
    stop();if(!enabled||document.hidden)return;
    const cue=typeof cues==='undefined'?null:cues[id];
    voice=id;
    const token=voiceToken;
    const start=cue?.[0]||0;
    // Keep speech, effects and music on one output on mobile. Starting a
    // separate media player during the first tap can interrupt the synth.
    if(mobileMix&&ctx){
      try{
        const bytes=await loadVoice(id);
        if(token!==voiceToken)return;
        if(bytes){
          const buffer=await ctx.decodeAudioData(bytes.slice(0));
          if(token!==voiceToken)return;
          if(ctx.state!=='running')resume();
          speech=ctx.createBufferSource();
          speech.buffer=buffer;speech.connect(master);
          speech.start(0,start,(cue?.[1]||buffer.duration)-start);
          return;
        }
      }catch{ /* Use the native WAV player if decoding is unavailable. */ }
      if(token!==voiceToken)return;
    }
    voices.src='assets/voice/'+id+'.wav';
    voices.playbackRate=1;
    voices.onloadedmetadata=()=>{if(voice===id&&start)voices.currentTime=start};
    function play(){voices.play().then(()=>{
      if(voice===id&&cue)release=setTimeout(stop,1000*(cue[1]-start)/voices.playbackRate+85);
    }).catch(err=>{
      if(err.name==='NotAllowedError'&&voice===id){
        document.addEventListener('pointerup',()=>{if(voice===id)play()},{once:true});
      }
    })}
    play();
  }
  function toggle(){
    enabled=!enabled;
    if(enabled)unlock();
    else{stop();player?.pause();mediaSession(false)}
    if(ctx)master.gain.setTargetAtTime(enabled?.85:0,ctx.currentTime,.012);
    fx('touch');return enabled;
  }
  // A press is not a playback gesture on all touch browsers. Create or
  // resume the context synchronously inside a release, before game handlers.
  function activate(event){
    if(!event.isTrusted||event.target.closest?.('#sound,a'))return;
    unlock();
  }
  for(const event of ['touchend','pointerup','click']){
    document.addEventListener(event,activate,{capture:true,passive:true});
  }
  document.addEventListener('keydown',resume,{capture:true});
  function suspend(){
    stop();player?.pause();ctx?.suspend().catch(()=>{});mediaSession(false);
  }
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',resume);
  window.addEventListener('focus',resume);
  return {fx,fade,speak,stop,toggle,unlock};
})();
