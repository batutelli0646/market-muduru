'use strict';
/* Genişletme motoru: bölgeler, filo, depo, sözleşmeler, dağıtım merkezleri, sosyal medya, kredi notu, banka ek özellikleri, otomatik müdürler */
const REGN=['Marmara','Ege','Akdeniz','İç Anadolu','Karadeniz','Doğu Anadolu','Güneydoğu'];
const REGP=[[11,15,20,21,27,39,49,51,65,72,78],[2,10,24,40,53,55,58,76],[0,7,19,36,38,41,57,63],[4,6,22,31,43,46,48,50,52,60,61,71,79],[5,9,12,14,18,23,26,33,34,42,45,62,64,66,69,73,74,80],[3,8,16,17,28,29,30,35,37,44,54,59,75,77],[1,13,25,32,47,56,67,68,70]];
const REG=(()=>{const a=new Array(81).fill(3);REGP.forEach((l,r)=>l.forEach(p=>a[p]=r));return a})();
const FLEET=[
 {id:'van',n:'Panelvan',cost:650000,cap:3,up:15000,pr:1,ic:'🚐'},
 {id:'kam',n:'Kamyon',cost:1800000,cap:8,up:38000,pr:2,ic:'🚚'},
 {id:'tir',n:'Tır',cost:4500000,cap:20,up:80000,pr:4,ic:'🚛'}];
const DEPOT=[
 {n:'Depo yok',cost:0,up:0,disc:0,pr:0},
 {n:'Küçük depo',cost:3000000,up:30000,disc:.010,pr:2},
 {n:'Bölge deposu',cost:8000000,up:70000,disc:.020,pr:3},
 {n:'Merkez lojistik',cost:18000000,up:150000,disc:.030,pr:5}];
const COLD={cost:4200000,up:25000,pr:2};
const DCCOST=[0,2500000,6000000];
const AGENCY=[{n:'Kendi ekibiniz',m:0,g:1},{n:'Butik ajans',m:60000,g:1.5,pr:1},{n:'Dijital ajans',m:180000,g:2.4,pr:3},{n:'Ulusal ajans',m:450000,g:4,pr:5}];
const CATS=['Fırın','Süt','Kahvaltılık','Temel gıda','İçecek','Atıştırmalık','Et','Manav','Temizlik','Hazır gıda'];
const ORIGINS=[{id:'yerel',n:'Yerli üretici',cost:1,q:1,d:'Standart fiyat ve kalite.'},{id:'ciftci',n:'Çiftçi kooperatifi',cost:1.04,q:1.5,d:'Daha pahalı ama taze ve güvenilir: memnuniyet +3.',pr:2},{id:'ithal',n:'İthal ürün ağırlıklı',cost:.95,q:-1.5,d:'Ucuz ama kalite dalgalı: memnuniyet −2.',pr:1}];
/* ---------- Durum ---------- */
function xEnsure(){
  if(S.x)return S.x;
  const ci={};CATS.forEach(c=>ci[c]=1);
  S.x={fl:{van:0,kam:0,tir:0},dp:0,cold:0,ci,cih:[],con:[],org:'yerel',dc:{},
   so:{fol:0,post:false,ag:0,days:0},cs:640,late:0,sal:false,mgr:{},ipo:null,fr:0,frInc:0,
   mkt:{p:{},h:{},hold:{},cost:{}},spent:{inv:0},frt:0};
  xMarketInit();return S.x;
}
const pctS=(v)=>(v>=0?'+':'')+(v*100).toFixed(1).replace('.',',')+'%';
/* ---------- Maliyet etkenleri ---------- */
function fleetCover(){const x=xEnsure();return FLEET.reduce((a,f)=>a+x.fl[f.id]*f.cap,0)}
function xRegion(b){return REG[b.pi]}
function costF(b,i){
  const x=xEnsure(),cat=MENU[i][2];
  const c=x.con.find(k=>k.cat==cat);
  let f=c?c.f:x.ci[cat];
  f*=ORIGINS.find(o=>o.id==x.org).cost;
  f*=1-DEPOT[x.dp].disc;
  const op=S.branches.filter(q=>q.build<=0).length||1;
  f*=1-.008*Math.min(1,fleetCover()/op);
  if(x.dc[xRegion(b)])f*=1-.006*x.dc[xRegion(b)];
  return f;
}
function xCold(){return xEnsure().cold}
function xSatBonus(b){
  const x=xEnsure();let s=ORIGINS.find(o=>o.id==x.org).q;
  s+=Math.min(3,x.so.fol/400000);
  return s;
}
function xDemand(b){
  const x=xEnsure();let m=1+Math.min(.06,x.so.fol/5e6);
  if(x.dc[xRegion(b)])m*=1+.01*x.dc[xRegion(b)];
  if(x.fr)m*=1+Math.min(.03,x.fr*.0015);
  return m;
}
function xOutage(){const x=xEnsure();const op=S.branches.filter(q=>q.build<=0).length||1;return Math.max(.01,.08-.06*Math.min(1,fleetCover()/op)-x.dp*.012)}
/* ---------- Sözleşmeler ---------- */
function conOffer(cat,mo){const x=xEnsure();return Math.round(x.ci[cat]*(1+.012*mo/3+.01)*1000)/1000}
function signCon(cat,mo){
  const x=xEnsure();if(level()<2)return 'Sözleşmeler Seviye 2 gerektirir.';
  if(x.con.some(k=>k.cat==cat))return 'Bu kategoride zaten sözleşme var.';
  const f=conOffer(cat,mo);x.con.push({cat,f,left:mo*30,mo,idx0:x.ci[cat]});
  addNews(cat+' için '+mo+' aylık sabit fiyat sözleşmesi imzalandı.','g');return null;
}
function cancelCon(cat){const x=xEnsure();const k=x.con.findIndex(c=>c.cat==cat);if(k<0)return 'Sözleşme yok.';const pen=Math.round(180000*S.infl);if(S.cash<pen)return 'Cayma bedeli '+TL(pen)+' için kasa yetersiz.';S.cash-=pen;S.mon.other+=pen;x.con.splice(k,1);return null}
/* ---------- Filo, depo, DC ---------- */
function fleetCost(f){return Math.round(f.cost*S.infl/10000)*10000}
function buyFleet(id){const x=xEnsure(),f=FLEET.find(q=>q.id==id);if(level()<f.pr+1)return 'Seviye '+(f.pr+1)+' gerekir.';const c=fleetCost(f);if(S.cash<c)return 'Kasa yetersiz: '+TL(c);S.cash-=c;x.fl[id]++;S.pts+=4;return null}
function sellFleet(id){const x=xEnsure(),f=FLEET.find(q=>q.id==id);if(x.fl[id]<1)return 'Araç yok.';S.cash+=fleetCost(f)*.6;x.fl[id]--;return null}
function depotCost(l){return Math.round(DEPOT[l].cost*S.infl/10000)*10000}
function buyDepot(){const x=xEnsure(),n=x.dp+1;if(n>=DEPOT.length)return 'En üst seviye.';if(level()<DEPOT[n].pr+1)return 'Seviye '+(DEPOT[n].pr+1)+' gerekir.';const c=depotCost(n);if(S.cash<c)return 'Kasa yetersiz: '+TL(c);S.cash-=c;x.dp=n;S.pts+=25;addNews(DEPOT[n].n+' hizmete girdi.','g');return null}
function buyCold(){const x=xEnsure();if(x.cold)return 'Zaten var.';if(level()<COLD.pr+1)return 'Seviye '+(COLD.pr+1)+' gerekir.';const c=Math.round(COLD.cost*S.infl/10000)*10000;if(S.cash<c)return 'Kasa yetersiz: '+TL(c);S.cash-=c;x.cold=1;S.pts+=20;return null}
function dcCost(r){return Math.round(DCCOST[(xEnsure().dc[r]||0)+1]*S.infl/10000)*10000}
function buyDC(r){const x=xEnsure(),l=x.dc[r]||0;if(l>=2)return 'En üst seviye.';if(level()<3)return 'Dağıtım merkezi Seviye 3 gerektirir.';if(x.dp<1)return 'Önce bir depo gerekir.';const c=dcCost(r);if(S.cash<c)return 'Kasa yetersiz: '+TL(c);S.cash-=c;x.dc[r]=l+1;S.pts+=15;return null}
function setOrigin(id){const o=ORIGINS.find(q=>q.id==id);if(level()<(o.pr||0)+1)return 'Seviye '+((o.pr||0)+1)+' gerekir.';xEnsure().org=id;return null}
/* ---------- Sosyal medya ---------- */
function agencyMult(){return AGENCY[xEnsure().so.ag].g}
function setAgency(k){const x=xEnsure(),A=AGENCY[k];if(level()<(A.pr||0)+1)return 'Seviye '+((A.pr||0)+1)+' gerekir.';x.so.ag=k;return null}
function postCost(){return Math.round(2500*S.infl)}
/* ---------- Günlük/aylık kancalar ---------- */
function xDay(){
  const x=xEnsure();
  // hammadde endeksi: günlük küçük hareket
  for(const c of CATS){let v=x.ci[c];v+=(1-v)*.01+gauss()*.006+(S.monthInfl||.02)/30*.7;x.ci[c]=clamp(v,.8,1.9)}
  for(let i=x.con.length-1;i>=0;i--){if(--x.con[i].left<=0){addNews(x.con[i].cat+' sözleşmesi sona erdi.','i');x.con.splice(i,1)}}
  // sosyal medya
  const so=x.so;
  if(so.post&&S.cash>postCost()){S.cash-=postCost();S.mon.mkt+=postCost();so.days++;
    const g=so.fol*.006+120;so.fol+=g*agencyMult()*(.6+R()*.8);S.aw=clamp(S.aw+.012*agencyMult(),0,100)}
  else so.fol*=.9992;
  for(const c of S.mkt){const M=MKT.find(m=>m.id==c.id);if(M&&M.fol)so.fol+=M.fol/M.days}
  // otomatik yönetici
  if(S.env.di.d==1)for(const D of DEPT){const m=x.mgr[D.id];if(m&&m.auto&&S.dept[D.id]<5&&level()>=S.dept[D.id]+2&&S.cash>deptCost(D.id)*3)deptUp(D.id)}
  xMarketDay();
  // şube başına aylık toplayıcı
  for(const b of S.branches){if(b.build>0)continue;const m=b.ms||(b.ms={rev:0,net:0,cust:0,cogs:0,waste:0,com:0,d:0});m.rev+=b.day.gross;m.net+=b.day.net;m.cust+=b.day.cust;m.cogs+=b.day.cogs;m.waste+=b.day.waste;m.com+=b.day.com;m.d++}
}
function xMonth(m,di){
  const x=xEnsure();
  const op=S.branches.filter(b=>b.build<=0).length,cov=Math.min(op,fleetCover());
  const frt=Math.round(((op-cov)*4200+cov*1300)*S.infl);
  let up=0;for(const f of FLEET)up+=x.fl[f.id]*f.up*S.infl;
  up+=(DEPOT[x.dp].up+(x.cold?COLD.up:0))*S.infl;
  for(const r in x.dc)up+=x.dc[r]*45000*S.infl;
  let mg=0;for(const k in x.mgr)if(x.mgr[k].on)mg+=70000*S.infl;
  S.cash-=frt+up+mg;m.other+=frt+up+mg;m.frt=frt+up;x.frt=frt+up;
  if(x.sal){const cb=m.wages*.005;S.cash+=cb;m.other-=cb}
  if(x.fr){const inc=x.fr*Math.round(95000*S.infl*(.9+R()*.2));S.cash+=inc;m.other-=inc;x.frInc=inc;m.inc=inc}
  if(x.so.ag){const a=AGENCY[x.so.ag].m*S.infl;S.cash-=a;m.mkt+=a}
  for(const b of S.branches)b.ms={rev:0,net:0,cust:0,cogs:0,waste:0,com:0,d:0};
  xCredit();xIpoMonth(m);
  x.cih.push(+(CATS.reduce((a,c)=>a+x.ci[c],0)/CATS.length).toFixed(3));if(x.cih.length>36)x.cih.shift();
}
/* ---------- Kredi notu ---------- */
function xCredit(){
  const x=xEnsure();
  const debt=loanDebt()+payTotal(),nw=netWorth();
  let s=520;
  s+=clamp((nw-debt)/(Math.max(2e6,debt)*2),-1,1)*120;
  s+=Math.min(60,S.reports.length*3);
  s-=Math.min(160,x.late*18);
  if(S.cash<0)s-=40;
  s+=Math.min(60,level()*7);
  s+=x.sal?25:0;
  x.cs=Math.round(clamp(s,300,900));
  if(S.cash<-kmhLimit()*.8)x.late++;
  return x.cs;
}
function creditMult(){const s=xEnsure().cs;return clamp(1.18-(s-300)/600*.4,.8,1.25)-(xEnsure().sal?.02:0)}
function creditGrade(){const s=xEnsure().cs;return s>=800?'A+':s>=720?'A':s>=640?'B':s>=560?'C':'D'}
/* ---------- Banka ek ---------- */
function prepayLoan(i,amt){
  const l=S.loans[i];if(!l)return 'Kredi bulunamadı.';
  amt=Math.min(Math.round(amt/1000)*1000,l.bal);if(amt<10000)return 'En az ₺10.000 ödenebilir.';
  const fee=amt*.01;if(S.cash<amt+fee)return 'Kasa yetersiz.';
  S.cash-=amt+fee;S.mon.other+=fee;l.bal-=amt;
  if(l.bal<1){S.loans.splice(i,1);return null}
  const k=l.bal*l.r/l.pay;l.left=k>=1?l.left:Math.max(1,Math.ceil(-Math.log(1-k)/Math.log(1+l.r)));
  return null;
}
function toggleSalary(){const x=xEnsure();if(level()<2&&!x.sal)return 'Maaş anlaşması Seviye 2 gerektirir.';x.sal=!x.sal;return null}
function hireMgrD(id){const x=xEnsure();if(x.mgr[id]&&x.mgr[id].on){x.mgr[id]={on:false,auto:false};return null}if(level()<3)return 'Departman müdürü Seviye 3 gerektirir.';if(S.dept[id]<1)return 'Önce departmanı yükseltin.';x.mgr[id]={on:true,auto:false};return null}
function autoMgr(id){const m=xEnsure().mgr[id];if(!m||!m.on)return 'Önce müdür atayın.';m.auto=!m.auto;return null}
/* ---------- Halka arz ve franchise ---------- */
function ipoValue(){return Math.max(0,netWorth())*1.8}
function doIpo(p){
  const x=xEnsure();if(x.ipo)return 'Şirket zaten halka açık.';if(level()<6)return 'Halka arz Seviye 6 gerektirir.';
  if(netWorth()<30e6)return 'Halka arz için net varlık en az '+TL(30e6)+' olmalı.';
  const raise=ipoValue()*p*.97;S.cash+=raise;x.ipo={p,raise,t:S.t,val:ipoValue()};S.pts+=200;
  addNews('Halka arz tamamlandı: %'+Math.round(p*100)+' pay satıldı, '+TL(raise)+' kaynak sağlandı.','g');return null;
}
function xIpoMonth(m){const x=S.x;if(!x.ipo)return;const pr=Math.max(0,(S.lastReport?S.lastReport.profit:0));const d=pr*.25*x.ipo.p;if(d>0){S.cash-=d;m.other+=d}x.ipo.val=ipoValue()}
function frCost(){return Math.round(1400000*S.infl/10000)*10000}
function sellFranchise(){const x=xEnsure();if(level()<5)return 'Franchise Seviye 5 gerektirir.';if(x.fr>=25)return 'En fazla 25 bayi.';S.cash+=frCost();S.mon.other-=frCost();x.fr++;S.pts+=8;return null}
