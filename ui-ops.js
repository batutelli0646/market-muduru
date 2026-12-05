'use strict';
/* Platform, Tedarik, Pazarlama sekmeleri */
function rPlatform(){
  const open=S.branches.filter(b=>b.build<=0);
  const onl=open.reduce((a,b)=>a+b.day.onl,0);
  return `<h2>Platform</h2><div class="sub" style="margin:-4px 0 8px">Sipariş platformlarına şube bazında katılın. Her şubede kurye gerekir; bir kurye saatte yaklaşık 3 sipariş taşır. Komisyon her siparişten kesilir, ödeme 7 günde gelir.</div>
  <div class="grid g2" style="margin-bottom:10px">${kpi('Bugünkü online sipariş',fmt(onl))}${kpi('Kurye filosu yatırımı',S.inv.kurye?'Var (−%20 komisyon)':'Yok')}</div>
  ${PLAT.map(p=>{const lk=level()<p.pr+1;return `<div class="card${lk?' lock':''}"><div class="row sb"><b>${p.n}</b>${lk?chip('🔒 Seviye '+(p.pr+1),'bad'):chip('Komisyon '+pct(p.com*(S.inv.kurye?.8:1),0),'')}</div><div class="sub">${p.d}</div>
   ${lk?'':open.length?`<div style="margin-top:6px">${open.map(b=>`<div class="qrow"><span>${esc(b.name)} <span class="sub">· kurye ${b.staff.kurye}</span></span><button class="chip${b.plat[p.id]?' on':''}" data-a="plat" data-b="${b.id}" data-p="${p.id}">${b.plat[p.id]?'Açık':'Kapalı'}</button></div>`).join('')}</div>`:'<div class="sub" style="margin-top:6px">Açık şubeniz yok.</div>'}</div>`}).join('')}`;
}
ACT.plat=el=>{const b=branchById(+el.dataset.b);res(togglePlat(b,el.dataset.p))};
function rSupply(){
  const open=S.branches.filter(b=>b.build<=0);
  const due=S.pay.slice().sort((a,b)=>a[0]-b[0]);
  const inb=[];for(const b of S.branches)for(const o of b.inb)inb.push([o.day,b.name,o.cost+o.vat]);
  inb.sort((a,b)=>a[0]-b[0]);
  return `<h2>Tedarik</h2><div class="grid g2" style="margin-bottom:10px">${kpi('Stok değeri',TLK(stockValue()))}${kpi('Tedarikçi borcu',TLK(payTotal()))}</div>
  ${SUP.map(s=>{const lk=level()<s.pr+1;const n=open.filter(b=>b.sup==s.id).length;return `<div class="card${lk?' lock':''}"><div class="row sb"><b>${s.n}</b>${lk?chip('🔒 Seviye '+(s.pr+1),'bad'):chip(n+' şube','')}</div><div class="sub">${s.d}</div>
   ${lst([['Maliyet çarpanı','×'+s.cost.toFixed(2).replace('.',',')],['Kalite',Math.round(s.q*100)+'/100'],['Teslim süresi',s.lead?s.lead+' gün':'Aynı gece'],['Ödeme vadesi',s.vade?s.vade+' gün':'Peşin']])}
   ${lk?'':`<div style="margin-top:6px"><button class="btn sm" data-a="supall" data-s="${s.id}">Tüm şubelerde kullan</button></div>`}</div>`}).join('')}
  <div class="card"><h3>Stok gün sayısı (tüm şubeler)</h3><div class="row sb"><span class="sub">Her gece, ürünler bu kadar günlük satışı karşılayacak şekilde sipariş edilir.</span>${stepper('coverall','±1 gün')}</div></div>
  <div class="card"><h3>Ödeme takvimi</h3>${due.length?due.slice(0,10).map(p=>`<div class="qrow"><span>${(()=>{const d=dateInfo(p[0]);return d.d+' '+MONN[d.m]})()}</span><b>${TL(p[1])}</b></div>`).join(''):'<div class="sub">Bekleyen tedarikçi ödemesi yok.</div>'}</div>
  <div class="card"><h3>Yoldaki teslimatlar</h3>${inb.length?inb.slice(0,10).map(x=>`<div class="qrow"><span>${esc(x[1])}</span><span>${(()=>{const d=dateInfo(x[0]);return d.d+' '+MONN[d.m]})()} · ${TLK(x[2])}</span></div>`).join(''):'<div class="sub">Yolda sipariş yok.</div>'}</div>`;
}
ACT.supall=el=>{if(res(chainSup(el.dataset.s),'Tedarikçi güncellendi.')){}};
ACT.coverall=el=>{const d=+el.dataset.d;for(const b of S.branches)b.cover=clamp(b.cover+d,1,10);toast('Stok gün sayısı güncellendi.');render()};
function rMarketing(){
  const eff=S.aw*.41;
  return `<h2>Pazarlama</h2>
  <div class="card"><div class="row sb"><h3>Marka bilinirliği</h3><b style="color:var(--gold)">%${num(S.aw,1)}</b></div>${bar(S.aw,100)}
  <div class="sub" style="margin-top:6px">Bilinirlik tüm şubelerde müşteri sayısını %${num(eff,1)} artırıyor. Zamanla yavaşça azalır; kampanyalar yeniler.</div></div>
  ${MKT.map(M=>{const lk=level()<M.pr+1;const act=S.mkt.find(x=>x.id==M.id);return `<div class="card${lk?' lock':''}"><div class="row sb"><b>${M.n}</b>${lk?chip('🔒 Seviye '+(M.pr+1),'bad'):act?chip('Sürüyor · '+act.left+' gün','ok'):chip(TL(mktCost(M)),'')}</div>
  <div class="sub">${M.d} ${M.aw?'· '+M.days+' günde +'+num(M.aw*(1+S.dept.pazarlama*.06),1)+' puan bilinirlik':'· '+M.days+' gün boyunca memnuniyet +4, müşteri +%4'}</div>
  ${lk||act?'':`<div style="margin-top:6px"><button class="btn sm" data-a="mkt" data-m="${M.id}">Başlat</button></div>`}</div>`}).join('')}
  <div class="card"><h3>İpucu</h3><div class="sub">Tek bir mahalleyi hedeflemek için şube detayında "Dükkân ve POS" sekmesindeki mahalle reklamlarını kullanın.</div></div>`;
}
ACT.mkt=el=>{res(buyMkt(el.dataset.m),'Kampanya başladı.')};
