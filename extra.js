'use strict';
/* Görevler ve gün içi olaylar/kararlar. game.js içindeki tick/closeDay bu dosyadaki işlevleri çağırır. */
const qText=q=>({rev:`Bir günde ${fmt(q.v)} ciro yap`,cust:`Bir günde ${q.v} müşteriye ulaş`,net:`Bir günde ${fmt(q.v)} net kâr yap`,sat:`Memnuniyeti %${q.v} üstüne çıkar`,miss:`En az ${q.m} müşteriyle, 8’den az ürün kaçırarak kapat`}[q.t]);
function newQuest(){
 const h=G.hist.slice(-7).filter(a=>a.rev),av=(k,d)=>h.length>=3?h.reduce((s,a)=>s+(a[k]||0),0)/h.length:d;
 const rev=av('rev',$$(8000)),n=av('n',60),net=Math.max($$(1000),av('net',$$(1500)));
 const t=['rev','cust','net','sat','miss'][Math.floor(R()*5)];
 const q={t,d:G.day+6,m:Math.max(30,Math.round(n*.7))};
 if(t==='rev'){q.v=Math.round(rev*1.2/100)*100;q.rw=Math.round(q.v*.15/10)*10;}
 else if(t==='cust'){q.v=Math.round(n*1.2);q.rw=q.v*25;}
 else if(t==='net'){q.v=Math.round(net*1.25/100)*100;q.rw=Math.round(q.v*.6/10)*10;}
 else if(t==='sat'){q.v=78;q.rw=$$(3000);}
 else q.rw=$$(3500);
 G.quest=q;
}
function questCheck(r){
 const q=G.quest;if(!q)return;
 const ok=q.t==='rev'?r.rev>=q.v:q.t==='cust'?r.n>=q.v:q.t==='net'?r.net>=q.v:q.t==='sat'?r.sat>=q.v:(r.miss<8&&r.n>=q.m);
 if(ok){G.cash+=q.rw;G.qdone++;r.ach.push('Görev tamam +'+fmt(q.rw));G.quest=null;}
 else if(G.day>=q.d){G.quest=null;r.ach.push('Görev süresi doldu');}
}
// gün içi olaylar: her birinin son seçeneği "hiçbir şey yapma" gibi güvenli seçenektir (günü atlarken o seçilir)
const IE=[
 {n:'Kuyruk uzadı',d:'Kasalarda uzun bir kuyruk var, müşteriler söyleniyor.',ok:()=>S.q.length>=6&&S.lanes.length<8,o:[
  {t:()=>'Yedek kasa aç · '+fmt($$(300)),c:()=>$$(300),f:()=>{G.cash-=$$(300);S.st.cogs+=$$(300);S.lanes.push({r:1,c:null,l:0,k:'k'});}},
  {t:()=>'Bekle, müşteri sabretsin',f:()=>{S.mood-=4;}}]},
 {n:'Reyonda süt döküldü',d:'Zemin kaygan, müşteriler görüyor.',ok:()=>true,o:[
  {t:()=>'Hemen temizle · '+fmt($$(150)),c:()=>$$(150),f:()=>{G.cash-=$$(150);S.st.cogs+=$$(150);}},
  {t:()=>'Sonra bakarım',f:()=>{S.mood-=6;}}]},
 {n:'Tur otobüsü geldi',d:'Kapıda kalabalık bir grup var.',ok:()=>S.m<700,o:[
  {t:()=>'Hepsini karşıla: 90 dk müşteri ×1,7, biraz kalabalık',f:()=>{S.tm=1.7;S.tmU=S.m+90;S.mood-=3;}},
  {t:()=>'Kısmen karşıla: 90 dk müşteri ×1,25',f:()=>{S.tm=1.25;S.tmU=S.m+90;}}]},
 {n:'Elektrik dalgalandı',d:'Kasalar yavaşladı.',ok:()=>true,o:[
  {t:()=>'Jeneratör çalıştır · '+fmt($$(500)),c:()=>$$(500),f:()=>{G.cash-=$$(500);S.st.cogs+=$$(500);}},
  {t:()=>'Bekle: 60 dk kasalar çok yavaş',f:()=>{S.lm=.3;S.lmU=S.m+60;}}]},
 {n:'Toptancıdan fırsat',d:'Bir tedarikçi en çok sattığın 3 üründen %20 indirimle mal sunuyor.',ok:()=>G.cash>$$(6000),o:[
  {t:()=>'Al: 3 ürüne +25 adet, %20 ucuz',f:()=>{
    lp().sort((a,b)=>G.p[b.id].rev-G.p[a.id].rev).slice(0,3).forEach(x=>{
     const q=Math.min(25,cap()-stock(x)),c=Math.round(cost(x)*.8*10)/10;
     if(q>0&&G.cash>q*c){G.cash-=q*c;S.st.cogs+=0;G.p[x.id].st.push({q,age:0,c});}
    });}},
  {t:()=>'Geç',f:()=>{}}]}];
function intraTick(){
 if(S.pend||S.m<60||S.m>780||R()>.0028)return;
 const el=IE.filter(e=>e.ok()),e=el[Math.floor(R()*el.length)];
 if(!e)return;
 if(S.auto){e.o[e.o.length-1].f();return;}
 S.pend=e;hooks.pend(e);
}
function pickEv(i){const e=S.pend;if(!e)return;e.o[i].f();S.pend=null;}

// gün sonu müşteri yorumları: en çok yaşanan sorunlar ve iyi yanlar
function comments(){
 const st=S.st;
 if(st.n<8)return[{k:'neu',t:'Yorum yapacak kadar müşteri gelmedi',h:''}];
 const pn=b=>BP.find(a=>a[0]===b)[1],neg=[],pos=[];
 Object.entries(S.out).forEach(([b,n])=>{if(n>=3)neg.push({w:n*1.5,k:'neg',t:pn(b)+' hep bitiyor',h:'Stoğu artır ya da otomatik siparişi aç.'});});
 Object.entries(S.exp).forEach(([b,n])=>{if(n>=3)neg.push({w:n,k:'neg',t:pn(b)+' çok pahalı',h:'Fiyatı biraz düşür ya da kampanya yap.'});});
 const aw=st.wn?st.wt/st.wn:0;
 if(st.aban>2||aw>5)neg.push({w:st.aban*2+aw,k:'neg',t:'Kasada çok bekledik',h:'Kasiyer al ya da kasiyer eğitimini yükselt.'});
 if(G.comp&&G.war&&pIdx()>rivalIdx())neg.push({w:10,k:'neg',t:'Karşı market daha ucuz',h:'Fiyatları rakibin seviyesine yaklaştır.'});
 if(G.mor<45)neg.push({w:6,k:'neg',t:'Personel pek isteksiz görünüyor',h:'Zam talebini kabul et ya da kârı artır.'});
 const sat=st.sat/Math.max(1,st.sn);
 if(sat>=75)pos.push({w:4,k:'pos',t:'Her şey taze ve düzenli',h:''});
 if(Object.values(G.promo).some(v=>v))pos.push({w:3,k:'pos',t:'İndirimler çok iyi',h:''});
 if(G.lv.dzemin||G.lv.dbitki)pos.push({w:3,k:'pos',t:'Mağaza çok hoş olmuş',h:''});
 if(G.lv.kafe&&G.staff.bar)pos.push({w:3,k:'pos',t:'Kahve çok güzel',h:''});
 if(st.units&&st.own/st.units>.1)pos.push({w:3,k:'pos',t:'Kendi markanız şaşırtıcı iyi',h:''});
 if(G.mor>75)pos.push({w:3,k:'pos',t:'Personel güler yüzlü',h:''});
 const by=(a,b)=>b.w-a.w,ng=neg.sort(by).slice(0,2),ps=pos.sort(by).slice(0,3-ng.length);
 const r=ng.concat(ps);
 return r.length?r:[{k:'pos',t:'Bugün şikâyet yok',h:''}];
}
