// 純規則：不碰畫面、不碰網路，狀態 S 可直接轉成 JSON
if(typeof require!=="undefined"&&typeof REGIONS==="undefined")Object.assign(globalThis,require("./data.js"));
const Engine=(()=>{
const LIMIT=30,NEED=12,THRONE=9;
const sum=a=>a[0]+a[1]+a[2],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rnd(S){let t=S.rng=(S.rng+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,1|t);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}
function create(seats,seed,level=1){
 const S={v:1,status:"play",round:1,turn:0,rng:seed|0,level,seats,log:[],ev:null,over:null,pact:{},offer:[],since:0,
  fac:FACTIONS.map(()=>({g:70,f:70,p:10,nation:"",war:0,pw:0,out:0,seen:{}})),
  reg:REGIONS.map((r,i)=>({o:-1,t:[0,0,0],m:[0,0,0],w:0,d:0,b:0,q:0})),
  her:HEROES.map(h=>({at:FACTIONS[h.f].home[0],hurt:0,mv:0}))};
 S.reg.forEach((r,i)=>{const T=REGIONS[i].t,k=()=>Math.floor(rnd(S)*4);
  r.t=T==="throne"?[10,5,8]:[4+k(),T==="plain"||T==="desert"?2+k():k()>>1,2+k()];if(T==="throne")r.w=2;if(T==="mount")r.w=1});
 FACTIONS.forEach((F,f)=>F.home.forEach((h,i)=>{S.reg[h].o=f;S.reg[h].t=i?[5,2,3]:[10,5,7];S.reg[h].w=i?0:1}));
 begin(S);return S}
const owned=(S,f)=>S.reg.map((r,i)=>i).filter(i=>S.reg[i].o===f);
const cost=(f,u)=>f===0&&u===1?14:UNITS[u].g;
const cap=(S,i)=>10+S.reg[i].d*4+(REGIONS[i].cap?8:0);
const pactOn=(S,a,b)=>a>=0&&b>=0&&(S.pact[[a,b].sort().join("")]||0)>=S.round;
function income(S,f){let g=0,fd=0,p=2,n=0;const F=S.fac[f];
 S.reg.forEach((r,i)=>{const T=TERRAIN[REGIONS[i].t];if(r.o===f){g+=T.g*(1+.35*r.d);fd+=T.f*(1+.35*r.d);p+=.5;if(REGIONS[i].cap)p+=2;if(i===THRONE)p+=4;n+=sum(r.t)+sum(r.m)}});
 if(f===1)g*=1.2;if(f===2)g*=.94;if(f===2)p*=1.35;const big=owned(S,f).length-8;if(big>0){g*=1-.03*big;fd*=1-.03*big}if(F.nation){g*=1.12;fd*=1.12}
 return{g:Math.round(g),f:Math.round(fd-n*.55),p:Math.round(p),n}}
function rank(S,f){const n=owned(S,f).length;return n>=NEED?3:S.fac[f].nation?2:n>=5?1:0}
const name=(S,f)=>f<0?"中立勢力":S.fac[f].nation||FACTIONS[f].n;
function log(S,x,f=-1){S.log.push({r:S.round,f,x});if(S.log.length>60)S.log.shift()}
function begin(S){const f=S.turn,F=S.fac[f];S.since=Date.now();
 for(const i of owned(S,f)){const r=S.reg[i];for(let u=0;u<3;u++){r.t[u]+=r.m[u];r.m[u]=0}r.b=0;r.q=0}
 S.her.forEach((h,i)=>{if(HEROES[i].f===f){h.mv=0;if(h.hurt>0&&!--h.hurt){const c=owned(S,f);h.at=c.includes(FACTIONS[f].home[0])?FACTIONS[f].home[0]:c[0]}}});
 F.war=0;F.pw=0;
 if(S.round>1){const I=income(S,f);F.g+=I.g;F.p+=I.p;F.f+=I.f;
  if(F.f<0){F.f=0;for(const i of owned(S,f))S.reg[i].t=S.reg[i].t.map(x=>Math.floor(x*.88));log(S,`${name(S,f)}糧草斷絕，士兵逃散`,f)}}
 if(owned(S,f).length>=NEED&&S.reg[THRONE].o===f&&S.round>1)return finish(S,f,"crown");
 if(S.round>2&&S.round%2===(f%2)&&rnd(S)<.6)S.ev={f,id:Math.floor(rnd(S)*EVENTS.length)}}
function score(S,f){return owned(S,f).length*10+owned(S,f).reduce((a,i)=>a+S.reg[i].d*3+S.reg[i].w+sum(S.reg[i].t)*.2,0)+S.fac[f].p*.2+(S.reg[THRONE].o===f?30:0)|0}
function finish(S,w,how){S.status="over";S.ev=null;S.over={w,how,score:[0,1,2].map(f=>score(S,f))};log(S,`${name(S,w)}成為曦原共主`,w)}
function endTurn(S){if(S.status!=="play")return;if(S.ev&&S.ev.f===S.turn)choose(S,1);
 S.offer=S.offer.filter(o=>o.to!==S.turn);
 const alive=[0,1,2].filter(f=>!S.fac[f].out);if(alive.length===1)return finish(S,alive[0],"conquest");
 do{S.turn++;if(S.turn>2){S.turn=0;S.round++;if(S.round>LIMIT){const sc=[0,1,2].map(f=>S.fac[f].out?-1:score(S,f));S.round=LIMIT;return finish(S,sc.indexOf(Math.max(...sc)),"score")}}}while(S.fac[S.turn].out);
 begin(S)}
function choose(S,k){const e=S.ev;if(!e)return;S.ev=null;const F=S.fac[e.f],x=EVENTS[e.id].c[k][1];
 for(const q of["g","f","p"])if(x[q])F[q]=Math.max(0,F[q]+x[q]);
 if(x.t){const c=owned(S,e.f),i=c.includes(FACTIONS[e.f].home[0])?FACTIONS[e.f].home[0]:c[0];if(i!=null)S.reg[i].t=S.reg[i].t.map((v,u)=>Math.max(0,v+x.t[u]))}
 log(S,`${name(S,e.f)}・${EVENTS[e.id].n}：${EVENTS[e.id].c[k][0]}`,e.f)}
const eventOk=(S,k)=>{const x=EVENTS[S.ev.id].c[k][1],F=S.fac[S.ev.f];return["g","f"].every(q=>!(x[q]<0)||F[q]>=-x[q])};
function recruit(S,i,u,n){const r=S.reg[i],f=S.turn;n=Math.min(n,cap(S,i)-r.q,Math.floor(S.fac[f].g/cost(f,u)));if(r.o!==f||!(n>0))return 0;
 S.fac[f].g-=n*cost(f,u);r.m[u]+=n;r.q+=n;return n}
const buildCost=(r,k)=>40+30*r[k];
function build(S,i,k){const r=S.reg[i],F=S.fac[S.turn],c=buildCost(r,k);if(r.o!==S.turn||r.b||r[k]>=3||F.g<c)return false;F.g-=c;r[k]++;r.b=1;return true}
function side(n,en){const t=sum(en)||1,o=n;// 騎1>弓2>步0>騎1
 return o[0]*(1+.35*en[1]/t-.15*en[2]/t)*1+o[1]*(1+.35*en[2]/t-.15*en[0]/t)*1.45+o[2]*(1+.35*en[0]/t-.15*en[1]/t)*1.12}
function ratio(S,f,to,n,hs){const r=S.reg[to],T=REGIONS[to].t,o=r.o,dn=r.t.map((x,u)=>x+r.m[u]);
 let a=side(f===2?[n[0],n[1],n[2]*1.05]:n,dn),d=side(o===2?[dn[0],dn[1],dn[2]*1.05]:dn,n);
 const best=(ids,k)=>ids.reduce((m,h)=>Math.max(m,HEROES[h][k]),0);
 a*=1+best(hs,"w")/100;if(S.fac[f].war)a*=1.25;if((T==="plain"||T==="desert")){if(f===0)a*=1.12;if(T==="plain"&&sum(n))a*=1+.15*n[1]/sum(n)}
 const dh=S.her.map((h,i)=>i).filter(i=>o>=0&&HEROES[i].f===o&&!S.her[i].hurt&&S.her[i].at===to);
 d*=1+best(dh,"d")/100;d*=1+TERRAIN[T].d+r.w*(o===1?.21:.14);
 return a/Math.max(d,.5)}
const chance=q=>clamp((q*1.16-1)/(q*.32),0,1);// 亂數 0.84~1.16
function canMove(S,a,b){const f=S.turn,o=S.reg[b].o;return S.reg[a].o===f&&REGIONS[a].adj.includes(b)&&!pactOn(S,f,o)}
// 回傳戰報；n 為 [步,騎,弓]
function move(S,a,b,n,hs=[]){const f=S.turn,A=S.reg[a],B=S.reg[b];n=n.map((x,u)=>clamp(x|0,0,A.t[u]));
 hs=hs.filter(h=>HEROES[h].f===f&&S.her[h].at===a&&!S.her[h].hurt&&!S.her[h].mv);
 if(!canMove(S,a,b)||(!sum(n)&&!(hs.length&&B.o===f)))return null;
 n.forEach((x,u)=>A.t[u]-=x);hs.forEach(h=>{S.her[h].mv=1});
 if(B.o===f){n.forEach((x,u)=>B.m[u]+=x);hs.forEach(h=>S.her[h].at=b);return{type:"move",a,b,n}}
 const o=B.o,dn=B.t.map((x,u)=>x+B.m[u]),q=ratio(S,f,b,n,hs)*(.84+.32*rnd(S)),win=q>1||!sum(dn);
 const rep={type:"battle",a,b,f,o,n:[...n],dn,win,hs,cap:false};
 if(win){const l=sum(dn)?clamp(.55*q**-1.3,.06,.65):0;rep.left=n.map(x=>x-Math.round(x*l));if(!sum(rep.left))rep.left[n.indexOf(Math.max(...n))]=1;rep.dleft=[0,0,0];
  B.o=f;B.t=[0,0,0];B.m=[...rep.left];B.w=Math.max(0,B.w-1);B.b=1;B.q=99;hs.forEach(h=>S.her[h].at=b);
  S.her.forEach((h,i)=>{if(o>=0&&HEROES[i].f===o&&!h.hurt&&h.at===b)h.hurt=3});
  S.fac[f].p+=o>=0?4:2;if(b===THRONE)S.fac[f].p+=10;
  log(S,`${name(S,f)}攻佔${REGIONS[b].n}${o>=0?`，擊退${name(S,o)}`:""}`,f);
  if(o>=0&&!owned(S,o).length){S.fac[o].out=1;rep.out=o;log(S,`${name(S,o)}滅亡`,o);S.offer=S.offer.filter(x=>x.to!==o&&x.from!==o);if([0,1,2].filter(x=>!S.fac[x].out).length===1)finish(S,f,"conquest")}
 }else{const l=clamp(.55*q**1.3,.06,.65);rep.dleft=dn.map(x=>x-Math.round(x*l));if(!sum(rep.dleft))rep.dleft[dn.indexOf(Math.max(...dn))]=1;
  B.t=[...rep.dleft];B.m=[0,0,0];rep.left=n.map(x=>Math.floor(x*.35));rep.left.forEach((x,u)=>A.m[u]+=x);
  hs.forEach(h=>{if(rnd(S)<.35)S.her[h].hurt=3});log(S,`${name(S,f)}進攻${REGIONS[b].n}失利`,f)}
 return rep}
function powerTargets(S,P){const f=S.turn,near=i=>REGIONS[i].adj.some(j=>S.reg[j].o===f);
 return S.reg.map((r,i)=>i).filter(i=>{const r=S.reg[i];if(P.t==="own")return r.o===f&&!(P.id==="exam"&&r.d>=3);
  if(P.t==="neutral")return r.o<0&&near(i)&&sum(r.t)<=16;if(P.t==="enemy")return r.o!==f&&near(i)&&!pactOn(S,f,r.o);return false})}
function power(S,k,i){const f=S.turn,F=S.fac[f],P=FACTIONS[f].powers[k];if(F.pw||F.p<P.c||(P.t!=="none"&&!powerTargets(S,P).includes(i)))return false;
 F.p-=P.c;F.pw=1;const r=S.reg[i],cure=()=>S.her.forEach((h,j)=>{if(HEROES[j].f===f){if(h.hurt){h.hurt=0;h.at=owned(S,f).includes(FACTIONS[f].home[0])?FACTIONS[f].home[0]:owned(S,f)[0]}h.mv=0}});
 ({levy(){r.t[0]+=7},war(){F.war=1},tourney(){F.g+=60;cure()},exam(){r.d++},wall(){r.w=Math.min(3,r.w+1);r.t[2]+=4},
  envoy(){r.o=f;r.m=r.t.map(x=>Math.ceil(x/2));r.t=[0,0,0]},smite(){r.t=r.t.map((x,u)=>Math.floor((x+r.m[u])*.7));r.m=[0,0,0];r.w=Math.max(0,r.w-1)},
  heal(){r.t[0]+=3;r.t[2]+=2;cure()},pilgrim(){const n=owned(S,f).filter(x=>["snow","holy","throne"].includes(REGIONS[x].t)).length;F.g+=12*n;F.f+=12*n}})[P.id]();
 log(S,`${name(S,f)}施行「${P.n}」${P.t==="none"?"":"於"+REGIONS[i].n}`,f);return true}
const canFound=(S,f)=>!S.fac[f].nation&&owned(S,f).length>=6&&S.fac[f].p>=30;
function found(S,nm){const f=S.turn;if(!canFound(S,f))return false;S.fac[f].p-=30;S.fac[f].nation=String(nm||FACTIONS[f].names[0]).slice(0,10);
 log(S,`${FACTIONS[f].n}建國稱王，國號「${S.fac[f].nation}」`,f);return true}
function offer(S,to){const f=S.turn;if(S.fac[to].out||pactOn(S,f,to)||S.offer.some(o=>o.from===f&&o.to===to)||S.fac[f].p<6)return false;S.fac[f].p-=6;S.offer.push({from:f,to});log(S,`${name(S,f)}遣使向${name(S,to)}提議休戰`,f);return true}
function answer(S,from,yes){const f=S.turn;if(!S.offer.some(o=>o.from===from&&o.to===f))return;S.offer=S.offer.filter(o=>!(o.from===from&&o.to===f));
 if(yes){S.pact[[from,f].sort().join("")]=S.round+3;log(S,`${name(S,f)}與${name(S,from)}休戰至第 ${S.round+3} 回合`,f)}else log(S,`${name(S,f)}拒絕了${name(S,from)}的休戰`,f)}
// ---- 電腦：每次呼叫做一步，回傳戰報／動作；沒事可做時回傳 null
const str=S=>[0,1,2].map(f=>owned(S,f).reduce((a,i)=>a+sum(S.reg[i].t)+sum(S.reg[i].m),0)+owned(S,f).length*4);
function threat(S,f,i){return Math.max(0,...REGIONS[i].adj.map(j=>{const r=S.reg[j];return r.o===f||r.o<0||pactOn(S,f,r.o)?0:sum(r.t)+sum(r.m)}))}
function aiStep(S){const f=S.turn,F=S.fac[f],lv=S.level;if(S.status!=="play")return null;
 if(S.ev&&S.ev.f===f){choose(S,eventOk(S,0)&&rnd(S)<.65?0:1);return{type:"event"}}
 const of=S.offer.find(o=>o.to===f);if(of){const s=str(S);answer(S,of.from,s[f]<s[of.from]*1.15&&S.round<LIMIT-4);return{type:"talk"}}
 if(canFound(S,f)){found(S,FACTIONS[f].names[Math.floor(rnd(S)*3)]);return{type:"found",f}}
 const mine=owned(S,f),front=i=>REGIONS[i].adj.some(j=>S.reg[j].o!==f&&!pactOn(S,f,S.reg[j].o));
 // 謀略
 const Pw=FACTIONS[f].powers,use=(k,i)=>power(S,k,i)?{type:"power",f,k,i}:null;let z;
 if(f===1&&F.p>=26){const t=powerTargets(S,Pw[2]);if(t.length&&(z=use(2,t.sort((a,b)=>sum(S.reg[b].t)-sum(S.reg[a].t))[0])))return z}
 if(f===0&&F.p>=(F.nation?12:42)){const t=mine.filter(front).sort((a,b)=>threat(S,f,b)-threat(S,f,a));if(t.length&&(z=use(0,t[0])))return z}
 if(f===2&&F.p>=(F.nation?16:46)){const t=mine.filter(front).sort((a,b)=>threat(S,f,b)-threat(S,f,a));if(t.length&&(z=use(1,t[0])))return z}
 if(f===1&&F.p>=(F.nation?14:44)){const t=mine.filter(i=>S.reg[i].d<3);if(t.length&&(z=use(0,t[0])))return z}
 // 建設與徵兵
 const need=mine.filter(front).sort((a,b)=>(threat(S,f,b)-sum(S.reg[b].t)-sum(S.reg[b].m))-(threat(S,f,a)-sum(S.reg[a].t)-sum(S.reg[a].m)));
 const I=income(S,f);
 if(F.g>=70&&S.round<24){const c=mine.filter(i=>!S.reg[i].b&&S.reg[i].d<(I.f<8?3:2)&&threat(S,f,i)<14).sort((a,b)=>(TERRAIN[REGIONS[b].t][I.f<8?"f":"g"])-(TERRAIN[REGIONS[a].t][I.f<8?"f":"g"]));if(c.length&&rnd(S)<.75&&build(S,c[0],"d"))return{type:"build",i:c[0]}}
 if(I.f>-4||F.f>40)for(const i of need.slice(0,4)){const e=[0,0,0];REGIONS[i].adj.forEach(j=>{if(S.reg[j].o!==f)S.reg[j].t.forEach((x,u)=>e[u]+=x)});
  const m=e.indexOf(Math.max(...e)),u=rnd(S)<.6?[2,0,1][m]:f===0?1:Math.floor(rnd(S)*3),n=recruit(S,i,u,lv?5:3);if(n)return{type:"recruit",i,u,n}}
 // 進攻
 let best=null;for(const a of mine){const A=S.reg[a];if(sum(A.t)<4)continue;
  const hs=S.her.map((h,i)=>i).filter(i=>HEROES[i].f===f&&!S.her[i].hurt&&!S.her[i].mv&&S.her[i].at===a);
  for(const b of REGIONS[a].adj){const B=S.reg[b];if(B.o===f||pactOn(S,f,B.o))continue;
   const danger=threat(S,f,a)-(B.o>=0?sum(B.t):0);const k=danger>8&&lv?.75:.92,n=A.t.map(x=>Math.floor(x*k));if(!sum(n))continue;
   const q=ratio(S,f,b,n,hs),c=chance(q);if(c<(lv===2?.62:lv?(S.round>15?.55:.7):.85))continue;
   let v=c*10+TERRAIN[REGIONS[b].t].g*.35+(b===THRONE?16+S.round*.4:0)+(REGIONS[b].cap?10:0)+(B.o>=0?4:0)-sum(B.t)*.12;
   if(B.o>=0){const mx=Math.max(...[0,1,2].filter(x=>x!==f).map(x=>owned(S,x).length)),me=owned(S,B.o).length;if(mx>=9)v+=me===mx?9:-9}
   if(!best||v>best.v)best={v,a,b,n,hs}}}
 if(best&&rnd(S)<(lv?.96:.6))return move(S,best.a,best.b,best.n,best.hs);
 // 後方向前線移動
 for(const a of mine){const A=S.reg[a];if(front(a)||(sum(A.t)<3&&!0))continue;
  const seen={[a]:-1},qz=[a];let hit=-1;while(qz.length){const x=qz.shift();if(x!==a&&front(x)){hit=x;break}for(const j of REGIONS[x].adj)if(!(j in seen)&&S.reg[j].o===f){seen[j]=x;qz.push(j)}}
  if(hit<0)continue;while(seen[hit]!==a)hit=seen[hit];
  const hs=S.her.map((h,i)=>i).filter(i=>HEROES[i].f===f&&!S.her[i].hurt&&!S.her[i].mv&&S.her[i].at===a);return move(S,a,hit,[...A.t],hs)}
 const s=str(S);for(const o of[0,1,2])if(o!==f&&!S.fac[o].out&&!pactOn(S,f,o)&&s[f]<s[o]*.6&&F.p>20&&rnd(S)<.25&&offer(S,o))return{type:"talk"};
 return null}
function aiTurn(S,cb){let n=0,r;while(n++<60&&S.status==="play"&&(r=aiStep(S)))cb&&cb(r);if(S.status==="play")endTurn(S)}
return{LIMIT,NEED,THRONE,sum,create,owned,cost,cap,income,rank,name,score,endTurn,choose,eventOk,recruit,build,buildCost,ratio,chance,canMove,move,power,powerTargets,canFound,found,offer,answer,pactOn,aiStep,aiTurn}})();
if(typeof module!=="undefined")module.exports=Engine;
