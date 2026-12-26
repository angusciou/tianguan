// 連線層（Supabase 版）。資料只透過 tgj_* 函式讀寫，即時位置與更新通知走 Realtime 廣播。
// 這裡的金鑰是可公開的 publishable key，權限由資料庫函式把關。
const Net=(()=>{
const URL_="https://ihjvmuagdzjewspuydsu.supabase.co",PUB="sb_publishable_C_NUZLfd14gwE-mSsxBUqA_WrbY3s4Y";
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let key=ls.get("tgj-key"),me=null,job=null,ok=false,first=null;
const rpc=async(f,a)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(URL_+"/rest/v1/rpc/"+f,{method:"POST",signal:c.signal,keepalive:document.hidden&&f==="tgj_save",headers:{apikey:PUB,"content-type":"application/json"},body:JSON.stringify(a||{})}),x=await r.text();if(!r.ok){let m=x;try{m=JSON.parse(x).message}catch(e){}if(m==="no_player"&&a?.k===key)kicked();throw Error(m)}return x?JSON.parse(x):null}finally{clearTimeout(t)}};
const newKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
// 憑證 key 存在這台裝置。登入或註冊會換新的，舊裝置隨即失效
const forget=()=>{key=null;me=null;ok=false;first=null;try{localStorage.removeItem("tgj-key");localStorage.removeItem("tgj-hero")}catch(e){}};
const adopt=(k,r)=>{if(r?.err)return r.err;if(k!==key){try{localStorage.removeItem("tgj-hero")}catch(e){}key=k;ls.set("tgj-key",k)}first=r;me=r.id;ok=true;return""};
// 續玩："ok"、"none"（沒登入或已在別處登入）、"off"（連不上）
function login(){return job||(job=(async()=>{if(ok)return"ok";if(!key)return"none";for(let i=0;i<2;i++)try{const r=await rpc("tgj_login",{k:key});if(!r){forget();return"none"}adopt(key,r);return"ok"}catch(e){await new Promise(r=>setTimeout(r,700))}return"off"})().finally(()=>{job=null}))}
const account={free:acc=>rpc("tgj_acc_free",{acc}),async bind(acc,pw){return adopt(key,await rpc("tgj_register",{k:key,acc,pw}))},
 async create(acc,pw,data){const k=newKey();return adopt(k,await rpc("tgj_register",{k,acc,pw,data}))},async signin(acc,pw){const k=newKey();return adopt(k,await rpc("tgj_signin",{k,acc,pw}))},
 async password(old,pw){return(await rpc("tgj_password",{k:key,old,pw}))?.err||""},async signout(){await rpc("tgj_signout",{k:key});forget();location.reload()}};
// 遊戲中發現憑證失效，表示帳號在另一台裝置登入了
function kicked(){if(!ok)return;forget();try{sessionStorage.setItem("tgj-note","這個帳號剛在另一台裝置登入，所以這裡已經登出。")}catch(e){}location.reload()}
// ---- 即時通道
let sb=null;const chan=(n,on)=>{try{sb=sb||supabase.createClient(URL_,PUB,{auth:{persistSession:false,autoRefreshToken:false}});return sb.channel(n,{config:{broadcast:{self:false}}}).on("broadcast",{event:"m"},p=>on(p.payload))}catch(e){return null}},send=(c,p)=>{try{c?.send({type:"broadcast",event:"m",payload:p})}catch(e){}},drop=c=>{try{c&&sb.removeChannel(c)}catch(e){}};
const later=(f,ms)=>{let t=0;return()=>{if(!t)t=setTimeout(()=>{t=0;f()},ms)}};
// ---- 國家
let nch=null;const ping=later(()=>send(nch,{}),900);
function watchAll(cb,bad){let stop=false,miss=0;const load=async()=>{try{const o=await rpc("tgj_nations");miss=0;if(!stop)cb(o)}catch(e){if(++miss===2&&!stop)bad()}},soon=later(load,500);nch=chan("tgj:nations",p=>p?.f?watchAll.flag?.():p?.w?watchAll.talk?.():soon());nch?.subscribe();load();const t=setInterval(()=>document.hidden||load(),30000);watchAll.now=load;return()=>{stop=true;clearInterval(t);drop(nch);nch=null}}
// 旗幟：只下載改過的；有人換旗時廣播通知大家來拿
const flags={list:v0=>rpc("tgj_flags",{v0}),set:async(fid,d)=>{const v=await rpc("tgj_flag",{k:key,fid,d});send(nch,{f:1});return v},on(f){watchAll.flag=later(f,600)}};
// 世界頻道：廣播只通知有新訊息，內容一律向伺服器拿，別人無法冒名
const world=async(act,a={})=>{const r=await rpc("tgj_world",{k:key,act,a});if(act==="say")send(nch,{w:1});return r};world.on=f=>{watchAll.talk=later(f,500)};
const give=async(nid,p,g=0)=>{const r=await rpc("tgj_give",{k:key,nid,p,g});if(p||g)ping();return r};
async function nation(id,act,a={}){const r=await rpc("tgj_nation",{k:key,nid:id,act,a});if(act==="found"||act==="join")first.nation=r;if(act==="leave")first.nation=null;ping();watchAll.now?.();return r}
// ---- 同地圖的玩家：只在換目的地時送出，節省即時訊息額度
let R=null;async function room(){if(R)return R;let st={},ch=null,z="",live=false,cb=null,ps=new Map(),say=0;const id=me.slice(0,8)+Math.random().toString(36).slice(2,6);
 const out=()=>cb&&cb({peers:[...ps.values()],left:[]}),tell=t=>live&&send(ch,{t,id,s:st}),answer=()=>setTimeout(()=>tell("st"),Math.random()*900);
 const hear=p=>{if(!p||typeof p.id!=="string"||p.id===id)return;if(p.t==="bye"){const o=ps.get(p.id);ps.delete(p.id);cb&&cb({peers:[...ps.values()],left:o?[o]:[]});return}if(p.t==="ev"){if(ps.has(p.id))onEv?.(p,ps.get(p.id).presence);return}if(!p.s||typeof p.s!=="object"||(!ps.has(p.id)&&ps.size>=60))return;ps.set(p.id,{peer:p.id,sameTab:false,presence:p.s,updatedAt:Date.now()});out();if(p.t==="hi")answer()},cast=o=>live&&send(ch,{...o,id});let onEv=null;
 const move=n=>{tell("bye");drop(ch);ch=null;live=false;z=n;ps=new Map();out();if(!n)return;const c=ch=chan("tgj:zone:"+n,p=>c===ch&&hear(p));c?.subscribe(s=>{if(c!==ch)return;live=s==="SUBSCRIBED";if(live)tell("hi")})};
 setInterval(()=>{tell("st");const t=Date.now();let k=0;for(const[i,p]of ps)if(t-p.updatedAt>65000){ps.delete(i);k=1}if(k)out()},25000);addEventListener("pagehide",()=>tell("bye"));
 return R={gap:1200,id,cast:o=>cast({t:"ev",...o}),onEvent(f){onEv=f},async presence(p){st={...st,...p};for(const k in st)if(st[k]===null)delete st[k];if(p.say){clearTimeout(say);say=setTimeout(()=>{delete st.say},5000)}if(st.z!==z)move(st.z||"");else tell("st")},onPeers(f){cb=f;out()}}}
const trade={sell:(id,item,price)=>rpc("tgj_trade_sell",{k:key,tid:id,item,price}),list:()=>rpc("tgj_trades",{k:key}),buy:(id,price)=>rpc("tgj_trade_buy",{k:key,tid:id,price}),cancel:id=>rpc("tgj_trade_cancel",{k:key,tid:id}),ack:ids=>rpc("tgj_trade_ack",{k:key,ids})};
const build={get:nid=>rpc("tgj_build_get",{nid}),put:(nid,d)=>rpc("tgj_build_put",{k:key,nid,d})},questDone=(nid,a,qid)=>rpc("tgj_quest_done",{k:key,nid,a,qid}),questLog=()=>rpc("tgj_quest_log",{k:key});
const war=async(nid,act,a={})=>{const r=await rpc("tgj_war",{k:key,nid,act,a});ping();watchAll.now?.();return r};
const bank={get:()=>rpc("tgj_bank",{k:key}),who:a=>rpc("tgj_bank_who",{k:key,a}),op:o=>rpc("tgj_bank_op",{k:key,op:o.id,act:o.act,amt:o.amt,dest:o.to,note:o.note})};
// 好友與交易。poke 只告訴對方「有新消息」，不帶任何內容
let uch=null;const social={get:()=>rpc("tgj_social",{k:key}),find:q=>rpc("tgj_find",{k:key,q}),friend:(act,who)=>rpc("tgj_friend",{k:key,act,who}),msg:(mid,who,kind,body,title="")=>rpc("tgj_msg",{k:key,mid,who,kind,body,title}),chat:who=>rpc("tgj_chat",{k:key,who}),mail:(act="list",mid=null)=>rpc("tgj_mail",{k:key,act,mid}),
 deal:(act,did,{who=null,offer=null,rv=null}={})=>rpc("tgj_deal",{k:key,act,did,who,offer,rv}),
 poke:(who,g)=>{const l=[].concat(who).filter(w=>w&&w!==me);if(l.length)fetch(URL_+"/realtime/v1/api/broadcast",{method:"POST",headers:{apikey:PUB,"content-type":"application/json"},body:JSON.stringify({messages:l.map(w=>({topic:"tgj:u:"+w,event:"m",payload:g==="p"?{p:1}:g?{g:1}:{}}))})}).catch(()=>{})},
 listen(cb,gcb,pcb){drop(uch);const go=later(cb,350),gg=later(gcb,350),gp=later(pcb,350);uch=chan("tgj:u:"+me,p=>p?.p?gp():p?.g?gg():go());uch?.subscribe()}};
const pchat=(act,a={})=>rpc("tgj_pchat",{k:key,act,a}),guild=(act,a={})=>rpc("tgj_guild",{k:key,act,a}),party=(act,who=null)=>rpc("tgj_party",{k:key,act,who}),realm=(nid,act,a={})=>rpc("tgj_realm",{k:key,nid,act,a}),pk=(act,who=null)=>rpc("tgj_pk",{k:key,act,who});
// 伺服器會核對存檔：增加太快時回傳還要等幾分鐘（guard.min），不可能的內容會退回上一次的存檔
const guard={min:0,wait:null,back:null};
// 回傳 false 代表沒存成，呼叫端會再試。一次只送一筆，後到的排隊合併，舊進度才不會蓋掉新的
const put1=async(slot,o)=>{if(!ok)return true;try{const r=await rpc("tgj_save",{k:key,slot,data:o});guard.min=r?.wait|0;if(r?.rej)guard.back?.(r.hero);else if(guard.min)guard.wait?.(guard.min);return!r?.rej&&!guard.min}catch(e){return false}};let sv=null,sw=null;
const savePriv=(slot,o)=>{if(!sv)return sv=put1(slot,o).finally(()=>{sv=null});return sw||(sw=sv.then(()=>{sw=null;return savePriv(slot,o)}))},loadPriv=async s=>first?.[s]||null;
return{refresh:()=>watchAll.now?.(),login,forget,account,get acc(){return first?.acc},get signed(){return!!key},
 trade,build,give,flags,world,war,bank,social,guild,pk,party,pchat,realm,questDone,questLog,room,nation,watchAll,savePriv,loadPriv,guard,get myNation(){return first?.nation??null},get uid(){return me}}})();
