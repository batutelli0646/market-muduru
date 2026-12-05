'use strict';
/* Pazarlama: Sosyal medya, Dijital reklam, Açık hava, TV reklamı, Influencer */
function rMarketing(){
  const x=xEnsure(),subs=[['sos','Sosyal medya','📱','','pink'],['dig','Dijital reklam','💻','','blue'],['out','Açık hava','🪧','','orange'],['tv','TV reklamı','📺','','purple'],['inf','Influencer','🤳','','teal'],['kmp','Kampanya günleri','🎯','','green']];
  return `<h2>Pazarlama</h2><div class="grid g3" style="margin-bottom:10px">${stat('📈','gold','Bilinirlik','%'+num(S.aw,1),'Talep +%'+num(S.aw*.41,1))}${stat('👥','pink','Takipçi',fmt(Math.round(x.so.fol)))}${stat('🎯','green','Aktif kampanya',String(S.mkt.length))}</div>`+
  split('mkt',subs,'sos',c=>c=='sos'?mktSocial(x):c=='kmp'?mktPromo(x):mktGroup(c));
}
function campCard(M){
  const lk=level()<M.pr+1,act=S.mkt.find(q=>q.id==M.id);
  const gain=M.aw?'+'+num(M.aw*(1+S.dept.pazarlama*.06),1)+' puan bilinirlik':'Memnuniyet +4, müşteri +%4';
  const ic={dig:'💻',out:'🪧',tv:'📺',inf:'🤳'}[M.g];
  return `<div class="card${lk?' lock':''}">${head(ic,lk?'gray':({dig:'blue',out:'orange',tv:'purple',inf:'teal'})[M.g],M.n,M.d,lk?chip('🔒 Seviye '+(M.pr+1),'bad'):act?chip('Sürüyor · '+act.left+' gün','ok'):chip(TLK(mktCost(M))))}
   <div class="rg"><div><small>Süre</small><b>${M.days} gün</b></div><div><small>Etki</small><b style="font-size:12px">${gain}</b></div>${M.fol?`<div><small>Takipçi</small><b>+${fmt(M.fol)}</b></div>`:''}</div>
   ${lk||act?'':`<div style="margin-top:8px"><button class="btn sm" data-a="mkt" data-m="${M.id}">Başlat</button></div>`}</div>`;
}
const mktGroup=g=>MKT.filter(m=>m.g==g).map(campCard).join('')+(g=='dig'?`<div class="card"><div class="sub">Tek bir mahalleyi hedeflemek için şube detayındaki "Dükkân ve POS" sekmesinden mahalle reklamlarını kullanın.</div></div>`:'');
function mktSocial(x){
  const so=x.so,A=AGENCY[so.ag];
  return `<div class="hero"><small class="sub">Takipçi sayısı</small><b class="big">${fmt(Math.round(so.fol))}</b><div class="sub">Talep +%${num(Math.min(.06,so.fol/5e6)*100,1)} · memnuniyet +${num(Math.min(3,so.fol/400000),1)}</div></div>
  <div class="card">${head('📝','pink','Günlük paylaşım','Her gün içerik üretin: takipçi ve bilinirlik artar. Günlük '+TL(postCost()),`<button class="chip${so.post?' on':''}" data-a="post">${so.post?'Açık':'Kapalı'}</button>`)}
   <div class="sub">${so.post?so.days+' gündür paylaşım yapılıyor.':'Paylaşım yapılmazsa takipçiler yavaşça kaybolur.'}</div></div>
  <div class="card">${head('🏢','blue','Ajans','Büyüme çarpanı ×'+A.g+' · aylık '+TLK(A.m*S.infl))}${AGENCY.map((a,k)=>{const lk=level()<(a.pr||0)+1;return `<div class="offer"><div><b>${a.n}</b><div class="sub">×${a.g} büyüme · ${a.m?TLK(a.m*S.infl)+'/ay':'ücretsiz'}</div></div>${so.ag==k?chip('✔ Aktif','ok'):`<button class="btn sm alt" data-a="agency" data-k="${k}" ${lk?'disabled':''}>${lk?'Sv.'+((a.pr||0)+1):'Seç'}</button>`}</div>`}).join('')}</div>
  <div class="card"><div class="sub">Reklam ve influencer kampanyaları da takipçi kazandırır. Takipçi tabanı geniş olan markanın kampanyaları daha verimli çalışır.</div></div>`;
}
ACT.mkt=el=>{res(buyMkt(el.dataset.m),'Kampanya başladı.')};
ACT.post=()=>{const so=xEnsure().so;so.post=!so.post;render()};
ACT.agency=el=>res(setAgency(+el.dataset.k),'Ajans değişti.');
