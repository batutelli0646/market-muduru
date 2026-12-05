'use strict';
/* Yatırımlar: Özet, Döviz ve Altın, Borsa, Kripto, Hisseler, Franchise, Diğer işler */
function rInvest(){
  const subs=[['oz','Özet','📊','','gold'],['fx','Döviz ve Altın','💱','','green'],['bist','Borsa','📈','','blue'],['kr','Kripto','₿','','orange'],['hs','Hisseler','🏛️','','purple'],['fr','Franchise','🤝','','teal'],['dg','Diğer işler','🏗️','','pink']];
  return `<h2>Yatırımlar</h2>`+split('inv',subs,'oz',c=>c=='oz'?invSum():c=='fr'?invFr():c=='dg'?invOther():invMarket(c));
}
const asPnl=a=>{const m=S.x.mkt,v=m.hold[a.id]*m.p[a.id];return [v,v-m.cost[a.id]]};
function invSum(){
  const v=xPortfolio(),cb=xCostBasis(),pl=v-cb;
  const parts=[['Döviz/altın','fx',COL.green],['Borsa','bist',COL.blue],['Kripto','kr',COL.orange],['Hisse','hs',COL.purple]].map(g=>[g[0],ASSETS.filter(a=>a.g==g[1]).reduce((t,a)=>t+asPnl(a)[0],0),g[2]]);
  const held=ASSETS.filter(a=>S.x.mkt.hold[a.id]>0);
  return `<div class="grid g3" style="margin-bottom:10px">${stat('💼','gold','Portföy',TLK(v))}${stat('🧮','blue','Maliyet',TLK(cb))}${stat(pl>=0?'📈':'📉',pl>=0?'green':'red','Kâr/zarar',(pl>=0?'+':'')+TLK(pl),'',pl>=0?'up':'dn')}</div>
  <div class="card">${head('🥧','gold','Dağılım')}${v>0?donut(parts,{c:TLK(v),s:'portföy'}):'<div class="sub">Henüz yatırım yapmadınız. Kasadaki nakit enflasyon karşısında erir; piyasa sekmelerinden varlık alabilirsiniz.</div>'}</div>
  <div class="card">${head('📋','teal','Pozisyonlar')}${held.length?held.map(a=>{const [pv,pp]=asPnl(a);return `<div class="qrow"><span>${a.ic} ${a.n}</span><span>${TLK(pv)} <span class="${pp>=0?'pos':'neg'}">${pp>=0?'+':''}${TLK(pp)}</span></span></div>`}).join(''):'<div class="sub">Açık pozisyon yok.</div>'}</div>
  <div class="card"><div class="sub">İşlem komisyonu %0,2. Fiyatlar günlük hareket eder; ani şoklar olabilir. Piyasa kazançları kurumlar vergisi hesabına dahil edilmez (basitleştirilmiş model).</div></div>`;
}
const MLOCK={fx:0,bist:1,kr:3,hs:2};
function invMarket(g){
  const list=ASSETS.filter(a=>a.g==g),need=MLOCK[g];
  if(level()<need+1)return lockedCard('🔒','Seviye '+(need+1)+' gerekir','Bu piyasa prestij seviyesi yükseldikçe açılır.');
  const cur=list.find(a=>a.id==S.sel['as_'+g])||list[0];
  return list.map(a=>{const d1=xChg(a.id,1),d30=xChg(a.id,30),on=a.id==cur.id,m=S.x.mkt;
   return `<div class="card${on?' hl':''}" data-a="asel" data-g="${g}" data-id="${a.id}" style="cursor:pointer">${head(a.ic,'gold',a.n,a.s,`<div style="text-align:right"><b>${TL(m.p[a.id])}</b><div class="${d1>=0?'pos':'neg'}" style="font-size:12px">${pctS(d1)} · 30g ${pctS(d30)}</div></div>`)}${spark(m.h[a.id].slice(-40).map(c=>c[3]),d30>=0?COL.green:COL.red)}</div>`}).join('')+
  (()=>{const m=S.x.mkt,u=m.hold[cur.id],v=u*m.p[cur.id];return `<div class="card">${head(cur.ic,'gold',cur.n+' · işlem',u>0?'Pozisyon: '+num(u,4)+' birim · '+TL(v):'Pozisyon yok')}${candles(m.h[cur.id])}
   <div class="sub" style="margin-top:6px">Al</div>${amtChips('mbuy',cur.id,[5000,25000,100000,500000,2000000])}
   <div class="sub">Sat</div><div class="amts">${[.25,.5,1].map(f=>`<button class="chip" data-a="msell" data-k="${cur.id}" data-v="${f}" ${u>0?'':'disabled'}>%${f*100}</button>`).join('')}</div></div>`})();
}
function invFr(){
  const x=xEnsure(),lk=level()<5;
  if(lk)return lockedCard('🤝','Franchise','Bayilik sistemi Seviye 5 ile açılır.');
  return `<div class="grid g2" style="margin-bottom:10px">${stat('🤝','teal','Bayi sayısı',x.fr+' / 25')}${stat('💰','green','Son aylık gelir',TLK(x.frInc||0))}</div>
  <div class="card">${head('📣','teal','Yeni bayi','Peşin devir bedeli '+TLK(frCost())+', aylık ortalama '+TLK(95000*S.infl)+' royalty. Bayiler markanın bilinirliğine ve talebe katkı yapar.')}<button class="btn sm" data-a="frsell" ${x.fr>=25?'disabled':''}>Bayilik ver</button></div>`;
}
function invOther(){
  return INV.map(I=>{const lk=level()<I.pr+1,has=S.inv[I.id];return `<div class="card${lk?' lock':''}">${head('🏗️',lk?'gray':'pink',I.n,I.d,has?chip('✔ Yapıldı','ok'):lk?chip('🔒 Seviye '+(I.pr+1),'bad'):chip(TLK(invCost(I))))}${has||lk?'':`<button class="btn sm" data-a="inv" data-v="${I.id}">Satın al</button>`}</div>`}).join('');
}
ACT.asel=el=>{S.sel['as_'+el.dataset.g]=el.dataset.id;render()};
ACT.mbuy=el=>ask('Satın al',aOf(el.dataset.k).n+' için '+TL(+el.dataset.v)+' harcanacak.','Al',()=>res(mBuy(el.dataset.k,+el.dataset.v),'İşlem tamamlandı.'));
ACT.msell=el=>res(mSell(el.dataset.k,+el.dataset.v),'Satış yapıldı.');
ACT.frsell=()=>res(sellFranchise(),'Yeni bayi anlaşması imzalandı.');
