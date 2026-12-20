const Book = (() => {
  const W=366, D=246, H=218, front=395, angle=.183;
  const thickness=H/Math.cos(angle), shoulder=23, board=192;
  const canvas=document.querySelector('#book'), g=canvas.getContext('2d');
  const zoom=Math.min(3,Math.max(2,window.devicePixelRatio));
  canvas.width=450*zoom; canvas.height=800*zoom;
  g.scale(zoom,zoom);
  const clamp=x=>Math.max(0,Math.min(x,1));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>clamp(t)**2*(3-2*clamp(t));
  function make(w,h,paint){
    const c=document.createElement('canvas');
    c.width=w*3;c.height=h*3;
    const p=c.getContext('2d');p.scale(3,3);paint(p,w,h);return c;
  }
  function wash(p,w,h,colors,vertical=false){
    const grad=p.createLinearGradient(0,0,vertical?0:w,vertical?h:0);
    for(const [offset,color] of colors) grad.addColorStop(offset,color);
    p.fillStyle=grad;p.fillRect(0,0,w,h);
  }
  function box(p,x,y,w,h,r,fill,stroke,line=1){
    p.beginPath();p.roundRect(x,y,w,h,r);
    if(fill){p.fillStyle=fill;p.fill()}
    if(stroke){p.strokeStyle=stroke;p.lineWidth=line;p.stroke()}
  }
  const themes=[['#15326e','#26559f','#132963','#639de0'],['#123e70','#176f90','#102d56','#58c7de']];
  function foil(p,w,h){
    p.strokeStyle='#ffdf83';p.fillStyle='#ffdf83';
    for(const pad of [11,16])box(p,pad,pad,w-2*pad,h-2*pad,6,null,'#ffdf83',pad===11?2:1);
    for(const sx of [-1,1])for(const sy of [-1,1]){
      p.save();p.translate(sx===1?0:w,sy===1?0:h);p.scale(sx,sy);
      p.lineWidth=2;
      p.stroke(new Path2D('M13 67 Q22 29 32 40 C42 51 18 55 25 32 Q28 24 43 25 C55 26 49 42 41 35 Q33 24 75 12'));
      p.fill(new Path2D('M20 20 Q46 18 63 10 Q43 25 20 20 M20 20 Q18 46 10 63 Q25 43 20 20 M30 30 Q35 47 55 55 Q45 34 30 30'));
      p.restore();
    }
    p.translate(w/2,h/2);
    for(const r of [65,60]){p.beginPath();p.arc(0,0,r,0,7);p.stroke()}
    for(let i=0;i<16;i++){
      p.rotate(Math.PI/8);p.fillRect(-1,47,2,i%2?6:11);
    }
    p.lineWidth=3;
    p.stroke(new Path2D('M0 26 Q-12 15 -33 17 V-17 Q-10 -18 0 -9 Q10 -18 33 -17 V17 Q12 15 0 26 V-9'));
    p.fill(new Path2D('M0 -48 Q2 -30 16 -29 Q1 -26 0 -14 Q-2 -26 -16 -29 Q-2 -30 0 -48'));
    for(const s of [-1,1]){
      p.save();p.scale(s,1);p.fillRect(76,-1,46,2);
      p.fill(new Path2D('M127 0 L136 6 L145 0 L136 -6 Z'));p.restore();
    }
  }
  function cover(theme){
    return make(384,256,(p,w,h)=>{
      box(p,0,0,w,h,10,theme[0]);p.clip();
      wash(p,w,h,[[0,theme[2]],[.16,theme[1]],[.47,theme[0]],[1,theme[2]]]);
      for(let i=0;i<30000;i++){
        p.fillStyle=i%2?'#ffffff15':'#04002b16';p.fillRect(Math.random()*w,Math.random()*h,1,1.5);
      }
      box(p,2,3,w-4,h-6,9,null,theme[3],3);
      p.save();p.translate(shoulder,0);
      p.scale((w-shoulder)/w,1);foil(p,w,h);p.restore();
      // Leather turns over the shoulder of the book onto the front board.
      wash(p,shoulder,h,[[0,theme[2]],[.24,theme[3]],[.58,theme[1]],[.9,theme[2]],[1,theme[1]]]);
    });
  }
  // The same bowed profile defines the book block and the inside of the case.
  // Local x is measured from the left end of the boards.
  function paperEdge(t){
    const fromEnd=Math.min(t,1-t)*H;
    // Ease the marker around the small radius where the boards meet the spine.
    return 16-11*4*t*(1-t)+10*(1-smooth(fromEnd/13));
  }
  function binding(upper,lower,open){
    const turn=smooth(open/.62);
    const h=lower-upper;
    const bend=11*(1-turn),corner=15*(1-turn)+3;
    const x=9-5*turn;
    // Parallel sections follow the curve around both shoulders. A positive
    // offset moves toward the pages on all three sides of the case.
    function profile(inset){
      const edge=new Path2D();
      const top=-5.5+inset, bottom=h-top;
      const left=x+inset;
      edge.moveTo(shoulder+20,top);
      edge.lineTo(x+corner,top);
      edge.quadraticCurveTo(left+(corner-inset)*.18,top,left,corner-5.5);
      edge.quadraticCurveTo(left-bend*2,h/2,left,h+5.5-corner);
      edge.quadraticCurveTo(left+(corner-inset)*.18,bottom,x+corner,bottom);
      edge.lineTo(shoulder+20,bottom);
      return edge;
    }
    g.save();g.translate(-board,upper);
    g.globalAlpha=1-smooth((open-.48)/.26);
    const width=1-.48*turn;
    function band(inset,size,color){
      const shade=g.createLinearGradient(shoulder+1,0,shoulder+19,0);
      shade.addColorStop(0,color);shade.addColorStop(1,color.slice(0,7)+'00');
      g.strokeStyle=shade;g.lineWidth=size;
      g.stroke(profile(inset*width));
    }
    // Keep the contact shadow on the paper side of the inner curve.
    g.save();g.clip(profile(0));
    for(let i=5;i>=1;i--)band(5,5+i*4,'#42220e16');
    band(7.5,2.3,'#543621');band(7.2,1.25,'#e2cdb1');
    g.restore();
    // Rounded edge, outer bevel, light ridge and inner shading.
    band(0,14*width,'#091e3e');
    band(0,12*width,theme[0]);
    band(-1,9*width,theme[1]);
    band(-2.4,5.3*width,'#ffffff20');
    band(-4.2,1.4*width,'#ffffff50');
    band(4.7,2.4*width,'#07163977');
    g.restore();
  }
  const paperWidth=W/2+board;
  const paper=make(paperWidth,thickness,(p,w,h)=>{
    p.fillStyle='#fff4da';p.fillRect(0,0,w,h);
    for(let i=0;i<h*3;i++){
      const y=i/3;
      const curl=4*Math.sin(Math.PI*y/h)+Math.random()*1.3;
      p.clearRect(w-curl,y,curl,.34);
      p.fillStyle='rgba(161,92,28,'+(.04+Math.random()**3*.46)+')';
      p.fillRect(curl,y,w-2*curl,.36+Math.random()*.55);
      for(let k=0;k<8;k++){
        p.fillStyle=k%2?'#ad783724':'#fffef292';
        p.fillRect(curl+Math.random()*(w-91),y,Math.random()*78,.43);
      }
    }
    // Cut the ends of the individual fibres back to the bound edge, too.
    p.globalCompositeOperation='destination-out';
    p.beginPath();p.moveTo(0,0);p.lineTo(13,0);
    p.quadraticCurveTo(-9,h/2,13,h);p.lineTo(0,h);p.fillStyle='black';p.fill();
    p.globalCompositeOperation='source-atop';
    wash(p,w,h,[[0,'#542317b0'],[.025,'#a0612a72'],[.08,'#e9b87924'],[.26,'#fffcf555'],[.68,'#fffced39'],[.92,'#e7ab5a1c'],[.972,'#8b4c2852'],[1,'#53281bcb']]);
    wash(p,w,h,[[0,'#5c2818b8'],[.045,'#93512432'],[.23,'#ffffff20'],[.7,'#fff6d428'],[.94,'#a0633112'],[1,'#5e2a2099']],true);
  });
  const stories=[
    {title:'星を探す図書館',left:`　朝の図書館に、風が吹き込んだ。窓辺に
置かれた本のページが、ぱらぱらと音を立
ててめくれていく。
　ふと、その音がやんだ。
　開いたページの隅には、小さな青い星が
ひとつ、描かれていた。細い金色の線が、
星の先から紙の端まで伸びている。
「この線の続きは、どこにあるのかな」
　探偵は虫眼鏡を片手に、次のページをの
ぞき込んだ。けれども、そこには星も線も
見当たらない。
「昨日は、この隣にもう一冊、青い本があ
りましたよ」
　後ろから声がした。返却された本を抱え
た司書が、にこにこと立っていた。`,right:`「青い本なら、この部屋に百冊はあるよ」
　探偵がぐるりと辺りを見回すと、司書は
少し考えて、窓の外を指さした。
「ちょうど今の空と同じ色です」
　二人は窓辺の書架から順番に、青い背表
紙を探して歩いた。三つ目の棚の一番下、
木漏れ日の落ちるところに、その本がある
のを見つけたのは探偵だった。
「あとは何ページを開くか、だね」
　司書は本の小口にそっと指を添えた。
　窓の外で、鳥が一羽鳴いた。
　机の上に二冊の本が並ぶ。金色の線は、
ぴたりとつながっていた。探偵は目を丸く
して、もう一度、司書の指先を見た。
「ねえ、今の、どうやったの？」`},
    {title:'祖母の林檎パイ',left:`　祖母の料理帳から、赤いしおりが抜け
落ちた。何度も結び直した跡のある、細い
毛糸だった。
　明日は弟の誕生日だ。林檎のパイを焼く
約束をしたのに、目次に「林檎」はない。
「おばあちゃんなら、目をつぶってても
出せたのになあ」
　弟はそう言って、料理帳を鼻のところ
まで持ち上げた。
「においでわかるの？」
「ううん。ちょっと貸して」
　弟は本を横から眺め、茶色く波を打った
ところに爪をかけた。
　ぱりっ。
　二枚の紙が、ゆっくりとはがれた。`,right:`　左に砂糖の分量、右に林檎の切り方。
その間に、薄い琥珀色のかけらが光った。
「これ、ぼくがこぼした蜜だよ」
　そういえば、味見係の弟は、いつも鍋
から料理帳の上を通って、私のところへ
木べらを運んできた。
　翌朝、焼き上がったパイを前に、弟は
赤い毛糸をきれいに結び直した。
「もう、くっつかないようにね」
　私はうなずき、料理帳を棚にしまった。
　夜になってから、ふと気になって本を
取り出した。毛糸の先をたどってみる。
　チョコレートケーキの作り方。余白に
弟の字で、小さく書き添えてあった。
「来年はこれでお願いします」`},
    {title:'雨の停留所',left:`　この町のバスには、降りるためのボタン
がひとつしかない。しかもそれは、運転席
のすぐ脇にある。
　後ろの席から合図を送るには、どうした
ものだろう。
　旅行鞄を抱えた探偵が首を伸ばすと、
隣のおばあさんが言った。
「降りたいところで、傘を閉じるのよ」
　見ると、乗客はみな、膝の上に小さな
地図を広げている。道に沿って、赤や緑の
紙の傘が立っていた。
　探偵の切符も、折り目をそっと伸ばすと
一枚の地図になった。
　青い傘が一本、ちょうど駅前のところに
咲いている。`,right:`　探偵は傘をつまみ、図書館の印の上で
ぱちんと閉じた。
　ちりん。運転席の鈴が鳴った。
「次は、図書館前です」
　ところが、降りてみるとそこは花屋の
軒先だった。図書館は川の向こうに小さく
見える。どうやら橋ひとつ分、指が滑った
らしい。
「お迎えに来ましたよ」
　振り向くと、司書が大きな青い傘を差し
出していた。
「どうしてここがわかったの？」
「さっき、ここの屋根の上にね」
　司書は空いた手で、小さな輪を作った。
「これくらいの青い傘が開いたんです」`},
    {title:'波の音のする本',left:`　海を見たことのない妹に、兄は船の上
から厚い本を送ってきた。
　どの紙にも、水平線が一本あるだけだ。
　封筒には短い手紙が入っていた。
「耳を近づけて、親指をゆっくり離して
ごらん」
　ぱらぱらぱら。
　指の腹を紙がくすぐる。速くやると、
ざあっと大きな音がした。
　これが海か。妹は夜ごと布団に潜って
は、嵐を起こしたり、凪にしたりした。
　ある晩のこと。半分ほどめくったところ
で、ちくりと指に何かが触れた。
　あわてて手を離すと、白いものが一瞬
だけ、水平線を横切った。`,right:`　次の晩も、その次の晩も、妹は白いもの
を探した。初めのうちは行き過ぎて、戻る
と今度は手前で止まった。
　やがて、紙の束が親指のどのあたりまで
薄くなったら手を止めればいいのか、指が
覚えた。
　小さな帆船だった。
　帆の先だけが紙からほんの少し飛び出す
ように、丁寧に折ってある。
　妹は机の引き出しから鉛筆を出した。
　船の行く手に島を描き、港を描き、坂の
上に家を一軒描いた。
　それから毎晩、眠りにつく前に、船が
港に着くところまで、きっかり一度だけ
波を立てた。`},
    {title:'一分早い時計',left:`　図書館の大時計は、一分だけ進んでいる。
　時計屋が何度合わせても、次の朝には
きっかり一分早くなる。
　探偵は閉館後、新聞の陰に隠れて大時計
を見張ることにした。
　夜の十一時五十九分。
　文字盤の裏で、ごそごそと音がした。
　小さな扉が開き、眼鏡をかけたねずみが
顔を出した。両手で長針をぐいと押す。
　十二時の鐘が鳴り始めた。
「現行犯だぞ」
「しっ、今いいところなんです」
　ねずみの足もとには、豆粒ほどの本が
広げてあった。
　探偵も虫眼鏡を取り出した。`,right:`　お姫さまが塔の窓から縄ばしごを下ろす
ところだった。
　一段、二段。鐘が鳴るたびに、はしごが
一段ずつ伸びていく。
　十二の鐘で、ようやく地面に届いた。
　ねずみはほっと息をついた。
「本当の十二時になると、この本は魔法が
解けて、ただの紙に戻るんです」
　なるほど、白い紙の上にはもう、塔の
影さえ残っていなかった。
　翌朝、時計屋から電話がかかってきた。
「困りましたね。今日は二分も早い」
　探偵は受話器を肩にはさみ、眠い目を
こすった。
「逃げ切るところまで見たくてね」`},
  ];
  function page(side,title,body){
    return make(D,W,(p,w,h)=>{
      p.fillStyle='#fffcf2';p.fillRect(0,0,w,h);
      p.save();if(side<0){p.translate(w,0);p.scale(-1,1)}
      wash(p,w,h,[[0,'#6d4421a0'],[.045,'#b6905945'],[.20,'#ffeeac12'],[.60,'#fff'],[.975,'#f8ebd744'],[1,'#a9805f50']]);
      p.restore();
      p.fillStyle='#8c7149';p.textAlign='center';p.font='bold 10px serif';
      p.fillText('✦   '+[...title].join(' ')+'   ✦',123,29);
      p.fillRect(22,38,202,.7);p.fillRect(22,292,202,.7);
      p.font='9px serif';p.textAlign='left';p.fillStyle='#675440';
      body.split('\n').forEach((line,j)=>p.fillText(line,29,57+16*j,190));
      p.font='16px serif';p.fillStyle='#ad8144';p.fillText('✧',42,329);p.fillText('✧',187,329);
      p.fillRect(60,323,15,1);p.fillRect(170,323,15,1);
    });
  }
  let pages,lastStory;
  const remaining=[];
  function chooseStory(){
    if(!remaining.length)remaining.push(...stories);
    // Keep the previous story out of the draw at a cycle boundary.
    const pool=remaining.filter(story=>story!==lastStory);
    const story=pool[Math.floor(Math.random()*pool.length)];
    remaining.splice(remaining.indexOf(story),1);
    lastStory=story;
    pages=[page(-1,story.title,story.left),page(1,story.title,story.right)];
  }
  let theme=themes[0],lid=cover(theme);
  function choose(index){
    chooseStory();
    const next=themes[index%themes.length];
    if(theme!==next){theme=next;lid=cover(theme)}
  }
  function rim(y,open){
    g.save();g.translate(-192,y);
    g.beginPath();g.rect(shoulder*(1-smooth(open/.42)),-2,388,17);g.clip();
    box(g,0,0,384,13,5,theme[2],'#112441',1.4);g.clip();
    wash(g,384,12,[[0,theme[3]],[.28,theme[1]],[.72,theme[0]],[1,'#071a41']],true);
    for(let x of [371,375]){
      g.fillStyle='#efbc59';g.fillRect(x,0,1.8,12);
    }
    g.fillStyle='#ffffff50';g.fillRect(3,1,378,1);g.restore();
  }
  function stack(y0,y1,a,b,flat){
    if(b-a<.0001)return;
    // The closed block has a hollow fore-edge. Straighten the cut edge as
    // the pages separate, meeting the exposed face without a transparent seam.
    if(flat>0){
      g.save();g.globalAlpha=flat;
      g.fillStyle='#e1c598';g.fillRect(-board+4,y0,paperWidth-4,y1-y0);
      g.restore();
    }
    g.drawImage(paper,0,a*paper.height,paper.width,(b-a)*paper.height,-board,y0,paperWidth,y1-y0);
  }
  function foreEdge(x,y,depth,dx,dy,ratio,boardX,boardY,alpha){
    // Extrude the far end of the rotating stack along the spine. Its
    // thickness is the exact same vector as on the front cut of the book.
    if(alpha<=0||boardX<.001)return;
    g.save();
    g.translate(x,y);
    g.globalAlpha=alpha;
    if(ratio>0){
      g.save();
      g.transform(0,-depth,-dx,-dy,dx,dy);
      g.fillStyle='#f1dbac';g.fillRect(0,0,1,1);
      g.drawImage(paper,30,0,paper.width-60,paper.height*ratio,0,0,1,1);
      wash(g,1,1,[[0,'#703b1d59'],[.13,'#81411921'],[.63,'#fffde62e'],[1,'#9c642c2b']]);
      wash(g,1,1,[[0,'#45200e99'],[.08,'#73360924'],[.91,'#ffffff22'],[1,'#9b632955']],true);
      g.restore();
    }
    // The board protrudes past the paper. Its short edge faces the camera
    // even when the decorated surface becomes exactly edge-on.
    g.transform(boardX,boardY,0,depth,dx-boardX,dy-boardY-depth);
    wash(g,1,1,[[0,theme[2]],[.34,theme[1]],[.68,theme[0]],[1,'#061931']]);
    g.restore();
  }
  function boardFace(side,length,depth,offsetX,offsetY,rise,reveal){
    if(reveal<=0)return;
    g.save();g.translate(offsetX,offsetY-depth/2);
    g.transform(side,-rise/length,0,depth/W,0,0);
    // Only expose the overhang as the viewpoint moves above the open book.
    const extra=10*reveal;
    g.globalAlpha=smooth(reveal/.22);
    box(g,0,-W/2-extra,length+extra,W+2*extra,5,theme[0],'#0b2146',1.5);
    box(g,0,-W/2-extra*.62,length+extra*.62,W+extra*1.24,3,null,'#ebc065',1);
    g.restore();
  }
  function leaf(side,length,count,focus){
    // The printed sheet sits on the paper, never on another cover.
    if(length<.1)return;
    g.save();g.scale(length/D,1);
    g.translate(side<0?-D:0,-W/2);
    g.drawImage(pages[side<0?0:1],0,0,D,W);
    if(focus>0){
      g.globalAlpha=focus;
      g.font='bold 35px Georgia, serif';g.textAlign='center';g.fillStyle='#382b22';
      g.fillText(count,D/2,336);
    }
    if(focus<1){
      g.globalAlpha=1-focus;
      const blur=g.createRadialGradient(123,323,0,123,323,45);
      blur.addColorStop(0,'#a18f7a99');blur.addColorStop(1,'#d4c29600');
      g.translate(0,161.5);g.scale(1,.5);g.fillStyle=blur;g.fillRect(75,275,96,96);
    }
    g.restore();
  }
  function marker(y,lock,scale,ratio){
    g.save();g.translate(225,y);
    g.shadowColor=lock?'#fff':'#0cbde7';g.shadowBlur=lock?26:6;
    const start=(paperEdge(ratio)+2-board)*scale;
    g.fillStyle='#fff';g.fillRect(start,-2.5,187*scale-start,5);
    g.fillStyle=lock?'#ffef54':'#00d5f4';g.fillRect(start,-1.45,187*scale-start,2.9);
    g.shadowBlur=0;
    if(lock){g.restore();return}
    for(let s of [-1,1]){
      g.save();g.scale(s,1);g.translate(-213,0);g.lineJoin='round';
      const arrow=new Path2D('M0 -13 L23 0 L0 13 Z');
      g.lineWidth=8;g.strokeStyle='white';g.stroke(arrow);
      g.lineWidth=4;g.strokeStyle='#093576';g.stroke(arrow);
      g.fillStyle='#ffe12b';g.fill(arrow);g.restore();
    }
    g.restore();
  }
  // The projected spine runs from (0,0) to (0,-depth). Both page blocks
  // share that line. Only the top block rotates about it.
  function draw(ratio,t=-1,resultPage={},reduced=false){
    const {lift,spread,focus:reveal,verdict}=Rules.settings.timing;
    const phase=smooth((t-lift)/(spread-lift)), retreat=smooth((t-verdict+270)/405);
    const move=smooth((t-spread+110)/(reveal-spread+180))*(1-retreat);
    const cy=mix(474,462,phase)+retreat*4-move*(reduced?34:130);
    const focus=smooth((t-reveal)/130);
    g.clearRect(0,0,450,800);
    const turn=Math.PI*phase;
    const cos=Math.cos(turn), sin=Math.sin(turn);
    const view=smooth(phase);
    const tilt=angle+1.16*view+.21*move;
    const foreshorten=Math.cos(tilt);
    const depth=mix(D,W,view)*Math.sin(tilt);
    const width=mix(paperWidth,D,view);
    const thick=thickness*(1-.83*view);
    const a=ratio*thick,b=(1-ratio)*thick;
    const rise=width*sin*foreshorten;
    const dx=-a*sin,dy=-a*cos*foreshorten;
    const bottom=b*foreshorten;
    const leftExtent=-dx+width*Math.max(0,-cos);
    const span=width+leftExtent;
    const scale=Math.min(mix(1+.12*smooth(t/lift),.78,view),425/(span+20),407/(depth+rise+bottom+Math.max(0,-dy)+22))
      +(reduced?.08:.54)*move;
    const centerY=(depth+rise+Math.max(0,-dy)-bottom)/2;
    const centerX=mix(192-width/2,0,view)+(width-leftExtent)/2;
    g.save();g.translate(225,cy);g.scale(scale,scale);
    g.translate(-centerX,centerY+(front+H/2-474-D*Math.sin(angle)/2)*(1-view));
    const fade=smooth(phase/.16);
    const rimHeight=mix(1,.26,view);

    if(phase<.5){
      g.save();g.globalAlpha=1-smooth(phase*2);
      g.translate(192,bottom+11);g.scale(1,.1);
      const sh=g.createRadialGradient(0,0,10,0,0,215);
      sh.addColorStop(0,'#18355776');sh.addColorStop(1,'#18355700');
      g.fillStyle=sh;g.fillRect(-220,-220,440,440);g.restore();
    }
    // Fill the small wedge of endpaper between the two sections at the joint.
    if(phase>0&&phase<.94){
      g.save();g.globalAlpha=fade*(1-smooth((phase-.74)/.2));
      g.beginPath();g.moveTo(dx,dy);g.lineTo(dx+14*cos,dy-14*sin*foreshorten);
      g.lineTo(14,0);g.lineTo(14,bottom);g.lineTo(0,bottom);g.closePath();
      g.fillStyle=theme[2];g.fill();g.restore();
    }
    // Draw the blue boards underneath their paper stacks, not on each leaf.
    const revealBoard=smooth((phase-.72)/.28);
    boardFace(1,width,depth,0,bottom,0,revealBoard);
    // Lower block and back board remain horizontal.
    g.save();g.scale(width/paperWidth,1);g.translate(board,0);
    g.save();g.translate(0,bottom-1);g.scale(1,rimHeight);rim(0,fade);g.restore();
    stack(0,bottom,ratio,1,fade);
    g.restore();
    g.save();g.translate(0,-depth/2);g.scale(1,depth/W);
    if(phase>0){
      const sheetAlpha=smooth(phase/.045);
      g.globalAlpha=sheetAlpha;
      leaf(1,width,resultPage.right,focus);
      // The turning block casts a shadow only on the exposed paper.
      const shadowWidth=width*(.12+.88*Math.max(0,cos));
      g.globalAlpha=sheetAlpha*(1-view)*.48;
      g.translate(0,-W/2);
      wash(g,shadowWidth,W,[[0,'#381a0a'],[.8,'#47251088'],[1,'#47251000']]);
    }
    g.restore();

    if(cos<0){
      boardFace(-1,-width*cos,depth,dx,dy,rise,revealBoard);
    }
    foreEdge(width*cos,-rise,depth,dx,dy,ratio,
      10*rimHeight*sin,10*rimHeight*cos*foreshorten,fade);
    // Align the front edge with the projected thickness vector. At 90°
    // the top board is edge-on, with the page edges still visible.
    const sx=width/paperWidth;
    g.save();
    g.transform(sx*cos,-rise/paperWidth,sin,cos*foreshorten,0,0);
    g.translate(board,0);
    stack(-a,0,0,ratio,fade);
    g.save();g.translate(0,-a);g.scale(1,rimHeight);
    rim(-12,fade);g.restore();
    g.restore();

    if(cos>0){
      // The top cover recedes from the viewer, tethered to the left hinge.
      const boardThickness=10*rimHeight;
      g.save();g.translate(dx-boardThickness*sin,dy-boardThickness*cos*foreshorten);
      g.transform(sx*cos,-rise/paperWidth,0,1,0,0);
      const inset=15*(1-fade);
      for(let i=0;i<128;i++){
        const margin=(1-i/128)*23.5*(1-fade);
        g.drawImage(lid,0,i*6,lid.width,6,margin+inset,(i/128-1)*depth,
          384-margin*2-inset,depth/128+.45);
      }
      g.restore();
    }else{
      g.save();g.translate(0,-depth/2);
      g.transform(-cos,rise/width,0,depth/W,0,0);
      leaf(-1,width,resultPage.left,focus);
      g.restore();
    }
    // Follow the outer ends of both boards without shearing the spine
    // when the top board passes through the vertical position.
    if(phase<.34){
      g.save();
      const h=bottom-dy;
      g.transform(1,0,-dx/h,1,dx,dy);
      g.translate(board,0);
      binding(0,h,phase*2.2);
      g.restore();
    }
    if(phase>0&&phase<.92){
      g.save();g.lineCap='round';g.lineJoin='round';
      g.globalAlpha=smooth((phase-.16)/.15)*(1-smooth((phase-.7)/.22));
      g.beginPath();g.moveTo(dx,dy);g.lineTo(0,0);g.lineTo(0,bottom);
      g.lineWidth=10*rimHeight;g.strokeStyle=theme[2];g.stroke();
      g.lineWidth=5*rimHeight;g.strokeStyle=theme[1];g.stroke();
      g.restore();
    }
    if(revealBoard>0){
      g.save();g.globalAlpha=revealBoard;
      for(const edge of [-depth,0]){
        const y=edge?edge-6:edge+6;
        box(g,-16,y-6,32,12,4,theme[2],'#122449',1);
        box(g,-14,y-4,28,8,3,theme[1],theme[3]);
      }
      g.restore();
    }
    g.restore();
    if(t<lift)marker(cy+(front+H*ratio-474)*scale,t>=0,scale,ratio);
  }
  return {draw,choose,front,H,clamp};
})();
