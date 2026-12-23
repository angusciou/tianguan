{
const $=s=>document.querySelector(s),E=Engine,esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt()+";");
const wait=ms=>new Promise(r=>setTimeout(r,ms)),still=matchMedia("(prefers-reduced-motion:reduce)").matches;
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let S=null,room=null,unwatch=null,sel=null,mode=null,amt=[0,0,0],withH=[],busy=false,target=null,muted=true,view="home",setup={seats:["human","ai","ai"],level:1,kind:"solo"};
const NEU="#7d7478",col=f=>f<0?NEU:FACTIONS[f].color;
const img=n=>{const i=new Image();i.src="art/"+n+".png";i.onload=()=>S&&draw();return i},A={map:img("map"),units:img("units"),heroes:img("heroes")};
const spr=(kind,i,z=1.5)=>{const w=32*z,h=(kind==="units"?38:32)*z,n=kind==="units"?12:9;return`<i class="spr" style="width:${w}px;height:${h}px;background-image:url(art/${kind}.png);background-size:${w*n}px ${h}px;background-position:${-w*i}px 0"></i>`};
const uspr=(f,u,z)=>spr("units",(f<0?3:f)*3+u,z),uname=(f,u)=>f<0?UNITS[u].n:FACTIONS[f].units[u];
// ---------- 地圖
const cv=$("#map"),cx=cv.getContext("2d"),rid=new Uint8Array(MAPW*MAPH);
{let p=0;for(const m of REGION_RLE.matchAll(/([A-Z!#$])([0-9a-z]+)/g)){const c=m[1],k=c==="Z"?255:"!#$".includes(c)?25+"!#$".indexOf(c):c.charCodeAt()-65,n=parseInt(m[2],36);rid.fill(k,p,p+n);p+=n}}
const tint=document.createElement("canvas");tint.width=MAPW;tint.height=MAPH;let tkey="",css=390;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function targets(){if(!S||sel==null||!canAct())return[];if(mode?.power!=null)return E.powerTargets(S,FACTIONS[S.turn].powers[mode.power]);
 if(S.reg[sel].o!==S.turn||!E.sum(S.reg[sel].t))return[];return REGIONS[sel].adj.filter(b=>E.canMove(S,sel,b))}
function paintTint(tg){const k=S.reg.map(r=>r.o).join()+"|"+sel+"|"+tg.join()+"|"+(mode?.power??"");if(k===tkey)return;tkey=k;
 const c=tint.getContext("2d"),d=c.createImageData(MAPW,MAPH),a=d.data,C=[...FACTIONS.map(f=>hex(f.color))],T=new Set(tg);
 const own=q=>q===255?-9:S.reg[q].o;
 for(let y=0;y<MAPH;y++)for(let x=0;x<MAPW;x++){const i=y*MAPW+x,r=rid[i];if(r===255)continue;const o=S.reg[r].o;let R=0,G=0,B=0,al=0;
  const n=[x?rid[i-1]:255,x<MAPW-1?rid[i+1]:255,y?rid[i-MAPW]:255,y<MAPH-1?rid[i+MAPW]:255],n2=[x>2?rid[i-3]:255,x<MAPW-3?rid[i+3]:255,y>2?rid[i-3*MAPW]:255,y<MAPH-3?rid[i+3*MAPW]:255];
  if(o>=0){[R,G,B]=C[o];al=64;if(n2.some(q=>own(q)!==o))al=225;if(n.some(q=>own(q)!==o)){R*=.4;G*=.4;B*=.4;al=240}}
  if(n.some(q=>q!==r&&q!==255)&&al<225){R=40;G=26;B=34;al=130}
  if(T.has(r)){if(n2.some(q=>q!==r)){R=255;G=240;B=170;al=255}else if((x+y)%6<1&&al<200){R=255;G=240;B=170;al=120}}
  if(r===sel&&mode?.power==null&&n2.some(q=>q!==r)){R=G=B=255;al=255}
  const j=i*4;a[j]=R;a[j+1]=G;a[j+2]=B;a[j+3]=al}
 c.putImageData(d,0,0)}
let flash=null;
function draw(){if(!S||!A.map.complete)return;const tg=targets();paintTint(tg);cx.imageSmoothingEnabled=false;cx.drawImage(A.map,0,0,1152,1440);cx.drawImage(tint,0,0,1152,1440);
 const k=1152/css,fs=Math.round(Math.max(12,Math.min(15,css/32))*k);cx.textAlign="center";cx.textBaseline="middle";cx.lineJoin="round";
 REGIONS.forEach((r,i)=>{const R=S.reg[i],n=E.sum(R.t)+E.sum(R.m),x=r.x*3,y=r.y*3+(r.t==="throne"?70:r.cap?68:46);
  cx.font='700 '+fs+'px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';const nm=r.n;cx.lineWidth=3*k;cx.strokeStyle="#22121c";cx.strokeText(nm,x,y+fs*1.05);cx.fillStyle="#fff6df";cx.fillText(nm,x,y+fs*1.05);cx.font=fs*1.1+'px "Cubic 11",sans-serif';
  const t=String(n),w=Math.max(fs*1.7,cx.measureText(t).width+fs*.7),h=fs*1.16;cx.fillStyle="#22121c";cx.fillRect(x-w/2-5,y-h/2-5,w+10,h+10);cx.fillStyle=col(R.o);cx.fillRect(x-w/2,y-h/2,w,h);
  if(R.o===S.turn&&E.sum(R.t)){cx.fillStyle="#fff";cx.fillRect(x-w/2,y+h/2-6,w,6)}
  cx.fillStyle=R.o===2?"#2b1510":"#fff";cx.fillText(t,x,y-1);
  for(let q=0;q<R.w;q++){cx.fillStyle="#22121c";cx.fillRect(x+w/2+7+q*15,y-11,14,20);cx.fillStyle="#e4dfe6";cx.fillRect(x+w/2+9+q*15,y-8,10,14)}});
 S.her.map((h,i)=>({h,i})).filter(o=>!o.h.hurt&&!S.fac[HEROES[o.i].f].out&&S.reg[o.h.at]?.o===HEROES[o.i].f).forEach(o=>{const all=S.her.map((h,i)=>i).filter(i=>S.her[i].at===o.h.at&&!S.her[i].hurt&&HEROES[i].f===HEROES[o.i].f),q=all.indexOf(o.i),r=REGIONS[o.h.at];
  const z=2.2*32,x=r.x*3-(r.cap?112:88)-q*26,y=r.y*3-14;cx.drawImage(A.heroes,o.i*32,0,32,32,x,y,z,z)});
 if(flash!=null){const r=REGIONS[flash];cx.strokeStyle="#fff3b0";cx.lineWidth=12;cx.strokeRect(r.x*3-80,r.y*3-80,160,160)}}
function fit(){const st=$("#stage"),w=st.clientWidth,h=st.clientHeight;if(!w)return;const wide=innerWidth>=900;css=wide?Math.min(w,h*.8):Math.min(w,Math.max(h*.8,Math.min(w,520)));const ch=css*1.25;cv.style.width=css+"px";cv.style.height=ch+"px";
 const sh=wide?0:$("#sheet").offsetHeight,vis=h-sh;let y=(h-ch)/2;if(y<0||sh){const f=(mode?.power!=null?null:target??sel);y=f==null?(sh?0:Math.min(0,y)):Math.max(h-sh-ch,Math.min(Math.max(0,(vis-ch)/2),vis/2-REGIONS[f].y/MAPH*ch))}
 cv.style.transform=`translate(${(w-css)/2}px,${y}px)`;draw()}
new ResizeObserver(fit).observe($("#stage"));
cv.addEventListener("click",e=>{if(!S||busy)return;const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*MAPW,y=(e.clientY-b.top)/b.height*MAPH;
 let r=rid[(y|0)*MAPW+(x|0)],m=1e9;if(r===255||r===undefined){REGIONS.forEach((q,i)=>{const d=Math.hypot(q.x-x,q.y-y);if(d<m&&d<34){m=d;r=i}})}
 if(r===255||r===undefined){sel=target=mode=null;return render()}
 if(mode?.power!=null){if(targets().includes(r))castAt(r);else{mode=null;sel=r;render()}return}
 if(sel!=null&&sel!==r&&targets().includes(r)){target=r;resetArmy(1);return render()}
 sel=r;target=null;render()});
// ---------- 狀態查詢
const mine=f=>S&&f>=0&&(room?S.seats[f].id===Net.uid&&S.seats[f].k==="human":S.seats[f].k==="human"),canAct=()=>S&&S.status==="play"&&!busy&&mine(S.turn);
const me=()=>mine(S.turn)?S.turn:Math.max(0,[0,1,2].findIndex(mine));
const humans=()=>S.seats.filter(s=>s.k==="human").length;
function save(){if(!S)return;if(room){S.v++;Net.commit(room,S,w=>{toast(w==="stale"?"棋局已有更新，重新同步":"連線中斷，這一步還沒有存上去",-1);if(w==="stale"){const c=room;Net.get(c).then(d=>{if(d&&room===c){S=null;busy=false;incoming(d)}})}})}else{store.set("tgj-solo",S);clearTimeout(save.t);save.t=setTimeout(()=>Net.saveSolo(S),900)}}
function toast(t,f=-1){const d=document.createElement("div");d.textContent=t;d.style.setProperty("--c",col(f));$("#toast").append(d);while($("#toast").children.length>3)$("#toast").firstChild.remove();setTimeout(()=>d.remove(),3200)}
// ---------- 面板
function render(){if(!S)return;const f=me(),F=S.fac[f],I=E.income(S,f),own=E.owned(S,f).length,act=canAct();
 document.documentElement.style.setProperty("--fc",FACTIONS[f].color);
 const sg=n=>`<u class="${n<0?"neg":""}">${n<0?"−":"+"}${Math.abs(n)}</u>`;
 $("#top").innerHTML=`<div class="who"><span class="flag"></span><b>${esc(E.name(S,f))}</b><span class="dim sm">${FACTIONS[f].ranks[E.rank(S,f)]}</span><span class="grow"></span><span>第 ${S.round}/${E.LIMIT} 回合</span><button data-a="menu">選單</button></div>
 <div class="res"><span><i>金</i> ${F.g}${sg(I.g)}</span><span><i>糧</i> ${F.f}${sg(I.f)}</span><span><i>威望</i> ${F.p}${sg(I.p)}</span><span><i>領地</i> ${own}/${E.NEED}</span></div>`;
 const of=S.offer.some(o=>o.to===f)&&act,late=room&&!act&&S.status==="play"&&!busy&&Date.now()-S.since>(S.seats[S.turn].k==="ai"?15e3:12e4);
 $("#bar").innerHTML=`<button data-a="power" ${act?"":"disabled"}>謀略</button><button data-a="court" ${act?"":"disabled"} ${E.canFound(S,f)&&act||of?'class="gold"':""}>朝廷</button><button data-a="log">戰報</button>`+
  (S.status==="over"?`<button class="gold end" data-a="ending">看結局</button>`:late?`<button class="gold end" data-a="proxy">代打這回合</button>`:`<button class="${act?"go":""} end" data-a="end" ${act?"":"disabled"}>${act?"結束回合":"等待"+(S.seats[S.turn].k==="ai"?FACTIONS[S.turn].s:"對手")}</button>`);
 $("#sheet").innerHTML=target!=null&&act?march():sel!=null?region(sel):innerWidth>=900?`<h2 class="px" style="font-size:22px">天冠墟懸而未決</h2><p class="dim" style="margin-top:8px">占有天冠墟與 ${E.NEED} 塊領地，守到自己的下一回合，就能加冕為共主。</p>`:"";
 $("#sheet").style.setProperty("--c",sel!=null?col(S.reg[target??sel].o):"var(--gold)");
 let h="";if(sel==null||mode?.power!=null){if(mode?.power!=null)h=`點選發亮的領地，施行「${FACTIONS[f].powers[mode.power].n}」`;else if(act)h=S.round===1?"點選自己的領地，再點相鄰的領地就能出兵":"";else if(S.status==="play")h=`${esc(E.name(S,S.turn))}${S.seats[S.turn].name?"（"+esc(S.seats[S.turn].name)+"）":""}行動中`}
 $("#hint").innerHTML=h?`<span>${h}</span>`:"";fit()}
const army=(o,n)=>`<div class="army">${n.map((x,u)=>x?`<div>${uspr(o,u,1.5)}${x}<small>${UNITS[u].n}</small></div>`:"").join("")||'<span class="dim">沒有守軍</span>'}</div>`;
const pips=n=>`<span class="pip">${"■".repeat(n)}${"□".repeat(3-n)}</span>`;
function region(i){const R=S.reg[i],Q=REGIONS[i],T=TERRAIN[Q.t],tot=R.t.map((x,u)=>x+R.m[u]),tired=E.sum(R.m),ok=canAct()&&R.o===S.turn,F=S.fac[S.turn],hs=heroesAt(i),room4=E.cap(S,i)-R.q;
 let h=`<div class="sh"><span class="flag" style="background:${col(R.o)}"></span><div><h2>${Q.n}</h2><p class="dim sm">${T.n}・${esc(E.name(S,R.o))}</p></div><button class="x" data-a="close" aria-label="關閉">✕</button></div>
 <p class="sm dim">${T.tip}　產出 金 ${Math.round(T.g*(1+.35*R.d))}、糧 ${Math.round(T.f*(1+.35*R.d))}</p><p class="px">城防 ${pips(R.w)}　開發 ${pips(R.d)}</p>${army(R.o,tot)}`;
 if(hs.length)h+=`<p class="sm">駐守：${hs.map(x=>HEROES[x].t+" "+HEROES[x].n).join("、")}</p>`;
 if(!ok)return h;
 h+=`<p class="sm dim">${E.sum(R.t)?`${E.sum(R.t)} 名可行動${tired?`，${tired} 名休整中`:""}。點相鄰領地出兵。`:"部隊休整中，下回合才能行動。"}</p>`;
 h+=UNITS.map((u,k)=>{const c=E.cost(S.turn,k),mx=Math.min(room4,Math.floor(F.g/c));return`<div class="unit">${uspr(S.turn,k,1.1)}<div><b>${uname(S.turn,k)}</b><div class="sm dim">${c} 金・剋${["騎","弓","步"][k]}兵</div></div><div class="row" style="flex-wrap:nowrap;gap:6px"><button data-a="rec" data-u="${k}" data-n="1" ${mx<1?"disabled":""}>+1</button><button data-a="rec" data-u="${k}" data-n="5" ${mx<1?"disabled":""}>+${mx>0?Math.min(5,mx):5}</button></div></div>`}).join("");
 h+=`<p class="sm dim" style="margin:4px 0 8px">本回合還可徵兵 ${Math.max(0,room4)} 名，新兵下回合可行動</p><div class="g2">${["d","w"].map(k=>`<button data-a="build" data-k="${k}" ${R.b||R[k]>=3||F.g<E.buildCost(R,k)?"disabled":""}>${k==="d"?"開發":"築城"}<br><span class="sm">${R[k]>=3?"已滿級":R.b?"本回合已動工":E.buildCost(R,k)+" 金"}</span></button>`).join("")}</div>`;
 return h}
const heroesAt=i=>S.her.map((h,k)=>k).filter(k=>S.her[k].at===i&&!S.her[k].hurt&&HEROES[k].f===S.reg[i].o),freeH=i=>heroesAt(i).filter(k=>!S.her[k].mv);
function resetArmy(p){amt=S.reg[sel].t.map(x=>Math.round(x*p));withH=p?freeH(sel):[]}
function march(){const R=S.reg[sel],B=S.reg[target],own=B.o===S.turn,T=TERRAIN[REGIONS[target].t],n=E.sum(amt),c=own?1:n?E.chance(E.ratio(S,S.turn,target,amt,withH)):0,dn=B.t.map((x,u)=>x+B.m[u]),pc=Math.round(c*100);
 return`<div class="sh"><span class="flag" style="background:${col(B.o)}"></span><div><h2>${REGIONS[sel].n} → ${REGIONS[target].n}</h2><p class="dim sm">${own?"調動部隊":`進攻${esc(E.name(S,B.o))}・${T.n}・城防 ${B.w}`}</p></div><button class="x" data-a="unt" aria-label="取消">✕</button></div>
 ${own?"":army(B.o,dn)+(heroesAt(target).length?`<p class="sm">守將：${heroesAt(target).map(x=>HEROES[x].n).join("、")}</p>`:"")}
 ${R.t.map((x,u)=>x?`<div class="unit">${uspr(S.turn,u,1.1)}<b>${uname(S.turn,u)}</b><div class="step"><button data-a="amt" data-u="${u}" data-n="-1" aria-label="減少">−</button><output>${amt[u]}/${x}</output><button data-a="amt" data-u="${u}" data-n="1" aria-label="增加">＋</button></div></div>`:"").join("")}
 ${freeH(sel).length?`<div class="her">${freeH(sel).map(h=>`<button data-a="hero" data-h="${h}" aria-pressed="${withH.includes(h)}">${spr("heroes",h,1)}<span>${HEROES[h].n}<br><span class="sm">攻+${HEROES[h].w}% 守+${HEROES[h].d}%</span></span></button>`).join("")}</div>`:""}
 <div class="g3" style="margin:8px 0">${[["全軍",1],["半數",.5],["清空",0]].map(([t,p])=>`<button data-a="pre" data-p="${p}">${t}</button>`).join("")}</div>
 <div class="foot">${own?"":`<p class="px">勝算 ${pc}%　${pc>=90?"勢在必得":pc>=65?"佔上風":pc>=35?"勝負難料":"凶多吉少"}</p><div class="odds"><i style="width:${pc}%"></i></div>`}
 <button class="${own?"go":"red"}" style="width:100%" data-a="march" ${n||own&&withH.length?"":"disabled"}>${own?"調動":"進攻"}</button></div>
 <button class="txt" style="width:100%" data-a="look">只看${REGIONS[target].n}的情報</button>`}
// ---------- 對話框
let closeM=null;
function modal(html,c){const m=$("#modal");m.innerHTML=`<div class="card" role="dialog" aria-modal="true" style="--c:${c||"var(--gold)"}">${html}</div>`;m.hidden=false;m.scrollTop=0;m.querySelector("button")?.focus({preventScroll:true});return new Promise(r=>{closeM=v=>{closeM=null;m.hidden=true;m.innerHTML="";r(v)}})}
const story=(t,ps,f,btn="繼續")=>modal(`<div class="cast">${HEROES.map((h,i)=>f==null||h.f===f?spr("heroes",i,f==null?1:2.4):"").join("")}</div><h2>${esc(t)}</h2><div class="story">${ps.map(p=>`<p>${esc(p)}</p>`).join("")}</div><button class="go" data-m="1">${btn}</button>`,f==null?"#7a4a63":col(f));
const fx=x=>[["g","金"],["f","糧"],["p","威望"]].filter(([k])=>x[k]).map(([k,n])=>`${n} ${x[k]>0?"+":"−"}${Math.abs(x[k])}`).concat((x.t||[]).map((v,u)=>v?`${UNITS[u].n} ${v>0?"+":"−"}${Math.abs(v)}`:"").filter(Boolean)).join("、");
// ---------- 戰鬥畫面
function battle(r){return new Promise(done=>{const def=r.o>=0?FACTIONS[r.o].n:"守軍";modal(`<h2 style="text-align:center">${REGIONS[r.b].n}之戰</h2><canvas id="bt" width="360" height="190"></canvas><div class="row" style="justify-content:space-between"><b class="px" style="color:${col(r.f)}">${esc(E.name(S,r.f))}</b><b class="px dim">${esc(r.o<0?def:E.name(S,r.o))}</b></div><p id="br" class="px" style="font-size:20px;text-align:center;min-height:32px"></p><button data-m="1" class="go">略過</button>`,col(r.f)).then(()=>{stop=true;done()});
 let stop=false;const c=$("#bt").getContext("2d");c.imageSmoothingEnabled=false;const T=REGIONS[r.b].t,G={plain:"#7eb03e",forest:"#5c923a",mount:"#9c8e74",snow:"#e2eaf0",desert:"#e8c47c",swamp:"#708856",holy:"#8cb84c",throne:"#968084"}[T];
 const mk=(n,l,f,L)=>{const o=[];n.forEach((x,u)=>{const k=Math.min(9,Math.ceil(x/2)),a=Math.min(k,Math.ceil(l[u]/2));for(let i=0;i<k;i++)o.push({u,f,L,x:[78,112,34][u]-Math.floor(i/3)*20+(i%3)*5,y:66+(i%3)*36+(u===1?6:0),die:i>=a?.45+Math.random()*.42:9})});return o.sort((p,q)=>p.y-q.y)};
 const us=[...mk(r.n,r.left,r.f,1),...mk(r.dn,r.dleft,r.o,0)].sort((p,q)=>p.y-q.y),t0=performance.now(),D=still?1:2300;clash();
 (function fr(){if(stop||!document.body.contains(c.canvas))return;const t=Math.min(1,(performance.now()-t0)/D),shk=t>.35&&t<.85?Math.sin(t*160)*1.5:0;c.setTransform(1,0,0,1,0,0);c.fillStyle="#7cc4d8";c.fillRect(0,0,360,60);c.fillStyle="#5aa0b0";for(let i=0;i<9;i++)c.fillRect(i*44-10,60-(i*37%23)-8,40,40);c.fillStyle=G;c.fillRect(0,58,360,140);c.fillStyle="#0002";for(let i=0;i<40;i++)c.fillRect(i*97%360,64+i*53%126,5,2);
  for(const p of us){const go=Math.min(1,t/.35),adv=go*(p.u===2?22:58),bob=t<.35?Math.abs(Math.sin(t*50+p.y))*3:0;let x=p.x+adv+(p.L?shk:-shk)*(p.u===2?0:2);const dead=t>p.die;if(dead){const a=Math.max(0,1-(t-p.die)*5);if(!a)continue;c.globalAlpha=a}
   c.setTransform(p.L?-1:1,0,0,1,p.L?x+16:360-x-16,p.y-bob+(dead?6:0));c.drawImage(A.units,((p.f<0?3:p.f)*3+p.u)*32,0,32,38,0,0,40,47);c.globalAlpha=1}
  c.setTransform(1,0,0,1,0,0);if(t>.35&&t<.85){c.fillStyle="#fff6c8";for(let i=0;i<7;i++){const x=150+Math.random()*60,y=74+Math.random()*96;c.fillRect(x,y,10,2);c.fillRect(x+4,y-4,2,10)}}
  if(t>=1){const lost=(a,b)=>E.sum(a)-E.sum(b);$("#br").textContent=(r.win?(r.f===me()?"攻下了":"失守了"):(r.f===me()?"攻勢受挫":"守住了"))+`　折損：攻方 ${lost(r.n,r.left)}・守方 ${lost(r.dn,r.dleft)}`;$("#modal [data-m]").textContent="繼續";return}
  requestAnimationFrame(fr)})()})}
let ac=null;function clash(){if(muted)return;try{ac=ac||new AudioContext;for(let i=0;i<8;i++){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+.8+i*.14;o.type="square";o.frequency.setValueAtTime(700+Math.random()*900,t);o.frequency.exponentialRampToValueAtTime(140,t+.09);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0005,t+.1);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.11)}}catch(e){}}
// ---------- 行動
async function did(rep){save();if(rep?.type==="battle"){busy=true;render();await battle(rep);busy=false;if(rep.win){sel=rep.b;
   if(rep.b===E.THRONE&&!S.fac[rep.f].seen.throne){S.fac[rep.f].seen.throne=1;save();await story("天冠墟",STORY[rep.f].throne,rep.f)}
   if(rep.out!=null)toast(`${FACTIONS[rep.out].n}滅亡`,rep.out)}}
 target=null;if(S.status==="over")return ending();render()}
function castAt(i){const k=mode.power,P=FACTIONS[S.turn].powers[k];if(E.power(S,k,i)){toast(P.n+"："+REGIONS[i].n,S.turn);mode=null;sel=i;did()}}
async function powers(){const f=S.turn,F=S.fac[f];const k=await modal(`<h2>謀略</h2><p class="dim">每回合可施行一次。現有威望 ${F.p}${F.pw?"，本回合已施行過":""}</p>${FACTIONS[f].powers.map((p,i)=>{const no=F.pw||F.p<p.c||p.t!=="none"&&!E.powerTargets(S,p).length;return`<button class="opt ${no?"":"go"}" data-m="${i+2}" ${no?"disabled":""}><span>${p.n}　威望 ${p.c}</span><small>${p.d}</small></button>`}).join("")}<button data-m="0">返回</button>`,col(f));
 if(k>1){const P=FACTIONS[f].powers[k-2];if(P.t==="none"){if(E.power(S,k-2)){toast(P.n,f);did()}}else{mode={power:k-2};target=null;sel=sel??E.owned(S,f)[0];render();$("#sheet").innerHTML="";fit()}}}
async function court(){const f=S.turn,F=S.fac[f],n=E.owned(S,f).length,can=E.canFound(S,f),of=S.offer.filter(o=>o.to===f);
 const r=await modal(`<h2>朝廷</h2>${F.nation?`<p>國號「${esc(F.nation)}」，金糧收入 +12%。</p>`:`<div><h3 style="font-size:20px">建國稱王</h3><p class="sm dim" style="margin:4px 0 8px">需要 6 塊領地（現有 ${n}）與 30 威望（現有 ${F.p}）。建國後金糧收入 +12%。</p><label class="sm" for="nat">國號</label><input id="nat" maxlength="10" value="${esc(FACTIONS[f].names[0])}" ${can?"":"disabled"}><button class="gold" style="width:100%;margin-top:8px" data-m="found" ${can?"":"disabled"}>祭告天地，建國</button></div>`}
 <h3 style="font-size:20px">外交</h3>${of.map(o=>`<p>${esc(E.name(S,o.from))}提議休戰三回合。</p><div class="g2"><button class="go" data-m="y${o.from}">同意</button><button data-m="n${o.from}">拒絕</button></div>`).join("")}
 ${[0,1,2].filter(o=>o!==f).map(o=>{const P=E.pactOn(S,f,o),sent=S.offer.some(x=>x.from===f&&x.to===o);return`<div class="row"><span class="flag" style="background:${col(o)}"></span><span class="grow">${esc(E.name(S,o))}<br><span class="sm dim">${S.fac[o].out?"已滅亡":`${E.owned(S,o).length} 塊領地${P?`，休戰至第 ${S.pact[[f,o].sort().join("")]} 回合`:""}`}</span></span><button data-m="t${o}" ${S.fac[o].out||P||sent||F.p<6?"disabled":""}>${sent?"已提議":"休戰 6 威望"}</button></div>`}).join("")}
 <button data-m="0">返回</button>`,col(f));
 if(!r)return;if(r==="found"){E.found(S,court.nat);save();render();await story(`國號「${S.fac[f].nation}」`,STORY[f].nation,f);did()}
 else if(r[0]==="t"){E.offer(S,+r[1]);toast("使者已經出發",f);did()}else if(r[0]==="y"||r[0]==="n"){E.answer(S,+r[1],r[0]==="y");did()}}
$("#modal").addEventListener("input",e=>{if(e.target.id==="nat")court.nat=e.target.value.trim()});
const logs=()=>modal(`<h2>戰報</h2><div class="logs">${S.log.slice().reverse().map(l=>`<p style="--c:${col(l.f)}"><span class="dim">第 ${l.r} 回合</span>　${esc(l.x)}</p>`).join("")||"<p>大陸還很平靜。</p>"}</div><button data-m="0">返回</button>`);
const HOW=`<div class="story"><p><b class="px">目標</b>　占有天冠墟和至少 ${E.NEED} 塊領地，守到自己的下一回合就會加冕。消滅所有對手也算勝利；第 ${E.LIMIT} 回合結束時以國力分勝負。</p><p><b class="px">出兵</b>　點自己的領地，再點相鄰領地。打之前會顯示勝算。打過仗或移動過的部隊要休整一回合。</p><p><b class="px">兵種</b>　騎兵剋弓兵，弓兵剋步兵，步兵剋騎兵。山地、森林和城防對守方有利。</p><p><b class="px">內政</b>　金用來徵兵和建設，糧用來養兵，糧盡會逃兵。威望用來施行謀略、外交與建國。</p><p><b class="px">英雄</b>　跟著部隊出征可以加成戰力。戰敗會負傷，兩三回合後回到王都。</p></div>`;
async function menu(){const r=await modal(`<h2>選單</h2>${room?`<p>房號 <b class="px" style="color:var(--gold)">${room}</b>　進度會自動存檔</p>`:'<p class="dim">進度會自動存檔</p>'}<button data-m="how">怎麼玩</button><button data-m="snd">${muted?"開啟音樂與音效":"關閉音樂與音效"}</button><button data-m="cred">素材來源</button><button data-m="quit">回到標題</button><button class="go" data-m="0">繼續遊戲</button>`);
 if(r==="how")await modal(`<h2>怎麼玩</h2>${HOW}<button class="go" data-m="0">知道了</button>`);if(r==="snd")sound();if(r==="cred")credits();if(r==="quit")home()}
const credits=()=>modal(`<h2>素材來源</h2><div class="story sm"><p>冒險世界的人物、怪物、建築與地面：本作自製 3D 模型預先算圖。</p><p>國戰棋局的角色與兵種：Dungeon Crawl Stone Soup 圖磚（CC0），由 Crawl 開發者與美術創作，經重新組合。</p><p>樹木與岩石：Kenney「Roguelike/RPG Pack」（CC0）。</p><p>道具圖示：Dungeon Crawl Stone Soup 圖磚（CC0）。</p><p>音樂：pixel-boy 與 AAA「Ninja Adventure」（CC0）。</p><p>字型：Cubic 11 俐方體（SIL OFL 1.1）。</p><p>地圖、城堡、宮殿、神殿、工坊、傳送陣、戰馬為本作自製。世界觀靈感來自早期華文國戰線上遊戲，故事、國名與人物皆為原創。</p></div><button class="go" data-m="0">返回</button>`);
function sound(){muted=!muted;const b=$("#bgm");b.volume=.35;muted?b.pause():b.play().catch(()=>{})}
async function ending(){render();const o=S.over;const win=mine(o.w);await story({crown:"加冕共主",conquest:"天下一統",score:"三十年終局"}[o.how],STORY[o.w].win,o.w,"看結算");
 const r=await modal(`<h2>${win?"你贏得了天冠":esc(E.name(S,o.w))+"贏得了天冠"}</h2>${[0,1,2].sort((a,b)=>o.score[b]-o.score[a]).map(f=>`<div class="row"><span class="flag" style="background:${col(f)}"></span><span class="grow">${esc(E.name(S,f))}</span><b class="px">國力 ${o.score[f]}</b></div>`).join("")}<button class="go" data-m="home">回到標題</button><button data-m="0">看看地圖</button>`,col(o.w));
 if(!room)store.del("tgj-solo");if(r==="home")home()}
// ---------- 回合流程
async function begin(){sel=target=mode=null;const f=S.turn;if(!room&&humans()>1){render();await modal(`<h2>輪到${esc(E.name(S,f))}</h2><p>請把裝置交給${FACTIONS[f].s}的玩家。</p><button class="go" data-m="1">開始第 ${S.round} 回合</button>`,col(f))}
 render();const F=S.fac[f];if(!F.seen.start){F.seen.start=1;save();await story("天冠裂三",PROLOGUE,null);await story(FACTIONS[f].n,STORY[f].start,f,"出征")}
 while(S.ev&&S.ev.f===f&&mine(f)){const ev=EVENTS[S.ev.id],k=await modal(`<h2>${ev.n}</h2><p style="font-size:17px;line-height:1.8">${ev.d}</p>${ev.c.map((c,i)=>`<button class="opt" data-m="${i+1}" ${E.eventOk(S,i)||i?"":"disabled"}><span>${c[0]}</span><small>${fx(c[1])}</small></button>`).join("")}`,col(f));E.choose(S,k-1);save();render()}
 if(S.offer.some(o=>o.to===f))toast("有使者求見，請到朝廷回覆",f);render()}
async function advance(){ // 由這台裝置推進電腦的回合
 busy=true;sel=target=mode=null;render();
 while(S&&S.status==="play"&&S.seats[S.turn].k==="ai"){let n=0,r;const G=S,f=S.turn;render();
  while(n++<60&&S===G&&S.status==="play"&&(r=E.aiStep(S))){if(r.type==="battle"){flash=r.b;draw();const hit=mine(r.o);if(hit){render();await battle(r);}else{toast(r.win?`${E.name(S,f)}攻佔${REGIONS[r.b].n}`:`${E.name(S,f)}進攻${REGIONS[r.b].n}失利`,f);await wait(still?60:420)}flash=null;tkey="";draw()}
   else if(r.type==="found"){toast(`${FACTIONS[f].n}建國，國號「${S.fac[f].nation}」`,f);await wait(500)}else if(r.type==="power"){toast(`${E.name(S,f)}施行「${FACTIONS[f].powers[r.k].n}」`,f);draw();await wait(380)}else if(n%4===0)await wait(40)}
  if(S!==G)break;if(S.status==="play")E.endTurn(S);save();await wait(still?30:180)}
 busy=false;if(!S)return;if(S.status==="over")return ending();mine(S.turn)?begin():render()}
async function endTurn(){const f=S.turn,idle=E.owned(S,f).filter(i=>E.sum(S.reg[i].t)>5).length;if(S.round<=2&&S.fac[f].g>=40){const r=await modal(`<h2>還有 ${S.fac[f].g} 金沒用</h2><p>可以點自己的領地徵兵或建設。確定要結束回合嗎？</p><div class="g2"><button data-m="0">再想想</button><button class="go" data-m="1">結束回合</button></div>`,col(f));if(!r)return}
 E.endTurn(S);save();if(S.status==="over")return ending();S.seats[S.turn].k==="ai"?advance():mine(S.turn)?begin():(sel=null,render())}
async function proxy(){if(!await Net.drive(room))return toast("已經有人在代打了",-1);const v=S.v,x=await Net.get(room);if(x&&x.v>v)return incoming(x);if(S.seats[S.turn].k!=="ai"){busy=true;render();E.aiTurn(S);busy=false;save();if(S.status==="over")return ending()}S.seats[S.turn].k==="ai"?advance():mine(S.turn)?begin():render()}
setInterval(()=>{if(room&&S&&!busy&&held)return incoming(held);if(room&&S&&!busy&&!canAct()&&$("#modal").hidden&&!$("#app").hidden)render()},8000);
// ---------- 連線
let held=null;
function incoming(d,m){if(!S&&m?.fromCache)return;if(d.status==="lobby")return S?null:lobby(d);if(S&&d.v<=S.v)return;const fresh=!S,was=S?.turn,old=S?.log.at(-1);const prevRound=S?.round;if(busy&&!fresh){held=d;return}held=null;S=d;view="app";tkey="";show("app");
 if(!fresh)S.log.slice(S.log.findIndex(l=>old&&l.r===old.r&&l.x===old.x)+1).slice(-3).forEach(l=>toast(l.x,l.f));
 if(S.status==="over"){if(!fresh)$("#modal").hidden=true;return ending()}
 if(mine(S.turn)&&(fresh||was!==S.turn||prevRound!==S.round)){toast("輪到你了",S.turn);if(closeM)closeM(0);begin()}else render()}
function enter(c){leave();room=c;S=null;view="lobby";unwatch=Net.watch(c,incoming,()=>toast("連線已中斷，請重新開啟頁面",-1))}
function leave(){unwatch?.();unwatch=null;room=null}
let lob=null;
function lobby(d){lob=d;if(view!=="lobby"&&view!=="room")return;view="room";show("menu");const host=d.host===Net.uid,mineI=d.seats.findIndex(s=>s.id===Net.uid);
 $("#menu").innerHTML=`<div class="under" style="min-height:100%"><div class="wrap"><button class="txt" data-a="home" style="justify-self:start">離開房間</button><p style="text-align:center">把房號告訴朋友</p><div class="code">${esc(d.code)}</div>${Net.link?'<button data-a="invite">複製邀請連結</button>':""}
 ${d.seats.map((s,f)=>`<div class="fac" style="--fc:${col(f)}">${spr("heroes",f*3,2)}<div><h3>${FACTIONS[f].n}</h3><p class="sm dim">${FACTIONS[f].era}</p><p>${s.k==="human"?esc(s.name||"玩家")+(s.id===Net.uid?"（你）":""):"空位"}</p></div>${s.k!=="human"?`<div class="seat"><button data-a="sit" data-f="${f}" style="width:100%">${mineI<0?"坐這裡":"換到這裡"}</button></div>`:""}</div>`).join("")}
 ${host?`<button class="go big" data-a="start" ${mineI<0?"disabled":""}>開戰</button><p class="sm dim">空位會由電腦扮演。</p>`:"<p style='text-align:center'>等待房主開戰</p>"}</div></div>`}
const myName=()=>(store.get("tgj-name")||"").trim().slice(0,12);
async function sit(f){const n=await(Net.sit?Net.sit(room,f,myName()):Net.locked(room,d=>{if(d.status!=="lobby"||d.seats[f].k==="human")return null;d.seats=d.seats.map((s,i)=>i===f?{k:"human",id:Net.uid,name:myName()}:s.id===Net.uid?{k:"open"}:s);d.v++;return d})).catch(()=>null);if(!n)note("這個位子剛剛被坐走了，或連線不穩，請再試一次。")}
async function startRoom(){const d=await Net.get(room);if(!d||d.status!=="lobby")return;const s=E.create(d.seats.map(x=>x.k==="human"?x:{k:"ai"}),Math.random()*2**31|0,d.level);s.v=d.v+1;s.host=d.host;Net.commit(room,s,()=>note("開戰失敗，請再試一次。"));incoming({...s,code:room});if(S.seats[S.turn].k==="ai")advance()}
const note=t=>modal(`<p style="font-size:17px">${esc(t)}</p><button class="go" data-m="0">知道了</button>`);
// ---------- 標題與設定
function show(id){$("#world").hidden=id!=="world";$("#menu").hidden=id!=="menu";$("#app").hidden=id!=="app";if(id==="app")requestAnimationFrame(fit)}
let saved=null;
function home(){leave();S=null;busy=false;view="home";if(closeM)closeM(0);show("menu");saved=store.get("tgj-solo");paintHome();(Net.idle?.()?new Promise(()=>{}):Net.ready).then(async()=>{if(!saved){saved=await Net.loadSolo();if(saved?.status!=="play")saved=null}if(view==="home")paintHome()})}
function paintHome(){$("#menu").innerHTML=`<div class="hero"><h1>天冠紀</h1><div class="troupe">${[6,1,4].map(i=>spr("heroes",i,3)).join("")}</div></div><div class="under"><div class="wrap"><p style="text-align:center;font-size:17px">王國、帝朝、神庭。一頂碎成三片的冠冕。</p>
 ${saved?.status==="play"?`<button class="gold big" data-a="resume">繼續　${FACTIONS[Math.max(0,saved.seats.findIndex(s=>s.k==="human"))].s}・第 ${saved.round} 回合</button>`:""}
 <button class="red big" data-a="world">冒險世界<br><span class="sm">公共地圖、任務、建立自己的國家</span></button><h2 style="font-size:22px;margin-top:6px">國戰棋局</h2><button class="big" data-a="new" data-k="solo">單人爭霸</button><div class="g2"><button data-a="online">線上對戰</button><button data-a="new" data-k="hot">同機輪流</button></div><div class="g2"><button data-a="how">怎麼玩</button><button data-a="cred">素材來源</button></div>${Net.key?'<button class="txt" data-a="move">備份或換裝置</button>':""}</div></div>`}
const seg=(k,o,v)=>`<div class="seg">${o.map(([x,t])=>`<button data-a="set" data-k="${k}" data-v="${x}" aria-pressed="${String(x)===String(v)}">${t}</button>`).join("")}</div>`;
function paintSetup(){view="setup";const hot=setup.kind==="hot";$("#menu").innerHTML=`<div class="under" style="min-height:100%"><div class="wrap"><button class="txt" data-a="home" style="justify-self:start">返回</button><h2 style="font-size:28px">${hot?"誰來爭天冠？":"選擇你的陣營"}</h2>
 ${FACTIONS.map((F,f)=>`<div class="fac" style="--fc:${F.color}">${spr("heroes",f*3,2.2)}<div><h3>${F.n}</h3><p class="sm dim">${F.era}・${F.crown}</p><p class="sm">${F.desc}</p><p class="sm" style="color:var(--gold)">${F.perk}</p></div><div class="seat ${hot?"g2":""}">${hot?`<button data-a="seat" data-f="${f}" data-v="human" aria-pressed="${setup.seats[f]==="human"}">玩家</button><button data-a="seat" data-f="${f}" data-v="ai" aria-pressed="${setup.seats[f]==="ai"}">電腦</button>`:`<button style="width:100%" data-a="pick" data-f="${f}" aria-pressed="${setup.seats[f]==="human"}">${setup.seats[f]==="human"?"已選擇":"選擇"}</button>`}</div></div>`).join("")}
 <p class="px">電腦強度</p>${seg("level",[[0,"溫和"],[1,"普通"],[2,"好戰"]],setup.level)}<button class="go big" data-a="play" ${setup.seats.includes("human")?"":"disabled"}>開始</button></div></div>`}
async function paintOnline(){view="online";const M=$("#menu"),head=`<button class="txt" data-a="home" style="justify-self:start">返回</button><h2 style="font-size:28px">線上對戰</h2>`,put=h=>{M.innerHTML=`<div class="under" style="min-height:100%"><div class="wrap">${head}${h}</div></div>`};put("<p>連線中</p>");
 const ok=await Net.ready;if(view!=="online")return;if(!ok)return put(`<p>${Net.hint||"這裡目前無法連線。請登入 Claude 後再開啟這個頁面，或先玩單人與同機模式。"}</p>`);
 if(Net.readonly)return put("<p>你目前只能觀看這個頁面。請頁面的主人在分享選單把你加為編輯者，就能一起玩。</p>");
 put(`<label for="nm">你的稱呼</label><input id="nm" maxlength="12" value="${esc(myName())}" placeholder="例如：阿曜"><button class="red big" data-a="mkroom">開新房間</button><label for="cd">或輸入房號</label><div class="row" style="flex-wrap:nowrap"><input id="cd" maxlength="5" autocapitalize="characters" autocomplete="off" placeholder="五碼房號"><button class="go" data-a="join" style="white-space:nowrap">加入</button></div><div id="rooms" class="wrap"></div>`);
 try{const l=(await Net.list()).filter(d=>d.status==="lobby"||d.status==="play"&&d.seats.some(s=>s.id===Net.uid)).slice(0,12);if(view==="online"&&l.length)$("#rooms").innerHTML=`<h3 style="font-size:20px;margin-top:8px">進行中</h3>`+l.map(d=>`<button data-a="room" data-c="${esc(d.code)}">${esc(d.code)}　${d.status==="lobby"?"等人加入":`第 ${d.round} 回合${d.seats[d.turn].id===Net.uid?"・輪到你":""}`}</button>`).join("")}catch(e){}}
async function mkroom(){try{const c=await Net.create({v:1,status:"lobby",host:Net.uid,level:1,at:Date.now(),seats:[{k:"human",id:Net.uid,name:myName()},{k:"open"},{k:"open"}]});enter(c)}catch(e){note(/full/.test(e?.message)?"你開的房間太多了，等舊的結束再開。":"開房失敗，請確認網路連線後再試一次。")}}
async function join(c){c=c.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c))return note("房號是五個英文字母或數字。");try{const d=await Net.get(c);if(!d)return note("找不到這個房間。");if(d.status!=="lobby"&&!d.seats.some(s=>s.id===Net.uid))return note("這一局已經開打了。");enter(c)}catch(e){note("暫時連不上，請再試一次。")}}
function startLocal(s){leave();S=s;tkey="";show("app");save();S.seats[S.turn].k==="ai"?advance():begin()}
async function invite(){const u=Net.link(room);try{await navigator.clipboard.writeText(u);note("已複製。傳給朋友，點開就能加入。")}catch(e){modal(`<h2>邀請連結</h2><input readonly value="${esc(u)}" aria-label="邀請連結"><button class="go" data-m="0">知道了</button>`)}}
async function move(){await Net.ready;move.v="";const r=await modal(`<h2>備份或換裝置</h2><p>這組金鑰就是你的角色。在另一台裝置貼上，就能接著玩。拿到它的人也能使用你的角色，請不要公開。</p><input readonly value="${esc(Net.key())}" aria-label="你的金鑰"><button class="go" data-m="copy">複製我的金鑰</button><label for="mk">在這台裝置改用另一組金鑰</label><input id="mk" autocomplete="off" placeholder="貼上金鑰"><button data-m="use">換成這個角色</button><button data-m="0">返回</button>`);
 if(r==="copy"){try{await navigator.clipboard.writeText(Net.key());note("已複製，請收在安全的地方。")}catch(e){note("無法自動複製，請長按選取金鑰。")}}if(r==="use"){const k=move.v.trim();if(!/^[0-9a-f]{32}$/.test(k))return note("金鑰格式不對，應該是 32 個英文字母與數字。");if(await modal(`<h2>換成另一個角色？</h2><p>這台裝置目前的角色會被換掉。想留著的話，請先複製它的金鑰。</p><div class="g2"><button data-m="0">取消</button><button class="red" data-m="1">換掉</button></div>`)){Net.useKey(k)}}}
document.addEventListener("input",e=>{if(e.target.id==="mk")move.v=e.target.value});
const ACT={invite,move,world:()=>{leave();view="world";World.start()},menu,power:powers,court:()=>{court.nat=FACTIONS[S.turn].names[0];court()},log:logs,end:endTurn,ending,proxy,close(){sel=target=null;render()},unt(){target=null;render()},look(){sel=target;target=null;render()},
 rec(d){if(E.recruit(S,sel,+d.u,+d.n))did()},build(d){if(E.build(S,sel,d.k))did()},amt(d){const u=+d.u;amt[u]=Math.max(0,Math.min(S.reg[sel].t[u],amt[u]+ +d.n));render()},pre(d){resetArmy(+d.p);render()},hero(d){const h=+d.h;withH=withH.includes(h)?withH.filter(x=>x!==h):[...withH,h];render()},
 march(){const r=E.move(S,sel,target,amt,withH);if(r)did(r)},
 home,new(d){setup.kind=d.k;setup.seats=d.k==="hot"?["human","human","human"]:["human","ai","ai"];paintSetup()},pick(d){setup.seats=[0,1,2].map(f=>f==d.f?"human":"ai");paintSetup()},seat(d){setup.seats[d.f]=d.v;paintSetup()},set(d){setup[d.k]=+d.v;paintSetup()},play(){startLocal(E.create(setup.seats.map(k=>({k})),Math.random()*2**31|0,setup.level))},
 resume(){if(saved){const s=saved;startLocal(s)}},online:paintOnline,mkroom,join(){join($("#cd").value)},room(d){join(d.c)},sit(d){sit(+d.f)},start:startRoom,how:()=>modal(`<h2>怎麼玩</h2>${HOW}<button class="go" data-m="0">知道了</button>`),cred:credits};
const NEEDACT=["power","court","end","rec","build","amt","pre","hero","march"];
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;if(b.dataset.m!=null){const v=b.dataset.m;closeM?.(isNaN(v)?v:+v);return}const a=b.dataset.a;if(a&&(!NEEDACT.includes(a)||canAct())){const y=$("#menu").scrollTop,s=$("#sheet").scrollTop;ACT[a](b.dataset);if(["pick","seat","set"].includes(a))$("#menu").scrollTop=y;if(["rec","build","amt","pre","hero"].includes(a))$("#sheet").scrollTop=s}});
document.addEventListener("input",e=>{if(e.target.id==="nm")store.set("tgj-name",e.target.value)});
document.fonts?.load('20px "Cubic 11"',"天冠").then(()=>S&&draw());
window.TGJ={modal,esc,spr,home,show,name:myName};
const boot=d=>{const inv=Net.link&&/^#([A-Z0-9]{5})$/.exec(location.hash)?.[1];if(inv){history.replaceState(null,"",location.pathname);home();paintOnline().then(()=>{const c=$("#cd");if(c){c.value=inv;$("#nm").focus()}})}else if(d?.world){view="world";home();show("world");window.TGJ.pending=1}else if(d?.room){Net.ready.then(ok=>ok?enter(d.room):home())}else if(d?.S?.status==="play")startLocal(d.S);else home()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({world:typeof World!=="undefined"&&World.on,room,S:room?null:S}));hot?.ready?hot.ready(boot):boot(hot?.data);
}
