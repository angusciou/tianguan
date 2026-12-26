// 龍窟：龍洞底下的迷宮，龍神住在最下層。迷宮每週一重新排列，同一週每個人看到的都一樣
const FLOORS=["cave","cave2","cave3","cave4"],THRONE="w:cave,0,-1"; // THRONE 是龍洞裡的舊寶座，往下的石階在那裡
const Maze=(()=>{
const BW=26,BH=30,P=6,NX=13,NY=15,GW=BW*3,GH=BH*3; // 三乘三塊地圖；每 6 格一間，通道寬 4 格、岩壁厚 2 格
const week=(t=Date.now())=>Math.floor(((t+288e5)/864e5+3)/7),has=z=>/^(w:)?cave[23]\b/.test(z),floor=z=>+/cave(\d)/.exec(z)[1];
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const memo=new Map();
// 多試幾種排法，挑一個從上樓梯走到下樓梯遠近剛好的
function make(f,wk=week()){const key=f+"@"+wk;if(memo.has(key))return memo.get(key);let m;for(let k=0;k<30;k++){m=lay(f,wk,wk*7919+f*104729+k*31337);if(m.far>=30&&m.far<=46)break}if(memo.size>8)memo.clear();memo.set(key,m);return m}
function lay(f,wk,sd){const R=rnd(sd),N=NX*NY,id=(i,j)=>j*NX+i,E=new Set(),ek=(a,b)=>a<b?a+"_"+b:b+"_"+a,open=(a,b)=>E.add(ek(a,b));
 const nb=a=>{const i=a%NX,j=a/NX|0,r=[];if(i)r.push(a-1);if(i<NX-1)r.push(a+1);if(j)r.push(a-NX);if(j<NY-1)r.push(a+NX);return r},way=a=>nb(a).filter(b=>E.has(ek(a,b)));
 // 先挖出一座走得通的迷宮，再打通一部分死路，才不會一直走回頭路
 const S=id(R()<.5?0:NX-1,0),seen=new Uint8Array(N),st=[S];seen[S]=1;while(st.length){const a=st.at(-1),l=nb(a).filter(b=>!seen[b]);if(!l.length){st.pop();continue}const b=l[R()*l.length|0];seen[b]=1;open(a,b);st.push(b)}
 for(let a=0;a<N;a++)if(a!==S&&way(a).length===1&&R()<.38){const l=nb(a).filter(b=>!E.has(ek(a,b))&&b!==S);if(l.length)open(a,l[R()*l.length|0])}
 // 幾間大房間：四格打通
 const big=[];for(let k=0;k<40&&big.length<5;k++){const i=1+(R()*(NX-3)|0),j=2+(R()*(NY-4)|0);if(big.some(([x,y])=>Math.abs(x-i)<3&&Math.abs(y-j)<3))continue;big.push([i,j]);open(id(i,j),id(i+1,j));open(id(i,j+1),id(i+1,j+1));open(id(i,j),id(i,j+1));open(id(i+1,j),id(i+1,j+1))}
 const D=new Int16Array(N).fill(-1),q=[S];D[S]=0;for(let k=0;k<q.length;k++)for(const b of way(q[k]))if(D[b]<0){D[b]=D[q[k]]+1;q.push(b)}
 const inBig=a=>big.some(([i,j])=>{const x=a%NX,y=a/NX|0;return x>=i&&x<=i+1&&y>=j&&y<=j+1}),end=q.filter(a=>!inBig(a)).sort((a,b)=>D[b]-D[a])[0];
 const g=new Uint8Array(GW*GH).fill(1),dig=(x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)g[y*GW+x]=0};
 for(let a=0;a<N;a++){const x=a%NX*P+1,y=(a/NX|0)*P+1;dig(x,y,4,4);for(const b of way(a))if(b===a+1)dig(x+4,y,2,4);else if(b===a+NX)dig(x,y+4,4,2)}for(const[i,j]of big)dig(i*P+5,j*P+5,2,2);
 const at=a=>[a%NX*P+2,(a/NX|0)*P+2],up=[at(S)[0],2],down=at(end);for(let d=-1;d<2;d++)g[GW+up[0]+d]=1;
 // 寶箱放在死路底，離樓梯遠一點，彼此也隔開
 const box=[];for(const a of q.filter(a=>a!==S&&a!==end&&way(a).length===1).sort((a,b)=>D[b]-D[a]).concat(q.slice().reverse())){if(box.length>=5)break;const p=at(a);if(a===S||a===end||D[a]<4||inBig(a)||[down,...box].some(b=>Math.hypot(b[0]-p[0],b[1]-p[1])<14))continue;box.push(p)}
 return{f,wk,g,up,down,box,far:D[end]}}
const org=z=>{const q=/,(-?\d),(-?\d)$/.exec(z);return[((q?+q[1]:0)+1)*BW,((q?+q[2]:0)+1)*BH]};
const zone=(f,X,Y)=>{const a=Math.floor(X/BW)-1,b=Math.floor(Y/BH)-1;return[a||b?`w:cave${f},${a},${b}`:"cave"+f,X-(a+1)*BW,Y-(b+1)*BH]};
return{BW,BH,GW,GH,week,has,floor,make,zone,
 // 這一塊地圖的格子、樓梯、寶箱
 part(z){const f=floor(z),m=make(f),[X,Y]=org(z),g=new Uint8Array(BW*BH);for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)g[y*BW+x]=m.g[(Y+y)*GW+X+x];const inn=([x,y])=>x>=X&&y>=Y&&x<X+BW&&y<Y+BH;return{f,g,X,Y,up:inn(m.up)?[m.up[0]-X,m.up[1]-Y]:null,down:inn(m.down)?[m.down[0]-X,m.down[1]-Y]:null,box:m.box.map((p,i)=>[i,p]).filter(q=>inn(q[1])).map(([i,p])=>({i,x:p[0]-X,y:p[1]-Y}))}},
 // 從 f 樓的某座樓梯出現時站的位置
 land(f,k){const m=make(f),[x,y]=m[k];return zone(f,x,y+2)}}})();
