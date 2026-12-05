'use strict';
/* Ana ekran */
function alerts(){
  const a=[];
  if(S.cash<0)a.push(['b','Kasa eksiye düştü ('+TL(S.cash)+'): KMH faizi işliyor. Limit '+TL(kmhLimit())+'.']);
  for(const b of S.branches){
    if(b.build>0){a.push(['i',b.name+' açılışına '+b.build+' gün var.']);continue}
    if(b.off>0)a.push(['b',b.name+' bugün kapalı.']);
    if(b.staff.kasa<reqKasa(b))a.push(['b',b.name+': kasa sayısı yetersiz (önerilen '+reqKasa(b)+'), müşteriler kuyrukta kaybediliyor.']);
    if(b.staff.reyon<reqReyon(b))a.push(['b',b.name+': reyon görevlisi eksik (önerilen '+reqReyon(b)+').']);
    const out=b.hist.length?0:0;
    let low=0;for(let i=0;i<MENU.length;i++)if(b.lost[i]>0)low++;
    if(low>=3)a.push(['b',b.name+': '+low+' üründe stok tükendi, sipariş düzenini (stok gün sayısı) artırın.']);
    if(b.sat<45&&b.hist.length>3)a.push(['b',b.name+': memnuniyet düşük ('+Math.round(b.sat)+').']);
    if(b.morale<40)a.push(['b',b.name+': personel morali düşük, maaş seviyesini yükseltin.']);
  }
  const due=S.pay.filter(p=>p[0]-S.t<=3&&p[0]>=S.t).reduce((x,p)=>x+p[1],0);
  if(due>0)a.push(['i','3 gün içinde '+TL(due)+' tedarikçi ödemesi var.']);
  const di=S.env.di;
  if((S.kdvDue||0)+(S.taxDue||0)>0)a.push(['i','Ayın 26\'sında '+TL((S.kdvDue||0)+(S.taxDue||0))+' vergi ödenecek.']);
  if(S.loans.length){const nx=15-di.d;a.push(['i',S.loans.length+' kredi taksidi ayın 15\'inde ödenir (aylık '+TL(S.loans.reduce((x,l)=>x+l.pay,0))+').'])}
  if(!S.branches.length)a.push(['b','Hiç şubeniz yok! Harita sekmesinden bir dükkân kiralayın.']);
  return a;
}
function rHome(){
  const d=S.day,m=S.mon,lv=level(),nx=nextLvl();
  const todayNet=d.net+S.branches.reduce((x,b)=>x,0);
  const hol=S.env.hol,ram=S.env.ram;
  const rep=S.lastReport;
  const ds=S.dayHist.slice(-30);
  const al=alerts();
  const nb=S.branches.filter(b=>b.build<=0);
  const estPf=S.branches.reduce((x,b)=>x+(b.pf30.length?b.pf30[b.pf30.length-1]:0),0);
  const cashH=S.dayHist.slice(-60).map(x=>x.cash);
  const parts=rep?[['Mal',rep.cogs+rep.waste,COL.orange],['Personel',rep.wages,COL.blue],['Kira',rep.rent,COL.purple],['Pazarlama',rep.mkt,COL.pink],['Diğer',rep.com+rep.util+rep.interest+rep.other,COL.gray]]:null;
  return `<h2>${esc(S.name)}</h2>
  ${hol||ram?`<div class="okbox">${hol?'<b>'+hol[0]+'</b>':''}${hol&&ram?' · ':''}${ram?'Ramazan ayı: iftar saatlerinde yoğunluk':''}</div>`:''}
  <div class="hero"><div class="row sb"><div><small class="sub">Kasa</small><b class="big"${S.cash<0?' style="color:var(--bad)"':''}>${TL(S.cash)}</b></div><div style="text-align:right"><small class="sub">Net varlık</small><div style="font-weight:700">${TLK(netWorth())}</div></div></div>${spark(cashH,COL.gold,46)}<div class="sub">Son 60 gün nakit seyri</div></div>
  <div class="grid g2" style="margin-bottom:10px">
   ${stat('🧾','green','Bugün net satış',TLK(d.net))}${stat('🛒','blue','Bugün müşteri',fmt(d.cust))}
   ${stat('📅','gold','Bu ay net satış',TLK(m.net))}${stat('🏪','purple','Şube',nb.length+(S.branches.length>nb.length?' (+'+(S.branches.length-nb.length)+')':''))}
  </div>
  <div class="cols"><div>
   <div class="card">${head(al.length?'⚠️':'✅',al.length?'orange':'green','Uyarılar ve görevler',al.length?al.length+' madde':'Her şey yolunda')}${al.slice(0,8).map(x=>`<div class="qrow"><span class="dotc ${x[0]=='b'?'w':'i'}"></span><span style="flex:1;margin-left:8px">${esc(x[1])}</span></div>`).join('')}</div>
   <div class="card">${head('📈','gold','Son 30 gün net satış','Çubuğa dokunarak günlük değeri görün')}${barChart(ds.map(x=>x.net),{labels:ds.map(x=>dateInfo(x.t).d),t:'Günlük net satış'})}</div>
  </div><div>
   <div class="card">${head('🗓️','blue',rep?'Son ay · '+MONN[rep.m]+' '+rep.y:'Son ay','Memnuniyet '+(nb.length?Math.round(avgSat()):'–'))}${rep?lst([['Net satış',TLK(rep.net)],['Brüt kâr',TLK(rep.net-rep.cogs-rep.waste)],['Net kâr',`<b style="color:${rep.profit>=0?'var(--ok)':'var(--bad)'}">${TLK(rep.profit)}</b>`],['Müşteri',fmt(rep.cust)]])+donut(parts,{c:TLK(rep.cogs+rep.waste+rep.wages+rep.rent+rep.mkt+rep.com+rep.util+rep.interest+rep.other),s:'gider'}):'<div class="sub">İlk aylık rapor ay sonunda oluşur.</div>'}</div>
   <div class="card">${head('📰','teal','Haberler')}<div class="news">${S.news.slice(0,8).map(n=>{const di=dateInfo(n.t);return `<div><span class="d">${di.d} ${MONN[di.m].slice(0,3)}</span><span class="${n.k}">${esc(n.m)}</span></div>`}).join('')||'<div class="sub">Henüz haber yok.</div>'}</div></div>
  </div></div>`;
}
