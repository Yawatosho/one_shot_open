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
  const prose=[
    [
      '　朝の図書館に、風が吹き込んだ。窓辺に',
      '置かれた本のページが、ぱらぱらと音を立',
      'ててめくれていく。',
      '　ふと、その音がやんだ。',
      '　開いたページの隅には、小さな青い星が',
      'ひとつ、描かれていた。細い金色の線が、',
      '星の先から紙の端まで伸びている。',
      '「この線の続きは、どこにあるのかな」',
      '　探偵は虫眼鏡を片手に、次のページをの',
      'ぞき込んだ。けれども、そこには星も線も',
      '見当たらない。',
      '「昨日は、この隣にもう一冊、青い本があ',
      'りましたよ」',
      '　後ろから声がした。返却された本を抱え',
      'た司書が、にこにこと立っていた。'
    ],[
      '「青い本なら、この部屋に百冊はあるよ」',
      '　探偵がぐるりと辺りを見回すと、司書は',
      '少し考えて、窓の外を指さした。',
      '「ちょうど今の空と同じ色です」',
      '　二人は窓辺の書架から順番に、青い背表',
      '紙を探して歩いた。三つ目の棚の一番下、',
      '木漏れ日の落ちるところに、その本がある',
      'のを見つけたのは探偵だった。',
      '「あとは何ページを開くか、だね」',
      '　司書は本の小口にそっと指を添えた。',
      '　窓の外で、鳥が一羽鳴いた。',
      '　机の上に二冊の本が並ぶ。金色の線は、',
      'ぴたりとつながっていた。探偵は目を丸く',
      'して、もう一度、司書の指先を見た。',
      '「ねえ、今の、どうやったの？」'
    ]
  ];
  function page(side){
    return make(D,W,(p,w,h)=>{
      p.fillStyle='#fffcf2';p.fillRect(0,0,w,h);
      p.save();if(side<0){p.translate(w,0);p.scale(-1,1)}
      wash(p,w,h,[[0,'#6d4421a0'],[.045,'#b6905945'],[.20,'#ffeeac12'],[.60,'#fff'],[.975,'#f8ebd744'],[1,'#a9805f50']]);
      p.restore();
      p.fillStyle='#8c7149';p.textAlign='center';p.font='bold 10px serif';
      p.fillText('✦   星 を 探 す 図 書 館   ✦',123,29);
      p.fillRect(22,38,202,.7);p.fillRect(22,292,202,.7);
      p.font='9px serif';p.textAlign='left';p.fillStyle='#675440';
      prose[side<0?0:1].forEach((line,j)=>p.fillText(line,29,57+16*j,190));
      p.font='16px serif';p.fillStyle='#ad8144';p.fillText('✧',42,329);p.fillText('✧',187,329);
      p.fillRect(60,323,15,1);p.fillRect(170,323,15,1);
    });
  }
  const pages=[page(-1),page(1)];
  let theme=themes[0],lid=cover(theme);
  function choose(index){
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
  function stack(y0,y1,a,b){
    if(b-a<.0001)return;
    g.drawImage(paper,0,a*paper.height,paper.width,(b-a)*paper.height,-board,y0,paperWidth,y1-y0);
  }
  function leaf(side,length,count,focus){
    if(length<.1)return;
    g.save();g.rotate(Math.PI/2);g.scale(side,1);
    box(g,0,-192,length+10,384,6,theme[0],'#0b2146',2);
    box(g,0,-188,length+6,376,4,null,'#ebc065',1.5);
    for(let i=5;i>0;--i)box(g,0,-183-i*.6,length+i,366+i*1.2,2,i%2?'#d1ad81':'#f8e8ce');
    g.restore();
    g.save();g.rotate(Math.PI/2);g.scale(length/D,1);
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
  function draw(ratio,t=-1,result={},reduced=false){
    const {lift,spread,focus,verdict}=Rules.settings.timing;
    const open=smooth((t-lift)/(spread-lift)), retreat=smooth((t-verdict+270)/405);
    const move=smooth((t-spread+110)/(focus-spread+180))*(1-retreat);
    const tilt=angle+open*1.16+move*.21;
    const turn=open*Math.PI;
    const s=Math.sin(tilt),c=Math.cos(tilt);
    const lip=Math.sin(tilt-turn), face=Math.cos(tilt-turn);
    const thick=thickness*(1-.83*open);
    const a=ratio*thick, b=thick-a;
    const approach=smooth(t/lift)*(1-open);
    const scale=1+.12*approach-.22*open-.30*Math.sin(turn)+(reduced?.08:.54)*move;
    const cy=mix(474,462,open)+retreat*4-move*(reduced?34:130);
    g.clearRect(0,0,450,800);
    g.save();g.translate(225,cy);
    g.scale(scale,scale);
    g.rotate(-Math.PI/2*open);
    // Track the hinge as the view rolls from the fore-edge to overhead.
    const base=D*s, roof=D*lip;
    const upper=roof-a*Math.max(0,face),lower=base+b*c;
    const offset=front+H/2-474;
    const spine=offset*(1-open)-(upper+lower)/2;
    g.translate(0,spine);
    if(open<1){
      g.save();g.translate(0,base+b*c+11);g.scale(1,.1);
      const sh=g.createRadialGradient(0,0,10,0,0,215);
      sh.addColorStop(0,'#18355776');sh.addColorStop(1,'#18355700');
      g.fillStyle=sh;g.fillRect(-220,-220,440,440);g.restore();
    }
    if(open<.85)rim(base+b*c-1,open);
    stack(base,base+b*c,ratio,1);
    if(open>.0001)leaf(1,base,result.right,smooth((t-focus)/130));
    if(face>0){
      stack(upper,roof,0,ratio);
      rim(upper-12,open);
    }
    if(lip>0){
      const edge=roof-a*face;
      const inset=15*(1-smooth(open/.14));
      g.save();g.translate(0,edge-10);
      for(let i=0;i<128;i++){
        const w=384-(1-i/128)*47*(1-open);
        g.drawImage(lid,0,i*6,lid.width,6,-w/2+inset,(i/128-1)*roof,w-inset,roof/128+.45);
      }
      g.restore();
    }else{
      leaf(-1,-roof,result.left,smooth((t-focus)/130));
    }
    if(open<.74)binding(upper,lower,open);
    if(open>.4){
      // The bound ends of the spine remain visible at both ends of the gutter.
      g.save();g.globalAlpha=smooth((open-.4)/.4);
      for(const end of [-1,1]){
        g.save();g.scale(end,1);
        box(g,182,-16,13,32,4,theme[2],'#122449',1);
        box(g,183,-14,9,28,3,theme[1],theme[3],1);
        box(g,184,-10,2,20,1,theme[3]);
        g.restore();
      }
      g.restore();
    }
    g.restore();
    if(t<lift)marker(cy+(front+H*ratio-474)*scale,t>=0,scale,ratio);
  }
  return {draw,choose,front,H,clamp};
})();
