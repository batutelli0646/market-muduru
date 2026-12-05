'use strict';
/* Arayüz: sekmeler, tuval çizimi, ses ve başlangıç. Oyun mantığı game.js içinde. */
const $=s=>document.querySelector(s);
let view='store',spd=1,paused=false,tmr=null,frameN=0,fd='manav';
const stars=r=>{const n=clamp(Math.round(r/20),0,5);return '★'.repeat(n)+'☆'.repeat(5-n);};
const clock=m=>String(8+Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
let tt=null;
hooks.toast=t=>{const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3200);};

/* --- ses: kısa sentezlenmiş sesler ve hafif bir müzik (dosya gerekmez) --- */
let ac=null,lastDing=0,note=2;
function tone(f,d,v,type,delay){
 if(!G.snd||!ac)return;
 try{
  const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();
  o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d);
 }catch(e){}
}
hooks.sfx=n=>{
 if(n==='ding'){const now=performance.now();if(now-lastDing<150)return;lastDing=now;tone(1320,.14,.035);tone(1760,.2,.025,'sine',.07);}
 else if(n==='end')[523,659,784].forEach((f,i)=>tone(f,.35,.05,'triangle',i*.14));
 else if(n==='ach')[523,659,784,1047].forEach((f,i)=>tone(f,.4,.05,'triangle',i*.12));
};
document.addEventListener('pointerdown',()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();}catch(e){}});
setInterval(()=>{ // hafif pentatonik müzik, sadece mağaza açıkken
 if(!G||!G.mus||G.phase!=='open'||paused)return;
 note=clamp(note+Math.floor(R()*3)-1,0,5);tone([262,294,330,392,440,523][note],.9,.022,'triangle');
},650);

function hud(){
 $('#shopName').textContent=SIZE[G.lv.size]+(G.br?' + '+G.br+' şube':'');
 $('#dayInfo').textContent=CITY[G.city].n+' · Gün '+G.day+' · '+DOW[dow()]+' · '+SEASON[season()];
 $('#cash').textContent=fmt(G.cash);
 $('#rep').textContent=stars(G.rep);
 $('#clock').textContent=clock(G.phase==='open'&&S?S.m:0);
}
function go(t){
 view=t;
 document.querySelectorAll('.view').forEach(v=>{if(v.id.startsWith('v-'))v.hidden=v.id!=='v-'+t;});
 document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 render();window.scrollTo(0,0);
}
function render(){hud();({store:rStore,stock:rStock,staff:rStaff,up:rUp,rep:rRep})[view]();}

// katlanabilir kart: durum FO içinde, varsayılanı FD içinde tutulur
const FO={},FD={},isO=id=>FO[id]===undefined?!!FD[id]:FO[id];
const fold=(id,t,s,body,def)=>{FD[id]=!!def;const o=isO(id);return `<div class="card fold"><button class="fh" data-a="fold" data-id="${id}" aria-expanded="${o}"><b>${t}</b><span class="st">${s||''}</span><i>${o?'▴':'▾'}</i></button>${o?`<div class="fb">${body}</div>`:''}</div>`;};
function rStore(){
 const sp=specialAt(G.day);
 let h='';
 if(S&&S.pend&&G.phase==='open'){
  const e=S.pend;
  h+=`<div class="card qd"><h3>${e.n}</h3><p class="mut">${e.d}</p><div class="dec">${e.o.map((o,i)=>`<button class="btn" data-a="pick" data-i="${i}" ${o.c&&G.cash<o.c()?'disabled':''}>${o.t()}</button>`).join('')}</div></div>`;
 }
 if(G.ev)h+=`<div class="ev"><b>${G.ev.n}</b>${G.ev.d}</div>`;
 if(sp)h+=`<div class="ev"><b>${sp[2]}</b>Müşteri ×${sp[3]}, belirli ürünlere talep artar.</div>`;
 if(G.quest&&!G.over)h+=`<div class="card qd"><h3>Görev</h3><p>${qText(G.quest)}</p><p class="mut">Son gün ${G.quest.d} (${Math.max(0,G.quest.d-G.day+1)} gün kaldı) · ödül ${fmt(G.quest.rw)}</p></div>`;
 if(G.over)h+=`<div class="card"><h3>İflas</h3><p class="mut">Kasa eksiye düştü, tedarikçiler kapıyı kapattı. Yeni bir oyunla tekrar dene.</p><button class="btn pri" data-a="newg">Yeni oyun</button></div>`;
 else if(G.phase==='prep'){
  const empty=lp().filter(x=>stock(x)<5).length,lanes=G.staff.kas+G.lv.self;
  let up='';for(let d=1;d<=3&&!up;d++){const s=specialAt(G.day+d);if(s&&s!==sp)up=`${s[2]} ${d} gün sonra başlıyor`;}
  const w=[];
  if(empty)w.push(empty+' ürün/markada stok 5’in altında');
  if(!lanes)w.push('Kasa yok, Ekip sekmesinden kasiyer al');
  if(pIdx()>1.15)w.push('Fiyat endeksi '+Math.round(pIdx()*100)+' (100 = piyasa fiyatı), fazla yüksek');
  if(G.mor<45)w.push('Ekibin morali düşük');
  if(G.debt)w.push('Banka borcu '+fmt(G.debt));
  if(G.comp)w.push(G.comp+' rakip market var, müşteri %'+G.comp*7+' azaldı'+(G.war?`. FİYAT SAVAŞI: ${G.war} gün daha, rakip fiyat endeksi ${Math.round(rivalIdx()*100)}`:''));
  if(G.lv.onl&&!G.staff.kur)w.push('Online sipariş açık ama kurye yok');
  h+=`<div class="card"><h3>Açılış kontrolü</h3><ul class="chk">${w.length?w.map(t=>`<li class="w">${t}</li>`).join(''):'<li class="g">Her şey hazır</li>'}${up?`<li>${up}</li>`:''}</ul>
  <button class="btn pri" data-a="open">Mağazayı aç · 08:00</button>
  <div class="row"><select id="adsel" aria-label="Otomatik reklam"><option value="0">Reklam yok</option>${AD.map((a,i)=>`<option value="${i+1}" ${G.aad===i+1?'selected':''}>${a[0]} · ${fmt($$(a[1]))} · müşteri ×${a[2]}</option>`).join('')}</select></div>
  <p class="mut">${G.aad?(G.ad?`Bugünkü reklam verildi: ${AD[G.ad-1][0]}. Her sabah otomatik verilir.`:'Kasa yeterli değilse reklam verilmez (reklam ücretinin 3 katı kasada olmalı).'):'Reklam seçersen her sabah kendiliğinden verilir.'}</p></div>`;
 }else if(G.phase==='open'){
  h+=`<div class="card"><div class="stats"><div><small>Müşteri</small><b id="s-n">0</b></div><div><small>Kuyruk</small><b id="s-q">0</b></div><div><small>Ciro</small><b id="s-r">₺0</b></div><div><small>Kaçan</small><b id="s-m">0</b></div></div>
  <div class="row"><button class="btn sm" data-a="pause">${paused?'Devam':'Duraklat'}</button>
  ${[1,2,4].map(v=>`<button class="btn sm ${spd===v?'on':''}" data-a="spd" data-v="${v}">${v}×</button>`).join('')}
  <button class="btn sm" data-a="skip">Günü atla</button></div>
  <p class="mut">Kaçan: rafta bulunamayan ürün ve sabrı tükenip çıkan müşteri sayısı. Gün içi olaylarda karar sana kalır, günü atlarsan en güvenli seçenek otomatik seçilir.</p></div>`;
 }else h+=`<div class="card"><h3>Gün bitti</h3><button class="btn pri" data-a="tab" data-t="rep">Gün raporunu gör</button></div>`;
 $('#storeCtl').innerHTML=h;
 if(G.phase==='open')liveUI();
}
function liveUI(){
 hud();
 if(G.phase!=='open'||!S)return;
 const set=(i,v)=>{const e=$('#'+i);if(e)e.textContent=v;};
 set('s-n',S.st.n+S.st.on);set('s-q',S.q.length);set('s-r',fmt(S.st.rev));set('s-m',S.st.miss+S.st.aban);
 if(view==='stock'&&S.m%6===0)rStock();
}
function rStock(){
 const prep=G.phase==='prep',ds=DEPTS.filter(d=>G.dp.includes(d.id));
 if(!ds.some(d=>d.id===fd))fd=ds[0].id;
 const set=`${G.lv.depo?`<div class="row"><button class="btn sm" data-a="whall" ${prep?'':'disabled'}>Depoyu doldur</button><button class="btn sm" data-a="whall" data-d="${fd}" ${prep?'':'disabled'}>Bu reyon için</button><span class="st">Depo: ${PR.reduce((s,x)=>s+(G.p[x.id].on?whStock(x):0),0)} adet, her saat raflara taşınır</span></div>`:''}
 <div class="gh" style="margin:0">Tedarikçi</div>
 <div class="chips">${SUP.map((s,i)=>`<button class="chip ${G.sup===i?'on':''}" data-a="sup" data-i="${i}" style="--dc:var(--tag)" ${prep?'':'disabled'}>${s.n}</button>`).join('')}</div>
 <p class="mut">${SUP[G.sup].d}</p>
 <div class="row"><button class="btn sm" data-a="barg" ${prep&&G.barg===1?'':'disabled'}>Pazarlık yap</button><span class="st">${G.barg<1?'Bugün %'+Math.round((1-G.barg)*100)+' indirim aldın':G.barg>1?'Bugün fiyatlar %'+Math.round((G.barg-1)*100)+' yükseldi':'Günde bir kez dene, sonuç şansa bağlı'}</span></div>
 <div class="gh" style="margin:0">Toplu fiyat</div>
 <div class="row"><button class="btn sm" data-a="bulk" data-f=".95">Hepsi −%5</button><button class="btn sm" data-a="bulk" data-f="1.05">Hepsi +%5</button><button class="btn sm" data-a="snap">Piyasaya eşitle</button></div>
 <label class="sw"><input type="checkbox" id="track" ${G.track?'checked':''}>Fiyatlar enflasyonu kendiliğinden takip etsin</label>
 <p class="mut">Kampanya müşteri çeker ama marjı düşürür. Fırsat ürünü tek üründe çok müşteri getirir. Göz hizası satışı artırır, kasa önü ek alışveriş getirir. Yer kullanımı: göz hizası ${nPlace(1)}/${eyeLim()}, kasa önü ${nPlace(2)}/${ckLim()}.</p>`;
 let h=`<div class="card"><div class="row" style="justify-content:space-between"><label class="sw"><input type="checkbox" id="auto" ${G.auto?'checked':''}>Her sabah otomatik sipariş</label>
 <button class="btn sm" data-a="fill" ${prep?'':'disabled'}>Tümünü doldur</button></div>
 <p class="mut">${prep?'Hedef: markanın günlük talebinin yaklaşık 1,3 katı. Sipariş anında rafa gelir.':'Tedarikçi mağaza açıkken sipariş almaz. Fiyatları istediğin an değiştirebilirsin.'}</p></div>`
 +fold('stset','Ayarlar',SUP[G.sup].n+(G.lv.depo?' · depo':''),set)
 +`<div class="chips">${ds.map(d=>`<button class="chip ${d.id===fd?'on':''}" data-a="fd" data-id="${d.id}" style="--dc:${d.c}">${d.n}</button>`).join('')}</div>
 <button class="btn sm" data-a="fill" data-d="${fd}" ${prep?'':'disabled'}>Bu reyonu doldur</button>`;
 [...new Set(PR.filter(x=>x.d===fd).map(x=>x.b))].forEach(b=>{
  const sk=PR.filter(x=>x.b===b&&avail(x)),m=sm(b),tot=sk.reduce((s,x)=>s+stock(x),0);
  const ph=G.ph[b]||[],mxp=Math.max(1,...ph),fc=sk.reduce((s,x)=>s+(G.p[x.id].on?G.p[x.id].ema:0),0),rv=sk.reduce((s,x)=>s+G.p[x.id].rev,0);
  const mgs=sk.filter(x=>G.p[x.id].on).map(x=>(eff(x)-cost(x))/eff(x)),mg0=mgs.length?mgs.reduce((s,a)=>s+a,0)/mgs.length:0;
  let body=`<div class="row"><button class="btn sm ${G.promo[b]?'on':''}" data-a="promo" data-b="${b}">Kampanya: ${promoOf(b)[0]}</button><button class="btn sm ${G.place[b]?'on':''}" data-a="place" data-b="${b}">${PLACE[G.place[b]||0]}</button></div>
  <div class="gh" style="margin:0">Detay</div>
  ${ph.length>1?`<svg viewBox="0 0 360 46" width="100%" role="img" aria-label="Son ${ph.length} günde satılan adet">${ph.map((v,i)=>{const t=Math.max(1,v/mxp*36),bw=340/14;return `<rect x="${10+i*bw+1}" y="${42-t}" width="${bw-2}" height="${t}" rx="1.5" style="fill:var(--ok)"><title>${v} adet</title></rect>`;}).join('')}<line x1="10" x2="350" y1="42.5" y2="42.5" stroke="currentColor" opacity=".25"/></svg>`:''}
  <p class="mut">${ph.length>1?`Son ${ph.length} gün satış (adet), en yüksek ${mxp}. `:'Henüz satış geçmişi yok. '}Talep tahmini ≈ ${Math.round(fc)} adet/gün · mevsim ×${m.toFixed(1)} · ortalama kâr %${Math.round(mg0*100)} · son gün ciro ${fmt(rv)}</p>`;
  sk.forEach(x=>{
   const p=G.p[x.id],t=stock(x),c=cost(x),mg=(eff(x)-c)/eff(x),L=life(x),old=L<999&&p.st.length&&p.st[0].age+1>=L;
   if(!p.on){body+=`<div class="sk off"><span>${x.n}<em>${TIERS[x.t]}</em></span><button class="btn sm" data-a="on" data-id="${x.id}">Rafa koy</button></div>`;return;}
   body+=`<div class="sk"><div class="ph"><span><b>${x.n}</b><em>${TIERS[x.t]}</em></span><span class="st ${t<5?'low':''}">${t}/${cap()}${G.lv.depo?` · depo ${whStock(x)}`:''}${old?'<i>yarın bozulur</i>':''}</span></div>
   <div class="bar"><i style="width:${Math.min(100,t/cap()*100)}%"></i></div>
   <div class="pr"><span>Alış <b>${pf(c)}</b></span>
   <span class="stp"><button class="sb" data-a="pp" data-id="${x.id}" data-d="-1" aria-label="${x.n} fiyatını düşür">−</button><b class="price">${pf(p.price)}</b><button class="sb" data-a="pp" data-id="${x.id}" data-d="1" aria-label="${x.n} fiyatını artır">+</button></span>
   <span class="mg ${mg<.12?'low':''}">Kâr %${Math.round(mg*100)}</span></div>
   <div class="row" style="justify-content:space-between"><div class="ord">${[10,25].map(q=>`<button class="btn sm" data-a="ord" data-id="${x.id}" data-q="${q}" ${prep?'':'disabled'}>+${q}</button>`).join('')}<button class="btn sm" data-a="ord" data-id="${x.id}" data-q="max" ${prep?'':'disabled'}>Doldur</button></div>
   <span class="st">Talep ≈ ${Math.round(p.ema)} <button class="btn sm" data-a="on" data-id="${x.id}">Kaldır</button></span></div></div>`;
  });
  const tags=[G.promo[b]?promoOf(b)[0]:'',G.place[b]?PLACE[G.place[b]]:'',m>1.4?'sezonda':m<.5?'sezon dışı':''].filter(Boolean).join(' · ');
  h+=fold('p_'+b,sk[0].pn,`${tot} adet${tags?' · '+tags:''}`,body);
 });
 $('#v-stock').innerHTML=h;
}
function rStaff(){
 const lock=G.phase==='open';
 let h=`<div class="card"><h3>Ekip</h3><p class="mut">Maaşlar her gün kapanışta ödenir: ${fmt(STF.reduce((s,a)=>s+wage(a)*G.staff[a.k],0))}. ${lock?'Mağaza açıkken ekip değiştirilemez.':''}</p>
 <div class="ph"><b>Moral</b><span class="st">%${Math.round(G.mor)}</span></div><div class="bar"><i style="width:${G.mor}%;background:${G.mor<45?'var(--bad)':'var(--ok)'}"></i></div>
 <p class="mut">Düşük moral kasa hızını ve memnuniyeti düşürür, çok düşerse çalışan ayrılır. Uzun kuyruk ve zarar morali bozar, kâr artırır.</p>
</div>`;
 if(G.ask)h+=`<div class="card"><h3>Zam talebi</h3><p class="mut">Ekip %8 zam istiyor. Kabul edersen maaşlar kalıcı %8 artar, moral +25 olur. Reddedersen moral −12 olur. ${3-G.askDays} gün içinde cevap vermezsen moral düşer.</p>
 <div class="row"><button class="btn pri" data-a="raise" data-v="1">Zam ver</button><button class="btn" data-a="raise" data-v="0">Reddet</button></div></div>`;
 STF.forEach(s=>{
  h+=`<div class="card"><div class="ph"><h3>${s.n}</h3><span class="st">${fmt(wage(s))} / gün</span></div><p class="mut">${s.d}</p>
  <div class="row" style="justify-content:space-between"><span class="stp"><button class="sb" data-a="stf" data-k="${s.k}" data-d="-1" ${lock?'disabled':''} aria-label="${s.n} çıkar">−</button><b class="price">${G.staff[s.k]}</b><button class="sb" data-a="stf" data-k="${s.k}" data-d="1" ${lock?'disabled':''} aria-label="${s.n} işe al">+</button></span><span class="st">en fazla ${s.mx}</span></div></div>`;
 });
 $('#v-staff').innerHTML=h;
}
function rUp(){
 const lock=G.phase==='open',lim=limit();
 let rows='';
 DEPTS.forEach(d=>{
  const has=G.dp.includes(d.id);
  rows+=`<div class="row" style="justify-content:space-between"><span><b style="border-left:6px solid ${d.c};padding-left:8px">${d.n}</b></span>${has?'<span class="st">Açık</span>':`<button class="btn sm" data-a="dept" data-id="${d.id}" ${lock||G.cash<$$(d.cost)?'disabled':''}>${fmt($$(d.cost))}</button>`}</div>`;
 });
 let h=fold('dep','Yeni reyonlar',`${G.dp.length}/${DEPTS.length} açık`,rows);
 ['Mağaza','Ticaret','Hizmetler','Dekor'].forEach((gn,gi)=>{
  const us=UP.filter(u=>u.g===gi);
  const body=us.map(u=>{
   const lv=G.lv[u.k],mx=u.c.length,rq=u.rq&&G.lv.brand<u.rq;
   return `<div class="pc"><div class="ph"><b>${u.n}</b><span class="pips">${u.c.map((_,i)=>`<i class="${i<lv?'f':''}"></i>`).join('')}</span></div><p class="mut">${u.d}</p>
   ${lv>=mx?'<span class="st">En üst seviye</span>':`<button class="btn" data-a="up" data-k="${u.k}" ${lock||G.cash<$$(u.c[lv])||rq?'disabled':''}>Yükselt · ${fmt($$(u.c[lv]))}</button>`}${rq?'<p class="mut">Önce marka ortaklıklarını 3. seviyeye çıkar.</p>':''}</div>`;
  }).join('');
  h+=fold('ug'+gi,gn,us.reduce((s,u)=>s+G.lv[u.k],0)+'/'+us.reduce((s,u)=>s+u.c.length,0)+' seviye',body,gi===0);
 });
 h+=fold('fin','Banka kredisi',`Borç ${fmt(G.debt)}`,`<p class="mut">Borç ${fmt(G.debt)} / limit ${fmt(lim)}. Günlük faiz %0,35 ve her akşam kasadan düşer. Limit unvanınla büyür. Kâr etmeyen bir mağazada borç hızla büyür.</p>
 <div class="row">${LOANS.map((a,i)=>`<button class="btn sm" data-a="loan" data-i="${i}" ${lock||G.debt+$$(a)>lim?'disabled':''}>+${fmt($$(a))}</button>`).join('')}</div>
 <div class="row"><button class="btn sm" data-a="repay" data-v=".25" ${G.debt&&G.cash>0?'':'disabled'}>Borcun %25’ini öde</button><button class="btn sm" data-a="repay" data-v="1" ${G.debt&&G.cash>0?'':'disabled'}>Tümünü öde</button></div>`);
 const rc=$$(100000*(1+G.comp)),bc=$$(BRC[G.br]||0);
 h+=fold('rak','Rakip marketler',`${G.comp} rakip${G.war?' · fiyat savaşı':''}`,`<p class="mut">Rakipler 40 günde bir yeni market açar ve ara sıra fiyat savaşı başlatır: fiyat endeksin rakibin üstündeyse müşteri kaybedersin. Bir rakibi satın alıp kapatabilirsin.</p>${G.comp?`<button class="btn" data-a="rival" ${lock||G.cash<rc?'disabled':''}>Bir rakibi satın al · ${fmt(rc)}</button>`:'<span class="st">Şu an rakip yok</span>'}`);
 h+=fold('zin','Şube zinciri',`${G.br}/${BRC.length} şube`,`<p class="mut">Her şube, ana mağazanın son 7 günlük kârının bir kısmını getirir. Ana mağazan ne kadar güçlüyse şubeler o kadar kazanır. Büyük süpermarket seviyesi gerekir.</p>
 ${G.br>=BRC.length?'<span class="st">Tüm şubeler açık</span>':`<button class="btn" data-a="sube" ${lock||G.cash<bc||G.lv.size<2?'disabled':''}>Şube aç · ${fmt(bc)}</button>`}`);
 $('#v-up').innerHTML=h;
}
// grafikler: günlük net kâr (son 30 gün) ve ürün satışları (son açık gün)
function charts(){
 const hs=G.hist.slice(-30);let h='';
 if(hs.length>1){
  const mx=Math.max(1,...hs.map(a=>Math.abs(a.net))),bw=340/30,z=58;
  h+=`<div class="card"><h3>Günlük net kâr</h3><svg viewBox="0 0 360 106" width="100%" role="img" aria-label="Son ${hs.length} günün net kârı"><line x1="10" x2="350" y1="${z}" y2="${z}" stroke="currentColor" opacity=".25"/>${hs.map((a,i)=>{const t=Math.max(1,Math.abs(a.net)/mx*40);return `<rect x="${10+i*bw+1}" y="${a.net>=0?z-t:z}" width="${bw-2}" height="${t}" rx="1.5" style="fill:var(--${a.net>=0?'ok':'bad'})"><title>Gün ${a.d}: ${fmt(a.net)}</title></rect>`;}).join('')}<text x="10" y="8" font-size="8" fill="currentColor" opacity=".7">en yüksek ${fmt(mx)}</text></svg><p class="mut">Son ${hs.length} gün. Yeşil kâr, kırmızı zarar.${hs[0].rev?` Ortalama ciro ${fmt(hs.reduce((s,a)=>s+(a.rev||0),0)/hs.filter(a=>a.rev).length)}.`:''}</p></div>`;
 }
 const tp=PR.filter(x=>G.p[x.id].rev>0).sort((a,b)=>G.p[b.id].rev-G.p[a.id].rev).slice(0,8);
 if(tp.length){
  const m=G.p[tp[0].id].rev;
  h+=`<div class="card"><h3>Ürün satışları (son gün)</h3><svg viewBox="0 0 360 ${tp.length*18+4}" width="100%" role="img" aria-label="En çok ciro getiren ürünler">${tp.map((x,i)=>{const p=G.p[x.id],w=Math.max(2,p.rev/m*150);return `<text x="2" y="${i*18+13}" font-size="9.5" fill="currentColor">${x.pn.length>22?x.pn.slice(0,21)+'…':x.pn}</text><rect x="150" y="${i*18+4}" width="${w}" height="11" rx="2" style="fill:${DEPTS.find(d=>d.id===x.d).c}"/><text x="${154+w}" y="${i*18+13}" font-size="9" fill="currentColor" opacity=".8">${fmt(p.rev)} · ${p.sold} adet</text>`;}).join('')}</svg></div>`;
 }
 return h;
}
function rRep(){
 const r=G.rpt,ri=rankIdx(),nx=RANK[ri+1];
 let h='';
 if(r){
  const row=(a,b,c)=>`<tr><td>${a}</td><td class="${c||''}">${b}</td></tr>`,mx=Math.max(1,...G.hist.map(a=>Math.abs(a.net)));
  h+=`<div class="card"><h3>Gün ${r.day} raporu</h3><div class="big ${r.net>=0?'ok':'bad'}">${fmt(r.net)}</div><p class="mut">Net kâr</p>
  <table>${row('Ciro',fmt(r.rev))}${row('Toplam gider','−'+fmt(r.cogs+r.spoil+r.wages+r.rent+r.elec+r.ad+r.intr))}${row('Alışveriş yapan',r.n)}</table></div>`;
  if(r.cm)h+=`<div class="card"><h3>Müşteri yorumları</h3>${r.cm.map(c=>`<div class="cm ${c.k}"><b>“${c.t}”</b>${c.h?`<span class="mut">${c.h}</span>`:''}</div>`).join('')}</div>`;
  h+=fold('rdet','Detay','gelir, gider, müşteriler',`<table>${row('Ciro',fmt(r.rev))}${r.svc?row('Hizmet geliri (ciroya dahil)',fmt(r.svc)):''}${r.imp?row('Kasa önü satışı (ciroya dahil)',fmt(r.imp)):''}${r.on?row('Online sipariş',r.on+' adet'):''}${row('Satılan ürünün maliyeti','−'+fmt(r.cogs))}${row('Bozulan ürün ('+r.spoilN+' adet)','−'+fmt(r.spoil),r.spoil>0?'bad':'')}${row('Maaşlar','−'+fmt(r.wages))}${row('Kira','−'+fmt(r.rent))}${row('Elektrik ve işletme','−'+fmt(r.elec))}${r.ad?row('Reklam','−'+fmt(r.ad)):''}${r.intr?row('Kredi faizi','−'+fmt(r.intr)):''}${G.br?row('Şube geliri',fmt(r.bn)):''}</table><h3>Müşteriler</h3><table>${row('Alışveriş yapan',r.n)}${row('Rafta bulamadığı ürün',r.miss,r.miss>10?'bad':'')}${row('Kuyrukta bekleyip çıkan',r.aban,r.aban>0?'bad':'')}${row('Mağaza doluyken geri dönen',r.away)}${row('Memnuniyet','%'+Math.round(r.sat))}${row('Ekip morali','%'+Math.round(G.mor))}${row('Kendi marka payı','%'+Math.round(r.own*100))}${row('En çok satanlar',r.top.join(', ')||'—')}</table>`);
  if(r.ach.length)h+=`<div class="ev"><b>Görev</b>${r.ach.join(', ')}</div>`;
  h+=charts();
 }else h+=`<div class="card"><h3>Rapor</h3><p class="mut">İlk günün sonunda rapor burada görünecek.</p></div>`;
 h+=`<div class="card"><h3>${RANK[ri][1]}</h3><p class="mut">Toplam kâr ${fmt(G.profit)}${nx?'. Sonraki unvan '+nx[1]+' için '+fmt(nx[0]-G.profit)+' kaldı.':'. En üst unvandasın.'} Marka tanınırlığı %${Math.round(G.brand)}, rakip market ${G.comp}.</p></div>`;
 h+=`<div class="card"><h3>Yeni şehir</h3><p class="mut">Şu an ${CITY[G.city].n}. Toplam kâr 5 milyona ulaşınca zinciri devredip bir sonraki şehirde sıfırdan başlayabilirsin. Kalıcı kazanç: her puan müşteri sayısını %5 artırır ve başlangıç kasasına ₺3.000 ekler. Şu an kazanacağın puan: ${ptsNow()}. Mevcut puanın: ${G.pt}.</p><button class="btn" data-a="pres" ${ptsNow()<1||G.phase==='open'?'disabled':''}>Yeni şehirde başla</button></div>`;
 if(G.phase==='report'&&!G.over)h+=`<button class="btn pri" data-a="next">Gün ${G.day+1} için hazırlan</button>`;
 h+=fold('rset','Ayarlar','ses, müzik, yeni oyun',`<div class="row"><label class="sw"><input type="checkbox" id="snd" ${G.snd?'checked':''}>Ses</label><label class="sw"><input type="checkbox" id="mus" ${G.mus?'checked':''}>Müzik</label></div><button class="btn" data-a="newg">Yeni oyun</button>`);
 $('#v-rep').innerHTML=h;
}

/* --- eylemler --- */
const ACT={
 tab(d){go(d.t);},
 fold(d){FO[d.id]=!isO(d.id);render();},
 pick(d){pickEv(+d.i);paused=false;render();run();},
 open(){openDay();go('store');},
 pres(){const n=ptsNow();if(n<1||G.phase==='open')return;G=newGame({pt:G.pt+n,city:(G.city+1)%CITY.length,runs:G.runs+1});S=null;saveGame();hooks.toast('Yeni şehir: '+CITY[G.city].n);go('store');},
 fill(d){lateHit=0;autoFill(d.d);render();},
 fd(d){fd=d.id;rStock();},
 on(d){const p=G.p[d.id],x=PR.find(a=>a.id===d.id);if(p.on&&stock(x)>0){hooks.toast('Önce stoku erit');return;}p.on=!p.on;rStock();},
 ord(d){lateHit=0;order(d.id,d.q==='max'?999:+d.q);if(lateHit)hooks.toast('Teslimat eksik geldi');render();},
 pp(d){const x=PR.find(a=>a.id===d.id),p=G.p[d.id];p.price=clamp(Math.round((p.price+step(x)*+d.d)*2)/2,.5,p.rf*2.2);render();},
 bulk(d){bulkPrice(+d.f);render();},
 snap(){snapPrice();hooks.toast('Fiyatlar piyasa fiyatına eşitlendi');render();},
 sup(d){if(G.phase==='prep'){G.sup=+d.i;render();}},
 barg(){if(G.phase!=='prep'||G.barg!==1)return;G.barg=R()<.55?.94:1.03;hooks.toast(G.barg<1?'Pazarlık tuttu: bugün %6 indirim':'Pazarlık tutmadı: fiyatlar %3 arttı');render();},
 promo(d){
  const l=((G.promo[d.b]||0)+1)%PROMO.length;
  if(l===4)Object.keys(G.promo).forEach(k=>{if(G.promo[k]===4)G.promo[k]=0;});
  G.promo[d.b]=l;rStock();
 },
 place(d){
  let l=((G.place[d.b]||0)+1)%3;
  if(l===1&&nPlace(1)>=eyeLim())l=2;
  if(l===2&&nPlace(2)>=ckLim())l=0;
  G.place[d.b]=l;rStock();
 },
 stf(d){const s=STF.find(a=>a.k===d.k),n=G.staff[d.k]+ +d.d;if(G.phase==='open'||n<0||n>s.mx)return;G.staff[d.k]=n;render();},
 raise(d){if(+d.v){G.wm=Math.round(G.wm*1.08*1000)/1000;G.mor=clamp(G.mor+25,0,100);}else G.mor=clamp(G.mor-12,0,100);G.ask=false;render();},
 dept(d){const x=DEPTS.find(a=>a.id===d.id);if(G.cash<$$(x.cost)||G.phase==='open')return;G.cash-=$$(x.cost);G.dp.push(x.id);PR.filter(a=>a.d===x.id&&a.t===1).forEach(a=>G.p[a.id].on=true);fd=x.id;hooks.toast(x.n+' reyonu açıldı');render();},
 up(d){const u=UP.find(a=>a.k===d.k),lv=G.lv[d.k];if(lv>=u.c.length||G.cash<$$(u.c[lv])||G.phase==='open'||(u.rq&&G.lv.brand<u.rq))return;G.cash-=$$(u.c[lv]);G.lv[d.k]++;hooks.toast(u.n+' yükseltildi');render();},
 loan(d){const a=$$(LOANS[+d.i]);if(G.phase==='open'||G.debt+a>limit())return;G.debt+=a;G.cash+=a;hooks.toast(fmt(a)+' kredi çekildi');render();},
 repay(d){const a=Math.min(G.debt*+d.v,Math.max(0,G.cash));G.debt=Math.round(G.debt-a);G.cash-=a;render();},
 rival(){const c=$$(100000*(1+G.comp));if(!G.comp||G.cash<c||G.phase==='open')return;G.cash-=c;G.comp--;G.war=0;hooks.toast('Rakip market satın alındı ve kapatıldı');render();},
 whall(d){if(G.phase!=='prep')return;fillWh(d.d);render();},
 sube(){const c=$$(BRC[G.br]||0);if(G.br>=BRC.length||G.cash<c||G.lv.size<2||G.phase==='open')return;G.cash-=c;G.br++;hooks.toast('Yeni şube açıldı');render();},
 pause(){paused=!paused;if(!paused)run();render();},
 spd(d){spd=+d.v;render();},
 skip(){if(S){S.auto=true;S.pend=null;}while(G.phase==='open')tick();},
 next(){nextDay();go('store');},
 newg(d,el){if(!el.dataset.c){el.dataset.c=1;el.textContent='Emin misin? Tekrar dokun';return;}G=newGame();S=null;saveGame();go('store');}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=ACT[b.dataset.a];if(f)f(b.dataset,b);});
document.addEventListener('change',e=>{
 if(e.target.id==='adsel'){G.aad=+e.target.value;if(G.phase==='prep')buyAd();saveGame();render();return;}
 const k={auto:'auto',track:'track',snd:'snd',mus:'mus'}[e.target.id];
 if(k){G[k]=e.target.checked;saveGame();}
});

/* --- zaman akışı --- */
function run(){
 clearTimeout(tmr);
 if(!S||G.phase!=='open'||paused)return;
 tmr=setTimeout(()=>{tick();if(G.phase==='open'){liveUI();run();}},110/spd);
}
hooks.run=()=>{paused=false;run();};
hooks.pend=e=>{paused=true;clearTimeout(tmr);hooks.toast('Karar bekliyor: '+e.n);hooks.sfx('ding');if(view==='store')render();};
hooks.done=()=>{clearTimeout(tmr);saveGame();if(view==='store'||view==='rep')go('rep');else render();};

/* --- tuval --- */
const cv=$('#cv'),cx=cv.getContext('2d');let css=null,last=0,walkT=0;
function col(n){return css.getPropertyValue(n).trim();}
const SKIN='#F2C9A0';
// küçük insan figürü: x,y ayak noktası; sc ölçek; mood (0-100) verilirse yüz çizilir
function person(x,y,c,sc,mood,cart){
 cx.fillStyle=c;cx.fillRect(x-2*sc,y-4.4*sc,4*sc,4.4*sc);
 cx.fillStyle=SKIN;cx.beginPath();cx.arc(x,y-6.6*sc,2.2*sc,0,7);cx.fill();
 if(cart){cx.fillStyle='#8E949C';cx.fillRect(x+2.6*sc,y-3*sc,4.2*sc,3*sc);cx.fillStyle='#4A4F57';cx.fillRect(x+3*sc,y,1.2*sc,1.2*sc);cx.fillRect(x+5.4*sc,y,1.2*sc,1.2*sc);}
 if(mood!=null){
  cx.fillStyle='#3A2A20';cx.fillRect(x-1.1*sc,y-7.2*sc,.7*sc,.7*sc);cx.fillRect(x+.5*sc,y-7.2*sc,.7*sc,.7*sc);
  cx.strokeStyle='#3A2A20';cx.lineWidth=.55*sc;cx.beginPath();
  if(mood>=60)cx.arc(x,y-6.4*sc,1*sc,.15*Math.PI,.85*Math.PI);else if(mood>=35){cx.moveTo(x-.9*sc,y-5.6*sc);cx.lineTo(x+.9*sc,y-5.6*sc);}else cx.arc(x,y-4.9*sc,1*sc,1.15*Math.PI,1.85*Math.PI);
  cx.stroke();
 }
}
// raf ünitesi: başlık şeridi + 2×4 ürün gözü (doluluk oranı kadar renkli)
function shelf(d,s,on,act){
 if(!on){
  cx.strokeStyle=col('--mut');cx.setLineDash([3,3]);cx.strokeRect(s[0]+.5,s[1]+.5,SW-1,SHH-1);cx.setLineDash([]);
  cx.fillStyle=col('--mut');cx.fillText(d.n,s[0]+SW/2,s[1]+15);return;
 }
 cx.fillStyle='rgba(255,255,255,.55)';cx.fillRect(s[0],s[1],SW,SHH);
 cx.fillStyle=d.c;cx.fillRect(s[0],s[1],SW,9);
 cx.fillStyle='#fff';cx.fillText(d.n,s[0]+SW/2,s[1]+7.3);
 const bs=[...new Set(PR.filter(x=>x.d===d.id).map(x=>x.b))].slice(0,8);
 bs.forEach((b,j)=>{
  const sx=s[0]+3+(j%4)*18.2,sy=s[1]+11+Math.floor(j/4)*6.2,sk=act.filter(x=>x.b===b);
  cx.fillStyle='rgba(0,0,0,.14)';cx.fillRect(sx,sy,16.5,5);
  if(!sk.length)return;
  const f=Math.min(1,sk.reduce((t,x)=>t+stock(x),0)/(cap()*.8));
  if(f<.04){cx.fillStyle='#E5483A';cx.fillRect(sx,sy+4,16.5,1);}
  else{cx.fillStyle=d.c;cx.globalAlpha=.55+.45*f;cx.fillRect(sx,sy,16.5*f,5);cx.globalAlpha=1;}
 });
}
function draw(dt){
 if(view!=='store')return;
 const dpr=window.devicePixelRatio||1,w=Math.round(cv.clientWidth*dpr);
 if(!w)return;
 if(cv.width!==w){cv.width=w;cv.height=Math.round(w*H/W);}
 if(!css||frameN%90===0)css=getComputedStyle(document.documentElement);
 if(G.phase==='open'&&!paused)walkT+=dt*Math.min(spd,2);
 const k=cv.width/W;
 cx.setTransform(k,0,0,k,0,0);cx.clearRect(0,0,W,H);
 cx.fillStyle=col('--fl');cx.fillRect(0,0,W,H);
 if(G.lv.dzemin){cx.fillStyle=G.lv.dzemin>1?'rgba(160,105,50,.16)':'rgba(160,105,50,.09)';for(let y=20;y<H;y+=12)cx.fillRect(0,y,W-6,6);}
 // giriş kapısı: çerçeve, cam ve paspas
 cx.fillStyle='rgba(0,0,0,.12)';cx.fillRect(W-22,ENT.y-9,16,18);
 cx.fillStyle=col('--ln');cx.fillRect(W-6,ENT.y-16,6,32);cx.fillStyle='#9ED2E8';cx.fillRect(W-4.5,ENT.y-13,3,26);
 for(let i=0;i<G.lv.dbitki*2;i++){const px=345,py=[40,96,196,236][i];cx.fillStyle='#8A5A2B';cx.fillRect(px-3,py+2,6,5);cx.fillStyle='#3E9B4F';cx.beginPath();cx.arc(px,py,5,0,7);cx.fill();}
 cx.font='700 8px Figtree,system-ui,sans-serif';cx.textAlign='center';
 const act=lp();
 DEPTS.forEach((d,i)=>shelf(d,SH[i],G.dp.includes(d.id),act));
 // tabela: fırsat ürünü, özel gün ya da mevsim
 cx.font='700 9px Figtree,system-ui,sans-serif';
 const deal=dealBase(),sp=specialAt(G.day),sign=deal?'FIRSAT: '+BP.find(b=>b[0]===deal)[1]:sp?sp[2].toLocaleUpperCase('tr-TR'):SEASON[season()].toLocaleUpperCase('tr-TR');
 cx.fillStyle=col('--tag');cx.fillRect(10,3,340,15);if(G.lv.dtab){cx.strokeStyle='#fff';cx.lineWidth=1.5;cx.strokeRect(10,3,340,15);}cx.fillStyle='#1B1600';cx.fillText(sign,180,14);
 // hizmet köşeleri (açık olanlar)
 let ix=214;const cafeX=G.lv.kafe?ix+17:0;
 [['kafe','Kafe','#7B4B2A'],['kargo','Kargo','#B58A1B'],['fatura','ATM','#2E6F9E'],['onl','Kurye','#3E8E5A']].forEach(a=>{
  if(G.lv[a[0]]){cx.fillStyle=a[2];cx.fillRect(ix,200,34,18);cx.fillStyle='#fff';cx.fillText(a[1],ix+17,212);ix+=38;}
 });
 // kasalar: tezgâh, bant ve yazar kasa; kasiyer önde, yüzü moralini gösterir
 const lanes=S&&G.phase==='open'?S.lanes:null,nl=lanes?lanes.length:G.staff.kas+G.lv.self,mood=G.mor;
 for(let i=0;i<nl;i++){
  const self=lanes?lanes[i].k==='s':i>=G.staff.kas,busy=lanes&&lanes[i].c,lx=laneX(i);
  cx.fillStyle=self?col('--tag'):col('--ink');cx.fillRect(lx,LANE_Y,32,14);
  cx.fillStyle='rgba(255,255,255,.2)';cx.fillRect(lx+3,LANE_Y+3,18,5);cx.fillStyle='#CFD6DD';cx.fillRect(lx+24,LANE_Y+2,6,6);
  if(busy){cx.fillStyle=col('--ok');cx.fillRect(lx,LANE_Y+11,32,3);}
  if(!self)person(lx+16,LANE_Y+26,'#2F6F4E',1.1,mood);
 }
 // reyon, temizlik, barista, kurye personeli
 const wl=(a,b,p)=>a+(b-a)*(Math.sin(walkT*p)+1)/2;
 for(let i=0;i<G.staff.rey;i++){const y=53+38*(i%3);person(wl(24,330,.35+.07*i)+(i%2?0:0),y+Math.sin(walkT*3+i)*.6,'#2F6F4E',1.1,mood);}
 for(let i=0;i<G.staff.tem;i++){const x=wl(30,250,.28+.05*i),y=171;person(x,y,'#3E7CB1',1.1,mood);cx.strokeStyle='#8A6A3A';cx.lineWidth=1;cx.beginPath();cx.moveTo(x+3,y-5);cx.lineTo(x+7,y+1);cx.stroke();}
 if(G.staff.bar&&G.lv.kafe)person(cafeX,228,'#7B4B2A',1.1,mood);
 if(G.staff.kur&&G.lv.onl){person(334,184,'#3E8E5A',1.1,mood);cx.fillStyle='#B58A1B';cx.fillRect(338,181,5,4);}
 if(!S||G.phase!=='open'&&!S.cust.length)return;
 const e=Math.min(1,dt*2.8*(paused?0:spd)),tm=performance.now()/130;
 S.cust=S.cust.filter(c=>{
  if(c.state==='shop'&&Math.hypot(c.tx-c.x,c.ty-c.y)<4&&R()<.03){c.tx=c.sh[0]+R()*(SW-6)+3;c.ty=c.sh[1]+SHH+4+R()*8;} // reyonda gezinme
  c.x+=(c.tx-c.x)*e;c.y+=(c.ty-c.y)*e;
  if(c.state==='out'&&Math.hypot(c.x-ENT.x,c.y-ENT.y)<9)return false;
  const moving=Math.hypot(c.tx-c.x,c.ty-c.y)>2,by=moving?Math.sin(tm+c.id)*.9:0,cart=c.state==='shop'||c.state==='queue'||c.state==='pay';
  cx.globalAlpha=c.state==='out'?.55:1;
  if(c.T.n==='Aile')person(c.x-5.5,c.y+by+1,c.T.c,.62);
  person(c.x,c.y+by,c.T.c,.95,null,cart);
  if(c.T.n==='Gurme'){cx.fillStyle='#2A2330';cx.fillRect(c.x-2.4,c.y+by-9.4,4.8,1.6);cx.fillRect(c.x-1.4,c.y+by-11,2.8,1.8);}
  if(c.state==='queue'&&S.m-c.qt>c.T.p*.7){cx.strokeStyle='#D3352A';cx.lineWidth=1.2;cx.beginPath();cx.arc(c.x,c.y+by-6.2,4.2,0,7);cx.stroke();}
  cx.globalAlpha=1;return true;
 });
 S.fx=S.fx.filter(f=>{ // satış sonrası yükselen tutar
  f.t+=dt*(paused?0:spd);if(f.t>1.2)return false;
  cx.globalAlpha=1-f.t/1.2;cx.font='700 9px Figtree,system-ui,sans-serif';cx.fillStyle=col('--ok');cx.fillText('+'+fmt(f.v),f.x,f.y-10-f.t*14);cx.globalAlpha=1;return true;
 });
}
// krokide reyona dokunmak o reyonun stok ekranını açar, kapalı reyon geliştirme ekranını
cv.addEventListener('click',e=>{
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
 const i=SH.findIndex(s=>x>=s[0]&&x<=s[0]+SW&&y>=s[1]&&y<=s[1]+SHH);
 if(i<0)return;
 const d=DEPTS[i];
 if(G.dp.includes(d.id)){fd=d.id;go('stock');}else{FO.dep=true;go('up');}
});
function frame(t){
 const dt=Math.min(.05,(t-last)/1000||0);last=t;frameN++;
 try{draw(dt);}catch(err){}
 requestAnimationFrame(frame);
}

/* --- başlangıç --- */
function boot(d){
 G=migrate(d&&d.v?d:loadGame())||newGame();
 if(G.phase==='open')G.phase='prep';
 go('store');
 requestAnimationFrame(frame);
}
if('serviceWorker' in navigator&&/github\.io$/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{});
window.claude?.hot?.snapshot?.(()=>G);
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot(window.claude?.hot?.data??{});
