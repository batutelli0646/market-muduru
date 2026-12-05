'use strict';
/* Başlangıç: kurulum ekranı, açılış, servis çalışanı */
const IN={name:'Yıldız Market',owner:'',pi:GEO.P.findIndex(p=>p[0]=='Konya'),di:-1,lq:1};
function introDists(pi){return GEO.P[pi][7].map((d,i)=>({i,d,dp:dprof(pi,i)})).filter(x=>!distLocked(x.dp)).sort((a,b)=>a.d[0].localeCompare(b.d[0],'tr'))}
function showIntro(){
  if(!S||!S.intro){newGame({pi:IN.pi,di:0,seed:1});S.intro=true}
  $('#top').innerHTML='';$('#nav').innerHTML='';
  const ds=introDists(IN.pi);
  if(!ds.find(x=>x.i==IN.di))IN.di=(ds.find(x=>x.d[0]=='Merkez')||ds[0]).i;
  const dp=dprof(IN.pi,IN.di),q=openQuote('mahalle',dp,IN.lq);
  $('#view').innerHTML=`<div class="intro"><h1>🏪 Market Müdürü</h1><div class="sub" style="margin-bottom:12px">Tek bir mahalle marketinden Türkiye çapında bir zincire. 81 il, 973 ilçe, gerçek 2027 takvimi.</div>
  <div class="card"><label class="f"><span>Şirket adı</span><input type="text" id="inn" maxlength="28" value="${esc(IN.name)}"></label>
  <label class="f"><span>Genel müdür</span><input type="text" id="ino" maxlength="24" placeholder="Adınız" value="${esc(IN.owner)}"></label>
  <label class="f"><span>İl</span><select data-i="inpv">${GEO.P.map((p,i)=>`<option value="${i}"${i==IN.pi?' selected':''}>${String(p[1]).padStart(2,'0')} ${p[0]}</option>`).join('')}</select></label>
  <label class="f"><span>İlçe (başlangıçta Düşük ve Normal semtler açık)</span><select data-i="indi">${ds.map(x=>`<option value="${x.i}"${x.i==IN.di?' selected':''}>${esc(x.d[0])} · ${x.dp.tn}</option>`).join('')}</select></label>
  <div class="grid g4" style="margin:6px 0 10px">${kpi('Nüfus',popStr(dp.pop))}${kpi('Trafik',dp.traffic)}${kpi('Rakip',dp.rivals)}${kpi('Kira ₺/m²',TL(dp.rentm2))}</div>
  <label class="f"><span>İlk dükkân</span><select data-i="inlq">${LISTQ.map((l,i)=>{const o=openQuote('mahalle',dp,i);return `<option value="${i}"${i==IN.lq?' selected':''}>${l.n} · kira ${TL(o.rent)}</option>`}).join('')}</select></label>
  ${lst([['Başlangıç sermayesi',TL(3000000)],['İlk şube kurulumu (Mahalle Marketi)',TL(q.total)],['Kurulumdan sonra kasa',TL(3000000-q.total)]])}
  <div style="margin-top:12px"><button class="btn" style="width:100%;padding:12px" data-a="start">Oyuna başla</button></div></div></div>`;
}
CHG.inpv=el=>{keepIn();IN.pi=+el.value;IN.di=-1;showIntro()};
CHG.indi=el=>{keepIn();IN.di=+el.value;showIntro()};
CHG.inlq=el=>{keepIn();IN.lq=+el.value;showIntro()};
function keepIn(){const n=$('#inn'),o=$('#ino');if(n)IN.name=n.value;if(o)IN.owner=o.value}
ACT.start=()=>{
  keepIn();
  newGame({name:IN.name.trim()||'Yıldız Market',owner:IN.owner.trim()||'Müdür',pi:IN.pi,di:IN.di,cash:3000000});
  const e=openBranch(IN.pi,IN.di,'mahalle',IN.lq,null);
  if(e){toast(e);S=null;showIntro();return}
  S.sel.tab='ana';S.sel.prov=null;
  saveGame();render(true);setSpeed(1);
  infoModal('Hoş geldiniz!','İlk şubeniz birkaç gün içinde açılacak. Bu sürede <b>Şubeler</b> sekmesinden kadronuzu ve fiyatlarınızı gözden geçirin, <b>Harita</b>dan yeni yerler arayın. Üstteki düğmelerle oyun hızını ayarlayabilirsiniz.');
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S){saveGame();if(S.speed>0){S._rs=S.speed;setSpeed(0)}}else if(S&&S._rs){const v=S._rs;delete S._rs;setSpeed(v)}});
window.addEventListener('pagehide',()=>{if(S)saveGame()});
(function boot(){
  if(loadGame()){render(true)}else showIntro();
  if('serviceWorker' in navigator&&/\.github\.io$/.test(location.hostname)){navigator.serviceWorker.register('sw.js').catch(()=>{})}
})();
