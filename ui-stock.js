'use strict';
/* Arayüz: şube depo ve raf, Tedarik › Depo ve raf, Tedarik › Marka anlaşmaları */
const pcol=v=>v>.92?'var(--bad)':v>.75?'var(--warn)':'var(--ok)';
const fillBar=(v,c)=>`<span class="hbar"><i style="width:${Math.min(100,v*100).toFixed(0)}%;background:${c||pcol(v)}"></i></span>`;
function bDepo(b){
  if(b.build>0)return `<div class="card"><div class="warnbox">🏗️ Dükkân açıldıktan sonra depo ve raf yönetilir.</div></div>`;
  const sc=shelfCap(b),dc=depoCap(b),su=shelfUsed(b),du=depoUsed(b),ib=inboundVol(b),sh=areaShare(b),dl=b.dl||0;
  const catUse={};for(let i=0;i<MENU.length;i++)if(b.st[i]>0)catUse[MENU[i][2]]=(catUse[MENU[i][2]]||0)+b.st[i]*vol(i);
  const exp=[];for(const k in b.lt)for(const l of b.lt[k])if(l[0]-S.t<=2)exp.push([+k,l[0]-S.t,l[1]+l[2]]);exp.sort((p,q)=>p[1]-q[1]);
  const nxt=dl<DLV.length-1?DLV[dl+1]:null;
  return `<div class="grid g3" style="margin-bottom:10px">${stat('🧺','teal','Raf doluluk','%'+Math.round(su/sc*100))}${stat('📦','orange','Depo doluluk','%'+Math.round(du/dc*100),ib>0?'+%'+Math.round(ib/dc*100)+' yolda':'')}${stat('⏳','red','SKT riski',String(Math.round(exp.reduce((a,e)=>a+e[2],0)))+' adet','2 gün içinde')}</div>
  <div class="card">${head('📦','orange',DLV[dl].n,'Hacim '+fmt(dc)+' birim · alım bu sınırı aşamaz')}<div class="sub">Sipariş, depoda boş yer kadar verilir; dolu depo yeni sipariş almaz. Depodan rafa dizme reyon ve depo görevlilerinin hızıyla yapılır.</div>
   <div style="margin-top:8px">${nxt?`<button class="btn sm" data-a="dlup">⬆ ${nxt.n} (${TL(Math.round(b.fit*nxt.c/1000)*1000)})</button>`:chip('En üst seviye','ok')}</div></div>
  <div class="card">${head('🧺','teal','Reyon alanı','Kategoriye ayrılan raf payı')}
  ${Object.keys(sh).sort((p,q)=>sh[q]-sh[p]).map(c=>{const cap=sc*sh[c],use=(catUse[c]||0)/cap;return `<div class="qrow"><div style="flex:1"><b style="color:${CATC[c]}">${c}</b><div class="row" style="gap:8px;align-items:center"><div class="hb" style="flex:1"><div class="hr" style="grid-template-columns:1fr 38px;margin:2px 0">${fillBar(use)}<b>%${Math.round(use*100)}</b></div></div></div><div class="sub">Payı %${Math.round(sh[c]*100)}</div></div><span class="step"><button data-a="area" data-c="${c}" data-d="-1">−</button><b>${b.ar[c]||1}</b><button data-a="area" data-c="${c}" data-d="1">+</button></span></div>`}).join('')}
  <div class="sub" style="margin-top:6px">Alan arttırılan kategori rafa daha çok ürün sığdırır (satış tavanı yükselir); diğerleri küçülür.</div></div>
  <div class="card">${head('📅','blue','Raf stoğu','Rafta tutulacak gün sayısı')}<div class="row sb"><span>Raf hedefi</span><span class="step"><button data-a="shd" data-d="-1">−</button><b>${num(b.shd,1)} gün</b><button data-a="shd" data-d="1">+</button></span></div></div>
  <div class="card">${head('🏷️','red','SKT yönetimi','Taze ürünler partiler hâlinde tutulur, en eski önce satılır')}
  <div class="row sb"><span>Son günü kalanlara %35 indirim</span><button class="btn sm ${b.mk?'':'alt'}" data-a="mk">${b.mk?'Açık':'Kapalı'}</button></div>
  ${exp.length?lst(exp.slice(0,8).map(e=>[MENU[e[0]][1],`${e[2]>=1?Math.round(e[2]):0} adet · ${e[1]<=0?'bugün':e[1]+' gün'}`])):'<div class="sub" style="margin-top:6px">Yakın tarihli ürün yok.</div>'}</div>`;
}
ACT.dlup=()=>{const b=branchById(S.sel.br);res(upgDepo(b),'Depo büyütüldü.')};
ACT.area=el=>{const b=branchById(S.sel.br),c=el.dataset.c;b.ar[c]=clamp((b.ar[c]||1)+(+el.dataset.d),1,6);b.sttD=-1;render()};
ACT.shd=el=>{const b=branchById(S.sel.br);b.shd=clamp(Math.round((b.shd+(+el.dataset.d)*.5)*2)/2,.5,3);b.sttD=-1;render()};
ACT.mk=()=>{const b=branchById(S.sel.br);b.mk=b.mk?0:1;render()};
/* ---- Tedarik › Depo ve raf (tüm şubeler) ---- */
function supDepoRaf(open){
  if(!open.length)return `<div class="card"><div class="sub">Açık şubeniz yok.</div></div>`;
  const rows=open.map(b=>({b,s:shelfUsed(b)/shelfCap(b),d:depoUsed(b)/depoCap(b)}));
  const exp=open.reduce((a,b)=>{for(const k in b.lt)for(const l of b.lt[k])if(l[0]-S.t<=2)a+=(l[1]+l[2])*b.ac[+k];return a},0);
  return `<div class="grid g3" style="margin-bottom:10px">${stat('📦','orange','Depo ort.','%'+Math.round(rows.reduce((a,r)=>a+r.d,0)/rows.length*100))}${stat('🧺','teal','Raf ort.','%'+Math.round(rows.reduce((a,r)=>a+r.s,0)/rows.length*100))}${stat('⏳','red','SKT riski',TLK(exp),'2 gün')}</div>
  <div class="card">${head('📦','orange','Depo doluluğu','Alım sınırı depo hacmidir')}${hbars(rows.map(r=>[esc(r.b.name.slice(0,14)),r.d*100,pcol(r.d)]),{f:v=>'%'+Math.round(v)})}</div>
  <div class="card">${head('🧺','teal','Raf doluluğu')}${hbars(rows.map(r=>[esc(r.b.name.slice(0,14)),r.s*100,pcol(r.s)]),{f:v=>'%'+Math.round(v)})}</div>
  <div class="card">${head('💸','red','Bu ay zayiat',TLK(S.mon.waste))}<div class="sub">Süresi dolan partiler zayiat sayılır. Soğuk hava deposu ömrü %50 uzatır; raf düzeni ve depo görevlisi sayısı da etkiler.</div></div>
  <div class="card">${head('🛒','blue','Adet indirimi','Tek satırda büyük alım daha ucuz')}${lst([['80+ adet','−%1,5'],['250+ adet','−%3'],['600+ adet','−%5']])}<div class="sub" style="margin-top:6px">Stok gün sayısını artırmak sipariş satırlarını büyütür ama depoyu doldurur ve SKT riskini artırır.</div></div>`;
}
/* ---- Tedarik › Marka anlaşmaları ---- */
function supBrand(open,x){
  const f=S.sel.bcat||'Hepsi',cats=['Hepsi',...CATS.filter(c=>MENU.some((m,i)=>i<NB&&m[2]==c))];
  const act=Object.keys(x.bc);
  return `<div class="card">${head('🤝','purple','Marka anlaşmaları','Taahhüt verin, alımda indirim alın')}<div class="sub">Süre boyunca bu üründeki tüm markaların alımına indirim uygulanır. Aylık taahhüt edilen adet alınmazsa eksik adet için ceza ödenir.</div></div>
  ${act.length?`<div class="card">${head('✅','green','Aktif anlaşmalar',act.length+'')}${act.map(g=>{const c=x.bc[g];return `<div class="qrow"><div><b>${MENU[g][1].split(' · ')[0]}</b><div class="sub">−%${Math.round(c.d*100)} · ${c.left} ay kaldı · bu ay ${fmt(c.got)}/${fmt(c.need)} adet</div></div>${fillBar(Math.min(1,c.got/Math.max(1,c.need)),COL.green)}</div>`}).join('')}</div>`:''}
  <div class="tabs">${cats.map(c=>`<button class="${f==c?'on':''}" data-a="rset" data-k="bcat" data-v="${c}">${c}</button>`).join('')}</div>
  ${GV.map((v,g)=>g<NB&&(f=='Hepsi'||MENU[g][2]==f)&&!x.bc[g]?`<div class="card">${head('🏷️',CATC[MENU[g][2]],MENU[g][1].split(' · ')[0],v.map(i=>MENU[i][11]).join(' · '))}
   <div class="row wr" style="gap:6px">${BCT.map((t,k)=>`<button class="chip" data-a="bcsign" data-g="${g}" data-k="${k}">${t.mo} ay · −%${Math.round(t.d*100)}</button>`).join('')}</div></div>`:'').join('')}`;
}
ACT.bcsign=el=>res(signBc(+el.dataset.g,+el.dataset.k),'Anlaşma imzalandı.');
