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
function rInvest(){
  return `<h2>Yatırımlar</h2><div class="sub" style="margin:-4px 0 8px">Tüm zinciri etkileyen kalıcı yatırımlar. Bir kez satın alınır.</div>
  ${INV.map(I=>{const lk=level()<I.pr+1,has=S.inv[I.id];return `<div class="card${lk?' lock':''}"><div class="row sb"><b>${I.n}</b>${has?chip('✔ Yapıldı','ok'):lk?chip('🔒 Seviye '+(I.pr+1),'bad'):chip(TLK(invCost(I)),'')}</div><div class="sub">${I.d}</div>${has||lk?'':`<div style="margin-top:6px"><button class="btn sm" data-a="inv" data-v="${I.id}">Satın al</button></div>`}</div>`}).join('')}`;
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
function rBank(){
  const used=Math.max(0,-S.cash),lim=kmhLimit();
  const rp=S.reports.slice(-12);
  const sel=S.sel.bk||'genel';
  const body=sel=='genel'?bankGeneral(used,lim):sel=='kredi'?bankLoans():bankReports(rp);
  return `<h2>Banka</h2><div class="tabs">${[['genel','Hesap'],['kredi','Krediler'],['rapor','Aylık raporlar']].map(x=>`<button class="${sel==x[0]?'on':''}" data-a="bk" data-k="${x[0]}">${x[1]}</button>`).join('')}</div>${body}`;
}
ACT.bk=el=>{S.sel.bk=el.dataset.k;render()};
function bankGeneral(used,lim){
  const rv=recvTotal();
  return `<div class="grid g2" style="margin-bottom:10px">${kpi('Kasa',TLK(S.cash),S.cash<0?'dn':'')}${kpi('Bekleyen POS alacağı',TLK(rv))}${kpi('KMH limiti',TLK(lim))}${kpi('KMH kullanımı',TLK(used),used>0?'dn':'')}</div>
  <div class="card"><h3>Kredili mevduat (KMH)</h3><div class="sub">Kasa eksiye düşerse otomatik KMH kullanılır; aylık %${num(kmhRate()*100,2)} faiz günlük işler. Limit aşımı 10 gün sürerse iflas edersiniz.</div>${used>0?bar(used,lim,used/lim>.8?'r':'')+'':''}</div>
  <div class="card"><h3>Bloke çöz</h3><div class="sub">Kartlı satışlar valör süresi sonunda hesaba geçer. Beklemeden çekmek isterseniz bekleme süresine göre %1,5 + gün başına %0,12 maliyet ödersiniz.</div>
  ${S.recv.length?lst(S.recv.slice().sort((a,b)=>a[0]-b[0]).slice(0,6).map(r=>[(()=>{const d=dateInfo(r[0]);return d.d+' '+MONN[d.m]})(),TL(r[1])])):'<div class="sub">Bekleyen alacak yok.</div>'}
  <div style="margin-top:8px"><button class="btn sm" data-a="release" ${rv<=0?'disabled':''}>Tümünü çöz (${TLK(rv)})</button></div></div>
  <div class="card"><h3>Vergi yükümlülükleri</h3>${lst([['KDV (ayın 26\'sında)',TL(S.kdvDue||0)],['Devreden KDV',TL(S.kdvCarry||0)],['Kurumlar vergisi (%25)',TL(S.taxDue||0)],['Devreden zarar',TL(S.lossCarry||0)]])}</div>`;
}
ACT.release=()=>{const v=recvTotal();ask('Blokeyi çöz','Bekleyen '+TL(v)+' erken çekilecek ve komisyon kesilecek.','Çöz',()=>res(releaseBlock(),'Bloke çözüldü.'))};
function bankLoans(){
  return `<div class="grid g2" style="margin-bottom:10px">${kpi('Kredi limiti',TLK(loanLimit()))}${kpi('Kullanılabilir',TLK(loanAvail()))}</div>
  ${S.loans.map((l,i)=>`<div class="card"><div class="row sb"><b>${l.n}</b><button class="btn alt sm" data-a="repay" data-l="${i}">Erken kapat</button></div>${lst([['Kalan borç',TL(l.bal)],['Aylık taksit',TL(l.pay)],['Kalan taksit',l.left+' ay'],['Aylık faiz','%'+num(l.r*100,2)]])}</div>`).join('')}
  <div class="card"><h3>Yeni kredi</h3>${LOANS.map((L,k)=>{const lk=level()<L.pr+1;const r=L.rate*(1-S.dept.finans*.02);return `<div class="qrow"><div><b>${L.n}</b><div class="sub">Aylık faiz %${num(r*100,2)}${lk?' · 🔒 Seviye '+(L.pr+1):''}</div></div><button class="btn sm" data-a="loan" data-k="${k}" ${lk||loanAvail()<100000?'disabled':''}>Çek</button></div>`}).join('')}</div>`;
}
ACT.repay=el=>{const l=S.loans[+el.dataset.l];ask('Krediyi kapat','Kalan borç '+TL(l.bal)+' ve %1 erken kapama bedeli ödenecek.','Kapat',()=>res(repayLoan(+el.dataset.l),'Kredi kapandı.'))};
ACT.loan=el=>{
  const k=+el.dataset.k,L=LOANS[k],mx=Math.floor(loanAvail()/10000)*10000;
  openModal(`<h2>${L.n}</h2><label class="f"><span>Tutar: <b id="lamt">${TL(Math.min(mx,1000000))}</b></span><input type="range" id="lr" min="100000" max="${Math.max(100000,mx)}" step="50000" value="${Math.min(mx,1000000)}" data-n="lr"></label><div class="sub" id="lpay"></div><div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn alt" data-a="close">Vazgeç</button><button class="btn" data-a="loanok" data-k="${k}">Çek</button></div>`);
  CHG.lr();
};
CHG.lr=()=>{const r=$('#lr');if(!r)return;const v=+r.value;$('#lamt').textContent=TL(v);const k=+(document.querySelector('[data-a=loanok]').dataset.k),L=LOANS[k],rt=L.rate*(1-S.dept.finans*.02);$('#lpay').textContent='Aylık taksit ≈ '+TL(v*rt/(1-Math.pow(1+rt,-L.mo)))+' · '+L.mo+' ay'};
ACT.loanok=el=>{const v=+$('#lr').value;closeModal();res(takeLoan(+el.dataset.k,v),'Kredi hesabınıza yattı.')};
function bankReports(rp){
  if(!rp.length)return '<div class="card"><div class="sub">İlk aylık rapor ayın sonunda oluşur.</div></div>';
  const i=Math.min(S.sel.ri==null?rp.length-1:S.sel.ri,rp.length-1),r=rp[i];
  const lab=rp.map(x=>MONN[x.m].slice(0,3));
  return `<div class="card"><h3>Net satış</h3>${barChart(rp.map(x=>x.net),{labels:lab,t:'Aylık net satış'})}</div>
  <div class="card"><h3>Net kâr</h3>${lineChart(rp.map(x=>x.profit),{labels:lab,t:'Aylık net kâr',c:'#4fc08a'})}</div>
  <div class="tabs">${rp.map((x,k)=>`<button class="${k==i?'on':''}" data-a="ri" data-i="${k}">${MONN[x.m].slice(0,3)} ${String(x.y).slice(2)}</button>`).join('')}</div>
  <div class="card"><h3>${MONN[r.m]} ${r.y} gelir tablosu</h3>${lst([['Net satış (KDV hariç)',TL(r.net)],['Satılan malın maliyeti','−'+TL(r.cogs)],['Zayiat','−'+TL(r.waste)],['<b>Brüt kâr</b>',`<b>${TL(r.net-r.cogs-r.waste)}</b>`],['POS ve platform komisyonu','−'+TL(r.com)],['Personel','−'+TL(r.wages)],['Kira','−'+TL(r.rent)],['Faturalar','−'+TL(r.util)],['Pazarlama','−'+TL(r.mkt)],['Faiz','−'+TL(r.interest)],['Diğer','−'+TL(r.other)],['Vergi öncesi kâr',TL(r.pretax)],['Kurumlar vergisi','−'+TL(r.tax)],['<b>Net kâr</b>',`<b style="color:${r.profit>=0?'var(--ok)':'var(--bad)'}">${TL(r.profit)}</b>`],['Müşteri',fmt(r.cust)],['Şube sayısı',r.br],['Ay sonu kasa',TL(r.cash)]])}</div>`;
}
ACT.ri=el=>{S.sel.ri=+el.dataset.i;render()};
/* ---------- Şirket ---------- */
function rCompany(){
  const nb=S.branches.length;
  const assets=[['Kasa',S.cash],['Bekleyen POS alacağı',recvTotal()],['Stok',stockValue()],['Dükkân yatırımları (net)',S.branches.reduce((a,b)=>a+b.fit*.7,0)]];
  const liab=[['Banka kredileri',loanDebt()],['Tedarikçi borcu',payTotal()],['Vergi borcu',(S.kdvDue||0)+(S.taxDue||0)]];
  return `<h2>Şirket</h2>
  <div class="card"><h3>${esc(S.name)}</h3>${lst([['Genel müdür',esc(S.owner)],['Ana merkez',GEO.P[S.home.pi][0]+' / '+GEO.P[S.home.pi][7][S.home.di][0]],['Şube sayısı',nb],['Personel',S.branches.reduce((a,b)=>a+staffTotal(b)+(b.mgr?1:0),0)],['Enflasyon (aylık, son)','%'+num((S.monthInfl||0)*100,1)],['Fiyat endeksi','×'+num(S.infl,2)],['Ücret endeksi','×'+num(S.wageIdx,2)]])}</div>
  <div class="card"><h3>Departmanlar</h3>${DEPT.map(d=>{const l=S.dept[d.id],mx=l>=5;return `<div class="qrow"><div><b>${d.n} · Sv.${l}</b><div class="sub">${d.d}${l?' · gider '+TLK(deptRun(d.id)*l)+'/ay':''}</div></div><button class="btn sm" data-a="dept" data-d="${d.id}" ${mx?'disabled':''}>${mx?'Maks':'⬆ '+TLK(deptCost(d.id))}</button></div>`}).join('')}</div>
  <div class="cols"><div class="card"><h3>Varlıklar</h3>${lst(assets.map(x=>[x[0],TL(x[1])]))}</div><div class="card"><h3>Borçlar</h3>${lst(liab.map(x=>[x[0],TL(x[1])]))}<div class="sub" style="margin-top:6px">Net varlık: <b style="color:var(--gold)">${TL(netWorth())}</b></div></div></div>
  <div class="card"><h3>Bu ay (şimdiye kadar)</h3>${lst([['Net satış',TL(S.mon.net)],['Mal maliyeti',TL(S.mon.cogs)],['Komisyonlar',TL(S.mon.com)],['Pazarlama',TL(S.mon.mkt)],['Faiz',TL(S.mon.interest)]])}<div class="sub" style="margin-top:4px">Maaş, kira ve faturalar ay sonunda işlenir.</div></div>`;
}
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
