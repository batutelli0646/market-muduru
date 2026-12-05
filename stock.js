'use strict';
/* Stok: marka payları, depo + raf, reyon alanı, son kullanma tarihi (SKT) partileri, adet indirimi, marka anlaşmaları */
const VOLC={Fırın:1,Süt:1,Kahvaltılık:.8,'Temel gıda':1,İçecek:1.4,Atıştırmalık:.7,Et:.8,Manav:1.2,Temizlik:1.5,'Hazır gıda':.8,Bebek:1.3,'Evcil hayvan':1.6,Organik:1};
const vol=i=>VOLC[MENU[i][2]]||1;
const isPer=i=>MENU[i][8]>0;
const shelfLife=i=>{const w=MENU[i][8];return w>0?clamp(Math.round(.22/w),2,30):0};
const DLV=[{n:'Standart depo',k:1,c:0},{n:'Genişletilmiş depo',k:1.5,c:.2},{n:'Büyük depo',k:2.2,c:.45},{n:'Lojistik depo',k:3.2,c:.8}];
const shelfCap=b=>b.m2*14*(1+.12*b.lvl);
const depoCap=b=>b.m2*25*DLV[b.dl||0].k;
const lots=(b,i)=>b.lt[i]||(b.lt[i]=[]);
/* ---- Marka payları (100 müşteri başına adet), önbellekli ---- */
const SHC=new WeakMap();
function shares(b){
  let o=SHC.get(b);const key=b.on.join('');
  if(o&&o.k==key)return o.s;
  const s=new Array(MENU.length).fill(0),inc=b.dp.rf.inc;
  for(let g=0;g<NB;g++){
    const vs=GV[g].filter(i=>isOn(b,i));if(!vs.length)continue;
    const wt=vs.map(i=>{const t=MENU[i][10];return TIERF.w[t]*(t==0?Math.pow(inc,-1.5):t==2?Math.pow(inc,2.5):1)});
    const W=wt.reduce((a,v)=>a+v,0),boost=Math.min(1.1,1+.04*(vs.length-1)),G=MENU[g][6]*(g>=BASEN?Math.pow(inc,2.5):1);
    let gf=0;vs.forEach((i,k)=>gf+=wt[k]/W*TIERF.fq[MENU[i][10]]);
    vs.forEach((i,k)=>s[i]=G*boost*gf*wt[k]/W);
  }
  SHC.set(b,{k:key,s});return s;
}
const itemW=(b,i)=>shares(b)[i];
/* ---- Depo ve raf doluluk ---- */
function shelfUsed(b){let t=0;for(let i=0;i<MENU.length;i++)t+=b.st[i]*vol(i);return t}
function depoUsed(b){let t=0;for(let i=0;i<MENU.length;i++)t+=b.dpo[i]*vol(i);return t}
function inboundVol(b){let t=0;for(const o of b.inb)for(const k in o.items)t+=o.items[k]*vol(+k);return t}
const totStock=(b,i)=>b.st[i]+b.dpo[i];
/* ---- Reyon alanı: kategori başına raf hacmi ve ürün başına raf hedefi ---- */
function areaShare(b){
  const act={};for(let i=0;i<MENU.length;i++)if(isOn(b,i))act[MENU[i][2]]=(b.ar[MENU[i][2]]||1);
  const W=Object.values(act).reduce((a,v)=>a+v,0)||1,r={};for(const c in act)r[c]=act[c]/W;return r;
}
function shelfTargets(b){
  const sh=areaShare(b),cap=shelfCap(b),dem={};
  for(let i=0;i<MENU.length;i++)if(isOn(b,i)){const c=MENU[i][2];dem[c]=(dem[c]||0)+Math.max(.5,b.avg[i])*vol(i)}
  const t=new Array(MENU.length).fill(0);
  for(let i=0;i<MENU.length;i++)if(isOn(b,i)){const c=MENU[i][2],a=Math.max(.5,b.avg[i]);
    t[i]=Math.min(a*b.shd,cap*sh[c]*(a*vol(i)/dem[c])/vol(i))}
  return t;
}
/* ---- Parti işlemleri (yalnız çabuk bozulan ürünler) ---- */
function addDepo(b,i,q,c){
  const old=totStock(b,i);b.ac[i]=(old*b.ac[i]+q*c)/Math.max(1e-9,old+q);b.dpo[i]+=q;
  if(isPer(i)){let sl=shelfLife(i)*(xCold()?1.5:1)/shelfOf(b).w;if(b.staff.depo<reqDepo(b))sl-=1;lots(b,i).push([S.t+Math.max(1,Math.round(sl)),0,q])}
}
function moveLots(b,i,q){ // depo → raf
  if(!isPer(i))return;let r=q;for(const l of lots(b,i)){if(r<=0)break;const t=Math.min(l[2],r);l[1]+=t;l[2]-=t;r-=t}
}
function sellLots(b,i,q){ // raf'tan en eski parti önce
  if(!isPer(i))return;let r=q;for(const l of lots(b,i)){if(r<=0)break;const t=Math.min(l[1],r);l[1]-=t;r-=t}
  b.lt[i]=lots(b,i).filter(l=>l[1]+l[2]>1e-6);
}
function nearExp(b,i){let t=0;for(const l of lots(b,i))if(l[0]-S.t<=1)t+=l[1];return t}
function expireDay(b){
  let w=0,cnt=0;
  for(const k in b.lt){const i=+k,keep=[];for(const l of b.lt[k]){if(l[0]<=S.t){const q=l[1]+l[2];b.st[i]-=l[1];b.dpo[i]-=l[2];w+=q*b.ac[i];cnt+=q}else keep.push(l)}b.lt[k]=keep}
  b.day.exp=cnt;return w;
}
function clearItem(b,i){const v=totStock(b,i)*b.ac[i]*.5;b.st[i]=0;b.dpo[i]=0;delete b.lt[i];return v}
/* ---- Depodan rafa otomatik dizme (her açık saat) ---- */
function restock(b){
  if(b.sttD!==S.t){b.stt=shelfTargets(b);b.sttD=S.t}
  let rc=Math.max(1,b.staff.reyon+.5*b.staff.depo)*160;const n=MENU.length,o=(S.h*13)%n;
  for(let k=0;k<n&&rc>0;k++){const i=(k+o)%n;
    if(!isOn(b,i)||b.dpo[i]<=0)continue;
    const need=Math.floor(b.stt[i]-b.st[i]);if(need<=0)continue;
    const t=Math.min(need,Math.floor(b.dpo[i]),rc);if(t<=0)continue;
    b.st[i]+=t;b.dpo[i]-=t;rc-=t;moveLots(b,i,t);
  }
}
function fillShelf(b){b.stt=shelfTargets(b);b.sttD=S.t;for(let i=0;i<MENU.length;i++){if(!isOn(b,i))continue;const t=Math.min(Math.floor(b.stt[i]-b.st[i]),Math.floor(b.dpo[i]));if(t>0){b.st[i]+=t;b.dpo[i]-=t;moveLots(b,i,t)}}}
/* ---- Adet indirimi ve marka anlaşmaları ---- */
const qdisc=q=>q>=600?.95:q>=250?.97:q>=80?.985:1;
const BCT=[{mo:3,d:.03,k:.5},{mo:6,d:.05,k:.7},{mo:12,d:.08,k:.85}];
function bcDisc(i){const c=S.x&&S.x.bc[MENU[i][9]];return c?1-c.d:1}
function groupAvg(g){let t=0;for(const b of S.branches)if(b.build<=0)for(const i of GV[g])if(isOn(b,i))t+=b.avg[i];return t}
function signBc(g,k){
  const x=xEnsure(),T=BCT[k];if(x.bc[g])return 'Bu ürün için zaten anlaşma var.';
  if(level()<2&&k>0)return 'Uzun anlaşmalar Seviye 2 gerektirir.';
  const a=groupAvg(g);if(a<=0)return 'Önce bu ürün bir şubede satışta olmalı.';
  x.bc[g]={d:T.d,left:T.mo,need:Math.round(a*30*T.k),got:0};return null;
}
function bcBuy(i,q){const c=S.x.bc[MENU[i][9]];if(c)c.got+=q}
function bcMonth(m){
  const x=xEnsure();for(const g in x.bc){const c=x.bc[g];
    const sh=Math.max(0,c.need-c.got);if(sh>0){const pen=sh*MENU[g][3]/(1+MENU[g][5])*MENU[g][4]*.3*S.infl;S.cash-=pen;m.other+=pen;addNews(MENU[g][1]+' anlaşmasında taahhüt eksik: ceza '+TL(pen)+'.','b')}
    c.got=0;if(--c.left<=0){delete x.bc[g];addNews(MENU[g][1]+' marka anlaşması sona erdi.','i')}}
}
function upgDepo(b){
  const n=(b.dl||0)+1;if(n>=DLV.length)return 'Depo en üst seviyede.';
  const f=Math.round(b.fit*DLV[n].c/1000)*1000;if(S.cash<f)return 'Yetersiz nakit: '+TL(f);
  S.cash-=f;S.mon.other+=f;b.dl=n;return null;
}
