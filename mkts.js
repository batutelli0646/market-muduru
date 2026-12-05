'use strict';
/* Finansal piyasalar: döviz, altın, borsa endeksi, kripto ve kurgusal hisseler */
const ASSETS=[
 {id:'usd',n:'Dolar',s:'USD/TRY',g:'fx',p:36,v:.005,d:.0007,ic:'💵'},
 {id:'eur',n:'Euro',s:'EUR/TRY',g:'fx',p:39,v:.0055,d:.0007,ic:'💶'},
 {id:'gold',n:'Gram altın',s:'XAU/TRY',g:'fx',p:3100,v:.009,d:.0009,ic:'🥇'},
 {id:'bist',n:'BIST 100 fonu',s:'BIST100',g:'bist',p:10200,v:.013,d:.0011,ic:'📈'},
 {id:'btc',n:'Bitcoin',s:'BTC/TRY',g:'kr',p:3400000,v:.03,d:.0008,ic:'₿'},
 {id:'eth',n:'Ethereum',s:'ETH/TRY',g:'kr',p:130000,v:.034,d:.0008,ic:'⟠'},
 {id:'h1',n:'Anadolu Enerji A.Ş.',s:'ANEN',g:'hs',p:84,v:.016,d:.001,ic:'⚡'},
 {id:'h2',n:'Boğaz Bankası',s:'BOGB',g:'hs',p:42,v:.018,d:.0011,ic:'🏦'},
 {id:'h3',n:'Kervan Lojistik',s:'KRVN',g:'hs',p:156,v:.017,d:.0009,ic:'🚛'},
 {id:'h4',n:'Zeytin Gıda',s:'ZYTN',g:'hs',p:23,v:.02,d:.001,ic:'🫒'},
 {id:'h5',n:'Marmara Çimento',s:'MRMC',g:'hs',p:68,v:.015,d:.0008,ic:'🏗️'},
 {id:'h6',n:'Ege Teknoloji',s:'EGTK',g:'hs',p:312,v:.024,d:.0012,ic:'💻'}];
const MFEE=.002;
function xMarketInit(){
  const m=S.x.mkt;
  for(const a of ASSETS){m.p[a.id]=a.p;m.h[a.id]=[];m.hold[a.id]=0;m.cost[a.id]=0;
    // geçmiş: 60 günlük sahte geçmiş
    let p=a.p/Math.exp(a.d*60),arr=[];
    for(let i=0;i<60;i++){const o=p;p*=Math.exp(a.d+a.v*gauss());arr.push([o,Math.max(o,p)*(1+R()*a.v*.4),Math.min(o,p)*(1-R()*a.v*.4),p])}
    m.h[a.id]=arr;m.p[a.id]=p;
  }
}
function xMarketDay(){
  const m=S.x.mkt;
  const shock=R()<.01?(R()<.5?-1:1)*(.05+R()*.07):0;
  for(const a of ASSETS){
    if(m.p[a.id]==null){m.p[a.id]=a.p;m.h[a.id]=[];m.hold[a.id]=0;m.cost[a.id]=0}
    const o=m.p[a.id];
    let r=a.d+a.v*gauss()+(a.g=='fx'?0:shock*(a.g=='kr'?1.8:1));
    r+=(S.monthInfl||.02)/30*.3;
    const p=Math.max(a.p*.05,o*Math.exp(r));
    m.p[a.id]=p;const h=m.h[a.id];
    h.push([o,Math.max(o,p)*(1+R()*a.v*.3),Math.min(o,p)*(1-R()*a.v*.3),p]);if(h.length>120)h.shift();
  }
  if(shock&&Math.abs(shock)>.08)addNews('Piyasalarda sert hareket: '+(shock<0?'sert düşüş':'sert yükseliş')+'.',shock<0?'b':'g');
}
const aOf=id=>ASSETS.find(a=>a.id==id);
function xPrice(id){return S.x.mkt.p[id]}
function xChg(id,n){const h=S.x.mkt.h[id];const i=Math.max(0,h.length-1-(n||1));return h[h.length-1][3]/h[i][3]-1}
function xPortfolio(){if(!S||!S.x)return 0;let t=0;for(const a of ASSETS)t+=(S.x.mkt.hold[a.id]||0)*S.x.mkt.p[a.id];return t}
function xCostBasis(){let t=0;for(const a of ASSETS)t+=S.x.mkt.cost[a.id]||0;return t}
function mBuy(id,tl){
  const a=aOf(id),m=S.x.mkt;tl=Math.floor(tl);
  if(a.g=='kr'&&level()<4)return 'Kripto Seviye 4 gerektirir.';
  if(a.g=='hs'&&level()<3)return 'Hisse senetleri Seviye 3 gerektirir.';
  if(a.g=='bist'&&level()<2)return 'Borsa Seviye 2 gerektirir.';
  if(tl<1000)return 'En az ₺1.000 alınabilir.';if(S.cash<tl)return 'Kasa yetersiz.';
  const fee=tl*MFEE,u=(tl-fee)/m.p[id];
  S.cash-=tl;S.mon.other+=fee;m.hold[id]+=u;m.cost[id]+=tl-fee;return null;
}
function mSell(id,frac){
  const m=S.x.mkt,u=m.hold[id]*frac;if(u<=0)return 'Pozisyon yok.';
  const gross=u*m.p[id],fee=gross*MFEE,cb=m.cost[id]*frac;
  S.cash+=gross-fee;S.mon.other+=fee;
  // gerçekleşen kâr zarar aylık diğer gelirde değil, vergiye dahil edilmez (basit model)
  m.hold[id]-=u;m.cost[id]-=cb;
  if(m.hold[id]<1e-9){m.hold[id]=0;m.cost[id]=0}
  return null;
}
