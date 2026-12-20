const Sound = (() => {
  let ctx,master,music,voice,release,enabled=true,volume=.28;
  const replacements={}; // e.g. {paper: 'assets/sfx/paper.wav', bgm: 'assets/bgm.wav'}
  const clips={};
  const voices=new Audio();
  voices.volume=.82;
  voices.preload='auto';
  function unlock(){
    if(!enabled || !window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();master=ctx.createGain();master.gain.value=.65;master.connect(ctx.destination);
      music=ctx.createGain();music.connect(master);
      for(const [k,url] of Object.entries(replacements))fetch(url).then(r=>r.arrayBuffer())
        .then(data=>ctx.decodeAudioData(data)).then(buffer=>{clips[k]=buffer;if(k==='bgm')loop()}).catch(()=>{});
      loop();
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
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
  function minuet(finale){
    const beat=finale?.29:.475, rate=24000;
    const data=ctx.createBuffer(1,Math.round(rate*beat*(finale?7:48)),rate);
    const samples=data.getChannelData(0);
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
    return data;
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
    const start=ctx.currentTime+delay;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain();
    source.buffer=b;filter.type='bandpass';filter.Q.value=q;
    filter.frequency.setValueAtTime(freq,start);filter.frequency.exponentialRampToValueAtTime(end,start+time);
    env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(gain,start+time*.13);
    env.gain.exponentialRampToValueAtTime(.0001,start+time);
    source.connect(filter).connect(env).connect(master);source.start(start);
  }
  function impact(freq,end,time,gain,delay=0){
    const o=ctx.createOscillator(),env=ctx.createGain(),start=ctx.currentTime+delay;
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
    voice=null;voices.pause();clearTimeout(release);
  }
  function speak(id){
    stop();if(!enabled||!ctx||document.hidden)return;
    const cue=typeof cues==='undefined'?null:cues[id];
    voice=id;
    voices.src='assets/voice/'+id+'.wav';
    voices.playbackRate=1;
    const start=cue?.[0]||0;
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
    enabled=!enabled;if(enabled)unlock();else stop();
    if(ctx)master.gain.setTargetAtTime(enabled?.65:0,ctx.currentTime,.012);
    fx('touch');return enabled;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){stop();ctx?.suspend().catch(()=>{})}
    else if(enabled)ctx?.resume().catch(()=>{});
  });
  return {fx,fade,speak,stop,toggle,unlock};
})();
