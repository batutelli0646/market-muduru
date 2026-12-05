'use strict';
/* Arayüz çekirdeği: yardımcılar, gezinme, üst bar, olay yönetimi, modal, grafikler, döngü, kayıt */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ACT={},CHG={};
const pct=(v,d)=>(v*100).toFixed(d==null?1:d).replace('.',',')+'%';
const num=(v,d)=>Number(v).toFixed(d==null?1:d).replace('.',',');
const kpi=(l,v,c)=>`<div class="kpi"><small>${l}</small><b${c?' class="'+c+'"':''}>${v}</b></div>`;
const chip=(t,c)=>`<span class="chip${c?' '+c:''}">${t}</span>`;
const bar=(v,max,c)=>`<div class="bar ${c||''}"><i style="width:${clamp(v/max*100,0,100)}%"></i></div>`;
const lst=a=>`<div class="lst">${a.map(x=>`<div><span>${x[0]}</span><span>${x[1]}</span></div>`).join('')}</div>`;
const btn=(t,a,d,cls)=>`<button class="btn ${cls||''}" data-a="${a}" ${d||''}>${t}</button>`;
const TABS=[
 {id:'ana',n:'Ana Ekran',ic:'🏠',live:1,r:()=>rHome()},
 {id:'harita',n:'Harita',ic:'🗺️',r:()=>rMap()},
 {id:'subeler',n:'Şubeler',ic:'🏪',live:1,r:()=>rBranches()},
 {id:'platform',n:'Platform',ic:'🛵',r:()=>rPlatform()},
 {id:'tedarik',n:'Tedarik',ic:'📦',r:()=>rSupply()},
 {id:'pazarlama',n:'Pazarlama',ic:'📣',r:()=>rMarketing()},
 {id:'prestij',n:'Prestij',ic:'⭐',r:()=>rPrestige()},
 {id:'yatirim',n:'Yatırımlar',ic:'🏗️',r:()=>rInvest()},
 {id:'siralama',n:'Sıralama',ic:'🏆',r:()=>rRank()},
 {id:'banka',n:'Banka',ic:'🏦',live:1,r:()=>rBank()},
 {id:'sirket',n:'Şirket',ic:'🏢',r:()=>rCompany()},
 {id:'online',n:'Online',ic:'🌐',r:()=>rOnline(),lock:()=>!onlineUnlock()}
];
function tabById(id){return TABS.find(t=>t.id==id)}
function go(id){S.sel.tab=id;S.sel.br=null;S.sel.bs=0;render(true)}
const TABC={ana:'gold',harita:'green',subeler:'blue',platform:'orange',tedarik:'purple',pazarlama:'pink',prestij:'gold',yatirim:'teal',siralama:'orange',banka:'green',sirket:'blue',online:'gray'};
function renderNav(){
  const L=TABS.slice().sort((a,b)=>(b.id=='online')-(a.id=='online'));
  $('#nav').innerHTML=L.map(t=>{const lk=t.lock&&t.lock();return `<button class="nb${S.sel.tab==t.id?' on':''}${lk?' lk':''}${t.id=='online'?' first':''}" data-a="tab" data-t="${t.id}">${tile(lk?'🔒':t.ic,lk?'gray':TABC[t.id])}<span>${t.n}</span>${t.id=='banka'&&S.cash<0?'<span class="dot"></span>':''}</button>`}).join('');
}
function render(top){
  if(!S||S.intro)return;
  const t=tabById(S.sel.tab)||TABS[0];
  const v=$('#view');const y=v.scrollTop;
  try{v.innerHTML=t.r()}catch(e){v.innerHTML='<div class="card">Ekran hatası: '+esc(e.message)+'</div>';console.error(e)}
  v.scrollTop=top?0:y;
  renderNav();updateTop();
}
function softRender(){ // girdi odaktayken yeniden çizme
  const a=document.activeElement;if(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)&&$('#view').contains(a))return;
  if($('#modal').hidden===false)return;
  render();
}
/* ---------- Üst bar ---------- */
const SPEEDS=[0,1000,450,160,40],SPL=['⏸','▶','⏩','⏭','⚡'];
function clockStr(){const di=S.env.di;return DAYN[di.dow].slice(0,3)+' '+di.d+' '+MONN[di.m].slice(0,3)+' '+di.y+' · '+String(S.h).padStart(2,'0')+':00'}
function updateTop(){
  if(!S||S.intro)return;
  const lv=level(),nx=nextLvl();
  const c=COUNTRIES.find(x=>x.id==S.country);
  $('#top').innerHTML=`<div class="brand"><b>${esc(S.name)}</b><small>${clockStr()} · ${esc(S.weather.c)} ${S.weather.t}°</small></div>
  <span class="pill${S.cash<0?' neg':''}">💰 <b>${TLK(S.cash)}</b></span>
  <span class="pill" title="Prestij">⭐ Sv.<b>${lv}</b></span>
  <span class="pill" title="Bilinirlik">📈 <b>%${S.aw.toFixed(0)}</b></span>
  <span class="spacer"></span>
  <div class="sp">${SPL.map((l,i)=>`<button data-a="speed" data-s="${i}" class="${S.speed==i?'on':''}" aria-label="Hız ${i}">${l}</button>`).join('')}</div>
  <button class="ib" data-a="skip" title="Sonraki sabaha atla">⏭️<span class="gl"> Gün</span></button>
  <button class="ib" data-a="country" title="Ülkeler">${c.fl}</button>
  <button class="ib" data-a="settings" title="Ayarlar">⚙️</button>`;
}
/* ---------- Modal / bildirim ---------- */
function openModal(html){const m=$('#modal');m.innerHTML='<div>'+html+'</div>';m.hidden=false}
function closeModal(){const m=$('#modal');m.hidden=true;m.innerHTML=''}
let _ok=null;
function ask(title,body,okLabel,fn){_ok=fn;openModal(`<h2>${title}</h2><div>${body}</div><div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn alt" data-a="close">Vazgeç</button><button class="btn" data-a="okm">${okLabel||'Onayla'}</button></div>`)}
function infoModal(title,body){openModal(`<h2>${title}</h2><div>${body}</div><div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" data-a="close">Tamam</button></div>`)}
let _tt=0;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(_tt);_tt=setTimeout(()=>t.classList.remove('on'),2600)}
function res(e,okMsg){if(e){toast('⚠ '+e);return false}if(okMsg)toast(okMsg);sfx('ok');render();return true}
/* ---------- Ses ---------- */
let _ac=null;
function sfx(k){
  if(!S||!S.sound)return;
  try{_ac=_ac||new (window.AudioContext||window.webkitAudioContext)();const o=_ac.createOscillator(),g=_ac.createGain();o.connect(g);g.connect(_ac.destination);
   o.type='sine';o.frequency.value=k=='bad'?180:k=='cash'?880:620;g.gain.setValueAtTime(.05,_ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,_ac.currentTime+.16);o.start();o.stop(_ac.currentTime+.17)}catch(e){}
}
function onNews(t,k){if(typeof toast=='function'&&k!='i'&&$('#toast')){toast((k=='g'?'✅ ':'⚠ ')+t);sfx(k=='g'?'ok':'bad')}}
/* ---------- Grafikler ---------- */
function lineChart(vals,o){
  o=o||{};const w=o.w||320,h=o.h||110,p=22;
  if(!vals.length)return '<div class="sub">Henüz veri yok.</div>';
  const mn=Math.min(0,...vals),mx=Math.max(...vals,1),rg=mx-mn||1;
  const X=i=>p+(vals.length>1?i/(vals.length-1):.5)*(w-p-6),Y=v=>h-16-(v-mn)/rg*(h-26);
  const pts=vals.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ');
  const col=o.c||'#e2b24c';
  let g=`<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.t||'Grafik')}">`;
  g+=`<line x1="${p}" y1="${Y(0)}" x2="${w-6}" y2="${Y(0)}" stroke="#2c3240"/>`;
  g+=`<text x="2" y="${Y(mx)+3}">${o.fmt?o.fmt(mx):TLK(mx)}</text>`;
  if(mn<0)g+=`<text x="2" y="${Y(mn)+3}">${o.fmt?o.fmt(mn):TLK(mn)}</text>`;
  g+=`<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`;
  if(o.labels){const n=o.labels.length,st=Math.max(1,Math.ceil(n/6));o.labels.forEach((l,i)=>{if(i%st==0||i==n-1)g+=`<text x="${X(i)}" y="${h-3}" text-anchor="middle">${l}</text>`})}
  return g+'</svg>';
}
function barChart(vals,o){
  o=o||{};const w=o.w||320,h=o.h||110,p=22;
  if(!vals.length)return '<div class="sub">Henüz veri yok.</div>';
  const mx=Math.max(...vals,1),bw=(w-p-6)/vals.length;
  let g=`<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.t||'Grafik')}">`;
  g+=`<text x="2" y="12">${o.fmt?o.fmt(mx):TLK(mx)}</text>`;
  vals.forEach((v,i)=>{const bh=v/mx*(h-30);const c=o.cols?o.cols[i]:(o.c||'#e2b24c');g+=`<rect x="${p+i*bw+1}" y="${h-16-bh}" width="${Math.max(1,bw-2)}" height="${Math.max(0,bh)}" rx="2" fill="${c}"/>`});
  if(o.labels){const n=o.labels.length,st=Math.max(1,Math.ceil(n/8));o.labels.forEach((l,i)=>{if(i%st==0)g+=`<text x="${p+i*bw+bw/2}" y="${h-3}" text-anchor="middle">${l}</text>`})}
  return g+'</svg>';
}
function lockBox(icon,title,msg){return `<div class="card"><div class="lockov"><div class="big">${icon}</div><h2>${title}</h2><div>${msg}</div></div></div>`}
function stepper(act,val,extra){return `<span class="step"><button data-a="${act}" data-d="-1" ${extra||''}>−</button><b>${val}</b><button data-a="${act}" data-d="1" ${extra||''}>+</button></span>`}
/* ---------- Olay yönetimi ---------- */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');
  if(!el){if(e.target.id=='modal')closeModal();return}
  const f=ACT[el.dataset.a];if(!f)return;
  try{f(el,e)}catch(err){console.error(err);toast('Hata: '+err.message)}
});
document.addEventListener('change',e=>{const el=e.target.closest('[data-i]');if(!el)return;const f=CHG[el.dataset.i];if(f)try{f(el,e)}catch(err){console.error(err);toast('Hata: '+err.message)}});
document.addEventListener('input',e=>{const el=e.target.closest('[data-n]');if(!el)return;const f=CHG[el.dataset.n];if(f)try{f(el,e)}catch(err){console.error(err)}});
ACT.close=()=>closeModal();
ACT.okm=()=>{const f=_ok;_ok=null;const snap=$('#modal').firstElementChild;closeModal();if(f)f(snap)};
ACT.tab=el=>{const t=tabById(el.dataset.t);if(t.lock&&t.lock()){go(t.id);return}go(el.dataset.t)};
ACT.speed=el=>{setSpeed(+el.dataset.s)};
ACT.skip=()=>{
  if(S.over)return;const was=S.speed;S.speed=0;
  let n=0;do{tick();n++}while(!(S.h==8)&&n<48);
  S.speed=was;saveGame();render();toast('Yeni gün: '+clockStr());
};
/* ---------- Döngü ---------- */
let _lp=null,_lastHour=-1;
function setSpeed(s){S.speed=s;clearTimeout(_lp);if(s>0)loop();updateTop()}
function loop(){
  clearTimeout(_lp);if(!S||S.speed==0||S.over)return;
  _lp=setTimeout(()=>{
    try{const d0=S.t;tick();if(S.t!=d0)saveGame();updateTop();
      const t=tabById(S.sel.tab);if(t&&t.live&&(S.speed<4||S.h%3==0))softRender()}catch(e){console.error(e);S.speed=0;toast('Simülasyon hatası: '+e.message);updateTop();return}
    loop();
  },SPEEDS[S.speed]);
}
function onOver(){openModal('<h2>İflas</h2><div>Kasanız KMH limitini 10 gündür aşıyor; bankalar şirketinize el koydu. Oyun bitti.</div><div class="row" style="margin-top:12px"><button class="btn" data-a="newgame">Yeni oyun</button></div>')}
/* ---------- Kayıt ---------- */
function saveGame(){
  if(!S||S.intro)return;
  try{S.seed=_rs;localStorage.setItem(SAVEKEY,JSON.stringify(S,(k,v)=>k=='dp'?undefined:v))}catch(e){}
}
function loadGame(){
  try{
    const j=localStorage.getItem(SAVEKEY);if(!j)return false;
    const o=JSON.parse(j);if(!o||o.v!=VER)return false;
    S=o;rebuildSave();return true;
  }catch(e){return false}
}
function rebuildSave(){
  for(const b of S.branches){b.dp=dprof(b.pi,b.di);b.base=baseCust(b);b.dm=0}
  seedRng(S.seed);S.speed=0;xEnsure();
  if(S.inv.depo&&S.x.dp<1)S.x.dp=1;if(S.inv.soguk&&!S.x.cold)S.x.cold=1;
}
function hasSave(){try{const j=localStorage.getItem(SAVEKEY);return !!j&&JSON.parse(j).v==VER}catch(e){return false}}
