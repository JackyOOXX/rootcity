// 根下城：純邏輯模擬，不碰畫面，node 可直接跑。
(function(R){
const D=R.D||require('./data.js');const {W,H,T,DAY}=D;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const Q=new Int32Array(W*H),PV=new Int32Array(W*H),SEEN=new Int32Array(W*H);let stamp=0;
class Sim{
 constructor(seed,data){
  this.fx=[];
  if(data){Object.assign(this,data);for(const k of['t','lad','plat','ord','seen','tree'])this[k]=Uint8Array.from(this[k]);this.claim=new Int32Array(W*H);this.bld=new Int32Array(W*H);
   this.reindex();for(const c of this.cs){if(c.carry)this.put(c.carry[0],c.carry[1]);c.act=null;c.path=[];c.carry=null}for(const e of this.es)e.path=[];this.ver=1;return}
  this.seed=seed>>>0||1;this.r=this.seed;this.time=DAY*7/24;this.ver=1;
  this.t=new Uint8Array(W*H);this.lad=new Uint8Array(W*H);this.plat=new Uint8Array(W*H);this.ord=new Uint8Array(W*H);this.seen=new Uint8Array(W*H);this.tree=new Uint8Array(W);
  this.claim=new Int32Array(W*H);this.bld=new Int32Array(W*H);
  this.surf=[];this.bs=[];this.cs=[];this.es=[];this.van=null;this.nid=1;this.rooms=[];
  this.gold=500;this.stock={};for(const g of D.GK)this.stock[g]=0;Object.assign(this.stock,{wood:60,stone:16,shroom:30});
  this.laws={wage:20,price:100,tax:0,floor:100,relief:0};this.reserve=1;
  this.rule={};for(const g of D.GK)this.rule[g]={sell:0,keep:40,buy:0,want:0};Object.assign(this.rule.wood,{sell:1,keep:70});Object.assign(this.rule.stone,{sell:1,keep:70});Object.assign(this.rule.shroom,{sell:1,keep:60});
  this.dem={};for(const g of D.GK)this.dem[g]=1;
  this.tier=1;this.raidDay=5;this.raidSide=1;this.warned=0;this.today={};this.hist=[];this.news=[];this.won=0;this.grief=0;this.unpaid=0;this.stat={dead:0,left:0,kills:0,came:0,traded:0};
  this.gen();
 }
 save(){const o={};for(const k in this)if(!['fx','claim','bld','bi','ci','wk','wkV','slV','clm','wlk','bk','bkV','oFar','oBad','hold','oc'].includes(k))o[k]=this[k];
  return JSON.stringify(o,(k,v)=>v instanceof Uint8Array?Array.from(v):k==='path'?[]:typeof v==='number'&&!Number.isInteger(v)?+v.toFixed(3):v)}
 static load(s){return new Sim(0,JSON.parse(s))}
 rnd(){let t=this.r+=0x6D2B79F5;this.r>>>=0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
 ri(a,b){return a+Math.floor(this.rnd()*(b-a+1))}
 pick(a){return a[Math.floor(this.rnd()*a.length)]}
 get day(){return Math.floor(this.time/DAY)+1}
 get hour(){return(this.time%DAY)/DAY*24}
 // ── 世界 ──
 gen(){
  const s=this.surf,cx=W>>1,p=this.rnd()*9;
  for(let x=0;x<W;x++){let h=18+Math.sin(x*.11+p)*2.1+Math.sin(x*.27+p*2)*1;const d=Math.abs(x-cx);h=d<9?18:d<16?18+(h-18)*(d-9)/7:h;s[x]=Math.round(h)}
  for(let x=1;x<W;x++)s[x]=clamp(s[x],s[x-1]-1,s[x-1]+1);
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){const i=y*W+x;if(y<s[x])this.t[i]=0;else if(y>=H-2||((x<1||x>=W-1)&&y>s[x]+4))this.t[i]=T.BED;else this.t[i]=y-s[x]>26?T.STONE:T.DIRT}
  const blob=(k,n,y0,y1,r0,r1)=>{for(let a=0;a<n;a++){let x=this.ri(3,W-4),y=this.ri(y0,y1),r=this.ri(r0,r1);for(let j=0;j<r;j++){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<2||X>W-3||Y>H-3||Y<s[X]+3)continue;if(k===T.STONE&&dx&&dy&&this.rnd()<.5)continue;if(k!==T.STONE&&(dx&&dy||this.rnd()<.35))continue;this.t[Y*W+X]=k}x+=this.ri(-1,1);y+=this.rnd()<.4?this.ri(-1,1):0}}};
  blob(T.STONE,34,24,56,3,8);blob(T.IRON,13,29,56,1,3);blob(T.GOLD,8,36,57,1,2);blob(T.CRYS,8,40,57,1,2);
  // 大廳與起始洞室
  const hy=s[cx]+3;for(let y=s[cx];y<hy+3;y++)for(let x=cx-5;x<=cx+5;x++){const i=y*W+x;if(y>=hy)this.t[i]=(x<=cx-5||x>=cx+5)&&y<hy+1?T.DIRT:0;else this.t[i]=T.DIRT}
  for(let x=cx-7;x<=cx+7;x++)this.t[(hy+3)*W+x]=T.DIRT;
  const lx=cx+4;for(let y=s[cx];y<=hy+2;y++){this.t[y*W+lx]=0;this.lad[y*W+lx]=1}
  this.addB('hall',cx-3,hy,1);
  // 地底密室：寶庫、蟲巢、地下湖
  const kinds=['vault','lair','lake','vault','lair','shrine','lake','vault','lair'];
  for(const k of kinds){for(let q=0;q<60;q++){const w=this.ri(4,6),h=3,x=this.ri(4,W-12),y=this.ri(k==='shrine'?46:29,H-7);if(Math.abs(x-cx)<9&&y<36)continue;if(this.rooms.some(r=>x<r.x+r.w+4&&r.x<x+w+4&&y<r.y+6&&r.y<y+6))continue;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.t[(y+j)*W+x+i]=0;for(let i=-1;i<=w;i++){const z=(y+h)*W+x+i;if(!this.t[z])this.t[z]=T.STONE}
    this.rooms.push({k,x,y,w,h,open:0});break}}
  for(let x=2;x<W-2;x++)if(Math.abs(x-cx)>8&&this.rnd()<.36&&!this.tree[x-1])this.tree[x]=1+this.ri(0,2);
  this.flood();
  const L=this.addC('mole',cx-1,hy+2);L.lord=1;L.name='城主';L.hp=L.mhp=160;
  for(const k of['mole','rabbit','rabbit','hog','otter'])this.addC(k,cx-3+this.ri(0,5),hy+2);
  this.say('巨樹底下，你帶著五個夥伴住了下來。','good');
 }
 flood(){ // 看得見的範圍(與地面連通的空間)
  const q=[];const S=this.seen;for(let x=0;x<W;x++)for(let y=0;y<this.surf[x];y++){const i=y*W+x;if(!S[i]){S[i]=1;q.push(i)}}
  for(let i=0;i<W*H;i++)if(S[i]&&!this.t[i])q.push(i);this.spread(q)}
 spread(q){const S=this.seen;while(q.length){const i=q.pop(),x=i%W,y=i/W|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(!S[j]&&!this.t[j]){S[j]=1;q.push(j)}}}
  for(const r of this.rooms)if(!r.open&&S[r.y*W+r.x]){r.open=1;this.openRoom(r)}}
 openRoom(r){const cx=r.x+r.w/2,cy=r.y+r.h-1;this.fx.push({k:'room',x:cx,y:cy,r:r.k});
  if(r.k==='vault'){const n=this.ri(140,240);this.earn('遺跡',n);this.stock.gold+=3;this.say(`挖到古老的寶庫！獲得 ${n} 枚錢和一些金砂。`,'good',cx,cy)}
  else if(r.k==='lake')this.say('挖通了地下湖。附近的澡堂和蘑菇田會更有效率。','good',cx,cy);
  else if(r.k==='shrine'){this.say('發現祖先的石祠。每位居民都覺得受到庇佑，幸福 +3。','good',cx,cy);this.shrine=1}
  else{const n=1+(r.y>42?2:1);for(let i=0;i<n;i++)this.addE('beetle',r.x+1+i,cy);this.say('挖穿了蟲巢！甲蟲衝出來了。','bad',cx,cy)}}
 lakeNear(b){return this.rooms.some(r=>r.k==='lake'&&r.open&&Math.abs(r.x+r.w/2-b.x-b.w/2)<12&&Math.abs(r.y-b.y)<8)}
 // ── 查詢 ──
 in(x,y){return x>=0&&y>=0&&x<W&&y<H}
 pass(x,y){return x>=0&&y>=0&&x<W&&y<H&&!this.t[y*W+x]}
 floor(x,y){ // (x,y) 這格能不能踩在上面
  if(y>=H)return true;const i=y*W+x;if(this.t[i]||this.plat[i]||this.lad[i])return true;const b=this.bld[i];if(!b)return false;const o=this.bi[b];return o.y===y&&o.done&&o.k!=='spike'&&o.k!=='lamp'&&o.k!=='gate'&&o.k!=='field'}
 stand(x,y){return this.pass(x,y)&&(this.lad[y*W+x]===1||this.floor(x,y+1))}
 reindex(){this.bi={};this.ci={};this.bld.fill(0);for(const b of this.bs){this.bi[b.id]=b;this.mark(b,b.id)}for(const c of this.cs)this.ci[c.id]=c}
 mark(b,v){for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++)this.bld[(b.y+j)*W+b.x+i]=v}
 // 走路規則：平走、上一格、爬梯、往下跳
 near(i,f){const x=i%W,y=i/W|0;
  if(this.lad[i]&&y>0&&this.pass(x,y-1)&&this.stand(x,y-1))f(i-W);
  if(y<H-1&&this.lad[i+W]&&this.pass(x,y+1))f(i+W);
  for(let d=-1;d<=1;d+=2){const X=x+d;if(X<0||X>=W)continue;
   if(this.pass(X,y)){if(this.stand(X,y))f(i+d);else for(let Y=y+1;Y<y+7&&Y<H;Y++){if(!this.pass(X,Y))break;if(this.stand(X,Y)){f(Y*W+X);break}}}
   if(y>0&&this.pass(x,y-1)&&this.pass(X,y-1)&&this.stand(X,y-1)&&!this.pass(X,y))f(i-W+d)}}
 bfs(sx,sy,goal,max,wall){ // wall：受困時可攀土壁
  const s0=sy*W+sx;stamp++;let h=0,n=0;Q[n++]=s0;SEEN[s0]=stamp;PV[s0]=-1;max=max||W*H;
  while(h<n&&h<max){const i=Q[h++];if(goal(i)){const p=[];let k=i;while(k!==s0){p.push(k);k=PV[k]}p.reverse();return p}
   const add=j=>{if(SEEN[j]!==stamp){SEEN[j]=stamp;PV[j]=i;Q[n++]=j}};this.near(i,add);
   if(wall){const x=i%W,y=i/W|0,w=(a,b)=>a>=0&&a<W&&this.t[b*W+a]>0;if(y>1&&this.pass(x,y-1)&&(w(x-1,y)||w(x+1,y)||w(x-1,y-1)||w(x+1,y-1)))add(i-W);for(const d of[-1,1])if(y>0&&this.pass(x,y-1)&&this.stand(x+d,y-1))add(i-W+d)}}
  return null}
 // ── 紀錄 ──
 say(s,k,x,y){const o=this.news[0];if(o&&o.d===this.day&&(o.b||o.s)===s){o.b=s;o.m=(o.m||1)+1;o.s=s+` ×${o.m}`;o.n=this.nn=this.nn+1;return}this.news.unshift({s,k:k||'',d:this.day,x,y,n:this.nn=(this.nn||0)+1});if(this.news.length>60)this.news.pop()}
 earn(k,n){this.gold+=n;this.today[k]=(this.today[k]||0)+n}
 pay(k,n){this.gold-=n;this.today[k]=(this.today[k]||0)-n}
 get cap(){let c=0;for(const b of this.bs)if(b.done&&D.B[b.k].store)c+=D.B[b.k].store;return c}
 put(g,n){this.stock[g]=Math.min(this.cap,this.stock[g]+n)}
 people(){return this.cs.filter(c=>!c.lord)}
 get pop(){return this.cs.length-1}
 get happy(){let s=0,n=0;for(const c of this.cs)if(!c.lord){s+=c.happy;n++}return n?s/n:50}
 get beds(){let n=0;for(const b of this.bs)if(b.done&&!b.sealed)n+=D.B[b.k].beds||0;return n}
 price(p){return Math.max(1,Math.round(p*this.laws.price/100))}
 has(k){return this.bs.some(b=>b.k===k&&b.done)}
 sell(g){return this.stock[g]>=1+(g==='cloth'||g==='gem'?(this.hold||{})[g]||0:0)}
 count(k){let n=0;for(const b of this.bs)if(b.k===k&&b.done)n++;return n}
 // ── 建造與命令 ──
 addB(k,x,y,done){const d=D.B[k],b={id:this.nid++,k,x,y,w:d.w,h:d.h,done:done?1:0,paid:done?1:0,prog:0,want:d.job||0,hp:d.hp||100,mhp:d.hp||100,own:0,rev:0,use:0,wp:0};this.bs.push(b);this.bi=this.bi||{};this.bi[b.id]=b;this.mark(b,b.id);this.ver++;return b}
 can(k,x,y){const d=D.B[k];if(!d)return'沒有這種建築';if(d.t>this.tier)return`要到「${D.tiers[d.t]?D.tiers[d.t].n:''}」才能蓋`;
  if(k==='heart'&&this.bs.some(b=>b.k==='heart'))return'只能有一座';
  let under=0,sky=0;for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++){const X=x+i,Y=y+j;if(X<1||X>=W-1||Y<1||Y>=H-2)return'超出範圍';const q=Y*W+X;if(this.t[q]===T.BED)return'岩床挖不動';if(this.bld[q])return'這裡已經有建築';if(this.lad[q])return'擋到梯子了';if(this.t[q]&&this.holds(X,Y))return'會挖空上面的建築';if(!this.seen[q]&&!this.t[q])return'下面是空的，先挖過去看看';if(Y>=this.surf[X])under++;else sky++}
  if(d.sky&&under)return sky?'地面不平，先挖平或換個地方':'只能蓋在地面上';if(d.under&&sky)return'只能蓋在地底';if(d.deep&&y+d.h-1-this.surf[x]<d.deep)return`要在地下 ${d.deep} 格以下`;
  for(let i=0;i<d.w;i++){const X=x+i,Y=y+d.h,q=Y*W+X;const b=this.bld[q]&&this.bi[this.bld[q]];if(!(this.t[q]&&!(this.ord[q]===1||this.ord[q]===2))&&!this.plat[q]&&!(b&&b.y===Y&&!['spike','lamp','gate','field'].includes(b.k)))return'下面要有地面、木板或屋頂'}
  return''}
 holds(x,y){const b=y>0&&this.bld[(y-1)*W+x]&&this.bi[this.bld[(y-1)*W+x]];return!!b&&b.y+b.h===y}
 place(k,x,y){const e=this.can(k,x,y);if(e)return e;const d=D.B[k];for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++){const q=(y+j)*W+x+i;if(this.t[q])this.ord[q]=1;else this.ord[q]=0;if(this.plat[q])this.plat[q]=0;if(y+j===this.surf[x+i]-1&&this.tree[x+i]){this.tree[x+i]=0;this.put('wood',4)}}this.addB(k,x,y);return''}
 order(x,y,o){ // 1挖 2井+梯 3梯 4木板 5填土 0取消
  if(!this.in(x,y))return false;const i=y*W+x,t=this.t[i];
  if(o===0){if(this.ord[i]){const b=this.bld[i]&&this.bi[this.bld[i]];if(b&&!b.done)return false;this.ord[i]=0;return true}return false}
  if(t===T.BED||x<1||x>=W-1||y>=H-2)return false;
  if(this.bld[i])return false;
  if(o===1){if(!t||this.holds(x,y))return false;this.ord[i]=1;return true}
  if(o===2||o===3){if(this.lad[i]||(t&&this.holds(x,y)))return false;if(o===3&&t)return false;this.ord[i]=t?2:3;return true}
  if(o===4){if(t||this.plat[i]||this.lad[i])return false;this.ord[i]=4;return true}
  if(o===5){if(t||this.lad[i]||this.plat[i]||y<this.surf[x])return false;this.ord[i]=5;return true}
  return false}
 raze(x,y){const i=y*W+x,b=this.bld[i]&&this.bi[this.bld[i]];
  if(b){if(b.k==='hall')return'大廳不能拆';for(let q=0;q<b.w;q++){const u=this.bld[(b.y-1)*W+b.x+q];if(u&&this.bi[u].y+this.bi[u].h===b.y&&!this.plat[(b.y-1)*W+b.x+q])return'先拆上面的建築'}this.killB(b,1);return''}
  if(this.holds(x,y))return'上面有建築靠它撐著';
  if(this.lad[i]){this.lad[i]=0;this.ver++;this.put('wood',1);return''}if(this.plat[i]){this.plat[i]=0;this.ver++;this.put('wood',1);return''}
  if(this.ord[i]){this.ord[i]=0;return''}return'這裡沒有東西可拆'}
 killB(b,refund){const c=D.B[b.k].c;if(refund&&b.paid)for(const g in c)this.put(g,b.done?Math.floor(c[g]/2):c[g]);if(!b.done)for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++)this.ord[(b.y+j)*W+b.x+i]=0;
  this.mark(b,0);this.bs=this.bs.filter(o=>o!==b);delete this.bi[b.id];for(const p of this.cs){if(p.job===b.id)p.job=0;if(p.home===b.id)p.home=0;if(p.act&&p.act.b===b.id){p.act=null;p.path=[]}}this.fx.push({k:'puff',x:b.x+b.w/2,y:b.y+b.h/2,n:16});this.ver++}
 // ── 居民 ──
 addC(sp,x,y){const tk=Object.keys(D.traits),tr=[this.pick(tk)];if(this.rnd()<.4){const z=this.pick(tk);if(z!==tr[0]&&!(z==='lazy'&&tr[0]==='hard')&&!(z==='hard'&&tr[0]==='lazy')&&!(z==='save'&&tr[0]==='spend')&&!(z==='spend'&&tr[0]==='save'))tr.push(z)}
  const used=new Set(this.cs.map(c=>c.name));let free=D.names.filter(n=>!used.has(n));const c={id:this.nid++,name:free.length?this.pick(free):this.pick(D.names)+'二世',sp,x,y,dir:1,mv:'idle',path:[],act:null,job:0,home:0,money:this.ri(20,45),hp:100,mhp:100,happy:55,why:[],n:{food:75+this.ri(0,20),rest:80,clean:75,fun:70,cloth:80,lux:50},tr,wt:0,wait:this.rnd(),born:this.day,look:this.ri(0,99),sick:0,cd:0,think:''};
  this.cs.push(c);this.ci=this.ci||{};this.ci[c.id]=c;return c}
 addE(kind,x,y){const L=this.tier,e={id:this.nid++,kind,x,y,dir:1,path:[],hp:0,loot:0,cd:0,mv:'idle',wait:0,out:0};e.hp=e.mhp=kind==='beetle'?70:kind==='boss'?260+L*70:42+L*11;e.atk=kind==='beetle'?8:kind==='boss'?15+L*2:5+L*1.2;this.es.push(e);return e}
 prod(c,k){let v=1;const d=D.B[k];if(d&&d.best===c.sp)v*=1.3;if(c.tr.includes('hard'))v*=1.2;if(c.tr.includes('lazy'))v*=.8;v*=.62+c.happy/130;if(c.sick)v*=.6;if(this.stock.tool>=1)v*=1.25;v*=1+.12*Math.min(2,this.bs.reduce((n,b)=>n+(b.k==='school'&&b.done&&this.cs.some(o=>o.job===b.id)?1:0),0));return v}
 tick(dt){
  const h0=this.hour,d0=this.day;this.time+=dt;const h=this.hour;
  this.acc=(this.acc||0)+dt;if(this.acc>1){this.acc=0;this.manage()}
  const at=k=>h0<k&&h>=k;
  if(at(17))this.payday();if(at(8))this.morning();if(at(7.4))this.sendVan();if(this.day!==d0)this.newDay();
  if(this.day===this.raidDay-1&&!this.warned&&h>12){this.warned=1;this.raidSide=this.rnd()<.5?-1:1;this.say(`探子回報：明天會有盜匪從${this.raidSide<0?'西':'東'}邊來。`,'bad')}
  if(this.day>=this.raidDay&&h>13&&h<20)this.raid();
  this.danger=this.es.length>0;
  this.clm={};for(const c of this.cs)if(c.mv==='climb'&&c.path.length){const x=Math.round(c.x);(this.clm[x]=this.clm[x]||[]).push(c)}
  this.wlk={};for(const c of this.cs)if(c.mv==='walk'&&c.path.length){const y=Math.round(c.y);(this.wlk[y]=this.wlk[y]||[]).push(c)}
  for(const c of this.cs.slice())if(this.ci[c.id])this.citizen(c,dt);
  for(const e of this.es.slice())this.enemy(e,dt);
  this.vanStep(dt);this.towers(dt);
 }
 manage(){ // 每秒一次：分派工作、床位、升階
  const ps=this.people().filter(c=>!c.leaving);
  for(const c of ps){const b=c.job&&this.bi[c.job];if(c.job&&(!b||!b.done||b.sealed))c.job=0}
  const cnt={};for(const c of ps)if(c.job)cnt[c.job]=(cnt[c.job]||0)+1;
  const list=this.bs.filter(b=>b.done&&!b.sealed&&D.B[b.k].job).sort((a,b)=>D.pri.indexOf(a.k)-D.pri.indexOf(b.k)||a.id-b.id);
  for(const b of list){b.n=cnt[b.id]||0;while(b.n>b.want){const c=ps.filter(p=>p.job===b.id).pop();c.job=0;c.act=null;c.path=[];c.wt=0;b.n--}}
  let idle=ps.filter(c=>!c.job&&!c.leaving);
  // 保底：食堂、菇田、澡堂各至少一人，沒有閒人就從最不急的地方抽調
  const send=(c,b)=>{c.job=b.id;c.wt=0;b.n++;if(c.act&&c.act.k!=='use'&&c.act.k!=='sleep'){this.drop(c);c.act=null;c.path=[]}};
  // 同種店面依人口開：每 15 人一間，其餘等人手有餘再開
  const nth={},xt={};for(const b of list){xt[b.id]=(nth[b.k]=(nth[b.k]||0)+1)>1&&ps.length<(nth[b.k]-1)*15?1:0}
  if(ps.length<30)for(const b of list)if(xt[b.id]&&b.n>0&&list.some(o=>!o.n&&o.want&&!xt[o.id])){for(const c of ps)if(c.job===b.id&&!(c.act&&(c.act.k==='use'||c.act.k==='sleep'))){this.drop(c);c.job=0;c.act=null;c.path=[];c.wt=0;b.n--;if(!c.leaving)idle.push(c)}}
  const KEEP=['kitchen','farm','bath','market'];
  for(const k of KEEP){if(k==='market'&&ps.length<4)continue;if(k==='farm'&&this.stock.shroom+this.stock.bread>this.pop*4)continue;const q=list.filter(b=>b.k===k&&b.want>0);if(!q.length||q.some(b=>b.n>0))continue;
   if(idle.length)send(idle.shift(),q[0]);else{const z=list.slice().reverse().find(b=>b.n>0&&!KEEP.includes(b.k));if(z){z.n--;send(ps.find(c=>c.job===z.id),q[0])}}}
  for(let r=0;r<4;r++)for(const b of list){if(idle.length<=this.reserve)break;if(xt[b.id]&&r<3)continue;if(b.n<b.want&&(b.n<=r||r>2)){const best=D.B[b.k].best;idle.sort((a,c)=>(c.sp===best)-(a.sp===best));const c=idle.shift();c.job=b.id;c.wt=0;b.n++;if(c.act&&c.act.k!=='use'&&c.act.k!=='sleep'){this.drop(c);c.act=null;c.path=[]}}}
  // 床位：有錢人優先挑好房
  const oc={};for(const c of ps){const b=c.home&&this.bi[c.home];if(!b||!b.done||b.sealed)c.home=0;else oc[c.home]=(oc[c.home]||0)+1}
  const hs=this.bs.filter(b=>b.done&&!b.sealed&&D.B[b.k].beds).sort((a,b)=>D.B[b.k].cozy-D.B[a.k].cozy);
  const far=(a,b)=>Math.abs(a.y+a.h-b.y-b.h)*2+Math.abs(a.x-b.x);
  // 同一種房子的住戶互換，讓大家住得離工作近，少爬梯子
  for(let i=0;i<24&&ps.length>5;i++){const a=ps[this.ri(0,ps.length-1)],b=ps[this.ri(0,ps.length-1)],A=this.bi[a.home],B=this.bi[b.home],p=this.bi[a.job],q=this.bi[b.job];if(!A||!B||A===B||A.k!==B.k||(a.act&&a.act.k==='sleep')||(b.act&&b.act.k==='sleep'))continue;if((p?far(A,p)-far(B,p):0)+(q?far(B,q)-far(A,q):0)>2){const t=a.home;a.home=b.home;b.home=t}}
  for(const c of ps.slice().sort((a,b)=>b.money-a.money)){const cur=c.home?D.B[this.bi[c.home].k].cozy:0;const jb=c.job&&this.bi[c.job];for(const b of jb?hs.slice().sort((p,q)=>D.B[q.k].cozy-D.B[p.k].cozy||far(p,jb)-far(q,jb)):hs){const d=D.B[b.k];if(d.cozy<=cur)break;if((oc[b.id]||0)>=d.beds)continue;if(d.rich?c.money<d.rich:(d.rent>2&&c.money<d.rent*4&&cur))continue;if(c.home)oc[c.home]--;c.home=b.id;oc[b.id]=(oc[b.id]||0)+1;break}}
  // 工地要用的貨先留著，店裡不賣
  this.hold={};for(const b of this.bs)if(!b.done&&!b.paid){const k=D.B[b.k].c;for(const g in k)this.hold[g]=(this.hold[g]||0)+k[g]}
  this.oc=oc;for(const b of this.bs)b.use=0;for(const c of this.cs)if(c.act&&c.act.k==='use'&&c.act.on&&this.bi[c.act.b])this.bi[c.act.b].use++;
  this.far();
  this.jam1=(this.jam1||0)*.97+(this.jm||0)*.03;this.jm=0; // 梯子壅塞程度
  this.mods();
  const nx=D.tiers[this.tier+1];if(nx&&this.pop>=nx.pop&&this.happy>=nx.happy&&nx.b.every(k=>this.has(k))){this.tier++;this.say(`城升為「${nx.n}」！巨樹長出新枝，解鎖新的建築與法令。`,'good');this.fx.push({k:'tier',t:this.tier})}
  if(!this.won&&this.has('heart')){this.won=this.day;this.say('樹心甦醒，根下城建國大成！','good');this.fx.push({k:'win'})}
 }
 // 從大廳實際走得到的格子(地形變了才重算)
 walkable(){if(this.wkV!==this.ver){this.wkV=this.ver;const h=this.bs[0];this.bfs(h.x+2,h.y+h.h-1,()=>false);const m=this.wk||(this.wk=new Uint8Array(W*H));for(let i=0;i<W*H;i++)m[i]=SEEN[i]===stamp?1:0}return this.wk}
 // 工人能不能走到這個位置旁邊；接在還沒蓋好的工地旁也算
 near2(x,y,w,h){const m=this.walkable(),f=y+h-1;for(let Y=y;Y<=f;Y++)for(const X of[x-1,x+w])if(X>=0&&X<W&&(m[Y*W+X]||(this.bld[Y*W+X]&&!this.bi[this.bld[Y*W+X]].done&&!this.bi[this.bld[Y*W+X]].far)))return true;for(let X=x;X<x+w;X++)for(let Y=y-1;Y<=f;Y++)if(m[Y*W+X])return true;return false}
 // 去得了也回得了大廳的格子：閒逛只去這些地方，不會跳進爬不出來的洞
 back(){if(this.bkV===this.ver)return this.bk;this.bkV=this.ver;const m=this.walkable(),N=W*H,head=new Int32Array(N).fill(-1),nx=[],fr=[],h=this.bs[0],r=this.bk=new Uint8Array(N);
  for(let i=0;i<N;i++)if(m[i])this.near(i,j=>{nx.push(head[j]);fr.push(i);head[j]=nx.length-1});
  const q=[(h.y+h.h-1)*W+h.x+2];r[q[0]]=1;while(q.length){for(let e=head[q.pop()];e>=0;e=nx[e])if(!r[fr[e]]){r[fr[e]]=1;q.push(fr[e])}}return r}
 // 房間裡有沒有任何一格能跟大廳來回走通
 linked(b){const h=this.bs[0],hs=(h.y+h.h-1)*W+h.x+2,f=b.y+b.h-1;for(let x=b.x;x<b.x+b.w;x++){if(!this.stand(x,f))continue;const q=f*W+x;if(this.bfs(h.x+2,h.y+h.h-1,i=>i===q)&&this.bfs(x,f,i=>i===hs))return true}return false}
 // 蓋好之後走不走得通：把排定的挖掘、梯子和工地都當成完工，實際走一遍再還原
 reach(k,x,y){const d=D.B[k],{t,lad,plat}=this,sv=[t.slice(),lad.slice(),plat.slice(),this.bld.slice()],id=this.nid,un=this.bs.filter(b=>!b.done),g={k,x,y,w:d.w,h:d.h,done:1};
  for(let i=0;i<W*H;i++){const o=this.ord[i];if(o===1||o===2)t[i]=0;if(o===2||o===3)lad[i]=1;if(o===4)plat[i]=1}
  for(const b of un){b.done=1;for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++)t[(b.y+j)*W+b.x+i]=0}
  for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++)t[(y+j)*W+x+i]=0;this.bi[id]=g;this.mark(g,id);
  const r=this.linked(g);t.set(sv[0]);lad.set(sv[1]);plat.set(sv[2]);this.bld.set(sv[3]);delete this.bi[id];for(const b of un)b.done=0;return r}
 // 哪些挖掘標記工人搆不到(整片相連的標記有一格搆得到就算可以)
 digs(){const F=this.oFar||(this.oFar=new Uint8Array(W*H)),m=this.walkable(),o=this.ord,q=[];F.fill(0);this.oBad=null;
  const at=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&m[y*W+x]===1,P=(x,y)=>this.pass(x,y);
  for(let i=0;i<W*H;i++)if(o[i]){const X=i%W,Y=i/W|0;let k=at(X,Y)||at(X-1,Y)||at(X+1,Y)||at(X,Y+1)||at(X,Y-1);
   for(let d=-1;d<2&&!k;d+=2)k=(at(X+d,Y+1)&&(P(X+d,Y)||P(X,Y+1)))||(at(X+d,Y-1)&&(P(X+d,Y)||P(X,Y-1)));
   if(!k&&P(X,Y+1))k=at(X,Y+2)||(P(X,Y+2)&&at(X,Y+3));if(k)q.push(i);else F[i]=1}
  while(q.length){const i=q.pop(),x=i%W;for(const j of[x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&o[j]&&F[j]){F[j]=0;q.push(j)}}
  for(let i=0;i<W*H;i++)if(F[i]){const b=this.bld[i];if(b){F[i]=0;continue}this.oBad=[i%W,i/W|0];break}}
 // 完工的房間也要走得進去
 seal(){if(this.slV===this.ver)return;this.slV=this.ver;const m=this.walkable(),h=this.bs[0],hs=(h.y+h.h-1)*W+h.x+2,ok=new Uint8Array(W*H);ok[hs]=1; // ok：已知回得了大廳的格子
  for(const b of this.bs)if(b.done){const d=D.B[b.k];if(!(d.job||d.svc||d.beds)){b.sealed=0;continue}const f=b.y+b.h-1;let g=0;for(let x=b.x;x<b.x+b.w&&!g;x++){if(!m[f*W+x]||!this.stand(x,f))continue;const p=this.bfs(x,f,i=>ok[i]===1);if(p){g=1;ok[f*W+x]=1;for(const i of p)ok[i]=1}}if(g)b.sealed=0;else{if(!b.sealed)b.sealed=this.time||1;b.n=0}}}
 far(){ // 從大廳走得到哪些工地
  if(((this.slT=(this.slT||0)+1)%4)===0){this.seal();this.digs()}
  const w=this.bs.filter(b=>!b.done);if(!w.length||(this.farT=(this.farT||0)+1)%3)return;const h=this.bs[0];this.bfs(h.x+2,h.y+h.h-1,()=>false);const k=stamp;
  for(const b of w){let ok=0;for(let y=b.y;y<=b.y+b.h&&!ok;y++)for(let x=b.x-1;x<=b.x+b.w;x++)if(x>=0&&x<W&&SEEN[y*W+x]===k){ok=1;break}if(!ok)for(let x=b.x;x<b.x+b.w;x++)if(SEEN[(b.y-1)*W+x]===k)ok=1;b.far=ok?0:(b.far||0)+1}}
 mods(){ // 全城共同的幸福加減
  const m=[],L=this.laws;const add=(s,v)=>{if(Math.abs(v)>=.5)m.push([s,Math.round(v)])};
  if(L.overtime)add('加班令',-8);if(L.militia)add('全民皆兵',-3);if(L.festival)add('夜夜祭典',9);if(L.curfew)add('宵禁',-4);if(L.ration)add('吃飯不用錢',4);
  add('財產稅',-L.tax*.35);add('工資水準',(L.wage-20)*.35);if(this.unpaid)add('欠薪',-10*Math.min(3,this.unpaid)*(.2+.8*(this.unp==null?1:this.unp)));
  let be=0,st=0;for(const b of this.bs)if(b.done){if(b.k==='lamp')be++;if(b.k==='statue')st++}add('掛燈照明',Math.min(5,be*8/Math.max(8,this.pop)));add('雕像',Math.min(3,st)*2);if(this.shrine)add('祖先石祠',3);
  if(this.grief>0)add('有人過世',-Math.min(14,this.grief));
  const w=this.people().map(c=>c.money).sort((a,b)=>b-a),tot=w.reduce((a,b)=>a+b,0),top=w.slice(0,Math.ceil(w.length/10)).reduce((a,b)=>a+b,0);this.gap=tot?top/tot:0;if(w.length>=12&&this.gap>.42)add('貧富懸殊',-(this.gap-.42)*50);
  this.gm=m}
 feel(c,dt){
  const n=c.n,T1=this.tier,why=[];let v=0;
  const hb=c.home&&this.bi[c.home],coz=hb?D.B[hb.k].cozy:0;
  const a=(s,x)=>{v+=x;if(Math.abs(x)>=2)why.push([s,Math.round(x)])};
  a(n.food>50?'吃得飽':'肚子餓',(n.food-45)*.24);a(hb?(coz>60?'住得舒服':'有地方住'):'無家可歸',hb?coz*.14:-12);a(n.rest>40?'睡得好':'睡眠不足',(n.rest-50)*.12);
  a(n.fun>40?'有得玩':'日子無聊',(n.fun-42)*.2);a(n.clean>40?'乾淨清爽':'渾身髒',(n.clean-42)*.15);
  if(T1>=2)a(n.cloth>30?'衣著體面':'衣服破了',(n.cloth-35)*.09);if(T1>=4&&c.money>150)a(n.lux>30?'戴著首飾':'想買首飾',(n.lux-35)*.1);
  if(c.sick)a('生病',-10);if(c.poor>0)a('錢不夠用',-7);
  for(const[s,x]of this.gm||[])a(s,x);
  const tar=clamp(44+v,0,100);c.happy+=(tar-c.happy)*Math.min(1,dt*.03);c.why=why.sort((p,q)=>Math.abs(q[1])-Math.abs(p[1]))}
 // ── 每日 ──
 payday(){
  const L=this.laws;let need=0,got=0,un=0;
  for(const c of this.people()){const b=c.job&&this.bi[c.job];const own=b&&b.own&&this.ci[b.own];
   if(own&&own!==c){if(own.money>=L.wage){own.money-=L.wage;c.money+=L.wage}else{this.unown(b,'付不出薪水，店面收歸國有')}continue}
   if(own===c)continue;need+=L.wage;if(this.gold>=L.wage){this.pay('薪資',L.wage);c.money+=L.wage;got+=L.wage;if(got<L.wage*12)this.fx.push({k:'coin',x:c.x,y:c.y,n:L.wage})}else un++}
  this.unpaid=un?this.unpaid+1:0;this.unp=this.people().length?un/this.people().length:0;if(un)this.say(`國庫見底，${un} 人沒領到薪水！`,'bad');
  for(const c of this.people()){const b=c.home&&this.bi[c.home];if(b){const r=this.price(D.B[b.k].rent);if(c.money>=r){c.money-=r;this.earn('房租',r)}else c.poor=2}
   if(L.tax>0&&c.money>L.floor){const t=Math.floor((c.money-L.floor)*L.tax/100);if(t>0){c.money-=t;this.earn('財產稅',t)}}
   if(L.relief>0&&c.money<L.relief&&this.gold>0){const t=Math.min(L.relief-c.money,this.gold);if(t>0){c.money+=t;this.pay('救濟金',t)}}}
  let up=0;for(const b of this.bs)if(b.done&&!['hall','spike','lamp'].includes(b.k))up+=b.w*b.h;up=Math.round(up*[0,0,.12,.3,.5,.7][this.tier]*Math.min(1,this.pop/Math.max(1,this.beds*.6)));if(up)this.pay('維護費',Math.min(up,Math.max(0,this.gold)));
  if(L.festival){const n=Math.min(this.gold,this.pop*4);this.pay('祭典',n)}
  if(L.private)this.privat()}
 unown(b,s){const c=this.ci[b.own];b.own=0;this.say(`${D.B[b.k].n}的老闆${c?c.name:''}${s}。`)}
 value(b){const c=D.B[b.k].c;let v=30;for(const g in c)v+=c[g]*D.goods[g].v;return Math.round(v)}
 privat(){const shops=this.bs.filter(b=>b.done&&!b.own&&D.B[b.k].svc&&D.B[b.k].svc.need!=='heal'&&b.n>0);const rich=this.people().filter(c=>!this.bs.some(b=>b.own===c.id)).sort((a,b)=>b.money-a.money)[0];if(!rich||!shops.length)return;const b=shops.sort((a,c)=>this.value(a)-this.value(c))[0],v=this.value(b);if(rich.money>=v+10){rich.money-=v;this.earn('出售店面',v);b.own=rich.id;this.say(`${rich.name}花 ${v} 枚買下${D.B[b.k].n}，自己當老闆。`,'good',b.x+1,b.y+1)}}
 morning(){
  this.grief=Math.max(0,this.grief-3);
  // 大城垮到剩沒幾人：鄰城接濟，免得永遠翻不了身
  if(this.tier>1&&this.pop<10&&this.gold<120&&(this.aid||0)<this.day){this.aid=this.day+4;this.grief=0;this.unpaid=0;this.earn('接濟',260);this.put('shroom',20);for(const c of this.people()){c.leaving=0;c.happy=Math.max(c.happy,42)}for(const k in D.sp)if(this.pop<10&&this.beds>this.pop){const c=this.addC(k,1+this.ri(0,2),0);c.y=this.surf[c.x]-1;c.act={k:'come'};this.stat.came++}this.say('鄰城聽說你們有難，送來 260 枚錢和蘑菇，還來了幾個幫手。','good')}
  for(const c of this.people()){if(c.poor)c.poor--;if(c.happy<17&&this.rnd()<.4&&this.pop>3&&!c.leaving){this.drop(c);c.leaving=1;c.job=0;c.home=0;c.think='待不下去了，收拾行李離開';c.act=null;c.path=[];this.say(`${c.name}受不了了，收拾行李離開。`,'bad')}}
  if(!this.laws.closed&&this.pop<90){const free=this.beds-this.pop,h=this.happy;let n=free>0&&h>=38?Math.min(free,1+Math.floor((h-38)/18)+Math.floor(this.pop/30)):0;if(this.pop<7&&this.rnd()<.75)n=Math.max(n,1);
   if(n){const side=this.rnd()<.5?1:W-2,sps=Object.keys(D.sp),nm=[];for(let i=0;i<n;i++){const c=this.addC(this.pick(sps),clamp(side+(side<9?i:-i),1,W-2),0);c.y=this.surf[c.x]-1;c.act={k:'come'};nm.push(c.name);this.stat.came++}this.say(`${nm.slice(0,3).join('、')}${n>3?` 等 ${n} 人`:''}聽說這裡不錯，搬了過來。`,'good')}}
  if(this.stock.wood<6&&!this.has('lumber')){this.put('wood',8);this.say('城主一早出門撿柴，帶回 8 份木材。')}
  // 生病：洗乾淨、吃飽就有機會自己好
  for(const c of this.people())if(c.sick&&c.n.clean>45&&c.n.food>25&&this.rnd()<.4){c.sick=0;this.say(`${c.name}休息後病好了。`)}
  for(const c of this.people())if(!c.sick&&c.n.clean<25&&this.rnd()<.3){c.sick=1;this.say(`${c.name}太久沒洗澡，生病了。`,'bad')}
  if(this.people().some(c=>c.sick))for(const c of this.people())if(!c.sick&&c.n.clean<45&&this.rnd()<.12)c.sick=1}
 newDay(){
  let cm=0;for(const c of this.people())cm+=c.money;this.hist.push({d:this.day-1,g:Math.round(this.gold),c:Math.round(cm),p:this.pop,h:Math.round(this.happy),l:this.today});if(this.hist.length>120)this.hist.shift();this.today={};
  for(const g of D.GK)this.dem[g]=Math.min(1,this.dem[g]+.16);for(const b of this.bs){b.rev0=b.rev;b.rev=0}
  const wk=this.people().length;if(this.stock.tool>0&&!(this.hold&&this.hold.tool))this.stock.tool=Math.max(0,this.stock.tool-Math.ceil(wk/22))}
 die(c,s){this.cs=this.cs.filter(o=>o!==c);delete this.ci[c.id];if(!c.lord){this.stat.dead++;this.grief+=5;if(c.money)this.earn('遺產',c.money);this.say(`${c.name}${s}。`,'bad',c.x,c.y);for(const b of this.bs)if(b.own===c.id)b.own=0}this.fx.push({k:'puff',x:c.x+.5,y:c.y+.5,n:10})}
 // ── 商隊 ──
 sendVan(){const b=this.bs.find(b=>b.k==='market'&&b.done&&b.n>0);if(!b)return;const x=this.rnd()<.5?1:W-2,y=this.surf[x]-1;const p=this.bfs(x,y,i=>this.bld[i]===b.id);if(!p){this.say('商隊到不了貿易站，路被擋住了。','bad');return}this.van={x,y,path:p,b:b.id,st:0,dir:1,wait:0,from:x}}
 vanStep(dt){const v=this.van;if(!v)return;if(v.path.length){this.walk(v,dt,3);return}
  if(v.st===0){v.st=1;v.wait=9;this.trade();return}if(v.st===1){v.wait-=dt;if(v.wait<0){v.st=2;v.path=this.bfs(Math.round(v.x),Math.round(v.y),i=>i%W===v.from)||[]}}else this.van=null}
 trade(){let inc=0,out=0;const s=[];const v=this.van;
  for(const g of D.GK){const r=this.rule[g],q=D.goods[g];const rk=r.keep+((this.hold||{})[g]||0);if(r.sell&&this.stock[g]>rk){let n=Math.min(40,Math.floor(this.stock[g]-rk)),m=0;for(let i=0;i<n;i++){m+=q.v*this.dem[g];this.dem[g]=Math.max(.3,this.dem[g]*.988)}m=Math.round(m);this.stock[g]-=n;inc+=m;s.push(`賣${q.n}${n}`)}}
  for(const g of D.GK){const r=this.rule[g],q=D.goods[g];if(r.buy&&this.stock[g]<r.want){let n=Math.min(40,Math.ceil(r.want-this.stock[g]));const p=q.v*1.6;n=Math.min(n,Math.floor((this.gold+inc-out)/p));if(n>0){out+=Math.round(n*p);this.put(g,n);s.push(`買${q.n}${n}`)}}}
  if(inc)this.earn('出口',inc);if(out)this.pay('進口',out);this.stat.traded+=inc;if(s.length){this.say(`商隊：${s.join('、')}，${inc>=out?'賺':'花'} ${Math.abs(inc-out)} 枚。`,'',v.x,v.y);this.fx.push({k:'coin',x:v.x,y:v.y,n:inc-out})}}
 // ── 移動 ──
 walk(c,dt,sp){let left=sp*dt;
  let g=0;while(left>0&&c.path.length&&g++<20){const i=c.path[0],tx=i%W,ty=i/W|0;if(this.t[i]){c.path=[];c.act=null;return}
   const dx=tx-c.x,dy=ty-c.y,cl=Math.abs(dx)<.05;c.mv=cl&&Math.abs(dy)>.05?(this.lad[i]||this.lad[i+W]||dy<0?'climb':'fall'):'walk';if(!cl)c.dir=dx>0?1:-1;
   let s=left*(c.mv==='climb'?.75:c.mv==='fall'?3:1);if(c.mv==='climb'){c.up=dy<0?1:0;c.wt=0;const v=this.jam(c,tx);s*=v;if(v<1)this.jm=(this.jm||0)+dt}
   if(!cl){ // 上台階先跳高再前進；下台階先走出邊緣再落下，身體不穿過土
    if(dy<-.02){c.mv='hop';c.up=1;const v=Math.min(-dy,s*2.4);c.y-=v;c.x+=Math.sign(dx)*Math.min(Math.abs(dx),v*.3);left-=v/(s*2.4)*left}
    else{const nx=c.path[1];if(nx!=null&&nx%W===tx&&this.lad[i]&&Math.abs(dx)>.92&&Math.abs(dy)<.02&&(c.wt||0)<2.5){const u=nx<i?1:0,l=this.clm&&this.clm[tx];if(l&&l.some(o=>o!==c&&o.up===u&&Math.abs(o.y-c.y)<.55)){c.wt=(c.wt||0)+left;c.mv='stand';break}} // 等梯子空出來
     if(c.mv==='walk')s*=this.near4(c);const m=Math.min(Math.abs(dx),s);c.x+=Math.sign(dx)*m;if(dy>.02&&Math.abs(tx-c.x)<.29){c.mv='fall';c.up=0;c.y+=Math.min(dy,m*3)}left-=m/(s/left)}}
   else if(Math.abs(dy)>.02){const m=Math.min(Math.abs(dy),s);c.y+=Math.sign(dy)*m;left-=m/(s/left)}
   if(Math.abs(tx-c.x)<.03&&Math.abs(ty-c.y)<.03){c.x=tx;c.y=ty;c.path.shift()}else if(cl&&Math.abs(dy)<=.02)c.x=tx;else if(left<1e-4)break}}
 // 平地上同方向緊跟著別人就放慢一點，不要疊著走(位置含畫面上的左右偏移)
 near4(c){const l=this.wlk&&this.wlk[Math.round(c.y)];if(!l||c.id==null)return 1;const f=o=>o.x+((o.id*.618)%1-.5)*.62,x=f(c);for(const o of l)if(o!==c&&o.dir===c.dir&&o.path.length){const d=(f(o)-x)*c.dir;if(d<.5&&(d>.02||(d>-.02&&o.id<c.id)))return .62}return 1}
 // 梯子上同方向前面有人就放慢，保持間隔
 jam(c,x){const l=this.clm&&this.clm[x];if(!l)return 1;let v=1;for(const o of l)if(o!==c&&o.up===c.up&&o.path.length){const d=c.up?c.y-o.y:o.y-c.y;if(d<.62&&(d>0||(d===0&&o.id<c.id)))v=.3}return v}
 cell(c){return[Math.round(c.x),Math.round(c.y)]}
 go(c,goal,act,max){const[x,y]=this.cell(c);const p=this.bfs(x,y,goal,max);if(!p)return false;c.path=p;c.act=act;if(!p.length){c.x=x;c.y=y}return true}
 drop(c){if(c.carry){this.put(c.carry[0],c.carry[1]);c.carry=null}if(c.act&&c.act.i!=null&&this.claim[c.act.i]===c.id)this.claim[c.act.i]=0}
 // ── 居民行為 ──
 citizen(c,dt){
  const n=c.n,h=this.hour,slp=c.act&&c.act.k==='sleep'&&!c.path.length;
  if(!c.lord){const u=dt/DAY,k=slp?.45:1;n.food=Math.max(0,n.food-88*u*k);if(!slp)n.rest=Math.max(0,n.rest-72*u);n.fun=Math.max(0,n.fun-(c.tr.includes('spend')?56:38)*u*k);n.clean=Math.max(0,n.clean-(c.tr.includes('neat')?50:34)*u);n.cloth=Math.max(0,n.cloth-9*u);n.lux=Math.max(0,n.lux-9*u);
   this.feel(c,dt);if(n.food<=0){if(!slp&&!c.leaving&&!this.danger)c.hp-=dt*.28;if(c.hp<=0)return this.die(c,'餓死了')}else if(c.sick){const lo=this.tier<2?25:0;if(c.hp>lo)c.hp-=dt*.07;if(c.hp<=0)return this.die(c,'病死了')}else if(c.hp<c.mhp)c.hp+=dt*.12}
  else if(c.hp<c.mhp&&!this.danger)c.hp=Math.min(c.mhp,c.hp+dt*2);
  c.cd-=dt;
  if(this.danger&&this.alarm(c,dt))return;
  if(c.path.length){this.walk(c,dt,(c.sp==='rabbit'?3.5:2.9)*(c.lord?1.35:1)*(c.sick?.7:1)*(c.slow?.4:1));return}
  const[x,y]=this.cell(c);if(!this.stand(x,y)){if(this.pass(x,y+1)&&y<H-1){c.y+=dt*8;c.x=x;c.mv='fall';return}if(!this.pass(x,y)){this.unstick(c);return}}
  if(!c.act){c.mv='idle';c.wait-=dt;if(c.wait>0)return;c.wait=.5+this.rnd()*.5;this.think(c);return}
  this.doing(c,dt)}
 unstick(c){const b=this.bs[0];c.x=b.x+2;c.y=b.y+b.h-1;c.path=[];this.drop(c);c.act=null;c.lost=0;this.fx.push({k:'puff',x:c.x+.5,y:c.y+.5,n:6})}
 shop(c,need,force){ // 找得到、買得起、有位子的店
  const c0=c.money;let poor=0,no='none';const ok=[];
  const way={};for(const o of this.cs)if(o!==c&&o.act&&o.act.k==='use')way[o.act.b]=(way[o.act.b]||0)+1; // 在路上的客人也算佔位
  for(const b of this.bs){const d=D.B[b.k];if(!b.done||b.sealed||!d.svc||d.svc.need!==need)continue;if(!b.n){if(no==='none')no='staff';continue}if(b.use>=d.svc.cap||(way[b.id]||0)>=d.svc.cap+1){no='full';continue}
   if(d.svc.use&&!d.svc.use.some(g=>this.sell(g))){no='goods';continue}const p=need==='food'&&this.laws.ration?0:this.price(d.svc.price);if(c0<p){poor=1;continue}
   if(!force&&c.tr.includes('save')&&p>c0*.12&&need!=='heal'&&need!=='cloth')continue;if(!force&&p>c0*(need==='cloth'?.9:.6)&&need!=='food'&&need!=='heal')continue;ok.push(b)}
  if(!ok.length){if(poor){c.poor=2;c.think='錢不夠，'+{food:'吃不起飯',clean:'洗不起澡',fun:'沒得玩',cloth:'買不起衣服',lux:'買不起首飾',heal:'看不起病'}[need]}else if(no!=='full'&&force!==0)c.think={food:'找不到地方吃飯',clean:'想洗澡，沒有澡堂',fun:'好無聊，沒地方去',cloth:'衣服破了，沒得買',lux:'想買首飾',heal:'不舒服，沒人看診'}[need]+(no==='staff'?'（店裡沒人）':no==='goods'?'（店裡沒貨）':'');return false}
  // 娛樂優先挑效果好的
  ok.sort((a,b)=>D.B[b.k].svc.add-D.B[a.k].svc.add);
  for(let lv=0;lv<ok.length;){const add=D.B[ok[lv].k].svc.add,set=new Set();while(lv<ok.length&&D.B[ok[lv].k].svc.add===add)set.add(ok[lv++].id);let hit=0;if(this.go(c,i=>{const b=this.bld[i];if(b&&set.has(b)&&(i/W|0)===this.bi[b].y+this.bi[b].h-1){hit=b;return true}},{k:'use',need})){c.act.b=hit;const b=this.bi[hit],q=(b.y+b.h-1)*W+b.x+this.ri(0,b.w-1);let l=c.path.length?c.path[c.path.length-1]:y0(c);function y0(c){return Math.round(c.y)*W+Math.round(c.x)}const s=Math.sign(q-l);while(l!==q){l+=s;c.path.push(l)}c.think='去'+D.B[b.k].n;return true}}
  c.think='去不了，路不通';return false}
 // 走不回大廳就攀著土壁爬出來
 escape(c){if((c.esc||0)>this.time)return false;c.esc=this.time+6;const[x,y]=this.cell(c),h=this.bs[0].id,g=i=>this.bld[i]===h;if(this.bfs(x,y,g))return false;const p=this.bfs(x,y,g,0,1);if(!p){this.unstick(c);return true}c.path=p;c.act={k:'stroll'};c.slow=1;c.think='爬不上去，攀著土壁慢慢來';return true}
 think(c){
  c.slow=0;if(/不通|回不了|去不了/.test(c.think)&&this.escape(c))return;
  const h=this.hour,n=c.n,L=this.laws;
  if(c.leaving){c.think='待不下去了，收拾行李離開';if(!this.go(c,i=>{const x=i%W;return x<=1||x>=W-2},{k:'leave'})){this.stat.left++;this.remove(c)}return}
  if(!c.lord){
   if((c.hp<65||c.sick)&&this.shop(c,'heal',0))return;
   if(n.food<42&&this.shop(c,'food',1))return;
   if(n.food<14){let far=0;if(this.go(c,i=>{const x=i%W;return(i/W|0)===this.surf[x]-1&&!this.lad[i+W]&&!this.bld[i]&&++far>4},{k:'forage'})){c.think='沒東西吃，去找野果';return}}
   if(n.food<22&&c.money<this.price(6)&&!L.curfew&&this.gold>20&&(c.tr.includes('sticky')||c.happy<25)&&this.rnd()<.1){if(this.go(c,i=>this.bld[i]===this.bs[0].id,{k:'steal'}))return}
   const svc=c.job&&this.bi[c.job]&&(D.B[this.bi[c.job].k].svc||0);
   const sh=((c.id*.618)%1-.5)*2,end=(svc?20:17)+(L.overtime?3:0)+sh*.5,beg=(svc?9:6.9)+sh*.7; // 每人作息錯開，免得同時擠梯子
   const night=h>=22+sh*.9||h<6+sh*.5||(L.curfew&&h>=20+sh*.3);
   if((night&&n.rest<92)||n.rest<10){this.bed(c);return}
   if(!c.job&&this.escape(c))return;
   if(h>=beg&&h<end){if(n.food<58&&h>11&&h<13.5&&this.shop(c,'food',0))return;if((n.clean<22&&this.shop(c,'clean',0))||(n.fun<16&&this.shop(c,'fun',0)))return;if(this.work(c))return}
   else{if(n.food<70&&this.shop(c,'food',0))return;const w=[['clean',n.clean,68],['fun',n.fun,78],['cloth',this.tier>1?n.cloth-10:99,40],['lux',this.tier>3&&c.money>140?n.lux:99,45]].filter(a=>a[1]<a[2]).sort((a,b)=>a[1]-b[1]);for(const a of w)if(this.shop(c,a[0]))return}
   this.stroll(c);return}
  if(!this.work(c)&&!this.escape(c))this.stroll(c)}
 remove(c){this.cs=this.cs.filter(o=>o!==c);delete this.ci[c.id];for(const b of this.bs)if(b.own===c.id)b.own=0}
 stroll(c){const bk=this.back(),[x,y]=this.cell(c),sv=i=>{const b=this.bld[i]&&this.bi[this.bld[i]];return!!b&&b.done&&!!(D.B[b.k].svc||D.B[b.k].job)};
  if(!bk[y*W+x]&&this.escape(c))return; // 自己站在回不去的洞裡就先爬出來
  if(sv(y*W+x)&&this.go(c,i=>bk[i]&&!sv(i)&&!this.lad[i]&&!this.lad[i-1]&&!this.lad[i+1],{k:'stroll'},260))return; // 沒事別杵在店裡
  if(this.rnd()<.45){c.wait=1.5+this.rnd()*2;return}const n=this.ri(4,16);let k=0;const hx=this.bs[0].x+2,hy=this.bs[0].y;if(Math.abs(x-hx)>18||Math.abs(y-hy)>24){if(this.go(c,i=>this.bld[i]===this.bs[0].id,{k:'stroll'}))return;c.lost=(c.lost||0)+1;if(c.lost>5)this.unstick(c);return}this.go(c,i=>Math.abs((i/W|0)-y)<2&&bk[i]&&++k>n&&!sv(i)&&!this.lad[i]&&!(this.bld[i]&&this.bi[this.bld[i]].k==='spike'),{k:'stroll'});if(!this.think0)c.think=c.think||''}
 bed(c){const b=c.home&&this.bi[c.home];if(b){const same=this.cs.filter(o=>o.home===b.id),s=Math.max(0,same.indexOf(c)),q=(b.y+b.h-1)*W+b.x+(s%b.w);if(this.go(c,i=>i===q,{k:'sleep',b:b.id})){c.think='回家睡覺';return}}
  c.think=b?'回不了家':'沒有床，睡地上';if(this.go(c,i=>Math.abs(i%W-this.bs[0].x-2)<5&&!this.lad[i]&&this.rnd()<.3,{k:'sleep',b:0},300))return;c.act={k:'sleep',b:0}}
 work(c){
  const b=c.job&&!c.lord&&this.bi[c.job];
  if(b){const d=D.B[b.k];c.think=d.svc?'顧店':b.k==='guard'?'巡邏':'去上工';
   if(b.k==='guard'&&this.rnd()<.6){let k=0,n=this.ri(10,40);if(this.go(c,i=>++k>n&&!this.lad[i],{k:'stroll'}))return true}
   const same=this.cs.filter(o=>o.job===b.id),s=same.indexOf(c),px=b.x+(d.svc||b.w<3?b.w-1-s:Math.min(b.w-1,Math.floor((s+.5)*b.w/Math.max(1,D.B[b.k].job)))),q=(b.y+b.h-1)*W+Math.max(b.x,px);
   if(this.go(c,i=>i===q,{k:'work',b:b.id}))return true;c.think='到不了工作地點，路不通';b.cut=2;return false}
  return this.labor(c)}
 labor(c){ // 雜工：挖掘、梯子、木板、蓋房子
  const S=this;let found=null;const wood=this.stock.wood>=1;
  const ok=i=>{const x=i%W,y=i/W|0;
   const b=S.bld[i]&&S.bi[S.bld[i]];if(b&&!b.done&&S.ready(b)){found={k:'build',b:b.id};return true}
   for(let dx=-1;dx<=1;dx+=2){const X=x+dx;if(X<0||X>=W)continue;const e=S.bld[i+dx]&&S.bi[S.bld[i+dx]];if(e&&!e.done&&S.ready(e)){found={k:'build',b:e.id};return true}}
   for(let dy=-3;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||X>=W||Y<0||Y>=H)continue;const j=Y*W+X,o=S.ord[j];if(!o||S.claim[j]&&S.ci[S.claim[j]]&&S.claim[j]!==c.id)continue;
    if(o!==1&&o!==5&&!wood)continue;if(dy<-1&&!S.pass(x,y-1))continue;if(dy===-3&&!(S.pass(x,y-2)&&(dx?S.pass(x,Y)||S.pass(X,Y+1):1)))continue;if(dx&&dy&&!S.pass(x,Y)&&!S.pass(X,y))continue;if(dy===-2&&dx&&!S.pass(X,Y+1)&&!S.pass(x,Y))continue;
    if(o===5&&(!dx||S.cs.some(p=>Math.round(p.x)===X&&Math.round(p.y)===Y)))continue;
    if(o===1&&dy===1&&!dx&&S.stuckBelow(X,Y))continue;
    found={k:'dig',i:j};return true}
   return false};
  if(!this.go(c,ok,null))return false;c.act=found;if(found.k==='dig'){this.claim[found.i]=c.id;c.think='挖掘';}else c.think='蓋'+D.B[this.bi[found.b].k].n;c.t=0;return true}
 stuckBelow(x,y){return!this.pass(x-1,y)&&!this.pass(x+1,y)&&!this.pass(x-1,y-1)&&!this.pass(x+1,y-1)&&!this.lad[(y-1)*W+x]}
 ready(b){for(let j=0;j<b.h;j++)for(let i=0;i<b.w;i++)if(this.t[(b.y+j)*W+b.x+i])return false;let n=0;for(const c of this.cs)if(c.act&&c.act.k==='build'&&c.act.b===b.id)n++;if(n>=3)return false;if(b.paid)return true;const c=D.B[b.k].c;for(const g in c)if(this.stock[g]<c[g]){b.lack=g;return false}b.lack=0;return true}
 doing(c,dt){
  const a=c.act,b=a.b&&this.bi[a.b];
  switch(a.k){
  case'come':this.go(c,i=>this.bld[i]===this.bs[0].id,{k:'stroll'})||(c.act=null);c.think='好大的樹！';break;
  case'stroll':c.act=null;c.wait=.5+this.rnd()*2;break;
  case'forage':{a.t=(a.t||0)+dt;c.mv='work';if(a.t>7){c.n.food=Math.min(100,c.n.food+45);c.act=null;this.fx.push({k:'text',x:c.x+.5,y:c.y-.3,s:'野果'})}break}
  case'leave':this.stat.left++;this.remove(c);break;
  case'dig':{const i=a.i,o=this.ord[i],X=i%W,Y=i/W|0;if(!o){this.claim[i]=0;c.act=null;return}c.mv='dig';if(X!==c.x)c.dir=X>c.x?1:-1;c.aim=Y-c.y;const t=this.t[i];let sp=(c.sp==='mole'?1.7:1)*(c.lord?1.6:1)*(c.lord?1:.7+c.happy/170)*(this.stock.tool>=1?1.25:1);
   c.t+=dt*sp;const need=t?[0,1.5,3.2,4.5,5,5.5][t]||3:o===5?1.5:.9;c.pr=c.t/need;if(this.rnd()<dt*4)this.fx.push({k:'chip',x:X+.5,y:Y+.5,t});
   if(c.t>=need){c.t=0;c.pr=0;this.claim[i]=0;
    if(t){this.t[i]=0;this.seen[i]=1;if(t===2&&this.rnd()<.75)this.put('stone',1);if(t===3)this.put('ore',4);if(t===4)this.put('gold',3);if(t===5)this.put('crys',2);if(t>2)this.fx.push({k:'text',x:X+.5,y:Y,s:'+'+['','','','鐵礦 4','金砂 3','晶石 2'][t]});this.fx.push({k:'dig',x:X+.5,y:Y+.5,t});if(o===2)this.ord[i]=3;else this.ord[i]=0;if(this.tree[X]&&Y===this.surf[X]){this.tree[X]=0;this.put('wood',4)}this.spread([i]);if(o===2){this.claim[i]=c.id;this.ver++;return}}
    else if(o===3||o===4){if(this.stock.wood>=1){this.stock.wood--;if(o===3)this.lad[i]=1;else this.plat[i]=1}this.ord[i]=0;this.fx.push({k:'knock',x:X+.5,y:Y+.5})}
    else if(o===5){this.t[i]=1;this.ord[i]=0}else this.ord[i]=0;this.ver++;c.act=null;c.wait=0}break}
  case'build':{if(!b||b.done){c.act=null;return}if(!b.paid){if(!this.ready(b)){c.act=null;return}const k=D.B[b.k].c;for(const g in k)this.stock[g]-=k[g];b.paid=1}
   c.mv='build';c.dir=b.x+b.w/2>c.x+.5?1:-1;const cost=Object.values(D.B[b.k].c).reduce((p,q)=>p+q,0),need=4+cost*.32;b.prog+=dt*(c.lord?1.6:.7+c.happy/170)/need;if(this.rnd()<dt*2.5)this.fx.push({k:'knock',x:c.x+.5,y:c.y+.3});
   if(b.prog>=1){b.done=1;b.prog=1;this.ver++;c.act=null;this.fx.push({k:'built',x:b.x+b.w/2,y:b.y+b.h/2,w:b.w});this.say(`${D.B[b.k].n}蓋好了。`,'',b.x+b.w/2,b.y+b.h/2);if(D.B[b.k].store)this.capd=0}break}
  case'work':{if(!b||c.job!==b.id){c.act=null;return}const d=D.B[b.k],h=this.hour,svc=!!d.svc,end=(svc?20:17)+(this.laws.overtime?3:0);
   if(h>=end||h<(svc?9:6)||c.n.food<30||c.n.rest<8||c.sick&&this.rnd()<dt*.05){c.act=null;return}
   if(svc&&(c.n.fun<30||c.n.clean<30)&&this.rnd()<dt*.1){c.act=null;return}
   c.mv=svc?'serve':'work';if(!d.rec){if(b.k==='guard'&&this.rnd()<dt*.2)c.act=null;if(this.rnd()<dt*.2)c.dir*=-1;return}
   const r=d.rec;b.stop='';for(const g in r.i)if(this.stock[g]<r.i[g]){b.stop='缺'+D.goods[g].n;c.mv='idle';c.think='沒有'+D.goods[g].n+'可用';return}
   const og=Object.keys(r.o)[0];if(og&&this.stock[og]>=this.cap){b.stop='倉庫滿了';c.mv='idle';c.think='倉庫滿了';return}
   c.wt+=dt*this.prod(c,b.k)*(this.lakeNear(b)&&b.k==='farm'?1.25:1);b.wp=c.wt/r.s;
   if(c.wt>=r.s){c.wt=0;for(const g in r.i)this.stock[g]-=r.i[g];if(r.coin){this.earn('鑄幣',r.coin);this.fx.push({k:'coin',x:c.x,y:c.y,n:r.coin})}
    if(r.bonus)for(const g in r.bonus)if(this.rnd()<r.bonus[g]){this.put(g,1);this.fx.push({k:'text',x:c.x+.5,y:c.y-.5,s:'+'+D.goods[g].n})}
    if(og){c.carry=[og,r.o[og]];if(this.go(c,i=>{const e=this.bld[i];return e&&this.bi[e].done&&D.B[this.bi[e].k].store},{k:'haul'}))c.think='搬'+D.goods[og].n+'去倉庫';else{this.drop(c);c.act=null}}}break}
  case'haul':if(c.carry)this.fx.push({k:'text',x:c.x+.5,y:c.y-.3,s:`+${c.carry[1]} ${D.goods[c.carry[0]].n}`,m:1});this.drop(c);c.act=null;c.wait=0;break;
  case'use':{if(!b||!b.done){c.act=null;return}const s=D.B[b.k].svc;
   if(!a.on){const g=s.use&&s.use.find(g=>this.sell(g)),p=s.need==='food'&&this.laws.ration?0:this.price(s.price);if(b.use>=s.cap||(s.use&&!g)||c.money<p||!b.n){c.act=null;this.stroll(c);return}
    if(g)this.stock[g]--;c.money-=p;b.use++;a.on=1;a.t=s.dur;a.g=g;if(p){const own=b.own&&this.ci[b.own];b.rev+=p;if(own){const t=Math.min(p,Math.round(p*.4)+(g?D.goods[g].v:0));own.money+=p-t;this.earn('營業稅',t)}else this.earn('服務收入',p);this.fx.push({k:'coin',x:c.x,y:c.y,n:p})}}
   c.mv={food:'eat',fun:'cheer',clean:'bathe'}[s.need]||'idle';a.t-=dt;if(a.t<=0){b.use=Math.max(0,b.use-1);if(s.need==='heal'){c.hp=c.mhp;c.sick=0}else c.n[s.need]=Math.min(100,c.n[s.need]+s.add*(a.g==='bread'?1.3:1)*(b.k==='bath'&&this.lakeNear(b)?1.25:1));if(a.g==='bread')c.n.fun=Math.min(100,c.n.fun+6);c.act=null;c.wait=0;c.think=''}break}
  case'sleep':{c.mv='sleep';const h=this.hour,q=b?D.B[b.k].cozy:12;c.n.rest=Math.min(b?100:62,c.n.rest+dt*(1.5+q*.022));if((h>=6&&h<20&&c.n.rest>(b?55:35))||(c.n.rest>=100&&h>=6&&h<20)){c.act=null;c.wait=this.rnd()*2}break}
  case'steal':{const n=Math.min(this.gold,this.ri(12,22));if(n>0){this.pay('失竊',n);c.money+=n;this.say(`${c.name}沒錢吃飯，偷了國庫 ${n} 枚。`,'bad',c.x,c.y)}c.act=null;break}
  default:c.act=null}}
 // ── 戰鬥 ──
 fighter(c){return c.lord||(c.job&&this.bi[c.job]&&this.bi[c.job].k==='guard')||this.laws.militia||c.tr.includes('brave')}
 alarm(c,dt){
  let e=null,bd=1e9;for(const o of this.es){const d=Math.abs(o.x-c.x)+Math.abs(o.y-c.y)*1.5;if(d<bd){bd=d;e=o}}
  if(!e)return false;const f=this.fighter(c),duty=c.lord||(c.job&&this.bi[c.job]&&this.bi[c.job].k==='guard')||this.laws.militia;
  if(f&&c.hp>25&&(duty||bd<6)){
   if(Math.abs(e.x-c.x)<1.3&&Math.abs(e.y-c.y)<1.3){this.release(c);c.path=[];c.mv='fight';c.dir=e.x>=c.x?1:-1;if(c.cd<=0){c.cd=.8;const g=c.job&&this.bi[c.job]&&this.bi[c.job].k==='guard';this.hurtE(e,(c.lord?13:g?10:5)*(c.sp==='hog'?1.35:1)*(this.stock.tool>=1?1.2:1))}return true}
   if(c.cd<=0&&(!c.act||c.act.k!=='hunt'||!c.path.length)){this.release(c);const ex=Math.round(e.x),ey=Math.round(e.y);if(!this.go(c,i=>Math.abs(i%W-ex)<=1&&Math.abs((i/W|0)-ey)<=1,{k:'hunt'})){c.act=null;c.cd=1;return false}c.cd=.7}
   if(c.path.length){this.walk(c,dt,3.8);return true}return false}
  if(bd<8&&c.cd<=0){this.release(c);c.cd=1.2;const[x]=this.cell(c),away=x>=e.x?1:-1;let k=0;this.go(c,i=>++k>30&&Math.abs(i%W-e.x)+Math.abs((i/W|0)-e.y)>9,{k:'stroll'},900);c.think='救命！'}
  if(c.path.length&&bd<10){this.walk(c,dt,4);return true}return false}
 release(c){if(c.act&&c.act.k==='use'&&c.act.on){const b=this.bi[c.act.b];if(b)b.use=Math.max(0,b.use-1)}this.drop(c);if(c.act&&c.act.k!=='hunt')c.act=null}
 hurtE(e,d){e.hp-=d;e.hit=.2;this.fx.push({k:'hit',x:e.x+.5,y:e.y+.4,n:Math.round(d)});if(e.hp<=0&&this.es.includes(e)){this.es=this.es.filter(o=>o!==e);this.stat.kills++;this.fx.push({k:'puff',x:e.x+.5,y:e.y+.5,n:12});const g=e.loot+(e.kind==='boss'?120:e.kind==='beetle'?0:8);if(g){this.earn('戰利品',g);this.fx.push({k:'coin',x:e.x,y:e.y,n:g})}if(e.kind==='beetle')this.put('crys',2);if(!this.es.length)this.say('敵人都解決了。','good')}}
 hurtC(c,d){c.hp-=d;this.fx.push({k:'hurt',x:c.x+.5,y:c.y+.4,n:Math.round(d)});if(c.hp<=0){if(c.lord){c.hp=40;c.act=null;this.unstick(c);this.say('城主受傷，被抬回大廳。','bad')}else if(c.hurt!==this.day&&this.rnd()<.7){c.hurt=this.day;c.hp=18;this.release(c);c.path=[];const b=this.bs[0];c.x=b.x+1+this.ri(0,2);c.y=b.y+b.h-1;c.home&&this.bi[c.home]&&(c.x=this.bi[c.home].x,c.y=this.bi[c.home].y+1);c.act=null;this.say(`${c.name}受了重傷，被抬回去休養。`,'bad')}else this.die(c,'在襲擊中喪命')}}
 raid(){const n=clamp(this.tier-1+Math.floor(this.day/8)+(this.tier>2?1:0),1,16),boss=this.tier>=3&&(this.stat.raids||0)%3===2;this.stat.raids=(this.stat.raids||0)+1;for(let i=0;i<n;i++){const x=this.raidSide<0?1+i%6:W-2-i%6;this.addE('weasel',x,this.surf[x]-1).wait=i*.7}if(boss){const x=this.raidSide<0?1:W-2;this.addE('boss',x,this.surf[x]-1)}
  this.raidDay=this.day+Math.max(4,6-(this.tier>3?1:0));this.warned=0;this.say(`${n+(boss?1:0)} 個黃鼠狼盜匪殺過來了${boss?'，匪首也在':''}！`,'bad',this.raidSide<0?4:W-5,18);this.fx.push({k:'raid'})}
 enemy(e,dt){
  e.cd-=dt;e.hit=Math.max(0,(e.hit||0)-dt);e.wait-=dt;if(e.wait>0)return;e.age=(e.age||0)+dt;
  if(e.kind!=='beetle'&&!e.out&&(e.hp<e.mhp*.22&&e.kind!=='boss'||e.loot>=45+this.tier*15||e.age>DAY*.8)){e.out=1;e.path=[]}
  let t=null,bd=1.35;for(const c of this.cs){const d=Math.max(Math.abs(c.x-e.x),Math.abs(c.y-e.y));if(d<bd){bd=d;t=c}}
  if(t&&!e.out){e.mv='fight';e.dir=t.x>=e.x?1:-1;if(e.cd<=0){e.cd=1;this.hurtC(t,e.atk)}return}
  const ci=Math.round(e.y)*W+Math.round(e.x);
  if(e.path.length){const nx=e.path[0],b=this.bld[nx]&&this.bi[this.bld[nx]];if(b&&b.k==='gate'&&b.done){e.mv='fight';e.dir=nx%W>=e.x?1:-1;if(e.cd<=0){e.cd=1;b.hp-=e.atk*1.6;this.fx.push({k:'knock',x:b.x+.5,y:b.y+1});if(b.hp<=0){this.say('城門被砸開了！','bad',b.x,b.y);this.killB(b)}}return}
   this.walk(e,dt,e.kind==='beetle'?1.8:e.kind==='boss'?1.7:1.8+(e.id*7%11)*.1);const s=this.bld[ci]&&this.bi[this.bld[ci]];if(s&&s.k==='spike'&&s.done&&e.sp!==s.id){e.sp=s.id;this.hurtE(e,16);s.hp-=9;if(s.hp<=0)this.killB(s)}else if(!s)e.sp=0;return}
  if(!this.stand(Math.round(e.x),Math.round(e.y))){if(this.pass(Math.round(e.x),Math.round(e.y)+1)){e.x=Math.round(e.x);e.y+=dt*8;return}}
  const s=(x,y)=>this.bfs(Math.round(e.x),Math.round(e.y),x,y);
  if(e.out){if(e.x<=2||e.x>=W-3){this.es=this.es.filter(o=>o!==e);if(e.loot)this.say(`盜匪帶著 ${e.loot} 枚逃走了。`,'bad');return}e.path=s(i=>i%W<=1||i%W>=W-2)||[];if(!e.path.length)e.wait=1;e.stuck=(e.stuck||0)+1;if(e.stuck>8)this.es=this.es.filter(o=>o!==e);return}
  if(e.kind==='beetle'){const c=this.cs.reduce((a,c)=>{const d=Math.abs(c.x-e.x)+Math.abs(c.y-e.y);return!a||d<a[1]?[c,d]:a},null);if(c&&c[1]<14){const q=Math.round(c[0].y)*W+Math.round(c[0].x);e.path=(s(i=>i===q,900)||[]).slice(0,3)}if(!e.path.length)e.wait=1.5;e.mv='idle';return}
  const hall=this.bs[0];if(this.bld[ci]===hall.id){e.mv='loot';if(e.cd<=0){e.cd=1;const n=Math.min(Math.max(0,Math.floor(this.gold)),6+this.tier*3);if(n>0){this.pay('失竊',n);e.loot+=n;this.fx.push({k:'text',x:e.x+.5,y:e.y-.3,s:`搶走 ${n}`,bad:1})}else e.out=1}return}
  const p=s(i=>this.bld[i]===hall.id);if(p&&p.length){e.path=p.length>12?p.slice(0,12):p}else{ // 進不去就砸最近的建築
   const q=s(i=>{const b=this.bld[i]&&this.bi[this.bld[i]];return b&&b.done&&b.k!=='spike'&&b.k!=='lamp'});if(q&&q.length)e.path=q;else{const b=this.bld[ci]&&this.bi[this.bld[ci]];if(b){e.mv='fight';if(e.cd<=0){e.cd=1;b.hp-=e.atk;if(b.hp<=0){this.say(`${D.B[b.k].n}被砸毀了！`,'bad',b.x,b.y);this.killB(b)}}}else e.out=1}}}
 towers(dt){if(!this.es.length)return;for(const b of this.bs)if(b.k==='tower'&&b.done){b.cd=(b.cd||0)-dt;if(b.cd>0)continue;let t=null,bd=9.5;const bx=b.x+.5,by=b.y;for(const e of this.es){const d=Math.hypot(e.x-bx,e.y-by);if(d<bd&&this.los(bx,by,e.x,e.y)){bd=d;t=e}}if(t){b.cd=1.3;this.fx.push({k:'bolt',x:bx+.5,y:by+.3,X:t.x+.5,Y:t.y+.5});this.hurtE(t,11)}}}
 los(x,y,X,Y){const n=Math.ceil(Math.hypot(X-x,Y-y)*2);for(let i=1;i<n;i++)if(!this.pass(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n)))return false;return true}
 // ── 給介面：現在最該注意的事 ──
 // 缺某種貨時，沿生產鏈往上找還沒蓋、現在蓋得起來的那一間
 source(g,dep){const mk=Object.keys(D.B).filter(k=>D.B[k].rec&&D.B[k].rec.o&&D.B[k].rec.o[g]);if(!mk.length||dep>4)return null;
  const own=mk.find(k=>this.bs.some(b=>b.k===k));if(!own)return mk.find(k=>D.B[k].t<=this.tier)||null;
  for(const i in D.B[own].rec.i||{})if(this.stock[i]<D.B[own].rec.i[i]){const u=this.source(i,(dep||0)+1);if(u)return u}return null}
 advice(){
  const a=[],n=this.pop,ps=this.people();const lack=this.bs.find(b=>!b.done&&!b.paid&&b.lack);
  if(this.danger)a.push(['有敵人入侵！','bad']);
  const sick=ps.filter(c=>c.sick).length;if(this.laws.closed&&n<this.beds&&n<10)a.push(['人越來越少，而你關著城門，不收新居民','law']);
  if(n>2){const f=ps.filter(c=>c.money<this.price(6)*2).length;if(f>n*.4&&this.happy<50)a.push([this.gold>n*this.laws.wage*1.5||this.laws.price>120?`${f} 人沒錢吃飯，加工資或降物價，不然會走光`:`${f} 人沒錢吃飯，發救濟金或降物價`,'law'])}
  {const h=this.hour,need=ps.filter(c=>{const b=c.job&&this.bi[c.job];return!(b&&b.own)}).length*this.laws.wage;if(h>12&&h<17&&n>4&&this.gold<need)a.push([`傍晚發薪要 ${need} 枚，國庫只有 ${Math.floor(this.gold)}：先降工資或緩蓋房子`,'law'])}
  if(sick)a.push(this.has('clinic')?[`${sick} 人生病，澡堂和診所要有人顧`,'']:this.tier<2?[`${sick} 人生病，讓他們洗澡、吃飽才會好`,this.bs.some(b=>b.k==='bath')?'':'bath']:[`${sick} 人生病，不治會死，快蓋診所`,'clinic']);
  if(this.warned&&!this.danger&&!this.bs.some(b=>['gate','tower','guard'].includes(b.k))&&this.stock.stone>=4)a.push([`盜匪明天從${this.raidSide<0?'西':'東'}邊來，在井口${this.raidSide<0?'西':'東'}邊設城門`,'gate']);
  if(!this.has('farm')&&!this.bs.some(b=>b.k==='farm'))a.push(['先挖出空間，蓋一塊蘑菇田','farm']);
  if(!this.bs.some(b=>b.k==='kitchen'))a.push(['沒有地方吃飯，蓋一間食堂','kitchen']);
  if(this.has('kitchen')&&this.stock.shroom+this.stock.bread<n*1.3){const e=this.bs.find(b=>b.k==='farm'&&(!b.done||(b.want&&b.n<b.want)));a.push(!e?['存糧快見底，多種蘑菇','farm']:!e.done?['存糧快見底，等新的蘑菇田蓋好','go',e.x+2,e.y+1]:['存糧快見底，蘑菇田缺人手：把別間的人數調低','go',e.x+2,e.y+1])}
  if(this.beds<n&&!this.bs.some(b=>!b.done&&!(b.far>3)&&D.B[b.k].beds))a.push([`${n-this.beds} 人沒有床，蓋窩居`,'nest']);
  if(!this.bs.some(b=>b.k==='lumber'))a.push(['木材會用完，在地面蓋伐木場','lumber']);
  if(this.stock.stone<10&&!this.bs.some(b=>b.k==='quarry')&&this.has('kitchen')&&this.has('farm'))a.push(['石材快用完了，在地底蓋採石場','quarry']);
  const sl=this.bs.find(b=>b.done&&b.sealed&&this.time-b.sealed>12);if(sl)a.unshift([`${D.B[sl.k].n}和大廳不通，沒人進得去：挖一條通道接過去`,'go',sl.x+sl.w/2,sl.y+sl.h/2]);
  if(this.oBad&&this.ord[this.oBad[1]*W+this.oBad[0]])a.push(['有標記挖不到：先從井道或房間旁邊挖過去','go',this.oBad[0],this.oBad[1]]);
  const far=this.bs.find(b=>!b.done&&b.far>3);if(far)a.push([`工人走不到${D.B[far.k].n}的工地，挖通道，或搭梯子、木板過去`,'go',far.x+far.w/2,far.y+far.h/2]);
  if(lack){const g=D.goods[lack.lack].n,u=this.source(lack.lack);const mk=this.bs.find(b=>D.B[b.k].rec&&D.B[b.k].rec.o&&D.B[b.k].rec.o[lack.lack]);a.push(u?[`${D.B[lack.k].n}缺${g}，蓋${D.B[u].n}來供應`,u]:this.has('market')?[`${D.B[lack.k].n}缺${g}，等生產或到貿易買進`,'trade']:mk&&!mk.done?[`${D.B[lack.k].n}缺${g}，等${D.B[mk.k].n}蓋好`,'go',mk.x+1,mk.y+1]:mk&&!mk.n?[`${D.B[lack.k].n}缺${g}，${D.B[mk.k].n}還沒有人手`,'go',mk.x+1,mk.y+1]:[`${D.B[lack.k].n}缺${g}，等${mk?D.B[mk.k].n:'工人'}慢慢補上`,'go',lack.x+1,lack.y+1])}
  if(!this.bs.some(b=>b.k==='bath'))a.push(['居民渾身是泥，蓋一間澡堂','bath']);
  if(this.unpaid)a.push(['發不出薪水：降工資、加稅或多出口','law']);
  const hire=this.bs.filter(b=>b.done&&b.want&&!b.n).length;const full=this.beds-n<1&&!this.bs.some(b=>!b.done&&!(b.far>3)&&D.B[b.k].beds),home=this.tier>1&&this.stock.stone>=12?'brick':'nest';if(full&&this.happy>=38)a.push([hire?`${hire} 間建築缺人手，多蓋住處讓人搬來`:'床位滿了，再蓋住處才會有人搬來',home]);else if(hire)a.push([`${hire} 間建築缺人手，等新居民搬來`,'']);
  if(!this.bs.some(b=>D.B[b.k].svc&&D.B[b.k].svc.need==='fun'))a.push(['下工後沒事做，蓋說書角','fiddle']);
  let cm=0;for(const c of ps)cm+=c.money;if(cm>this.gold*2.5&&cm>600)a.push(['錢都在居民口袋裡：加稅、漲價或開更多店','law']);
  if(!this.bs.some(b=>b.k==='market')){const y=this.hist[this.hist.length-1],d=y?Object.values(y.l).reduce((p,q)=>p+q,0):0;a.push([d<0?`昨天國庫少了 ${-d} 枚，蓋貿易站賣東西賺外面的錢`:'多的貨可以賣，在地面蓋貿易站','market'])}
  const nx=D.tiers[this.tier+1];if(nx){const mk=nx.b.filter(k=>!this.bs.some(b=>b.k===k)&&D.B[k].t<=this.tier),m=nx.b.filter(k=>!this.has(k)).map(k=>D.B[k].n);if(mk.length)a.push([`升「${nx.n}」還缺${D.B[mk[0]].n}，點這裡去蓋`,mk[0]]);else a.push([`升「${nx.n}」：${this.pop<nx.pop?`居民 ${this.pop}/${nx.pop}　`:''}${this.happy<nx.happy?`幸福 ${Math.round(this.happy)}/${nx.happy}　`:''}${m.length?'還缺'+m.join('、'):''}`,'tier'])}else if(!this.won)a.push(['蓋起樹心聖殿，完成建國','heart']);
  return a}
}
R.Sim=Sim;if(typeof module!=='undefined')module.exports=Sim;
})(typeof window!=='undefined'?window:globalThis);
