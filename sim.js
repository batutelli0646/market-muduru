'use strict';
/* Simülasyon çekirdeği: durum, şube kurma, saatlik satış modeli, gün/ay döngüsü */
let S=null;
let _rs=1;
function R(){_rs|=0;_rs=_rs+0x6D2B79F5|0;let t=Math.imul(_rs^_rs>>>15,1|_rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
function seedRng(n){_rs=n|0||1}
function gauss(){return (R()+R()+R()+R()-2)*1.2}
function srnd(x){const f=Math.floor(x);return f+(R()<x-f?1:0)}
const NR=ROLES.length;
function newBranchStaff(){return {kasa:0,reyon:0,sarkuteri:0,depo:0,temiz:0}}
function newStats(){return {cust:0,gross:0,net:0,cogs:0,com:0,units:0,lostC:0,lostU:0,onl:0,waste:0,kdv:0}}
/* ---------- Yeni oyun ---------- */
function newGame(o){
  seedRng(o.seed||(Date.now()&0x7fffffff));
  S={v:VER,seed:_rs,name:o.name||'Yıldız Market',owner:o.owner||'Müdür',t:0,h:8,cash:o.cash||3000000,
   infl:1,wageIdx:1,rentIdx:1,aw:3,pts:0,bid:1,branches:[],recv:[],pay:[],loans:[],kmhBase:600000,neg:0,
   mkt:[],inv:{},dept:{satin:0,ik:0,pazarlama:0,finans:0,operasyon:0},mgrDays:0,
   cur:null,mon:mReset(),reports:[],day:newStats(),dayHist:[],kdvIn:0,kdvOut:0,kdvCarry:0,kdvDue:0,taxDue:0,monthInfl:.02,taxCarry:0,lossCarry:0,
   news:[],weather:{c:'Güneşli',t:8},env:null,insp:{},list:{},speed:0,sound:true,
   home:{pi:o.pi,di:o.di},mk:{lvl:0,seen:{}},ach:{},over:false,milestone:0,evts:[],events:[],lastReport:null,tutor:1,online:{on:false,orders:0,rev:0},
   cnt:{first:{}},country:'tr',sel:{tab:'ana'},fil:{q:'',type:'',prov:'',sort:'ciro'},opt:{auto:true}};
  S.env=dayEnv();xEnsure();
  return S;
}
function mReset(){return {frt:0,inc:0,rev:0,net:0,cogs:0,waste:0,com:0,wages:0,rent:0,util:0,mkt:0,interest:0,other:0,tax:0,cust:0,units:0,kdvOut:0,kdvIn:0,loss:0,days:0}}
function level(){return PLV.length} // prestij kaldırıldı: tüm içerik açık
function nextLvl(){const l=level();return l>=PLV.length?null:PLV[l]}
function addNews(t,k){S.news.unshift({t:S.t,h:S.h,m:t,k:k||'i'});if(S.news.length>60)S.news.length=60;if(typeof onNews=='function')onNews(t,k)}
/* ---------- Takvim ve ortam ---------- */
function dayEnv(){
  const di=dateInfo(S.t),hol=holidayOf(S.t),ram=ramadanOn(S.t);
  const m=di.m;
  const base=[3,4,8,13,18,23,27,27,22,16,10,5][m];
  const r=R();let c='Güneşli';const t=Math.round(base+gauss()*4);
  if(r<.18)c='Bulutlu';
  if(r<.1+(m>=10||m<=2?.14:.04)){c=t<=1?'Karlı':'Yağmurlu'}
  if(t>=32)c='Çok sıcak';
  S.weather={c,t};
  let wm=1;if(c=='Yağmurlu')wm=.93;if(c=='Karlı')wm=.8;if(c=='Çok sıcak')wm=.97;
  return {di,hol,ram,wm,hot:t>=28,cold:t<=6,season:m,dm:(hol?hol[1]:1)*(ram?1.1:1)};
}
/* ---------- Şube ---------- */
function reqKasa(b){const T=BT[b.type];const peak=b.base*Math.max(...CURVE.wk)*1.25*(1+S.aw*.0041);return Math.max(1,Math.ceil(peak/(T.cap*UPG[b.lvl].cap*(1+S.dept.operasyon*.02)*.85)))}
function reqReyon(b){const T=BT[b.type];return Math.max(1,Math.ceil(T.m2/(T.m2<=400?80:T.m2<=1500?60:100)))}
function reqSark(b){return BT[b.type].m2>=400?Math.ceil(BT[b.type].m2/600):0}
function reqDepo(b){return BT[b.type].m2>=400?Math.ceil(BT[b.type].m2/400):0}
function reqTemiz(b){return Math.max(1,Math.ceil(BT[b.type].m2/500))}
function baseCust(b){
  const T=BT[b.type],d=b.dp;
  let v=(40+(d.traffic+b.locT)*3)*T.vol;
  if(b.type=='kampus')v*=.7+d.student/50;
  if(b.type=='metro')v*=.8+d.traffic/200;
  v*=clamp(.8+d.pop/400000,.8,1.3);
  return v;
}
function itemRef(b,i){return MENU[i][3]*b.dp.lev*S.infl}
function itemCost(b,i){
  const m=MENU[i],sup=SUP.find(s=>s.id==b.sup)||SUP[0];
  let c=m[3]/(1+m[5])*m[4]*CRK*S.infl*sup.cost*(1-S.dept.satin*.007);
  c*=costF(b,i);
  return c;
}
function mkBranch(o){
  const dp=dprof(o.pi,o.di),T=BT[o.type];
  const b={id:S.bid++,name:o.name||(dp.prov+' '+dp.name+' '+T.n.split(' ')[0]),pi:o.pi,di:o.di,type:o.type,lvl:0,m2:T.m2,
   rent:o.rent,locT:o.locT||0,lq:o.lq||'',open:true,build:o.build||3,since:S.t,staff:newBranchStaff(),wl:1,morale:65,mgr:null,
   sup:'yerel',cover:3,pos:0,ad:{left:0,pw:0},sat:62,qc:0,hist:[],hr:new Array(24).fill(0),day:newStats(),
   st:[],ac:[],pm:[],avg:[],lost:[],sold:[],on:[],ltInit:1,dpo:[],lt:{},ar:{},shd:1,dl:0,mk:0,stt:[],sttD:-1,shelf:'dengeli',cm:{},inb:[],ever:0,prof:[],ret:0,fit:o.fit,paid:o.paid||0,rev30:[],pf30:[]};
  b.dp=dp;b.base=baseCust(b);
  const need={kasa:reqKasa(b),reyon:reqReyon(b),sarkuteri:reqSark(b),depo:reqDepo(b),temiz:reqTemiz(b)};
  for(const k in need)b.staff[k]=need[k];
  for(let i=0;i<MENU.length;i++){b.pm.push(1);b.st.push(0);b.ac.push(0);b.avg.push(0);b.lost.push(0);b.sold.push(0);b.dpo.push(0);b.on.push(i<BASEN?1:0)}
  return b;
}
function stockUp(b,days){ // açılışta ilk stok (depoya); maliyet döndürür
  let tot=0;const sh=shares(b),T=BT[b.type];
  for(let i=0;i<MENU.length;i++){
    if(!isOn(b,i))continue;
    const est=b.base*sh[i]/100*T.bk*days,c=itemCost(b,i);
    b.avg[i]=est/days;addDepo(b,i,est,c);tot+=est*c*(1+MENU[i][5]);
  }
  fillShelf(b);return tot;
}
function fitCost(type,dp){return BT[type].fit*S.infl*(dp?[.9,1,1.12,1.3][dp.tier]:1)}
function rentOf(type,dp,lq){return Math.round(dp.rentm2*BT[type].m2*BT[type].rentF*S.rentIdx*(lq?lq.r:1)/100)*100}
function staffTotal(b){let n=0;for(const k in b.staff)n+=b.staff[k];return n}
function wageOf(role,b){const r=ROLES.find(x=>x.id==role);return Math.round(WAGE0*S.wageIdx*r.w*WLV[b.wl][1]*b.dp.rf.wage/100)*100}
function payrollOf(b){let t=0;for(const k in b.staff)t+=b.staff[k]*wageOf(k,b);if(b.mgr)t+=b.mgr.sal*S.wageIdx;return t}
function utilOf(b){return Math.round(BT[b.type].m2*200*S.infl/100)*100}
/* ---------- Saatlik satış ---------- */
function priceIndex(b){let a=0,w=0;for(let i=0;i<MENU.length;i++){if(!isOn(b,i))continue;const x=MENU[i][3]*itemW(b,i);a+=x*b.pm[i];w+=x}return a/(w||1)}
function isOpenHour(b,h){const T=BT[b.type],[o,c]=T.open;return b.open&&b.build<=0&&h>=o&&h<c&&!(b.off&&b.off>0)}
function demandMult(b,env){
  const T=BT[b.type],d=b.dp;
  let m=env.dm*env.wm*(1+S.aw*.0041)*(.7+.6*b.sat/100);
  const pi=priceIndex(b);m*=clamp(1-(pi-1)*1.4,.4,1.45);
  m*=1.1/(1+.03*d.rivals);
  if(b.ad.left>0)m*=1+b.ad.pw;
  if(S.mkt.some(x=>x.id=='sadakat'))m*=1.04;
  m*=xDemand(b);
  if(b.type=='sahil'){const mo=env.season;m*=(mo>=5&&mo<=8)?1.8:(mo<=2||mo==11)?.45:1}
  else if(d.coast&&env.season>=5&&env.season<=8)m*=1.1;
  if(b.type=='gece'&&(env.di.dow==5||env.di.dow==6))m*=1.2;
  if(b.type=='kampus'){const mo=env.season;if(mo==5||mo==6||mo==7)m*=.55}
  if(b.type=='avm'&&env.di.dow>=5)m*=1.1;
  if(env.hol&&env.hol[1]<.8&&b.type!='gece')m*=1; // bayram 1. gün zaten dm ile düşük
  return m;
}
function hourSim(b,env){
  const h=S.h;
  if(!isOpenHour(b,h))return;
  const T=BT[b.type],dm=b.dm;
  const curve=env.ram?CURVE.rm:b.type=='gece'?CURVE.nt:(env.di.dow==0||env.di.dow==6?CURVE.we:CURVE.wk);
  restock(b);
  const PM=promoMap(env.di.dow),shf=shelfOf(b),rf=b.dp.rf,SH=shares(b);
  const lam=b.base*curve[h]*dm*promoCust(PM);
  let dem=Math.max(0,Math.round(lam+gauss()*Math.sqrt(lam)*.7));
  const cap=Math.floor(b.staff.kasa*T.cap*UPG[b.lvl].cap*(1+S.dept.operasyon*.02)*(.7+.3*b.morale/100));
  let served=Math.min(dem,cap);
  const lostQ=dem-served;
  b.day.lostC+=lostQ;b.qc+=dem;
  // online siparişler
  let onl=0,onlComm=0;
  const cust=served+onl;
  if(cust<=0)return;
  const bk=T.bk*(b.sat>75?1.05:1)*(env.ram?1.12:1)*(1+(rf.inc-1)*.5)*(1+shf.b);
  let gross=0,net=0,cogs=0,kdv=0,units=0;
  for(let i=0;i<MENU.length;i++){
    const m=MENU[i];
    if(!isOn(b,i))continue;
    const g0=m[9];
    const pp=PM[m[2]]||PM.all,pe=b.pm[i]*(pp?pp.pf:1);
    let u=cust*SH[i]/100*bk*Math.pow(1/pe,m[7])*(.88+.24*R())*(pp?pp.uf:1)*(shf.m[m[2]]||1)*plDem(m[2]);
    if(env.hot&&(g0==MI.su.i||g0==MI.gazli.i||g0==MI.dondurma.i||g0==MI.mesrubat.i))u*=1.6;
    if(env.cold&&(g0==MI.cay.i||g0==MI.kahve.i||g0==MI.hazir.i))u*=1.2;
    if(b.type=='kampus'&&(m[2]=='Atıştırmalık'||m[2]=='Hazır gıda'||m[2]=='İçecek'))u*=1.35;
    if(b.type=='metro'||b.type=='gece'){if(m[2]=='Et'||m[2]=='Temel gıda'&&g0!=MI.kahve.i)u*=.7}
    if(b.type=='sahil'&&(m[2]=='İçecek'||m[2]=='Atıştırmalık'))u*=1.3;
    u=srnd(u);if(u<=0)continue;
    const have=b.st[i];
    if(u>have){const l=u-have;b.lost[i]+=l;b.day.lostU+=l;u=Math.floor(have);if(have-u>0&&R()<have-u)u++;}
    if(u<=0)continue;
    b.st[i]-=u;b.sold[i]+=u;sellLots(b,i,u);
    const pr=Math.round(itemRef(b,i)*pe*2)/2||1;
    const g=u*pr,n=g/(1+m[5]);
    gross+=g;net+=n;kdv+=g-n;cogs+=u*b.ac[i];units+=u;
    catAcc(b,m[2],n,u*b.ac[i],pp,u);
    if(b.mk&&isPer(i)){const ne=nearExp(b,i),q=Math.min(ne,b.st[i],Math.ceil(cust*.05));
      if(q>=1){b.st[i]-=q;b.sold[i]+=q;sellLots(b,i,q);const g2=q*pr*.65,n2=g2/(1+m[5]);gross+=g2;net+=n2;kdv+=g2-n2;cogs+=q*b.ac[i];units+=q;b.day.mkd=(b.day.mkd||0)+q;catAcc(b,m[2],n2,q*b.ac[i],null,q)}}
  }
  const w=env;
  // ödeme karması
  const mix=b.mix||PAYMIX,pos=POS[b.pos];
  const cashS=gross*mix.nakit,cardS=gross*mix.kart,mealS=gross*mix.yemek;
  const comCard=cardS*pos.com,comMeal=mealS*.06;
  const onlG=gross*onl/cust,onlC=onlG*(onlComm/Math.max(1,onl));
  S.cash+=cashS*(1-onl/cust);
  const cs=cardS*(1-onl/cust),ms=mealS*(1-onl/cust);
  if(cs>0)addRecv(S.t+pos.val,cs-comCard*(1-onl/cust));
  if(ms>0)addRecv(S.t+21,ms-comMeal*(1-onl/cust));
  if(onlG>0)addRecv(S.t+7,onlG-onlC);
  const com=comCard*(1-onl/cust)+comMeal*(1-onl/cust)+onlC;
  const d=b.day;d.cust+=cust;d.gross+=gross;d.net+=net;d.cogs+=cogs;d.com+=com;d.units+=units;d.onl+=onl;d.kdv+=kdv;
  b.hr[h]+=net;
  S.kdvOut+=kdv;
}
function addRecv(day,amt){const r=S.recv;for(let i=r.length-1;i>=0;i--){if(r[i][0]==day){r[i][1]+=amt;return}}r.push([day,amt])}
/* ---------- Tik ---------- */
function tick(){
  if(S.over)return;
  const env=S.env;
  for(const b of S.branches){
    if(b.build>0)continue;
    if(S.h==0||!b.dm)b.dm=demandMult(b,env);
    hourSim(b,env);
  }
  if(typeof hourHook=='function')hourHook();
  S.h++;
  if(S.h>=24){S.h=0;dayEnd();S.t++;dayStart()}
}
function dayStart(){
  S.env=dayEnv();
  for(const b of S.branches){b.dm=0;b.hr.fill(0);b.day=newStats();b.qc=0;b.lost.fill(0);b.sold.fill(0);if(b.off>0)b.off--}
  S.day=newStats();
  const di=S.env.di;
  if(di.d==1)monthStart(di);
  if(typeof dayStartHook=='function')dayStartHook();
}
function dayEnd(){
  const env=S.env;S.mon.days++;
  for(const b of S.branches){
    if(b.build>0){b.build--;if(b.build==0){addNews(b.name+' açıldı! İyi satışlar.','g');b.since=S.t}continue}
    // zayiat: süresi dolan partiler
    const waste=expireDay(b);
    for(let i=0;i<MENU.length;i++)b.avg[i]=b.avg[i]*.8+(b.sold[i]+b.lost[i])*.2;
    b.day.waste=waste;
    updateSat(b,env);
    accumulate(b);
    if(b.ad.left>0){b.ad.left--}
    b.hist.push({t:S.t,rev:b.day.net,cust:b.day.cust,sat:b.sat,pf:dailyProfit(b)});if(b.hist.length>90)b.hist.shift();
  }
  if(typeof dayEndHook=='function')dayEndHook();
}
function dailyProfit(b){const d=b.day;return d.net-d.cogs-d.waste-d.com-(b.rent+payrollOf(b)+utilOf(b))/30}
function accumulate(b){
  const d=b.day,m=S.mon;
  m.net+=d.net;m.rev+=d.gross;m.cogs+=d.cogs;m.waste+=d.waste;m.com+=d.com;m.cust+=d.cust;m.units+=d.units;
  const t=S.day;for(const k in d)t[k]+=d[k];
  b.rev30.push(d.net);if(b.rev30.length>30)b.rev30.shift();
  b.pf30.push(dailyProfit(b));if(b.pf30.length>30)b.pf30.shift();
}
function updateSat(b,env){
  const d=b.day;
  const pi=priceIndex(b);
  let tg=56+xSatBonus(b);
  tg+=clamp((1-pi)*60,-22,16);
  const out=d.lostU/Math.max(1,d.units+d.lostU);
  tg-=clamp(out*90,0,32);
  const wait=d.lostC/Math.max(1,d.lostC+d.cust-d.onl);
  tg-=clamp(wait*70,0,30);
  const rq=reqReyon(b);if(b.staff.reyon<rq)tg-=Math.min(15,(rq-b.staff.reyon)*5);
  tg+=UPG[b.lvl].dec;
  tg+=b.staff.temiz>=reqTemiz(b)?4:-6;
  const sup=SUP.find(s=>s.id==b.sup)||SUP[0];tg+=(sup.q-.9)*80;
  tg+=(b.morale-60)*.15;
  if(b.mgr)tg+=b.mgr.skill*2;
  if(S.mkt.some(x=>x.id=='sadakat'))tg+=4;
  if(!isOpenHour(b,12)&&b.type!='gece')tg-=0;
  b.sat=clamp(b.sat+(tg-b.sat)*.22,5,100);
  // moral
  let mt=60+WLV[b.wl][2]+0+S.dept.ik*2+(b.mgr?b.mgr.skill:0);
  const kq=reqKasa(b);if(b.staff.kasa<kq)mt-=Math.min(18,(kq-b.staff.kasa)*6);
  b.morale=clamp(b.morale+(mt-b.morale)*.1,5,100);
  if(b.morale<35&&R()<.03){const roles=['kasa','reyon','depo','temiz'].filter(k=>b.staff[k]>1);if(roles.length){const k=roles[(R()*roles.length)|0];b.staff[k]--;addNews(b.name+': düşük moral nedeniyle bir '+ROLES.find(x=>x.id==k).n.toLowerCase()+' işten ayrıldı.','b')}}
}
/* ---------- Ay başı ---------- */
function monthStart(di){
  const prevM=S.mon;
  if(typeof monthEndHook=='function')monthEndHook(di);
  S.mon=mReset();
}
/* ---------- Kısayol hesaplar ---------- */
function branchDailyEst(b){ // son 7 günün ortalama net satışı
  const h=b.hist.slice(-7);if(!h.length)return {rev:0,cust:0,pf:0};
  const s=h.reduce((a,x)=>({rev:a.rev+x.rev,cust:a.cust+x.cust,pf:a.pf+x.pf}),{rev:0,cust:0,pf:0});
  return {rev:s.rev/h.length,cust:s.cust/h.length,pf:s.pf/h.length};
}
function monthlyFixed(b){return b.rent+payrollOf(b)+utilOf(b)}
