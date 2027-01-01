// 公共世界的資料與規則。數值、任務、配方都可以直接改這裡
const ZONEBLOCK={"hub": ["###...####################", "###.....####...##.......##", "##.........#.............#", "##.......................#", "##.......................#", "##..........###...##.....#", "##..........###.........##", "#.......................##", "#....................#...#", "##.....................#.#", "##...............###.#...#", "##.....##........###....##", "#........................#", "##.#.....................#", "..........................", "..........................", "..........................", "#.#......................#", "#...................#...##", "##.......................#", "##......................##", "#................#.......#", "###.......#.#...........##", "#........................#", "##.............#........##", "##.......#..............##", "#.......##...............#", "#......#..............#..#", "#...#..###.#....##...###.#", "############...###########"], "forest": ["##########################", "###...###.###..#####.###.#", "#...##.........#..##..#..#", "#..#......#......#.#.#..##", "#.......................##", "#.#.##..................##", "##............#.......#.##", "#.........#.#.#.......####", "###......#..........#....#", "##...........#...........#", "##..#....#..##.#.#.#..#.##", "#........................#", "#.#........##.#......#..##", "#....................#.###", "###.#.........#.#.........", "#.......#.................", "##........#...............", "#........#............#..#", "#.......#..........#..##.#", "#.........#.....#.......##", "##............#.........##", "###...........#....#.#..##", "##.............#........##", "###...............#..#...#", "##..........#..........###", "##...##.......#..#.......#", "#........#...............#", "##........#.....#.....#.##", "########.####.#####......#", "##########################"], "mine": ["##########################", "#..#.#...#...#..###...#..#", "##.....#.##..........#..##", "##........#.#.........#.##", "##....#.....#.....#.#...##", "##.........#.............#", "#........................#", "##.....#.................#", "###..#...................#", "##.#......#.............##", "#.......#.........#..##..#", "##..#.............##.#..##", "#.....#...........#.....##", "##.#.#.................###", ".....#...............#.#.#", "........#................#", "...................##....#", "#....................#..##", "#.......................##", "###..........##..........#", "#....#.#.............##.##", "##.#.#.#..##............##", "#........................#", "##.#........#...........##", "##.......#..#.........#..#", "#.....#.....#..........###", "#...#..............#.....#", "#.........##.....##...#.##", "#.#.#...#.#.......#####..#", "##########################"], "desert": ["############...###########", "###.#.####......#...######", "#.................#.....##", "##..#.#............#....##", "##......................##", "##..#.........#..........#", "#.......#...............##", "####..................#.##", "##...........#..#....#.###", "###.....................##", "###......#..............##", "##.....#..#.......#.....##", "##.......#..............##", "##.........#.....#.......#", "##...#.....#.............#", "##....##...............#.#", "#.....................#.##", "#...........#...#.......##", "##.#................###..#", "##............#.........##", "##.......#...............#", "##.....#....#...........##", "#..#.............#......##", "##..................#....#", "##.......####...#.......##", "##.......................#", "##.........#...#........##", "###..##.#...............##", "##..###.#..#####.#.#######", "##########################"], "swamp": ["##########################", "###..#.#....######.###..##", "##.........#....#........#", "####.........#........#..#", "#..........#.....#.....#.#", "####.........##.#........#", "##....##.............#..##", "##.......##..#..#...#....#", "##........#.#.#.#......###", "##..........#............#", "#..#.................#...#", "#.....................#..#", "#..#.#.......#.......#.###", "####.....................#", "##.......#...............#", "#......#................##", "###......#......##......##", "##...............#.......#", "#..#................#.#.##", "#..#....#.#.............##", "#.#.#.#...........#..#.###", "#.......#..#.........#...#", "#.#........#........##...#", "##.......#..............##", "#.......................##", "##..................#...##", "##..#.#............#.#..##", "##....#...#.............##", "##..#..#.##.....####.#####", "############...###########"], "n0": ["##########################", "##..##.....########....###", "#.....#.................##", "#........................#", "##............#.........##", "##......#................#", "#...........###..........#", "##..........###..........#", "#.......................##", "##..............#........#", "##.......#..............##", "##.......................#", "##......................##", "#........................#", "#........................#", "##......................##", "##.#....................##", "#..................#....##", "##.................#.....#", "##......#................#", "##......................##", "##.........#.............#", "##.......................#", "##.....#.................#", "#........#.......#.......#", "#........................#", "#................#.......#", "#........................#", "#.###.#.#.#..#.#.#..#.#.##", "##########################"], "n1": ["##########################", "#.####.#.#####...#...#####", "#........#..............##", "##......................##", "##.....................###", "#......#................##", "#...........###.........##", "#.........#.###.........##", "#.......................##", "#.......................##", "#.........#..............#", "#.......................##", "##.......................#", "#........................#", "#.......................##", "##......................##", "##.......................#", "#...#................#..##", "##.......................#", "#.......................##", "#..#....................##", "##......................##", "#........................#", "#........................#", "##......................##", "#.....................#..#", "#........................#", "##.......................#", "###.####.##.#.#.#..####.##", "##########################"], "n2": ["##########################", "#####.#..##.###.######...#", "##......................##", "#.......................##", "##.............#........##", "#.......................##", "#...........###.#.......##", "##.......#..###..........#", "#.......................##", "##......................##", "#.....#...............#..#", "##.....................###", "#.......................##", "##......................##", "#........................#", "#........................#", "#.......................##", "##......................##", "#...................#...##", "##......................##", "#..#....................##", "##......................##", "##......................##", "#........................#", "##................#.....##", "##......................##", "#...#....................#", "#......#......#..........#", "#.##.####.#..#...##.######", "##########################"]};
// 材料分三階：b 是種類、g 是第幾階、c 是代表色。做越高階的東西，需要越高階的材料；三份可以精煉成一份高一階的
const ITEMS={ore:{n:"礦石",i:0,p:3},herb:{n:"藥草",i:1,p:3},hide:{n:"獸皮",i:2,p:4},crystal:{n:"魔晶",i:3,p:6},star:{n:"天冠碎星",i:4,p:25},
 ore2:{n:"寒鐵",i:118,p:6,c:"#8fc4ec"},herb2:{n:"月影草",i:119,p:6,c:"#b6a2ff"},hide2:{n:"硬鱗皮",i:120,p:8,c:"#a4c46c"},crystal2:{n:"輝光晶",i:121,p:12,c:"#8cf0b4"},
 ore3:{n:"秘銀",i:122,p:12,c:"#dcf4ff"},herb3:{n:"龍血草",i:123,p:12,c:"#ff7a68"},hide3:{n:"龍鱗",i:124,p:16,c:"#ffb45a"},crystal3:{n:"靈魂晶",i:125,p:24,c:"#ff9ae4"}};
const MBASE=["ore","herb","hide","crystal"];for(const k in ITEMS)if(k!=="star")Object.assign(ITEMS[k],{b:k.replace(/\d/,""),g:+k.slice(-1)||1});
// 第 t 階的東西要用第幾階的材料：[主要材料, 其他材料]，每一階的組合都不同
const MGR=[0,[1,1],[1,2],[2,2],[2,3],[3,3]],mgr=(k,g)=>k==="star"||g<2?k:k+g,NOMAT=()=>Object.fromEntries(Object.keys(ITEMS).map(k=>[k,0]));
// 各地採得到的材料，和當地寶箱的材料階級
const NODES={hub:["herb"],forest:["herb","herb","hide"],mine:["ore"],desert:["crystal2","ore2"],swamp:["herb2","hide2"],cave:["crystal3","ore3"],cave2:["crystal3","ore3"],cave3:["crystal3","herb3"],hell:["herb3","crystal3"],dusk:["hide3","ore3"],lake:["crystal3","herb3"],tomb:["crystal3","ore3"],ridge:["ore3","hide3"],sky:["crystal3","herb3","ore3"],moon:["herb2","crystal"],pk:["ore2","herb2","crystal2"]},ZGR={desert:2,swamp:2,pk:2,cave:3,cave2:3,cave3:3,cave4:3,hell:3,dusk:3,lake:3,tomb:3,ridge:3,sky:3};
const ZONES={
 hub:{n:"天冠墟廣場",lv:"公共城鎮"},
 forest:{n:"銀溪林",lv:"等級 1–3・首領 8 級在東北外圍",mobs:[0,1,2,3],node:"herb"},
 mine:{n:"龍脊礦山",lv:"等級 4–6・首領 16 級在西南外圍",mobs:[4,5,6,7],node:"ore"},
 desert:{n:"赤砂古墟",lv:"等級 7–10・首領 25 級在東南外圍",mobs:[8,9,10,11],node:"crystal"},
 swamp:{n:"霧沼",lv:"等級 11–15・首領 35 級在西北外圍",mobs:[12,13,14,15],node:"herb"},
 cave:{n:"龍洞",lv:"等級 15–20・底下是龍窟迷宮",mobs:[16,17,18],node:"crystal"},
 // 龍窟：從龍洞的舊寶座往下走。base 是怪物的最低等級
 cave2:{n:"龍窟二層",lv:"迷宮・等級 22 以上",mobs:[16,17,18],deep:1,base:22},
 cave3:{n:"龍窟三層",lv:"迷宮・等級 32 以上",mobs:[17,18,21],deep:1,base:32},
 cave4:{n:"龍神寢宮",lv:"龍窟最下層・龍神派洛克 55 級",mobs:[],deep:1,base:55},
 hell:{n:"灰燼地獄",lv:"等級 22–27・首領巴爾巴斯 40 級在東北外圍",mobs:[20,21,22],node:"crystal"},
 // 高等區：怪物等級固定，不會跟著主角變
 dusk:{n:"暮落峽谷",lv:"等級 28–40・首領 45 級在東北外圍",mobs:[25,26,27],node:"hide",hi:1},
 lake:{n:"沉晶湖",lv:"等級 40–52・首領 58 級在西南外圍",mobs:[29,30,31],node:"crystal",hi:1},
 tomb:{n:"安魂神殿",lv:"等級 52–64・首領 70 級在東南外圍",mobs:[33,34,35],node:"crystal",hi:1},
 ridge:{n:"焚脊山脈",lv:"等級 64–78・首領 85 級在西北外圍",mobs:[37,38,39],node:"ore",hi:1},
 sky:{n:"天穹神域",lv:"等級 80–96・首領 100 級在東北外圍",mobs:[41,42,43],node:"crystal",hi:1},
 moon:{n:"月神谷",lv:"永夜的山谷",mobs:[],node:"herb"},
 pk:{n:"斷劍島",lv:"玩家對戰區・10 級以上",mobs:[],node:"crystal"},
 acad:{n:"白塔醫科學院",lv:"鏡中的臺北"},
 home:{n:"我的小屋",lv:"私人住所"}
};
// 首領的地盤：離傳送陣最遠的外圍。[區域, 怪物編號]
const BOSSAT={"w:forest,2,-1":3,"w:mine,-2,1":7,"w:desert,2,1":11,"w:swamp,-2,-1":15,"w:hell,2,-2":23,cave4:19,"w:dusk,2,-2":28,"w:lake,-2,2":32,"w:tomb,2,2":36,"w:ridge,-2,-2":40,"w:sky,2,-2":44};
for(const k in NODES)if(ZONES[k])ZONES[k].node=NODES[k];
// 打怪的經驗與金幣倍率，整體節奏由這兩個數字調整
const XPK=.6,GDK=.5;
// 每區最後一隻是首領
// 30 級以上的怪更耐打、打得更痛，經驗和金幣也更多
const mobN=(l,b)=>{const e=Math.max(0,l-30);return{hp:Math.round((18+10*l)*(1+e*.02)*(b?3.2:1)),atk:Math.round((4+2.3*l)*(1+e*.03)*(b?1.4:1)),xp:Math.round((8+5*l)*(1+e*.025)*(b?4:1)*XPK),g:Math.max(1,Math.round((2+2*l)*(1+e*.01)*(b?4:1)*GDK))}};
const MOBS=[["灰狼",1,"hide"],["野豬",2,"hide"],["毒蜂",3,"herb"],["林中巨熊",8,"hide2",1],["哥布林",4,"ore"],["紅背蛛",5,"hide"],["洞窟蝠",6,"crystal"],["守墟鐵魔像",16,"ore2",1],["沙蠍",7,"hide2"],["枯骨戰士",8,"ore2"],["流焰",10,"crystal2"],["獅蠍王",25,"hide3",1],["沼蛙",11,"herb2"],["泥沼屍",13,"hide2"],["魔蝰",15,"crystal2"],["五首沼龍",35,"crystal3",1],["幼龍",15,"hide3"],["熔岩獸",16,"ore3"],["龍裔戰士",18,"crystal3"],["龍神派洛克",22,"star",1],["地獄小鬼",22,"herb3"],["獄火犬",24,"hide3"],["鎖鏈亡魂",27,"crystal3"],["守門者巴爾巴斯",40,"star",1],["月谷乳牛",1,"hide"],["夜行豹",28,"hide3"],["岩翼石像鬼",31,"ore3"],["峽谷盜匪",34,"hide3"],["暮王薩迦",45,"star",1],["晶殼蠍",40,"crystal3"],["湖妖",43,"herb3"],["溺水騎士",46,"ore3"],["千年湖蛟",58,"star",1],["骸骨祭司",52,"crystal3"],["守陵石犬",55,"ore3"],["無面修女",58,"herb3"],["不眠的大祭司",70,"star",1],["火鬃蜥",64,"hide3"],["熔岩巨人",68,"ore3"],["焰翼妖",72,"herb3"],["焚天龍烏拉",85,"star",1],["天界衛士",80,"ore3"],["雲獅",84,"hide3"],["星蝕之影",88,"crystal3"],["天冠之影",100,"star",1]]
 .map(([n,l,drop,boss],i)=>({n,l,drop,boss:!!boss,i,...mobN(l,boss)}));
// 龍洞之主：血量由在場玩家共同削減。team 是破除結界需要的人數，share 是每人最多能計入的傷害比例
Object.assign(MOBS[19],{raid:1,reach:3.4,l:55,hp:48000,atk:420,fire:700,xp:6000,g:3000,team:2,share:.75});
// 地獄之主：住在熔獄王座，會放火圈，一個人也能挑戰
MOBS[24].pet=1;
Object.assign(MOBS[23],{king:1,reach:2.2,hp:7500,atk:270,fire:460,xp:2400,g:800});
// 高等區的首領：守在自己的地盤，會放火圈
for(const[i,hp,atk,fire,xp,g]of[[28,9500,360,560,3600,1200],[32,17000,560,820,7000,1800],[36,28000,820,1150,12000,2600],[40,45000,1180,1600,20000,3600],[44,75000,1650,2200,34000,5200]])Object.assign(MOBS[i],{king:1,reach:2.2,hp,atk,fire,xp,g});
const ENCH={flame:{n:"烈焰",s:"攻擊 +",p:8},drain:{n:"吸血",s:"傷害轉為生命 ",p:4},ward:{n:"守護",s:"受到傷害 −",p:5}};
// 五種立國方向；buff 為國民每級享有的加成
const SPECS={
 forge:{n:"裝備之國",w:"鍛造坊",v:"鍛造",d:"鍛造八個部位的裝備",i:0,mat:"ore",buff:["atk",.02,"國民攻擊"]},
 potion:{n:"藥劑之國",w:"煉藥坊",v:"煉藥",d:"研發回復與強化藥劑",i:1,mat:"herb",buff:["heal",.1,"國民回復藥效果"]},
 magic:{n:"魔法之國",w:"水母魔力爐",v:"附魔",d:"替武器與護甲附上魔力",i:2,mat:"crystal",buff:["crit",.02,"國民爆擊率"]},
 farm:{n:"農牧之國",w:"農莊",v:"烹調",d:"料理長效的戰鬥餐點",i:3,mat:"hide",buff:["hp",.03,"國民生命"]},
 quest:{n:"任務之國",w:"編年館",v:"撰寫",d:"永久中立，設置大量放置物、場景與故事線",i:5,mat:"hide",buff:["xp",.04,"國民經驗"]},
 trade:{n:"商貿之國",w:"大市集",v:"交易",d:"低價供應各種材料",i:4,mat:"ore",buff:["gold",.05,"國民金幣收穫"]}
};
// 藥劑：工坊等級越高，做出來的效果越好。fx 依「比起始等級高幾級」取值；鍵名是種類加等級，起始等級不加
const PBASE={
 heal:{n:"回復藥",i:16,lv:1,c:{herb:3},c2:{hide:1},g:11,fx:s=>{const v=[120,260,450,750,1200][s];return{heal:v,d:`回復 ${v} 點生命`}}},
 mana:{n:"魔力藥",i:117,lv:1,c:{herb:2,crystal:1},g:18,fx:s=>{const v=[60,130,230,380,600][s];return{mana:v,d:`回復 ${v} 點魔力`}}},
 power:{n:"力量藥",i:17,lv:2,c:{herb:4,hide:1},g:26,fx:s=>buffFx("atk",[.3,.36,.43,.5][s],3+s,"攻擊")},
 iron:{n:"鐵膚藥",i:18,lv:3,c:{herb:4,ore:2},g:40,fx:s=>buffFx("def",[.4,.5,.6][s],3+s,"防禦")},
 luck:{n:"幸運藥",i:19,lv:4,c:{herb:6,crystal:2},g:66,fx:s=>({buff:{luck:[1,1.5][s],m:5+2*s},d:`掉落變成 ${2+s*.5} 倍，${5+2*s} 分鐘`})},
 dew:{n:"天露",i:20,lv:5,c:{herb:10,crystal:4,star:1},g:132,fx:()=>({buff:{atk:.3,def:.3,m:5},d:"回復 1500 點生命與 800 點魔力，攻防 +30%，5 分鐘"})}};
const buffFx=(k,v,m,t)=>({buff:{[k]:v,m},d:`${t} +${Math.round(v*100)}%，${m} 分鐘`}),POTIONS={};
// 職業彈藥：遠距職業的攻擊技能會消耗，一次製作 20 份
const AMMO={arrow:{n:"破魔箭",i:114,cls:"archer",d:"弓箭手施放攻擊技能時消耗",c:{ore:1,hide:1},g:11},rune:{n:"元素符石",i:115,cls:"mage",d:"魔法師施放攻擊技能時消耗",c:{crystal:1,ore:1},g:11},holy:{n:"聖水",i:116,cls:"priest",d:"牧師施放攻擊技能時消耗",c:{herb:1,crystal:1},g:11}},ABATCH=20;
const DISHES={bread:{n:"旅人麵包",i:21,lv:1,d:"生命上限 +20%，十分鐘",c:{herb:2,hide:1},g:13},roast:{n:"炭烤獸排",i:22,lv:3,d:"生命上限 +30%、攻擊 +10%，十分鐘",c:{hide2:5,herb2:2},g:35},feast:{n:"豐收盛宴",i:23,lv:5,d:"生命上限 +40%、攻防 +15%，十五分鐘",c:{hide3:8,herb3:6,star:1},g:99}};
const BUFF={bread:{hp:.2,m:10},roast:{hp:.3,atk:.1,m:10},feast:{hp:.4,atk:.15,def:.15,m:15}};
// 國家設施的加持：每天一次
for(let i=1;i<4;i++){BUFF["fchapel"+i]={hp:.05*i,def:.04*i,m:30};BUFF["flib"+i]={xp:.05*i,m:30};BUFF["farcane"+i]={atk:.04*i,m:30};BUFF["fspa"+i]={luck:.2*i,m:30};BUFF["fbanquet"+i]={hp:.04*i,gold:.06*i,m:60}}
// 觀星台的六種星象
const SIGNS={atk:["獅焰座","攻擊",.08,"一頭燃燒的獅子躍過天頂。"],def:["玄龜座","防禦",.1,"巨龜馱著群島，緩緩沉入地平線。"],hp:["聖杯座","生命",.1,"杯中的星光滿了出來，落在你肩上。"],xp:["智者座","經驗",.12,"老人翻過一頁，星子跟著換了位置。"],gold:["天秤座","金幣",.15,"秤盤的兩端都放滿了光。"],luck:["流星座","掉落",.3,"一顆流星劃過，正好落在你許願的時候。"]};
for(const k in SIGNS)BUFF["fastro"+k]={[k]:SIGNS[k][2],m:60};BUFF.fdrama={atk:.06,hp:.06,m:45};
// 公會祝福：駐地等級越高越強，每天一次，持續 60 分鐘
for(let i=1;i<6;i++)BUFF["guild"+i]={xp:.05*i,gold:.05*i,m:60};
for(const k in PBASE){const b=PBASE[k];for(let l=b.lv;l<6;l++){const z=l-b.lv,f=b.fx(z),key=k+(z?l:"");POTIONS[key]={n:b.n+(z?`・${l}級`:""),base:k,lv:l,i:b.i,c:Object.fromEntries(Object.entries({...b.c,...(z?b.c2:{})}).map(([m,n],i)=>[mgr(m,MGR[l][+!!i]),Math.ceil(n*(1+.5*z))])),g:Math.round(b.g*(1+z)),...f};if(f.buff)BUFF[key]=f.buff}}
const USE={...POTIONS,...DISHES,...AMMO};
const NPCN=[
 {id:"npc0",npc:1,n:"奧德蘭王國",spec:"forge",pts:150,cul:0,color:"#3f73c8",motto:"法出於劍，劍繫於誓。",king:{n:"艾蓮諾女王"},m:[],tax:10,gold:0},
 {id:"npc1",npc:1,n:"曜朝",spec:"potion",pts:150,cul:1,color:"#c93a2b",motto:"天命無常，惟德是輔。",king:{n:"長公主曜寧"},m:[],tax:10,gold:0},
 {id:"npc2",npc:1,n:"日冕神庭",spec:"magic",pts:150,cul:2,color:"#e0a624",motto:"凡光所至，皆為神土。",king:{n:"聖座瑟拉菲"},m:[],tax:10,gold:0},
 {id:"npc3",npc:1,n:"無名驛",spec:"quest",pts:150,cul:0,color:"#4f8a94",motto:"不問來處，只問故事。",king:{n:"驛長"},m:[],tax:0,gold:0,qs:4}];
// 國家升級所需國力，越後面差距越大；資料庫的 game.cap 要一致
const NLV=[0,150,600,2000,6000],FOUND={lv:3,gold:500};
const MAIN=[
 {n:"初到帝墟",d:"葛溫把一張皺巴巴的告示塞給你：「想在這裡活下去，先從傳送陣去銀溪林練練手。」",t:"kill",z:"forest",c:3,g:20,xp:20},
 {n:"草木皆可用",d:"「受了傷別硬撐。銀溪林到處是藥草，採一些回來。」",t:"have",m:"herb",c:4,g:15,xp:20},
 {n:"踏入傳送陣",d:"「各國之間沒有路，都得走傳送陣。去曜朝的煉藥坊，煉一瓶回復藥。」",t:"craft",s:"potion",c:1,g:30,xp:30},
 {n:"一把像樣的劍",d:"「奧德蘭的鍛造坊名聲響亮。帶著礦石和獸皮過去，打一件裝備。礦石在龍脊礦山。」",t:"craft",s:"forge",c:1,g:40,xp:50},
 {n:"自己的旗",d:"「你已經不是新人了。三級之後可以在帝墟升起自己的旗，或是加入別人的國家。」",t:"nation",c:1,g:60,xp:60},
 {n:"會發光的劍",d:"「日冕神庭的祭司能把光鎖進鋼鐵。魔晶得去赤砂古墟找。」",t:"craft",s:"magic",c:1,g:80,xp:120},
 {n:"霧裡的五雙眼睛",d:"伊瑟閉著眼說：「天冠的第二片碎星，在五首沼龍的喉嚨裡。」",t:"mob",m:15,c:1,g:300,xp:500},
 {n:"龍洞的主人",d:"伊瑟沉默了很久：「天冠碎裂那一夜，龍神派洛克就醒著。最後一片碎星，在祂的寶藏底下。別一個人去。」",t:"mob",m:19,c:1,g:500,xp:800},
 {n:"走不出去的峽谷",d:"伊瑟攤開一張很舊的地圖：「天冠還有五塊沒有人承認的碎屑。第一塊在暮落峽谷。那裡的黃昏，已經三百年沒有過完了。」（建議 40 級）",t:"mob",m:28,c:1,g:1200,xp:6000},
 {n:"湖底的騎士團",d:"「第二塊沉在水晶湖底。守著它的騎士團從來沒有接到撤退的命令。」（建議 52 級）",t:"mob",m:32,c:1,g:2000,xp:14000},
 {n:"最後一首安魂曲",d:"「第三塊在神殿。大祭司說，等所有人都安息了，他才睡。可是他忘了把自己算進去。」（建議 64 級）",t:"mob",m:36,c:1,g:3000,xp:28000},
 {n:"會發燒的山",d:"「第四塊在焚脊山脈。派洛克大人說，那座山裡住著祂的妹妹。祂要你小聲一點。」（建議 78 級）",t:"mob",m:40,c:1,g:4500,xp:50000},
 {n:"冠冕的影子",d:"伊瑟這次睜開了眼睛：「最後一塊不是碎片。是天冠碎掉的那一刻，留在天上的影子。它一直以為自己還完整。」（建議 90 級）",t:"mob",m:44,c:1,g:8000,xp:90000}];
// 委託板會出現的區域 [區域, 需要的等級]
const BZL=[["forest",1],["mine",4],["desert",7],["swamp",11],["cave",16],["hell",22],["dusk",28],["lake",40],["tomb",52],["ridge",64],["sky",78]],HIZ=["dusk","lake","tomb","ridge","sky"];
const Rpg=(()=>{
const R=Math.random,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const fresh=(n,s)=>({v:1,n,s,l:1,x:0,hp:52,g:30,z:"hub",px:13,py:18,b:NOMAT(),w:{t:0},a:{t:0},p:{heal:2},buf:{},q:0,qc:0,board:[],nat:null,ts:Date.now()});
// 等級上限 100；20 級以後每級需要的經驗加速成長，50 級以後放緩，讓後段仍然升得動
const LMAX=100,need=l=>Math.round(26*l**1.45*(1+Math.max(0,Math.min(l,50)-20)*.06+Math.max(0,l-50)*.02)*(1+1.2*Math.min(1,(l-1)/9)));
// 隨機品質：兩次平均，極端值較少；min 是保底
const roll=(a,b,min=a)=>Math.max(min,Math.round(a+(b-a)*(R()+R())/2)),rollQ=min=>Math.min(QMAX,roll(QMIN,QMAX,min)),rollV=min=>Math.max(min,Math.min(VMAX,roll(VMIN,VMAX,min)));
// 升一階後至少不比原本弱
const keepQ=o=>o.t?Math.max(QMIN,Math.ceil((o.q||100)*o.t/(o.t+1))):QMIN;
const enchText=(e,el,v=100)=>`${ENCH[e].s}${Math.round(ENCH[e].p*el*v/10)/10}%`,enchRange=(e,el,lo)=>`${ENCH[e].s}${Math.round(ENCH[e].p*el*lo/10)/10}～${Math.round(ENCH[e].p*el*VMAX/10)/10}%`;
const F=["y","q","l","e","el","v","x","nm","lk","p","mk"],pick=i=>Object.fromEntries(["k","t",...F].filter(f=>i[f]).map(f=>[f,i[f]]));
// 打造武器時隨機的能力：階級越高越多種；已經有的會留著
const PLO=t=>t<5?1:2,PHI=t=>t<3?1:t<5?2:3;
function rollP(t,old=[]){const l=old.map(q=>[...q]),n=Math.max(l.length,PLO(t)+(PLO(t)<PHI(t)&&R()<.5?1:0)),left=Object.keys(AFX).filter(k=>!l.some(q=>q[0]===k));while(l.length<n&&left.length)l.push([left.splice(R()*left.length|0,1)[0],60+(R()*81|0)]);return l}
const nlv=n=>n?NLV.filter(x=>n.pts>=x).length:0;
// 一件裝備的所有附魔 [種類, 等級, 強度]：第一種在 e、el、v，其餘在 x
const enchs=o=>o.e?[[o.e,o.el,o.v||100],...(o.x||[])]:[];
// 最高附魔 3 級可以有兩種，5 級三種
const SLOT=[1,3,5],slots=o=>{const m=Math.max(0,...enchs(o).map(q=>q[1]));return m>=SLOT[2]?3:m>=SLOT[1]?2:1};
// 附上 e 會怎樣：L 目標等級，lo 保底強度，out 會被取代的附魔（沒有空位時取代等級最低的）
function enchPlan(o,e){const l=enchs(o),i=l.findIndex(q=>q[0]===e);if(i>=0)return{i,L:l[i][1]+1,lo:Math.max(VMIN,Math.ceil(l[i][2]*l[i][1]/(l[i][1]+1))),out:null};if(l.length<slots(o))return{i:l.length,L:1,lo:VMIN,out:null};const m=l.reduce((a,q,j)=>q[1]<=l[a][1]?j:a,0);return{i:m,L:1,lo:VMIN,out:l[m]}}
// cr 是附魔暴擊：一半機會讓裝備品質大幅提升，否則這次的附魔強度直接衝到一般上限以上
function enchant(o,e,cr=false){const p=enchPlan(o,e),l=enchs(o),was=o.q||100,k=cr?was<QTOP-4&&R()<.5?"q":"v":"",q=l[p.i]=[e,p.L,k==="v"?Math.max(p.lo,150+(R()*(VTOP-149)|0)):rollV(p.lo)];l.sort((a,b)=>b[1]-a[1]);[o.e,o.el,o.v]=l[0];if(l.length>1)o.x=l.slice(1);else delete o.x;if(k==="q")o.q=Math.min(QTOP,was+12+(R()*9|0));return{q,cr:k,was}}
const enchName=o=>enchs(o).map(([e,l])=>`${ENCH[e].n} ${l}`).join("・");
const apt=h=>h.w.t>0&&!!APT[h.c]?.includes(h.w.y|0);
function stats(h,nat,now=Date.now()){const B=k=>Object.entries(h.buf).reduce((a,[b,u])=>a+(u>now?BUFF[b]?.[k]||0:0),0),N=k=>nat&&SPECS[nat.spec].buff[0]===k?SPECS[nat.spec].buff[1]*nlv(nat):0,E=(o,k)=>enchs(o).reduce((a,[e,l,v])=>a+(e===k?l*v/100:0),0);
 const X={};for(const[k,r]of h.w?.t?G1.afx(h.w):[])X[k]=G1.av(k,r,h.w.t)/100;const A=k=>X[k]||0;
 return{hp:Math.round((40+12*h.l+G1.sum(h,"hp"))*(1+B("hp")+N("hp")+A("stout"))),atk:Math.round((6+2*h.l+G1.sum(h,"atk"))*(1+(apt(h)?.08:0)+B("atk")+N("atk")+A("sharp")+.08*(E(h.w,"flame")+E(h.a,"flame")))),def:Math.round(Math.max(0,2+h.l+G1.sum(h,"def"))*(1+B("def"))),crit:.05+N("crit")+G1.sum(h,"crit")+A("keen"),mp:Math.round(G1.sum(h,"mp")),spd:1+G1.sum(h,"spd")+A("swift"),drain:Math.min(.4,.04*(E(h.w,"drain")+E(h.a,"drain"))+A("leech")),boss:A("slayer"),cdr:A("haste"),ward:Math.min(.5,.05*(E(h.w,"ward")+E(h.a,"ward"))),luck:B("luck"),gold:1+N("gold")+B("gold")+A("greed"),heal:.5*(1+N("heal")),xp:1+N("xp")+B("xp")+A("wise")}}
const hit=(a,d,w=0)=>Math.max(1,Math.round(a*(.85+R()*.3)*20/(20+d)*(1-w)));
function gain(h,x){h.x+=x;let up=0;while(h.l<LMAX&&h.x>=need(h.l)){h.x-=need(h.l);h.l++;up++}if(h.l>=LMAX)h.x=Math.min(h.x,need(LMAX));return up}
// 比怪物高 GAP 級以上：只剩 1 點經驗，也撿不到物品
const GAP=12;
// 讓後來加入的玩家跟得上：對最早期的進度做一次性調整。名單是玩家編號的前八碼，做過會記在 h.adj，不會重複
const EARLY=new Set(["e21de526"]);
function trim(h,k=.5){let x=h.x;for(let i=1;i<h.l;i++)x+=need(i);x=Math.floor(x*k);const was=h.l;h.l=1;while(h.l<LMAX&&x>=need(h.l)){x-=need(h.l);h.l++}h.x=x;h.g=Math.floor(h.g*k);for(const i in h.b)h.b[i]=Math.floor(h.b[i]*k);
 for(const o of[h.w,h.a,...Object.values(h.eq||{}),...(h.gear||[]),...(h.box?.g||[])]){if(o?.t>3)o.t--;if(o?.e){o.el=Math.max(1,o.el-2);if(o.x)o.x=o.x.map(([e,l,v])=>[e,Math.max(1,l-2),v])}}
 h.adj=1;h.adw=[was,h.l];h.hp=Math.min(h.hp,stats(h).hp);return h}
function loot(h,m,S,weak){const r=[],k=1+S.luck,add=(i,n)=>{n=Math.round(n);h.b[i]=(h.b[i]||0)+n;r.push([i,n])},g=Math.round(m.g*(.8+R()*.4)*S.gold);h.g+=g;if(weak)return{g,r};
 if(m.boss){add(m.drop,3*k);if(R()<.6*k)add("star",1)}else if(R()<.75)add(m.drop,(1+(R()<.3?1:0))*k);return{g,r}}
// 配方：工坊等級 lv 決定能做到第幾階；fee 為稅率
const fee=(g,tax)=>Math.ceil(g*tax/100);
const MATS={w:["ore hide","ore hide","ore hide","hide ore","crystal ore","ore hide","ore hide","ore hide","ore crystal","ore hide","hide herb","crystal ore","ore crystal","ore hide"],a:["hide ore","hide herb","hide crystal","ore hide","hide herb","hide crystal"],c:["ore hide","crystal hide","ore hide","crystal hide"],o:["ore hide","crystal hide","crystal ore","ore hide"],g:["hide ore","ore hide","crystal hide"],f:["hide ore","ore hide","hide herb"],r:["ore crystal","ore crystal","crystal ore","ore crystal","crystal ore"],m:["crystal ore","crystal ore","crystal ore","ore crystal","crystal hide"]};
const gearCost=(k,t,y=0)=>{const[a,b]=MATS[k][y].split(" "),big=k==="w"||k==="a",star=t-(big?3:4);return{c:{[mgr(a,MGR[t][0])]:(big?3:2)*t,[mgr(b,MGR[t][1])]:t,...(star>0?{star}:{})},g:(big?32:22)*t*t}};
// 成品可以交易，所以要付從頭打造的全部材料；own 是替自己升級一階
const wareCost=(k,t,y)=>{const c={};let g=0;for(let i=1;i<=t;i++){const x=gearCost(k,i,y);g+=x.g;for(const m in x.c)c[m]=(c[m]||0)+x.c[m]}return{c,g}};
const wearLv=t=>2*t-1;
// 隨機的裝備等級：在 b+lo 到 b+hi 之間，中間的機率高。打造以自己的等級為準，掉落以怪物的等級為準
const MK=[-8,5],rollL=(b,lo=MK[0],hi=MK[1])=>cl(b+Math.round(lo+(hi-lo)*(R()+R())/2),1,LMAX),spanL=(b,lo=MK[0],hi=MK[1])=>[cl(b+lo,1,LMAX),cl(b+hi,1,LMAX)],goldL=(g,l)=>Math.round(g*(1+l/25));
const enchCost=l=>({c:{[mgr("crystal",MGR[l][0])]:2*l,...(l<4?{}:{star:l-3})},g:50*l});
// 精煉：三份低階換一份高一階
const REF=3,refine=(h,k,n=1)=>{const I=ITEMS[k],to=I.b+(I.g+1);if(!I.g||I.g>2||h.b[k]<REF*n)return null;h.b[k]-=REF*n;h.b[to]=(h.b[to]||0)+n;return to};
const price=(i,lv)=>Math.ceil(ITEMS[i].p*(4.5-.35*lv));
const can=(h,c,g)=>h.g>=g&&Object.entries(c).every(([k,n])=>h.b[k]>=n);
function pay(h,c,g){if(!can(h,c,g))return false;h.g-=g;for(const k in c)h.b[k]-=c[k];return true}
const ware=i=>{if(i.c==="mat")return{i:ITEMS[i.k].i,n:ITEMS[i.k].n+" ×"+i.n,cat:"mat"};if(i.c==="use"){const p=USE[i.k];return{i:p.i,n:p.n+" ×"+i.n,cat:"use",d:p.d}}return{i:G1.pic(i),n:G1.name(i)+(i.e?"・"+enchName(i):""),cat:"gear",d:`${i.l||i.q?`裝備等級 ${G1.lv(i)}・`:""}${i.nm?G1.base(i)+"・":""}${i.q?`品質 ${i.q}%・`:""}${G1.stat(i)}${G1.afx(i).map(([k,r])=>"・"+G1.atext(k,r,i.t).replace("　"," ")).join("")}${G1.by(i)?`・${G1.by(i).n} 打造`:""}`}};
// 分解能拿回四成主要材料；掉落的階級跟著怪物等級
const scrap=i=>Object.fromEntries(Object.entries(wareCost(i.k,i.t,i.y).c).filter(([m])=>m!=="star").map(([m,n])=>[m,Math.max(1,Math.floor(n*.4))]));
const gearDrop=(l,p,min=1,q=QMIN,L=rollL(l,-4,3))=>{if(R()>=p)return null;const ks=Object.keys(GEAR),k=ks[R()*ks.length|0],y=R()*GEAR[k].length|0,t=cl(1+Math.floor(l/4.5),min,5);return pick({k,t,y,l:L,q:roll(q,QMAX)})};
// 困難任務的謝禮：依職業準備三件（武器、護具、飾品），品質 112% 以上，武器帶滿能力
const GIFT={knight:[["w0","w1","w6","w7"],["a0","a3","c0","c2","o0","o3"],["r0","r3","m0","m2","f0","f1"]],archer:[["w3","w2","w9","w10"],["a1","a4","g0","c2"],["r1","r4","f0","f2","m4"]],mage:[["w4","w11","w8"],["a2","a5","c1","c3","o1","g2"],["r2","m1","m4"]],priest:[["w5","w4","w12"],["a2","a5","o1","o2","c1"],["m0","r2","r3","m1","m3"]]};
function gifts(c,lv){const t=cl(1+Math.floor(lv/10),2,5);return(GIFT[c]||GIFT.knight).map(l=>{const s=l[R()*l.length|0],k=s[0];let p=null;if(k==="w")do p=rollP(t);while(p.length<PHI(t));return pick({k,t,y:+s.slice(1),l:rollL(lv,-2,1),q:112+(R()*(QMAX-111)|0),p:p?.map(q=>[q[0],Math.max(95,q[1])])})})}
const worth=i=>{const v=(c,g)=>g+Object.entries(c).reduce((a,[k,n])=>a+ITEMS[k].p*1.8*n,0);if(i.c==="mat")return Math.max(1,Math.round(ITEMS[i.k].p*1.8*i.n));if(i.c==="use"){const p=USE[i.k];return Math.max(1,Math.round(v(p.c,p.g)*1.3*i.n/(AMMO[i.k]?ABATCH:1)))}const w=wareCost(i.k,i.t,i.y);let x=v(w.c,w.g);for(const[,L]of enchs(i))for(let l=1;l<=L;l++){const e=enchCost(l);x+=v(e.c,e.g)}return Math.round(x*1.2*(i.q||100)/100*(1+.08*G1.afx(i).length))};
function take(h,i){if(i.c==="mat")h.b[i.k]=(h.b[i.k]||0)+i.n;else if(i.c==="use")h.p[i.k]=(h.p[i.k]||0)+i.n;else h.gear.push(pick(i))}
function drop(h,i,x){if(i.c==="mat"){if(!(h.b[i.k]>=i.n))return false;h.b[i.k]-=i.n}else if(i.c==="use"){if(!(h.p[i.k]>=i.n))return false;h.p[i.k]-=i.n}else{const o=h.gear[x];if(!o||["k","t",...F].some(f=>JSON.stringify(o[f]||0)!==JSON.stringify(i[f]||0)))return false;h.gear.splice(x,1)}return true}
const costText=(c,g)=>[...Object.entries(c).map(([k,n])=>ITEMS[k].n+" "+n),g+" 金"].join("、");
function boardNew(h){const hi=1+Math.max(0,h.l-15)*.12,zs=BZL.filter(([,l])=>h.l>=l).map(q=>q[0]).slice(-4),z=zs[R()*zs.length|0],Z=ZONES[z],tier=BZL.findIndex(q=>q[0]===z)+1;
 if(R()<.55){const m=MOBS[Z.mobs[R()*3|0]],c=4+(R()*3|0);return{t:"mob",m:m.i,c,k:0,g:Math.round((m.g*c*.9+10)*hi),xp:Math.round(m.xp*c*.6*hi),z}}
 const gd=h.l<9?1:h.l<18?1+(R()*2|0):1+(R()*3|0),it=mgr(["herb","ore","crystal","hide"][Math.min(3,R()*(h.l<7?2:4)|0)],gd),c=4+(R()*4|0);return{t:"give",m:it,c,k:0,g:Math.round(ITEMS[it].p*c*2.2),xp:Math.round((12*tier+c*3)*hi),z:null}}
const boardText=q=>q.t==="mob"?`討伐${MOBS[q.m].n} ${q.c} 隻（${ZONES[q.z].n}）`:`交付${ITEMS[q.m].n} ${q.c} 份`;
const boardOk=(h,q)=>q.t==="mob"?q.k>=q.c:h.b[q.m]>=q.c;
const mainK=(h,q)=>q.t==="have"?Math.min(q.c,h.b[q.m]):q.t==="nation"?+!!h.nat:Math.min(q.c,h.qc);
function onKill(h,m,z){const q=MAIN[h.q];if(q&&(q.t==="kill"&&q.z===z||q.t==="mob"&&q.m===m.i))h.qc++;h.board.forEach(b=>{if(b.t==="mob"&&b.m===m.i&&b.k<b.c)b.k++})}
function onCraft(h,s){const q=MAIN[h.q];if(q?.t==="craft"&&q.s===s)h.qc++}
const clean=(id,d)=>{if(!d||typeof d.n!=="string"||!SPECS[d.spec])return null;return{id,n:d.n.slice(0,10),spec:d.spec,pts:cl(+d.pts||0,0,1e6),cul:cl(d.cul|0,0,2),color:/^#[0-9a-f]{6}$/i.test(d.color)?d.color:"#888888",motto:String(d.motto||"").slice(0,30),king:{id:d.king?.id,n:String(d.king?.n||"").slice(0,12)},m:Array.isArray(d.m)?d.m.slice(0,200):[],tech:Object.fromEntries(Object.entries(d.tech||{}).filter(([k])=>Object.hasOwn(FAC,k)).map(([k,v])=>[k,cl(v|0,0,FAC[k].max)])),kings:(Array.isArray(d.kings)?d.kings:[]).slice(0,20).map(k=>({n:String(k?.n||"無名").slice(0,12),t:String(k?.t||"").slice(0,10)})),tax:cl(+d.tax||0,0,30),gold:cl(+d.gold||0,0,1e8),land:Array.isArray(d.land)?[...new Set(d.land.filter(outer))]:[],gate:(g=>g&&[g.x,g.y].every(Number.isInteger)&&g.x>2&&g.x<23&&g.y>3&&g.y<26&&(g.d===4||Number.isInteger(g.d)&&(g.d>=0&&g.d<9||outer(g.d)))?{x:g.x,y:g.y,d:g.d}:null)(d.gate),npcx:cl(d.npcx|0,0,10),qs:+d.qs||0,open:!!d.open,war:d.war?{id:d.war.id,foe:d.war.foe,st:Date.now()+d.war.st*1e3,en:Date.now()+d.war.en*1e3,down:Object.fromEntries(Object.entries(d.war.down||{}).map(([k,v])=>[k,Date.now()-v*1e3]))}:null,last:d.last||null,at:+d.at||0}};
return{LMAX,GAP,REF,refine,EARLY,trim,gifts,rollP,rollQ,keepQ,enchs,slots,enchPlan,enchant,enchText,enchRange,pick,apt,scrap,gearDrop,wareCost,wearLv,rollL,spanL,goldL,ware,worth,take,drop,fresh,need,nlv,stats,hit,gain,loot,fee,gearCost,enchCost,price,can,pay,costText,boardNew,boardText,boardOk,mainK,onKill,onCraft,clean,capOf:n=>buildCap(n)}})();
// 放置物上限 [物件, 場景, 任務, NPC]，需與資料庫 game.cap 一致
// 國土：中央是主城，周圍 3×3 開國就有；之後往外買，最大 5×5。編號：內圈 0–8（4 是主城）、外圈 10–34
const LC=(x,y)=>Math.max(Math.abs(x),Math.abs(y))<2?(y+1)*3+x+1:(y+2)*5+x+12,LP=d=>d<9?[d%3-1,(d/3|0)-1]:[(d-10)%5-2,((d-10)/5|0)-2];
const outer=d=>Number.isInteger(d)&&d>=10&&d<35&&d===LC(...LP(d)),ownL=(n,x,y)=>Math.max(Math.abs(x),Math.abs(y))<2||!!n?.land?.includes(LC(x,y));
// 外圈第幾塊的價格 [國庫金幣, 國力, 國家等級]，和資料庫的 game.land_cost 一致
const LANDC=[[5000,320,3],[6000,360,3],[8000,400,3],[10000,460,3],[12000,520,4],[15000,600,4],[18000,680,4],[22000,760,4],[26000,840,4],[30000,960,4],[35000,1080,5],[40000,1200,5],[45000,1360,5],[50000,1520,5],[55000,1720,5],[60000,1920,5]];
const buildCap=n=>{const v=Rpg.nlv(n),e=6*(n.land?.length||0),x=n.npcx||0;return n.spec==="quest"?[140+50*v+e,4+v,40+10*v,3*(4+2*v)+6*x]:[40+8*v+e,0,2,4+2*v+2*x]};
// 國家設施：g 第一級的研發費用、lv 需要的國家等級、max 最高幾級、p 外觀、z 縮放（費用和資料庫的 game.tech_cost 一致）
const FAC={
 market:{n:"市集",ln:"商業",off:"trade",g:400,lv:1,max:1,p:"market",z:.85,v:"交易",d:()=>"旅行商人和玩家交易所，不必跑回帝墟"},
 tavern:{n:"旅店",ln:"商業",off:"farm",g:400,lv:1,max:1,p:"tavern",z:.46,v:"進入",d:()=>"休息恢復全滿，並販售旅人麵包"},
 bank:{n:"銀行分行",ln:"商業",g:900,lv:2,max:1,p:"bank",z:.66,v:"進入",d:()=>"存錢、領錢和轉帳"},
 shaft:{n:"礦坑",ln:"生產",g:500,lv:1,max:3,p:"shaft",z:.5,v:"進入",m:"ore",d:l=>`國民每天可以領 ${l} 種等級的礦石，各 4 份`},
 garden:{n:"藥草園",ln:"生產",g:500,lv:1,max:3,p:"farm",z:.82,v:"進入",m:"herb",d:l=>`國民每天可以領 ${l} 種等級的藥草，各 4 份`},
 hunt:{n:"獵場小屋",ln:"生產",g:500,lv:1,max:3,p:"cabin",z:.52,v:"進入",m:"hide",d:l=>`國民每天可以領 ${l} 種等級的獸皮，各 4 份`},
 mend:{n:"修整鋪",ln:"工藝",g:500,lv:1,max:1,off:"forge",p:"pawn",z:.46,v:"進入",d:()=>"替自己打造的裝備改名字和外觀，另收兩成工本費給國庫"},
// 專屬建築：每種國家兩座，玩法都不一樣。工坊的加成已經併進工坊本身，跟著國家等級走（WB）
 swords:{n:"古劍塚",ln:"專屬",on:"forge",g:600,lv:1,max:3,p:"u_swords",z:.95,v:"拔劍",d:l=>`每天拔出一把沉睡的兵器或護具，品質至少 ${[85,95,105][l-1]}%`},
 smelt:{n:"熔煉高爐",ln:"專屬",on:"forge",g:900,lv:2,max:3,p:"u_smelt",z:.92,v:"熔煉",d:l=>`把不要的裝備投進爐裡，拿回 ${45+10*l}% 材料（自己分解只有 40%），並有 ${10*l}% 機率煉出碎星`},
 spa:{n:"湯屋溫泉",ln:"專屬",on:"potion",g:600,lv:1,max:3,p:"u_spa",z:.95,v:"泡湯",d:l=>`隨時免費泡到生命與魔力全滿，每天第一次還會帶來好運：30 分鐘內掉落 +${20*l}%`},
 trans:{n:"煉金轉化台",ln:"專屬",on:"potion",g:900,lv:2,max:3,p:"u_trans",z:.95,v:"轉化",d:l=>`投入三瓶同樣的藥，${60+10*l}% 機率變成高一級的隨機藥劑，偶爾會多一瓶`},
 astro:{n:"觀星台",ln:"專屬",on:"magic",g:600,lv:1,max:3,p:"u_astro",z:.92,v:"觀星",d:l=>`每天占卜一次星象，得到 60 分鐘的隨機加持${l>1?`，不滿意可以重占 ${l-1} 次`:""}`},
 rift:{n:"時空裂隙",ln:"專屬",on:"magic",g:900,lv:2,max:3,p:"u_rift",z:.95,v:"穿越",d:l=>["免費前往 30 級以下的野外","免費前往 60 級以下的野外，以及去過的龍窟樓層","免費前往所有野外，以及去過的龍窟樓層"][l-1]},
 banquet:{n:"豐收宴會棚",ln:"專屬",on:"farm",g:600,lv:1,max:3,p:"u_banquet",z:.88,v:"入席",d:l=>`每天吃一頓大餐，生命全滿，60 分鐘內生命 +${4*l}%、金幣 +${6*l}%`},
 fish:{n:"湖畔釣場",ln:"專屬",on:"farm",g:900,lv:2,max:3,p:"u_fish",z:.95,v:"釣魚",d:l=>`每天可以甩 ${3+2*l} 竿，看準時機拉竿，釣得到魚、食材，還有沉在湖底的寶物`},
 bazaar:{n:"珍奇黑市",ln:"專屬",on:"trade",g:600,lv:1,max:3,p:"u_bazaar",z:.95,v:"看貨",d:l=>`每天進 ${2+l} 件稀奇貨，裝備、藥劑、碎星都有，只要市價七成`},
 ship:{n:"遠洋商船",ln:"專屬",on:"trade",g:900,lv:2,max:3,p:"u_ship",z:.92,v:"出資",d:l=>`出資讓商船出海，最多 ${500*l} 金，4 小時後回港，多半會賺，也可能遇上風浪`},
 theater:{n:"命運劇場",ln:"專屬",on:"quest",g:600,lv:1,max:3,p:"u_theater",z:.95,v:"登台",d:l=>`每天上演一齣短劇，由你決定結局，不同的選擇有不同的獎賞${l>1?`（獎賞 +${25*(l-1)}%）`:""}`},
 sphinx:{n:"謎語石像",ln:"專屬",on:"quest",g:900,lv:2,max:3,p:"u_sphinx",z:.92,v:"解謎",d:l=>`石像每天出 ${2+l} 道謎語，答對有經驗和金幣，全部答對另有獎賞`},
 chapel:{n:"教堂",ln:"神秘",g:900,lv:2,max:3,p:"chapel",z:.4,v:"祈禱",b:1,d:l=>`每天一次，30 分鐘內生命 +${5*l}%、防禦 +${4*l}%`},
 lib:{n:"圖書館",ln:"神秘",off:"quest",g:900,lv:2,max:3,p:"chronicle",z:.58,v:"閱讀",b:1,d:l=>`每天一次，30 分鐘內經驗 +${5*l}%`},
 arcane:{n:"魔法塔",ln:"神秘",off:"magic",g:1200,lv:2,max:3,p:"tower",z:.46,v:"充能",b:1,d:l=>`每天一次，魔力全滿，30 分鐘內攻擊 +${4*l}%`},
 fort:{n:"兵營",ln:"軍事",g:1500,lv:3,max:3,p:"fort",z:.46,v:"查看",d:l=>`戰時守軍和城門守將等級 +${2*l}`},
 atower:{n:"箭塔",ln:"軍事",g:1500,lv:3,max:3,p:"fort2",z:.42,v:"查看",d:l=>`戰時自動射擊五格內的敵人，每次約 ${3*l}% 生命`},
 kings:{n:"王者紀念碑",ln:"榮耀",g:600,lv:1,max:1,p:"statue2",z:1,v:"閱讀",d:()=>"刻著歷任國王的名字和交出王位的日期"}};
// on：只有這種國家能蓋；off：這種國家不能蓋（和資料庫的 game.tech_ok 一致）
const facOk=(k,spec)=>{const f=FAC[k];return!!f&&(!f.on||f.on===spec)&&f.off!==spec};
// 工坊自己的加成：國家 2、3、4 級各提升一次
const WB=n=>Math.max(0,Math.min(3,Rpg.nlv(n)-1)),WBT={forge:b=>`作品品質 +${3*b}%，改造弄壞的機率降到 ${10-2*b}%`,potion:b=>`煉藥時有 ${10*b}% 機率多得一瓶`,magic:b=>`附魔失敗時退回 ${20*b}% 材料`,farm:b=>`烹調時有 ${10*b}% 機率多得一份`,trade:b=>`材料便宜 ${5*b}%`,quest:b=>`完成國內的任務，經驗 +${10*b}%`};
const facCost=(k,l)=>FAC[k]&&l<FAC[k].max?[FAC[k].g*[1,3,8][l],FAC[k].lv+l]:null;
// 官職，需與資料庫 game.may 一致
const ROLES={pm:{n:"宰相",d:"除了任免大臣，國王能決定的事都能辦",a:"build war tax invest open scenes clear land npc tech flag"},gen:{n:"大將軍",d:"宣戰、建造",a:"build war"},int:{n:"內政大臣",d:"建造、研發、國土、場景、國民的建造權限、動用國庫建設",a:"build scenes open clear land npc tech invest"},fin:{n:"財政大臣",d:"稅率、研發、建造、動用國庫建設",a:"build tax invest tech"}};
for(const k in ROLES)ROLES[k].a=new Set(ROLES[k].a.split(" "));
const THEMES={n0:"草原城鎮",n1:"秋色庭園",n2:"雪原聖地",forest:"幽暗森林",mine:"礦山荒地",desert:"沙漠古墟",swamp:"迷霧沼澤",r_wood:"室內・木地板房間",r_log:"室內・原木小屋",r_stone:"室內・石造大廳",r_chapel:"室內・白石殿堂",r_cave:"室內・洞窟"};
const LOOKN=["獅心女王","王國元帥","邊境遊俠","攝政公主","龍驤將軍","尚書令","審判官","聖女","村民","村婦","老者","衛兵","商人","黑袍人"];
const PROPN={oak:"橡樹",pine:"松樹",autumn:"楓樹",snowpine:"雪松",bamboo:"竹叢",dead:"枯樹",bush:"灌木",flowers:"花圃",cactus:"仙人掌",rock:"岩石",crag:"尖峰",crystal:"魔晶簇",statue:"雕像",column:"石柱",wall:"城牆",fence:"木柵",lamp:"路燈",fire:"營火",well:"水井",tent:"帳篷",crate:"貨箱",grave:"墓碑",house0:"木屋",house1:"東方小屋",house2:"圓頂屋",obelisk:"方尖碑",statue2:"戰士像",scarecrow:"稻草人",table:"長桌",desk:"書桌",hearth:"壁爐",shelf:"書櫃",bed:"床",rack:"武器架",plant:"盆栽",palm:"棕櫚",counter:"吧台",barrel:"酒桶",rtable:"圓桌",jars:"藥罐架",candles:"燭台",altar:"祭壇",pew:"長椅",anvil:"鐵砧",forgeh:"鍛造爐",cauldron:"大鍋",loom:"織布機",maptable:"作戰桌",throne:"王座",dummy:"木人樁",globe:"地球儀",scope:"望遠鏡",sacks:"麻袋",cage:"鐵籠",cart:"礦車",coffin:"石棺",bells:"鈴繩板"};
const STEPN={talk:"與人對話",find:"尋找地點或物品",kill:"打倒怪物",give:"交付材料",ask:"回答謎題",go:"前往場景"};
// 內建的任務之國，也是玩家創作時的示範
const TALES={scenes:[{i:"dock",n:"霧中渡口",t:"swamp"},{i:"lib",n:"遺忘書庫",t:"n2"}],open:false,cap:[200,6,60,24],done:{},docs:[{a:"npc00000",n:"驛長",o:[
 {i:"a",k:"npc",x:10,y:13,l:10,n:"驛長老莫",t:"歡迎來到無名驛。這裡不屬於任何一國，刀劍請收好，故事請留下。"},{i:"b",k:"npc",x:16,y:13,l:9,n:"織夢的阿蘿",t:"你聽見了嗎？霧裡有人在數船。"},{i:"c",k:"door",x:19,y:19,n:"往霧中渡口",to:"dock"},{i:"d",k:"door",x:7,y:19,n:"往遺忘書庫",to:"lib"},
 {i:"e",k:"prop",x:10,y:19,p:"lamp"},{i:"f",k:"prop",x:16,y:19,p:"lamp"},{i:"g",k:"prop",x:9,y:10,p:"flowers"},{i:"h",k:"prop",x:17,y:10,p:"flowers"},{i:"i",k:"prop",x:4,y:19,p:"tent"},{i:"j",k:"prop",x:5,y:21,p:"fire"},{i:"k",k:"prop",x:22,y:18,p:"well"},{i:"l",k:"sign",x:15,y:21,n:"驛站守則",t:"一、此地永久中立。二、任何人都可以留下故事。三、聽完別人的故事，記得道謝。"},{i:"m",k:"prop",x:21,y:22,p:"crate"},
 {i:"n",k:"npc",s:"dock",x:14,y:18,l:13,n:"擺渡人",t:"船還沒到齊，我不能走。"},{i:"o",k:"chest",s:"dock",x:20,y:12,n:"泡水的木箱",t:"箱子裡只有一卷濕透的名冊，每個名字後面都畫著一艘小船。"},{i:"p",k:"prop",s:"dock",x:11,y:19,p:"lamp"},{i:"q",k:"mob",s:"dock",x:7,y:11,m:9,c:3},{i:"r",k:"prop",s:"dock",x:17,y:20,p:"crate"},{i:"s",k:"prop",s:"dock",x:9,y:21,p:"grave"},{i:"t",k:"prop",s:"dock",x:8,y:22,p:"grave"},
 {i:"u",k:"npc",s:"lib",x:13,y:12,l:5,n:"無面館長",t:"安靜。書正在作夢。"},{i:"v",k:"sign",s:"lib",x:9,y:16,n:"第一座書架",t:"「最後一位共主不是死於戰場，他死於無人敢對他說實話。」"},{i:"w",k:"sign",s:"lib",x:17,y:16,n:"第二座書架",t:"「天冠裂開那天，有三個孩子各撿走一片。他們原本是朋友。」"},{i:"x",k:"prop",s:"lib",x:10,y:9,p:"column"},{i:"y",k:"prop",s:"lib",x:16,y:9,p:"column"},{i:"z",k:"prop",s:"lib",x:13,y:8,p:"statue"}],
 q:[{i:"q1",n:"霧裡數船的人",l:"最後一班渡船",v:"a",lv:1,g:30,d:"渡口的擺渡人三十年沒離開過了。每到起霧，他就開始數船。你去看看他好嗎？帶上一句話：驛站還替他留著燈。",e:"他聽見燈還亮著，是什麼表情？……算了，別告訴我。",s:[{t:"go",s:"dock"},{t:"talk",o:"n",d:"燈……還亮著？那表示還有人記得。可是名冊不見了，沒有名冊，我不知道該等誰。"},{t:"find",o:"o",d:"你撈起木箱裡的名冊。最後一頁寫著擺渡人自己的名字。"},{t:"talk",o:"n",d:"原來最後一個沒上船的人，是我自己。"}]},
 {i:"q2",n:"送他一程",l:"最後一班渡船",v:"n",r:"q1",lv:2,g:40,d:"岸邊那些骨頭是當年的船工，他們也還在等開船的號令。讓他們放下吧，然後我就走。",e:"霧散了。渡口空空的，只剩一盞燈，和一支還溫著的槳。",s:[{t:"kill",m:9,c:3},{t:"talk",o:"n",d:"聽見了嗎？這次換我被數進去了。"}]},
 {i:"q3",n:"作夢的書",l:"三個孩子",v:"b",lv:1,g:30,d:"書庫裡有兩座書架在說同一個故事，卻各說一半。你替我去聽完整，好不好？",e:"所以他們原本是朋友啊。難怪我每次織到這裡，線都會斷。",s:[{t:"find",o:"v",d:"你記下第一座書架的話：共主死於無人敢對他說實話。"},{t:"find",o:"w",d:"你記下第二座書架的話：三個孩子各撿走一片天冠，他們原本是朋友。"},{t:"ask",o:"u",d:"館長沒有臉，卻像在看你。「撿走天冠的孩子，一共有幾個？」",a:"3|三|三個|3個"}]},
 {i:"q4",n:"缺了一頁",l:"三個孩子",v:"u",r:"q3",lv:2,g:50,d:"第三座書架是空的，因為第三個孩子還活著。我需要三張獸皮來裝訂那一頁，等那個人自己來寫。",e:"館長把空白的一頁夾進書裡，遞給你一支筆。「也許就是你。」",s:[{t:"give",o:"u",m:"hide",c:3,d:"很好。空白，是最誠實的紙。"}]}]}]};
