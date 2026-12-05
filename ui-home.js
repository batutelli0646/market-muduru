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
  return `<h2>${esc(S.name)}</h2>
  ${hol||ram?`<div class="okbox">📅 ${hol?'<b>'+hol[0]+'</b>':''}${hol&&ram?' · ':''}${ram?'Ramazan ayı: iftar saatlerinde yoğunluk':''}</div>`:''}
  <div class="grid g2" style="margin-bottom:10px">
   ${kpi('Kasa',TLK(S.cash),S.cash<0?'dn':'')}${kpi('Net varlık',TLK(netWorth()))}
   ${kpi('Bugün net satış',TLK(d.net))}${kpi('Bugün müşteri',fmt(d.cust))}
   ${kpi('Bu ay net satış',TLK(m.net))}${kpi('Şube sayısı',nb.length+(S.branches.length>nb.length?' (+'+(S.branches.length-nb.length)+' inşaat)':''))}
   ${kpi('Ort. memnuniyet',nb.length?Math.round(avgSat()):'–')}${kpi('Sıralama','#'+myRank('rev')+' / '+(S.rivals.length+1))}
  </div>
  <div class="card"><div class="row sb"><h3>Prestij seviyesi ${lv}</h3><span class="sub">${nx?fmt(S.pts)+' / '+fmt(nx):'Maksimum seviye'}</span></div>${nx?bar(S.pts-PLV[lv-1],nx-PLV[lv-1]):bar(1,1)}</div>
  <div class="cols"><div>
   <div class="card"><h3>Uyarılar ve görevler</h3>${al.length?al.slice(0,9).map(x=>`<div class="qrow"><span class="${x[0]=='b'?'chip warn':'chip'}">${x[0]=='b'?'!':'i'}</span><span style="flex:1;margin-left:8px">${esc(x[1])}</span></div>`).join(''):'<div class="sub">Her şey yolunda.</div>'}</div>
   <div class="card"><h3>Son 30 gün net satış</h3>${barChart(ds.map(x=>x.net),{labels:ds.map(x=>dateInfo(x.t).d),t:'Günlük net satış'})}</div>
  </div><div>
   <div class="card"><h3>Son ay</h3>${rep?lst([['Dönem',MONN[rep.m]+' '+rep.y],['Net satış',TLK(rep.net)],['Brüt kâr',TLK(rep.net-rep.cogs-rep.waste)],['Net kâr',`<b style="color:${rep.profit>=0?'var(--ok)':'var(--bad)'}">${TLK(rep.profit)}</b>`],['Müşteri',fmt(rep.cust)]]):'<div class="sub">İlk aylık rapor ay sonunda hazırlanır.</div>'}</div>
   <div class="card"><h3>Haberler</h3><div class="news">${S.news.slice(0,10).map(n=>{const di=dateInfo(n.t);return `<div><span class="d">${di.d} ${MONN[di.m].slice(0,3)}</span><span class="${n.k}">${esc(n.m)}</span></div>`}).join('')||'<div class="sub">Henüz haber yok.</div>'}</div></div>
  </div></div>`;
}
