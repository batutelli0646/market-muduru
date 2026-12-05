'use strict';
/* Platform, Tedarik, Pazarlama sekmeleri */
function rPlatform(){
  const open=S.branches.filter(b=>b.build<=0);
  const onl=open.reduce((a,b)=>a+b.day.onl,0);
  return `<h2>Platform</h2><div class="sub" style="margin:-4px 0 8px">Sipariş platformlarına şube bazında katılın. Her şubede kurye gerekir; bir kurye saatte yaklaşık 3 sipariş taşır. Komisyon her siparişten kesilir, ödeme 7 günde gelir.</div>
  <div class="grid g2" style="margin-bottom:10px">${kpi('Bugünkü online sipariş',fmt(onl))}${kpi('Kurye filosu yatırımı',S.inv.kurye?'Var (−%20 komisyon)':'Yok')}</div>
  ${PLAT.map(p=>{const lk=level()<p.pr+1;return `<div class="card${lk?' lock':''}"><div class="row sb"><b>${p.n}</b>${lk?chip('🔒 Seviye '+(p.pr+1),'bad'):chip('Komisyon '+pct(p.com*(S.inv.kurye?.8:1),0),'')}</div><div class="sub">${p.d}</div>
   ${lk?'':open.length?`<div style="margin-top:6px">${open.map(b=>`<div class="qrow"><span>${esc(b.name)} <span class="sub">· kurye ${b.staff.kurye}</span></span><button class="chip${b.plat[p.id]?' on':''}" data-a="plat" data-b="${b.id}" data-p="${p.id}">${b.plat[p.id]?'Açık':'Kapalı'}</button></div>`).join('')}</div>`:'<div class="sub" style="margin-top:6px">Açık şubeniz yok.</div>'}</div>`}).join('')}`;
}
ACT.plat=el=>{const b=branchById(+el.dataset.b);res(togglePlat(b,el.dataset.p))};
