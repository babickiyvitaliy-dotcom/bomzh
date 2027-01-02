/* V4: authored pose animation. Every frame is an undistorted raster drawing;
   exact frame registration locks the feet/props. No mesh, squash, stretch or morph. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BomzhArt=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const DIR='assets/visual/',CELL=627,TAU=Math.PI*2;
 const ACTION_MAP=Object.freeze({idle:'idle',food:'food',work:'work',sleep:'sleep',scavenge:'scavenge',rest:'rest',heal:'heal',study:'study',extra_shift:'work',feedpet:'gesture',ask_help:'gesture',perform:'gesture',rush_order:'gesture',open_stall:'gesture',viral_video:'gesture',branch:'gesture',settle:'gesture',concert:'gesture',public_decision:'gesture',drill:'gesture',gather:'gesture',decree:'gesture',ai_project:'study',shadow:'gesture'});
 const SPECIAL={feedpet:'🐾',ask_help:'🪙',perform:'♫',rush_order:'📦',open_stall:'🌯',viral_video:'📱',branch:'🏪',settle:'🤝',concert:'♫',public_decision:'📋',drill:'⚙',gather:'✦',decree:'📜',shadow:'✦'};
 const BOUNDS={male:{idle:[139,18,793,1521],study:[154,14,434,599],sleep:[5,181,596,499],rest:[71,17,525,612]},female:{idle:[199,11,768,1529],study:[193,14,430,594],sleep:[0,157,612,472],rest:[95,3,537,617]}};
 const CELLS={study:['actions',1,1],sleep:['poses',1,0],rest:['poses',0,1]};
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const kindFor=id=>ACTION_MAP[id]||'gesture';
 // Deliberate holds on the first bite, chewing and the empty hand; fast enough in-betweens to move naturally.
 const FOOD=[['food-key',0,230],['food-mid',0,90],['food-key',1,100],['food-mid',1,90],['food-key',2,100],['food-mid',2,90],['food-key',3,160],['food-mid',3,90],['food-key',4,270],['food-mid',4,130],['food-mid',5,180],['food-key',5,220],['food-key',6,180],['food-mid',6,130],['food-key',7,350],['food-mid',7,130],['food-key',8,230],['food-mid',8,250]];
 const poses=(row)=>[['motion-key',row*3],['motion-mid',row*2],['motion-key',row*3+1],['motion-mid',row*2+1],['motion-key',row*3+2]];
 const WORK_POSES=poses(0),SCAVENGE_POSES=poses(1),HEAL_POSES=poses(2);
 const WORK=[0,1,2,3,4,3,2,1,0,1,2,3,4,3,2,1,0].map((x,i)=>[...WORK_POSES[x],i===0||i===16?190:165]);
 const SCAVENGE=[[0,370],[1,180],[2,350],[1,150],[2,390],[3,200],[4,1230]].map(([i,ms])=>[...SCAVENGE_POSES[i],ms]);
 const HEAL=[[0,380],[1,240],[2,500],[3,250],[4,1450]].map(([i,ms])=>[...HEAL_POSES[i],ms]);
 const SEQUENCES={food:FOOD,work:WORK,scavenge:SCAVENGE,heal:HEAL};
 const sum=seq=>seq.reduce((n,x)=>n+x[2],0);
 const DURATIONS={idle:0,food:sum(FOOD),work:sum(WORK),sleep:3600,scavenge:sum(SCAVENGE),rest:3400,heal:sum(HEAL),study:3000,gesture:2300};
 const duration=id=>DURATIONS[kindFor(id)];
 function stepAt(kind,elapsed){const seq=SEQUENCES[kind];if(!seq)return null;let left=Math.max(0,elapsed),start=0;for(let i=0;i<seq.length;i++){let f=seq[i];if(left<f[2]||i===seq.length-1)return{sheet:f[0],index:f[1],step:i,start,local:left,hold:f[2]};left-=f[2];start+=f[2];}return null;}
 const NAMES=['male-idle','female-idle','male-actions','female-actions','male-poses','female-poses','street',...['male','female'].flatMap(g=>['food-key','food-mid','motion-key','motion-mid'].map(s=>g+'-'+s))];
 function loadOne(url){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('Не удалось открыть: '+url));im.src=url;});}
 async function load(){const [imgs,response]=await Promise.all([Promise.all(NAMES.map(n=>loadOne(DIR+n+'.webp?v=4'))),fetch(DIR+'frames.json?v=4')]);if(!response.ok)throw Error('Не удалось открыть регистрацию кадров');const out=Object.fromEntries(NAMES.map((n,i)=>[n,imgs[i]]));out.frames=await response.json();return out;}
 function rectFor(assets,g,pose){if(pose==='idle')return {im:assets[g+'-idle'],rect:[0,0,1024,1536],bounds:BOUNDS[g].idle};const [name,col,row]=CELLS[pose];return {im:assets[g+'-'+name],rect:[col*CELL,row*CELL,CELL,CELL],bounds:BOUNDS[g][pose]};}
 function metaFrame(assets,g,sheet,index){const name=g+'-'+sheet,f=assets.frames[name][index];return{...f,im:assets[name]};}
 function limits(assets,g,kind){const seq=SEQUENCES[kind];let left=0,right=0,top=0;for(const [sheet,i] of seq){const f=metaFrame(assets,g,sheet,i),b=f.bounds;left=Math.max(left,(f.anchorX-b[0])/f.normH);right=Math.max(right,(b[2]-f.anchorX)/f.normH);top=Math.max(top,(f.anchorY-b[1])/f.normH);}return{left,right,top};}
 function sourceDraw(c,r){const [x,y,w,h]=r.rect;c.drawImage(r.im,x,y,w,h,0,0,w,h);}
 function shadow(c,x,y,w,a=.18){c.save();c.fillStyle=`rgba(43,27,17,${a})`;c.beginPath();c.ellipse(x,y,w,Math.max(3,w*.14),0,0,TAU);c.fill();c.restore();}
 function label(c,txt,x,y,size,alpha){c.save();c.globalAlpha=clamp(alpha);c.font=`900 ${size}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=2;c.strokeStyle='#543b2b';c.strokeText(txt,x,y);c.fillStyle='#fff4c9';c.fillText(txt,x,y);c.restore();}
 function spark(c,x,y,size,alpha,color='#fff0c1'){c.save();c.globalAlpha=clamp(alpha);c.fillStyle=color;c.translate(x,y);c.beginPath();c.moveTo(0,-size);c.quadraticCurveTo(size*.2,-size*.2,size,0);c.quadraticCurveTo(size*.2,size*.2,0,size);c.quadraticCurveTo(-size*.2,size*.2,-size,0);c.quadraticCurveTo(-size*.2,-size*.2,0,-size);c.fill();c.restore();}
 function drawFrame(c,assets,g,action,elapsed,w,h,reduced=false,reservedTop=0){if(!assets||w<=0||h<=0)return;g=g==='female'?'female':'male';let kind=kindFor(action),total=duration(action),p=total?clamp(elapsed/total):0;if(total&&elapsed>=total){kind='idle';p=0;}const idle=kind==='idle',t=elapsed/1000;let r,scale,centre,bottom,heroHeight=0,step=null;const ground=h*.91,room=Math.max(12,ground-reservedTop-5);
  if(SEQUENCES[kind]){step=stepAt(kind,elapsed);if(reduced){const seq=SEQUENCES[kind],choice=kind==='food'?8:kind==='work'?2:seq.length-1;step={sheet:seq[choice][0],index:seq[choice][1],step:choice,start:0,local:0,hold:seq[choice][2]};}r=metaFrame(assets,g,step.sheet,step.index);const cap=limits(assets,g,kind),standing=kind==='food'||kind==='work';const desired=Math.min(h*(standing?.82:.70),room/cap.top,w*.87/(2*Math.max(cap.left,cap.right)));heroHeight=desired;scale=desired/r.normH;centre=r.anchorX;bottom=r.anchorY;
  }else{const pose=kind==='gesture'?'idle':kind;r=rectFor(assets,g,pose);const b=r.bounds,bw=b[2]-b[0],bh=b[3]-b[1],standing=['idle','study'].includes(pose);scale=Math.min(w*(pose==='sleep'?.80:.78)/bw,h*(standing?.82:pose==='sleep'?.47:.68)/bh,room/bh);heroHeight=bh*scale;centre=(b[0]+b[2])/2;bottom=b[3];}
  // Only mild whole-character translation on work/rest, no rotation or stretching of raster illustrations.
  const bodyX=reduced?0:kind==='work'?Math.sin(TAU*p*1.6)*Math.min(5,w*.013):kind==='rest'?Math.sin(TAU*p)*Math.min(1.7,w*.004):0;
  c.clearRect(0,0,w,h);const shadowRatio=kind==='sleep'?.61:['scavenge','heal','rest'].includes(kind)?.34:.17;shadow(c,w/2+bodyX,ground+3,Math.max(12,Math.min(w*.28,heroHeight*shadowRatio)));
  c.save();c.translate(w/2+bodyX,ground);c.scale(scale,scale);c.translate(-centre,-bottom);sourceDraw(c,r);c.restore();
  if(reduced||idle)return;
  if(kind==='food'&&step&&(step.step===8||step.step===9||step.step===12||step.step===13)){let phase=clamp((step.step===8||step.step===12?step.local:step.local+110)/240);const x=w/2+heroHeight*.055,y=ground-heroHeight*.79;for(let i=0;i<4;i++){c.save();c.globalAlpha=(1-phase)*.85;c.fillStyle='#ecc275';c.beginPath();c.arc(x+Math.cos(i*2.15)*phase*12,y+Math.sin(i*2.15)*phase*8+9*phase,1.1+i%2*.5,0,TAU);c.fill();c.restore();}}
  if(kind==='work'){let q=(p*2.1)%1;for(let i=0;i<3;i++)spark(c,w*.5+bodyX+Math.sin(p*TAU*1.6)*heroHeight*.22+i*5,ground-5-q*10,1.7+i%2,(1-q)*.38,'#efd5ae');}
  if(kind==='sleep'){for(let i=0;i<3;i++){let q=(p*.85+i*.28)%1;label(c,'z',w*.27+q*18+i*6,ground-heroHeight*.55-q*20,13+i*2,Math.sin(Math.PI*q)*.8);}}
  if(kind==='rest'){for(let i=0;i<2;i++){let q=(p*.9+i*.48)%1;label(c,'♪',w*.66+q*9,ground-heroHeight*.52-q*18,16,Math.sin(Math.PI*q)*.75);}}
  if(kind==='heal'&&p>.65)spark(c,w*.72,ground-heroHeight*.48-8*p,5,Math.sin(Math.PI*(p-.65)/.35)*.8,'#beeea1');
  if(kind==='scavenge'&&p>.56)spark(c,w*.70,ground-heroHeight*.62-8*p,5,Math.sin(Math.PI*(p-.56)/.44)*.8,'#fff2a1');
  if(kind==='gesture')label(c,SPECIAL[action]||'✦',w*.73,ground-h*.61-12*p,24,Math.sin(Math.PI*p));
 }
 let lastMount=null;
 function mount(canvas,assets,g,action='idle',since=0){if(lastMount)lastMount.stop();if(!canvas||!assets)return null;const c=canvas.getContext('2d',{alpha:true});const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let raf=0,stopped=false,last=0,reserve=0,start=performance.now()-Math.max(0,since),initial=action;
  const tick=now=>{if(stopped||!canvas.isConnected)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){raf=requestAnimationFrame(tick);return;}const dpr=Math.min(window.devicePixelRatio||1,2),pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;last=0;}if(last===0){const overlay=canvas.parentElement?.querySelector('.activity');reserve=overlay?overlay.offsetTop+overlay.offsetHeight+4:0;}const elapsed=now-start,done=duration(initial)&&elapsed>=duration(initial);if(now-last>=(done||initial==='idle'?64:15)){c.setTransform(pw/w,0,0,ph/h,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';drawFrame(c,assets,g,initial,elapsed,w,h,reduced,reserve);canvas.dataset.pose=done?'idle':kindFor(initial);let step=done?null:stepAt(kindFor(initial),elapsed);canvas.dataset.frame=step?`${step.sheet}:${step.index}`:'static';last=now;}raf=requestAnimationFrame(tick);};
  const controller={stop(){stopped=true;cancelAnimationFrame(raf)}};lastMount=controller;raf=requestAnimationFrame(tick);return controller;
 }
 return {DIR,CELL,DURATIONS,ACTION_MAP,BOUNDS,CELLS,NAMES,SEQUENCES,duration,kindFor,stepAt,drawFrame,load,mount};
});
