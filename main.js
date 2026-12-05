'use strict';
/* Başlangıç: kurulum ekranı, açılış, servis çalışanı */
const IN={name:'Yıldız Market',owner:'',pi:GEO.P.findIndex(p=>p[0]=='Konya'),di:-1,lq:1,step:'prov'};
function introDists(pi){return GEO.P[pi][7].map((d,i)=>({i,d,dp:dprof(pi,i)})).filter(x=>!distLocked(x.dp))}
function showIntro(){
  if(!S||!S.intro){newGame({pi:IN.pi,di:0,seed:1});S.intro=true}
  $('#top').innerHTML='';$('#nav').innerHTML='';
  const P=GEO.P[IN.pi],stage=IN.step||'prov';
  let map='',info='';
  if(stage=='prov'){
    let svg=`<svg viewBox="${CVB}">`;
    GEO.P.forEach((p,i)=>{svg+=`<path d="${p[4]}" fill="${i==IN.pi?'#e2b24c':'#3a4150'}" data-a="inprov" data-p="${i}"><title>${p[0]}</title></path>`});
    GEO.P.forEach((p,i)=>{if(i==IN.pi)svg+=`<text x="${p[2]}" y="${p[3]+3}">${p[0]}</text>`});
    map=`<div class="sub" style="margin:0 0 6px">1. Başlayacağınız ili haritadan seçin</div><div class="mapbox">${svg}</svg></div>`;
  }else{
    const z=IN.zoom||1;
    const svg=provMap(IN.pi,{zoom:z,center:IN.zc||(IN.di>=0?[P[7][IN.di][2],P[7][IN.di][3]]:null),attr:(i,d)=>{const dp=dprof(IN.pi,i),lk=distLocked(dp);return `fill="${TIERC[dp.tn]}" fill-opacity="${lk?.25:.92}" class="${IN.di==i?'sel':''}" data-a="indist" data-d="${i}"`}});
    map=`<div class="row sb" style="margin:0 0 6px"><b style="color:var(--gold)">${P[0]} · ${P[7].length} ilçe</b><button class="btn alt sm" data-a="inback">← Türkiye</button></div><div class="sub" style="margin:0 0 6px">2. İlçenizi seçin (başlangıçta Düşük ve Normal semtler açık, soluk olanlar kilitli)</div><div class="mapbox">${svg}</div>${zoomBar("inzoom",z)}<div class="legend">${TIERS.map(t=>`<span><i style="background:${TIERC[t]}"></i>${t}</span>`).join('')}</div>`;
    if(IN.di>=0){
      const dp=dprof(IN.pi,IN.di),q=openQuote('mahalle',dp,IN.lq);
      info=`<div class="card hl"><h3>${esc(P[7][IN.di][0])} · <span style="color:${TIERC[dp.tn]}">${dp.tn}</span></h3><div class="grid g4" style="margin:6px 0 10px">${kpi('Nüfus',popStr(dp.pop))}${kpi('Trafik',dp.traffic)}${kpi('Rakip',dp.rivals)}${kpi('Kira ₺/m²',TL(dp.rentm2))}</div>
      <div class="sub" style="margin-bottom:4px">3. İlk dükkân</div><div class="amts">${LISTQ.map((l,i)=>`<button class="chip${i==IN.lq?' on':''}" data-a="inlq" data-i="${i}">${l.n} · ${TL(openQuote('mahalle',dp,i).rent)}</button>`).join('')}</div>
      ${lst([['Başlangıç sermayesi',TL(3000000)],['İlk şube kurulumu (Mahalle Marketi)',TL(q.total)],['Kurulumdan sonra kasa',TL(3000000-q.total)]])}
      <div style="margin-top:12px"><button class="btn" style="width:100%;padding:12px" data-a="start">Oyuna başla</button></div></div>`;
    }else info='<div class="card"><div class="sub">Haritadan bir ilçeye dokunun.</div></div>';
  }
  $('#view').innerHTML=`<div class="intro"><h1>🏪 Market Müdürü <small style="font-size:11px;color:var(--mut)">v12</small></h1><div class="sub" style="margin-bottom:12px">Tek bir mahalle marketinden Türkiye çapında bir zincire. 81 il, 973 ilçe, gerçek 2027 takvimi.</div>
  <div class="card"><label class="f"><span>Şirket adı</span><input type="text" id="inn" maxlength="28" value="${esc(IN.name)}"></label>
  <label class="f"><span>Genel müdür</span><input type="text" id="ino" maxlength="24" placeholder="Adınız" value="${esc(IN.owner)}"></label></div>
  ${map}${info}</div>`;
}
ACT.inzoom=el=>{keepIn();IN.zoom=clamp((IN.zoom||1)+ +el.dataset.d,1,4);IN.zc=null;showIntro()};
ACT.inzoompan=el=>{keepIn();const P=GEO.P[IN.pi],z=IN.zoom||1,c=IN.zc||(IN.di>=0?[P[7][IN.di][2],P[7][IN.di][3]]:[P[5]/2,P[6]/2]);IN.zc=[c[0]+ +el.dataset.x*P[5]/z*.4,c[1]+ +el.dataset.y*P[6]/z*.4];showIntro()};
ACT.inprov=el=>{keepIn();IN.pi=+el.dataset.p;IN.di=-1;IN.zoom=1;IN.zc=null;IN.step='dist';showIntro();$('#view').scrollTop=0};
ACT.inback=()=>{keepIn();IN.step='prov';showIntro()};
ACT.indist=el=>{keepIn();const i=+el.dataset.d;if(distLocked(dprof(IN.pi,i))){toast('Bu semt başlangıçta kilitli.');return}IN.di=i;IN.zc=null;showIntro()};
ACT.inlq=el=>{keepIn();IN.lq=+el.dataset.i;showIntro()};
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
