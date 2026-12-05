'use strict';
/* Simülasyon çekirdeği: durum, satış hesapları ve gün döngüsü. Arayüzden bağımsızdır (ui.js ayrı). */
const R=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hooks={toast(){},run(){},done(){},sfx(){},pend(){}};
let G,S=null,lateHit=0;
// enflasyon her gün %0,2: maliyetler ve piyasa fiyatları birlikte yükselir
const inf=()=>Math.pow(1.002,G.day-1),$$=n=>Math.round(n*inf()/10)*10,wage=a=>Math.round(a.w*inf()*G.wm);
const lp=()=>PR.filter(x=>G.dp.includes(x.d)&&G.p[x.id].on&&avail(x));
const avail=x=>G.lv.brand>=NEED[x.t];
const stock=x=>G.p[x.id].st.reduce((s,b)=>s+b.q,0);
const cap=()=>80+30*G.lv.shelf;
const life=x=>x.life>=999?999:x.life+G.lv.cool+(x.t===3?G.lv.fab:0);
const whStock=x=>G.p[x.id].wh.reduce((s,b)=>s+b.q,0),whCap=()=>150*G.lv.depo,rivalIdx=()=>G.comp&&G.war?.92:1;
const cost=x=>Math.round(G.p[x.id].cb*G.p[x.id].cm*((G.ev&&G.ev.costM)||1)*SUP[G.sup].cm*G.barg*(1-.05*G.lv.toptan)*(x.t===3?1-.12*G.lv.fab:1)*10)/10;
const dow=()=>(G.day-1)%7,season=()=>Math.floor(((G.day-1)%120)/30);
const sm=b=>(SEAS[b]||[1,1,1,1])[season()];
const specialAt=d=>{const y=(d-1)%120+1;return SPEC.find(s=>y>=s[0]&&y<=s[1])||null;};
const promoOf=b=>PROMO[G.promo[b]||0],eff=x=>G.p[x.id].price*(1-promoOf(x.b)[1]);
const dealBase=()=>Object.keys(G.promo).find(b=>G.promo[b]===4);
const nPlace=v=>Object.values(G.place).filter(a=>a===v).length,eyeLim=()=>3+G.lv.size,ckLim=()=>2+Math.floor(G.lv.size/2);
const limit=()=>$$(30000*(1+2*rankIdx()));
const fmt=n=>(n<0?'−':'')+'₺'+Math.abs(Math.round(n)).toLocaleString('tr-TR');
const pf=n=>'₺'+(Math.round(n*10)/10).toLocaleString('tr-TR');
const step=x=>x.ref>=60?5:x.ref>=20?1:.5;
const rankIdx=()=>RANK.reduce((r,a,i)=>G.profit>=a[0]?i:r,0);
const ptsNow=()=>G.profit>=5e6?Math.floor(Math.sqrt(G.profit/250000)):0;

function newGame(c){
 c=c||{};
 const p={};
 PR.forEach(x=>p[x.id]={price:x.ref,cb:x.cost,rf:x.ref,cm:1,st:[],wh:[],sold:0,rev:0,want:0,ema:x.t===1?25:12,on:x.t===1&&(x.d==='manav'||x.d==='temel')});
 const lv={};UP.forEach(u=>lv[u.k]=0);
 return{v:2,day:1,cash:20000+3000*(c.pt||0),pt:c.pt||0,city:c.city||0,runs:c.runs||0,rep:55,phase:'prep',dp:['manav','temel'],lv,
  staff:{kas:1,rey:0,tem:0,bar:0,kur:0},p,auto:false,ad:0,ev:null,hist:[],profit:0,rpt:null,over:false,br:0,comp:0,brand:10,ach:{},
  promo:{},place:{},war:0,aad:0,quest:null,qdone:0,ph:{},sup:0,barg:1,debt:0,mor:70,shift:0,ask:false,askDays:0,wm:1,track:true,snd:true,mus:false};
}
// eksik alanları tamamlar: eski kayıtlar yeni sürümde bozulmadan açılır
function fill(g){
 const n=newGame();
 for(const k in n)if(!(k in g))g[k]=n[k];
 for(const k in n.lv)if(!(k in g.lv))g.lv[k]=n.lv[k];
 for(const k in n.staff)if(!(k in g.staff))g.staff[k]=n.staff[k];
 for(const k in n.p)if(!(k in g.p))g.p[k]=n.p[k];
 for(const k in g.p)if(!g.p[k].wh)g.p[k].wh=[];
 if(!g.ph)g.ph={};
 g.ad=+g.ad||0;
 return g;
}
function migrate(g){
 if(!g||!g.v)return null;
 if(g.v>=2)return fill(g);
 const n=newGame();
 for(const k in g)if(!['p','lv','staff'].includes(k))n[k]=g[k];
 Object.assign(n.lv,g.lv);Object.assign(n.staff,g.staff);
 for(const id in g.p){const q=n.p[id+'1'];if(q)Object.assign(q,g.p[id]);}
 PR.forEach(x=>{if(x.t===1&&n.dp.includes(x.d))n.p[x.id].on=true;});
 n.v=2;n.ad=0;return n;
}
function pIdx(){
 let a=0,b=0;
 lp().forEach(x=>{const p=G.p[x.id];a+=x.w*eff(x);b+=x.w*p.rf;});
 return b?a/(b*(1+SUP[G.sup].tol)):1;
}
function traffic(m){
 let t=(3.5+.6*G.dp.length+2.5*G.lv.size+1.5*G.lv.kargo+G.lv.fatura)*HM[Math.min(13,Math.floor(m/60))];
 t*=(.6+.8*G.rep/100)*clamp(1-(pIdx()-rivalIdx())*(1.5+.3*G.comp),.4,1.35)*(1+.08*G.lv.loy)*(1-.07*G.comp);
 const sp=specialAt(G.day);
 t*=((G.ev&&G.ev.tm)||1)*(sp?sp[3]:1)*(G.ad?AD[G.ad-1][2]:1)*(dow()>=5?1.2:1)*(1+.05*G.pt)*CITY[G.city].tm*(1+.04*G.lv.dtab);
 t*=1+Math.min(.1,.02*Object.values(G.promo).filter(v=>v).length)+(dealBase()?.12:0);
 return t;
}
function order(id,q,quiet){
 const x=PR.find(a=>a.id===id),p=G.p[id],c=cost(x);
 q=Math.min(q,cap()-stock(x));
 if(q<=0){if(!quiet)hooks.toast('Raf dolu');return 0;}
 if(R()<SUP[G.sup].late){q=Math.ceil(q*.5);lateHit++;} // ucuz toptancı: teslimat eksik gelebilir
 const afford=Math.floor(G.cash/c);
 if(afford<q){q=afford;if(!quiet)hooks.toast('Kasa yetmiyor');}
 if(q<=0)return 0;
 G.cash-=q*c;
 const l=p.st[p.st.length-1];
 if(l&&l.age===0&&l.c===c)l.q+=q;else p.st.push({q,age:0,c});
 return q*c;
}
// depo: toplu alım %8 ucuz, her saat raflara sevkiyat yapılır
const whCost=x=>Math.round(cost(x)*.92*10)/10;
function buyWh(id,q){
 const x=PR.find(a=>a.id===id),c=whCost(x),p=G.p[id];
 q=Math.min(q,whCap()-whStock(x),Math.floor(G.cash/c));
 if(q<=0)return 0;
 G.cash-=q*c;p.wh.push({q,age:0,c});return q*c;
}
function pull(x){
 const p=G.p[x.id];let r=cap()-stock(x);
 while(r>0&&p.wh.length){const b=p.wh[0],t=Math.min(r,b.q);p.st.push({q:t,age:b.age,c:b.c});b.q-=t;r-=t;if(!b.q)p.wh.shift();}
 p.st.sort((a,b)=>b.age-a.age);
}
function fillWh(d){lp().filter(x=>(!d||x.d===d)&&life(x)>=8).forEach(x=>buyWh(x.id,Math.min(whCap(),Math.ceil(Math.max(10,G.p[x.id].ema*4)))-whStock(x)));}
function buyAd(){
 const a=AD[G.aad-1];
 if(a&&!G.ad&&G.cash>=$$(a[1])*3){G.cash-=$$(a[1]);G.ad=G.aad;return true;}
 return false;
}
function autoFill(d){
 lateHit=0;
 if(G.lv.depo)lp().filter(x=>!d||x.d===d).forEach(pull);
 lp().filter(x=>!d||x.d===d).forEach(x=>order(x.id,Math.min(cap(),Math.ceil(Math.max(8,G.p[x.id].ema*1.3)))-stock(x),true));
 if(lateHit)hooks.toast('Bazı teslimatlar eksik geldi');
}
function bulkPrice(f){lp().forEach(x=>{const p=G.p[x.id];p.price=clamp(Math.round(p.price*f*100)/100,.5,p.rf*2.2);});}
function snapPrice(){lp().forEach(x=>{G.p[x.id].price=G.p[x.id].rf;});}
function take(x,q){
 const b=G.p[x.id].st;let c=q,cg=0;
 while(c>0&&b.length){const t=Math.min(c,b[0].q);cg+=t*b[0].c;b[0].q-=t;c-=t;if(!b[0].q)b.shift();}
 return cg/q;
}
function pickW(a,w){
 let r=R()*w.reduce((x,y)=>x+y,0);
 for(let i=0;i<a.length;i++){r-=w[i];if(r<=0)return a[i];}
 return a[a.length-1];
}
// bir markanın çekiciliği: kampanyalı fiyat, müşteri tipi ve marka tercihi
function pf1(x,T){return Math.pow(G.p[x.id].rf/eff(x),2.2*T.s)*T.a[x.t]*(x.t===3?.4+1.2*G.brand/100:1);}
function basket(T,mul){
 const grp={};lp().forEach(x=>(grp[x.b]=grp[x.b]||[]).push(x));
 const bs=Object.values(grp),items=[],sp=specialAt(G.day),deal=dealBase();let miss=0,units=0,tot=0,cg=0,rs=0;
 if(!bs.length)return{items,miss,units,tot,cg,rr:1};
 const w1=bs.map(g=>{const b=g[0].b;return g[0].w*sm(b)*((sp&&sp[5][b])||1)*(G.place[b]===1?1.35:1)*(b===deal?1.6:1)*Math.max(...g.map(x=>pf1(x,T)));});
 const n=Math.max(1,Math.round((1.5+R()*3.5)*clamp(.55+.04*bs.length,.8,1.4)*T.b*(1+.06*G.staff.rey)*((G.ev&&G.ev.bm)||1)*(sp?sp[4]:1)*(mul||1)*(1+(deal?.06:0)+Math.min(.06,.012*Object.values(G.promo).filter(v=>v).length))));
 for(let i=0;i<n;i++){
  const g=pickW(bs,w1);let x=pickW(g,g.map(y=>pf1(y,T)));
  let q0=1+Math.floor(R()*x.mq);const mn=promoOf(x.b)[2];if(mn)q0=Math.max(q0,mn);
  G.p[x.id].want+=q0;
  if(stock(x)<=0){ // aynı üründe başka marka var mı?
   const alt=g.filter(y=>stock(y)>0);
   if(alt.length&&R()<.7)x=pickW(alt,alt.map(y=>pf1(y,T)));else{miss++;if(S&&S.out)S.out[x.b]=(S.out[x.b]||0)+1;continue;}
  }
  const p=G.p[x.id],q=Math.min(stock(x),q0),c=take(x,q),pr=eff(x);
  if(S&&S.exp&&pr/p.rf>1.12)S.exp[x.b]=(S.exp[x.b]||0)+1;
  items.push({id:x.id,t:x.t,q,c,pr});units+=q;tot+=q*pr;cg+=q*c;rs+=q*pr/p.rf;
 }
 return{items,miss,units,tot,cg,rr:units?rs/units:1};
}
function spawn(){
 const gp=(.03+.1*G.rep/100)*(1+SUP[G.sup].g),u=R(),T=u<gp?TY[4]:u<gp+.5?TY[0]:u<gp+.7?TY[1]:u<gp+.85?TY[2]:TY[3];
 const b=basket(T);S.st.miss+=b.miss;
 if(!b.items.length){S.st.empty++;S.st.sn++;return;}
 const s=SH[DEPTS.findIndex(a=>a.id===PR.find(z=>z.id===b.items[0].id).d)];
 S.cust.push({T,...b,sh:s,id:S.cust.length,t:Math.round(3+b.units*.9+R()*4),wait:0,qt:0,state:'shop',x:ENT.x,y:ENT.y,tx:s[0]+R()*(SW-6)+3,ty:s[1]+SHH+4+R()*8});
}
function book(c,fee){
 const s=S.st;G.cash+=c.tot+fee;s.rev+=c.tot+fee;s.cogs+=c.cg;s.units+=c.units;
 c.items.forEach(it=>{const p=G.p[it.id];p.sold+=it.q;p.rev+=it.q*it.pr;if(it.t===3)s.own+=it.q;});
}
function finish(c){
 const w=Math.max(0,c.wait-6)*2.5,rp=Math.max(0,(c.rr-1.1)*100);
 const sc=clamp(88-c.miss*12-w-rp+3*Math.min(3,G.staff.tem)+SUP[G.sup].sat+(G.mor-50)/10+S.mood+2*G.lv.dzemin+G.lv.dbitki,0,100),s=S.st;
 s.wt+=c.wait;s.wn++;book(c,0);s.n++;s.sat+=sc;s.sn++;
 UP.forEach(u=>{ // hizmet gelirleri
  const lv=G.lv[u.k];
  if(u.pc&&lv&&R()<u.pc*lv*(u.k==='kafe'&&!G.staff.bar?.5:1)){G.cash+=u.rv*u.mg;s.rev+=u.rv;s.cogs+=u.rv*(1-u.mg);s.svc+=u.rv;}
 });
 S.imp.forEach(x=>{ // kasa önü rafı: plansız ek alışveriş
  if(R()<.2&&stock(x)>0){const cg=take(x,1),pr=eff(x),p=G.p[x.id];G.cash+=pr;s.rev+=pr;s.cogs+=cg;s.imp+=pr;p.sold++;p.rev+=pr;}
 });
 S.fx.push({x:c.x,y:c.y,t:0,v:c.tot});
 if(!S.closing)hooks.sfx('ding');
 c.state='out';c.tx=ENT.x;c.ty=ENT.y;
}
function layout(){
 S.q.forEach((c,i)=>{c.tx=16+(i%26)*12;c.ty=184-Math.floor(i/26)*11;});
 S.lanes.forEach((l,i)=>{if(l.c){l.c.tx=laneX(i)+16;l.c.ty=LANE_Y-8;}});
}
function tick(){
 S.m++;
 intraTick();
 if(G.lv.depo&&S.m%60===0)lp().forEach(pull);
 const tr=traffic(S.m-1)*(S.tmU>S.m?S.tm:1),lam=tr/60;let n=Math.floor(lam)+(R()<lam%1?1:0);
 const capN=22+14*G.lv.size;
 for(;n>0;n--){
  if(S.cust.filter(c=>c.state==='shop'||c.state==='queue').length>=capN){S.st.away++;continue;}
  spawn();
 }
 if(G.lv.onl&&G.staff.kur){ // online siparişler: kurye başına günde 16
  const l2=tr/60*.2*G.lv.onl;let k=Math.floor(l2)+(R()<l2%1?1:0);
  for(;k>0&&S.st.on<G.staff.kur*16;k--){
   const b=basket(TY[2],1.2);S.st.miss+=b.miss;
   if(b.items.length){S.st.on++;book(b,25);S.st.sat+=85;S.st.sn++;}
  }
 }
 S.cust.forEach(c=>{if(c.state==='shop'&&--c.t<=0){c.state='queue';c.qt=S.m;S.q.push(c);}});
 S.lanes.forEach(l=>{
  if(l.c){l.l-=l.r*(S.lmU>S.m?S.lm:1);if(l.l<=0){finish(l.c);l.c=null;}}
  if(!l.c&&S.q.length){const c=S.q.shift();l.c=c;l.l=1.2+c.units*.35;c.state='pay';c.wait=S.m-c.qt;}
 });
 S.q=S.q.filter(c=>{
  if(S.m-c.qt<=c.T.p*(1+.08*G.lv.dbitki))return true;
  c.items.forEach(it=>G.p[it.id].st.push({q:it.q,age:0,c:it.c}));
  S.st.aban++;S.st.sn++;c.state='out';c.tx=ENT.x;c.ty=ENT.y;return false;
 });
 layout();
 if(S.m>=840)closeDay();
}
function closeDay(){
 S.closing=true;
 S.q.slice().forEach(c=>{c.wait=S.m-c.qt;finish(c);});S.q=[];
 S.cust.filter(c=>c.state==='shop'||c.state==='pay').forEach(finish);
 S.lanes.forEach(l=>l.c=null);
 const st=S.st,save=Math.min(.7,.08*G.staff.rey+SUP[G.sup].save),L0=G.ev&&G.ev.cf?1:0;
 let spoil=0,spoilN=0;
 PR.forEach(x=>{
  const p=G.p[x.id];if(!p.st.length&&!p.wh.length)return;
  const L=life(x)>=999?999:Math.max(1,life(x)-L0);
  ['st','wh'].forEach(k=>{
   p[k].forEach(b=>b.age++);
   p[k]=p[k].filter(b=>{if(b.age>=L){spoil+=b.q*b.c*(1-save);spoilN+=b.q;return false;}return true;});
  });
 });
 lp().forEach(x=>{const p=G.p[x.id];p.ema=p.ema*.7+p.want*.3;});
 const wages=STF.reduce((s,a)=>s+wage(a)*G.staff[a.k],0),rent=$$((1800+900*G.lv.size+2500*G.lv.size*G.lv.size)*CITY[G.city].rm);
 const elec=$$((350+400*G.lv.size+120*G.dp.length+200*(G.lv.kafe+G.lv.onl+G.lv.kargo+G.lv.fatura)+150*G.lv.depo+700*G.lv.fab)*(1-.2*G.lv.solar)),ad=G.ad?$$(AD[G.ad-1][1]):0;
 const intr=Math.round(G.debt*.0035);
 G.cash-=wages+rent+elec+intr;
 const main=st.rev-st.cogs-spoil-wages-rent-elec-ad-intr;
 let bn=0;
 if(G.br){ // şubeler: son 7 günün ortalama kârının bir kısmı
  const h=G.hist.slice(-7),av=h.length?h.reduce((a,b)=>a+b.m,0)/h.length:0;
  bn=Math.round((Math.max($$(3000),.3*av)*(.85+R()*.3)-$$(3000))*G.br);G.cash+=bn;
 }
 // personel morali: kuyruk stresi, kâr, vardiya
 G.mor=clamp(G.mor+1-Math.min(8,st.aban/3)+(main>0?1:-1)-(st.miss>40?2:0),0,100);
 if(G.ask){if(++G.askDays>=3){G.ask=false;G.mor=clamp(G.mor-10,0,100);hooks.toast('Zam isteği cevapsız kaldı, moral düştü');}}
 else if(G.mor<45&&R()<.35){G.ask=true;G.askDays=0;hooks.toast('Ekip zam istiyor. Ekip sekmesine bak');}
 if(G.mor<15&&R()<.4){
  const ks=STF.filter(a=>G.staff[a.k]>(a.k==='kas'?1:0));
  if(ks.length){const a=ks[Math.floor(R()*ks.length)];G.staff[a.k]--;hooks.toast('Bir '+a.n.toLowerCase()+' işten ayrıldı');}
 }
 const net=main+bn,r0=rankIdx();
 G.profit+=net;
 const avg=st.sn?st.sat/st.sn:60,own=st.units?st.own/st.units:0;
 G.rep=clamp(G.rep*.85+avg*.15,0,100);
 G.brand=clamp(G.brand+own*14-1+.8*G.lv.fab,5,100);
 BP.forEach(a=>{const u=PR.filter(x=>x.b===a[0]).reduce((s,x)=>s+G.p[x.id].sold,0),h=G.ph[a[0]]||(G.ph[a[0]]=[]);h.push(u);if(h.length>14)h.shift();});
 G.hist.push({d:G.day,net,m:main,rev:st.rev,n:st.n});if(G.hist.length>30)G.hist.shift();
 G.rpt={day:G.day,rev:st.rev,cogs:st.cogs,spoil,spoilN,wages,rent,elec,ad,intr,net,bn,n:st.n,miss:st.miss,aban:st.aban,away:st.away,empty:st.empty,sat:avg,svc:st.svc,imp:st.imp,on:st.on,own,ach:[],
  top:lp().slice().sort((a,b)=>G.p[b.id].rev-G.p[a.id].rev).slice(0,3).filter(x=>G.p[x.id].rev>0).map(x=>x.pn+' ('+x.n+')')};
 G.rpt.cm=comments();
 questCheck(G.rpt);
 G.phase='report';
 if(G.cash<-$$(8000))G.over=true;
 if(rankIdx()>r0)hooks.toast('Yeni unvan: '+RANK[rankIdx()][1]);
 else if(G.rpt.ach.length)hooks.toast(G.rpt.ach[0]);
 hooks.sfx(rankIdx()>r0||G.rpt.ach.some(t=>/Görev tamam/.test(t))?'ach':'end');
 hooks.done();
}
function openDay(){
 G.phase='open';
 const rm=(.75+.35*G.mor/100),lanes=[];
 for(let i=0;i<G.staff.kas;i++)lanes.push({r:(1+.15*G.lv.egit)*rm,c:null,l:0,k:'k'});
 for(let i=0;i<G.lv.self;i++)lanes.push({r:.8,c:null,l:0,k:'s'});
 const imp=[...new Set(lp().filter(x=>G.place[x.b]===2).map(x=>x.b))].map(b=>lp().find(x=>x.b===b));
 S={m:0,cust:[],q:[],lanes,imp,fx:[],closing:false,mood:0,lm:1,lmU:0,tm:1,tmU:0,pend:null,auto:false,st:{n:0,rev:0,cogs:0,miss:0,aban:0,away:0,empty:0,sat:0,sn:0,units:0,own:0,svc:0,imp:0,on:0,wt:0,wn:0},out:{},exp:{}};
 PR.forEach(x=>{const p=G.p[x.id];p.sold=0;p.rev=0;p.want=0;if(G.lv.depo)pull(x);});
 hooks.run();
}
function nextDay(){
 G.day++;G.phase='prep';G.ad=0;G.barg=1;
 const news=[];
 PR.forEach(x=>{ // tedarik fiyatı oynar, enflasyon yavaş yavaş işler
  const p=G.p[x.id];p.cm=clamp(1+(p.cm-1)*.7+(R()-.5)*.1,.85,1.25);
  p.cb=Math.round(p.cb*1.002*100)/100;p.rf=Math.round(p.rf*1.002*100)/100;
  if(G.track)p.price=Math.round(p.price*1.002*100)/100;
 });
 if(G.day%40===0&&G.comp<4){G.comp++;news.push('Karşı sokakta yeni bir market açıldı');}
 if(G.war>0){if(--G.war===0)news.push('Rakibin fiyat savaşı bitti');}
 else if(G.comp&&R()<.04+.01*G.comp){G.war=3+Math.floor(R()*4);news.push('Rakip fiyat savaşı başlattı: fiyatlar %8 düştü');}
 const sp=specialAt(G.day);
 if(sp&&sp!==specialAt(G.day-1))news.push(sp[2]+' başladı');
 else if(G.day%120===1)news.push('Yeni yıl: Kış mevsimi başladı');
 else if(G.day%30===1)news.push('Mevsim: '+SEASON[season()]);
 G.ev=G.day%15===0?PAYDAY:R()<.28?EV[Math.floor(R()*EV.length)]:null;
 buyAd();if(!G.quest)newQuest();
 if(G.auto)autoFill();
 if(news.length)hooks.toast(news.join(' · '));
 saveGame();
}
const KEY='market-mudur-v1';
function saveGame(){try{localStorage.setItem(KEY,JSON.stringify(G));}catch(e){}}
function loadGame(){try{const s=localStorage.getItem(KEY);return s?JSON.parse(s):null;}catch(e){return null;}}
