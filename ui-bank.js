'use strict';
/* Banka: Banka ve Krediler, Nakit ve Aylık Raporlar */
function rBank(){
  return `<h2>Banka</h2>`+split('bk',[['kr','Banka ve Krediler','🏦','','blue'],['nk','Nakit ve Aylık Raporlar','📊','','green']],'kr',c=>c=='kr'?bankCredit():bankCash());
}
function bankCredit(){
  const x=xEnsure(),used=Math.max(0,-S.cash),lim=kmhLimit(),rate=Math.round((creditMult()-1)*1000)/10;
  return `<div class="card">${head('🎯','gold','Kredi notu','Notunuz kredi faizini ve limitlerinizi etkiler')}${gauge(x.cs,300,900,x.cs,'Not '+creditGrade())}
   <div class="sub" style="text-align:center">Faiz çarpanı ×${num(creditMult(),2)} ${rate<0?'(avantajlı)':rate>0?'(yüksek)':''} · Gecikme kaydı: ${x.late}</div></div>
  <div class="grid g2" style="margin-bottom:10px">${stat('💰','gold','Kasa',TLK(S.cash),'',S.cash<0?'dn':'')}${stat('🏧','red','KMH',TLK(used)+' / '+TLK(lim),'Aylık %'+num(kmhRate()*100,2))}</div>
  ${used>0?`<div class="card">${bar(used,lim,used/lim>.8?'r':'')}<div class="sub">Limit aşımı 10 gün sürerse iflas edersiniz.</div></div>`:''}
  <div class="card">${head('👛','teal','Maaş bankası','Personel maaşlarını bankanıza yönlendirin: limit +%15, faiz −%2, aylık maaş giderinin %0,5\'i geri ödeme.',`<button class="chip${x.sal?' on':''}" data-a="salary">${x.sal?'Aktif':'Başvur'}</button>`)}</div>
  <div class="card">${head('💳','blue','Kredi teklifleri','Limit '+TLK(loanLimit())+' · Kullanılabilir '+TLK(loanAvail()))}
   ${LOANS.map((L,k)=>{const lk=level()<L.pr+1,r=loanRate(L);return `<div class="offer"><div><b>${L.n}</b><div class="sub">Aylık faiz %${num(r*100,2)} · ${L.mo} ay${lk?' · 🔒 Seviye '+(L.pr+1):''}</div>
    ${lk?'':amtChips('loan',k,[500000,1000000,2500000,5000000,10000000],loanAvail()<100000?'disabled':'')}</div></div>`}).join('')}</div>
  <div class="card">${head('📑','purple','Aktif krediler',S.loans.length?'Toplam borç '+TLK(loanDebt()):'Kredi kullanmıyorsunuz')}
   ${S.loans.map((l,i)=>`<div class="offer"><div><b>${l.n}</b><div class="rg" style="margin:6px 0"><div><small>Kalan borç</small><b>${TLK(l.bal)}</b></div><div><small>Taksit</small><b>${TLK(l.pay)}</b></div><div><small>Kalan</small><b>${l.left} ay</b></div></div>
    <div class="amts">${[100000,500000].map(v=>`<button class="chip" data-a="prepay" data-l="${i}" data-v="${v}">${TLK(v)} öde</button>`).join('')}<button class="chip" data-a="repay" data-l="${i}">Tümünü kapat</button></div></div></div>`).join('')}</div>
  ${bankIpo()}`;
}
function bankIpo(){
  const x=xEnsure();
  if(x.ipo)return `<div class="card hl">${head('🏛️','purple','Halka açık şirket','%'+Math.round(x.ipo.p*100)+' pay halka arz edildi',chip('Kote','ok'))}${lst([['Piyasa değeri',TL(ipoValue())],['Sağlanan kaynak',TL(x.ipo.raise)],['Aylık temettü','Kârın %'+Math.round(25*x.ipo.p)+"'i"]])}</div>`;
  return `<div class="card">${head('🏛️','purple','Hisseler ve halka arz','Şirketinizin bir kısmını borsada satarak büyük kaynak yaratın. Seviye 6 ve net varlık '+TLK(30e6)+' gerekir.')}
   <div class="sub">Tahmini değer: <b>${TLK(ipoValue())}</b></div>${amtChips('ipo','p',['%10','%20','%30'],level()<6||netWorth()<30e6?'disabled':'')}</div>`;
}
function bankCash(){
  const rp=S.reports.slice(-12),m=S.mon,rv=recvTotal();
  const i=Math.min(S.sel.ri==null?rp.length-1:S.sel.ri,rp.length-1),r=rp[i];
  const spend=[['Mal maliyeti',m.cogs,COL.orange],['Personel',(S.branches.reduce((a,b)=>a+(b.build<=0?payrollOf(b):0),0))/30*m.days,COL.blue],['Kira',S.branches.reduce((a,b)=>a+b.rent,0)/30*m.days,COL.purple],['Pazarlama',m.mkt,COL.pink],['Komisyon',m.com,COL.teal],['Diğer',m.other+m.interest+m.waste,COL.gray]];
  let h=`<div class="hero"><small class="sub">Kasa</small><b class="big">${TL(S.cash)}</b>${spark(S.dayHist.slice(-60).map(d=>d.cash),COL.gold,44)}<div class="sub">Son 60 gün nakit seyri</div></div>
  <div class="card">${head('⏳','blue','Bloke ve valör','Kartlı satışların hesaba geçmesini bekleyen tutar',`<b>${TLK(rv)}</b>`)}${S.recv.length?lst(S.recv.slice().sort((a,b)=>a[0]-b[0]).slice(0,5).map(q=>[fdate(q[0]),TL(q[1])])):''}
   <button class="btn sm" data-a="release" ${rv<=0?'disabled':''}>Blokeyi çöz (maliyetli)</button></div>
  <div class="card">${head('🧾','orange','Bu ayın giderleri','Ayın '+m.days+'. gününe kadar')}${donut(spend,{c:TLK(spend.reduce((a,q)=>a+q[1],0)),s:'toplam gider'})}</div>`;
  if(!rp.length)return h+'<div class="card"><div class="sub">İlk aylık rapor ay sonunda oluşur.</div></div>';
  const lab=rp.map(ymStr);
  h+=`<div class="card">${head('📊','green','Aylık net satış ve kâr','Çubuk: net satış · Çizgi: net kâr')}${combo(rp.map(q=>q.net),rp.map(q=>q.profit),lab)}</div>
  <div class="tabs">${rp.map((q,k)=>`<button class="${k==i?'on':''}" data-a="ri" data-i="${k}">${ymStr(q)}</button>`).join('')}</div>
  <div class="grid g2" style="margin-bottom:10px">${stat('🛒','blue','Müşteri',fmt(r.cust))}${stat('📈',r.profit>=0?'green':'red','Net kâr',TLK(r.profit),'Marj %'+num(r.net?r.profit/r.net*100:0,1),r.profit>=0?'up':'dn')}${stat('🏪','gold','Şube',String(r.br))}${stat('😊','teal','Memnuniyet',num(r.sat,0))}</div>
  <div class="card">${head('🌊','gold',MONN[r.m]+' '+r.y+' şelale','Net satıştan net kâra')}${waterfall([['Satış',r.net,'tot'],['Mal',r.cogs+r.waste,'out'],['Kom.',r.com,'out'],['Pers.',r.wages,'out'],['Kira',r.rent,'out'],['Fatura',r.util,'out'],['Pazar.',r.mkt,'out'],['Diğer',r.interest+r.other+(r.tax||0),'out'],['Kâr',r.profit,'tot']])}</div>
  <div class="card">${head('📂','purple','Gelir tablosu detayı')}
   ${[['Gelirler',[['Net satış',r.net],['Franchise geliri',r.inc||0]]],['Mal ve zayiat',[['Satılan malın maliyeti',-r.cogs],['Zayiat',-r.waste]]],['İşletme',[['Personel',-r.wages],['Kira',-r.rent],['Faturalar',-r.util],['Komisyon',-r.com],['Dağıtım ve filo',-(r.frt||0)]]],['Finans ve vergi',[['Faiz',-r.interest],['Pazarlama',-r.mkt],['Vergi',-(r.tax||0)]]]].map(g=>{const t=g[1].reduce((a,q)=>a+q[1],0);return `<details class="ex"><summary><b>${g[0]}</b><span class="${t>=0?'pos':'neg'}">${TL(t)}</span></summary>${lst(g[1].map(q=>[q[0],TL(q[1])]))}</details>`}).join('')}</div>`;
  const op=S.branches.filter(b=>b.build<=0&&b.ms);
  if(op.length){
    const prov={},typ={};for(const b of op){const p=GEO.P[b.pi][0];prov[p]=(prov[p]||0)+b.ms.net;typ[BT[b.type].n]=(typ[BT[b.type].n]||0)+b.ms.net}
    const pal=[COL.gold,COL.blue,COL.green,COL.purple,COL.orange,COL.teal,COL.pink,COL.gray];
    const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,7).map((e,k)=>[e[0],e[1],pal[k]]);
    h+=`<div class="card">${head('🏙️','teal','Bu ay şehirlere göre ciro')}${donut(top(prov),{c:String(Object.keys(prov).length),s:'il'})}</div><div class="card">${head('🏪','orange','Bu ay şube türüne göre ciro')}${donut(top(typ),{c:String(op.length),s:'şube'})}</div>`;
    const sorted=op.slice().sort((a,b)=>b.ms.net-a.ms.net),pg=pager('bkbr',sorted.length,6);
    h+=`<div class="card">${head('📋','blue','Şube performansı','Ay başından bugüne')}${sorted.slice(pg.from,pg.to).map(b=>`<div class="qrow"><span>${esc(b.name)}<div class="sub">${fmt(b.ms.cust)} müşteri</div></span><span><b>${TLK(b.ms.net)}</b><div class="sub">brüt marj %${num(b.ms.net?(b.ms.net-b.ms.cogs-b.ms.waste)/b.ms.net*100:0,0)}</div></span></div>`).join('')}${pg.html}</div>`;
  }
  const z=S.day;
  h+=`<div class="card">${head('🧮','gray','Z raporu (son gün)','Zincirin son kapanış özeti')}${lst([['Müşteri',fmt(z.cust)],['Brüt satış',TL(z.gross)],['Net satış',TL(z.net)],['Zayiat',TL(z.waste)],['Kaçan müşteri',fmt(z.lostC)]])}</div>`;
  return h;
}
ACT.ri=el=>{S.sel.ri=+el.dataset.i;render()};
ACT.release=()=>{const v=recvTotal();ask('Blokeyi çöz','Bekleyen '+TL(v)+' erken çekilecek ve komisyon kesilecek.','Çöz',()=>res(releaseBlock(),'Bloke çözüldü.'))};
ACT.salary=()=>res(toggleSalary(),'Maaş bankası güncellendi.');
ACT.loan=el=>{const k=+el.dataset.k,v=Math.min(+el.dataset.v,Math.floor(loanAvail()/10000)*10000),L=LOANS[k],r=loanRate(L),pay=v*r/(1-Math.pow(1+r,-L.mo));ask(L.n,TL(v)+' çekilecek.<br>Aylık taksit ≈ <b>'+TL(pay)+'</b> · '+L.mo+' ay',"Çek",()=>res(takeLoan(k,v),'Kredi hesabınıza yattı.'))};
ACT.repay=el=>{const l=S.loans[+el.dataset.l];ask('Krediyi kapat','Kalan borç '+TL(l.bal)+' ve %1 erken kapama bedeli ödenecek.','Kapat',()=>res(repayLoan(+el.dataset.l),'Kredi kapandı.'))};
ACT.prepay=el=>res(prepayLoan(+el.dataset.l,+el.dataset.v),'Kısmi ödeme yapıldı.');
ACT.ipo=el=>{const p=parseInt(el.dataset.v.slice(1))/100;ask('Halka arz','%'+Math.round(p*100)+' pay satılacak. Tahmini kaynak '+TL(ipoValue()*p*.97),'Onayla',()=>res(doIpo(p),'Halka arz tamamlandı.'))};
