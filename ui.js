// 標題畫面、對話框與共用工具
{
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt()+";");
let muted=true,closeM=null;
function modal(html,c){closeM?.(0);const m=$("#modal");m.innerHTML=`<div class="card" role="dialog" aria-modal="true" style="--c:${c||"var(--gold)"}">${html}</div>`;m.hidden=false;m.scrollTop=0;m.querySelector("button")?.focus({preventScroll:true});return new Promise(r=>{closeM=v=>{closeM=null;m.hidden=true;m.innerHTML="";r(v)}})}
const note=t=>modal(`<p style="font-size:17px">${esc(t)}</p><button class="go" data-m="0">知道了</button>`);
const HOW=`<div class="story"><p><b class="px">移動</b>　在地圖上拖曳就是搖桿，輕點人物或怪物會自己走過去。點小地圖可以看這一區的地圖。</p><p><b class="px">戰鬥</b>　靠近怪物按右下角的攻擊。打怪得到經驗、金幣和材料。野外區越往外圍怪物越強。</p><p><b class="px">龍洞</b>　龍神派洛克守在北邊的寶座，同在洞裡的玩家會一起削減牠的血量。看到地上的紅圈要快點離開。</p><p><b class="px">職業</b>　騎士、弓箭手、魔法師、牧師各有四個技能，隨等級解鎖。技能按鈕在攻擊鍵旁邊，電腦按 1 到 4。</p><p><b class="px">小屋與銀行</b>　都在天冠墟廣場。小屋可以存放裝備，銀行可以存錢和轉帳給朋友。</p><p><b class="px">任務</b>　畫面右上角是目前的主線。廣場的告示可以接委託，頭上有驚嘆號的人物有故事可以聽，有搞笑、感人，也有恐怖的。進度在「任務」的故事集。</p><p><b class="px">建國</b>　3 級並存到 150 金就能建國，所有人都能從傳送陣拜訪。各國專長不同：鍛造、製藥、附魔、料理、貿易、任務。</p><p><b class="px">附魔</b>　到魔法之國，把裝備放進水母魔力爐，按住「注魔」抓著觸手把魔力注滿。朋友可以抓住另一條觸手一起注，人越多成功率越高。</p><p><b class="px">傳送陣</b>　每個系統區和國家都是獨立的地方，只能走傳送陣往來。</p><p><b class="px">國戰</b>　2 級以上的國家可以互相宣戰，戰時 NPC 會變成守軍。任務之國永久中立。</p></div>`;
const how=()=>modal(`<h2>怎麼玩</h2>${HOW}<button class="go" data-m="0">知道了</button>`);
const credits=()=>modal(`<h2>素材來源</h2><div class="story sm"><p>人物、怪物、建築與地面：本作自製 3D 模型預先算圖。</p><p>道具與技能圖示：Dungeon Crawl Stone Soup 圖磚（CC0），由 Crawl 開發者與美術創作。</p><p>音樂：pixel-boy 與 AAA「Ninja Adventure」（CC0）。</p><p>世界觀靈感來自早期華文國戰線上遊戲，故事、國名與人物皆為原創。</p></div><button class="go" data-m="0">返回</button>`);
function sound(){muted=!muted;const b=$("#bgm");b.volume=.35;muted?b.pause():b.play().catch(()=>{});paint()}
async function move(){move.v="";const K=Net.key();const r=await modal(`<h2>備份或換裝置</h2>${K?`<p>這組金鑰就是你的角色。在另一台裝置貼上，就能接著玩。拿到它的人也能使用你的角色，請不要公開。</p><input readonly value="${esc(K)}" aria-label="你的金鑰"><button class="go" data-m="copy">複製我的金鑰</button>`:`<p>這台裝置還沒有角色。先進入世界建立一個，或貼上另一台裝置的金鑰接著玩。</p>`}<label for="mk">在這台裝置改用另一組金鑰</label><input id="mk" autocomplete="off" placeholder="貼上金鑰"><button data-m="use">換成這個角色</button><button data-m="0">返回</button>`);
 if(r==="copy"){try{await navigator.clipboard.writeText(Net.key());note("已複製，請收在安全的地方。")}catch(e){note("無法自動複製，請長按選取金鑰。")}}if(r==="use"){const k=move.v.trim();if(!/^[0-9a-f]{32}$/.test(k))return note("金鑰格式不對，應該是 32 個英文字母與數字。");if(await modal(`<h2>換成另一個角色？</h2><p>這台裝置目前的角色會被換掉。想留著的話，請先複製它的金鑰。</p><div class="g2"><button data-m="0">取消</button><button class="red" data-m="1">換掉</button></div>`)){Net.useKey(k)}}}
document.addEventListener("input",e=>{if(e.target.id==="mk")move.v=e.target.value});
const show=id=>{$("#world").hidden=id!=="world";$("#menu").hidden=id!=="menu"};
function paint(){$("#menu").innerHTML=`<div class="title"><h1>天冠紀</h1><p>王國、帝朝、神庭。一頂碎成三片的冠冕。</p><button class="go big" data-a="world">進入世界</button><div class="links"><button class="txt" data-a="how">怎麼玩</button><button class="txt" data-a="sound">${muted?"開啟音樂":"關閉音樂"}</button><button class="txt" data-a="move">備份或換裝置</button><button class="txt" data-a="credits">素材來源</button></div></div>`}
function home(){if(typeof World!=="undefined")World.leave();closeM?.(0);show("menu");paint()}
const ACT={world:()=>World.start(),how,sound,move,credits};
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;if(b.dataset.m!=null){const v=b.dataset.m;closeM?.(v===""||isNaN(v)?v:+v)}else if(b.dataset.a)ACT[b.dataset.a]()});
window.TGJ={modal,esc,home,show};home();
}
