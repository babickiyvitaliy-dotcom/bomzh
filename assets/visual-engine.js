/* One rendering/animation path for the game and its visual preview. No game state is mutated. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BomzhArt=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 const DIR='assets/visual/',CELL=627,TAU=Math.PI*2;
 const DURATIONS={idle:0,food:3100,work:2900,sleep:3500,scavenge:3000,rest:3200,heal:3000,study:3000,gesture:2300};
 const ACTION_MAP=Object.freeze({idle:'idle',food:'food',work:'work',sleep:'sleep',scavenge:'scavenge',rest:'rest',heal:'heal',study:'study',extra_shift:'work',feedpet:'gesture',ask_help:'gesture',perform:'gesture',rush_order:'gesture',open_stall:'gesture',viral_video:'gesture',branch:'gesture',settle:'gesture',concert:'gesture',public_decision:'gesture',drill:'gesture',gather:'gesture',decree:'gesture',ai_project:'study',shadow:'gesture'});
 const SPECIAL={feedpet:'🐾',ask_help:'🪙',perform:'♫',rush_order:'📦',open_stall:'🌯',viral_video:'📱',branch:'🏪',settle:'🤝',concert:'♫',public_decision:'📋',drill:'⚙',gather:'✦',decree:'📜',shadow:'✦'};
 const BOUNDS={male:{idle:[139,18,793,1521],food:[171,11,458,599],bite:[171,11,431,598],work:[157,12,525,600],study:[154,14,434,599],scavenge:[41,72,588,594],sleep:[5,181,596,499],rest:[71,17,525,612],heal:[65,12,539,604]},female:{idle:[199,11,768,1529],food:[209,15,448,592],bite:[209,15,424,592],work:[179,14,514,594],study:[193,14,430,594],scavenge:[33,29,576,596],sleep:[0,157,612,472],rest:[95,3,537,617],heal:[50,3,555,610]}};
 const CELLS={food:['actions',0,0],bite:['actions',1,0],work:['actions',0,1],study:['actions',1,1],scavenge:['poses',0,0],sleep:['poses',1,0],rest:['poses',0,1],heal:['poses',1,1]};
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const kindFor=id=>ACTION_MAP[id]||'gesture';
 const duration=id=>DURATIONS[kindFor(id)];
 const liftAt=p=>p<.1?0:p<.38?ease((p-.1)/.28):p<.64?1:p<.94?1-ease((p-.64)/.30):0;
 function loadOne(url){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('Не удалось открыть: '+url));im.src=url;});}
 async function load(){const names=['male-idle','female-idle','male-actions','female-actions','male-poses','female-poses','street'];const imgs=await Promise.all(names.map(n=>loadOne(DIR+n+'.webp?v=3')));return Object.fromEntries(names.map((n,i)=>[n,imgs[i]]));}
 function rectFor(assets,g,pose){if(pose==='idle')return {im:assets[g+'-idle'],sx:0,sy:0,w:1024,h:1536,b:BOUNDS[g].idle};const [name,col,row]=CELLS[pose];return {im:assets[g+'-'+name],sx:col*CELL,sy:row*CELL,w:CELL,h:CELL,b:BOUNDS[g][pose]};}
 function sourceDraw(c,r){c.drawImage(r.im,r.sx,r.sy,r.w,r.h,0,0,r.w,r.h);}
 // Affine texture triangles keep real pixels sharp through continuously interpolated poses.
 function triangle(c,r,src,dst){const [a,b,d]=src,[A,B,D]=dst;const x1=b[0]-a[0],y1=b[1]-a[1],x2=d[0]-a[0],y2=d[1]-a[1],det=x1*y2-x2*y1;if(!det)return;
  const u1=B[0]-A[0],v1=B[1]-A[1],u2=D[0]-A[0],v2=D[1]-A[1];const m11=(u1*y2-u2*y1)/det,m12=(v1*y2-v2*y1)/det,m21=(u2*x1-u1*x2)/det,m22=(v2*x1-v1*x2)/det;
  const tx=A[0]-m11*a[0]-m21*a[1],ty=A[1]-m12*a[0]-m22*a[1];
  c.save();c.beginPath();const centre=[(A[0]+B[0]+D[0])/3,(A[1]+B[1]+D[1])/3];dst.forEach((v,i)=>{const dx=v[0]-centre[0],dy=v[1]-centre[1],len=Math.hypot(dx,dy)||1;const x=v[0]+dx/len*.65,y=v[1]+dy/len*.65;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.clip();c.transform(m11,m12,m21,m22,tx,ty);sourceDraw(c,r);c.restore();
 }
 function mesh(c,r,roi,move,nx=7,ny=8){const [x0,y0,x1,y1]=roi;let points=[];
  c.save();c.beginPath();c.rect(0,0,r.w,r.h);c.rect(x0,y0,x1-x0,y1-y0);c.clip('evenodd');sourceDraw(c,r);c.restore();
  for(let j=0;j<=ny;j++){points[j]=[];for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,x=x0+(x1-x0)*u,y=y0+(y1-y0)*v;const delta=(i===0||i===nx||j===0||j===ny)?[0,0]:move(x,y,u,v);points[j][i]={s:[x,y],d:[x+delta[0],y+delta[1]]};}}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=points[j][i],b=points[j][i+1],d=points[j+1][i],e=points[j+1][i+1];triangle(c,r,[a.s,b.s,d.s],[a.d,b.d,d.d]);triangle(c,r,[b.s,e.s,d.s],[b.d,e.d,d.d]);}
 }
 function foodPose(c,r,g,lift){if(lift<.01){sourceDraw(c,r);return;}const male=g==='male';const roi=male?[334,112,516,327]:[330,115,510,318];const cx=male?416:410,cy=182;
  mesh(c,r,roi,(x,y,u,v)=>{const f=Math.exp(-((x-cx)**2/2000+(y-cy)**2/3700))*Math.sin(Math.PI*u)**.45*Math.sin(Math.PI*v)**.45;return [-lift*59*f,-lift*43*f];},8,9);
 }
 const color={crumb:'#f2c46b',dust:'#eed2a1',shine:'#fff2a1',heal:'#acf291'};
 function sparkle(c,x,y,size,alpha,tint){c.save();c.globalAlpha=clamp(alpha);c.fillStyle=tint;c.translate(x,y);c.beginPath();c.moveTo(0,-size);c.quadraticCurveTo(size*.2,-size*.2,size,0);c.quadraticCurveTo(size*.2,size*.2,0,size);c.quadraticCurveTo(-size*.2,size*.2,-size,0);c.quadraticCurveTo(-size*.2,-size*.2,0,-size);c.fill();c.restore();}
 function shadow(c,x,y,w,a=.19){c.save();c.fillStyle=`rgba(43,27,17,${a})`;c.beginPath();c.ellipse(x,y,w,Math.max(3,w*.14),0,0,TAU);c.fill();c.restore();}
 function label(c,txt,x,y,size,alpha){c.save();c.globalAlpha=clamp(alpha);c.font=`900 ${size}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=2.3;c.strokeStyle='#543b2b';c.strokeText(txt,x,y);c.fillStyle='#fff4c9';c.fillText(txt,x,y);c.restore();}
 function drawFrame(c,assets,g,action,elapsed,w,h,reduced=false,reservedTop=0){if(!assets||w<=0||h<=0)return;g=g==='female'?'female':'male';let kind=kindFor(action),total=duration(action),p=total?clamp(elapsed/total):0;if(total&&elapsed>=total){kind='idle';p=0;}const idle=kind==='idle',t=elapsed/1000;let pose=kind==='gesture'?'idle':kind, lift=kind==='food'?liftAt(p):0;
  // The actual bite pose has the sandwich touching the mouth and eyes closed. Use it at the top of the eased motion, never blend two images.
  if(kind==='food'&&(reduced||p>=.41&&p<=.61))pose='bite';
  const r=rectFor(assets,g,pose),b=r.b,bw=b[2]-b[0],bh=b[3]-b[1],standing=['idle','food','bite','work','study'].includes(pose);const ground=h*.91;
  const scale=Math.min(w*(pose==='sleep'?.80:.78)/bw,h*(standing?.82:pose==='sleep'?.47:.68)/bh,Math.max(12,ground-reservedTop-5)/bh);
  const anchor=pose==='bite'?BOUNDS[g].food:b;const centre=(anchor[0]+anchor[2])/2, bottom=anchor[3];let wave=reduced?0:Math.sin(TAU*(kind==='work'?p*1.6:kind==='scavenge'?p*1.35:kind==='heal'?p*1.2:kind==='rest'?p*1.1:t*.48));
  let bodyX=0,bodyY=0,rotation=0,stretch=1;
  if(!reduced){if(kind==='food'&&pose==='bite'){bodyY=-Math.sin(TAU*(p-.41)*11)*1.25;rotation=Math.sin(TAU*(p-.41)*5)*.006;}else if(kind==='work'){bodyX=wave*6;rotation=wave*.040;}else if(kind==='scavenge'){bodyX=wave*2;stretch=1+wave*.018;}else if(kind==='sleep'){stretch=1+Math.sin(TAU*t*.62)*.026;}else if(kind==='rest'){rotation=wave*.012;stretch=1+wave*.009;}else if(kind==='heal'||kind==='study'){rotation=wave*.010;}else if(idle||kind==='gesture'){stretch=1+wave*.007;bodyY=-Math.max(0,wave)*1.3;}}
  c.clearRect(0,0,w,h);shadow(c,w/2+bodyX,ground+3,Math.max(13,Math.min(w*.25,bw*scale*.41)));
  c.save();c.translate(w/2+bodyX,ground+bodyY);c.rotate(rotation);c.scale(scale,scale*stretch);c.translate(-centre,-bottom);
  if(kind==='food'&&pose==='food'&&!reduced)foodPose(c,r,g,lift);
  else if(kind==='work'&&!reduced){mesh(c,r,[305,295,625,622],(x,y,u,v)=>{const f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v);return [wave*33*f,wave*4*f];},6,7);}
  else if(kind==='scavenge'&&!reduced){mesh(c,r,[0,0,465,408],(x,y,u,v)=>[wave*9*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),wave*7*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)],6,6);}
  else if(kind==='heal'&&!reduced){mesh(c,r,[214,174,625,465],(x,y,u,v)=>[wave*8*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),wave*9*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)],6,6);}
  else sourceDraw(c,r);c.restore();
  if(reduced||idle)return;
  if(kind==='food'&&p>.42&&p<.64){const f=(p-.42)/.22;for(let i=0;i<4;i++){c.save();c.globalAlpha=1-f;c.fillStyle=color.crumb;c.beginPath();c.arc(w*.58+Math.cos(i*2.3)*f*17,ground-h*.71+Math.sin(i*2.3)*f*15,1.3+(i%2),0,TAU);c.fill();c.restore();}}
  if(kind==='work'){const q=(p*2.3)%1;for(let i=0;i<4;i++)sparkle(c,w*.65+wave*14+i*6,ground-6-q*14-i*2,2+i%2,(1-q)*.65,color.dust);}
  if(kind==='sleep'){for(let i=0;i<3;i++){const q=(p*1.4+i*.25)%1;label(c,'z',w*.27+q*23+i*8,ground-h*.30-q*h*.16,13+i*3,Math.sin(Math.PI*q));}}
  if(kind==='rest'){for(let i=0;i<2;i++){let q=(p*1.8+i*.45)%1;label(c,'♪',w*.65+q*13+i*9,ground-h*.40-q*h*.13,17,Math.sin(Math.PI*q));}}
  if(kind==='heal')sparkle(c,w*.72,ground-h*.47-15*p,7,Math.sin(Math.PI*p)*.95,color.heal);
  if(kind==='scavenge'&&p>.53)sparkle(c,w*.70,ground-h*.38-15*p,6,Math.sin(Math.PI*(p-.53)/.47),color.shine);
  if(kind==='gesture')label(c,SPECIAL[action]||'✦',w*.73,ground-h*.61-12*p,24,Math.sin(Math.PI*p));
 }
 let lastMount=null;
 function mount(canvas,assets,g,action='idle',since=0){if(lastMount)lastMount.stop();if(!canvas||!assets)return null;const c=canvas.getContext('2d',{alpha:true});const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let raf=0,stopped=false,last=0,reserve=0,start=performance.now()-Math.max(0,since),initial=action;
  const tick=now=>{if(stopped||!canvas.isConnected)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){raf=requestAnimationFrame(tick);return;}const dpr=Math.min(window.devicePixelRatio||1,2),pw=Math.round(w*dpr),ph=Math.round(h*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;const overlay=canvas.parentElement?.querySelector('.activity');reserve=overlay?overlay.offsetTop+overlay.offsetHeight+4:0;last=0;}const elapsed=now-start,done=duration(initial)&&elapsed>=duration(initial);if(now-last>=(done||initial==='idle'?32:15)){c.setTransform(pw/w,0,0,ph/h,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';drawFrame(c,assets,g,initial,elapsed,w,h,reduced,reserve);canvas.dataset.pose=done?'idle':kindFor(initial);last=now;}raf=requestAnimationFrame(tick);};
  const controller={stop(){stopped=true;cancelAnimationFrame(raf)}};lastMount=controller;raf=requestAnimationFrame(tick);return controller;
 }
 return {DIR,CELL,DURATIONS,ACTION_MAP,BOUNDS,CELLS,duration,kindFor,liftAt,drawFrame,load,mount};
});
