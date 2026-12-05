'use strict';
/* Prestij, Yatırımlar, Sıralama, Banka, Şirket, Online, Ayarlar, Ülkeler */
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
  <div class="sub" style="margin-bottom:4px">Görünüm</div><div class="amts" style="margin-bottom:8px">${Object.keys(THEMES).map(k=>`<button class="chip${getTheme()==k?' on':''}" data-a="theme" data-t="${k}" style="padding:7px 12px">${THEMES[k].n}</button>`).join('')}</div>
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
