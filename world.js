// 公共世界：走動、戰鬥、任務、傳送陣、玩家建國
const World=(()=>{
const {modal,esc,spr}=TGJ,$=s=>document.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms)),T=32,W=26,H=30;
const img=n=>{const i=new Image();i.src="art/"+n+".png";return i},I={};for(const n of["units","heroes","build","items","mobs","z_hub","z_forest","z_mine","z_desert","z_swamp","z_n0","z_n1","z_n2"])I[n]=null;
let h=null,on=false,P=null,mobs=[],nodes=[],path=[],goal=null,foe=null,fx=[],nations=new Map(NPCN.map(n=>[n.id,n])),unsub=null,room=null,peers=[],raf=0,last=0,cam=[0,0],Z=1.4,cv,cx,dpr=1,cool={p:0,rest:0},saveT=0,open=false,keys={},online=false;
const LOOKS=[["heroes",0],["heroes",1],["heroes",2],["heroes",3],["heroes",4],["heroes",5],["heroes",7],["heroes",8]];
const nat=()=>h.nat?nations.get(h.nat):null,here=()=>h.z.startsWith("n:")?nations.get(h.z.slice(2)):null,st=()=>Rpg.stats(h,nat()),blk=()=>ZONEBLOCK[here()?"n"+here().cul:h.z]||ZONEBLOCK.hub;
const uid=()=>Net.uid||lid,lid=(()=>{try{return localStorage.tgjid||(localStorage.tgjid="L"+Math.random().toString(36).slice(2,10))}catch(e){return"L0"}})();
const item=(i,z=1)=>`<i class="spr" style="width:${32*z}px;height:${32*z}px;background:url(art/items.png) ${-32*z*i}px 0/${32*z*24}px ${32*z}px"></i>`,shop=(i,z=1)=>`<i class="spr" style="width:${48*z}px;height:${48*z}px;background:url(art/build.png) ${-48*z*i}px 0/${480*z}px ${48*z}px"></i>`;
const say=(t,c)=>{const d=document.createElement("div");d.textContent=t;d.style.setProperty("--c",c||"var(--gold)");const b=$("#wtoast");b.append(d);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>d.remove(),3000)};
const ask=async(html,c)=>{open=true;const r=await modal(html,c);open=false;return r};
// ---------- 存檔
function save(now){h.ts=Date.now();try{localStorage.setItem("tgj-hero",JSON.stringify(h))}catch(e){}clearTimeout(saveT);saveT=setTimeout(()=>Net.savePriv("hero",h),now?0:2500)}
// ---------- 國家資料。連線時存在共用資料庫，離線時只留在這台裝置
const local=()=>{try{return JSON.parse(localStorage.getItem("tgj-nations"))||{}}catch(e){return{}}};
// 對國家的每種操作。回傳 false 表示不允許，null 表示國家解散
const OPS={give:(d,a)=>{d.pts=(+d.pts||0)+a.p;d.gold=(+d.gold||0)+a.g},join:d=>{d.m=(d.m||[]).filter(m=>m.id!==uid());if(d.m.length>=200)return false;d.m.push({id:uid(),n:h.n})},
 tax:(d,a)=>{d.tax=Math.max(0,Math.min(30,a.t))},invest:d=>{if(!(d.gold>=50))return false;d.gold-=50;d.pts+=15},turn:(d,a)=>{d.spec=a.spec;d.pts=Math.floor(d.pts/2)},
 leave:d=>{d.m=d.m.filter(m=>m.id!==uid());if(!d.m.length)return null;if(d.king.id===uid())d.king={...d.m[0]}}};
async function change(id,op,a={}){const n=nations.get(id);if(!n||n.npc)return true;
 if(online&&Net.nation)return Net.nation(id,op,a).then(()=>true,()=>false);
 if(online){let gone=false;const r=await Net.edit("nations/"+id,d=>{if(!d)return null;const k=OPS[op](d,a);if(k===null)gone=true;return k===false||k===null?null:d}).catch(()=>null);if(gone){try{await Net.del("nations/"+id);return true}catch(e){return false}}return!!r}
 const l=local(),d=l[id];if(!d)return false;const k=OPS[op](d,a);if(k===false)return false;if(k===null)delete l[id];else l[id]=d;try{localStorage.setItem("tgj-nations",JSON.stringify(l))}catch(e){}if(k!==null)feed(l);return true}
function feed(o){const m=new Map(NPCN.map(n=>[n.id,n]));for(const[id,d]of Object.entries(o)){const n=Rpg.clean(id,d);if(n)m.set(id,n)}nations=m;if(!h)return;
 if(h.nat&&!m.has(h.nat)){h.nat=null;save();say("你的國家已經解散")}if(h.z.startsWith("n:")&&!here())enter("hub",13,18);hud()}
// 貢獻先累積，再一起送出，避免頻繁寫入
let owe={},oweT=0;function give(id,pts,gold=0){if(nations.get(id)?.npc)return;const o=owe[id]=owe[id]||{p:0,g:0};o.p+=pts;o.g+=gold;clearTimeout(oweT);oweT=setTimeout(flush,1200)}
async function flush(){const o=owe;owe={};for(const id in o)if(!await change(id,"give",o[id])&&nations.has(id)){const k=owe[id]=owe[id]||{p:0,g:0};k.p+=o[id].p;k.g+=o[id].g;clearTimeout(oweT);oweT=setTimeout(flush,8000)}}
// ---------- 區域
const free=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&blk()[y][x]===".",spots=()=>here()?[{k:"gate",x:13,y:24,n:"傳送陣",r:9,w:96,h:68},{k:"hall",x:13,y:8,n:"國務廳"},{k:"work",x:6,y:15,n:SPECS[here().spec].w,r:SPECS[here().spec].i},{k:"nboard",x:20,y:15,n:"國家委託",r:8}]
 :h.z==="hub"?[{k:"gate",x:13,y:15,n:"傳送陣",r:9},{k:"board",x:8,y:12,n:"任務告示"},{k:"market",x:18,y:12,n:"旅行商人"},{k:"throne",x:13,y:7,n:"天冠墟"}]:[];
function rndTile(far){for(let i=0;i<200;i++){const x=2+Math.random()*(W-4)|0,y=2+Math.random()*(H-4)|0;if(free(x,y)&&(!far||Math.hypot(x-far[0],y-far[1])>5)&&!mobs.some(m=>m.hp>0&&Math.hypot(m.x-x,m.y-y)<2))return[x,y]}return[13,15]}
function spawn(i,m={}){const d=MOBS[i],[x,y]=rndTile([P.x,P.y]);return Object.assign(m,{d,x,y,hx:x,hy:y,hp:d.hp,t:0,wt:Math.random()*4,dead:0,face:1})}
function enter(z,x,y){h.z=z;h.px=x;h.py=y;P={x,y,face:1,walk:0};path=[];goal=foe=null;mobs=[];nodes=[];fx=[];const q=ZONES[z];
 if(q?.mobs){q.mobs.forEach((i,k)=>{for(let c=0;c<(k===3?1:4);c++)mobs.push(spawn(i))});for(let i=0;i<7;i++){const[a,b]=rndTile();nodes.push({x:a,y:b,k:q.node,t:0})}}
 const n=here(),name=n?n.n:q.n;load();save();hud();shout();const b=$("#zname");b.innerHTML=`<b>${esc(name)}</b><span>${n?SPECS[n.spec].n+"・"+Rpg.nlv(n)+" 級":q.lv}</span>`;b.classList.remove("in");void b.offsetWidth;b.classList.add("in")}
const mapImg=()=>"z_"+(here()?"n"+here().cul:h.z);
function load(){for(const n of["heroes","build","items","mobs",mapImg()])I[n]=I[n]||img(n)}
// ---------- 移動
function route(tx,ty,near){const s=[Math.round(P.x),Math.round(P.y)],k=(x,y)=>y*W+x,prev=new Map([[k(...s),-1]]),q=[s];let best=s,bd=1e9;
 while(q.length){const[x,y]=q.shift(),d=Math.hypot(x-tx,y-ty);if(d<bd){bd=d;best=[x,y]}if(d<=near)break;
  for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+a,Y=y+b;if(!free(X,Y)||prev.has(k(X,Y))||a&&b&&!(free(X,y)&&free(x,Y)))continue;prev.set(k(X,Y),k(x,y));q.push([X,Y])}}
 const r=[];let c=k(...best);while(prev.get(c)!==-1){r.unshift([c%W,c/W|0]);c=prev.get(c)}return r}
function go(g){goal=g;foe=g.mob||null;path=route(g.x,g.y,g.near??0)}
function tap(wx,wy){if(open||P.down)return;const x=wx/T-.5,y=wy/T-.5,near=(a,r,dy=0)=>Math.hypot(a.x-x,a.y-dy-y)<r;
 const m=mobs.filter(m=>m.hp>0&&near(m,1.1,.3)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(m)return go({x:m.x,y:m.y,near:1.5,mob:m});
 const n=nodes.find(n=>!n.t&&near(n,.9));if(n)return go({x:n.x,y:n.y,near:1.5,node:n});
 const s=spots().find(s=>Math.abs(s.x-x)<(s.k==="gate"?1.6:1.8)&&y>s.y-(s.k==="gate"?1:s.k==="hall"||s.k==="throne"?4:3.4)&&y<s.y+1);if(s)return go({x:s.x,y:s.y+(s.k==="gate"?0:1),near:1.5,spot:s});
 const e=ZONES[h.z]?.exits.find(e=>near(e,1.7));if(e)return go({x:e.x,y:e.y,near:.5,exit:e});
}
// ---------- 搖桿與動作鍵：在地圖上拖曳就是搖桿，輕點人事物才是互動
let stick=null,dragged=false;
function stickTo(e){const dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=Math.hypot(dx,dy);if(!stick.on&&d<9)return;const el=$("#wstick"),b=$("#wstage").getBoundingClientRect();if(!stick.on){stick.on=dragged=true;el.classList.add("on");el.style.left=stick.x-b.left-59+"px";el.style.top=stick.y-b.top-59+"px"}
 const m=Math.min(d,44)/(d||1);el.firstElementChild.style.transform=`translate(${dx*m}px,${dy*m}px)`;const f=Math.min(1,d/40);stick.vx=d>7?dx/d*f:0;stick.vy=d>7?dy/d*f:0}
function stickOff(){if(!stick)return;stick=null;const el=$("#wstick");el.classList.remove("on");el.style.left=el.style.top="";el.firstElementChild.style.transform=""}
const dist=a=>Math.hypot(a.x-P.x,a.y-P.y);
function nearest(){const by=(l,r)=>l.filter(a=>dist(a)<r).sort((a,b)=>dist(a)-dist(b))[0],live=mobs.filter(m=>m.hp>0),q=by(live.filter(m=>m.angry>0),4)||by(live,2.2);if(q)return{t:"攻擊",g:{x:q.x,y:q.y,near:1.5,mob:q}};
 const s=spots().map(s=>({...s,y:s.y+(s.k==="gate"?0:1),s})).filter(s=>dist(s)<2.6).sort((a,b)=>dist(a)-dist(b))[0];if(s)return{t:{gate:"傳送",market:"交易",work:"進入",hall:"進入"}[s.k]||"查看",g:{x:s.x,y:s.y,near:1.5,spot:s.s}};
 const n=by(nodes.filter(n=>!n.t),2);if(n)return{t:"採集",g:{x:n.x,y:n.y,near:1.5,node:n}};const f=by(live,7);if(f)return{t:"攻擊",g:{x:f.x,y:f.y,near:1.5,mob:f}};return null}
function act(){if(open||P.down)return;const n=nearest();if(n)go(n.g)}
function actLabel(){const n=nearest(),b=$("#wact"),t=n?n.t:"動作";if(b.textContent!==t)b.textContent=t;const k="act"+(t==="攻擊"?" hot":"")+(n?"":" off");if(b.className!==k)b.className=k}
function arrive(){const g=goal;if(!g)return;if(g.mob)return;goal=null;const d=Math.hypot(g.x-P.x,g.y-P.y);if(d>(g.near??0)+1.2)return;
 if(g.exit)return enter(g.exit.to,...g.exit.at);
 if(g.node&&!g.node.t){g.node.t=18;const n=1+(Math.random()<.4?1:0);h.b[g.node.k]+=n;pop(g.node.x,g.node.y,"+"+n+" "+ITEMS[g.node.k].n,"#b8f0a0");save();hud()}
 if(g.spot)DO[g.spot.k]()}
const pop=(x,y,t,c)=>fx.push({x,y,t,c,a:0});
// ---------- 主迴圈
function tick(t){if(!on)return;raf=requestAnimationFrame(tick);const dt=Math.min(.05,(t-last)/1000||0);last=t;const S=st();cool.p-=dt;cool.rest+=dt;
 let sp=4.6*dt,vx=0,vy=0;if(!open){vx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0);vy=(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0)}
 if(stick?.on&&!open){vx=stick.vx;vy=stick.vy}
 let moving=false;
 if((vx||vy)&&!P.down){path=[];goal=foe=null;const l=Math.max(1,Math.hypot(vx,vy));const nx=P.x+vx/l*sp,ny=P.y+vy/l*sp;if(free(Math.round(nx),Math.round(P.y)))P.x=nx;if(free(Math.round(P.x),Math.round(ny)))P.y=ny;if(Math.abs(vx)>.15)P.face=Math.sign(vx);moving=true;const e=ZONES[h.z]?.exits.find(e=>Math.hypot(e.x-P.x,e.y-P.y)<.6);if(e)return enter(e.to,...e.at)}
 else if(path.length&&!P.down){moving=true;while(sp>0&&path.length){const[a,b]=path[0],d=Math.hypot(a-P.x,b-P.y);if(a!==P.x&&Math.abs(a-P.x)>.05)P.face=Math.sign(a-P.x);if(d<=sp){P.x=a;P.y=b;sp-=d;path.shift()}else{P.x+=(a-P.x)/d*sp;P.y+=(b-P.y)/d*sp;sp=0}}if(!path.length)arrive()}
 else if(goal&&!goal.mob&&!P.down)arrive();
 P.mv=moving;if(moving){P.walk+=dt;h.px=Math.round(P.x);h.py=Math.round(P.y)}
 // 戰鬥
 if(foe&&!P.down){if(foe.hp<=0)foe=null;else{const d=Math.hypot(foe.x-P.x,foe.y-P.y);if(d>1.7){if(!path.length||Math.hypot(goal.x-foe.x,goal.y-foe.y)>1)go({x:foe.x,y:foe.y,near:1.5,mob:foe})}else{path=[];P.face=Math.sign(foe.x-P.x)||P.face;if(cool.p<=0){cool.p=.9;cool.rest=0;P.hit=.18;let n=Rpg.hit(S.atk,foe.d.l*1.2),c=Math.random()<S.crit;if(c)n=Math.round(n*1.8);foe.hp-=n;foe.angry=6;foe.flash=.15;pop(foe.x,foe.y-.8,c?n+"！":n,c?"#ffd24a":"#fff");if(S.drain)h.hp=Math.min(S.hp,h.hp+n*S.drain);if(foe.hp<=0)slain(foe,S)}}}}
 for(const m of mobs){if(m.hp<=0){m.dead+=dt;if(m.dead>(m.d.boss?40:9))spawn(m.d.i,m);continue}m.flash=Math.max(0,(m.flash||0)-dt);m.t-=dt;const d=Math.hypot(m.x-P.x,m.y-P.y);
  if(m.angry>0&&!P.down){m.angry-=dt;m.face=Math.sign(P.x-m.x)||m.face;if(d>1.5)walk(m,P.x,P.y,2.6*dt);else if(m.t<=0){m.t=1.3;cool.rest=0;const n=Rpg.hit(m.d.atk,S.def,S.ward);h.hp-=n;P.flash=.15;m.angry=6;pop(P.x,P.y-.8,"−"+n,"#ff8a7a");if(!foe&&!moving&&!path.length&&!open)go({x:m.x,y:m.y,near:1.5,mob:m});if(h.hp<=0)down();bars()}}
  else{m.angry=0;if(m.hp<m.d.hp)m.hp=Math.min(m.d.hp,m.hp+m.d.hp*.1*dt);m.wt-=dt;if(m.wt<0){m.wt=2+Math.random()*4;m.gx=m.hx+(Math.random()*5-2.5);m.gy=m.hy+(Math.random()*5-2.5)}if(m.gx!=null&&Math.hypot(m.gx-m.x,m.gy-m.y)>.2)walk(m,m.gx,m.gy,1.1*dt)}}
 for(const n of nodes)if(n.t>0){n.t-=dt;if(n.t<=0){n.t=0;[n.x,n.y]=rndTile()}}
 if(!P.down&&h.hp<S.hp&&cool.rest>4){h.hp=Math.min(S.hp,h.hp+S.hp*.05*dt);if((t/400|0)!==((t-dt*1000)/400|0))bars()}if(h.hp>S.hp)h.hp=S.hp;
 P.flash=Math.max(0,(P.flash||0)-dt);P.hit=Math.max(0,(P.hit||0)-dt);fx=fx.filter(f=>(f.a+=dt)<1.1);
 if(t-(actLabel.t||0)>150){actLabel.t=t;actLabel()}
 if(t-(shout.t||0)>(room?.gap||200))shout();draw(t)}
function walk(m,x,y,s){const d=Math.hypot(x-m.x,y-m.y)||1,a=m.x+(x-m.x)/d*s,b=m.y+(y-m.y)/d*s;if(Math.abs(x-m.x)>.1)m.face=Math.sign(x-m.x);if(free(Math.round(a),Math.round(m.y)))m.x=a;if(free(Math.round(m.x),Math.round(b)))m.y=b}
function slain(m,S){m.dead=0;foe=goal=null;const L=Rpg.loot(h,m.d,S);Rpg.onKill(h,m.d,h.z);const up=Rpg.gain(h,m.d.xp);pop(m.x,m.y-.2,"+"+m.d.xp+" 經驗","#a7d48c");say(`${m.d.n}　${L.g} 金${L.r.map(([i,n])=>"、"+ITEMS[i].n+" "+n).join("")}`);
 if(up){h.hp=Rpg.stats(h,nat()).hp;say("升到 "+h.l+" 級","#a7d48c");pop(P.x,P.y-1.4,"升級","#ffd24a")}save();hud()}
async function down(){h.hp=0;P.down=1;path=[];goal=foe=null;const l=Math.floor(h.g*.1);h.g-=l;save();await wait(700);await ask(`<h2>你倒下了</h2><p>旅人把你抬回帝墟廣場。${l?`路上掉了 ${l} 金。`:""}</p><p class="dim">血量低時記得喝回復藥，或先提升裝備。</p><button class="go" data-m="1">起身</button>`,"#a8322b");h.hp=Math.round(st().hp*.6);enter("hub",13,18)}
// ---------- 畫面
function size(){const s=$("#wstage"),w=s.clientWidth,hh=s.clientHeight;if(!w)return;dpr=Math.min(3,devicePixelRatio||1);cv.width=w*dpr;cv.height=hh*dpr;Z=Math.max(1.3,Math.min(2,w/420),hh/(H*T),w/(W*T))}
function ball(t,x,y){const w=Math.min(150,cx.measureText(t).width+14);cx.fillStyle="#fff6df";cx.fillRect(x-w/2,y-22,w,20);cx.fillRect(x-3,y-3,6,5);cx.fillStyle="#2b1823";cx.fillText(t,x,y-12,w-8)}
const label=(t,x,y,c="#fff6df",f=12)=>{cx.font=`700 ${f}px "PingFang TC","Noto Sans TC",sans-serif`;cx.lineWidth=3;cx.strokeStyle="#22121c";cx.strokeText(t,x,y);cx.fillStyle=c;cx.fillText(t,x,y)};
function draw(t){const w=cv.width/dpr/Z,hh=cv.height/dpr/Z,c=(p,v,m)=>v>=m?(m-v)/2:Math.max(0,Math.min(m-v,p*T+T/2-v/2));cam=[c(P.x,w,W*T),c(P.y,hh,H*T)];const s=Z*dpr;cx.setTransform(s,0,0,s,-Math.round(cam[0]*s),-Math.round(cam[1]*s));cx.imageSmoothingEnabled=false;cx.fillStyle="#26768c";cx.fillRect(cam[0],cam[1],w,hh);
 const M=I[mapImg()];if(M?.complete)cx.drawImage(M,0,0,W*T,H*T);cx.textAlign="center";cx.textBaseline="middle";const N=here(),L=[],B=I.build,bx=(i,x,y)=>L.push({y,f(){cx.drawImage(B,i*48,0,48,48,x*T+T/2-48,(y+1)*T-94,96,96)}});
 if(B?.complete){for(const q of spots()){if(q.k==="gate"){cx.drawImage(B,9*48,0,48,48,q.x*T+16-48,q.y*T+16-62,96,96);for(let i=0;i<9;i++){const a=t/900+i*.7,r=26*(1-((t/1600+i/9)%1));cx.fillStyle=i%2?"#8ff0ff":"#d6a8ff";cx.fillRect(q.x*T+16+Math.cos(a)*r*1.1-2,q.y*T+16+Math.sin(a)*r*.7-((t/1600+i/9)%1)*26-2,4,4)}}else if(q.r!=null)bx(q.r,q.x,q.y)}
  if(N){[[6,8],[20,8],[6,21],[20,21]].slice(0,Rpg.nlv(N)-1).forEach(([x,y])=>bx(5+N.cul,x,y));for(const x of[10,16])L.push({y:10,f(){cx.fillStyle="#22121c";cx.fillRect(x*T+14,8*T,4,74);cx.fillStyle=N.color;const v=Math.sin(t/300+x)*2;cx.fillRect(x*T+18,8*T+3,26+v,18);cx.fillStyle="#0003";cx.fillRect(x*T+18,8*T+17,26+v,4)}})}}
 for(const n of nodes)if(!n.t&&I.items?.complete)L.push({y:n.y,f(){const b=Math.sin(t/350+n.x)*1.5;cx.fillStyle="#0003";cx.fillRect(n.x*T+6,n.y*T+25,20,5);cx.drawImage(I.items,ITEMS[n.k].i*32,0,32,32,n.x*T,n.y*T-2+b,32,32);if((t/300+n.x*3|0)%5===0){cx.fillStyle="#fff";cx.fillRect(n.x*T+22,n.y*T+2,3,3)}}});
 for(const m of mobs)if((m.hp>0||m.dead<.4)&&I.mobs?.complete)L.push({y:m.y,f(){const z=m.d.boss?60:36,x=m.x*T+16,y=m.y*T+30;cx.save();if(m.hp<=0)cx.globalAlpha=1-m.dead/.4;cx.fillStyle="#0003";cx.fillRect(x-z*.32,y-4,z*.64,5);cx.translate(x,0);cx.scale(m.face>0?-1:1,1);cx.drawImage(I.mobs,m.d.i*32,0,32,32,-z/2+(m.flash?3:0),y-z,z,z);cx.restore();
  if(m.hp>0&&(m===foe||m.hp<m.d.hp)){cx.fillStyle="#22121c";cx.fillRect(x-20,y-z-9,40,7);cx.fillStyle="#e0523f";cx.fillRect(x-18,y-z-7,36*m.hp/m.d.hp,3)}if(m.d.boss||m===foe)label(`${m.d.n} ${m.d.l}`,x,y-z-17,m.d.boss?"#ffd24a":"#fff6df",11)}});
 const man=(x,y,lk,face,nm,nc,o={})=>{const X=x*T+16,Y=y*T+30-(o.walk?Math.abs(Math.sin(o.walk*11))*3:0),a=LOOKS[lk]||LOOKS[0];cx.save();cx.fillStyle="#0003";cx.fillRect(X-11,y*T+26,22,5);cx.translate(X+(o.hit?face*6:0),Y);cx.scale(face>0?-1:1,1);if(o.down)cx.rotate(Math.PI/2);if(o.flash)cx.globalAlpha=.55;const im=I.heroes;if(im?.complete)cx.drawImage(im,a[1]*32,0,32,32,-20,-39,40,40);cx.restore();label(nm,X,Y-46,"#fff6df",12);if(nc)label(nc.n,X,Y-60,nc.color,11);if(o.say){cx.font='13px "Noto Sans TC",sans-serif';ball(o.say,X,Y-(nc?66:52))}};
 const now=Date.now();for(const p of peers){const q=p.presence;if(p.sameTab||q.z!==h.z||typeof q.x!=="number"||typeof q.y!=="number")continue;const k=see[p.peer]=see[p.peer]||{x:q.x,y:q.y,f:1,w:0};const dx=q.x-k.x,dy=q.y-k.y;const D=Math.hypot(dx,dy);if(D>(room?.gap?20:6)){k.x=q.x;k.y=q.y}else if(room?.gap){const m=Math.min(D,4.8*.0167);if(D>.01){k.x+=dx/D*m;k.y+=dy/D*m}}else{k.x+=dx*.12;k.y+=dy*.12}if(Math.abs(dx)>.05)k.f=Math.sign(dx);k.w=Math.hypot(dx,dy)>.08?k.w+.016:0;L.push({y:k.y,f(){man(k.x,k.y,q.s|0,k.f,String(q.n||"旅人").slice(0,12)+" "+(q.l|0),nations.get(q.k),{walk:k.w,say:q.say&&p.updatedAt&&now-(k.st===q.say.i?k.sa:(k.st=q.say.i,k.sa=now))<6000?String(q.say.t||"").slice(0,24):""})}})}
 L.push({y:P.y+.01,f(){man(P.x,P.y,h.s,P.face,h.n,nat(),{walk:path.length||P.mv?P.walk:0,flash:P.flash,hit:P.hit,down:P.down,say:say.me&&now-say.me.a<6000?say.me.t:""})}});
 L.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
 for(const q of spots())label(q.n,q.x*T+16,q.y*T+(q.k==="gate"?46:42),"#fff6df",12);
 for(const e of ZONES[h.z]?.exits||[]){const x=Math.max(1.6,Math.min(W-2.6,e.x))*T+16,y=Math.max(1,Math.min(H-1.6,e.y))*T,b=Math.sin(t/250)*3;label(ZONES[e.to].n,x,y+24,"#ffe9a8",12);cx.fillStyle="#22121c";const d=e.x===0?[-1,0]:e.x===W-1?[1,0]:e.y===0?[0,-1]:[0,1];cx.save();cx.translate(x+d[0]*b,y+4+d[1]*b);cx.rotate(Math.atan2(d[1],d[0]));for(const[c,k]of[["#22121c",11],["#ffd24a",7]]){cx.fillStyle=c;cx.beginPath();cx.moveTo(k+1,0);cx.lineTo(-k+2,-k);cx.lineTo(-k+2,k);cx.fill()}cx.restore()}
 for(const f of fx){cx.globalAlpha=Math.min(1,2.2-f.a*2);label(String(f.t),f.x*T+16,f.y*T+8-f.a*26,f.c,15);cx.globalAlpha=1}}
const see={};
// ---------- 其他玩家
function shout(){shout.t=performance.now();if(!room)return;const e=room.gap&&path.length?{x:path.at(-1)[0],y:path.at(-1)[1]}:P,s={z:h.z,x:Math.round(e.x*100)/100,y:Math.round(e.y*100)/100,n:h.n,s:h.s,l:h.l,k:h.nat||""},j=JSON.stringify(s);if(j!==shout.j){shout.j=j;room.presence(s).catch(()=>{})}}
// ---------- 介面
function bars(){const S=st(),b=$("#whp");if(!b)return;b.style.width=Math.max(0,h.hp/S.hp*100)+"%";$("#whpt").textContent=`${Math.max(0,Math.ceil(h.hp))}/${S.hp}`}
function hud(){if(!on)return;const S=st(),q=MAIN[h.q],n=nat(),pt=h.p.heal||0;document.documentElement.style.setProperty("--fc",n?.color||"#3f73c8");
 $("#wtop").innerHTML=`${spr("heroes",LOOKS[h.s][1],1.4)}<div class="grow"><div class="wn"><b>${esc(h.n)}</b><span>${h.l} 級</span><span class="gold">${h.g} 金</span></div><div class="hpb"><i id="whp"></i><em id="whpt"></em></div><div class="xpb"><i style="width:${h.x/Rpg.need(h.l)*100}%"></i></div></div><button data-w="home">離開</button>`;
 const k=q?Rpg.mainK(h,q):0,ok=q&&k>=q.c;$("#wquest").innerHTML=q?`<button data-w="quest" class="${ok?"gold":""}"><b>${q.n}</b><span>${ok?"完成，點此領賞":goalText(q)+(q.c>1?`　${k}/${q.c}`:"")}</span></button>`:"";
 const near=here()||h.z==="hub"?peers.filter(p=>!p.sameTab&&p.presence.z===h.z).length:0;
 $("#wbar").innerHTML=`<button data-w="bag">背包</button><button data-w="tasks">任務</button><button data-w="nation">${n?"國家":"建國"}</button><button data-w="talk" ${room?"":"disabled"}>說話</button><button data-p="drink" class="red" ${pt?"":"disabled"} aria-label="喝回復藥">${item(16,.8)}<span>${pt}</span></button>`;bars()}
const goalText=q=>({kill:`在${ZONES[q.z]?.n}打倒怪物`,have:`採集${ITEMS[q.m]?.n}`,craft:`前往${SPECS[q.s]?.n}${SPECS[q.s]?.v}`,nation:"建立或加入一個國家",mob:`打倒${MOBS[q.m]?.n}`})[q.t];
const back='<button data-m="0">返回</button>',head=(t,s="")=>`<h2>${t}</h2>${s?`<p class="dim">${s}</p>`:""}`;
const mats=()=>`<div class="mats">${Object.entries(ITEMS).map(([k,v])=>`<div>${item(v.i,1)}<b>${h.b[k]}</b><small>${v.n}</small></div>`).join("")}</div>`;
const gear=(k,o)=>o.t?`${(k==="w"?WEAPON:ARMOR)[o.t-1]}${o.e?`・${ENCH[o.e].n} ${o.el}`:""}`:k==="w"?"木棍":"布衣";
async function quest(){const q=MAIN[h.q];if(!q)return;const k=Rpg.mainK(h,q),ok=k>=q.c;const r=await ask(`<div class="cast">${spr("heroes",h.q>5?8:2,2.6)}</div>${head(q.n)}<p style="font-size:17px;line-height:1.8">${q.d}</p><p><b class="px">${goalText(q)}　${k}/${q.c}</b><br><span class="dim">獎勵 ${q.g} 金、${q.xp} 經驗</span></p>${ok?'<button class="gold" data-m="1">領取獎勵</button>':'<button class="go" data-m="0">我這就去</button>'}`,"#7a4a63");
 if(r===1&&Rpg.mainK(h,q)>=q.c){if(q.t==="have")h.b[q.m]-=q.c;h.g+=q.g;const up=Rpg.gain(h,q.xp);h.q++;h.qc=0;if(up)h.hp=st().hp;say(`完成「${q.n}」`,"#a7d48c");save(1);hud();if(h.q<MAIN.length)quest();else await ask(`<div class="cast">${HEROES.map((_,i)=>spr("heroes",i,1)).join("")}</div>${head("碎星歸位")}<div class="story"><p>最後一片碎星落進你的掌心，還帶著沼澤的寒氣。</p><p>「天冠不需要新的主人，」伊瑟說，「它需要很多雙手，一起把它捧起來。」</p><p>你回頭看見廣場上一面面旗幟。其中有一面，是你的。</p></div><button class="go" data-m="0">繼續冒險</button>`)}}
async function tasks(){while(on){const q=MAIN[h.q];const r=await ask(`${head("任務")}${q?`<button class="opt" data-m="main"><span>主線　${q.n}</span><small>${goalText(q)}　${Rpg.mainK(h,q)}/${q.c}</small></button>`:"<p>主線已完成。</p>"}<h3 style="font-size:20px">告示委託</h3>${h.board.map(b=>`<div class="opt" style="background:var(--p2);padding:10px 14px"><span>${Rpg.boardText(b)}</span><small class="dim">進度 ${b.t==="mob"?b.k:Math.min(b.c,h.b[b.m])}/${b.c}，回帝墟廣場的任務告示交付</small></div>`).join("")||'<p class="dim">廣場的任務告示可以接委託。</p>'}${back}`);if(r==="main")return quest();return}}
async function board(){while(on){h.offer=h.offer||[];while(h.offer.length<3)h.offer.push(Rpg.boardNew(h));
 const r=await ask(`${head("任務告示","最多同時接三件。完成委託也會替你的國家累積國力。")}${h.board.map((b,i)=>`<button class="opt ${Rpg.boardOk(h,b)?"gold":""}" data-m="d${i}" ${Rpg.boardOk(h,b)?"":"disabled"}><span>${Rpg.boardText(b)}</span><small>${Rpg.boardOk(h,b)?"交付":`進行中 ${b.t==="mob"?b.k:h.b[b.m]}/${b.c}`}・${b.g} 金、${b.xp} 經驗</small></button>`).join("")}<h3 style="font-size:20px">新委託</h3>${h.offer.map((b,i)=>`<button class="opt go" data-m="t${i}" ${h.board.length>2?"disabled":""}><span>${Rpg.boardText(b)}</span><small>${b.g} 金、${b.xp} 經驗</small></button>`).join("")}${back}`);
 if(!r)return;const i=+r[1];if(r[0]==="t")h.board.push(...h.offer.splice(i,1));else{const b=h.board[i];if(!Rpg.boardOk(h,b))continue;if(b.t==="give")h.b[b.m]-=b.c;h.board.splice(i,1);h.g+=b.g;if(Rpg.gain(h,b.xp)){h.hp=st().hp;say("升到 "+h.l+" 級","#a7d48c")}if(h.nat)give(h.nat,10);say(`委託完成，${b.g} 金`)}save();hud()}}
async function bag(){while(on){const S=st(),all={...POTIONS,...DISHES},now=Date.now(),bf=Object.entries(h.buf).filter(([,u])=>u>now);
 const r=await ask(`${head("背包")}<div class="row" style="flex-wrap:nowrap;align-items:flex-start">${spr("heroes",LOOKS[h.s][1],2.4)}<p class="px" style="line-height:1.7">生命 ${S.hp}　攻擊 ${S.atk}　防禦 ${S.def}<br><span class="sm dim">爆擊 ${Math.round(S.crit*100)}%　升級還差 ${Math.max(0,Rpg.need(h.l)-h.x)} 經驗</span></p></div>
 <div class="it">${item(h.w.t?5+h.w.t:6,1.2)}<span>武器<b>${gear("w",h.w)}</b></span></div><div class="it">${item(h.a.t?10+h.a.t:11,1.2)}<span>護甲<b>${gear("a",h.a)}</b></span></div>
 ${mats()}${bf.length?`<p class="sm">效果中：${bf.map(([b,u])=>`${all[b].n}（${Math.ceil((u-now)/6e4)} 分）`).join("、")}</p>`:""}
 ${Object.entries(h.p).filter(([,n])=>n>0).map(([k,n])=>`<button class="it" data-m="${k}">${item(all[k].i,1.2)}<span>${all[k].n} ×${n}<small>${all[k].d}</small></span></button>`).join("")}${back}`);if(!r)return;use(r)}}
function use(k){if(!(h.p[k]>0)||P.down)return;const S=st();if(k==="heal"&&h.hp>=S.hp)return say("生命已經全滿");h.p[k]--;if(k==="heal")h.hp=Math.min(S.hp,h.hp+S.hp*S.heal);else h.buf[k]=Date.now()+BUFF[k].m*6e4;if(k==="dew")h.hp=st().hp;pop(P.x,P.y-1,k==="heal"?"回復":(POTIONS[k]||DISHES[k]).n,"#a7f0b0");save();hud()}
async function market(){while(on){const r=await ask(`${head("旅行商人","「什麼都收，價錢別計較。」持有 "+h.g+" 金")}${mats()}${Object.entries(ITEMS).map(([k,v])=>`<div class="unit">${item(v.i,1)}<div><b>${v.n}</b><div class="sm dim">每份 ${v.p} 金</div></div><div class="row" style="flex-wrap:nowrap;gap:6px"><button data-m="${k}1" ${h.b[k]?"":"disabled"}>賣 1</button><button data-m="${k}5" ${h.b[k]>4?"":"disabled"}>賣 5</button></div></div>`).join("")}<button data-m="pot" ${h.g>=25?"":"disabled"}>買一瓶回復藥　25 金</button>${back}`);if(!r)return;if(r==="pot"){if(h.g>=25){h.g-=25;h.p.heal=(h.p.heal||0)+1}}else{const k=r.slice(0,-1),n=+r.slice(-1);if(h.b[k]>=n){h.b[k]-=n;h.g+=n*ITEMS[k].p}}save();hud()}}
const natRow=(n,a)=>`<button class="nat" data-m="${esc(n.id)}" style="--fc:${n.color}">${shop(SPECS[n.spec].i,1)}<span><b>${esc(n.n)}</b><small>${SPECS[n.spec].n}・${Rpg.nlv(n)} 級・稅 ${n.tax}%${n.npc?"":`・國民 ${n.m.length}`}${h.nat===n.id?"・你的國家":""}</small></span></button>`;
async function gate(){const l=[...nations.values()].filter(n=>n.id!==here()?.id).sort((a,b)=>(b.id===h.nat)-(a.id===h.nat)||(b.npc||0)-(a.npc||0)||b.pts-a.pts);const r=await ask(`${head("傳送陣","光流在石環裡打轉。你要去哪裡？")}${here()?`<button class="gold" data-m="hub">天冠墟廣場</button>`:""}${l.map(natRow).join("")}${back}`,"#6a58b8");if(!r)return;const f=$("#wflash");f.classList.remove("go");void f.offsetWidth;f.classList.add("go");await wait(260);if(r==="hub")enter("hub",13,17);else if(nations.has(r))enter("n:"+r,13,22)}
async function work(){const F=()=>here();while(on&&F()){const N=F(),lv=Rpg.nlv(N),X=SPECS[N.spec],own=h.nat===N.id,tax=own?0:N.tax,tot=g=>g+Rpg.fee(g,tax);let b="",acts={};
 const row=(id,ic,t,d,c,g,ok=true,why="")=>{acts[id]={c,g};return`<button class="it" data-m="${id}" ${ok&&Rpg.can(h,c,tot(g))?"":"disabled"}>${item(ic,1.2)}<span>${t}<small>${d}</small><small class="cost">${why||Rpg.costText(c,tot(g))}</small></span></button>`};
 if(N.spec==="forge")b=[["w","武器",h.w,WEAPON,"攻擊 +5"],["a","護甲",h.a,ARMOR,"防禦 +3、生命 +12"]].map(([k,n,o,l,d])=>{const t=o.t+1;if(t>5)return`<p>${n}已達最高階：${gear(k,o)}</p>`;const c=Rpg.gearCost(k,t);return row(k,(k==="w"?5:10)+t,`${l[t-1]}（${n} ${t} 階）`,`${d}，沿用現有附魔`,c.c,c.g,t<=lv,t>lv?`需要 ${t} 級的裝備之國`:"")}).join("");
 if(N.spec==="magic")b=[["w","武器",h.w],["a","護甲",h.a]].map(([k,n,o])=>`<h3 style="font-size:19px">${n}　${gear(k,o)}</h3>`+(o.t?Object.entries(ENCH).map(([e,E])=>{const L=o.e===e?o.el+1:1;if(L>5)return`<p>${E.n}已達最高階</p>`;const c=Rpg.enchCost(L);return row(k+e,3,`${E.n} ${L}`,`每階${E.d}${o.e&&o.e!==e?"，會取代原本的附魔":""}`,c.c,c.g,L<=lv,L>lv?`需要 ${L} 級的魔法之國`:"")}).join(""):`<p class="dim">先去裝備之國打造一件${n}，才能附魔。</p>`)).join("");
 for(const[s,D]of[["potion",POTIONS],["farm",DISHES]])if(N.spec===s)b=Object.entries(D).map(([k,p])=>row(k,p.i,`${p.n}（持有 ${h.p[k]||0}）`,p.d,p.c,p.g,p.lv<=lv,p.lv>lv?`需要 ${p.lv} 級的${X.n}`:"")).join("");
 if(N.spec==="trade")b=Object.entries(ITEMS).map(([k,v])=>row(k,v.i,`${v.n} ×3（持有 ${h.b[k]}）`,"大宗批發",{},Rpg.price(k,lv)*3,k!=="star"||lv>=4,k==="star"&&lv<4?"需要 4 級的商貿之國":"")).join("");
 const r=await ask(`<div class="row" style="flex-wrap:nowrap">${shop(X.i,1.5)}<div>${head(X.w)}<p class="dim sm">${esc(N.n)}・${lv} 級・${own?"國民免稅":`外來稅 ${N.tax}%`}</p></div></div><p class="px">持有 ${h.g} 金</p>${mats()}${b}${back}`,N.color);if(!r)return;const a=acts[r];if(!a||!Rpg.pay(h,a.c,tot(a.g)))continue;
 if(N.spec==="forge")h[r].t++;else if(N.spec==="magic"){const o=h[r[0]],e=r.slice(1);o.el=o.e===e?o.el+1:1;o.e=e}else if(N.spec==="trade")h.b[r]+=3;else h.p[r]=(h.p[r]||0)+1;
 Rpg.onCraft(h,N.spec);give(N.id,2,Rpg.fee(a.g,tax));say(N.spec==="forge"?"打造完成："+gear(r,h[r]):X.v+"成功","#a7d48c");save();hud()}}
const COL=["#3f73c8","#c93a2b","#e0a624","#3f9a5a","#8a56c2","#d8742c","#3a9aa8","#c75a92"];
async function found(){const d={n:"",spec:"forge",cul:0,color:COL[3],motto:""};if(online&&Net.readonly)return ask(`${head("還不能建國")}<p>你目前只能觀看這個頁面。請頁面的主人在分享選單把你加為編輯者。</p>${back}`);
 while(on){const why=h.l<FOUND.lv?`需要 ${FOUND.lv} 級（現在 ${h.l} 級）`:h.g<FOUND.gold?`需要 ${FOUND.gold} 金（現有 ${h.g}）`:"";
 const r=await ask(`${head("在帝墟升起你的旗","建國後會出現在所有人的傳送陣裡。")}<label for="nn">國名</label><input id="nn" maxlength="10" value="${esc(d.n)}" placeholder="最多十個字"><label for="nm2">立國宣言</label><input id="nm2" maxlength="30" value="${esc(d.motto)}" placeholder="可以不填">
 <p class="px">發展方向</p>${Object.entries(SPECS).map(([k,s])=>`<button class="nat" data-m="s${k}" aria-pressed="${d.spec===k}" style="--fc:${d.color}">${shop(s.i,1)}<span><b>${s.n}</b><small>${s.d}。${s.buff[2]}每級 +${Math.round(s.buff[1]*100)}%</small></span></button>`).join("")}
 <p class="px">建築風格</p><div class="g3">${["西方中古","東方帝朝","神權聖域"].map((t,i)=>`<button data-m="c${i}" aria-pressed="${d.cul===i}" class="pick">${shop(5+i,1)}${t}</button>`).join("")}</div>
 <p class="px">旗色</p><div class="cols">${COL.map((c,i)=>`<button data-m="k${i}" aria-pressed="${d.color===c}" aria-label="旗色 ${i+1}" style="background:${c}"></button>`).join("")}</div>
 <button class="gold big" data-m="ok" ${why?"disabled":""}>${why||`建國　${FOUND.gold} 金`}</button>${back}`,d.color);
 d.n=(found.n??d.n).trim();d.motto=(found.m??d.motto).trim();if(!r)return;if(r[0]==="s")d.spec=r.slice(1);if(r[0]==="c")d.cul=+r[1];if(r[0]==="k")d.color=COL[+r[1]];
 if(r==="ok"){if(d.n.length<2){say("國名至少要兩個字");continue}if([...nations.values()].some(n=>n.n===d.n)){say("已經有同名的國家了");continue}
  let id="n"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),o={n:d.n,spec:d.spec,cul:d.cul,color:d.color,motto:d.motto,pts:0,gold:0,tax:10,at:Date.now(),king:{id:uid(),n:h.n},m:[{id:uid(),n:h.n}]};
  try{if(online&&Net.nation)id=await Net.nation(null,"found",{n:d.n,spec:d.spec,cul:d.cul,color:d.color,motto:d.motto});else if(online)await Net.put("nations/"+id,o);else{const a=local();a[id]=o;localStorage.setItem("tgj-nations",JSON.stringify(a))}}catch(e){await ask(`${head("沒有建成")}<p>${/same_name/.test(e?.message)?"已經有同名的國家了，換個名字吧。":"國家資料存不進去，請確認網路連線後再試一次。"}</p>${back}`);return}
  h.g-=FOUND.gold;h.nat=id;nations.set(id,Rpg.clean(id,o));save(1);hud();await ask(`${head("「"+esc(o.n)+"」建國")}<div style="display:grid;justify-items:center;background:${o.color};padding:14px">${shop(5+o.cul,2)}</div><div class="story"><p>傳送陣的石環亮起一道新的光，通往你的國土。</p><p>${o.motto?"宣言刻在城門上："+esc(o.motto):"城門上還空著，等你想好要說的話。"}</p></div><button class="go" data-m="1">前往我的國家</button>`,o.color);return enter("n:"+id,13,22)}}}
async function hall(){while(on&&here()){const N=here(),lv=Rpg.nlv(N),X=SPECS[N.spec],own=h.nat===N.id,king=!N.npc&&N.king.id===uid(),nx=NLV[lv],mat=h.b[X.mat];
 const r=await ask(`<div class="row" style="flex-wrap:nowrap"><span class="flag" style="width:26px;height:36px;background:${N.color}"></span><div>${head(esc(N.n))}<p class="dim sm">${X.n}・${lv} 級・國王 ${esc(N.king.n)}</p></div></div>${N.motto?`<p style="font-size:17px">「${esc(N.motto)}」</p>`:""}
 ${N.npc?`<p class="dim">古老王國的工坊停在二級。更高階的${X.v}，要靠玩家建立的國家發展出來。</p>`:`<div><p class="px">國力 ${N.pts}${nx?` / ${nx}`:"（最高級）"}</p><div class="odds" style="margin:6px 0;background:#150b11"><i style="width:${nx?Math.min(100,(N.pts-NLV[lv-1])/(nx-NLV[lv-1])*100):100}%"></i></div><p class="sm dim">國庫 ${N.gold} 金・外來稅 ${N.tax}%・${X.buff[2]} +${Math.round(X.buff[1]*lv*100)}%</p></div>`}
 ${own?`<button class="opt go" data-m="mat" ${mat?"":"disabled"}><span>捐獻${ITEMS[X.mat].n} ${Math.min(10,mat)||10} 份</span><small>每份 +2 國力，持有 ${mat}</small></button><button class="opt go" data-m="gold" ${h.g>=50?"":"disabled"}><span>捐獻 50 金</span><small>+10 國力，持有 ${h.g} 金</small></button>`:N.npc?"":`<button class="gold" data-m="join" ${h.nat||h.l<2?"disabled":""}>${h.nat?"你已經有國家了":h.l<2?"二級以後可以入籍":"加入這個國家"}</button>`}
 ${king?`<h3 style="font-size:20px">國王的決定</h3><div class="unit" style="grid-template-columns:1fr auto"><b>外來稅 ${N.tax}%</b><div class="step"><button data-m="tax-" ${N.tax<=0?"disabled":""}>−</button><button data-m="tax+" ${N.tax>=30?"disabled":""}>＋</button></div></div><button class="opt" data-m="invest" ${N.gold>=50?"":"disabled"}><span>動用國庫 50 金建設</span><small>+15 國力</small></button><button data-m="turn">改變發展方向</button>`:""}
 ${N.npc?"":`<p class="sm">國民：${N.m.map(m=>esc(String(m.n||"").slice(0,12))).join("、")}</p>`}${own&&!N.npc?`<button class="txt" data-m="leave">${king?N.m.length>1?"讓位並離開":"解散國家":"離開國家"}</button>`:""}${back}`,N.color);
 if(!r)return;if(r==="mat"){const n=Math.min(10,h.b[X.mat]);h.b[X.mat]-=n;give(N.id,n*2);bump(N,n*2);say(`國力 +${n*2}`,N.color)}if(r==="gold"&&h.g>=50){h.g-=50;give(N.id,10);bump(N,10);say("國力 +10",N.color)}
 if(r==="join"){if(await change(N.id,"join")){h.nat=N.id;say("你成為"+N.n+"的國民",N.color)}else say("沒有加入成功，請再試一次")}
 if(r==="tax-"||r==="tax+")await change(N.id,"tax",{t:N.tax+(r==="tax+"?5:-5)});if(r==="invest")await change(N.id,"invest");
 if(r==="turn"){const s=await ask(`${head("改變發展方向","轉型要拆掉舊工坊，國力會減半。")}${Object.entries(SPECS).filter(([k])=>k!==N.spec).map(([k,s])=>`<button class="nat" data-m="${k}" style="--fc:${N.color}">${shop(s.i,1)}<span><b>${s.n}</b><small>${s.d}</small></span></button>`).join("")}${back}`,N.color);if(SPECS[s])await change(N.id,"turn",{spec:s})}
 if(r==="leave"){const solo=king&&N.m.length<2,y=await ask(`${head(solo?"解散「"+esc(N.n)+"」？":"離開「"+esc(N.n)+"」？")}<p>${solo?"國家和國庫會永久消失，無法復原。":king?"王位會交給下一位國民。":"之後可以再加入別的國家。"}</p><div class="g2"><button data-m="0">留下</button><button class="red" data-m="1">${solo?"解散":"離開"}</button></div>`,"#a8322b");if(y){clearTimeout(oweT);await flush();const ok=await change(N.id,"leave");if(ok){h.nat=null;save(1);if(solo){nations.delete(N.id);enter("hub",13,18);hud();return}}else say("沒有成功，請再試一次")}}
 save();hud()}}
const bump=(N,p)=>{const n=nations.get(N.id);if(n&&!n.npc)nations.set(N.id,{...n,pts:n.pts+p})};
async function nboard(){const N=here(),X=SPECS[N.spec],k=X.mat,own=h.nat===N.id,c=6,g=Math.round(ITEMS[k].p*c*1.6);const r=await ask(`${head("國家委託",`${esc(N.n)}長期收購${ITEMS[k].n}，誰都可以交付。`)}<button class="it" data-m="1" ${h.b[k]>=c?"":"disabled"}>${item(ITEMS[k].i,1.2)}<span>交付${ITEMS[k].n} ${c} 份<small>獲得 ${g} 金、${10+h.l*2} 經驗${N.npc?"":"，這個國家國力 +12"}</small><small class="cost">持有 ${h.b[k]}</small></span></button>${back}`,N.color);if(r&&h.b[k]>=c){h.b[k]-=c;h.g+=g;if(Rpg.gain(h,10+h.l*2)){h.hp=st().hp;say("升到 "+h.l+" 級","#a7d48c")}give(N.id,12);bump(N,12);say(`獲得 ${g} 金`);save();hud()}}
async function nationBtn(){const n=nat();if(!n)return found();const r=await ask(`<div class="row" style="flex-wrap:nowrap">${shop(SPECS[n.spec].i,1.5)}<div>${head(esc(n.n))}<p class="dim sm">${SPECS[n.spec].n}・${Rpg.nlv(n)} 級・國力 ${n.pts}</p></div></div><p>${SPECS[n.spec].buff[2]} +${Math.round(SPECS[n.spec].buff[1]*Rpg.nlv(n)*100)}%</p><p class="dim">要捐獻、調稅或改變方向，請走傳送陣回國，到國務廳辦理。</p><button class="go" data-m="0">知道了</button>`,n.color)}
async function talk(){const q=["你好！","一起打首領吧","歡迎來我的國家","謝謝","需要藥劑嗎？","等我一下"];const r=await ask(`${head("說話","同一張地圖上的人看得到。")}<div class="g2">${q.map((t,i)=>`<button data-m="q${i}">${t}</button>`).join("")}</div><input id="wsay" maxlength="24" aria-label="自己輸入" placeholder="自己輸入"><button class="go" data-m="go">說</button>${back}`);if(!r)return;const t=r==="go"?(talk.t||"").trim():q[+r[1]];talk.t="";if(!t)return;say.me={t,a:Date.now()};room?.presence({say:{t:t.slice(0,24),i:Date.now()}}).catch(()=>{})}
const DO={gate,board,market,work,hall,nboard,throne:()=>ask(`${head("天冠墟")}<div class="story"><p>王座空著。三道裂痕從椅背一路延伸到地面，各自指向一個國家。</p><p>石階上刻著後人補的一行字：「誰都可以坐，但沒有人能獨自坐穩。」</p></div>${back}`)};
const ACT={bag,tasks,quest,nation:nationBtn,talk,drink:()=>use("heal"),home:()=>{leave();TGJ.home()}};
document.addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(b&&!b.disabled&&on&&!open)ACT[b.dataset.w]()});
document.addEventListener("input",e=>{const v=e.target.value;if(e.target.id==="nn")found.n=v;if(e.target.id==="nm2")found.m=v;if(e.target.id==="wsay")talk.t=v});
addEventListener("keydown",e=>{if(on&&!open&&!/INPUT/.test(e.target.tagName)){keys[e.key.length===1?e.key.toLowerCase():e.key]=1;if(e.key.startsWith("Arrow"))e.preventDefault()}});addEventListener("keyup",e=>{delete keys[e.key.length===1?e.key.toLowerCase():e.key]});addEventListener("blur",()=>{keys={};stickOff()});
// ---------- 進出
async function create(){let s=0,n=(TGJ.name()||"");while(true){const r=await modal(`<h2>走進曦原</h2><p class="dim">天冠碎裂後，帝墟成了三方旅人共用的廣場。你是誰？</p><label for="hn">名字</label><input id="hn" maxlength="12" value="${esc(n)}" placeholder="最多十二個字"><div class="looks">${LOOKS.map((l,i)=>`<button data-m="l${i}" aria-pressed="${i===s}" aria-label="外觀 ${i+1}">${spr(l[0],l[1],1.8)}</button>`).join("")}</div><button class="go big" data-m="ok">出發</button><button data-m="0">返回</button>`);n=($hn??n).trim();if(!r)return null;if(r==="ok")return Rpg.fresh(n||"旅人",s);s=+r[1]}}
let $hn=null;document.addEventListener("input",e=>{if(e.target.id==="hn")$hn=e.target.value});
async function start(){TGJ.show("world");$("#wload").hidden=false;let a=null;try{a=JSON.parse(localStorage.getItem("tgj-hero"))}catch(e){}online=await Net.ready;const b=online?await Net.loadPriv("hero"):null;if(b&&(!a||b.ts>a.ts))a=b;if(a&&online&&Net.nation&&Net.myNation!==undefined)a.nat=Net.myNation;$("#wload").hidden=true;
 if(!a){a=await create();if(!a)return TGJ.home()}h=a;h.b={ore:0,herb:0,hide:0,crystal:0,star:0,...h.b};if(!LOOKS[h.s])h.s=0;on=true;cv=$("#wcv");cx=cv.getContext("2d");size();
 feedReady=false;if(online)unsub=Net.watchAll("nations",o=>{feedReady=true;feed(o)},()=>say("國家資料暫時連不上"));else feed(local());
 const n=h.z.startsWith("n:");P={x:13,y:18,face:1,walk:0};if(n&&!here()||!n&&!ZONES[h.z])enter("hub",13,18);else enter(h.z,h.px,h.py);if(!free(P.x,P.y))enter("hub",13,18);
 if(h.hp<=0)h.hp=st().hp*.5;last=performance.now();raf=requestAnimationFrame(tick);if(h.q===0&&!h.qc&&h.l===1)quest();
 if(!room&&online&&Net.room)Net.room().then(r=>{if(!r||!on)return;room=r;r.onPeers(c=>{peers=c.peers;c.left.forEach(p=>delete see[p.peer])},()=>{room=null;peers=[];hud()});shout.j="";hud()}).catch(()=>{})}
let feedReady=false;
function leave(){if(!on)return;on=false;stickOff();cancelAnimationFrame(raf);save(1);clearTimeout(oweT);flush();unsub?.();unsub=null;room?.presence({z:"",say:null}).catch(()=>{});keys={}}
new ResizeObserver(()=>on&&size()).observe($("#wstage"));
{const c=$("#wcv"),end=e=>{if(stick&&e.pointerId===stick.id)stickOff()};
c.addEventListener("pointerdown",e=>{if(!on||stick||open||e.button)return;dragged=false;stick={id:e.pointerId,x:e.clientX,y:e.clientY,vx:0,vy:0,on:false};try{c.setPointerCapture(e.pointerId)}catch(_){}});
c.addEventListener("pointermove",e=>{if(stick&&e.pointerId===stick.id)stickTo(e)});for(const k of["pointerup","pointercancel","lostpointercapture"])c.addEventListener(k,end);
// 走路時另一指也要能按，所以用 pointerdown 而不是 click
$("#world").addEventListener("pointerdown",e=>{const b=e.target.closest("[data-p]");if(!b||b.disabled||!on||open)return;e.preventDefault();b.dataset.p==="act"?act():use("heal")});
$("#world").addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(b&&!e.detail&&!b.disabled&&on&&!open)b.dataset.p==="act"?act():use("heal")});c.addEventListener("contextmenu",e=>e.preventDefault())}
$("#wcv").addEventListener("click",e=>{if(!on||dragged){dragged=false;return}const b=e.currentTarget.getBoundingClientRect();tap((e.clientX-b.left)/Z+cam[0],(e.clientY-b.top)/Z+cam[1])});
document.addEventListener("visibilitychange",()=>{if(on&&document.hidden)save(1)});
return{start,leave,get on(){return on},get dbg(){return{h,P,mobs,nodes,nations,go,enter,save,spots,get foe(){return foe}}}}})();
if(window.TGJ.pending)World.start();
