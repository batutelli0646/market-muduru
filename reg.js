'use strict';
/* Bölgesel farklar, ürün çeşitliliği, raf düzeni, özel markalar, kampanya günleri */
const REGF=[
 {n:'Marmara',rent:1.25,inc:1.15,wage:1.08,den:1.10,c:'#e2b24c',d:'Pahalı ama çok yoğun'},
 {n:'Ege',rent:1.0,inc:1.05,wage:1.0,den:1.0,c:'#4fc08a',d:'Dengeli, turizm ve sanayi'},
 {n:'Akdeniz',rent:.95,inc:.98,wage:.98,den:1.0,c:'#3fbfc4',d:'Mevsimlik hareket'},
 {n:'İç Anadolu',rent:.9,inc:1.0,wage:.97,den:1.0,c:'#5a9be0',d:'Ortalama kira ve gelir'},
 {n:'Karadeniz',rent:.85,inc:.95,wage:.96,den:.95,c:'#a07be0',d:'Ucuz ama dağınık yerleşim'},
 {n:'Doğu Anadolu',rent:.7,inc:.82,wage:.9,den:.9,c:'#ee8f45',d:'Çok ucuz kira, düşük alım gücü'},
 {n:'Güneydoğu',rent:.72,inc:.85,wage:.92,den:.95,c:'#e06fa6',d:'Ucuz kira, genç nüfus'}];
const REGM=[['rent','Kira','🏠'],['inc','Satın alma gücü','💰'],['wage','Ücret','👥'],['den','Yoğunluk','🚶']];
/* ---------- Ürün çeşitliliği ---------- */
const isOn=(b,i)=>!b.on||b.on[i]!==0;
const grpOn=(b,g)=>GV[g].some(i=>isOn(b,i));
function variety(b){let a=0,w=0;for(let g=0;g<BASEN;g++){w+=MENU[g][6];if(grpOn(b,g))a+=MENU[g][6]}return a/w}
function nicheCount(b){let n=0;for(let g=BASEN;g<NB;g++)if(grpOn(b,g))n++;return n}
function activeCount(b){let n=0;for(let i=0;i<MENU.length;i++)if(isOn(b,i))n++;return n}
function toggleItem(b,i){
  if(b.build>0)return 'Dükkân henüz açılmadı.';
  if(isOn(b,i)){
    if(GV[MENU[i][9]].filter(j=>isOn(b,j)).length<2&&MENU[i][9]<BASEN&&variety(b)-MENU[MENU[i][9]][6]/MENU.slice(0,BASEN).reduce((a,m)=>a+m[6],0)<.5)return 'Çeşit çok düşer; en az yarı ürün satışta kalmalı.';
    const v=clearItem(b,i);S.cash+=v;S.mon.other-=v;b.on[i]=0;b.avg[i]=0;b.stt[i]=0;return null}
  b.on[i]=1;const est=b.base*shares(b)[i]/100*BT[b.type].bk;b.avg[i]=est*.8;
  // diğer markaların talebi paylaşılır
  for(const j of GV[MENU[i][9]])if(j!=i&&isOn(b,j))b.avg[j]*=.75;
  const q=Math.ceil(est*2),c=itemCost(b,i),f=depoCap(b)-depoUsed(b)-inboundVol(b);
  if(q*vol(i)<=f){buyNow(b,i,q,c);fillShelf(b)}return null;
}
/* ---------- Raf düzeni ---------- */
const SHELF=[
 {id:'dengeli',n:'Dengeli düzen',ic:'⚖️',d:'Tüm reyonlar eşit görünürlükte.',m:{},w:1,s:0,b:0},
 {id:'taze',n:'Taze ürün önde',ic:'🥬',d:'Manav, et, süt, fırın girişte: talep ve memnuniyet artar, zayiat yükselir.',m:{Manav:1.14,Et:1.1,Süt:1.08,Fırın:1.1,Atıştırmalık:.93,Temizlik:.95},w:1.2,s:1,b:0},
 {id:'impuls',n:'Kasa önü fırsatları',ic:'🍫',d:'Atıştırmalık ve içecek kasada: sepet büyür, taze ürün satışı azalır.',m:{Atıştırmalık:1.22,İçecek:1.12,'Hazır gıda':1.1,Manav:.92,Et:.95},w:1,s:0,b:.03},
 {id:'ekonomik',n:'Ekonomik reyon',ic:'💸',d:'Temel gıda ve temizlik vitrinde: fiyat algısı güçlenir.',m:{'Temel gıda':1.1,Temizlik:1.1,Kahvaltılık:1.05,Atıştırmalık:.95},w:1,s:2,b:0},
 {id:'aile',n:'Aile ve premium',ic:'👨‍👩‍👧',d:'Bebek, organik ve evcil reyonları öne çıkar; niş ürünlerde güçlü talep.',m:{Bebek:1.35,Organik:1.35,'Evcil hayvan':1.3,'Hazır gıda':1.05,İçecek:.95},w:1,s:1,b:.01}];
const shelfOf=b=>SHELF.find(s=>s.id==b.shelf)||SHELF[0];
const shelfFee=b=>Math.round(b.m2*150*S.infl/100)*100;
function setShelf(b,id,free){
  if(b.shelf==id)return null;const f=free?0:shelfFee(b);
  if(S.cash<f)return 'Yetersiz nakit.';S.cash-=f;S.mon.other+=f;b.shelf=id;return null;
}
/* ---------- Özel markalar ---------- */
const PLN=['Yok','Basic','Seçim','Gurme'];
const plName=l=>l?((S.name||'Market').split(' ')[0]+' '+PLN[l]):'Yok';
const PLB=[{n:'Yok',cost:1,dem:1,setup:0,mo:0,sat:0},
 {n:'Basic',cost:.93,dem:.985,setup:250000,mo:8000,sat:0},
 {n:'Seçim',cost:.89,dem:1,setup:600000,mo:20000,sat:.4},
 {n:'Gurme',cost:.91,dem:1.04,setup:1400000,mo:45000,sat:.9}];
const plRamp=c=>{const p=xEnsure().pl[c];return p&&p.lv?Math.min(1,p.age/30):0};
const plLv=c=>{const p=xEnsure().pl[c];return p?p.lv:0};
function plCost(c){const l=plLv(c);return l?1-(1-PLB[l].cost)*plRamp(c):1}
function plDem(c){const l=plLv(c);return l?1+(PLB[l].dem-1)*plRamp(c):1}
function plSat(){let s=0;for(const c of CATS){const l=plLv(c);if(l)s+=PLB[l].sat*plRamp(c)}return Math.min(2.5,s*.5)}
const plSetup=l=>PLB[l].setup*S.infl;
const plMonthly=()=>{const x=xEnsure(),op=S.branches.filter(b=>b.build<=0).length||1;let t=0;for(const c of CATS)if(plLv(c))t+=PLB[plLv(c)].mo*S.infl*(1+.15*(op-1));return t};
function setPl(c,l){
  const x=xEnsure(),cur=plLv(c);if(l==cur)return null;
  if(l>cur){const f=plSetup(l);if(S.cash<f)return 'Yetersiz nakit.';S.cash-=f;S.mon.other+=f}
  x.pl[c]={lv:l,age:cur&&l>cur?Math.min(x.pl[c].age,20):0};
  if(!l)delete x.pl[c];return null;
}
/* ---------- Kampanya günleri ---------- */
const PROMO=[
 {id:'ind',n:'İndirim günü',ic:'🏷️',d:'Seçilen kategoride %15 indirim; talep esnekliğe göre artar, bilinirlik yükselir.',pf:.85,uf:1.2,tr:1.04,fee:30000,dur:[1,3,7]},
 {id:'ucal',n:'3 al 2 öde',ic:'🛍️',d:'Üçlü paketlerde %33 indirim; adet çok artar, birim gelir düşer.',pf:.84,uf:1.3,tr:1.04,fee:45000,dur:[1,3,7]},
 {id:'hsonu',n:'Hafta sonu fırsatı',ic:'🎉',d:'Yalnız Cumartesi-Pazar günleri %10 indirim; müşteri sayısı artar.',pf:.9,uf:1.12,tr:1.08,fee:60000,dur:[7,14]}];
const promoLive=(p,dow)=>p.id!='hsonu'||dow==0||dow==6;
function promoMap(dow){
  const x=S.x,M={};if(!x)return M;
  for(const p of x.pr)if(promoLive(p,dow)){const P=PROMO.find(q=>q.id==p.id);M[p.cat]={pf:P.pf,uf:P.uf,tr:P.tr,p}}
  for(const k in x.hg)if(x.hg[k]>0&&!M[k])M[k]={pf:1,uf:.94,tr:1,p:null};
  return M;
}
function promoCust(M){let m=1;for(const k in M)m*=1+(M[k].tr-1)*(k=='all'?1:.3);return m}
function catAcc(b,c,n,cg,pp,u){
  const cm=b.cm[c]||(b.cm[c]=[0,0]);cm[0]+=n;cm[1]+=cg;
  const x=S.x;x.cdn[c]=(x.cdn[c]||0)+n;
  if(pp&&pp.p){pp.p.n+=n;pp.p.gp+=n-cg;pp.p.u+=u}
}
function promoFee(id,cat){return PROMO.find(p=>p.id==id).fee*S.infl*(cat=='all'?2.5:1)}
function startPromo(id,cat,days){
  const x=xEnsure(),P=PROMO.find(p=>p.id==id);
  if(x.pr.length>=4)return 'En fazla 4 kampanya aynı anda sürebilir.';
  if(x.pr.some(p=>p.cat=='all'||p.cat==cat||cat=='all'))return 'Bu kategori için zaten bir kampanya sürüyor.';
  if(!S.branches.some(b=>b.build<=0))return 'Açık şubeniz yok.';
  const f=promoFee(id,cat);if(S.cash<f)return 'Yetersiz nakit.';
  S.cash-=f;S.mon.mkt+=f;
  x.pr.push({id,cat,left:days,tot:days,n:0,gp:0,u:0,base:0,da:0,fee:f,t:S.t});
  addNews(P.n+' başladı: '+(cat=='all'?'tüm market':cat)+' ('+days+' gün).','g');return null;
}
function promoDay(){
  const x=xEnsure(),dow=S.env.di.dow,we=(dow==0||dow==6)?1:0,cov=new Set();
  for(const k in x.hg)if(x.hg[k]>0)x.hg[k]--;
  for(const p of x.pr)if(promoLive(p,dow)){p.da++;S.aw=clamp(S.aw+(p.cat=='all'?.1:.03),0,100);(p.cat=='all'?CATS:[p.cat]).forEach(c=>{cov.add(c);p.base+=(x.cd[c]||[0,0])[we]})}
  for(const c of CATS){const v=x.cdn[c]||0;if(!cov.has(c)&&v>0){const a=x.cd[c]||(x.cd[c]=[0,0]);a[we]=a[we]>0?a[we]*.8+v*.2:v}x.cdn[c]=0}
  for(let i=x.pr.length-1;i>=0;i--){const p=x.pr[i];p.left--;
    if(p.left<=0){x.ph.push({id:p.id,cat:p.cat,days:p.tot,da:p.da,n:p.n,gp:p.gp,u:p.u,base:p.base,fee:p.fee,t:p.t});if(x.ph.length>30)x.ph.shift();
      x.hg[p.cat]=2;x.pr.splice(i,1);addNews('Kampanya bitti: '+PROMO.find(q=>q.id==p.id).n+'.','i')}}
  for(const c in x.pl)x.pl[c].age++;
}
function promoLift(p){return p.base>0?p.n/p.base-1:null}
function plMonth(m){
  bcMonth(m);
  const f=plMonthly();if(f>0){S.cash-=f;m.other+=f}
  const x=xEnsure(),t={};for(const b of S.branches)for(const c in b.cm){const q=t[c]||(t[c]=[0,0]);q[0]+=b.cm[c][0];q[1]+=b.cm[c][1]}
  x.cml=t;for(const b of S.branches)b.cm={};
}
/* ---------- Kayıt uyumu ---------- */
function xFix(){
  const x=xEnsure();x.pl=x.pl||{};x.pr=x.pr||[];x.ph=x.ph||[];x.cd=x.cd||{};x.cdn=x.cdn||{};x.hg=x.hg||{};
  for(const c of CATS)if(!x.ci[c])x.ci[c]=1;
  for(const b of S.branches){
    b.on=b.on||[];b.cm=b.cm||{};b.shelf=b.shelf||'dengeli';b.dpo=b.dpo||[];b.lt=b.lt||{};b.ar=b.ar||{};b.shd=b.shd||1;b.dl=b.dl||0;b.mk=b.mk||0;b.stt=b.stt||[];b.sttD=-1;
    for(let i=0;i<MENU.length;i++){if(b.pm[i]===undefined){b.pm[i]=1;b.st[i]=0;b.ac[i]=0;b.avg[i]=0;b.lost[i]=0;b.sold[i]=0}if(b.dpo[i]===undefined)b.dpo[i]=0;if(b.on[i]===undefined)b.on[i]=i<BASEN?1:0}
    if(!b.ltInit){b.ltInit=1;for(let i=0;i<MENU.length;i++)if(isPer(i)&&b.st[i]>0)lots(b,i).push([S.t+shelfLife(i),b.st[i],0])}
  }
  x.bc=x.bc||{};
}
/* ---------- İstatistik yardımcıları ---------- */
function regionStats(){
  const R=REGF.map((r,i)=>({i,r,n:0,net:0,pf:0,cust:0,sat:0,rent:0,pay:0}));
  for(const b of S.branches){if(b.build>0)continue;const g=R[REG[b.pi]];g.n++;g.net+=b.rev30.reduce((a,v)=>a+v,0);g.pf+=b.pf30.reduce((a,v)=>a+v,0);
    g.cust+=b.hist.slice(-30).reduce((a,h)=>a+h.cust,0);g.sat+=b.sat;g.rent+=b.rent;g.pay+=payrollOf(b)}
  R.forEach(g=>{if(g.n)g.sat/=g.n});return R;
}
function catStats(){
  const t={};const src=S.branches.some(b=>Object.keys(b.cm).length)?S.branches.map(b=>b.cm):[xEnsure().cml||{}];
  for(const cm of src)for(const c in cm){const q=t[c]||(t[c]=[0,0]);q[0]+=cm[c][0];q[1]+=cm[c][1]}
  return CATS.filter(c=>t[c]&&t[c][0]>0).map(c=>({c,net:t[c][0],gp:t[c][0]-t[c][1],mg:1-t[c][1]/t[c][0]})).sort((a,b)=>b.net-a.net);
}
