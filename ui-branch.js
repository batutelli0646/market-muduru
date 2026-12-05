'use strict';
/* Şubeler: liste, filtre, zincir menüsü, şube detayı */
const BSUB=['Özet','Menü ve fiyat','Personel','Dükkân ve POS','Raf ve ürün','Depo ve raf'];
function branchById(id){return S.branches.find(b=>b.id==id)}
function stChip(b){return b.build>0?chip('İnşaat '+b.build+' g','warn'):b.off>0?chip('Kapalı','bad'):chip('Açık','ok')}
function bEst(b){return branchDailyEst(b)}
function rBranches(){
  if(S.sel.chain)return rChainMenu();
  if(S.sel.br!=null){const b=branchById(S.sel.br);if(b)return rBranch(b);S.sel.br=null}
  const f=S.fil;
  const types=BTK.filter(k=>S.branches.some(b=>b.type==k));
  const provs=[...new Set(S.branches.map(b=>b.pi))];
  const chp=(k,v,l)=>`<button class="chip${String(f[k])===String(v)?' on':''}" data-a="bfil" data-k="${k}" data-v="${v}">${l}</button>`;
  return `<div class="row sb"><h2 style="flex:1">Şubeler (${S.branches.length})</h2><button class="btn alt sm" data-a="chain">Zincir menüsü</button></div>
  <div class="card"><input type="search" id="bq" data-n="bq" placeholder="Şube ara…" value="${esc(f.q)}" aria-label="Şube ara">
   <div class="sub" style="margin-top:8px">Sırala</div><div class="amts">${[['ciro','Ciro'],['kar','Kâr'],['sat','Memnuniyet'],['ad','Ad']].map(x=>chp('sort',x[0],x[1])).join('')}</div>
   ${types.length>1?`<div class="sub">Tip</div><div class="amts">${chp('type','','Hepsi')}${types.map(k=>chp('type',k,BT[k].n)).join('')}</div>`:''}
   ${provs.length>1?`<div class="sub">İl</div><div class="amts">${chp('prov','','Hepsi')}${provs.map(p=>chp('prov',p,GEO.P[p][0])).join('')}</div>`:''}</div>
  <div id="blist" class="grid gw">${blistHTML()}</div>`;
}
ACT.bfil=el=>{S.fil[el.dataset.k]=el.dataset.v;render()};
function blistHTML(){
  const f=S.fil,q=f.q.trim().toLocaleLowerCase('tr');
  let a=S.branches.filter(b=>(!f.type||b.type==f.type)&&(f.prov===''||String(b.pi)==f.prov)&&(!q||b.name.toLocaleLowerCase('tr').includes(q)||b.dp.name.toLocaleLowerCase('tr').includes(q)));
  const key=b=>f.sort=='kar'?bEst(b).pf:f.sort=='sat'?b.sat:bEst(b).rev;
  a.sort((x,y)=>f.sort=='ad'?x.name.localeCompare(y.name,'tr'):key(y)-key(x));
  if(!a.length)return `<div class="card"><div class="sub">${S.branches.length?'Filtreye uyan şube yok.':'Henüz şubeniz yok. Harita sekmesinden bir ilçe seçip dükkân kiralayın.'}</div></div>`;
  return a.map(b=>{const e=bEst(b);return `<div class="card" data-a="bopen" data-b="${b.id}" style="cursor:pointer;margin:0">
   ${head(BT[b.type].ic,b.sat<50&&b.build<=0?'red':'blue',esc(b.name),esc(b.dp.prov)+' / '+esc(b.dp.name)+' · '+BT[b.type].n+' · '+UPG[b.lvl].n,stChip(b))}
   ${b.build>0?'':`<div class="grid g3" style="margin:6px 0">${kpi('Net/gün',TLK(e.rev))}${kpi('Kâr/gün',TLK(e.pf),e.pf>=0?'up':'dn')}${kpi('Müşteri',fmt(e.cust))}</div>${spark(b.hist.slice(-30).map(x=>x.rev),e.pf>=0?COL.green:COL.red,32)}
   <div class="row" style="margin-top:4px"><span class="sub" style="min-width:84px">Memnuniyet ${Math.round(b.sat)}</span><div style="flex:1">${bar(b.sat,100,b.sat<50?'r':'g')}</div></div>`}</div>`}).join('');
}
CHG.bq=el=>{S.fil.q=el.value;const l=$('#blist');if(l)l.innerHTML=blistHTML()};
ACT.bopen=el=>{S.sel.br=+el.dataset.b;S.sel.bs=0;render(true)};
ACT.bback=()=>{S.sel.br=null;S.sel.chain=false;render(true)};
ACT.bsub=el=>{S.sel.bs=+el.dataset.s;render()};
ACT.chain=()=>{S.sel.chain=true;render(true)};
/* ---------- Zincir menüsü ---------- */
function rChainMenu(){
  const bs=S.branches.filter(b=>b.build<=0);
  if(!bs.length)return `<div class="row sb"><h2>Zincir menüsü</h2><button class="btn alt sm" data-a="bback">← Şubeler</button></div><div class="card"><div class="sub">Henüz açık şubeniz yok.</div></div>`;
  const rows=MENU.map((m,i)=>{
    let ref=0,pm=0,mg=0,u=0;
    for(const b of bs){ref+=itemRef(b,i);pm+=b.pm[i];mg+=itemMargin(b,i);u+=b.avg[i]*30}
    const n=bs.length;return {i,m,ref:ref/n,pm:pm/n,mg:mg/n,u};
  });
  const cats=[...new Set(MENU.filter((m,i)=>bs.some(b=>isOn(b,i))).map(m=>m[2]))];
  return `<div class="row sb"><h2>Zincir menüsü</h2><button class="btn alt sm" data-a="bback">← Şubeler</button></div>
  <div class="sub" style="margin:-4px 0 8px">Semt referans fiyatına göre tüm şubelerin fiyatını birlikte ayarlayın. Şube bazlı ayar için şube detayındaki Menü sekmesini kullanın.</div>
  <div class="card"><div class="row sb"><span>Tüm ürünler</span><span class="step"><button data-a="chainall" data-d="-1">−</button><b>%5</b><button data-a="chainall" data-d="1">+</button></span></div></div>
  ${cats.map(c=>`<div class="card"><h3>${c}</h3><div class="scroll-x"><table><tr><th>Ürün</th><th>Semt fiyatı</th><th>Fiyat çarpanı</th><th>Marj</th><th>Aylık adet</th></tr>
  ${rows.filter(r=>r.m[2]==c&&bs.some(b=>isOn(b,r.i))).map(r=>`<tr><td>${r.m[1]}</td><td>${TL(r.ref)}</td><td><span class="step"><button data-a="chainstep" data-i="${r.i}" data-d="-1">−</button><b style="min-width:46px">${pct(r.pm,0)}</b><button data-a="chainstep" data-i="${r.i}" data-d="1">+</button></span></td><td style="color:${r.mg<.1?'var(--bad)':'var(--ok)'}">${pct(r.mg,0)}</td><td>${fmt(r.u)}</td></tr>`).join('')}</table></div></div>`).join('')}`;
}
ACT.chainstep=el=>{const i=+el.dataset.i,d=+el.dataset.d;for(const b of S.branches)setPrice(b,i,b.pm[i]+d*.05);render()};
ACT.chainall=el=>{const d=+el.dataset.d;for(const b of S.branches)for(let i=0;i<MENU.length;i++)setPrice(b,i,b.pm[i]+d*.05);render()};
/* ---------- Şube detayı ---------- */
const BSUBI=[['📊','gold'],['🏷️','green'],['👥','blue'],['🏬','purple'],['🧺','teal'],['📦','orange']];
function rBranch(b){
  const s=S.sel.bs||0;
  return `<div class="row sb"><h2 style="flex:1">${esc(b.name)}</h2><button class="btn alt sm" data-a="bback">← Şubeler</button></div>
  <div class="sub" style="margin:-2px 0 8px">${esc(b.dp.prov)} / ${esc(b.dp.name)} · ${BT[b.type].n} · ${UPG[b.lvl].n} ${stChip(b)}</div>
  <div class="snav">${BSUB.map((t,i)=>`<button class="${s==i?'on':''}" data-a="bsub" data-s="${i}">${tile(BSUBI[i][0],BSUBI[i][1])}<span>${t}</span></button>`).join('')}</div>
  ${[bSummary,bMenu,bStaff,bShop,bShelf,bDepo][s](b)}`;
}
function satBreak(b){
  const d=b.day,pi=priceIndex(b),sp=sup(b);
  const out=d.lostU/Math.max(1,d.units+d.lostU),wait=d.lostC/Math.max(1,d.lostC+d.cust-d.onl);
  return [['Fiyat düzeyi (semte göre)',clamp((1-pi)*60,-22,16)],['Stok tükenmesi',-clamp(out*90,0,32)],['Kasa kuyruğu',-clamp(wait*70,0,30)],['Dekor / seviye',UPG[b.lvl].dec],['Temizlik',b.staff.temiz>=reqTemiz(b)?4:-6],['Tedarikçi kalitesi',(sp.q-.9)*80],['Personel morali',(b.morale-60)*.15],['Müdür',b.mgr?b.mgr.skill*2:0]];
}
function bSummary(b){
  if(b.build>0)return `<div class="card"><div class="warnbox">🏗️ Dükkân hazırlanıyor, ${b.build} gün sonra açılacak.</div>${lst([['Aylık kira',TL(b.rent)],['Kadro',staffTotal(b)+' kişi'],['Dekorasyon',TL(b.fit)]])}</div>`;
  const e=bEst(b),d=b.day;
  const h=b.hist.slice(-30);
  const open=BT[b.type].open;
  const hrs=[];for(let i=open[0];i<(open[1]==24?24:open[1]);i++)hrs.push(i);
  const fixed=monthlyFixed(b);
  const sb=satBreak(b);
  const lost=MENU.map((m,i)=>[m[1],b.lost[i]]).filter(x=>x[1]>0).sort((a,c)=>c[1]-a[1]).slice(0,5);
  const pf30=b.pf30.reduce((a,x)=>a+x,0),rv30=b.rev30.reduce((a,x)=>a+x,0);
  return `<div class="grid g2" style="margin-bottom:10px">${stat('🧾','green','Bugün net',TLK(d.net))}${stat('🛒','blue','Bugün müşteri',fmt(d.cust))}${stat('📈','gold','Net/gün (7g)',TLK(e.rev))}${stat(e.pf>=0?'💰':'📉',e.pf>=0?'green':'red','Kâr/gün (7g)',TLK(e.pf),'',e.pf>=0?'up':'dn')}${stat('😊',b.sat<50?'red':'teal','Memnuniyet',String(Math.round(b.sat)))}${stat('💪','orange','Personel morali',String(Math.round(b.morale)))}</div>
  <div class="cols"><div>
  <div class="card">${head('📋','gold','Bugün saatlere göre net satış')}${barChart(hrs.map(x=>b.hr[x]),{labels:hrs.map(x=>x+''),t:'Saatlik satış'})}</div>
  <div class="card">${head('📋','gold','Son 30 gün net satış')}${lineChart(h.map(x=>x.rev),{labels:h.map(x=>dateInfo(x.t).d),t:'Net satış'})}</div></div><div>
  <div class="card">${head('📋','gold','Memnuniyet etkenleri')}${lst(sb.map(x=>[x[0],`<b style="color:${x[1]>=0?'var(--ok)':'var(--bad)'}">${x[1]>=0?'+':''}${num(x[1],1)}</b>`]))}<div class="sub" style="margin-top:4px">Bilinirlik: müşteri sayısını %${num(S.aw*.41,1)} artırıyor.</div></div>
  <div class="card">${head('📋','gold','Son 30 gün özeti')}${lst([['Net satış',TLK(rv30)],['Kâr (tahmini)',TLK(pf30)],['Aylık sabit gider',TL(fixed)],['Önerilen kasa / mevcut',reqKasa(b)+' / '+b.staff.kasa],['Rakip market',b.dp.rivals]])}</div>
  ${lost.length?`<div class="card">${head('📋','gold','Bugün tükenen ürünler')}${lst(lost.map(x=>[x[0],fmt(x[1])+' adet kaçtı']))}</div>`:''}</div></div>`;
}
/* ---------- Menü ve fiyat ---------- */
function bMenu(b){
  const cats=[...new Set(MENU.filter((m,i)=>isOn(b,i)).map(m=>m[2]))];
  const sp=sup(b);
  return `<div class="card"><div class="row sb"><span>Tüm fiyatlar</span><span class="step"><button data-a="ball" data-d="-1">−</button><b>%5</b><button data-a="ball" data-d="1">+</button></span></div>
  <div class="row sb" style="margin-top:8px"><span class="sub">Fiyat endeksi: ${pct(priceIndex(b),0)} (semt = %100)</span><button class="btn alt sm" data-a="topchain">Tüm şubelere uygula</button></div></div>
  <div class="card"><div class="row sb"><span>Tedarikçi: <b>${sp.n}</b></span><span class="step"><button data-a="cover" data-d="-1">−</button><b>${b.cover} gün</b><button data-a="cover" data-d="1">+</button></span></div><div class="sub">Stok gün sayısı: ürünler bu kadar günlük satışa yetecek şekilde sipariş edilir.</div></div>
  ${cats.map(c=>`<div class="card">${head('🧺','green',c)}<div class="scroll-x"><table><tr><th>Ürün</th><th>Semt</th><th>Fiyat</th><th>Marj</th><th>Raf/Depo</th><th>Gün.sat.</th></tr>
  ${MENU.map((m,i)=>m[2]==c&&isOn(b,i)?`<tr><td>${m[1]}</td><td>${TL(itemRef(b,i))}</td><td><span class="step"><button data-a="pstep" data-i="${i}" data-d="-1">−</button><b style="min-width:56px">${TL(itemPrice(b,i))}</b><button data-a="pstep" data-i="${i}" data-d="1">+</button></span></td><td style="color:${itemMargin(b,i)<.08?'var(--bad)':'var(--ok)'}">${pct(itemMargin(b,i),0)}</td><td style="color:${b.st[i]<b.avg[i]*.5?'var(--bad)':'inherit'}">${fmt(b.st[i])}/${fmt(b.dpo[i])}</td><td>${fmt(b.avg[i])}</td></tr>`:'').join('')}</table></div></div>`).join('')}`;
}
ACT.pstep=el=>{const b=branchById(S.sel.br),i=+el.dataset.i;setPrice(b,i,b.pm[i]+(+el.dataset.d)*.05);render()};
ACT.ball=el=>{const b=branchById(S.sel.br);for(let i=0;i<MENU.length;i++)setPrice(b,i,b.pm[i]+(+el.dataset.d)*.05);render()};
ACT.topchain=()=>{const b=branchById(S.sel.br);for(const o of S.branches)for(let i=0;i<MENU.length;i++)o.pm[i]=b.pm[i];toast('Fiyatlar tüm şubelere uygulandı.');render()};
ACT.cover=el=>{const b=branchById(S.sel.br);b.cover=clamp(b.cover+(+el.dataset.d),1,10);render()};
/* ---------- Personel ---------- */
function bStaff(b){
  const req={kasa:reqKasa(b),reyon:reqReyon(b),sarkuteri:reqSark(b),depo:reqDepo(b),temiz:reqTemiz(b),kurye:0};
  const cands=!b.mgr&&level()>=2?mgrCands(b):[];
  return `<div class="grid g2" style="margin-bottom:10px">${kpi('Aylık personel gideri',TLK(payrollOf(b)))}${kpi('Moral',Math.round(b.morale)+'/100')}</div>
  <div class="card">${head('📋','gold','Kadro')}${ROLES.filter(r=>r.id!='kurye').map(r=>`<div class="qrow"><div><b>${r.n}</b><div class="sub">${TL(wageOf(r.id,b))}/ay · önerilen ${req[r.id]}${b.staff[r.id]<req[r.id]?' <span style="color:var(--bad)">· eksik</span>':''}</div></div>${stepper('staff',b.staff[r.id],`data-r="${r.id}"`)}</div>`).join('')}
  <div style="margin-top:8px"><button class="btn alt sm" data-a="autostaff">Önerilen kadroyu tamamla</button></div></div>
  <div class="card">${head('📋','gold','Maaş seviyesi')}<div class="row wr" style="gap:6px">${WLV.map((w,i)=>`<button class="chip${b.wl==i?' on':''}" data-a="wlv" data-l="${i}">${w[0]}${w[1]!=1?' ('+(w[1]>1?'+':'')+Math.round((w[1]-1)*100)+'%)':''}</button>`).join('')}</div><div class="sub" style="margin-top:6px">Yüksek maaş moral ve memnuniyeti artırır, işten ayrılmayı azaltır.</div></div>
  <div class="card">${head('📋','gold','Şube müdürü')}${b.mgr?`<div class="row sb"><div><b>${esc(b.mgr.n)}</b><div class="sub">Beceri ${'★'.repeat(b.mgr.skill)}${'☆'.repeat(5-b.mgr.skill)} · ${TL(b.mgr.sal*S.wageIdx)}/ay</div></div><button class="btn bad sm" data-a="mgrfire">İşten çıkar</button></div>`
  :level()<2?'<div class="sub">🔒 Müdür kadrosu prestij seviyesi 2 ile açılır.</div>':cands.map((c,i)=>`<div class="qrow"><div><b>${esc(c.n)}</b><div class="sub">${'★'.repeat(c.skill)}${'☆'.repeat(5-c.skill)} · ${TL(c.sal*S.wageIdx)}/ay</div></div><button class="btn sm" data-a="mgrhire" data-c="${i}">İşe al</button></div>`).join('')}
  <div class="sub" style="margin-top:6px">Müdür memnuniyeti ve moral toparlanmasını artırır.</div></div>`;
}
ACT.staff=el=>{const b=branchById(S.sel.br);res(setStaff(b,el.dataset.r,+el.dataset.d))};
ACT.autostaff=()=>{const b=branchById(S.sel.br);const req={kasa:reqKasa(b),reyon:reqReyon(b),sarkuteri:reqSark(b),depo:reqDepo(b),temiz:reqTemiz(b)};for(const k in req)if(b.staff[k]<req[k])b.staff[k]=req[k];res(null,'Kadro tamamlandı.')};
ACT.wlv=el=>{setWage(branchById(S.sel.br),+el.dataset.l);render()};
ACT.mgrhire=el=>{const b=branchById(S.sel.br);res(hireMgr(b,mgrCands(b)[+el.dataset.c]),'Müdür işe alındı.')};
ACT.mgrfire=()=>{const b=branchById(S.sel.br);ask('Müdürü işten çıkar','Tazminat olarak 2 aylık maaş ödenir.','Çıkar',()=>{fireMgr(b);render()})};
/* ---------- Dükkân ve POS ---------- */
function bShop(b){
  const up=b.lvl<UPG.length-1?UPG[b.lvl+1]:null,upc=up?Math.round(b.fit*up.cost):0;
  const sv=sellValue(b);
  return `<div class="card">${head('📋','gold','Dükkân')}${lst([['Alan',b.m2+' m²'],['Seviye',UPG[b.lvl].n],['Kira',TL(b.rent)+'/ay'],['Konum',b.lq?b.lq.n:'-'],['Faturalar (elektrik/su/ısınma)',TL(utilOf(b))+'/ay'],['Kuruluş yatırımı',TL(b.fit)],['Açılış',(()=>{const d=dateInfo(b.since);return d.d+' '+MONN[d.m]+' '+d.y})()]])}
  <div style="margin-top:8px" class="row wr"><button class="btn alt sm" data-a="rename">✏️ Yeniden adlandır</button>${up?`<button class="btn sm" data-a="upg">⬆ ${up.n} seviyesine yükselt (${TLK(upc)})</button>`:''}</div>
  ${up?`<div class="sub" style="margin-top:6px">Yükseltme: kasa hızı +%${Math.round((up.cap/UPG[b.lvl].cap-1)*100)}, dekor puanı ${UPG[b.lvl].dec}→${up.dec}. Seviye ${b.lvl+2} prestij gerekir, 1 gün kapalı kalır.</div>`:''}</div>
  <div class="card">${head('📋','gold','POS sözleşmesi')}${POS.map((p,i)=>`<div class="qrow"><div><b>${p.n}</b><div class="sub">Komisyon ${pct(p.com,2)} · kartlı satışlar ${p.val} günde hesaba geçer</div></div><button class="chip${b.pos==i?' on':''}" data-a="pos" data-k="${i}">${b.pos==i?'Seçili':'Seç'}</button></div>`).join('')}
  <div class="sub" style="margin-top:6px">Ödeme karması: %${Math.round(PAYMIX.nakit*100)} nakit, %${Math.round(PAYMIX.kart*100)} kredi kartı, %${Math.round(PAYMIX.yemek*100)} yemek kartı (komisyon %6, 21 gün). Bekleyen alacakları Banka sekmesinden bloke çözerek erken çekebilirsiniz.</div></div>
  <div class="card">${head('📋','gold','Mahalle reklamı')}${b.ad.left>0?`<div class="okbox">Reklam sürüyor: +%${Math.round(b.ad.pw*100)} müşteri, ${b.ad.left} gün kaldı.</div>`:''}
  ${[0,1,2].map(k=>{const q=adQuote(b,k);return `<div class="qrow"><div><b>${['Broşür ve afiş','Mahalle panoları','Cadde billboardu'][k]}</b><div class="sub">${q.days} gün · +%${Math.round(q.pw*100)} müşteri</div></div><button class="btn sm" data-a="ad" data-k="${k}" ${b.ad.left>0?'disabled':''}>${TL(q.cost)}</button></div>`}).join('')}</div>
  <div class="card">${head('📋','gold','Devir ve kapatma')}<div class="sub">Devren satış bedeli (son 30 gün kârına ve yatırıma göre): <b>${TL(sv)}</b> + depozito ${TL(b.dep||0)}</div>
  <div class="row wr" style="margin-top:8px"><button class="btn alt sm" data-a="sellb">Devren sat</button><button class="btn bad sm" data-a="closeb">Kapat</button></div></div>`;
}
ACT.rename=()=>{const b=branchById(S.sel.br);openModal(`<h2>Şube adı</h2><label class="f"><input type="text" id="rn" maxlength="32" value="${esc(b.name)}"></label><div class="row" style="justify-content:flex-end"><button class="btn alt" data-a="close">Vazgeç</button><button class="btn" data-a="rnok">Kaydet</button></div>`)};
ACT.rnok=()=>{const b=branchById(S.sel.br),v=$('#rn').value.trim();if(v)b.name=v.slice(0,32);closeModal();render()};
ACT.upg=()=>{const b=branchById(S.sel.br);ask('Şubeyi yükselt','Yatırım yapılır ve şube 1 gün kapalı kalır.','Yükselt',()=>res(upgradeBranch(b),'Şube yükseltildi.'))};
ACT.pos=el=>{setPos(branchById(S.sel.br),+el.dataset.k);render()};
ACT.ad=el=>{res(buyAd(branchById(S.sel.br),+el.dataset.k),'Reklam başladı.')};
ACT.sellb=()=>{const b=branchById(S.sel.br);ask('Devren sat',`${esc(b.name)} için ${TL(sellValue(b))} + depozito ${TL(b.dep||0)} alacaksınız.`,'Sat',()=>{sellBranch(b);S.sel.br=null;render(true)})};
ACT.closeb=()=>{const b=branchById(S.sel.br);ask('Şubeyi kapat',`Kapanışta personel tazminatı (${TL(payrollOf(b))}) ödenir, depozito ve stokun %40'ı geri alınır.`,'Kapat',()=>{closeBranch(b);S.sel.br=null;render(true)})};
