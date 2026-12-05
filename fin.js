'use strict';
/* Finans: tedarik, ödemeler, banka, vergi, aylık raporlar, enflasyon, günlük/aylık kancalar */
function sup(b){return SUP.find(s=>s.id==b.sup)||SUP[0]}
/* ---------- Tedarik (gece siparişi) ---------- */
function procure(b){
  const sp=sup(b);let free=depoCap(b)-depoUsed(b)-inboundVol(b);
  const arr={},unit={};
  const idx=[];for(let i=0;i<MENU.length;i++)if(isOn(b,i))idx.push(i);
  idx.sort((p,q)=>b.avg[q]-b.avg[p]);
  for(const i of idx){
    const inb=b.inb.reduce((a,o)=>a+(o.items[i]||0),0),have=totStock(b,i),v=vol(i);
    const tgt=b.avg[i]*b.cover;
    // acil alım: teslim süresi uzunsa ve stok bitiyorsa yerel toptancıdan
    if(sp.lead>0&&have+inb<b.avg[i]*(.9+sp.lead*.3)&&have<b.avg[i]*.8){
      const q=Math.ceil(b.avg[i]*1.0);
      if(q*v<=free){const c=itemCost(b,i)*1.08/(sp.cost)*SUP[0].cost;buyNow(b,i,q,c);free-=q*v}
    }
    let need=tgt+b.avg[i]*sp.lead-have-inb;
    if(need<1)continue;
    let q=Math.min(Math.ceil(need),Math.floor(free/v));
    if(q<1)continue;free-=q*v;
    const c=itemCost(b,i)*qdisc(q)*bcDisc(i);
    if(sp.lead==0)buyNow(b,i,q,c,sp);
    else{arr[i]=q;unit[i]=c}
  }
  const ks=Object.keys(arr);
  if(ks.length){let t=0,v=0;for(const i of ks){const c=unit[i];t+=arr[i]*c;v+=arr[i]*c*MENU[i][5];bcBuy(+i,arr[i])}
    b.inb.push({day:S.t+1+sp.lead+(R()<xOutage()?1:0),items:arr,unit,cost:t,vat:v});
    payFor(t+v,sp.vade,t,v);}
}
function payFor(gross,vade,net,vat,now){
  S.kdvIn+=vat||0;
  if(vade<=0||now)S.cash-=gross;else S.pay.push([S.t+vade,gross]);
}
function buyNow(b,i,q,c,spx){
  addDepo(b,i,q,c);bcBuy(i,q);
  const net=q*c,vat=net*MENU[i][5];
  payFor(net+vat,spx?spx.vade:0,net,vat,!spx);
}
function receive(b){
  const keep=[];
  for(const o of b.inb){
    if(o.day<=S.t+0){for(const k in o.items){const i=+k,q=o.items[k],c=o.unit&&o.unit[k]!==undefined?o.unit[k]:itemCost(b,i);addDepo(b,i,q,c)}}
    else keep.push(o);
  }
  b.inb=keep;
}
/* ---------- Banka ---------- */
function kmhLimit(){return Math.round(S.kmhBase*level()*(1+Math.min(1.5,S.branches.length*.05))*(S.x&&S.x.sal?1.15:1))}
function loanRate(L){return L.rate*(1-S.dept.finans*.02)*creditMult()}
function kmhRate(){return .046*(1-S.dept.finans*.02)}
function loanLimit(){let c=1500000*level()*level()*0.6+1500000;for(const b of S.branches)c+=b.fit*.4;return Math.round(c/50000)*50000}
function loanDebt(){return S.loans.reduce((a,l)=>a+l.bal,0)}
function loanAvail(){return Math.max(0,loanLimit()-loanDebt())}
function takeLoan(k,amt){
  const L=LOANS[k];if(!L||level()<L.pr+1)return 'Bu kredi için prestij seviyesi yetersiz.';
  amt=Math.round(amt/10000)*10000;
  if(amt<100000)return 'En az ₺100.000 çekilebilir.';
  if(amt>loanAvail())return 'Kredi limitiniz yetersiz (kalan '+TL(loanAvail())+').';
  const r=loanRate(L);
  const pay=amt*r/(1-Math.pow(1+r,-L.mo));
  S.loans.push({n:L.n,p:amt,r,mo:L.mo,left:L.mo,pay,bal:amt,t:S.t});
  S.cash+=amt*(1-.005);S.mon.other+=amt*.005;
  addNews(TL(amt)+' '+L.n+' kullanıldı. Aylık taksit '+TL(pay)+'.','b');
  return null;
}
function repayLoan(i){const l=S.loans[i];if(!l)return 'Kredi bulunamadı.';const cost=l.bal*1.01;if(S.cash<cost)return 'Kasa yetersiz: '+TL(cost)+' gerekir.';S.cash-=cost;S.mon.other+=l.bal*.01;S.loans.splice(i,1);addNews(l.n+' erken kapatıldı.','g');return null}
function releaseBlock(){ // blokeyi çöz: bekleyen POS alacaklarını erken çek
  let amt=0,fee=0;
  const keep=[];
  for(const r of S.recv){if(r[0]>S.t){const left=r[0]-S.t;const f=r[1]*(.015+left*.0012);amt+=r[1];fee+=f}else keep.push(r)}
  if(amt<=0)return 'Bekleyen alacak yok.';
  S.recv=keep;S.cash+=amt-fee;S.mon.other+=fee;
  addNews('Bloke çözüldü: '+TL(amt-fee)+' kasaya girdi (maliyet '+TL(fee)+').','b');
  return null;
}
function recvTotal(){return S.recv.reduce((a,r)=>a+r[1],0)}
function payTotal(){return S.pay.reduce((a,r)=>a+r[1],0)}
/* ---------- Net varlık ---------- */
function stockValue(){let t=0;for(const b of S.branches)for(let i=0;i<MENU.length;i++)t+=(b.st[i]+b.dpo[i])*b.ac[i];return t}
function netWorth(){
  let a=S.cash+recvTotal()+stockValue();
  for(const b of S.branches)a+=b.fit*.7;
  return a-loanDebt()-payTotal()-(S.kdvDue||0)-(S.taxDue||0);
}
/* ---------- Kancalar ---------- */
function dayStartHook(){
  // vadesi gelen ödemeler ve alacaklar
  const keepP=[];for(const p of S.pay){if(p[0]<=S.t)S.cash-=p[1];else keepP.push(p)}S.pay=keepP;
  const keepR=[];for(const r of S.recv){if(r[0]<=S.t)S.cash+=r[1];else keepR.push(r)}S.recv=keepR;
  for(const b of S.branches)receive(b);
  const di=S.env.di;
  if(di.d==15){for(let i=S.loans.length-1;i>=0;i--){const l=S.loans[i];const it=l.bal*l.r;const pr=Math.min(l.bal,l.pay-it);l.bal-=pr;S.cash-=l.pay;S.mon.interest+=it;l.left--;if(l.left<=0||l.bal<1){S.loans.splice(i,1);addNews(l.n+' tamamen ödendi.','g')}}}
  if(di.d==26){const k=(S.kdvDue||0)+(S.taxDue||0);if(k>0){S.cash-=k;addNews('Vergi ödemesi: KDV '+TL(S.kdvDue||0)+', kurumlar '+TL(S.taxDue||0),'b');S.kdvDue=0;S.taxDue=0}}
  randomEvent();
}
function dayEndHook(){
  for(const b of S.branches){if(b.build>0)continue;procure(b)}
  xDay();
  // kampanyalar
  for(let i=S.mkt.length-1;i>=0;i--){const c=S.mkt[i],M=MKT.find(x=>x.id==c.id);
    if(M.aw)S.aw+=M.aw/M.days*(1+S.dept.pazarlama*.06)*Math.max(.1,1-S.aw/110);
    if(--c.left<=0)S.mkt.splice(i,1)}
  S.aw=clamp(S.aw-S.aw*.0009-.002,0,100);
  // kasa negatif ise KMH faizi
  if(S.cash<0){const it=-S.cash*kmhRate()/30;S.cash-=it;S.mon.interest+=it}
  if(S.cash<-kmhLimit()){S.neg++;if(S.neg==1)addNews('Uyarı: KMH limiti aşıldı! 10 gün içinde kasayı toparlayın.','b');if(S.neg>=10)gameOver()}else S.neg=0;
  prestigeDay();onlineDay();
  S.dayHist.push({t:S.t,net:S.day.net,cust:S.day.cust,cash:S.cash});if(S.dayHist.length>400)S.dayHist.shift();
}
function monthEndHook(di){
  const m=S.mon;
  let wages=0,rent=0,util=0;
  for(const b of S.branches){wages+=payrollOf(b);rent+=b.rent;util+=utilOf(b)}
  // yeni açılan (inşaat) şubeler için de kira
  S.cash-=wages+rent+util;
  m.wages=wages;m.rent=rent;m.util=util;
  const dept=S.dept;let dcost=0;for(const k in dept)dcost+=dept[k]*(k=='ik'||k=='finans'?90000:120000)*S.infl;
  S.cash-=dcost;m.other+=dcost;
  xMonth(m,di);
  const pretax=m.net-m.cogs-m.waste-m.com-m.wages-m.rent-m.util-m.mkt-m.interest-m.other;
  let taxable=pretax-S.lossCarry;let tax=0;
  if(taxable>0){tax=taxable*.25;S.lossCarry=0}else S.lossCarry=Math.min(S.lossCarry-pretax,50e6);
  if(pretax<=0&&taxable<=0)S.lossCarry=Math.max(0,-taxable);
  m.tax=tax;S.taxDue=(S.taxDue||0)+tax;
  m.kdvOut=S.kdvOut;m.kdvIn=S.kdvIn;
  const bal=S.kdvOut-S.kdvIn-S.kdvCarry;
  if(bal>0){S.kdvDue=(S.kdvDue||0)+bal;S.kdvCarry=0}else S.kdvCarry=-bal;
  S.kdvOut=0;S.kdvIn=0;
  const rep={y:(di.m==0?di.y-1:di.y),m:(di.m+11)%12,net:m.net,rev:m.rev,cogs:m.cogs,waste:m.waste,com:m.com,wages,rent,util,mkt:m.mkt,interest:m.interest,other:m.other,tax,pretax,profit:pretax-tax,cust:m.cust,frt:m.frt||0,inc:m.inc||0,br:S.branches.length,cash:S.cash,aw:S.aw,sat:avgSat(),nw:netWorth(),days:m.days};
  S.reports.push(rep);if(S.reports.length>60)S.reports.shift();S.lastReport=rep;
  addNews('Aylık rapor hazır: '+MONN[rep.m]+' net satış '+TLK(rep.net)+', kâr '+TLK(rep.profit)+'.',rep.profit>=0?'g':'b');
  // enflasyon ve zamlar
  const ir=.016+R()*.014;
  S.infl*=1+ir;S.monthInfl=ir;
  if(di.m==0){S.wageIdx*=1.25;S.rentIdx*=1.25;addNews('Yıllık asgari ücret ve kira artışı uygulandı (+%25).','b')}
  if(di.m==6){S.wageIdx*=1.10;addNews('Temmuz ara zammı: ücretler +%10.','b')}
  for(const b of S.branches){if(di.m==0)b.rent=Math.round(b.rent*1.25/100)*100;b.mdays=0}
  milestones(rep);
}
function avgSat(){const a=S.branches.filter(b=>b.build<=0);return a.length?a.reduce((x,b)=>x+b.sat,0)/a.length:0}
function gameOver(){S.over=true;S.speed=0;if(typeof onOver=='function')onOver()}
