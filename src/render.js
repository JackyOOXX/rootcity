// 根下城：鏡頭、分塊快取、光照、粒子
(function(R){
const D=R.D,A=R.A,{W,H}=D,U=64,CN=8;
const cv=document.getElementById('cv'),g=cv.getContext('2d',{alpha:false});
const V={cam:{x:W/2,y:17,z:44},w:0,h:0,dpr:1,px:44,parts:[],texts:[],ghost:null,sel:null,sketch:null,shake:0,mt:[],hidden:new Set()};
const lc=document.createElement('canvas'),lg=lc.getContext('2d'),li=document.createElement('canvas');li.width=W;li.height=H;const lig=li.getContext('2d'),lid=lig.createImageData(W,H);
const spot=A.mk(128,128);{const q=spot.getContext('2d'),r=q.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,226,178,1)');r.addColorStop(.35,'rgba(250,200,140,.6)');r.addColorStop(.7,'rgba(210,150,105,.18)');r.addColorStop(1,'rgba(180,120,90,0)');q.fillStyle=r;q.fillRect(0,0,128,128)}
const cold=A.mk(128,128);{const q=cold.getContext('2d'),r=q.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(150,255,220,1)');r.addColorStop(.5,'rgba(80,200,190,.4)');r.addColorStop(1,'rgba(60,160,170,0)');q.fillStyle=r;q.fillRect(0,0,128,128)}
let chunks=new Map(),S=null,fog=new Uint8Array(W*H),sun=new Float32Array(W*H),lver=-1,lt=0,bg={},tick=0,trees=[],treeImg=null,treeT=0,clouds=[],T=0,ug=[];
V.size=()=>{V.dpr=Math.min(window.devicePixelRatio||1,2);V.w=innerWidth;V.h=innerHeight;cv.width=Math.round(V.w*V.dpr);cv.height=Math.round(V.h*V.dpr);lc.width=Math.ceil(V.w/9);lc.height=Math.ceil(V.h/9)};
V.set=s=>{S=s;chunks=new Map();lver=-1;V.parts=[];V.texts=[];treeT=0;if(!bg.h){bg.h=A.hills(1.3,'#7f9fae',46,.5);bg.h2=A.hills(3.7,'#6d9478',34,.5);clouds=[0,1,2,3].map(i=>A.cloud(i,.6));trees=[0,1,2].map(i=>A.smallTree(i,.8))}V.mt=[]};
const sx=x=>(x-V.cam.x)*V.px+cv.width/2,sy=y=>(y-V.cam.y)*V.px+cv.height/2;V.sx=x=>sx(x)/V.dpr;V.sy=y=>sy(y)/V.dpr;
V.toW=(x,y)=>[(x-V.w/2)/V.cam.z+V.cam.x,(y-V.h/2)/V.cam.z+V.cam.y];
V.clamp=()=>{const c=V.cam;c.z=Math.max(Math.max(13,V.w/W),Math.min(V.w<700?84:104,c.z));const hw=V.w/2/c.z,hh=V.h/2/c.z;c.x=hw*2>W?W/2:Math.max(hw,Math.min(W-hw,c.x));c.y=Math.max(-9+Math.min(hh,14),Math.min(H-Math.min(hh,H/2)+3,c.y))};
V.look=(x,y,z)=>{V.fly={x,y,z:z||V.cam.z}};
function sig(cx,cy){let h=7;for(let y=cy*CN-2;y<cy*CN+CN+2;y++)for(let x=cx*CN-2;x<cx*CN+CN+2;x++){if(x<0||y<0||x>=W||y>=H)continue;const i=y*W+x;h=Math.imul(h^(S.t[i]+S.seen[i]*8+S.lad[i]*16+S.plat[i]*32+1),16777619)}return h}
let budget=0;
function chunk(cx,cy,sc){const k=cx+','+cy+','+sc;let o=chunks.get(k);if(!o||o.v!==S.ver){const s=sig(cx,cy);if(!o||o.s!==s){if(o&&budget<=0)return o.c;if(!o&&budget<=-3){const alt=chunks.get(cx+','+cy+','+(sc===1?.5:1));if(alt)return alt.c}budget--;o={c:A.chunk(S,cx*CN,cy*CN,CN,sc),s};chunks.set(k,o)}o.v=S.ver}o.t=tick;return o.c}
// ── 光照 ──
function lightMap(){
 if(lver!==S.ver){lver=S.ver;const q=[];fog.fill(99);sun.fill(0);
  for(let i=0;i<W*H;i++)if(!S.t[i]&&S.seen[i]){fog[i]=0;q.push(i)}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%W,d=fog[i]+1;if(d>8)continue;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&fog[j]>d){fog[j]=d;q.push(j)}}
  let cur=[];for(let x=0;x<W;x++)for(let y=0;y<S.surf[x];y++){sun[y*W+x]=1;if(y===S.surf[x]-1||S.surf[x-1]<=y||S.surf[x+1]<=y)cur.push(y*W+x)}
  for(let p=0;p<9&&cur.length;p++){const nx=[];for(const i of cur){const x=i%W;for(const j of[x>0?i-1:-1,x<W-1?i+1:-1,i-W,i+W]){if(j<0||j>=W*H)continue;const v=sun[i]*(S.t[j]?.5:.83);if(v>sun[j]+.02){sun[j]=v;nx.push(j)}}}cur=nx}lt=0}
 if((lt-=1)>0)return;lt=12;const c=V.sunC=sunColor(S.hour),d=lid.data,f=[1.12,1.06,.95,.83,.73,.65,.59,.55,.52];
 for(let i=0;i<W*H;i++){const s=sun[i],q=f[Math.min(8,fog[i])]*(1-Math.min(1,s*1.1)),j=i*4;d[j]=Math.min(255,c[0]*s+142*q);d[j+1]=Math.min(255,c[1]*s+128*q);d[j+2]=Math.min(255,c[2]*s+156*q);d[j+3]=255}
 lig.putImageData(lid,0,0)}
const key=[[0,[122,132,192]],[4.6,[96,108,170]],[6,[230,170,160]],[7.5,[255,238,214]],[12,[255,255,250]],[16.5,[255,244,218]],[18.6,[255,176,126]],[20.2,[134,120,178]],[22,[122,132,192]],[24,[122,132,192]]];
function lerpK(k,h){for(let i=1;i<k.length;i++)if(h<=k[i][0]){const a=k[i-1],b=k[i],t=(h-a[0])/(b[0]-a[0]);return a[1].map((v,j)=>v+(b[1][j]-v)*t)}return k[0][1]}
const sunColor=h=>lerpK(key,h);
const skyT=[[0,[26,30,66]],[4.6,[34,40,82]],[6.2,[120,130,170]],[8,[104,172,208]],[15,[108,178,212]],[18,[126,130,170]],[19.8,[56,52,104]],[22,[26,30,66]],[24,[26,30,66]]],skyB=[[0,[60,66,112]],[4.6,[82,74,120]],[6.2,[246,190,150]],[8,[222,238,226]],[15,[232,240,218]],[18,[250,176,120]],[19.8,[150,100,130]],[22,[60,66,112]],[24,[60,66,112]]];
const css=c=>`rgb(${c.map(Math.round).join()})`;
function sky(){
 const h=S.hour,hz=sy(19),top=Math.min(0,hz-1),gr=g.createLinearGradient(0,Math.min(sy(-8),0),0,Math.max(hz,10));gr.addColorStop(0,css(lerpK(skyT,h)));gr.addColorStop(1,css(lerpK(skyB,h)));g.fillStyle=gr;g.fillRect(0,0,cv.width,cv.height);if(hz<0)return;
 const night=h<5?1:h<6.5?(6.5-h)/1.5:h>20.5?1:h>19?(h-19)/1.5:0,d=V.dpr;
 if(night>0){g.fillStyle='#fff';for(let i=0;i<90;i++){const x=A.hs(i,3)*cv.width,y=A.hs(i,8)*hz*.8,s=(1+A.hs(i,5)*1.4)*d;g.globalAlpha=night*(.4+.6*Math.abs(Math.sin(T*.7+i)));g.fillRect(x,y,s,s)}g.globalAlpha=1}
 const p=(h-5.5)/14,mo=((h+24-19)%24)/11;const orb=(t,c1,c2,r)=>{const x=cv.width*(.08+t*.84),y=hz*.92-Math.sin(t*3.14)*Math.min(hz*.75,V.px*15);let q=g.createRadialGradient(x,y,0,x,y,r*4);q.addColorStop(0,c2);q.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=q;g.fillRect(x-r*4,y-r*4,r*8,r*8);g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c1;g.fill()};
 if(p>0&&p<1)orb(p,'#fff3c4','rgba(255,226,150,.55)',26*d);if(mo>0&&mo<1)orb(mo,'#eef0ff','rgba(190,200,255,.3)',19*d);
 for(let i=0;i<7;i++){const c=clouds[i%4],w=(170+A.hs(i,2)*150)*d,x=((A.hs(i,7)*1.5+T*.0016*(1+A.hs(i,1))-V.cam.x*.004)%1.5+1.5)%1.5*cv.width-w,y=hz*(.08+A.hs(i,4)*.5);g.globalAlpha=(.8-.55*night)*(h>17&&h<20?.7:1);g.drawImage(c,x,y,w,w*.36)}g.globalAlpha=1;
 const z=Math.max(.6,Math.min(1.5,V.cam.z/44))*d;for(const[im,f,o,a]of[[bg.h,.25,-7.6,.75],[bg.h2,.5,-4.4,1]]){const w=1500*z,hh=310*z,off=((V.cam.x*f*V.px*.6)%w+w)%w;g.globalAlpha=a;for(let x=-off;x<cv.width;x+=w)g.drawImage(im,x,hz+o*V.px*.75,w+1,hh);g.globalAlpha=1}
 // 遠山的天光霧
 const q=g.createLinearGradient(0,hz-V.px*7,0,hz);const b=lerpK(skyB,h);q.addColorStop(0,`rgba(${b.map(Math.round).join()},0)`);q.addColorStop(1,`rgba(${b.map(Math.round).join()},.55)`);g.fillStyle=q;g.fillRect(0,hz-V.px*7,cv.width,V.px*7);g.fillStyle=`rgba(${b.map(Math.round).join()},1)`;g.globalAlpha=.55;g.fillRect(0,hz,cv.width,V.px*9);g.globalAlpha=1}
// ── 粒子 ──
V.puff=(x,y,n,col,o)=>{if(V.parts.length>420)return;o=o||{};for(let i=0;i<n;i++)V.parts.push({x:x+(Math.random()-.5)*(o.w||.7),y:y+(Math.random()-.5)*(o.h||.5),vx:(Math.random()-.5)*(o.v||2.4),vy:-Math.random()*(o.u||1.6),g:o.g==null?3:o.g,t:0,l:(o.l||.6)*(.6+Math.random()*.7),s:(o.s||.1)*(.6+Math.random()*.8),c:Array.isArray(col)?col[i%col.length]:col,k:o.k||0})};
V.text=(x,y,s,col,big)=>{if(typeof s==='number'){const o=V.texts.find(t=>t.num&&t.c===col&&t.t<.35&&Math.abs(t.x-x)<1.1&&Math.abs(t.y-y)<1.1);if(o){o.s+=s;return}}if(V.texts.length<40)V.texts.push({x:x+(typeof s==='number'?(Math.random()-.5)*1.5:0),y:y-(typeof s==='number'?Math.random()*.7:0),s,c:col,t:0,l:big?2.2:1.3,b:big,num:typeof s==='number'})};
const DC=['#c98','#a56b41','#a7a2ad','#c4754e','#efb536','#58c9c6','#555'];
V.fx=f=>{switch(f.k){case'chip':V.puff(f.x,f.y,2,DC[f.t],{v:3});break;case'dig':V.puff(f.x,f.y,9,[DC[f.t],'#6b4632'],{v:3.6,s:.13});break;case'knock':V.puff(f.x,f.y,2,'#e3c08a',{v:2.4,s:.07});break;case'puff':V.puff(f.x,f.y,f.n,['#f3e6d0','#d8c4ae'],{g:-.5,s:.22,l:.8});break;
 case'built':V.puff(f.x,f.y,22,['#ffe9a0','#f1c75a','#fff'],{w:f.w,v:3,u:3,s:.1,l:1});break;case'coin':for(let i=0;i<Math.min(3,1+f.n/20);i++)V.parts.push({x:f.x+.5+(Math.random()-.5)*.4,y:f.y,vx:(Math.random()-.5)*1.2,vy:-2.6-Math.random(),g:5,t:0,l:.8,s:.14,c:'#f4c64a',k:1});break;
 case'hit':V.puff(f.x,f.y,5,['#fff','#ffd85a'],{v:5,s:.09,l:.3});V.text(f.x,f.y-1.35,f.n,'#ffe08a');break;case'hurt':V.puff(f.x,f.y,4,['#ff8a6a'],{v:4,s:.09,l:.3});V.text(f.x,f.y-1.35,f.n,'#ff8a70');break;case'text':if(!f.m||V.cam.z>38)V.text(f.x,f.y,f.s,f.bad?'#ff9a80':'#fff2cc');break;case'bolt':V.bolts=V.bolts||[];V.bolts.push({...f,t:0});break;case'tier':V.shake=.5;treeT=0;break;case'raid':V.shake=.4;break;case'room':V.look(f.x,f.y);V.puff(f.x,f.y,24,['#ffe9a0','#fff'],{w:4,h:2,v:2,l:1.4});break}};
// ── 主繪製 ──
const F8=(sp)=>Math.floor(T*sp)%8;
const OF=new Map();V.off=i=>OF.get(i);function off(o,x,y,dt){let q=OF.get(o.id);if(!q){if(OF.size>400)OF.clear();q=[x,y];OF.set(o.id,q)}const k=Math.min(1,dt*(o.mv==='climb'?18:7));q[0]+=(x-q[0])*k;q[1]+=(y-q[1])*k;return q}
function actor(c,job,sp,pose,fr,sc,flip,q){const k=A.creature(sp,c.look||c.id,job,pose,fr,sc),u=V.px/64,x=sx(c.x+.5+q[0]),y=sy(c.y+1+q[1])-4*u,b=k.big;g.save();g.translate(x,y);if(flip)g.scale(-1,1);if(c.hit>0)g.filter='brightness(1.8)';g.drawImage(k,-56*b*u,-92*b*u,k.S*u,k.S*u);g.restore()}
V.draw=dt=>{
 T+=dt;tick++;const c=V.cam;if(V.fly){const f=V.fly,k=1-Math.exp(-dt*6);c.x+=(f.x-c.x)*k;c.y+=(f.y-c.y)*k;c.z+=(f.z-c.z)*k;if(Math.abs(f.x-c.x)+Math.abs(f.y-c.y)<.05)V.fly=null}if(V.follow){const p=S.ci[V.follow];if(p){c.x+=(p.x+.5-c.x)*Math.min(1,dt*4);c.y+=(p.y-c.y)*Math.min(1,dt*4)}else V.follow=0}
 V.clamp();V.px=c.z*V.dpr;const px=V.px,u=px/64,sc=px>42?1:.5;budget=2;
 const ox=c.x,oy=c.y;if(V.shake>0){V.shake-=dt;c.x+=Math.sin(T*70)*.06*V.shake*2;c.y+=Math.cos(T*61)*.05*V.shake*2}
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';lightMap();sky();
 const x0=Math.max(0,Math.floor((0-cv.width/2)/px+c.x)-1),x1=Math.min(W-1,Math.ceil((cv.width/2)/px+c.x)+1),y0=Math.floor((0-cv.height/2)/px+c.y)-1,y1=Math.min(H-1,Math.ceil(cv.height/2/px+c.y)+1);V.view=[x0,y0,x1,y1];
 // 巨樹與地面樹
 if(y0<21){if(treeT!==S.tier){treeT=S.tier;treeImg=A.bigTree(S.tier,V.w<700?.5:.75)}const t=treeImg,cx=W>>1;g.save();g.translate(sx(cx+.5),sy(S.surf[cx]+.2));g.transform(1,0,Math.sin(T*.5)*.004,1,0,0);g.drawImage(t,-t.w/2*px,-(t.h-2)*px,t.w*px,t.h*px);g.restore();
  for(let x=x0;x<=x1;x++)if(S.tree[x]){const k=trees[S.tree[x]-1],z=.85+A.hs(x,5)*.4;g.save();g.translate(sx(x+.5),sy(S.surf[x])+3*u);g.transform(A.hs(x,2)<.5?-1:1,0,Math.sin(T*.8+x)*.012,1,0,0);g.drawImage(k,-96*u*z,-250*u*z,192*u*z,256*u*z);g.restore()}}
 // 地層
 const cy0=Math.max(0,Math.floor(y0/CN)),cy1=Math.floor(y1/CN),cx0=Math.floor(x0/CN),cx1=Math.floor(x1/CN),cs=CN*px;
 for(let j=cy0;j<=cy1;j++)for(let i=cx0;i<=cx1;i++){if((j+1)*CN<14)continue;const k=chunk(i,j,sc),X=Math.floor(sx(i*CN)),Y=Math.floor(sy(j*CN));g.drawImage(k,X,Y,Math.ceil(sx(i*CN+CN))-X,Math.ceil(sy(j*CN+CN))-Y)}
 if(y1>=H-1){g.fillStyle='#1c141f';g.fillRect(0,sy(H)-1,cv.width,cv.height)}
 // 地層快取上限約 50MB：先丟最久沒看到的，畫面上的不動
 if(tick%30===0){let m=0;for(const o of chunks.values())m+=o.c.width*o.c.height;if(m>13e6){for(const[k,o]of[...chunks].sort((a,b)=>a[1].t-b[1].t)){if(m<=11e6||tick-o.t<20)break;m-=o.c.width*o.c.height;chunks.delete(k)}}}
 // 地下湖
 for(const r of S.rooms)if(r.open&&r.x<x1&&r.x+r.w>x0&&r.y<y1&&r.y+r.h>y0){const X=sx(r.x+.05),Y=sy(r.y+r.h-.42),w=(r.w-.1)*px;if(r.k==='lake'){const Z=sy(r.y+r.h)-3*u,Yt=Y-px*.35;const gr=g.createLinearGradient(0,Yt,0,Z);gr.addColorStop(0,'rgba(120,225,225,.85)');gr.addColorStop(1,'rgba(30,84,120,.95)');g.save();g.translate(0,-px*.35);g.fillStyle=gr;g.beginPath();g.moveTo(X,Y);for(let i=0;i<=20;i++)g.lineTo(X+w*i/20,Y+Math.sin(T*1.6+i*.8)*px*.03);g.lineTo(X+w,Z+px*.35-14*u);g.quadraticCurveTo(X+w,Z+px*.35,X+w-14*u,Z+px*.35);g.lineTo(X+14*u,Z+px*.35);g.quadraticCurveTo(X,Z+px*.35,X,Z+px*.35-14*u);g.closePath();g.fill();g.strokeStyle='rgba(220,255,250,.45)';g.lineWidth=2*u+1;for(let i=0;i<5;i++){const a=X+w*(.12+i*.18)+Math.sin(T+i)*4*u,b=Y+(16+(i%3)*11)*u;g.beginPath();g.moveTo(a,b);g.lineTo(a+22*u,b);g.stroke()}for(let i=0;i<2;i++){const d=i?-1:1,a=X+w*(.5+.32*Math.sin(T*.35+i*2.4)),b=Y+(24+i*12)*u,dr=Math.cos(T*.35+i*2.4)>0?1:-1;g.fillStyle=i?'#ffd27a':'#ff9c7a';g.beginPath();g.ellipse(a,b,9*u,5*u,0,0,7);g.moveTo(a-7*u*dr,b);g.lineTo(a-16*u*dr,b-5*u);g.lineTo(a-16*u*dr,b+5*u);g.fill()}for(let i=0;i<3;i++){const a=X+w*(.2+i*.3);g.fillStyle='#6fae5a';g.strokeStyle=A.INK;g.lineWidth=2*u;g.beginPath();g.ellipse(a,Y+2*u,13*u,4*u,0,.5,6.1);g.fill();g.stroke()}g.strokeStyle='#c8fff4';g.lineWidth=2*V.dpr;g.beginPath();for(let i=0;i<=20;i++)g.lineTo(X+w*i/20,Y+Math.sin(T*1.6+i*.8)*px*.03);g.stroke();g.restore()}
  else if(r.k!=='shrine'){const k=A.room(r.k);g.drawImage(k,sx(r.x+r.w/2)-128*u,sy(r.y+r.h)-3*u-110*u,256*u,128*u)}
  else{for(const d of[-1,1]){const m=sx(r.x+r.w/2)+d*76*u,b=sy(r.y+r.h)-3*u;g.fillStyle='#7f8798';g.strokeStyle=A.INK;g.lineWidth=3*u;g.beginPath();g.roundRect(m-11*u,b-112*u,22*u,112*u,3*u);g.fill();g.stroke();g.beginPath();g.roundRect(m-17*u,b-122*u,34*u,13*u,3*u);g.fill();g.stroke();g.fillStyle='#ffd27a';g.beginPath();g.ellipse(m-d*30*u,b-12*u,4*u,(7+Math.sin(T*8+d))*u,0,0,7);g.fill();g.fillStyle='#f3e6c8';g.beginPath();g.roundRect(m-d*30*u-4*u,b-8*u,8*u,8*u,1);g.fill()}const m=sx(r.x+r.w/2),b=sy(r.y+r.h)-3*u;g.fillStyle='#8f97a8';g.strokeStyle=A.INK;g.lineWidth=3*u;g.beginPath();g.roundRect(m-40*u,b-24*u,80*u,24*u,4*u);g.fill();g.stroke();g.beginPath();g.roundRect(m-24*u,b-92*u,48*u,70*u,[22*u,22*u,3*u,3*u]);g.fill();g.stroke();g.fillStyle='#7af0d8';g.beginPath();g.arc(m,b-62*u,9*u,0,7);g.fill()}}
 for(const r of S.rooms)if(r.open&&r.x<x1&&r.x+r.w>x0&&r.y<y1&&r.y+r.h>y0)g.drawImage(A.ceil(r),sx(r.x),sy(r.y),r.w*px,r.h*px);
 // 命令標記
 g.lineWidth=2*V.dpr;for(let y=Math.max(0,y0);y<=y1;y++)for(let x=x0;x<=x1;x++){const o=S.ord[y*W+x];if(!o)continue;const X=sx(x),Y=sy(y),q=.5+.2*Math.sin(T*3+x+y),nf=S.oFar&&S.oFar[y*W+x];g.fillStyle=nf?'rgba(220,110,90,.34)':o<3?`rgba(255,196,84,${.3+q*.2})`:o===5?'rgba(190,130,80,.4)':'rgba(140,220,230,.28)';g.beginPath();g.roundRect(X+px*.08,Y+px*.08,px*.84,px*.84,px*.14);g.fill();g.strokeStyle=nf?'#f0907a':o<3?'rgba(255,238,180,1)':'rgba(190,245,250,.75)';g.stroke();if(px>16){const k=ic(o===1?'dig':o===2||o===3?'ladder':o===4?'plat':'fill');g.globalAlpha=.9;g.drawImage(k,X+px*.24,Y+px*.24,px*.52,px*.52);g.globalAlpha=1}}
 // 建築
 const vis=[];for(const b of S.bs)if(b.x<x1+2&&b.x+b.w>x0-1&&b.y<y1+2&&b.y+b.h>y0-1)vis.push(b);vis.sort((a,b)=>b.y-a.y);
 for(const b of vis){const k=A.building(b,b.y+b.h-1<S.surf[b.x],sc),X=sx(b.x-1),Y=sy(b.y-1),w=(b.w+2)*px,h=(b.h+2)*px;if(b.done){g.drawImage(k,X,Y,w,h);if(b.hp<b.mhp)bar(sx(b.x+b.w/2),sy(b.y)-6*V.dpr,b.hp/b.mhp,'#8fd06a',px)}
  else{g.globalAlpha=.3;g.drawImage(k,X,Y,w,h);g.globalAlpha=1;const p=b.prog;if(p>0){const f=1-(p*(b.h+.9)+.12)/(b.h+2);g.drawImage(k,0,k.height*Math.max(0,f),k.width,k.height*(1-Math.max(0,f)),X,Y+h*Math.max(0,f),w,h*(1-Math.max(0,f)))}
   g.fillStyle='rgba(255,214,130,.13)';g.fillRect(sx(b.x),sy(b.y),b.w*px,b.h*px);for(const[lc0,lw0]of[['#36221f',9*u+1],['#ffd98c',4.5*u+.6]]){g.strokeStyle=lc0;g.lineWidth=lw0;g.beginPath();for(let i=0;i<=b.w;i++){g.moveTo(sx(b.x+i),sy(b.y+b.h));g.lineTo(sx(b.x+i),sy(b.y+.1))}for(let i=0;i<b.h;i++){g.moveTo(sx(b.x),sy(b.y+i+.4));g.lineTo(sx(b.x+b.w),sy(b.y+i+.4))}g.stroke()}if(p>0)bar(sx(b.x+b.w/2),sy(b.y)-4*V.dpr,p,'#f4c64a',px)}}
 // 人物
 const as=px>84?2:px>42?1:.6,E=(o,f)=>{if(o.x>x0-2&&o.x<x1+2&&o.y>y0-2&&o.y<y1+2)f()};
 const pose=(o,m)=>({walk:'walk',climb:'climb',fall:'cheer',hop:'cheer',work:'work',serve:'work',dig:'work',build:'work',fight:'fight',sleep:'sleep',eat:'eat',bathe:'bath',cheer:'cheer',loot:'work'}[m]||'idle');
 if(S.van){const v=S.van;E(v,()=>{const k=A.wagon(v.path.length?F8(10):0,1);g.save();g.translate(sx(v.x+.5),sy(v.y+1)-2*u);if(v.dir<0)g.scale(-1,1);g.drawImage(k,-96*u,-112*u,220*u,130*u);g.restore()})}
 const us={},hm={},sf={};for(const o of S.cs){if(o.home)(hm[o.home]=hm[o.home]||[]).push(o.id);if(o.job)(sf[o.job]=sf[o.job]||[]).push(o.id);if(o.act&&o.act.k==='use'&&o.act.on)(us[o.act.b]=us[o.act.b]||[]).push(o.id)}
 const at=(b,l,i)=>{const p=l&&l[i%l.length];return p&&[b.x+p[0]/64-.5,b.y+b.h-1-p[1]/64]};
 const dep=o=>{let v=lane(o);if(o.act&&o.act.k==='use'&&o.act.on&&!o.path.length){const b=S.bi[o.act.b],l=b&&A.spots[b.k],p=l&&l[us[b.id].indexOf(o.id)%l.length];v+=p&&p[1]>9?1:2}else if(o.act&&o.act.k==='work'&&!o.path.length)v+=3;return v}; // 後排的人先畫
 const lane=o=>((o.id*.618)%1-.5);const room=(o,l)=>{const x=Math.round(o.x)+(l<0?-1:1),y=Math.round(o.y);return S.stand(x,y)}; // 旁邊是土或懸崖就別往那邊偏
 // 梯子同側的人顯示時至少隔半格，不疊在一起(只動畫面)
 const cy=new Map(),cg={},onL=o=>o.mv==='climb'||((o.mv==='hop'||o.mv==='fall')&&S.lad[Math.round(o.y)*W+Math.round(o.x)]===1);for(const o of S.cs)if(onL(o)){const k=Math.round(o.x)*2+(o.up?1:0);(cg[k]=cg[k]||[]).push(o)}
 for(const k in cg){const l=cg[k].sort((a,b)=>a.y-b.y||a.id-b.id),p=l.map(o=>o.y);for(let r=0;r<14;r++)for(let i=1;i<p.length;i++){const e=.66-(p[i]-p[i-1]);if(e>0){p[i]+=e/2;p[i-1]-=e/2}}const x=Math.round(l[0].x);// 超出梯子兩端就整串往回推
  let hi=Math.max(...l.map(o=>o.y)),lo=Math.min(...l.map(o=>o.y));while(S.pass(x,Math.floor(hi+.98)+0)&&hi<p[p.length-1]&&S.pass(x,Math.floor(hi+1.05)))hi+=.05;while(lo>p[0]&&S.pass(x,Math.floor(lo-.05)))lo-=.05;
  if(p[p.length-1]>hi){p[p.length-1]=hi;for(let i=p.length-2;i>=0;i--)p[i]=Math.min(p[i],p[i+1]-.6)}if(p[0]<lo)p[0]=lo;for(let i=1;i<p.length;i++)p[i]=Math.max(p[i],p[i-1]+.4);
  l.forEach((o,i)=>cy.set(o.id,p[i]-o.y))}
 const slot=o=>{const b=o.act&&!o.path.length&&o.act.b&&S.bi[o.act.b];if(!b)return null;if(o.act.k==='use'&&o.act.on)return at(b,A.spots[b.k],us[b.id].indexOf(o.id));if(o.act.k==='sleep'&&o.mv==='sleep')return at(b,A.spots[b.k],Math.max(0,(hm[b.id]||[]).indexOf(o.id)));if(o.act.k==='work')return at(b,A.staff[b.k],Math.max(0,(sf[b.id]||[]).indexOf(o.id)));return null};
 // 停著的人若會站到別人身上，就往旁邊挪到空位(只動畫面)
 const oc=[],mv2=new Map();for(const o of S.cs){const t=slot(o);if(t)oc.push(t)}
 for(const o of S.cs)if(!cy.has(o.id)&&(!o.path.length||o.mv==='stand')&&o.mv!=='dig'&&o.mv!=='build'&&o.mv!=='fight'&&!slot(o)){const x0=o.x+lane(o)*(room(o,lane(o))?.62:.1),y=o.y+lane(o)*.05;let bx=x0;for(let i=0;i<19;i++){const d=(i+1>>1)*.18*(i%2?1:-1)*(o.id%2?1:-1),x=x0+d,X=Math.round(x),Y=Math.round(o.y);if(i&&(!S.stand(X,Y)||S.lad[Y*W+X]))continue;if(!oc.some(p=>Math.abs(p[0]-x)<.5&&Math.abs(p[1]-y)<.7)){bx=x;break}}mv2.set(o.id,[bx,y]);oc.push([bx,y])}
 for(const o of S.cs.slice().sort((a,b)=>dep(a)-dep(b)))E(o,()=>{let t=null,face=o.dir;const ab=o.act&&!o.path.length&&o.act.b&&S.bi[o.act.b];t=slot(o);if(t&&o.mv==='sleep')face=-1;if(!t&&mv2.has(o.id))t=mv2.get(o.id);const q=t?off(o,t[0]-o.x,t[1]-o.y,dt):off(o,cy.has(o.id)?(o.up?-.2:.2):lane(o)*(o.mv==='dig'?.15:room(o,lane(o))?.62:.1),cy.has(o.id)?cy.get(o.id):lane(o)*.05,dt);
  if(ab&&ab.k==='theatre'&&o.mv==='serve')o.pz=1;else o.pz=0;const j=o.job&&S.bi[o.job]?S.bi[o.job].k:'';let m=o.mv;const p=o.pz?(Math.floor(T/3+o.id)%2?'cheer':'idle'):(o.carry||o.leaving)&&m==='walk'?'carry':pose(o,m),fr=(F8(m==='walk'?12:m==='climb'?9:m==='serve'?4:m==='idle'||m==='sleep'?2.4:9)+o.id)%8;actor(o,o.lord?'lord':(m==='dig'?'mine':m==='build'?'smith':j),o.sp,p,fr,as,face<0,q);
  if((m==='dig'||m==='build')&&o.pr>0&&px>30)bar(sx(o.x+.5+q[0]),sy(o.y-.5+q[1]),o.pr,'#f4c64a',px*.7);if(o.hp<o.mhp*.9)bar(sx(o.x+.5+q[0]),sy(o.y-.5+q[1])-(o.pr>0&&(m==='dig'||m==='build')?9*V.dpr:0),o.hp/o.mhp,o.lord?'#8fd06a':'#e8745a',px*.8);
  if(m==='sleep'&&Math.random()<dt*.5)V.parts.push({x:o.x+.2+q[0],y:o.y+.4+q[1],vx:.15,vy:-.5,g:0,t:0,l:1.6,s:.2,c:'#cfd8ff',k:2});if(m==='bathe'&&Math.random()<dt*3)V.puff(o.x+.5+q[0],o.y-.1+q[1],1,'rgba(235,250,250,.5)',{g:-.15,u:.45,h:.2,s:.11,l:.8,v:.3});if(V.sel&&V.sel.c===o.id)ring(o)});
 for(const e of S.es.slice().sort((a,b)=>lane(a)-lane(b)))E(e,()=>{const q=off(e,lane(e)*(e.kind==='boss'?.3:room(e,lane(e))?1.5:.1),lane(e)*.14,dt);if(e.kind==='beetle'){const k=A.beetle(e.mv==='walk'?F8(10):0,1);g.save();g.translate(sx(e.x+.5+q[0]),sy(e.y+1+q[1])-2*u);if(e.dir<0)g.scale(-1,1);g.drawImage(k,-56*u,-92*u,112*u,112*u);g.restore()}else actor(e,e.kind==='boss'?'boss':'raid',e.kind,pose(e,e.mv),(F8(10)+e.id)%8,as,e.dir<0,q);if(e.hp<e.mhp)bar(sx(e.x+.5+q[0]),sy(e.y+q[1]-(e.kind==='boss'?1.35:e.kind==='beetle'?.1:.45)),e.hp/e.mhp,'#e8584a',px)});
 // 弩箭
 if(V.bolts){V.bolts=V.bolts.filter(b=>(b.t+=dt*7)<1);g.strokeStyle='#f6e6b8';g.lineWidth=3*u+1;for(const b of V.bolts){const p=b.t,q=Math.max(0,p-.18);g.beginPath();g.moveTo(sx(b.x+(b.X-b.x)*q),sy(b.y+(b.Y-b.y)*q));g.lineTo(sx(b.x+(b.X-b.x)*p),sy(b.y+(b.Y-b.y)*p));g.stroke()}}
 // 煙、落葉
 for(const b of vis)if(b.done&&b.n&&b.y+b.h-1<S.surf[b.x]&&['bakery','smith','kitchen','brewery','bath'].includes(b.k)&&Math.random()<dt*2)V.puff(b.x+.7,b.y-.9,1,['#e8e2e0','#cfc6cc'],{g:-.7,u:.8,v:.4,s:.24,l:2});
 if(Math.random()<dt*1.6&&y0<16)V.parts.push({x:W/2+(Math.random()-.5)*22,y:6+Math.random()*4,vx:.5,vy:.5,g:.1,t:0,l:9,s:.13,c:S.tier>4?'#f0d860':'#9cc557',k:3});
 drawParts(dt,true);
 // 光照(乘法)
 const lw=lc.width,lh=lc.height,k=lw/cv.width;lg.globalCompositeOperation='source-over';lg.fillStyle=css(V.sunC);lg.fillRect(0,0,lw,lh);lg.imageSmoothingEnabled=true;lg.drawImage(li,sx(0)*k,sy(0)*k,W*px*k,H*px*k);if(sy(H)*k<lh){lg.fillStyle='#181420';lg.fillRect(0,sy(H)*k-1,lw,lh)}
 lg.globalCompositeOperation='lighter';const L=(x,y,r,a,im)=>{const q=r*px*k;const X=sx(x)*k,Y=sy(y)*k;if(X+q<0||Y+q<0||X-q>lw||Y-q>lh)return;lg.globalAlpha=a;lg.drawImage(im||spot,X-q,Y-q,q*2,q*2)};
 const night=1-Math.min(1,(V.sunC[1]-132)/100);
 for(const b of S.bs)if(b.done){const ot=b.y+b.h-1<S.surf[b.x],f=(ot?.25+.6*night:.8)*(.95+.05*Math.sin(T*7+b.id*3));for(const q of A.lights[b.k])L(b.x+q[0],b.y+q[1],q[2]*1.15,f,b.k==='heart'?cold:spot)}
 for(const o of S.cs)if(o.lord||o.mv==='dig')L(o.x+.5,o.y+.3,o.lord?3.2:2.4,.5);for(const r of S.rooms)if(r.open&&r.k!=='lair')L(r.x+r.w/2,r.y+r.h/2,4,.6,r.k==='vault'?spot:cold);if(night>.1&&y0<20)for(let i=0;i<8;i++)L(W/2+(A.hs(i,41)-.5)*17,S.surf[W>>1]-8-A.hs(i,42)*2,4,.5*night);
 lg.globalAlpha=1;g.globalCompositeOperation='multiply';g.drawImage(lc,0,0,cv.width,cv.height);g.globalCompositeOperation='source-over';
 // 礦脈閃光、螢火蟲
 g.globalCompositeOperation='lighter';for(let i=0;i<14;i++){const n=Math.floor(T*.8+i*.37),x=x0+Math.floor(A.hs(n,i*7)*(x1-x0+1)),y=y0+Math.floor(A.hs(i*5,n)*(y1-y0+1));if(y<0||y>=H||x<0||x>=W)continue;const q=y*W+x,t=S.t[q];if(t<3||t>5||fog[q]>7)continue;star(sx(x+.3+A.hs(n,3)*.4),sy(y+.3+A.hs(n,5)*.4),px*.24*Math.sin(((T*.8+i*.37)%1)*3.14),['#ffb48a','#ffe680','#a0fff0'][t-3])}
 if(night>.5&&y0<19)for(let i=0;i<26;i++){const x=(A.hs(i,3)*W+Math.sin(T*.4+i)*1.4),X=Math.max(0,Math.min(W-1,Math.floor(x))),y=S.surf[X]-.6-A.hs(i,6)*3+Math.sin(T*.9+i*2)*.4,a=Math.max(0,Math.sin(T*1.3+i*4));if(a>.05){g.globalAlpha=a*.9;g.fillStyle='#e8ff9a';g.beginPath();g.arc(sx(x),sy(y),px*.045+1,0,7);g.fill();g.globalAlpha=a*.22;g.beginPath();g.arc(sx(x),sy(y),px*.16,0,7);g.fill()}}g.globalAlpha=1;g.globalCompositeOperation='source-over';
 drawParts(dt,false);
 // 建築狀態泡泡
 for(const b of vis)if(b.done&&px>20){const d=D.B[b.k];let t='';if(b.sealed)t='路不通';else if(d.job&&b.want&&!b.n)t='缺人';else if(b.stop)t=b.stop;else if(d.svc&&d.svc.use&&!d.svc.use.some(q=>S.sell(q)))t='缺貨';if(t)bubble(sx(b.x+b.w/2),sy(b.y-(b.y+b.h-1<S.surf[b.x]?(b.k==='market'?.75:.8):-.12)),t,'#f3dcae')}else if(!b.done&&b.far>3&&px>14)bubble(sx(b.x+b.w/2),sy(b.y+b.h/2),'走不到','#f6c0a8');else if(!b.done&&!b.paid&&b.lack&&px>20)bubble(sx(b.x+b.w/2),sy(b.y+b.h/2),'缺'+D.goods[b.lack].n,'#f6c0a8');
 if(V.sel&&V.sel.b){const b=S.bi[V.sel.b];if(b){g.strokeStyle='#ffe9a0';g.lineWidth=3*V.dpr;g.setLineDash([8*V.dpr,6*V.dpr]);g.lineDashOffset=-T*14;g.beginPath();g.roundRect(sx(b.x)-3,sy(b.y)-3,b.w*px+6,b.h*px+6,6*V.dpr);g.stroke();g.setLineDash([])}}
 // 放置預覽
 const Hn=V.hint;if(Hn&&V.ghost&&Hn.k===V.ghost.k&&(Hn.x!==V.ghost.x||Hn.y!==V.ghost.y)){const d=D.B[Hn.k];g.save();g.setLineDash([9*V.dpr,6*V.dpr]);g.lineDashOffset=-performance.now()/50;g.strokeStyle='#fff0b8';g.lineWidth=3*V.dpr;g.beginPath();g.roundRect(sx(Hn.x),sy(Hn.y),d.w*px,d.h*px,6*V.dpr);g.fillStyle='rgba(255,236,160,.16)';g.fill();g.stroke();g.restore();bubble(sx(Hn.x+d.w/2),sy(Hn.y+d.h/2),'建議蓋這裡','#f3dcae')}
 const G=V.ghost;if(G){const d=D.B[G.k],bad=G.err,k=A.building({k:G.k,w:d.w,h:d.h,id:1},G.y+d.h-1<S.surf[Math.max(0,Math.min(W-1,G.x))],sc);g.globalAlpha=.78;g.drawImage(k,sx(G.x-1),sy(G.y-1),(d.w+2)*px,(d.h+2)*px);g.globalAlpha=1;g.fillStyle=bad?'rgba(220,70,50,.34)':G.warn?'rgba(240,180,60,.3)':'rgba(140,220,120,.22)';g.strokeStyle=bad?'#ff8a70':G.warn?'#ffc850':'#b8f09a';g.lineWidth=3*V.dpr;g.beginPath();g.roundRect(sx(G.x),sy(G.y),d.w*px,d.h*px,6*V.dpr);g.fill();g.stroke();if(bad||G.warn)bubble(sx(G.x+d.w/2),sy(G.y)-8*V.dpr,bad||'走不進去，要先挖通道接到這裡','#f6c0a8');if(d.w&&G.k==='tower'){g.strokeStyle='rgba(255,240,180,.5)';g.beginPath();g.arc(sx(G.x+1),sy(G.y+.3),9.5*px,0,7);g.stroke()}}
 if(V.sketch){const q=V.sketch;g.fillStyle=q.bad?'rgba(230,90,70,.3)':'rgba(255,226,140,.3)';g.strokeStyle=q.bad?'#ff9a80':'#ffe9a0';g.lineWidth=2.5*V.dpr;const X=sx(Math.min(q.a[0],q.b[0])),Y=sy(Math.min(q.a[1],q.b[1])),w=(Math.abs(q.a[0]-q.b[0])+1)*px,h=(Math.abs(q.a[1]-q.b[1])+1)*px;g.beginPath();g.roundRect(X,Y,w,h,5*V.dpr);g.fill();g.stroke();const n=(Math.abs(q.a[0]-q.b[0])+1)*(Math.abs(q.a[1]-q.b[1])+1);if(n>1)bubble(X+w/2,Y-4*V.dpr,n+' 格','#f3dcae')}
 // 浮字
 g.textAlign='center';g.textBaseline='middle';V.texts=V.texts.filter(t=>(t.t+=dt)<t.l);for(const t of V.texts){const p=t.t/t.l;g.globalAlpha=Math.min(1,(1-p)*2.4);const z=Math.max(14,Math.min(21,px/V.dpr*.36))*V.dpr;g.font=`${z}px kai,sans-serif`;g.lineWidth=z*.28;g.strokeStyle='#36221f';g.lineJoin='round';const X=sx(t.x),Y=sy(t.y)-p*px*.7;g.strokeText(t.s,X,Y);g.fillStyle=t.c;g.fillText(t.s,X,Y)}g.globalAlpha=1;
 if(S.danger){const q=.12+.08*Math.sin(T*4),r=g.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.4,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7);r.addColorStop(0,'rgba(190,40,30,0)');r.addColorStop(1,`rgba(190,40,30,${q*2})`);g.fillStyle=r;g.fillRect(0,0,cv.width,cv.height)}
 c.x=ox;c.y=oy};
const ics={};function ic(k){return ics[k]||(ics[k]=A.icon(k,64))}
function star(x,y,r,c){if(r<=0)return;g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const a=i*.785,q=i%2?r*.22:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()}
function bar(x,y,p,c,w){w=Math.max(16*V.dpr,w*.8);const h=5*V.dpr;g.fillStyle='#36221f';g.beginPath();g.roundRect(x-w/2-1.5*V.dpr,y-h-1.5*V.dpr,w+3*V.dpr,h+3*V.dpr,3*V.dpr);g.fill();g.fillStyle=c;g.beginPath();g.roundRect(x-w/2,y-h,Math.max(2,w*Math.min(1,p)),h,2*V.dpr);g.fill()}
function ring(o){g.strokeStyle='#ffe9a0';g.lineWidth=3*V.dpr;g.beginPath();g.ellipse(sx(o.x+.5),sy(o.y+.95),V.px*.4,V.px*.1,0,0,7);g.stroke()}
function bubble(x,y,t,c){const z=12.5*V.dpr;g.font=`${z}px kai,sans-serif`;const w=g.measureText(t).width+14*V.dpr,h=20*V.dpr;g.fillStyle=c;g.strokeStyle='#36221f';g.lineWidth=2*V.dpr;g.beginPath();g.roundRect(x-w/2,y-h-5*V.dpr,w,h,8*V.dpr);g.fill();g.stroke();g.beginPath();g.moveTo(x-5*V.dpr,y-6*V.dpr);g.lineTo(x,y);g.lineTo(x+5*V.dpr,y-6*V.dpr);g.fill();g.fillStyle='#36221f';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y-h/2-4.5*V.dpr)}
function drawParts(dt,dim){const px=V.px;if(dim)V.parts=V.parts.filter(p=>(p.t+=dt)<p.l);for(const p of V.parts){if((p.k===1||p.k===2)===dim)continue;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const X=sx(p.x),Y=sy(p.y),a=1-p.t/p.l,s=p.s*px;g.globalAlpha=Math.min(1,a*1.8);if(p.k===1){g.fillStyle='#8a5a20';g.beginPath();g.ellipse(X,Y,s*Math.abs(Math.cos(p.t*9))+1.5*V.dpr,s+1.5*V.dpr,0,0,7);g.fill();g.fillStyle='#f4c64a';g.beginPath();g.ellipse(X,Y,s*Math.abs(Math.cos(p.t*9))+.3,s,0,0,7);g.fill()}
 else if(p.k===2){g.fillStyle=p.c;g.font=`${Math.max(10,px*.28*(1.3-a*.5))}px kai,sans-serif`;g.fillText('z',X,Y)}else if(p.k===3){p.x+=Math.sin(p.t*2+p.l*9)*dt*.8;g.fillStyle=p.c;g.beginPath();g.ellipse(X,Y,s,s*.45,p.t*2,0,7);g.fill()}else{g.fillStyle=p.c;g.beginPath();g.arc(X,Y,s*(p.g<0?1.4-a*.6:a*.6+.4),0,7);g.fill()}}g.globalAlpha=1}
V.stats=()=>({chunks:chunks.size,parts:V.parts.length});R.V=V;
})(window);
