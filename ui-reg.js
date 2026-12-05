'use strict';
/* Arayüz: raf ve ürün seçimi, özel markalar, kampanya günleri, bölge etiketleri */
const CATC={Fırın:'#d9a05b',Süt:'#9cc7ee',Kahvaltılık:'#f0c866',['Temel gıda']:'#b98a26',İçecek:'#5a9be0',Atıştırmalık:'#e06fa6',Et:'#ea6a5e',Manav:'#4fc08a',Temizlik:'#3fbfc4',['Hazır gıda']:'#ee8f45',Bebek:'#f3a6c8',['Evcil hayvan']:'#a07be0',Organik:'#7fd18b'};
const hbars=(rows,o)=>{o=o||{};const mx=Math.max(...rows.map(r=>Math.abs(r[1])),1e-9),f=o.f||TLK;
  return `<div class="hb">${rows.map(r=>`<div class="hr"><span class="hn">${r[0]}</span><span class="hbar"><i style="width:${Math.max(2,Math.abs(r[1])/mx*100).toFixed(1)}%;background:${r[1]<0?COL.red:(r[2]||o.c||COL.gold)}"></i></span><b>${f(r[1])}</b></div>`).join('')}</div>`};
function regTag(dp){
  const rf=dp.rf,up={rent:0,inc:1,wage:0,den:1};
  return `<div class="row wr" style="gap:5px;margin:6px 0">${chip('🧭 '+rf.n)}${REGM.map(m=>{const v=rf[m[0]],good=up[m[0]]?v>=1:v<=1,flat=Math.abs(v-1)<.03;return chip(m[2]+' '+m[1]+' ×'+num(v,2),flat?'':good?'ok':'bad')}).join('')}</div><div class="sub">${rf.d}</div>`;
}
const setter=el=>{const v=el.dataset.v;S.sel[el.dataset.k]=isNaN(v)||v===''?v:+v;render()};
ACT.rset=setter;
/* ---------- Şube: raf ve ürün ---------- */
function bShelf(b){
  if(b.build>0)return `<div class="card"><div class="warnbox">🏗️ Dükkân açıldıktan sonra raf ve ürün seçimi yapılır.</div></div>`;
  const v=variety(b),n=activeCount(b),sh=shelfOf(b),fee=shelfFee(b),cm=b.cm,tot=Object.values(cm).reduce((a,q)=>a+q[0],0);
  const cats=CATS.filter(c=>MENU.some(m=>m[2]==c));
  const parts=cats.filter(c=>cm[c]&&cm[c][0]>0).map(c=>[c,cm[c][0],CATC[c]]);
  return `<div class="grid g3" style="margin-bottom:10px">${stat('🧺','teal','Aktif ürün',n+'/'+MENU.length)}${stat('📊','gold','Çeşit endeksi','%'+Math.round(v*100),'popüler ürün payı')}${stat('✨','purple','Niş ürün',nicheCount(b)+'/'+(MENU.length-BASEN))}</div>
  <div class="card">${head('🗺️','blue','Bölge etkisi',b.dp.reg!=null?REGF[b.dp.reg].n:'')}${regTag(b.dp)}</div>
  <div class="card">${head('🏬','teal','Raf düzeni','Değişiklik ücreti '+TL(fee))}
  ${SHELF.map(s=>{const top=Object.entries(s.m).filter(x=>x[1]>1).sort((p,q)=>q[1]-p[1]).slice(0,3).map(x=>x[0]+' +%'+Math.round((x[1]-1)*100)).join(', ');
   return `<div class="qrow"><div><b>${s.ic} ${s.n}</b><div class="sub">${s.d}</div><div class="sub">${top?'Öne çıkan: '+top+' · ':''}zayiat ×${num(s.w,1)}${s.b?' · sepet +%'+Math.round(s.b*100):''}${s.s?' · memnuniyet +'+s.s:''}</div></div>${sh.id==s.id?chip('Seçili','ok'):`<button class="btn sm" data-a="shelf" data-s="${s.id}">Seç</button>`}</div>`}).join('')}
  <div style="margin-top:8px"><button class="btn alt sm" data-a="shelfall" data-s="${sh.id}">Bu düzeni tüm şubelere uygula</button></div></div>
  <div class="card">${head('🛒','green','Ürün ve marka seçimi','Dokunarak markayı aç / kapat')}
  <div class="sub" style="margin-bottom:6px">Her üründe 3 marka var: uygun, klasik, seçkin. Birden çok marka seçilirse talep paylaşılır ve çeşit artar; zengin bölgelerde seçkin, düşük gelirli bölgelerde uygun markalar daha çok satar. Kapatılan markanın stoğu %50 bedelle tasfiye edilir.</div>
  ${cats.map(c=>`<div class="catrow"><b style="color:${CATC[c]}">${c}</b>${GV.map((vs,g)=>MENU[g][2]==c?`<div class="grp"><span class="gn">${g>=BASEN?'✨ ':''}${MENU[g][1].split(' · ')[0]}</span><div class="row wr" style="gap:5px">${vs.map(i=>`<button class="chip${isOn(b,i)?' on':''}" data-a="pton" data-i="${i}">${MENU[i][11]} · ${TL(itemRef(b,i))}</button>`).join('')}</div></div>`:'').join('')}</div>`).join('')}</div>
  <div class="card">${head('🥧','gold','Bu ay kategori payı',TLK(tot))}${parts.length?donut(parts,{c:'Ciro',f:TLK}):'<div class="sub">Henüz veri yok.</div>'}</div>`;
}
ACT.pton=el=>{const b=branchById(S.sel.br);res(toggleItem(b,+el.dataset.i))};
ACT.shelf=el=>{const b=branchById(S.sel.br);res(setShelf(b,el.dataset.s),'Raf düzeni değişti.')};
ACT.shelfall=el=>{const ob=S.branches.filter(b=>b.build<=0&&b.shelf!=el.dataset.s),f=ob.reduce((a,b)=>a+shelfFee(b),0);
  if(!ob.length){toast('Tüm şubelerde bu düzen zaten var.');return}
  ask('Raf düzeni',`${ob.length} şubede değiştirilecek. Toplam ücret ${TL(f)}.`,'Uygula',()=>{let e=null;for(const b of ob){e=setShelf(b,el.dataset.s);if(e)break}res(e,'Raf düzeni uygulandı.')})};
/* ---------- Tedarik: özel markalar ---------- */
function supPl(open,x){
  const sav=catStats().reduce((a,c)=>a+(plLv(c.c)?(c.net-c.gp)/plCost(c.c)*(1-plCost(c.c)):0),0),act=CATS.filter(plLv).length;
  return `<div class="grid g3" style="margin-bottom:10px">${stat('🏷️','pink','Özel marka',act+'/'+CATS.length+' kategori')}${stat('💸','red','Aylık gider',TLK(plMonthly()))}${stat('✅','green','Aylık tasarruf',TLK(sav),'tahmini')}</div>
  <div class="card">${head('ℹ️','blue','Seviyeler','Etki 30 günde tam olur; aylık gider şube sayısıyla artar')}${lst(PLB.slice(1).map((p,i)=>[`<b>${plName(i+1)}</b>`,`Maliyet −%${Math.round((1-p.cost)*100)} · talep ${p.dem>=1?'+':''}${num((p.dem-1)*100,1)}% · kurulum ${TLK(plSetup(i+1))} · aylık ${TLK(p.mo*S.infl)}`]))}</div>
  ${CATS.map(c=>{const l=plLv(c),r=plRamp(c);return `<div class="card">${head('🏷️',CATC[c],c,l?`${plName(l)} · etki %${Math.round(r*100)}`:'Özel marka yok',l?chip('Maliyet ×'+num(plCost(c),3),'ok'):'')}
   <div class="row wr" style="gap:6px">${PLB.map((p,i)=>`<button class="chip${l==i?' on':''}" data-a="plset" data-c="${c}" data-l="${i}">${plName(i)}${i>l?' · '+TLK(plSetup(i)):''}</button>`).join('')}</div></div>`}).join('')}`;
}
ACT.plset=el=>res(setPl(el.dataset.c,+el.dataset.l),'Özel marka güncellendi.');
/* ---------- Pazarlama: kampanya günleri ---------- */
function promoEst(P,cat){
  let w0=0,r1=0,g0=0,g1=0;
  for(const m of MENU){if(cat!='all'&&m[2]!=cat)continue;const w=m[3]*m[6]/100,u=Math.pow(1/P.pf,m[7])*P.uf,cr=m[4]*CRK;w0+=w;r1+=w*P.pf*u;g0+=w*(1-cr);g1+=w*u*(P.pf-cr)}
  return {rev:r1/w0-1,gp:g1/g0-1};
}
function mktPromo(x){
  const id=S.sel.pid||'ind',P=PROMO.find(p=>p.id==id),cat=S.sel.pcat||'all',dur=P.dur.includes(S.sel.pdur)?S.sel.pdur:P.dur[0],e=promoEst(P,cat),fee=promoFee(id,cat);
  const hist=x.ph.slice(-10);
  const pc=n=>(n>=0?'+':'')+num(n*100,0)+'%';
  return `<div class="card">${head('🎯','pink','Yeni kampanya','Ücret '+TL(fee)+' · en fazla 4 eş zamanlı')}
  <div class="row wr" style="gap:6px;margin-bottom:8px">${PROMO.map(p=>`<button class="chip${id==p.id?' on':''}" data-a="rset" data-k="pid" data-v="${p.id}">${p.ic} ${p.n}</button>`).join('')}</div>
  <div class="sub">${P.d}</div>
  <div class="sub" style="margin:8px 0 4px">Kategori</div><div class="row wr" style="gap:5px">${['all',...CATS].map(c=>`<button class="chip${cat==c?' on':''}" data-a="rset" data-k="pcat" data-v="${c}">${c=='all'?'Tüm market':c}</button>`).join('')}</div>
  <div class="sub" style="margin:8px 0 4px">Süre</div><div class="row wr" style="gap:5px">${P.dur.map(d=>`<button class="chip${dur==d?' on':''}" data-a="rset" data-k="pdur" data-v="${d}">${d} gün</button>`).join('')}</div>
  ${lst([['Tahmini ciro etkisi',`<b style="color:var(--${e.rev>=0?'ok':'bad'})">${pc(e.rev)}</b>`],['Tahmini brüt kâr etkisi',`<b style="color:var(--${e.gp>=0?'ok':'bad'})">${pc(e.gp)}</b>`],['Sonrası','2 gün talep −%6 (stok yapma)']])}
  <div style="margin-top:8px"><button class="btn" data-a="pgo" data-d="${dur}">Kampanyayı başlat</button></div></div>
  ${x.pr.length?`<div class="card">${head('📣','green','Süren kampanyalar',x.pr.length+' aktif')}${x.pr.map(p=>{const Q=PROMO.find(q=>q.id==p.id),l=promoLift(p);return `<div class="qrow"><div><b>${Q.ic} ${Q.n}</b> · ${p.cat=='all'?'Tüm market':p.cat}<div class="sub">${p.left} gün kaldı · ciro ${TLK(p.n)} · brüt kâr ${TLK(p.gp)}${l!=null?' · artış '+pc(l):''}</div></div>${chip(p.da+'/'+p.tot+' gün')}</div>`}).join('')}</div>`:''}
  ${hist.length?`<div class="card">${head('📈','gold','Geçmiş kampanyalar','Son '+hist.length+' · ciro artışı')}${barChart(hist.map(p=>Math.max(0,(promoLift(p)||0)*100)),{fmt:v=>num(v,0)+'%',labels:hist.map(p=>PROMO.find(q=>q.id==p.id).n.split(' ')[0]),cols:hist.map(p=>(p.gp>=0?COL.green:COL.orange)),t:'Kampanya ciro artışı'})}
  ${lst(hist.slice(-5).reverse().map(p=>[PROMO.find(q=>q.id==p.id).n+' · '+(p.cat=='all'?'Tüm':p.cat),`${TLK(p.n)} · kâr ${TLK(p.gp-p.fee)}`]))}<div class="sub" style="margin-top:6px">Kâr = brüt kâr − kampanya ücreti.</div></div>`:''}`;
}
ACT.pgo=el=>{const id=S.sel.pid||'ind';res(startPromo(id,S.sel.pcat||'all',+el.dataset.d),'Kampanya başladı.')};
/* ---------- İstatistik sekmesi ---------- */
const HM=[['rent','Kira'],['inc','Satın alma'],['wage','Ücret'],['den','Yoğunluk'],['pf','Şube kârı']];
function heatMap(key){
  const pf={};for(const b of S.branches)if(b.build<=0)pf[b.pi]=(pf[b.pi]||0)+b.pf30.reduce((a,v)=>a+v,0);
  const mx=Math.max(1,...Object.values(pf).map(Math.abs));
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  let svg=`<svg viewBox="${CVB}" role="img" aria-label="Isı haritası">`;
  GEO.P.forEach((p,i)=>{
    let c;
    if(key=='pf'){const v=pf[i];c=v===undefined?'#2a303c':v>=0?`rgb(${mix([60,90,70],[79,192,138],Math.min(1,v/mx)).join(',')})`:`rgb(${mix([90,60,60],[234,106,94],Math.min(1,-v/mx)).join(',')})`}
    else{const vs=REGF.map(r=>r[key]),lo=Math.min(...vs),hi=Math.max(...vs),t=(REGF[REG[i]][key]-lo)/(hi-lo||1);c=`rgb(${mix([46,62,92],[240,200,102],t).join(',')})`}
    svg+=`<path d="${p[4]}" fill="${c}" data-a="prov" data-p="${i}"><title>${p[0]}</title></path>`});
  return svg+'</svg>';
}
function rStats(){
  const subs=[['reg','Bölgeler','🧭','','orange'],['sub','Şubeler','🏪','','blue'],['urn','Ürün ve kategori','🛒','','green'],['kmp','Kampanya ve marka','🏷️','','pink']];
  const R=regionStats(),op=S.branches.filter(b=>b.build<=0);
  return `<h2>İstatistik</h2><div class="grid g3" style="margin-bottom:10px">${stat('🏪','blue','Açık şube',String(op.length))}${stat('🧾','green','30 gün net',TLK(R.reduce((a,g)=>a+g.net,0)))}${stat('💰','gold','30 gün kâr',TLK(R.reduce((a,g)=>a+g.pf,0)))}</div>`+
  split('st',subs,'reg',c=>({reg:stReg,sub:stSub,urn:stUrn,kmp:stKmp}[c])(R,op));
}
function stReg(R){
  const hm=S.sel.hm||'rent',act=R.filter(g=>g.n);
  const lab=r=>r.n.split(' ')[0];
  return `<div class="card">${head('🗺️','orange','Bölge ısı haritası',HM.find(h=>h[0]==hm)[1])}<div class="row wr" style="gap:5px;margin-bottom:8px">${HM.map(h=>`<button class="chip${hm==h[0]?' on':''}" data-a="rset" data-k="hm" data-v="${h[0]}">${h[1]}</button>`).join('')}</div>
  <div class="mapbox" style="margin:0">${heatMap(hm)}</div><div class="legend" style="margin:8px 0 0">${hm=='pf'?`<span><i style="background:#ea6a5e"></i>Zarar</span><span><i style="background:#4fc08a"></i>Kâr</span><span><i style="background:#2a303c"></i>Şube yok</span>`:`<span><i style="background:#2e3e5c"></i>Düşük</span><span><i style="background:#f0c866"></i>Yüksek</span>`}</div></div>
  <div class="card">${head('📋','gold','Bölge katsayıları','Kira, gelir, ücret ve yoğunluk (1,00 = ortalama)')}<div class="scroll-x"><table><tr><th>Bölge</th>${REGM.map(m=>`<th>${m[1]}</th>`).join('')}</tr>${REGF.map(r=>`<tr><td style="color:${r.c}">${r.n}</td>${REGM.map(m=>`<td>×${num(r[m[0]],2)}</td>`).join('')}</tr>`).join('')}</table></div></div>
  ${act.length?`<div class="card">${head('🧾','green','Bölgeye göre 30 gün net satış')}${hbars(act.map(g=>[lab(g.r),g.net,g.r.c]))}</div>
  <div class="card">${head('💰','gold','Bölgeye göre 30 gün kâr')}${hbars(act.map(g=>[lab(g.r),g.pf,g.r.c]))}</div>
  <div class="card">${head('📋','blue','Bölge karşılaştırması')}<div class="scroll-x"><table><tr><th>Bölge</th><th>Şube</th><th>Kâr marjı</th><th>Kira/ciro</th><th>Memnuniyet</th></tr>${act.map(g=>`<tr><td style="color:${g.r.c}">${g.r.n}</td><td>${g.n}</td><td>%${num(g.net?g.pf/g.net*100:0,1)}</td><td>%${num(g.net?g.rent/g.net*100:0,1)}</td><td>${Math.round(g.sat)}</td></tr>`).join('')}</table></div></div>`:`<div class="card"><div class="sub">Şube açıldıkça bölge karşılaştırmaları burada görünür.</div></div>`}`;
}
function stSub(R,op){
  if(!op.length)return `<div class="card"><div class="sub">Açık şubeniz yok.</div></div>`;
  const k=S.sel.sk||'net',S30=b=>({net:b.rev30.reduce((a,v)=>a+v,0),pf:b.pf30.reduce((a,v)=>a+v,0),cust:b.hist.slice(-30).reduce((a,h)=>a+h.cust,0)});
  const rows=op.map(b=>{const s=S30(b);return {b,net:s.net,pf:s.pf,cust:s.cust,mg:s.net?s.pf/s.net:0,sat:b.sat,rr:s.net?b.rent/s.net:0}});
  const K=[['net','Net satış',TLK],['pf','Kâr',TLK],['cust','Müşteri',fmt],['mg','Kâr marjı',v=>'%'+num(v*100,1)],['sat','Memnuniyet',v=>Math.round(v)]];
  const f=K.find(q=>q[0]==k)[2];rows.sort((a,c)=>c[k]-a[k]);
  return `<div class="card">${head('🏆','blue','Şube sıralaması','Son 30 gün')}<div class="row wr" style="gap:5px;margin-bottom:8px">${K.map(q=>`<button class="chip${k==q[0]?' on':''}" data-a="rset" data-k="sk" data-v="${q[0]}">${q[1]}</button>`).join('')}</div>
  ${hbars(rows.slice(0,15).map(r=>[esc(r.b.name.slice(0,14)),r[k],REGF[r.b.dp.reg].c]),{f})}<div class="sub" style="margin-top:6px">Renk bölgeyi gösterir.</div></div>
  <div class="card">${head('📋','gold','Tüm şubeler')}<div class="scroll-x"><table><tr><th>Şube</th><th>Net</th><th>Kâr</th><th>Marj</th><th>Kira/ciro</th><th>Çeşit</th></tr>${rows.map(r=>`<tr><td>${esc(r.b.name.slice(0,16))}</td><td>${TLK(r.net)}</td><td style="color:var(--${r.pf>=0?'ok':'bad'})">${TLK(r.pf)}</td><td>%${num(r.mg*100,1)}</td><td>%${num(r.rr*100,0)}</td><td>${activeCount(r.b)}</td></tr>`).join('')}</table></div></div>`;
}
function stUrn(R,op){
  const cs=catStats(),sold=MENU.map((m,i)=>[m[1],S.branches.reduce((a,b)=>a+(b.sold[i]||0),0),CATC[m[2]]]).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const shn={};for(const b of op)shn[b.shelf]=(shn[b.shelf]||0)+1;
  return `<div class="card">${head('🥧','gold','Kategori payı','Bu ay (veya geçen ay)')}${cs.length?donut(cs.map(c=>[c.c,c.net,CATC[c.c]]),{c:'Ciro',f:TLK}):'<div class="sub">Henüz veri yok.</div>'}</div>
  ${cs.length?`<div class="card">${head('📈','green','Kategori brüt marjı')}${hbars(cs.slice().sort((a,b)=>b.mg-a.mg).map(c=>[c.c+(plLv(c.c)?' 🏷️':''),c.mg*100,CATC[c.c]]),{f:v=>'%'+num(v,1)})}</div>`:''}
  <div class="card">${head('🛒','blue','En çok satan ürünler','Bugün, adet')}${hbars(sold,{f:fmt})}</div>
  ${op.length?`<div class="card">${head('🧺','teal','Ürün çeşidi (şube)')}${hbars(op.map(b=>[esc(b.name.slice(0,14)),activeCount(b),REGF[b.dp.reg].c]),{f:v=>v+' ürün'})}</div>
  <div class="card">${head('🏬','purple','Raf düzenleri')}${hbars(SHELF.map(s=>[s.ic+' '+s.n.split(' ')[0],shn[s.id]||0,COL.purple]),{f:v=>v+' şube'})}</div>`:''}`;
}
function stKmp(R,op){
  const x=xEnsure(),h=x.ph,fee=h.reduce((a,p)=>a+p.fee,0),gp=h.reduce((a,p)=>a+p.gp,0),act=CATS.filter(plLv);
  const by={};for(const p of h){const q=by[p.id]||(by[p.id]={n:0,gp:0,fee:0,l:[]});q.n++;q.gp+=p.gp;q.fee+=p.fee;const l=promoLift(p);if(l!=null)q.l.push(l)}
  return `<div class="grid g3" style="margin-bottom:10px">${stat('🎯','pink','Kampanya',String(h.length),x.pr.length+' sürüyor')}${stat('💸','red','Toplam ücret',TLK(fee))}${stat('💰','green','Net katkı',TLK(gp-fee),'brüt kâr − ücret')}</div>
  <div class="card">${head('📈','pink','Kampanya türü karşılaştırması')}${Object.keys(by).length?`<div class="scroll-x"><table><tr><th>Tür</th><th>Adet</th><th>Ort. artış</th><th>Net kâr</th></tr>${PROMO.filter(p=>by[p.id]).map(p=>{const q=by[p.id],l=q.l.length?q.l.reduce((a,v)=>a+v,0)/q.l.length:null;return `<tr><td>${p.ic} ${p.n}</td><td>${q.n}</td><td>${l==null?'-':(l>=0?'+':'')+num(l*100,0)+'%'}</td><td style="color:var(--${q.gp-q.fee>=0?'ok':'bad'})">${TLK(q.gp-q.fee)}</td></tr>`}).join('')}</table></div>`:'<div class="sub">Henüz biten kampanya yok. Pazarlama › Kampanya günleri.</div>'}</div>
  ${h.length>1?`<div class="card">${head('📉','gold','Kampanya kârı (ücret sonrası)')}${barChart(h.slice(-12).map(p=>Math.max(0,p.gp-p.fee)),{labels:h.slice(-12).map(p=>fdate(p.t)),t:'Kampanya kârı'})}</div>`:''}
  <div class="card">${head('🏷️','pink','Özel markalar',act.length+' kategori')}${act.length?hbars(act.map(c=>[c,(1-plCost(c))*100,CATC[c]]),{f:v=>'−%'+num(v,1)+' maliyet'}):'<div class="sub">Henüz özel marka yok. Tedarik › Özel markalar.</div>'}</div>`;
}
