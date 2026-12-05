'use strict';
/* Tedarik: Tedarikçiler, Filo ve Dağıtım, Depo, Sözleşmeler, Menşei, Dağıtım ağı, Yurt dışı lojistik */
const fdate=t=>{const d=dateInfo(t);return d.d+' '+MONN[d.m].slice(0,3)};
function rSupply(){
  const x=xEnsure(),open=S.branches.filter(b=>b.build<=0);
  const subs=[['ted','Tedarikçiler','🏭','','blue'],['filo','Filo ve Dağıtım','🚚','','orange'],['depo','Depo','🏬','','purple'],['soz','Sözleşmeler','📝','','green'],['mense','Menşei','🌾','','gold'],['dag','Dağıtım ağı','🗺️','','teal'],['yd','Yurt dışı lojistik','🌍',1]];
  return `<h2>Tedarik</h2><div class="grid g3" style="margin-bottom:10px">${stat('📦','blue','Stok değeri',TLK(stockValue()))}${stat('🧾','red','Tedarikçi borcu',TLK(payTotal()))}${stat('🚚','orange','Yoldaki sipariş',String(open.reduce((a,b)=>a+b.inb.length,0)))}</div>`+
  split('sup',subs,'ted',c=>({ted:supTed,filo:supFilo,depo:supDepo,soz:supSoz,mense:supMense,dag:supDag,yd:supYd}[c])(open,x));
}
function supTed(open){
  const due=S.pay.slice().sort((a,b)=>a[0]-b[0]);
  const inb=[];for(const b of S.branches)for(const o of b.inb)inb.push([o.day,b.name,o.cost+o.vat]);inb.sort((a,b)=>a[0]-b[0]);
  return SUP.map(s=>{const lk=level()<s.pr+1;const n=open.filter(b=>b.sup==s.id).length;return `<div class="card${lk?' lock':''}">${head('🏭',lk?'gray':'blue',s.n,s.d,lk?chip('🔒 Seviye '+(s.pr+1),'bad'):chip(n+' şube'))}
   <div class="rg"><div><small>Maliyet</small><b>×${s.cost.toFixed(2).replace('.',',')}</b></div><div><small>Kalite</small><b>${Math.round(s.q*100)}/100</b></div><div><small>Teslim</small><b>${s.lead?s.lead+' gün':'Aynı gece'}</b></div><div><small>Vade</small><b>${s.vade?s.vade+' gün':'Peşin'}</b></div></div>
   ${lk?'':`<div style="margin-top:8px"><button class="btn sm" data-a="supall" data-s="${s.id}">Tüm şubelerde kullan</button></div>`}</div>`}).join('')+
  `<div class="card">${head('📅','gold','Stok gün sayısı','Gece siparişi bu kadar günlük satışı karşılar',stepper('coverall','±1'))}</div>
  <div class="card">${head('💳','red','Ödeme takvimi')}${due.length?due.slice(0,8).map(p=>`<div class="qrow"><span>${fdate(p[0])}</span><b>${TL(p[1])}</b></div>`).join(''):'<div class="sub">Bekleyen ödeme yok.</div>'}</div>
  <div class="card">${head('🚛','orange','Yoldaki teslimatlar')}${inb.length?inb.slice(0,8).map(q=>`<div class="qrow"><span>${esc(q[1])}</span><span>${fdate(q[0])} · ${TLK(q[2])}</span></div>`).join(''):'<div class="sub">Yolda sipariş yok.</div>'}</div>`;
}
function supFilo(open,x){
  const cov=fleetCover(),op=open.length;
  const frt=Math.round(((op-Math.min(op,cov))*4200+Math.min(op,cov)*1300)*S.infl);
  let up=0;for(const f of FLEET)up+=x.fl[f.id]*f.up*S.infl;
  return `<div class="hero"><small class="sub">Aylık dağıtım gideri</small><b class="big">${TL(frt+up)}</b><div class="sub">Filo kapsaması ${Math.min(op,cov)}/${op} şube · taşeron navlun ${TL(frt)} + araç gideri ${TL(up)}</div>${bar(Math.min(op,cov),Math.max(1,op),'g')}</div>
  <div class="card"><div class="sub">Kendi araç filonuz taşeron navlunundan ucuzdur (şube başı ₺1.300 yerine ₺4.200), mal maliyetini %0,8'e kadar düşürür ve gecikme riskini azaltır.</div></div>`+
  FLEET.map(f=>{const lk=level()<f.pr+1;return `<div class="card${lk?' lock':''}">${head(f.ic,'orange',f.n,f.cap+' şubeye hizmet · aylık gider '+TLK(f.up*S.infl),lk?chip('🔒 Seviye '+(f.pr+1),'bad'):'<b>'+x.fl[f.id]+' adet</b>')}
   ${lk?'':`<div class="row"><button class="btn sm" data-a="bfleet" data-f="${f.id}">Satın al · ${TLK(fleetCost(f))}</button><button class="btn alt sm" data-a="sfleet" data-f="${f.id}" ${x.fl[f.id]?'':'disabled'}>Sat (%60)</button></div>`}</div>`}).join('');
}
function supDepo(open,x){
  const d=DEPOT[x.dp],nx=DEPOT[x.dp+1];
  return `<div class="card hl">${head('🏬','purple',d.n,x.dp?'Mal maliyeti −%'+num(d.disc*100,1)+' · aylık gider '+TLK(d.up*S.infl):'Şubeler doğrudan tedarikçiden sipariş alır.')}
   ${nx?`<div class="sub">Sonraki: <b>${nx.n}</b> — maliyet −%${num(nx.disc*100,1)}, gecikme riski azalır.</div><div style="margin-top:8px"><button class="btn sm" data-a="bdepot" ${level()<nx.pr+1?'disabled':''}>Yükselt · ${TLK(depotCost(x.dp+1))}${level()<nx.pr+1?' (Sv.'+(nx.pr+1)+')':''}</button></div>`:'<div class="chip ok">En üst seviye</div>'}</div>
  <div class="card">${head('❄️','teal','Soğuk zincir','Taze ürün zayiatı yarıya iner · aylık '+TLK(COLD.up*S.infl),x.cold?chip('✔ Var','ok'):reqChip(COLD.pr))}
   ${x.cold||level()<COLD.pr+1?'':`<button class="btn sm" data-a="bcold">Kur · ${TLK(COLD.cost*S.infl)}</button>`}</div>
  <div class="card">${head('📊','gold','Seviyeler')}${DEPOT.slice(1).map((q,i)=>`<div class="qrow"><span>${q.n}</span><span class="${x.dp>i?'pos':'sub'}">${x.dp>i?'✔ ':''}−%${num(q.disc*100,1)} maliyet · Sv.${q.pr+1}</span></div>`).join('')}</div>`;
}
function supSoz(open,x){
  const ch=x.cih.length?x.cih:[1];const avg=CATS.reduce((a,c)=>a+x.ci[c],0)/CATS.length;
  return `<div class="card">${head('📈','green','Hammadde endeksi','Tüm kategorilerin ortalaması (1,00 = başlangıç)','<b style="color:var(--gold)">'+num(avg,3)+'</b>')}${spark(ch.concat([avg]),COL.gold,50)}
   <div class="sub">Endeks yükselirse alış maliyetleriniz artar. Sabit fiyatlı sözleşme, süre boyunca fiyatı kilitler; endeks düşerse zararına olabilir.</div></div>`+
  CATS.map(c=>{const k=x.con.find(q=>q.cat==c),v=x.ci[c];return `<div class="card">${head('🧺','green',c,k?'Sözleşme: ×'+num(k.f,3)+' · '+Math.ceil(k.left/30)+' ay kaldı':'Piyasa: ×'+num(v,3),k?chip('Sabit','ok'):'')}
   ${k?`<button class="btn bad sm" data-a="ccon" data-c="${c}">Cayma (${TLK(180000*S.infl)})</button>`:`<div class="row wr">${[3,6,12].map(m=>`<button class="btn alt sm" data-a="scon" data-c="${c}" data-m="${m}" ${level()<2?'disabled':''}>${m} ay · ×${num(conOffer(c,m),3)}</button>`).join('')}</div>`}</div>`}).join('');
}
function supMense(open,x){
  return ORIGINS.map(o=>{const lk=level()<(o.pr||0)+1,on=x.org==o.id;return `<div class="card${on?' hl':''}${lk?' lock':''}">${head(o.id=='ciftci'?'🌾':o.id=='ithal'?'🚢':'🏞️','gold',o.n,o.d,on?chip('✔ Seçili','ok'):lk?chip('🔒 Seviye '+((o.pr||0)+1),'bad'):'')}
   <div class="rg"><div><small>Maliyet</small><b>×${num(o.cost,2)}</b></div><div><small>Memnuniyet</small><b>${o.q>=0?'+':''}${num(o.q,1)}</b></div></div>${on||lk?'':`<div style="margin-top:8px"><button class="btn sm" data-a="org" data-o="${o.id}">Seç</button></div>`}</div>`}).join('');
}
function supDag(open,x){
  const cnt=REGN.map((n,r)=>open.filter(b=>REG[b.pi]==r).length);
  const cols=['#2a303c','#3d7f8a','#3fbfc4'];
  let svg=`<svg viewBox="${CVB}">`;GEO.P.forEach((p,i)=>{svg+=`<path d="${p[4]}" fill="${cols[x.dc[REG[i]]||0]}" style="stroke:#0a0c10;stroke-width:.5"/>`});
  svg+='</svg>';
  return `<div class="mapbox">${svg}</div><div class="legend"><span><i style="background:#2a303c"></i>Merkez yok</span><span><i style="background:#3d7f8a"></i>Dağıtım merkezi</span><span><i style="background:#3fbfc4"></i>Bölge lojistik üssü</span></div>`+
  REGN.map((n,r)=>{const l=x.dc[r]||0;return `<div class="card">${head('📍','teal',n+' bölgesi',cnt[r]+' şube · '+(l?['','Dağıtım merkezi','Lojistik üssü'][l]+' (maliyet −%'+num(l*.6,1)+', talep +%'+l+')':'Merkez yok'),l>=2?chip('✔','ok'):`<button class="btn sm" data-a="bdc" data-r="${r}">${l?'Yükselt':'Kur'} · ${TLK(dcCost(r))}</button>`)}</div>`}).join('')+
  `<div class="sub">Dağıtım merkezi için depo (Sv.3) gerekir. Aylık işletme 45 bin ₺/seviye.</div>`;
}
function supYd(){return lockedCard('🌍','Yurt dışı lojistik','Yurt dışı şubeler ve ithalat hatları ülke genişlemesiyle açılacak. Şimdilik kilitli.')}
ACT.supall=el=>{if(res(chainSup(el.dataset.s),'Tedarikçi güncellendi.')){}};
ACT.coverall=el=>{const d=+el.dataset.d;for(const b of S.branches)b.cover=clamp(b.cover+d,1,10);toast('Stok gün sayısı güncellendi.');render()};
ACT.bfleet=el=>res(buyFleet(el.dataset.f),'Araç alındı.');
ACT.sfleet=el=>res(sellFleet(el.dataset.f),'Araç satıldı.');
ACT.bdepot=()=>ask('Depo yatırımı','Depo seviyesi yükseltilecek.','Onayla',()=>res(buyDepot(),'Depo hizmette.'));
ACT.bcold=()=>res(buyCold(),'Soğuk zincir kuruldu.');
ACT.scon=el=>ask('Sabit fiyat sözleşmesi',el.dataset.c+' için '+el.dataset.m+' ay boyunca ×'+num(conOffer(el.dataset.c,+el.dataset.m),3)+' fiyat kilitlenecek.','İmzala',()=>res(signCon(el.dataset.c,+el.dataset.m),'Sözleşme imzalandı.'));
ACT.ccon=el=>ask('Sözleşmeden cayma',TLK(180000*S.infl)+' cayma bedeli ödenecek.','Cay',()=>res(cancelCon(el.dataset.c),'Sözleşme feshedildi.'));
ACT.org=el=>res(setOrigin(el.dataset.o),'Menşei güncellendi.');
ACT.bdc=el=>res(buyDC(+el.dataset.r),'Dağıtım merkezi hazır.');
