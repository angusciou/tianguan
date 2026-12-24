// 標題畫面、對話框與共用工具
{
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt()+";");
let muted=true,closeM=null;
function modal(html,c){closeM?.(0);const m=$("#modal");m.innerHTML=`<div class="card" role="dialog" aria-modal="true" style="--c:${c||"var(--gold)"}">${html}</div>`;m.hidden=false;m.scrollTop=0;modal.lock=0;m.querySelector("button")?.focus({preventScroll:true});return new Promise(r=>{closeM=v=>{modal.v=Object.fromEntries([...m.querySelectorAll("input")].map(i=>[i.id,i.value]));modal.y=m.scrollTop;closeM=null;m.hidden=true;m.innerHTML="";r(v)}})}
modal.close=v=>closeM?.(v);
const note=t=>modal(`<p style="font-size:17px">${esc(t)}</p><button class="go" data-m="0">知道了</button>`);
const HOW=`<div class="story"><p><b class="px">移動</b>　在地圖上拖曳就是搖桿，輕點人物或怪物會自己走過去。點小地圖可以看這一區的地圖。</p><p><b class="px">戰鬥</b>　靠近怪物按右下角的攻擊。打怪得到經驗、金幣和材料。野外區越往外圍怪物越強。等級上限 50，20 級以後外圍的怪物會跟著你變強。</p><p><b class="px">好友與交易</b>　點附近的玩家，或按「好友」，可以加好友和面對面交易。成為好友後能密語、寄信，也看得到對方有沒有上線。</p><p><b class="px">龍洞</b>　55 級的龍神派洛克守在北邊的寶座。牠有龍鱗結界，至少兩個人同時攻擊才打得傷，每人最多打掉 75% 的血量，請找同伴一起去。看到地上的紅圈要快點離開。</p><p><b class="px">灰燼地獄</b>　22 級以上再去。北邊的熔獄王座住著 40 級的巴爾巴斯，牠也會放紅圈，一個人就能挑戰，倒下後 3 分鐘會再出現。</p><p><b class="px">首領的故事</b>　接了和首領有關的故事，那位首領會暫時放下敵意，可以走過去說話；故事結束後又會變回對手。</p><p><b class="px">職業</b>　騎士、弓箭手、魔法師、牧師各有四個技能，隨等級解鎖。技能按鈕在攻擊鍵旁邊，電腦按 1 到 6。25 級可以二轉，每個職業有兩條路線，多兩個技能。弓箭手、魔法師和牧師的攻擊技能會消耗破魔箭、元素符石、聖水，普通攻擊不用。打怪會掉，也能向旅行商人購買或到裝備之國製作。</p><p><b class="px">裝備</b>　有八個部位：武器、護甲、頭部、副手、手套、靴子、戒指、項鍊。到裝備之國打造，打怪也會掉。每件的品質隨機，從 80% 到 130%，附魔的強度也會隨機。在背包點部位就能更換，點任何物品都有說明。</p><p><b class="px">小屋與銀行</b>　都在天冠墟廣場。小屋可以存放裝備，銀行可以存錢和轉帳給朋友。</p><p><b class="px">任務</b>　畫面右上角是目前的主線。廣場的告示可以接委託，頭上有驚嘆號的人物有故事可以聽，有搞笑、感人，也有恐怖的。進度在「任務」的故事集。</p><p><b class="px">建國</b>　3 級並存到 150 金就能建國，所有人都能從傳送陣拜訪。各國專長不同：鍛造、製藥、附魔、料理、貿易、任務。</p><p><b class="px">附魔</b>　到魔法之國，把裝備放進水母魔力爐，按住「注魔」抓著觸手把魔力注滿。朋友可以抓住另一條觸手一起注，人越多成功率越高。附魔越高級，同一件裝備能有的附魔種類越多：3 級兩種，5 級三種。</p><p><b class="px">傳送陣</b>　每個系統區和國家都是獨立的地方，只能走傳送陣往來。</p><p><b class="px">國戰</b>　2 級以上的國家可以互相宣戰，戰時 NPC 會變成守軍。任務之國永久中立。</p></div>`;
const how=()=>modal(`<h2>怎麼玩</h2>${HOW}<button class="go" data-m="0">知道了</button>`);
const credits=()=>modal(`<h2>素材來源</h2><div class="story sm"><p>人物、怪物、建築與地面：本作自製 3D 模型預先算圖。</p><p>道具與技能圖示：Dungeon Crawl Stone Soup 圖磚（CC0），由 Crawl 開發者與美術創作。</p><p>音樂：pixel-boy 與 AAA「Ninja Adventure」（CC0）。</p><p>恐怖故事的配樂由程式合成，為本遊戲原創。</p><p>世界觀靈感來自早期華文國戰線上遊戲，故事、國名與人物皆為原創。</p></div><button class="go" data-m="0">返回</button>`);
// 配樂：平常與恐怖兩首，切換時淡出淡入
let mooded=false,fadeT=0;const TRACK={false:"art/theme.mp3",true:"art/horror.mp3"},VOL=.35;
const playNow=()=>{const b=$("#bgm"),u=TRACK[mooded];if(b.getAttribute("src")!==u)b.src=u;clearInterval(fadeT);b.volume=0;b.play().catch(()=>{});fadeT=setInterval(()=>{b.volume=Math.min(VOL,b.volume+.025);if(b.volume>=VOL)clearInterval(fadeT)},60)};
function music(on){muted=!on;clearInterval(fadeT);on?playNow():$("#bgm").pause()}
function mood(d){if(d===mooded)return;mooded=d;if(muted)return;const b=$("#bgm");clearInterval(fadeT);fadeT=setInterval(()=>{b.volume=Math.max(0,b.volume-.03);if(b.volume<=0)playNow()},50)}
function sound(){music(muted);paint()}
// ---------- 帳號
const ERR={bad:"帳號或密碼不對。",taken:"這個帳號已經有人用了，換一個吧。",lock:"密碼錯太多次，請等 5 分鐘再試。"},off="連不上伺服器，請確認網路後再試一次。";
const box=(id,l,t,ac,v="",hint="")=>`<label for="${id}">${l}</label><input id="${id}" type="${t}" autocomplete="${ac}" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="${t==="password"?64:16}" value="${esc(v)}" placeholder="${hint}">`;
const warn=e=>e?`<p class="err" role="alert">${esc(e)}</p>`:"",badPw=(p,q)=>p.length<8||new Blob([p]).size>72?"密碼要 8 個字以上。":p!==q?"兩次輸入的密碼不一樣。":"",badAcc=a=>/^[a-z0-9_]{4,16}$/.test(a)?"":"帳號要 4 到 16 個字，只能用英文、數字和底線。";
// 註冊表單：成功時回傳 {a,p}，取消回傳 null
async function askNew(title,text,back){let a="",e="";for(;;){const r=await modal(`<h2>${title}</h2><p>${text}</p>${warn(e)}${box("ac","帳號","text","username",a,"4 到 16 個英文或數字")}${box("p1","密碼","password","new-password","","8 個字以上")}${box("p2","再輸入一次密碼","password","new-password")}<p class="dim sm">沒有綁定信箱，忘記密碼無法自己找回，請記好。</p><button class="go big" data-m="ok">確定</button><button data-m="0">${back}</button>`);if(r!=="ok")return null;const V=modal.v;a=V.ac.trim().toLowerCase();e=badAcc(a)||badPw(V.p1,V.p2);if(e)continue;try{if(!await Net.account.free(a)){e=ERR.taken;continue}}catch(x){e=off;continue}return{a,p:V.p1}}}
// 登入或註冊。make 是建立角色的流程，角色建好才會真的建立帳號。成功回傳 true
async function signIn(make){let a="",e="";for(;;){const r=await modal(`<h2>登入</h2>${warn(e)}${box("ac","帳號","text","username",a)}${box("pw","密碼","password","current-password")}<button class="go big" data-m="ok">登入</button><button class="gold" data-m="new">註冊新帳號</button><button data-m="0">返回</button>`);if(!r)return false;
 if(r==="ok"){a=modal.v.ac.trim().toLowerCase();const p=modal.v.pw;if(!a||!p){e="請輸入帳號和密碼。";continue}try{e=await Net.account.signin(a,p);if(!e)return true;e=ERR[e]||off}catch(x){e=off}continue}
 e="";let n=await askNew("註冊新帳號","先取好帳號密碼，下一步建立角色。","返回");if(!n)continue;const hero=await make();if(!hero)continue;hero.ts=Date.now();
 for(;;){try{const x=await Net.account.create(n.a,n.p,hero);if(!x)return true;await note(ERR[x]||off)}catch(x){if(!await modal(`<h2>還沒有註冊成功</h2><p>${off}</p><button class="go" data-m="1">再試一次</button><button data-m="0">放棄</button>`))break;continue}const m=await askNew("換一個帳號","剛才的角色還在，換個帳號就能完成註冊。","放棄");if(!m)break;n=m}}}
// 帳號制之前就有的角色：替它設定帳號密碼
async function bind(){for(;;){const n=await askNew("設定帳號密碼","遊戲改用帳號登入了。設定後角色和進度都會保留，換裝置時用帳號密碼就能登入。","返回");if(!n)return false;try{const e=await Net.account.bind(n.a,n.p);if(!e){await note("設定好了。以後用帳號「"+n.a+"」登入。");return true}await note(ERR[e]||off)}catch(x){await note(off)}}}
async function account(){const s=await Net.login();if(s==="off")return note(off);if(s==="none"){if(await signIn(World.create))paint();return}if(!Net.acc){if(await bind())paint();return}
 const r=await modal(`<h2>帳號</h2><p>目前登入：<b class="px">${esc(Net.acc)}</b></p><p class="dim">同一個帳號一次只能在一台裝置上玩。在別的裝置登入，這裡會自動登出。</p><button data-m="pw">更改密碼</button><button class="red" data-m="out">登出</button><button data-m="0">返回</button>`);
 if(r==="pw"){let e="";for(;;){if(await modal(`<h2>更改密碼</h2>${warn(e)}${box("p0","目前的密碼","password","current-password")}${box("p1","新密碼","password","new-password","","8 個字以上")}${box("p2","再輸入一次新密碼","password","new-password")}<button class="go" data-m="ok">更改</button><button data-m="0">返回</button>`)!=="ok")return;const V=modal.v;e=badPw(V.p1,V.p2);if(e)continue;try{e=await Net.account.password(V.p0,V.p1);if(!e)return note("密碼已經更改。");e=e==="bad"?"目前的密碼不對。":ERR[e]||off}catch(x){e=off}}}
 if(r==="out"){try{const a=JSON.parse(localStorage.getItem("tgj-hero")||"null"),b=await Net.loadPriv("hero");if(a&&(!b||a.ts>b.ts)&&!await Net.savePriv("hero",a))throw 0;await Net.account.signout()}catch(e){note("最後的進度還沒存上去，所以沒有登出。請確認網路後再試一次。")}}}
const show=id=>{$("#world").hidden=id!=="world";$("#menu").hidden=id!=="menu"};
function paint(){$("#menu").innerHTML=`<div class="title"><h1>天冠紀</h1><p>王國、帝朝、神庭。一頂碎成三片的冠冕。</p><button class="go big" data-a="world">進入世界</button><div class="links"><button class="txt" data-a="how">怎麼玩</button><button class="txt" data-a="sound">${muted?"開啟音樂":"關閉音樂"}</button><button class="txt" data-a="account">${Net.signed?"帳號":"登入"}</button><button class="txt" data-a="credits">素材來源</button></div></div>`}
function home(){if(typeof World!=="undefined")World.leave();closeM?.(0);show("menu");paint()}
const ACT={world:()=>World.start(),how,sound,account,credits};
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;if(b.dataset.m!=null){if(Date.now()<modal.lock)return;const v=b.dataset.m;closeM?.(v===""||isNaN(v)?v:+v)}else if(b.dataset.a)ACT[b.dataset.a]()});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches?.("#modal input")&&$("#modal [data-m=ok]")){e.preventDefault();$("#modal [data-m=ok]").click()}});
window.TGJ={get muted(){return muted},music,mood,modal,esc,home,show,signIn,bind,note,off};home();
try{const t=sessionStorage.getItem("tgj-note");if(t){sessionStorage.removeItem("tgj-note");note(t)}}catch(e){}
}
