// 根下城：介面、操作、存檔、主迴圈
(function(R){
const D=R.D,A=R.A,V=R.V,Sim=R.Sim,Snd=R.Snd,{W,H}=D,$=s=>document.getElementById(s),KEY='rootcity-1';
let S=null,playing=false,speed=1,tool=null,build=null,cat='live',panel=null,subOpen='',touch=matchMedia('(pointer:coarse)').matches,shown=0,mouse=[0,0];
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const ico=(k,z)=>{const c=A.icon(k,z||64);return c};
const put=(e,...n)=>{e.append(...n);return e};
const fmt=n=>Math.round(n).toLocaleString('en-US');
// ── 底部工具列 ──
const TOOLS=[['dig','挖掘','dig'],['build','建造','build'],['people','居民','people'],['law','法令','law'],['trade','貿易','trade'],['book','帳本','book']];
const DIG=[['dig','挖開',1],['shaft','井道',2],['ladder','梯子',3],['plat','木板',4],['fill','填土',5],['undo','取消',0],['raze','拆除',-1]];
const TIP={dig:'框出要挖的範圍，雜工會自己去挖',shaft:'直的往下拉，邊挖邊裝梯子（每格 1 木材）',ladder:'在挖開的地方裝梯子（每格 1 木材）',plat:'橫的拉一條木板，可以站、可以蓋房子（每格 1 木材）',fill:'把地下的空格填回泥土',undo:'取消還沒做的挖掘標記',raze:'點建築、梯子或木板拆掉，退回一半材料'};
for(const[k,n,i]of TOOLS){const b=put(el('button'),ico(i),n);b.dataset.k=k;b.onclick=()=>{Snd.play('ui');dock(k)};$('dock').append(b)}
function dock(k){
 if(k==='dig'||k==='build'){const same=subOpen===k;closeSub();if(same){setTool(null);return}closePanel();subOpen=k;if(k==='dig'){digBar();setTool('dig')}else{setTool(null);buildBar()}mark();return}
 closeSub();setTool(null);if(panel&&panel.k===k)closePanel();else open(k);mark()}
function mark(){for(const b of $('dock').children)b.classList.toggle('on',b.dataset.k===subOpen||!!(panel&&panel.k===b.dataset.k))}
function closeSub(){subOpen='';$('sub').hidden=true;mark();layout()}
function digBar(){const s=$('sub');s.className='';s.innerHTML='';for(const[k,n]of DIG){const b=put(el('button'),ico(k),n);b.dataset.k=k;b.onclick=()=>{Snd.play('ui');setTool(k)};s.append(b)}s.hidden=false;layout()}
const thumbs={};function thumb(k){if(thumbs[k])return thumbs[k];const d=D.B[k],c=A.building({k,w:d.w,h:d.h,id:1},!!d.sky||['tower','gate'].includes(k),.5);return thumbs[k]=c}
const clone=c=>{const k=A.mk(c.width,c.height);k.getContext('2d').drawImage(c,0,0);return k};
function buildBar(){const s=$('sub');s.className='b';s.innerHTML='';const t=el('div');t.id='tabs';for(const[k,n]of D.cats){const b=el('button',cat===k?'on':'',n);b.onclick=()=>{cat=k;Snd.play('ui');buildBar()};t.append(b)}
 const l=el('div');l.id='bl';const info=el('div');info.id='bd';info.textContent=touch?'點一種建築，拖動畫面對準位置':'選一種建築，再點要蓋的地方。還沒挖開也能蓋，雜工會先挖。';
 for(const k in D.B){const d=D.B[k];if(d.cat!==cat||d.t>5)continue;const lock=d.t>S.tier,b=el('button',lock?'lock':'');put(b,clone(thumb(k)),el('span','',d.n));const c=el('div','co');if(lock)c.append(D.tiers[d.t].n+'解鎖');else for(const g in d.c)c.append(put(el('span',S.stock[g]<d.c[g]?'no':''),ico(g,32),String(d.c[g])));b.append(c);b.onmouseenter=()=>info.textContent=d.d;b.onclick=()=>{if(lock){info.textContent=d.d;Snd.play('no');return}Snd.play('ui');pickB(k)};l.append(b)}
 put(s,info,t,l);s.hidden=false;layout()}
function hint(k,go){const q=suggest(k);V.hint=q?{k,x:q[0],y:q[1]}:null;if(q&&go){const d=D.B[k],X=V.sx(q[0]+d.w/2),Y=V.sy(q[1]+d.h/2);if(X<120||X>innerWidth-120||Y<90||Y>innerHeight-210)V.look(q[0]+d.w/2,q[1]+d.h/2+1)}}
function pickB(k){closeSub();setTool('b:'+k);build=k;if(touch){V.ghost={k,x:0,y:0,err:''};$('put').hidden=false;const q=suggest(k),d=D.B[k];if(!q)setTimeout(()=>note('附近沒有合適的位置，先用「挖掘」的井道往下挖'));if(q){V.fly=null;V.cam.x=q[0]+d.w/2;V.cam.y=q[1]+d.h/2+V.h*.07/V.cam.z;V.clamp()}centerGhost()}else{hint(k,1);moveGhost(mouse[0],mouse[1])}if(!touch&&!V.hint)setTimeout(()=>note('附近沒有合適的位置，先用「挖掘」的井道往下挖'));note(D.B[k].d+(touch?'　拖動畫面對準，再按「蓋在這裡」':'　點虛線框就蓋，也可以自己找綠框'));layout()}
// 手機：先把鏡頭帶到離大廳最近、接得上通道的合適位置
function suggest(k){const d=D.B[k],h=S.bs[0];let r=null,bd=1e9;const m=S.walkable();if(d.cat==='def'&&k!=='guard'){let lx=-1;for(let x=0;x<W;x++)if(S.lad[S.surf[x]*W+x]&&(lx<0||Math.abs(x-h.x)<Math.abs(lx-h.x)))lx=x;if(lx>=0)for(let o=2;o<16;o++){const x=S.raidSide<0?lx-o-d.w+1:lx+o,y=S.surf[Math.max(0,Math.min(W-1,x))]-d.h;if(!S.can(k,x,y)&&S.reach(k,x,y))return[x,y]}}for(let y=2;y<H-6;y++)for(let x=2;x<W-d.w-2;x++){const e=Math.abs(x+d.w/2-h.x-2.5)+Math.abs(y+d.h-h.y-h.h)*1.4;if(e>=bd)continue;const f=y+d.h-1;if(!m[f*W+x-1]&&!m[f*W+x+d.w])continue;if(S.can(k,x,y)||!S.reach(k,x,y))continue;bd=e;r=[x,y]}return r}
function setTool(k){tool=k;build=null;V.ghost=null;V.hint=null;V.sketch=null;$('put').hidden=true;document.body.style.cursor=k?'crosshair':'';for(const b of $('sub').children)b.classList.toggle('on',b.dataset.k===k);if(k&&TIP[k])note(TIP[k]);else noteT=0;layout()}
let noteT=0,noteS='';function note(s){noteS=s;noteT=performance.now()+6000;adv()}
function layout(){const h=!$('sub').hidden||!$('put').hidden;$('feed').style.display=h&&innerWidth<821?'none':'';$('adv').style.bottom=h?($('put').hidden?$('sub').offsetHeight:58)+(innerWidth<821?84:100)+'px':''}
// ── 放置 ──
function moveGhost(px,py){const d=D.B[build],[x,y]=V.toW(px,py),gx=Math.floor(x-d.w/2+.5),gy=Math.floor(y-d.h/2+.5),h=V.hint,m=V.fly||V.slid?6:0;if(h&&h.k===build&&x>=h.x-m&&x<h.x+d.w+m&&y>=h.y-m&&y<h.y+d.h+m)place0(h.x,h.y);else place0(gx,gy)}
let rk='',rv=true;function okAt(k,x,y){const q=k+x+','+y+','+S.ver+','+S.bs.length;if(q!==rk){rk=q;rv=S.reach(k,x,y)}return rv}
function place0(x,y){let e=S.can(build,x,y);if(e&&/下面要有|超出/.test(e)){for(const o of[1,-1,2,3,-2])if(!S.can(build,x,y+o)){y+=o;e='';break}}V.ghost={k:build,x,y,err:e,warn:!e&&!okAt(build,x,y)};$('putOk').disabled=!!e}
function centerGhost(){moveGhost(V.w/2,V.h*.43)}
function confirmB(){if(!touch)moveGhost(mouse[0],mouse[1]);const q=V.ghost;if(!q)return;const e=S.place(build,q.x,q.y);if(e){Snd.play('no');note(e);return}Snd.play('place');noteT=0;const c=D.B[build].c;const lack=Object.keys(c).filter(k=>S.stock[k]<c[k]).map(k=>D.goods[k].n);if(lack.length)note(`已排入，等${lack.join('、')}夠了才會動工`);if(touch){setTool(null)}else{V.slid=0;hint(build);moveGhost(mouse[0],mouse[1])}}
$('putOk').onclick=confirmB;$('putNo').onclick=()=>{Snd.play('ui');setTool(null)};
// ── 指標操作 ──
const cv=$('cv'),ptr=new Map();let drag=null,pinch=null;
const cellAt=(x,y)=>{const[a,b]=V.toW(x,y);return[Math.floor(a),Math.floor(b)]};
function snap(a,b){if(tool==='shaft'||tool==='ladder')return[a[0],b[1]];if(tool==='plat')return[b[0],a[1]];if(tool==='raze')return b;return[a[0]+Math.max(-24,Math.min(24,b[0]-a[0])),a[1]+Math.max(-24,Math.min(24,b[1]-a[1]))]}
cv.addEventListener('pointerdown',e=>{if(!playing)return;Snd.init();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);touch=e.pointerType==='touch';V.slid=V.fly?1:0;V.fly=null;
 if(ptr.size===2){drag=null;V.sketch=null;const[a,b]=[...ptr.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:V.cam.z,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}
 const pan=!tool||tool.startsWith('b:')||e.button===1||e.button===2;drag={x:e.clientX,y:e.clientY,cx:V.cam.x,cy:V.cam.y,pan,moved:false,b:e.button};if(!pan){const c=cellAt(e.clientX,e.clientY);V.sketch={a:c,b:c,bad:tool==='raze'}}});
cv.addEventListener('pointermove',e=>{mouse=[e.clientX,e.clientY];if(!playing)return;if(ptr.has(e.pointerId))ptr.set(e.pointerId,[e.clientX,e.clientY]);
 if(pinch&&ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];zoomAt(m[0],m[1],pinch.z*d/pinch.d);V.cam.x-=(m[0]-pinch.m[0])/V.cam.z;V.cam.y-=(m[1]-pinch.m[1])/V.cam.z;pinch.m=m;V.clamp();if(build)centerGhost();return}
 if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;if(drag.pan){if(drag.moved){V.follow=0;V.cam.x=drag.cx-(e.clientX-drag.x)/V.cam.z;V.cam.y=drag.cy-(e.clientY-drag.y)/V.cam.z;V.clamp()}}else if(V.sketch)V.sketch.b=snap(V.sketch.a,cellAt(e.clientX,e.clientY))}
 if(build){if(touch)centerGhost();else moveGhost(e.clientX,e.clientY)}});
const up=e=>{ptr.delete(e.pointerId);if(pinch){if(!ptr.size)pinch=null;drag=null;return}const d=drag;drag=null;if(!d||!playing)return;
 if(d.b===2&&!d.moved){if(tool){closeSub();setTool(null)}return}
 if(d.pan){if(d.moved)return;if(build){if(touch){const[x,y]=V.toW(e.clientX,e.clientY),[a,b]=V.toW(V.w/2,V.h*.43);V.cam.x+=x-a;V.cam.y+=y-b;V.clamp();centerGhost()}else confirmB();return}pick(e.clientX,e.clientY);return}
 const q=V.sketch;V.sketch=null;if(!q)return;let n=0,err='';const o=DIG.find(a=>a[0]===tool)[2];
 if(o===-1){err=S.raze(q.b[0],q.b[1]);n=err?0:1}else for(let y=Math.min(q.a[1],q.b[1]);y<=Math.max(q.a[1],q.b[1]);y++)for(let x=Math.min(q.a[0],q.b[0]);x<=Math.max(q.a[0],q.b[0]);x++)if(S.order(x,y,o))n++;
 if(n){Snd.play('place');if(o>0){S.digs();let f=0;for(let y=Math.min(q.a[1],q.b[1]);y<=Math.max(q.a[1],q.b[1]);y++)for(let x=Math.min(q.a[0],q.b[0]);x<=Math.max(q.a[0],q.b[0]);x++)f+=S.oFar[y*W+x];if(f)note('紅色的地方挖不到，先從井道或房間旁邊挖過去')}}else{Snd.play('no');note(err||({1:'這裡沒有可以挖的土，或上面有建築靠它撐著',2:'這裡不能開井道',3:'梯子要裝在已挖開的地方',4:'木板要裝在空的地方',5:'只能填地下的空格',0:'這裡沒有標記'}[o]))}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);drag=pinch=null;V.sketch=null});cv.addEventListener('contextmenu',e=>e.preventDefault());
function zoomAt(x,y,z){const a=V.toW(x,y);V.cam.z=z;V.clamp();const b=V.toW(x,y);V.cam.x+=a[0]-b[0];V.cam.y+=a[1]-b[1];V.clamp()}
cv.addEventListener('wheel',e=>{e.preventDefault();if(!playing)return;V.fly=null;zoomAt(e.clientX,e.clientY,V.cam.z*Math.exp(-e.deltaY*.0014));if(build)moveGhost(e.clientX,e.clientY)},{passive:false});
// 觸控按鈕在放開手指時就反應：剛甩動完畫面，瀏覽器會吞掉第一下點擊
let pb=null;const HB='#dock button,#sub button,#put button,#spd button,#adv';
addEventListener('pointerdown',e=>{const b=e.pointerType==='touch'&&e.target.closest&&e.target.closest(HB);pb=b?{b,x:e.clientX,y:e.clientY}:null},true);
addEventListener('pointercancel',()=>{pb=null},true);
addEventListener('pointerup',e=>{const p=pb;pb=null;if(!p||Math.hypot(e.clientX-p.x,e.clientY-p.y)>14||p.b.disabled)return;tapT=performance.now();tapXY=[e.clientX,e.clientY];p.b.click()},true);
let tapT=-1e4,tapXY=[0,0];addEventListener('click',e=>{if(e.isTrusted&&e.detail&&performance.now()-tapT<500&&Math.hypot(e.clientX-tapXY[0],e.clientY-tapXY[1])<16){e.stopImmediatePropagation();e.preventDefault()}},true);
const keys={};addEventListener('keydown',e=>{if(!playing||e.target.tagName==='INPUT')return;keys[e.key.toLowerCase()]=1;if(e.key===' '){e.preventDefault();setSpeed(speed?0:lastSp)}else if(e.key==='Escape'){if(tool||subOpen){closeSub();setTool(null)}else closePanel()}else if('124'.includes(e.key))setSpeed(+e.key);else if(e.key==='b')dock('build');else if(e.key==='g')dock('dig')});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
function pick(px,py){const[x,y]=V.toW(px,py);let c=null,bd=.75;for(const o of S.cs){const d=Math.hypot(o.x+.5-x,o.y+.45-y);if(d<bd){bd=d;c=o}}if(c){open('cit',c.id);return}const i=Math.floor(y)*W+Math.floor(x),b=y>=0&&S.bld[i]&&S.bi[S.bld[i]];if(b){open('bld',b.id);return}
 if(x>=0&&x<W&&y>=0&&y<H&&S.t[i]>1&&S.seen[i]!==2){const t=S.t[i];note(D.TN[t]+['','','：挖開得到石材','：挖開得到 4 份鐵礦','：挖開得到 3 份金砂','：挖開得到 2 份晶石','：挖不動'][t])}closePanel()}
// ── 面板 ──
function open(k,id){panel={k,id};V.sel=k==='cit'?{c:id}:k==='bld'?{b:id}:null;if(k!=='cit')V.follow=0;$('panel').hidden=false;$('pb').scrollTop=0;Snd.play('ui');closeSub();draw(true);mark();if(innerWidth<821&&(k==='bld'||k==='cit')){const o=k==='bld'?S.bi[id]:S.ci[id];if(o&&V.sy(o.y+1)>V.h*.4)V.look(V.cam.x,o.y+V.h*.22/V.cam.z)}$('adv').style.visibility=innerWidth<821?'hidden':'';$('feed').style.visibility=innerWidth<821?'hidden':''}
function closePanel(){panel=null;V.sel=null;V.follow=0;$('panel').hidden=true;$('adv').style.visibility=$('feed').style.visibility='';mark()}
$('px').onclick=()=>{Snd.play('ui');closePanel()};
const stepper=(v,f,m)=>{const s=el('div','stp'),i=el('i','',String(v()));for(const d of[-1,1]){const b=el('button','',d<0?'−':'+');b.onclick=()=>{f(d);i.textContent=v();Snd.play('ui');if(m)m()};if(d<0)s.append(b,i);else s.append(b)}return s};
const row=(a,...b)=>put(el('div','row'),el('b','',a),...b);
const face=h=>h>=55?'smile':h>=35?'meh':'sad';
const costum=c=>c.lord?'lord':c.job&&S.bi[c.job]?S.bi[c.job].k:'';
const jobN=c=>c.lord?'城主':c.leaving?'已離職':c.job&&S.bi[c.job]?D.B[S.bi[c.job].k].n:'雜工';
let live=[];
function draw(full){
 if(!panel)return;const p=$('pb'),t=$('pt');if(!full){for(const f of live)f();return}live=[];p.innerHTML='';const k=panel.k,upd=(e,f)=>{live.push(()=>{const v=f();if(e._v!==v){e._v=v;e.innerHTML=v}});live[live.length-1]();return e};
 if(k==='bld'){const b=S.bi[panel.id];if(!b){closePanel();return}const d=D.B[b.k];t.textContent=d.n;p.append(el('p','',d.d));p.append(upd(el('p','warn'),()=>b.sealed?'和大廳不通，沒人進得去。用「挖掘」挖一條通道接過去。':!b.done&&b.far>3?'工人走不到這個工地。挖通道，或搭梯子、木板過去。':''));live.push(()=>{if(!S.bi[b.id])closePanel()});
  if(!b.done){p.append(upd(el('p'),()=>{if(b.done){setTimeout(()=>panel&&panel.id===b.id&&draw(true));return''}const c=d.c;return b.paid?`施工中 ${Math.round(b.prog*100)}%`:'需要：'+Object.keys(c).map(g=>`${D.goods[g].n} ${Math.min(c[g],Math.floor(S.stock[g]))}/${c[g]}`).join('、')}))}
  else{if(d.job)p.append(row('人手',upd(el('span'),()=>b.sealed?'進不去':`${b.n||0} 人在職`),stepper(()=>b.want,q=>{b.want=Math.max(0,Math.min(d.job,b.want+q));S.manage()})));
   if(d.rec){const s=g=>Object.keys(g).map(x=>D.goods[x].n+' '+g[x]).join('＋');p.append(row('一份工',el('span','',(s(d.rec.i)?s(d.rec.i)+' → ':'')+(s(d.rec.o)||d.rec.coin+' 枚錢'))));p.append(upd(el('p'),()=>b.stop?`<span class="neg">停工：${b.stop}</span>`:''))}
   if(d.svc){p.append(row('價格',upd(el('span'),()=>d.svc.need==='food'&&S.laws.ration?'免費':S.price(d.svc.price)+' 枚')),row('座位',upd(el('span'),()=>`${b.use} / ${d.svc.cap}`)),row('今天營收',upd(el('span'),()=>b.rev+' 枚')),row('昨天營收',upd(el('span'),()=>(b.rev0||0)+' 枚')));if(b.own&&S.ci[b.own])p.append(row('老闆',el('span','',S.ci[b.own].name)))}
   if(d.beds)p.append(row('住戶',upd(el('span'),()=>`${(S.oc&&S.oc[b.id])||0} / ${d.beds}`)),row('每人每天房租',upd(el('span'),()=>S.price(d.rent)+' 枚')));
   if(d.store)p.append(row('每種貨物上限',upd(el('span'),()=>S.cap)));
   if(b.k==='market'){const x=el('button','','設定買賣');x.onclick=()=>open('trade');p.append(x)}
   if(b.k==='hall')p.append(row('國庫',upd(el('span'),()=>fmt(S.gold)+' 枚')));
   const w=el('div');live.push(()=>{const l=S.cs.filter(c=>c.job===b.id||c.home===b.id).slice(0,6),q=l.map(c=>c.id).join();if(w._q!==q){w._q=q;w.innerHTML='';l.forEach(c=>w.append(cit(c)))}});live[live.length-1]();p.append(w)}
  if(b.k!=='hall'){const x=el('button','',b.done?'拆除（退一半材料）':'取消施工');x.style.marginTop='8px';x.onclick=()=>{const e=S.raze(b.x,b.y);if(e){note(e);Snd.play('no')}else{Snd.play('place');closePanel()}};p.append(x)}}
 else if(k==='cit'){const c=S.ci[panel.id];if(!c){closePanel();return}t.textContent=c.name;live.push(()=>{if(!S.ci[c.id])closePanel()});const f=el('button','tg','跟著看');f.onclick=()=>{V.follow=V.follow?0:c.id;f.classList.toggle('on',!!V.follow)};
  p.append(row(`${D.sp[c.sp].n}，${D.sp[c.sp].d}`,f));p.append(upd(el('p'),()=>c.think?'「'+c.think+'」':'「……」'));
  if(!c.lord){p.append(row('工作',upd(el('span'),()=>jobN(c))),row('口袋裡的錢',upd(el('span'),()=>c.money+' 枚')),row('住在',upd(el('span'),()=>c.home&&S.bi[c.home]?D.B[S.bi[c.home].k].n:'沒有床')));
   for(const n in D.needs){if((n==='cloth'&&S.tier<2)||(n==='lux'&&S.tier<4))continue;const r=el('div','need',`<span>${D.needs[n]}</span><u><i></i></u><span></span>`);live.push(()=>{const v=Math.round(c.n[n]);r.children[2].textContent=v;const i=r.querySelector('i');i.style.width=v+'%';i.style.background=v>50?'#7fae4a':v>25?'#e0a83a':'#cf5540'});live[live.length-1]();p.append(r)}
   p.append(upd(el('h3'),()=>`幸福 ${Math.round(c.happy)}`),upd(el('div','why'),()=>c.why.slice(0,10).map(w=>`<span class="${w[1]<0?'n':''}">${w[0]} ${w[1]>0?'+':'−'}${Math.abs(w[1])}</span>`).join('')));p.append(el('h3','','個性'));for(const q of c.tr)p.append(el('p','',`${D.traits[q].n}：${D.traits[q].d}`))}
  else p.append(el('p','','城主不領薪水，會親自挖土、蓋房子，也會帶頭打盜匪。'))}
 else if(k==='people'){t.textContent='居民';p.append(upd(el('div','big2'),()=>`<div>人口<b>${S.pop} / ${S.beds} 床</b></div><div>平均幸福<b>${Math.round(S.happy)}</b></div>`));p.append(row('至少留幾個雜工',stepper(()=>S.reserve,q=>{S.reserve=Math.max(0,Math.min(20,S.reserve+q));S.manage()})));p.append(el('p','','雜工負責挖土和蓋房子，其他人自動補進缺人的建築。'));
  p.append(el('h3','','全城共同影響'),upd(el('div','why'),()=>(S.gm||[]).map(w=>`<span class="${w[1]<0?'n':''}">${w[0]} ${w[1]>0?'+':'−'}${Math.abs(w[1])}</span>`).join('')||'目前沒有'));p.append(el('h3','','從最不開心的排起'));for(const c of S.people().sort((a,b)=>a.happy-b.happy).slice(0,40))p.append(cit(c))}
 else if(k==='law'){t.textContent='法令';const L=S.laws;const sl=(n,key,a,b,st,f,u)=>{const x=el('div','law'),r=el('input');r.type='range';r.min=a;r.max=b;r.step=st;r.value=L[key];const v=el('span');const s=el('small');const up=()=>{v.textContent=L[key]+u;s.textContent=f()};r.oninput=()=>{L[key]=+r.value;S.mods();up()};up();put(x,row(n,v),r,s);p.append(x)};
  p.append(upd(el('div','big2'),()=>{let m=0;for(const c of S.people())m+=c.money;return`<div>國庫<b>${fmt(S.gold)}</b></div><div>居民口袋<b>${fmt(m)}</b></div>`}));
  sl('每日工資','wage',8,40,1,()=>`每天傍晚發給所有居民，全城約 ${fmt(S.pop*L.wage)} 枚。`,' 枚');sl('物價','price',50,200,10,()=>'食堂、澡堂、房租等一起調。太貴的話窮人會消費不起。','%');sl('財產稅','tax',0,40,1,()=>`每天抽走存款超過 ${L.floor} 枚的部分。稅越重越不開心。`,'%');sl('免稅額','floor',0,400,20,()=>'存款低於這個數字不用繳稅。',' 枚');sl('救濟金','relief',0,60,5,()=>L.relief?`每天把窮人的存款補到 ${L.relief} 枚。`:'目前不發。',' 枚');
  for(const q in D.laws){const d=D.laws[q],lk=d.t>S.tier,x=el('div','law'+(L[q]?' on':'')+(lk?' lk':'')),b=el('button','tg'+(L[q]?' on':''),lk?D.tiers[d.t].n+'解鎖':L[q]?'施行中':'施行');b.disabled=lk;b.onclick=()=>{L[q]=L[q]?0:1;if(q==='private'&&!L[q])for(const o of S.bs)if(o.own){S.ci[o.own]&&(S.ci[o.own].money+=Math.min(Math.max(0,Math.floor(S.gold)),S.value(o)),S.pay('收購店面',Math.min(Math.max(0,Math.floor(S.gold)),S.value(o))));o.own=0}S.mods();Snd.play('place');const y=p.scrollTop;draw(true);p.scrollTop=y};put(x,row(d.n,b),el('small','',d.d));if(q==='private'&&!lk)x.append(upd(el('small'),()=>{const v=S.bs.filter(b=>b.done&&!b.own&&D.B[b.k].svc&&D.B[b.k].svc.need!=='heal').map(b=>S.value(b)),n=S.bs.filter(b=>b.own).length;return`民營店 ${n} 間。最有錢的居民有 ${Math.max(0,...S.people().map(c=>c.money))} 枚，要 ${v.length?Math.min(...v):'—'} 枚才買得起最便宜的店（另外會留 10 枚生活費）。`}));p.append(x)}}
 else if(k==='trade'){t.textContent='貿易';p.append(el('p','',S.has('market')?'商隊每天上午十點左右到。庫存高於「留」就賣掉多的，低於「補」就買進。':'要先在地面蓋貿易站，並且有人顧，商隊才會來。'));for(const g of D.GK){const r=S.rule[g],q=D.goods[g];const x=el('div','law');const h=row(q.n);h.prepend(ico(g));h.append(upd(el('span'),()=>`存 ${Math.floor(S.stock[g])}　賣價 ${(q.v*S.dem[g]).toFixed(1)}`));x.append(h);
   const mkR=(on,val,n)=>{const b=el('button','tg'+(r[on]?' on':''),n);b.onclick=()=>{r[on]=r[on]?0:1;if(r.sell&&r.buy&&r.want>r.keep)r.want=r.keep;if(on==='buy'&&r.buy&&!r.want)r.want=10;b.classList.toggle('on',!!r[on]);Snd.play('ui');s.querySelector('i').textContent=r[val]};const s=stepper(()=>r[val],d=>{r[val]=Math.max(0,Math.min(400,r[val]+d*10));if(r.sell&&r.buy&&r.want>r.keep)r[val]=val==='want'?r.keep:r.want});return[b,s]};
   const a=mkR('sell','keep','賣'),c=mkR('buy','want','買');x.append(put(el('div','row tr'),a[0],el('span','','留'),a[1],c[0],el('span','','補'),c[1]));p.append(x)}}
 else if(k==='book'){t.textContent='帳本';p.append(upd(el('div','big2'),()=>{let m=0;for(const c of S.people())m+=c.money;return`<div>國庫<b>${fmt(S.gold)}</b></div><div>居民口袋<b>${fmt(m)}</b></div>`}));
  const ds=S.hist.slice(-3).reverse(),ks=new Set(Object.keys(S.today));ds.forEach(d=>Object.keys(d.l).forEach(q=>ks.add(q)));const f=n=>n?`<td class="${n>0?'pos':'neg'}">${n>0?'+':'−'}${fmt(Math.abs(n))}</td>`:'<td>0</td>',tot=l=>Object.values(l).reduce((a,b)=>a+b,0);const av=q=>Math.abs(S.today[q]||0)+ds.reduce((a,d)=>a+Math.abs(d.l[q]||0),0);
  p.append(upd(el('div'),()=>`<table><tr><th>收支</th><th>今天</th>${ds.map(d=>`<th>第 ${d.d} 天</th>`).join('')}</tr>${[...ks].sort((a,b)=>av(b)-av(a)).map(q=>`<tr><td>${q}</td>${f(S.today[q]||0)}${ds.map(d=>f(d.l[q]||0)).join('')}</tr>`).join('')}<tr><td>合計</td>${f(tot(S.today))}${ds.map(d=>f(tot(d.l))).join('')}</tr></table>`));
  p.append(el('p','','薪水要靠居民花錢流回來。國庫一直少，就看看錢是卡在居民口袋，還是沒有地方可花。'));
  p.append(el('h3','','最近的事'));for(const n of S.news.slice(0,20)){const x=el('p','',`第 ${n.d} 天　${n.s}`);if(n.k==='bad')x.className='neg';p.append(x)}}
 else if(k==='goal'){t.textContent=`繁榮：${D.tiers[S.tier].n}`;for(let i=2;i<=5;i++){const n=D.tiers[i],x=el('div','law'+(S.tier>=i?' on':''));put(x,row(n.n,el('span','',S.tier>=i?'已達成':'')),upd(el('small'),()=>S.tier>=i?'':`居民 ${Math.min(S.pop,n.pop)}/${n.pop}，幸福 ${Math.round(S.happy)}/${n.happy}`),el('small','','需要：'+n.b.map(b=>(S.has(b)?'✓':'')+D.B[b].n).join('、')),el('small','','解鎖：'+[...Object.values(D.B).filter(b=>b.t===i).map(b=>b.n),...Object.values(D.laws).filter(b=>b.t===i).map(b=>b.n)].join('、')));p.append(x)}p.append(el('div','law'+(S.won?' on':''),'蓋成樹心聖殿，建國大成'))}
 else if(k==='menu'){t.textContent='選單';for(const[n,q]of[['音效','vol'],['配樂','mus']]){const r=el('input');r.type='range';r.min=0;r.max=1;r.step=.05;r.value=Snd.O[q];r.oninput=()=>{Snd.init();Snd.set(q,+r.value)};p.append(row(n),r)}
  const a=el('button','','存檔並回標題');a.onclick=()=>{save();title()};p.append(put(el('div','row'),a));p.append(el('h3','','怎麼玩'));for(const s of['拖動畫面移動，滾輪或兩指縮放。','用「井道」往下挖，再把建築蓋在井道兩旁，還沒挖開的地方會自動先挖。','你發薪水，居民拿去吃飯、洗澡、玩樂、付房租，錢再流回國庫。','每隔幾天有盜匪從地面來搶大廳。城門、尖刺、弩塔放在井口附近最有用。','挖到地底可能遇到寶庫、地下湖，也可能是蟲巢。','鍵盤：空白鍵暫停，1、2、4 換速度，G 挖掘，B 建造，方向鍵移動。'])p.append(el('p','',s));p.append(el('p','',`地圖編號 ${S.seed}`))}}
function cit(c){const b=el('button','cit'),k=A.creature(c.sp,c.look,costum(c),'idle',0,1),z=A.mk(72,72);z.getContext('2d').drawImage(k,20,20,72,72,0,0,72,72);put(b,z,el('span','',`${c.name}<small>${jobN(c)}　${c.lord?'':c.money+' 枚'}</small>`),c.lord?'':String(Math.round(c.happy)),c.lord?'':ico(face(c.happy),32));b.onclick=()=>{open('cit',c.id);V.look(c.x+.5,c.y+(innerWidth<821?V.h*.22/V.cam.z:0),Math.max(V.cam.z,46))};return b}
// ── 頂列 ──
const st={};for(const[id,i]of[['tGold','coin'],['tPop','pop'],['tHap','smile'],['tTier','bed']]){const b=$(id);b.onclick=()=>{setTool(null);if(panel&&panel.k===b.dataset.p)closePanel();else open(b.dataset.p)};if(id!=='tTier')b.append(ico(i));st[id]=el('span');b.append(st[id])}
$('bMenu').onclick=()=>{if(panel&&panel.k==='menu')closePanel();else open('menu')};
const gs={};for(const g of D.GK){const s=el('span');s.title=D.goods[g].n;s.append(ico(g,44));gs[g]=el('b','','0');gs[g].style.fontWeight=400;s.append(gs[g]);$('goods').append(s);gs[g].p=s}
$('goods').onclick=()=>open('trade');let fc='';const setT=(e,s)=>{if(e._s!==s){e._s=s;e.innerHTML=s}};
function hud(){const y=S.hist[S.hist.length-1];const d=y?Object.values(y.l).reduce((a,b)=>a+b,0):0;setT(st.tGold,`${fmt(S.gold)}${y?` <small class="${d<0?'dn':'up'}">${d<0?'−':'+'}${fmt(Math.abs(d))}</small>`:''}`);setT(st.tPop,`${S.pop}<small> / ${S.beds} 床</small>`);const h=Math.round(S.happy);setT(st.tHap,String(h));const f=face(h);if(f!==fc){fc=f;$('tHap').firstChild.replaceWith(ico(f))}setT(st.tTier,'　'.slice(1)+D.tiers[S.tier].n);setT($('cDay'),`第 ${S.day} 天`);$('cDial').firstChild.style.left=S.hour/24*92+'%';
 const cap=S.cap;for(const g of D.GK){const v=Math.floor(S.stock[g]),e=gs[g];if(v>0)V.mt[g]=1;const vis=['wood','stone','shroom'].includes(g)||V.mt[g];e.p.hidden=!vis;if(e._s!==v){e._s=v;e.textContent=v}e.p.className=v>=cap?'full':v<4?'low':''}
 // 訊息
 const nw=S.news.filter(n=>n.n>shown);if(nw.length){shown=S.news[0].n;for(const n of nw.reverse().slice(-4)){const x=el('div',n.k,n.s);x.onclick=()=>{if(n.x!=null)V.look(n.x,n.y);x.remove()};$('feed').prepend(x);setTimeout(()=>x.remove(),9000);while($('feed').children.length>(innerWidth<821?3:5))$('feed').lastChild.remove()}}
 adv()}
function adv(){if(!S)return;const a=$('adv');if(performance.now()<noteT){setT(a,noteS);a.className='';a.onclick=()=>{noteT=0};return}const q=S.advice()[0];if(!q){a.hidden=true;return}a.hidden=false;setT(a,q[0]);a.className=q[1]==='bad'?'bad':'';a.onclick=()=>{Snd.play('ui');const k=q[1];if(D.B[k]){if(D.B[k].t<=S.tier)pickB(k)}else if(k==='go')V.look(q[2],q[3]);else if(k==='law')open('law');else if(k==='trade')open(S.has('market')?'trade':'goal');else if(k==='tier')open('goal');else if(k==='bad'&&S.es[0])V.look(S.es[0].x,S.es[0].y)}}
// ── 速度、存檔、主迴圈 ──
let lastSp=1;function setSpeed(s){speed=s;if(s)lastSp=s;for(const b of $('spd').children)b.classList.toggle('on',+b.dataset.s===s)}for(const b of $('spd').children)b.onclick=()=>{Snd.play('ui');setSpeed(+b.dataset.s)};
function save(){if(!playing||!S)return;try{localStorage[KEY]=S.save()}catch(e){note('存檔失敗：瀏覽器空間不足')}}
function start(s){closeSub();setTool(null);S=s;R.G.S=s;V.set(s);playing=true;shown=s.news.length?s.news[0].n-1:0;$('feed').innerHTML='';V.cam.z=innerWidth<821?36:s.day<2?44:52;V.cam.x=W/2+1;V.cam.y=s.day<2?(innerWidth<821?19:20.5):s.bs[0].y-1;$('title').hidden=true;$('hud').hidden=false;setSpeed(1);noteT=0;closePanel();Snd.init();s.manage();hud()}
function title(){playing=false;closeSub();setTool(null);closePanel();$('hud').hidden=true;$('title').hidden=false;$('goOn').hidden=!localStorage[KEY];$('goNew').style.background=localStorage[KEY]?'':'var(--gold)';$('seed').value=1+Math.floor(Math.random()*999999);demo()}
function demo(){S=new Sim(20261);S.time=D.DAY*.72;S.tier=4;S.stock.wood=S.stock.stone=999;R.G.S=S;V.set(S);const h=S.bs[0],y=h.y+4,cx=W>>1;const P=[['tavern',cx-3,y],['kitchen',cx+1,y],['bath',cx+5,y],['fiddle',cx+8,y],['brick',cx-6,y],['theatre',cx-1,y+3],['brick',cx-4,y+4],['brick',cx+5,y+4],['farm',cx+8,y+4]];for(const[k,x,q]of P){const d=D.B[k];for(let j=0;j<d.h;j++)for(let i=0;i<d.w;i++)S.t[(q+j)*W+x+i]=0;S.addB(k,x,q,1)}for(let q=h.y+3;q<y+6;q++){S.t[q*W+cx+4]=0;S.lad[q*W+cx+4]=1}S.flood();S.ver++;for(let i=0;i<14;i++){const c=S.addC(Object.keys(D.sp)[i%4],cx-3+i%5,h.y+2);c.money=200;c.n.fun=30}S.stock.ale=90;S.stock.shroom=99;S.raidDay=99;V.cam.z=innerWidth<821?30:Math.min(48,innerWidth/33);V.cam.x=cx+(innerWidth<821?1:-8);V.cam.y=innerWidth<821?28:15.5}
$('goOn').onclick=()=>{try{start(Sim.load(localStorage[KEY]))}catch(e){console.error(e);$('goOn').textContent='存檔讀不出來，請開新城'}};let sure=0;
$('goNew').onclick=()=>{if(localStorage[KEY]&&!sure){sure=1;$('goNew').textContent='會蓋掉舊的城，確定？';setTimeout(()=>{sure=0;$('goNew').textContent='挖一座新城'},4000);return}sure=0;$('goNew').textContent='挖一座新城';start(new Sim(parseInt($('seed').value)||7));save()};
function winBox(){$('win').innerHTML='';const b=el('div','',`<h2>建國大成</h2><p>第 ${S.won} 天，樹心醒了。<br>${S.pop} 位居民，國庫 ${fmt(S.gold)} 枚，打退 ${S.stat.kills} 個敵人，送走 ${S.stat.dead} 位老朋友。</p>`),x=el('button','','繼續經營');x.onclick=()=>{$('win').hidden=true;setSpeed(1)};b.append(x);$('win').append(b);$('win').hidden=false;setSpeed(0)}
let last=0,hc=0,sday=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!S)return;const sp=playing?speed:1;
 if(sp){let q=dt*sp;while(q>1e-6){const s=Math.min(.1,q);S.tick(s);q-=s}}
 if(S.fx.length){for(const f of S.fx){V.fx(f);if(playing){const n=f.x==null||(V.view&&f.x>V.view[0]&&f.x<V.view[2]&&f.y>V.view[1]&&f.y<V.view[3]);if(n){const m={dig:'dig',chip:'dig',knock:'knock',coin:'coin',built:'built',hit:'hit',hurt:'hit',bolt:'bolt',raid:'raid',tier:'tier',win:'tier',room:'tier'}[f.k];if(m)Snd.play(m,{dig:170,knock:150,coin:160,hit:90}[m]||60)}if(f.k==='win')setTimeout(winBox,2500)}}S.fx.length=0}
 if(playing){const m=dt*16;let mv=0;if(keys.arrowleft||keys.a){V.cam.x-=m;mv=1}if(keys.arrowright||keys.d){V.cam.x+=m;mv=1}if(keys.arrowup||keys.w){V.cam.y-=m;mv=1}if(keys.arrowdown||keys.s){V.cam.y+=m;mv=1}if(mv){V.follow=0;V.fly=null}
  if((hc+=dt)>.3){hc=0;hud();if(panel)draw(false);if(S.day!==sday){sday=S.day;save()}}}
 V.draw(dt)}
addEventListener('resize',()=>{V.size();if(S)V.clamp()});document.addEventListener('visibilitychange',()=>{if(document.hidden)save();Snd.hush(document.hidden)});addEventListener('pagehide',save);
R.G={S:null,start,open,dock,setSpeed,get ui(){return{tool,build,panel}}};
V.size();title();document.fonts&&document.fonts.load('16px kai').catch(()=>{});requestAnimationFrame(loop);
})(window);
