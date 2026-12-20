(() => {
  const $=id=>document.getElementById(id);
  const game=$('game'),edge=$('edge'),action=$('action');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ranks={
    perfect:['PERFECT!',3,5],near:['惜しい！',3,4],
    great:['GREAT!',5,1],medium:['GOOD!',4,0],far:['もう一回！',3,4]
  };
  const pick=items=>items[Math.floor(Math.random()*items.length)];
  const randomLine=prefix=>pick(Object.keys(lines).filter(k=>k.startsWith(prefix+'_')));
  let round,ratio,drag,phase,serial=0,firstTouch=true,spoken=false;
  let result,selectionAt=0,afterSpeech;
  function layout(){
    const body=getComputedStyle(document.body);
    const w=innerWidth-parseFloat(body.paddingLeft)-parseFloat(body.paddingRight);
    const h=innerHeight-parseFloat(body.paddingTop)-parseFloat(body.paddingBottom);
    game.style.transform='scale('+Math.min(w/450,h/800)+')';
  }
  window.addEventListener('resize',layout);layout();
  for(let i=0;i<28;i++){
    const el=document.createElement('i');
    el.style.cssText='left:'+(i%2?1+Math.random()*14:83+Math.random()*14)+'%;top:'+
      (1+Math.random()*97)+'%;width:'+(9+Math.random()*14)+'px;aspect-ratio:.8;background:'+
      ['white','#ffd12e','#20cfff','white'][i%4]+';animation-delay:-'+Math.random()*3+'s';
    game.querySelector('.glints').append(el);
  }
  function change(state){phase=game.dataset.phase=state;action.disabled=phase==='opening'}
  const breaks={
    detective_title_01:'司書さんなら、', detective_title_02:'さあ、',
    librarian_title_02:'ご希望のページを、',detective_challenge_01:'じゃあ、',
    detective_challenge_02:'今度はここを',detective_challenge_04:'もちろん、',
    librarian_aim_02:'うーん、',detective_perfect_02:'本当に一発で',
    librarian_perfect_03:'お探しのページは',detective_near_02:'ほとんど',
    detective_near_03:'あとちょっと',librarian_near_03:'なかなか',
    detective_medium_01:'うーん、',librarian_medium_01:'少しずれて',
    librarian_medium_02:'次こそはぴったり',detective_far_01:'あれっ？ ',
    detective_far_02:'司書さーん、',librarian_far_01:'あら、こちらでは',
    librarian_far_03:'もう一度、',librarian_retry_01:'今度こそ、',
    detective_finish_02:'なかなかの', librarian_finish_02:'また挑戦'
  };
  let titleTimer;
  function endTitle(){
    clearTimeout(titleTimer);titleTimer=null;
    const detective=$('detective');
    if(detective.dataset.line==='detective_title_01'){
      detective.querySelector('img').src='assets/faces/detective-0.webp';
      detective.classList.remove('active');
    }
  }
  function say(id,face,aloud=true){
    if(aloud&&id!=='detective_title_01'&&titleTimer)endTitle();
    const who=id.split('_')[0],speaker=$(who);
    const img=speaker.querySelector('img');
    img.onerror=()=>{img.onerror=null;img.src='assets/faces/'+who+'-0.webp'};
    img.src='assets/faces/'+who+'-'+face+'.webp';
    const cut=breaks[id]?.length;
    speaker.querySelector('.bubble').textContent=cut?lines[id].slice(0,cut).trim()+'\n'+lines[id].slice(cut):lines[id];
    speaker.dataset.line=id;
    speaker.classList.remove('active');
    void speaker.offsetWidth;
    speaker.classList.add('active');
    if(aloud){
      Sound.speak(id);
      if(id==='detective_title_01'){
        clearTimeout(titleTimer);
        titleTimer=setTimeout(endTitle,duration(id));
      }
    }
  }
  function duration(id){
    const c=cues[id];return c?(c[1]-c[0])*1000+100:1600;
  }
  function exchange(a,b,faceA,faceB,play=true){
    clearTimeout(afterSpeech);
    say(a,faceA,play);say(b,faceB,false);
    if(play)afterSpeech=setTimeout(()=>say(b,faceB),duration(a));
  }
  function start(){
    change('aim');serial++;
    $('share').removeAttribute('href');
    clearTimeout(afterSpeech);Sound.stop();
    delete game.dataset.rank;$('confetti').replaceChildren();
    $('opened').classList.remove('show');
    for(const id of ['rank','opened','difference'])$(id).hidden=true;
    $('hint').lastChild.textContent=' タップ・ドラッグで位置を決めよう！';
    round=Rules.question();ratio=.5;drag=null;spoken=false;
    $('target').textContent=round.target;$('total').textContent=round.total;
    $('goal').querySelector('strong').textContent=round.target;
    action.querySelector('span').textContent='ここで開く！';
    Book.choose(serial-1);Book.draw(ratio);
    if(serial===1)exchange('detective_title_01','librarian_title_01',1,1,false);
    else {
      Sound.fade(.36);Sound.fx('retry');setTimeout(()=>Sound.fx('desk'),175);
      exchange(randomLine(serial%3?'detective_challenge':'detective_retry'),
        randomLine(serial%2?'librarian_retry':'librarian_title'),pick([0,1,2]),pick([0,1,2]));
    }
  }
  function engage(){
    Sound.unlock();
    if(firstTouch){
      firstTouch=false;Sound.fx('desk');
      if(phase==='aim'&&serial===1)exchange('detective_title_01','librarian_title_01',1,1);
    }
  }
  $('sound').onclick=()=>{
    const enabled=Sound.toggle();
    if(!enabled&&titleTimer)endTitle();
    $('sound').setAttribute('aria-pressed',String(enabled));
    if(enabled&&firstTouch)engage();
  };
  function coordinates(e){
    const r=game.getBoundingClientRect();
    return {x:(e.clientX-r.left)*450/r.width,y:(e.clientY-r.top)*800/r.height};
  }
  function select(next){
    ratio=Book.clamp(next);
    if(performance.now()-selectionAt>60){Sound.fx('slide');selectionAt=performance.now()}
    Book.draw(ratio);
  }
  function comment(){
    clearTimeout(afterSpeech);
    const id=pick(['librarian_aim_01','librarian_aim_02','librarian_aim_03']);
    say(id,id.endsWith('03')?2:3,!spoken);
    spoken=true;
  }
  edge.onpointerdown=e=>{
    if(phase!=='aim'||drag||e.button!==0)return;
    const {x,y}=coordinates(e);
    const grip=(x<48||x>402)&&Math.abs(y-Book.front-ratio*Book.H)<31;
    const first=firstTouch;
    $('hint').lastChild.textContent=' 三角マーカーを上下に動かして微調整！';
    const defer=first&&e.pointerType==='touch';
    if(!defer)engage();
    edge.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,grip,y,ratio,first,defer};
    if(!grip)select((y-Book.front)/Book.H);
  };
  function move(e){
    if(!drag||drag.id!==e.pointerId||phase!=='aim')return;
    const {y}=coordinates(e);
    if(Math.abs(y-drag.y)>4)drag.moved=true;
    select(drag.grip?drag.ratio+(y-drag.y)*.35/Book.H:(y-Book.front)/Book.H);
  }
  edge.onpointermove=move;
  edge.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.defer)engage();
    move(e);
    if(!drag.first&&!spoken)comment();
    else if(drag.moved&&!spoken){
      clearTimeout(afterSpeech);
      afterSpeech=setTimeout(comment,Math.max(100,duration('detective_title_01')));
    }
    drag=null;
  };
  edge.onlostpointercapture=edge.onpointercancel=()=>{drag=null};
  document.addEventListener('keydown',e=>{
    if(!drag&&phase==='aim'&&['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();engage();select(ratio+(e.key==='ArrowDown'?2:-2)/round.total);
    }
    if(e.key==='Enter'&&!e.repeat&&!e.target.closest('button,a'))action.click();
  });
  function celebrate(count){
    const colors=['#ff654f','#ffca00','#19d4c4','#198eff','#e963ba'];
    for(let i=0;i<count;i++){
      const el=document.createElement('i');
      el.style.cssText='left:'+Math.random()*100+'%;width:'+(5+Math.random()*6)+'px;height:15px;background:'+
        pick(colors)+';--drift:'+(Math.random()-.5)*225+'px;animation-delay:'+Math.random()*1.8+
        's;animation-duration:'+(1.3+Math.random()*1.8)+'s';
      $('confetti').append(el);
    }
  }
  function shareLink(label){
    const intent=new URL('https://x.com/intent/tweet');
    intent.searchParams.set('text',[
      '📚 司書さんなら一発で開けるよね？',
      '全'+round.total+'ページの本で、目標は'+round.target+'ページ！',
      '開いたのは'+result.left+'〜'+result.right+'ページ',
      '誤差'+result.error+'ページ　'+label,
      '#司書さんなら一発で開けるよね'
    ].join('\n'));
    // Never share a local file path, preview URL, query string or fragment.
    if(location.protocol==='https:'&&location.hostname.endsWith('.github.io')){
      intent.searchParams.set('url',location.origin+location.pathname);
    }
    return intent.href;
  }
  function verdict(){
    change('result');
    const {rank,error}=result;
    game.dataset.rank=rank;
    const [text,d,l]=ranks[rank];
    $('share').href=shareLink(text);
    $('rank').textContent=text;$('rank').hidden=false;
    $('difference').querySelector('strong').textContent=error;$('difference').hidden=false;
    action.querySelector('span').textContent='もう一回！';
    if(rank==='perfect'||rank==='great')celebrate(rank==='perfect'?119:25);
    Sound.fx(rank);
    const group=rank==='great'?'near':rank;
    const a=rank==='great'?'detective_finish_02':randomLine('detective_'+group);
    const b=rank==='great'?'librarian_near_03':randomLine('librarian_'+group);
    exchange(a,b,d,l);
    if(rank!=='perfect')Sound.fade(.2);
    else afterMusic();
  }
  function afterMusic(){
    const id=serial;
    setTimeout(()=>{if(serial===id)Sound.fade(.2)},2100);
  }
  function open(){
    change('opening');drag=null;clearTimeout(afterSpeech);
    endTitle();Sound.unlock();Sound.stop();Sound.fx('lock');
    result=Rules.open(round,ratio);
    const {lift,spread,focus,pop,verdict:finish}=Rules.settings.timing;
    const startTime=performance.now(), speed=serial===1?1:.88;
    const lib=serial===1?'librarian_reveal_01':pick(['librarian_aim_04','librarian_reveal_01','librarian_reveal_02']);
    const det=serial===1?'detective_reveal_03':randomLine('detective_reveal');
    // Let both actors speak when possible. Keep the reveal time fixed.
    const duo=duration(lib)+duration(det)<finish*speed;
    const detectiveOnly=!duo&&serial%2===0;
    say(lib,2,!detectiveOnly);
    const cueAt=duo?duration(lib)/speed:detectiveOnly?Math.max(170,finish-duration(det)/speed-150):spread-120;
    const events=[
      [serial===1?lift+420:lift,()=>Sound.fade(0)],
      [lift,()=>Sound.fx('paper')],
      [cueAt,()=>say(det,2,duo||detectiveOnly)],
      [spread,()=>{Sound.fx('desk');Sound.fx('zoom')}],
      [spread+170,()=>Sound.fx('pulse')],[focus-360,()=>Sound.fx('pulse')],
      [focus,()=>Sound.fx('focus')],
      [pop,()=>{
        $('opened').style.setProperty('--from',result.nearest===result.left?'-90px':'90px');
        $('opened').hidden=false;$('opened').textContent=result.nearest+'ページ';
        $('opened').classList.add('show');
      }],
      [finish,verdict]
    ].sort((a,b)=>a[0]-b[0]);
    const token=serial;
    function frame(now){
      if(serial!==token)return;
      const t=Math.max(0,(now-startTime)/speed);
      while(events.length&&t>=events[0][0])events.shift()[1]();
      Book.draw(ratio,t,result,reduced.matches);
      if(t<finish+155)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  action.onclick=()=>{
    if(phase==='aim'){firstTouch=false;open()}
    else if(phase==='result')start();
  };
  start();
})();
