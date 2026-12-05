'use strict';
/* Harita: il → ilçe, ilçe kartı, dükkân listeleri, yer gezme, şube açma */
const CVB='0 -16 752 326';
function provBranchCount(){const c={};for(const b of S.branches)c[b.pi]=(c[b.pi]||0)+1;return c}
function popStr(n){return n>=1e6?num(n/1e6,2)+' Mn':Math.round(n/1000)+' B'}
function rMap(){
  if(S.country!='tr')return lockBox('🌍','Bu ülke kilitli','Yurt dışı pazarlar prestij seviyesi arttıkça açılır.');
  return S.sel.prov==null?rCountry():rProvince();
}
function rCountry(){
  const cnt=provBranchCount();
  const tot=S.branches.length;
  let svg=`<svg viewBox="${CVB}" role="img" aria-label="Türkiye haritası">`;
  GEO.P.forEach((p,i)=>{
    const c=cnt[i]||0;const fill=c==0?'#2a303c':c<2?'#b98a26':c<5?'#d6a53a':'#f0c866';
    svg+=`<path d="${p[4]}" fill="${fill}" data-a="prov" data-p="${i}"><title>${p[0]}${c?' · '+c+' şube':''}</title></path>`;
  });
  GEO.P.forEach((p,i)=>{if(cnt[i])svg+=`<text x="${p[2]}" y="${p[3]+3}">${cnt[i]}</text>`});
  svg+='</svg>';
  const rows=Object.keys(cnt).map(i=>[GEO.P[i][0],cnt[i]]).sort((a,b)=>b[1]-a[1]);
  return `<h2>Türkiye Haritası</h2>
  <div class="sub" style="margin:-4px 0 8px">Bir ile dokunun, sonra ilçeyi seçip dükkân arayın. Altın renkli iller şubelerinizin bulunduğu yerlerdir.</div>
  <div class="mapbox">${svg}</div>
  <div class="legend"><span><i style="background:#2a303c"></i>Şube yok</span><span><i style="background:#b98a26"></i>1 şube</span><span><i style="background:#d6a53a"></i>2–4</span><span><i style="background:#f0c866"></i>5+</span></div>
  <div class="card"><h3>Şube dağılımı (${tot})</h3>${rows.length?rows.map(r=>`<div class="qrow"><span>${r[0]}</span><b>${r[1]}</b></div>`).join(''):'<div class="sub">Henüz şubeniz yok.</div>'}</div>
  <div class="card"><h3>Hızlı il seçimi</h3><select data-i="provsel"><option value="">İl seçin…</option>${GEO.P.map((p,i)=>`<option value="${i}">${String(p[1]).padStart(2,'0')} ${p[0]}</option>`).join('')}</select></div>`;
}
function rProvince(){
  const pi=S.sel.prov,P=GEO.P[pi],cls=PCLS[P[0]]||'D';
  const owned={};for(const b of S.branches)if(b.pi==pi)owned[b.di]=(owned[b.di]||0)+1;
  const sd=S.sel.dist;
  let svg=`<svg viewBox="-6 -6 ${P[5]+12} ${P[6]+12}" role="img" aria-label="${P[0]} ilçeleri">`;
  P[7].forEach((d,i)=>{
    const dp=dprof(pi,i),lk=distLocked(dp);
    svg+=`<path d="${d[1]}" fill="${TIERC[dp.tn]}" fill-opacity="${lk?.28:.92}" class="${sd==i?'sel':''}" ${owned[i]?'stroke="#fff" stroke-width="1.4"':''} data-a="dist" data-d="${i}"><title>${d[0]} · ${dp.tn}${lk?' · kilitli':''}</title></path>`;
  });
  P[7].forEach((d,i)=>{if(owned[i])svg+=`<text x="${d[2]}" y="${d[3]+4}" style="font-size:${Math.max(14,P[5]/45)}px">🏪${owned[i]>1?owned[i]:''}</text>`});
  svg+=distLabels(P)+'</svg>';
  const sort=S.sel.dsort||'ad';
  const list=P[7].map((d,i)=>({i,d,dp:dprof(pi,i)}));
  list.sort((a,b)=>sort=='trafik'?b.dp.traffic-a.dp.traffic:sort=='kira'?a.dp.rentm2-b.dp.rentm2:sort=='ogr'?b.dp.student-a.dp.student:a.d[0].localeCompare(b.d[0],'tr'));
  return `<div class="row sb"><h2>${P[0]} <span class="sub">(${String(P[1]).padStart(2,'0')}) · ${P[7].length} ilçe</span></h2><button class="btn alt sm" data-a="provback">← Türkiye</button></div>
  <div class="mapbox">${svg}</div>
  <div class="legend">${TIERS.map(t=>`<span><i style="background:${TIERC[t]}"></i>${t}</span>`).join('')}<span>🏪 şubeniz</span><span>Soluk: prestij ile açılır</span></div>
  ${sd!=null?rDistCard(pi,sd):'<div class="card"><div class="sub">Haritadan ya da aşağıdaki listeden bir ilçe seçin.</div></div>'}
  <div class="tabs">${[['ad','Ad'],['trafik','Trafik'],['kira','Kira'],['ogr','Öğrenci']].map(x=>`<button class="${sort==x[0]?'on':''}" data-a="dsort" data-s="${x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="card scroll-x"><table><tr><th>İlçe</th><th>Semt</th><th>Trafik</th><th>Kira/m²</th><th>Öğr.</th><th></th></tr>
  ${list.map(x=>`<tr data-a="dist" data-d="${x.i}" style="cursor:pointer"><td>${esc(x.d[0])}</td><td style="color:${TIERC[x.dp.tn]}">${x.dp.tn}</td><td>${x.dp.traffic}</td><td>${TL(x.dp.rentm2)}</td><td>%${x.dp.student}</td><td>${owned[x.i]?'🏪'+owned[x.i]:distLocked(x.dp)?'🔒':''}</td></tr>`).join('')}</table></div>`;
}
function rDistCard(pi,di){
  const dp=dprof(pi,di),P=GEO.P[pi],lk=distLocked(dp),type=S.sel.ot||'mahalle';
  const mine=branchesIn(pi,di);
  const ins=S.insp[pi+'/'+di];
  const tb=typeBlock(type,dp);
  const tchips=BTK.map(k=>{const bl=typeBlock(k,dp);return `<button class="chip${type==k?' on':''}${bl?' bad':''}" data-a="otype" data-t="${k}" style="${bl?'opacity:.6':''}">${BT[k].ic} ${BT[k].n}</button>`}).join(' ');
  let lst='';
  if(lk)lst=`<div class="warnbox">🔒 ${lk}</div>`;
  else if(tb)lst=`<div class="warnbox">⚠ ${BT[type].n}: ${tb}</div>`;
  else lst=LISTQ.map((q,i)=>{const o=openQuote(type,dp,i);return `<div class="card" style="margin:0 0 8px"><div class="row sb"><b>${q.n}</b><span class="chip">${BT[type].m2} m²</span></div>
   ${lst2([['Aylık kira',TL(o.rent)],['Trafik etkisi',(q.t>0?'+':'')+q.t+' puan'],['Toplam kurulum',TL(o.total)],['Açılış süresi',o.build+' gün']])}
   <div style="margin-top:6px"><button class="btn sm" data-a="rent" data-q="${i}">Kirala ve aç</button></div></div>`}).join('');
  let est='';
  if(ins!=null&&!lk&&!tb){const e=estimate(pi,di,type,1);est=`<div class="okbox">🔎 Yer gezildi: günlük tahmini müşteri <b>${fmt(e.lo)}–${fmt(e.hi)}</b>, aylık ciro yaklaşık <b>${TLK(e.rev[0]*30)}–${TLK(e.rev[1]*30)}</b>. Rakip market: ${dp.rivals}.</div>`}
  return `<div class="card hl"><div class="row sb"><h3 style="font-size:16px;margin:0">${esc(dp.name)} <span class="sub">${P[0]}</span></h3>${chip(dp.tn,'')}</div>
  <div class="grid g4" style="margin:8px 0">${kpi('Nüfus',popStr(dp.pop))}${kpi('Trafik',dp.traffic)}${kpi('Semt skoru',dp.semt)}${kpi('Rakip market',dp.rivals)}${kpi('Öğrenci',pct(dp.student/100,0))}${kpi('Ofis',pct(dp.office/100,0))}${kpi('Kira ₺/m²',TL(dp.rentm2))}${kpi('Fiyat düzeyi',(dp.lev>=1?'+':'')+num((dp.lev-1)*100,0)+'%')}</div>
  ${dp.coast?'<div class="sub">🌊 Kıyı ilçesi</div>':''}
  ${mine.length?`<div class="sub" style="margin:6px 0">Şubeleriniz: ${mine.map(b=>`<a href="#" data-a="openb" data-b="${b.id}" style="color:var(--gold)">${esc(b.name)}</a>`).join(', ')}</div>`:''}
  ${ins==null&&!lk?`<button class="btn alt sm" data-a="inspect">🔎 Yer gez (${TL(inspectCost(dp))})</button>`:''}
  <h3 style="margin:10px 0 6px">Şube tipi</h3><div class="row wr" style="gap:5px">${tchips}</div>
  <div class="sub" style="margin:6px 0 8px">${BT[type].desc}${BT[type].need?' · Koşul: '+BT[type].need:''}</div>
  ${est}<h3 style="margin:6px 0">Kiralık dükkânlar</h3>${lst}</div>`;
}
function lst2(a){return lst(a)}
ACT.prov=el=>{S.sel.prov=+el.dataset.p;S.sel.dist=null;render(true)};
ACT.provback=()=>{S.sel.prov=null;S.sel.dist=null;render(true)};
ACT.dist=el=>{S.sel.dist=+el.dataset.d;render();const c=$('#view .card.hl');if(c)c.scrollIntoView({block:'nearest',behavior:'smooth'})};
ACT.dsort=el=>{S.sel.dsort=el.dataset.s;render()};
ACT.otype=el=>{S.sel.ot=el.dataset.t;render()};
CHG.provsel=el=>{if(el.value!=='')ACT.prov({dataset:{p:el.value}})};
ACT.inspect=()=>{const pi=S.sel.prov,di=S.sel.dist;res(inspect(pi,di),'Yer gezildi.')};
ACT.openb=el=>{S.sel.tab='subeler';S.sel.br=+el.dataset.b;S.sel.bs=0;render(true)};
ACT.rent=el=>{
  const pi=S.sel.prov,di=S.sel.dist,type=S.sel.ot||'mahalle',qi=+el.dataset.q,dp=dprof(pi,di);
  const o=openQuote(type,dp,qi);
  ask('Dükkânı kirala',lst([['Şube tipi',BT[type].ic+' '+BT[type].n],['Yer',P0(pi)+' / '+esc(dp.name)+' · '+LISTQ[qi].n],['Dekorasyon ve kurulum',TL(o.fit)],['Depozito (3 kira)',TL(o.dep)],['İlk stok (3 gün)',TL(o.stock)],['Ruhsat ve harçlar',TL(30000*S.infl)],['Toplam',`<b>${TL(o.total)}</b>`],['Kasadaki para',TL(S.cash)]])+`<label class="f" style="margin-top:8px"><span>Şube adı</span><input type="text" id="bname" maxlength="32" value="${esc(dp.prov+' '+dp.name+' '+BT[type].n.split(' ')[0])}"></label>`,'Kirala',snap=>{
    const nm=snap&&snap.querySelector('#bname')?snap.querySelector('#bname').value:null;
    if(res(openBranch(pi,di,type,qi,nm),'Sözleşme imzalandı!')){S.sel.tab='subeler';S.sel.br=S.branches[S.branches.length-1].id;S.sel.bs=0;render(true)}
  });
};
function P0(pi){return GEO.P[pi][0]}
