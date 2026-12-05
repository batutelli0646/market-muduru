'use strict';
/* Prestij, Yatırımlar, Sıralama, Banka, Şirket, Online, Ayarlar, Ülkeler */
function unlocksAt(l){ // prestij seviyesi l (1 tabanlı) ile açılanlar
  const a=[],p=l-1;
  for(const k of BTK)if(BT[k].pr==p&&p>0)a.push('🏪 '+BT[k].n);
  for(const t of TIERS)if(TIERLOCK[t]==p&&p>0)a.push('📍 '+t+' semtler');
  for(const s of SUP)if(s.pr==p&&p>0)a.push('📦 '+s.n);
  for(const x of PLAT)if(x.pr==p&&p>0)a.push('🛵 '+x.n);
  for(const x of MKT)if(x.pr==p&&p>0)a.push('📣 '+x.n);
  for(const x of INV)if(x.pr==p&&p>0)a.push('🏗️ '+x.n);
  for(const x of LOANS)if(x.pr==p&&p>0)a.push('🏦 '+x.n);
  for(const x of COUNTRIES)if(x.pr==p&&p>0)a.push(x.fl+' '+x.n);
  if(l==2)a.push('👔 Şube müdürü');
  if(l==4)a.push('🌐 Online mağaza');
  if(l>=2&&l<=5)a.push('⬆ Şube yükseltme seviye '+l);
  if(l==1)a.push('🏪 Mahalle Marketi','📍 Normal/Düşük semtler','📦 Yerel Toptancı','🛵 Hızlı Sepet','📣 Broşür','📣 Sosyal medya');
  return a;
}
function rPrestige(){
  const lv=level(),nx=nextLvl();
  const perDay=S.branches.filter(b=>b.build<=0).reduce((a,b)=>a+.9*(b.sat/70)*(BT[b.type].m2>=1000?1.6:1),0)+S.aw/60;
  return `<h2>Prestij</h2>
  <div class="card hl"><div class="row sb"><h3 style="font-size:16px;margin:0">Seviye ${lv}</h3><b style="color:var(--gold)">${fmt(S.pts)} puan</b></div>
  ${nx?bar(S.pts-PLV[lv-1],nx-PLV[lv-1])+`<div class="sub" style="margin-top:4px">Sonraki seviye için ${fmt(nx-S.pts)} puan kaldı · günlük yaklaşık +${num(perDay,1)}</div>`:'<div class="sub">En üst seviyedesiniz.</div>'}
  <div class="sub" style="margin-top:6px">Puan kaynakları: açık şubeler ve memnuniyetleri, marka bilinirliği, yeni şube/tip açılışları, aylık satış eşikleri, kârlı aylar ve yatırımlar.</div></div>
  ${PLV.map((p,i)=>{const l=i+1,done=lv>=l;return `<div class="card${done?'':' lock'}" ${lv==l?'style="border-color:var(--gold2)"':''}><div class="row sb"><b>${done?'✅':'🔒'} Seviye ${l}</b><span class="sub">${fmt(p)} puan</span></div><div class="row wr" style="gap:5px;margin-top:6px">${unlocksAt(l).map(u=>`<span class="chip">${u}</span>`).join('')||'<span class="sub">–</span>'}</div></div>`}).join('')}`;
}
ACT.inv=el=>{const I=INV.find(x=>x.id==el.dataset.v);ask(I.n,I.d+'<br>Bedel: <b>'+TL(invCost(I))+'</b>','Satın al',()=>res(buyInv(I.id),'Yatırım tamamlandı.'))};
function rRank(){
  const key=S.sel.rk||'rev';
  const lbl={rev:'Aylık ciro',br:'Şube sayısı',sat:'Memnuniyet'};
  const all=ranking(key);const me=all.findIndex(x=>x.me)+1;
  const val=x=>key=='rev'?TLK(x.rev):key=='br'?fmt(x.br):Math.round(x.sat);
  return `<h2>Sıralama</h2><div class="sub" style="margin:-4px 0 8px">Ülke genelindeki 15 rakip zincirle karşılaştırma. Ciro son kapanan aya göre hesaplanır.</div>
  <div class="tabs">${Object.keys(lbl).map(k=>`<button class="${key==k?'on':''}" data-a="rk" data-k="${k}">${lbl[k]}</button>`).join('')}</div>
  <div class="card hl"><div class="row sb"><b>Sizin sıranız</b><b style="color:var(--gold);font-size:20px">#${me} / ${all.length}</b></div></div>
  <div class="card"><table><tr><th>#</th><th>Zincir</th><th>Şube</th><th>${lbl[key]}</th></tr>${all.map((x,i)=>`<tr ${x.me?'style="background:#2b2412;color:var(--gold)"':''}><td>${i+1}</td><td>${esc(x.n)}${x.me?' (siz)':''}</td><td>${fmt(x.br)}</td><td>${val(x)}</td></tr>`).join('')}</table></div>`;
}
ACT.rk=el=>{S.sel.rk=el.dataset.k;render()};
/* ---------- Banka ---------- */
/* ---------- Şirket ---------- */
function rCompany(){
  const x=xEnsure(),nb=S.branches.length;
  const assets=[['Kasa',Math.max(0,S.cash),COL.gold],['POS alacağı',recvTotal(),COL.blue],['Stok',stockValue(),COL.orange],['Dükkân yatırımı',S.branches.reduce((a,b)=>a+b.fit*.7,0),COL.purple],['Portföy',xPortfolio(),COL.green]];
  const liab=[['Banka kredileri',loanDebt()],['Tedarikçi borcu',payTotal()],['Vergi borcu',(S.kdvDue||0)+(S.taxDue||0)]];
  return `<h2>Şirket</h2><div class="grid g3" style="margin-bottom:10px">${stat('🏪','gold','Şube',String(nb))}${stat('👥','blue','Personel',fmt(S.branches.reduce((a,b)=>a+staffTotal(b)+(b.mgr?1:0),0)))}${stat('💎','green','Net varlık',TLK(netWorth()))}</div>
  <div class="card">${head('🏢','gold',esc(S.name),'Genel müdür: '+esc(S.owner)+' · Merkez: '+GEO.P[S.home.pi][0])}${lst([['Aylık enflasyon (son)','%'+num((S.monthInfl||0)*100,1)],['Fiyat endeksi','×'+num(S.infl,2)],['Ücret endeksi','×'+num(S.wageIdx,2)],['Kredi notu',x.cs+' ('+creditGrade()+')']])}</div>
  <div class="card">${head('🗂️','blue','Departmanlar','Yükseltme ve müdür atama. Müdür otomatik modda her ay başı departmanı kendisi yükseltir (aylık '+TLK(70000*S.infl)+').')}${DEPT.map(d=>{const l=S.dept[d.id],mx=l>=5,m=x.mgr[d.id]||{};return `<div class="offer"><div><b>${d.n} · Sv.${l}</b><div class="sub">${d.d}${l?' · gider '+TLK(deptRun(d.id)*l)+'/ay':''}</div>
   <div class="amts"><button class="chip${m.on?' on':''}" data-a="dmgr" data-d="${d.id}">${m.on?'Müdür atandı':'Müdür ata'}</button>${m.on?`<button class="chip${m.auto?' on':''}" data-a="dauto" data-d="${d.id}">Otomatik ${m.auto?'açık':'kapalı'}</button>`:''}</div></div><button class="btn sm" data-a="dept" data-d="${d.id}" ${mx?'disabled':''}>${mx?'Maks':'⬆ '+TLK(deptCost(d.id))}</button></div>`}).join('')}</div>
  <div class="card">${head('⚖️','purple','Bilanço')}${donut(assets,{c:TLK(assets.reduce((a,q)=>a+q[1],0)),s:'varlık'})}${lst(liab.map(q=>[q[0],TL(q[1])]))}</div>
  <div class="card">${head('🗓️','teal','Bu ay (şimdiye kadar)','Maaş, kira ve faturalar ay sonunda işlenir')}${lst([['Net satış',TL(S.mon.net)],['Mal maliyeti',TL(S.mon.cogs)],['Komisyonlar',TL(S.mon.com)],['Pazarlama',TL(S.mon.mkt)],['Faiz',TL(S.mon.interest)]])}</div>`;
}
ACT.dmgr=el=>res(hireMgrD(el.dataset.d));
ACT.dauto=el=>res(autoMgr(el.dataset.d));
ACT.dept=el=>{const id=el.dataset.d;ask('Departmanı yükselt','Bedel: <b>'+TL(deptCost(id))+'</b><br>Aylık işletme gideri artar.','Yükselt',()=>res(deptUp(id),'Departman yükseltildi.'))};
/* ---------- Online ---------- */
function rOnline(){
  if(!onlineUnlock())return lockBox('🔒','Online mağaza kilitli','Prestij seviyesi 4 ile açılır. Şu an seviye '+level()+'.');
  const o=S.online;
  if(!o.on)return `<h2>Online mağaza</h2><div class="card"><div class="sub">Ulusal bir e-ticaret deposu kurarak bilinirliğiniz oranında sipariş alın. Sipariş başına teslimat maliyeti ve %14 komisyon uygulanır.</div>${lst([['Kurulum',TL(ONL_COST*S.infl)],['Beklenen günlük sipariş',fmt(S.aw*14*(1+level()*.12))]])}<div style="margin-top:8px"><button class="btn" data-a="onl">Kur</button></div></div>`;
  return `<h2>Online mağaza</h2><div class="grid g2">${kpi('Dünkü sipariş',fmt(o.orders))}${kpi('Dünkü net satış',TLK(o.rev))}</div><div class="card" style="margin-top:10px"><div class="sub">Sipariş sayısı marka bilinirliği ve prestij seviyesiyle büyür. Kurye filosu yatırımı siparişleri %15 artırır.</div></div>`;
}
ACT.onl=()=>ask('Online mağaza','Kurulum bedeli '+TL(ONL_COST*S.infl),'Kur',()=>res(buyOnline(),'Online mağaza açıldı.'));
/* ---------- Ayarlar / Ülkeler ---------- */
ACT.settings=()=>{
  openModal(`<h2>Ayarlar</h2>
  <div class="qrow"><span>Ses efektleri</span><button class="chip${S.sound?' on':''}" data-a="snd">${S.sound?'Açık':'Kapalı'}</button></div>
  <div class="qrow"><span>Oyun otomatik kaydedilir (her gün)</span><button class="btn alt sm" data-a="savenow">Şimdi kaydet</button></div>
  <div class="qrow"><span>Kayıt dışa aktar</span><button class="btn alt sm" data-a="export">Dışa aktar</button></div>
  <label class="f" style="margin-top:8px"><span>Kayıt içe aktar (JSON yapıştırın)</span><input type="text" id="imp" placeholder="{…}"></label><button class="btn alt sm" data-a="import">İçe aktar</button>
  <div class="qrow" style="margin-top:8px"><span>Yeni oyun</span><button class="btn bad sm" data-a="newgame">Sıfırla</button></div>
  <div class="sub" style="margin-top:10px">Market Müdürü – Zincir · 81 il, 973 ilçe, gerçek 2027 takvimi.</div>
  <div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn" data-a="close">Kapat</button></div>`);
};
ACT.snd=()=>{S.sound=!S.sound;ACT.settings()};
ACT.savenow=()=>{saveGame();toast('Kaydedildi.')};
ACT.export=()=>{saveGame();const j=localStorage.getItem(SAVEKEY)||'';try{navigator.clipboard.writeText(j);toast('Kayıt panoya kopyalandı.')}catch(e){$('#imp').value=j;toast('Kayıt kutuya yazıldı, kopyalayın.')}};
ACT.import=()=>{try{const o=JSON.parse($('#imp').value);if(!o||o.v!=VER)throw 0;S=o;rebuildSave();saveGame();closeModal();render(true);toast('Kayıt yüklendi.')}catch(e){toast('Geçersiz kayıt.')}};
ACT.newgame=()=>{ask('Yeni oyun','Mevcut kayıt silinecek. Emin misiniz?','Sıfırla',()=>{try{localStorage.removeItem(SAVEKEY)}catch(e){};clearTimeout(_lp);S=null;showIntro()})};
ACT.country=()=>{
  openModal(`<h2>Ülkeler</h2>${COUNTRIES.map(c=>{const lk=level()<c.pr+1&&c.id!='tr';return `<div class="qrow"><span>${c.fl} ${c.n}</span>${c.id=='tr'?chip('Aktif','ok'):chip('🔒 Seviye '+(c.pr+1)+(lk?'':' · yakında'),'bad')}</div>`}).join('')}<div class="sub" style="margin-top:8px">Yurt dışı pazarlar yüksek prestij seviyelerinde açılacak şekilde planlanmıştır; şu an yalnızca Türkiye oynanabilir.</div><div class="row" style="margin-top:10px;justify-content:flex-end"><button class="btn" data-a="close">Kapat</button></div>`);
};
