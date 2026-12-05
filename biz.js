'use strict';
/* İş kuralları: şube açma/yönetme, personel, fiyat, pazarlama, yatırım, rakipler, prestij, olaylar */
const LISTQ=[{n:'Köşe başı dükkân',r:1.12,t:6},{n:'Cadde üstü dükkân',r:1,t:2},{n:'Ara sokak dükkânı',r:.82,t:-5}];
const FIRSTN=['Ahmet','Mehmet','Ayşe','Fatma','Mustafa','Elif','Zeynep','Emre','Burak','Selin','Deniz','Cem','Gül','Hakan','Seda','Murat','Aylin','Kemal','Esra','Oğuz'];
const LASTN=['Yılmaz','Kaya','Demir','Şahin','Çelik','Yıldız','Aydın','Öztürk','Arslan','Doğan','Kılıç','Aslan','Çetin','Koç','Kurt','Özdemir'];
function distOf(b){return b.dp}
function findDist(pi,di){return dprof(pi,di)}
function listingsOf(dp){return LISTQ.map((q,i)=>({id:i,...q}))}
/* ---- uygunluk ---- */
function typeBlock(type,dp){
  const T=BT[type];
  if(level()<T.pr+1)return 'Prestij seviyesi '+(T.pr+1)+' gerekir.';
  if(type=='kampus'&&dp.student<25)return 'Öğrenci oranı en az %25 olmalı (bu semtte %'+dp.student+').';
  if(type=='sahil'&&!dp.coast)return 'Yalnızca kıyı ilçelerinde açılabilir.';
  if(type=='metro'&&dp.traffic<60)return 'Trafik skoru en az 60 olmalı (bu semtte '+dp.traffic+').';
  if(type=='avm'&&(dp.traffic<65||dp.tier<1))return 'Trafik skoru 65+ ve Normal ya da üstü semt gerekir.';
  if(type=='katli'&&dp.traffic<55)return 'Trafik skoru en az 55 olmalı.';
  if(type=='hiper'&&(dp.traffic<50||dp.pop<60000))return 'Trafik skoru 50+ ve nüfus 60 bin+ gerekir.';
  return null;
}
function distLocked(dp){return level()<dp.lock+1?'Bu semt prestij seviyesi '+(dp.lock+1)+' ile açılır.':null}
function branchesIn(pi,di){return S.branches.filter(b=>b.pi==pi&&b.di==di)}
function estStock(type,dp,days){
  const T=BT[type];let base=(40+dp.traffic*3)*T.vol;base*=clamp(.8+dp.pop/400000,.8,1.3);let t=0;
  for(let i=0;i<MENU.length;i++){const m=MENU[i];t+=base*m[6]/100*T.bk*days*m[3]/(1+m[5])*m[4]*CRK*S.infl}
  return t;
}
function openQuote(type,dp,lqId){
  const lq=LISTQ[lqId||0],fit=fitCost(type,dp),rent=rentOf(type,dp,lq);
  const dep=rent*3,stock=estStock(type,dp,3)*(1+.05);
  return {fit,rent,dep,stock,total:fit+dep+stock+30000*S.infl,lq,build:3+Math.ceil(BT[type].m2/500)};
}
function openBranch(pi,di,type,lqId,name){
  const dp=dprof(pi,di);
  const e=distLocked(dp)||typeBlock(type,dp);if(e)return e;
  const q=openQuote(type,dp,lqId);
  if(S.cash<q.total)return 'Kasa yetersiz: '+TL(q.total)+' gerekir.';
  const sameT=branchesIn(pi,di).length;
  const b=mkBranch({pi,di,type,rent:q.rent,locT:q.lq.t,lq:q.lq,fit:q.fit,build:q.build,name:name||null});
  b.dep=q.dep;
  if(sameT)b.name+=' '+(sameT+1);
  const sc=stockUp(b,3);
  S.cash-=q.fit+q.dep+sc+30000*S.infl;S.mon.other+=30000*S.infl;
  S.branches.push(b);
  S.pts+=40;if(!S.cnt.first[type]){S.cnt.first[type]=1;S.pts+=60}
  addNews(b.name+' için kira sözleşmesi imzalandı. '+q.build+' gün içinde açılacak.','g');
  return null;
}
function closeBranch(b){
  const sev=payrollOf(b)*1;
  S.cash-=sev;S.cash+=(b.dep||0)+stockValueOf(b)*.4;
  S.mon.other+=sev;
  S.branches=S.branches.filter(x=>x!==b);
  addNews(b.name+' kapatıldı.','b');
}
function stockValueOf(b){let t=0;for(let i=0;i<MENU.length;i++)t+=b.st[i]*b.ac[i];return t}
function sellValue(b){ // devren satış değeri
  const pf=b.pf30.length?b.pf30.reduce((a,x)=>a+x,0)/b.pf30.length*30:0;
  return Math.max(b.fit*.35,pf*8)+b.fit*.4+stockValueOf(b)*.8;
}
function sellBranch(b){const v=sellValue(b);S.cash+=v+(b.dep||0);S.branches=S.branches.filter(x=>x!==b);S.mon.other-=0;addNews(b.name+' devren satıldı: '+TL(v),'g');return v}
/* ---- personel ---- */
function setStaff(b,role,d){
  const cur=b.staff[role];
  if(d>0){if(cur+d>maxStaff(b,role))return 'Bu şubede bu pozisyon için kadro dolu.';b.staff[role]+=d;return null}
  if(cur+d<0)return null;
  b.staff[role]+=d;const sev=wageOf(role,b)*-d*1.2;S.cash-=sev;S.mon.other+=sev;b.morale=Math.max(5,b.morale-3);return null;
}
function maxStaff(b,role){const T=BT[b.type];const k=Math.max(2,Math.ceil(T.m2/60));return role=='kasa'?Math.max(6,Math.ceil(k*1.5)):role=='kurye'?12:Math.ceil(k*1.5)}
function setWage(b,lv){b.wl=clamp(lv,0,3)}
function mgrCands(b){
  const r=mulberry(hash('m'+b.id+'|'+Math.floor(S.t/14)));
  return [0,1,2].map(i=>{const sk=1+Math.floor(r()*5);return {n:FIRSTN[(r()*FIRSTN.length)|0]+' '+LASTN[(r()*LASTN.length)|0],skill:sk,sal:Math.round(WAGE0*(1.5+sk*.4)/1000)*1000}});
}
function hireMgr(b,c){if(b.mgr)return 'Zaten bir müdür var.';if(level()<2)return 'Müdür kadrosu prestij seviyesi 2 ile açılır.';b.mgr={n:c.n,skill:c.skill,sal:c.sal};return null}
function fireMgr(b){if(!b.mgr)return;const sev=b.mgr.sal*S.wageIdx*2;S.cash-=sev;S.mon.other+=sev;b.mgr=null}
/* ---- fiyat/menü ---- */
function setPrice(b,i,m){b.pm[i]=clamp(Math.round(m*100)/100,.6,1.8)}
function setAllPrices(b,m){for(let i=0;i<MENU.length;i++)setPrice(b,i,m)}
function chainPrice(i,m){for(const b of S.branches)setPrice(b,i,m)}
function chainAll(m){for(const b of S.branches)setAllPrices(b,m)}
function itemPrice(b,i){return Math.round(itemRef(b,i)*b.pm[i]*2)/2||1}
function itemMargin(b,i){const p=itemPrice(b,i)/(1+MENU[i][5]);const c=itemCost(b,i);return (p-c)/p}
function setSup(b,id){const s=SUP.find(x=>x.id==id);if(!s||level()<s.pr+1)return 'Seviye yetersiz.';b.sup=id;return null}
function chainSup(id){const s=SUP.find(x=>x.id==id);if(!s||level()<s.pr+1)return 'Seviye yetersiz.';for(const b of S.branches)b.sup=id;return null}
/* ---- şube işlemleri ---- */
function upgradeBranch(b){
  if(b.lvl>=UPG.length-1)return 'En üst seviyedesiniz.';
  const c=Math.round(b.fit*UPG[b.lvl+1].cost);if(S.cash<c)return 'Kasa yetersiz: '+TL(c);
  if(level()<b.lvl+2)return 'Bir sonraki yükseltme için prestij seviyesi '+(b.lvl+2)+' gerekir.';
  S.cash-=c;b.lvl++;b.fit+=c;b.off=1;addNews(b.name+' '+UPG[b.lvl].n+' seviyesine yükseltildi (1 gün kapalı).','g');return null;
}
function adQuote(b,k){const t=[[25000,7,.06],[60000,14,.12],[140000,21,.22]][k];const f=[.8,1,1.3,1.8][b.dp.tier]*S.infl;return {cost:Math.round(t[0]*f/1000)*1000,days:t[1],pw:t[2]}}
function buyAd(b,k){const q=adQuote(b,k);if(S.cash<q.cost)return 'Kasa yetersiz.';S.cash-=q.cost;S.mon.mkt+=q.cost;b.ad={left:q.days,pw:q.pw};return null}
function setPos(b,k){b.pos=k}
function togglePlat(b,id){
  const p=PLAT.find(x=>x.id==id);if(level()<p.pr+1)return 'Seviye '+(p.pr+1)+' gerekir.';
  if(!b.plat[id]&&b.staff.kurye<1)return 'Önce en az bir kurye işe alın.';
  b.plat[id]=!b.plat[id];return null;
}
/* ---- pazarlama / yatırım / departman ---- */
function mktCost(M){return Math.round(M.cost*S.infl/1000)*1000}
function buyMkt(id){
  const M=MKT.find(x=>x.id==id);if(level()<M.pr+1)return 'Seviye '+(M.pr+1)+' gerekir.';
  if(S.mkt.some(x=>x.id==id))return 'Bu kampanya zaten yürüyor.';
  const c=mktCost(M);if(S.cash<c)return 'Kasa yetersiz.';
  S.cash-=c;S.mon.mkt+=c;S.mkt.push({id,left:M.days});return null;
}
function invCost(I){return Math.round(I.cost*S.infl/10000)*10000}
function buyInv(id){
  const I=INV.find(x=>x.id==id);if(S.inv[id])return 'Zaten yapıldı.';if(level()<I.pr+1)return 'Seviye '+(I.pr+1)+' gerekir.';
  const c=invCost(I);if(S.cash<c)return 'Kasa yetersiz: '+TL(c);S.cash-=c;S.inv[id]=S.t;S.pts+=30;addNews(I.n+' yatırımı tamamlandı.','g');return null;
}
function deptCost(id){const l=S.dept[id];return Math.round(1500000*Math.pow(l+1,1.4)*S.infl/10000)*10000}
function deptUp(id){const l=S.dept[id];if(l>=5)return 'En üst seviye.';if(level()<l+2)return 'Seviye '+(l+2)+' gerekir.';const c=deptCost(id);if(S.cash<c)return 'Kasa yetersiz.';S.cash-=c;S.dept[id]++;return null}
function deptRun(id){return Math.round((id=='ik'||id=='finans'?90000:120000)*S.infl)}
/* ---- yer gezme ---- */
function inspectCost(dp){return Math.round(6000*[.8,1,1.3,1.7][dp.tier]*S.infl/500)*500}
function inspect(pi,di){const dp=dprof(pi,di);const c=inspectCost(dp);const k=pi+'/'+di;if(S.insp[k])return null;if(S.cash<c)return 'Kasa yetersiz.';S.cash-=c;S.mon.other+=c;S.insp[k]=S.t;return null}
function estimate(pi,di,type,lqId){
  const dp=dprof(pi,di),lq=LISTQ[lqId||0];
  const b={type,dp,locT:lq.t};
  const base=baseCust(b);const aw=1+S.aw*.0041;
  const lo=Math.round(base*aw*.78),hi=Math.round(base*aw*1.12);
  return {lo,hi,rev:[lo,hi].map(c=>c*BT[type].bk*MENU.reduce((a,m)=>a+m[3]/(1+m[5])*m[6]/100,0)*S.infl*dp.lev)}
}
/* ---- online (kilitli) ---- */
const ONL_COST=6000000;
function onlineUnlock(){return level()>=4}
function buyOnline(){if(!onlineUnlock())return 'Seviye 4 gerekir.';if(S.online.on)return 'Zaten açık.';if(S.cash<ONL_COST*S.infl)return 'Kasa yetersiz.';S.cash-=ONL_COST*S.infl;S.online.on=true;S.pts+=120;return null}
function onlineDay(){
  const o=S.online;if(!o.on)return;
  const orders=Math.round(S.aw*14*(1+level()*.12)*(.8+R()*.4)*(S.inv.kurye?1.15:1));
  const basket=480*S.infl;const gross=orders*basket,net=gross/1.08;
  const cogs=net*.78,com=net*.14+orders*38*S.infl;
  S.cash+=gross*.97-com;S.mon.net+=net;S.mon.rev+=gross;S.mon.cogs+=cogs;S.mon.com+=com;S.kdvOut+=gross-net;S.kdvIn+=cogs*.08;
  S.day.net+=net;S.day.cust+=orders;o.orders=orders;o.rev=net;
  S.cash-=cogs*1.08;
}
/* ---- Rakipler ---- */
function makeRivals(){
  const r=mulberry(777);
  return RIVALN.map((n,i)=>{const br=Math.round(6+Math.pow(r(),2.2)*520);return {n,br,rev:br*(1.4e6+r()*1.8e6),sat:Math.round(52+r()*30),g:.004+r()*.012}});
}
function rivalsMonth(){
  for(const v of S.rivals){const gr=1+v.g+(S.monthInfl||0.02)+gauss()*.006;v.rev*=gr;if(R()<.35)v.br+=Math.max(0,Math.round(v.br*.01*(1+R())));v.sat=clamp(v.sat+gauss()*1.2,40,92)}
}
function myScore(){const r=S.lastReport;return {n:S.name,br:S.branches.length,rev:r?r.net:0,sat:avgSat(),me:true}}
function ranking(key){
  const all=S.rivals.map(v=>({n:v.n,br:v.br,rev:v.rev,sat:v.sat})).concat([myScore()]);
  all.sort((a,b)=>b[key]-a[key]);return all;
}
function myRank(key){return ranking(key||'rev').findIndex(x=>x.me)+1}
/* ---- Prestij ---- */
function prestigeDay(){
  let g=0;
  for(const b of S.branches){if(b.build>0)continue;g+=.9*(b.sat/70)*(BT[b.type].m2>=1000?1.6:1)}
  g+=S.aw/60;
  S.pts+=g;
}
function milestones(rep){
  const th=[[1e6,150],[5e6,400],[20e6,1200],[80e6,3500],[300e6,10000]];
  for(let i=S.milestone;i<th.length;i++){if(rep.net>=th[i][0]){S.pts+=th[i][1];S.milestone=i+1;addNews('Aylık net satış '+TLK(th[i][0])+' eşiğini aştı! +'+th[i][1]+' prestij puanı.','g')}}
  if(rep.profit>0)S.pts+=5*S.branches.length;
}
/* ---- Olaylar ---- */
function randomEvent(){
  if(!S.branches.length||R()>.035)return;
  const bs=S.branches.filter(b=>b.build<=0);if(!bs.length)return;
  const b=bs[(R()*bs.length)|0],k=(R()*5)|0;
  if(k==0){b.off=1;addNews(b.name+': elektrik kesintisi nedeniyle bugün satış yapılamadı.','b')}
  else if(k==1){S.aw=Math.min(100,S.aw+2);addNews('Basında olumlu haber: zincirin bilinirliği arttı.','g')}
  else if(k==2){if(b.sat<55){const f=Math.round(payrollOf(b)*.2);S.cash-=f;S.mon.other+=f;addNews(b.name+': belediye denetiminde '+TL(f)+' idari para cezası kesildi.','b')}else{S.pts+=20;addNews(b.name+' gıda denetiminden tam puan aldı. +20 prestij.','g')}}
  else if(k==3){b.dp.rivals++;addNews(b.dp.name+' bölgesinde yeni bir rakip market açıldı ('+b.name+' etkilenebilir).','b')}
  else{S.infl*=1.012;addNews('Toptan fiyatlarında zam dalgası: maliyetler yaklaşık %1,2 arttı.','b')}
}
