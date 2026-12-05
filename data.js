'use strict';
/* Sabitler ve veri: şube tipleri, ilçe profilleri, zincir menüsü, takvim, tedarikçi vb. */
const VER=2, SAVEKEY='mm2-save';
const fmt=n=>{n=Math.round(n);const s=Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');return (n<0?'-':'')+s};
const TL=n=>'₺'+fmt(n);
const TLK=n=>{const a=Math.abs(n),s=n<0?'-':'';return a>=1e9?s+'₺'+(a/1e9).toFixed(2).replace('.',',')+' Mr':a>=1e6?s+'₺'+(a/1e6).toFixed(2).replace('.',',')+' Mn':a>=1e4?s+'₺'+(a/1e3).toFixed(0)+' bin':TL(n)};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const DAYN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
const MONN=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const MDAYS=[31,28,31,30,31,30,31,31,30,31,30,31];
/* ---- Takvim (gerçek 2027) ---- */
const START={y:2027,m:0,d:1};
const HOLI={'1-1':['Yılbaşı',1.15],'4-23':['23 Nisan',1.1],'5-1':['1 Mayıs',1.05],'5-19':['19 Mayıs',1.1],'7-15':['15 Temmuz',1.05],'8-30':['Zafer Bayramı',1.1],'10-29':['Cumhuriyet Bayramı',1.15],'11-26':['Kara Cuma',1.35],'12-31':['Yılbaşı gecesi',1.5],'5-9':['Anneler Günü',1.12],'9-13':['Okulların açılışı',1.2],'2-14':['Sevgililer Günü',1.08]};
/* Dini bayramlar ve Ramazan (yaklaşık, yıla göre): [ramazan başı ay,gün, bitiş ay,gün], ramazan bayramı 1. gün, kurban bayramı 1. gün */
const RELIG={2027:{r:[2,8,3,8],f:[3,9],a:[5,16]},2028:{r:[1,28,2,25],f:[2,26],a:[5,5]},2029:{r:[1,16,2,13],f:[2,14],a:[4,24]},2030:{r:[1,5,2,3],f:[2,4],a:[4,13]}};
function dateInfo(t){ // t = gün sayısı (0 = 1 Ocak 2027)
  let y=START.y,m=0,d=t;
  for(;;){const md=MDAYS[m]+(m==1&&y%4==0&&y%100?1:0);if(d<md)break;d-=md;if(++m>11){m=0;y++}}
  const dow=(5+t)%7; // 1 Ocak 2027 Cuma
  return {y,m,d:d+1,dow,key:(m+1)+'-'+(d+1)};
}
function dayNum(y,m,d){let t=0;for(let yy=START.y;yy<y;yy++)t+=(yy%4==0&&yy%100?366:365);for(let k=0;k<m-1;k++)t+=MDAYS[k]+(k==1&&y%4==0&&y%100?1:0);return t+d-1}
const RELMAP={};
function relInfo(y){
  if(RELMAP[y])return RELMAP[y];const R=RELIG[y],o={hol:{},ram:null};
  if(R){
    o.ram=[dayNum(y,R.r[0],R.r[1]),dayNum(y,R.r[2],R.r[3])];
    const f=dayNum(y,R.f[0],R.f[1]),a=dayNum(y,R.a[0],R.a[1]);
    o.hol[f-1]=['Ramazan Bayramı arifesi',1.3];o.hol[f]=['Ramazan Bayramı 1. gün',.7];o.hol[f+1]=['Ramazan Bayramı 2. gün',1.25];o.hol[f+2]=['Ramazan Bayramı 3. gün',1.2];
    o.hol[a-1]=['Kurban Bayramı arifesi',1.5];o.hol[a]=['Kurban Bayramı 1. gün',.7];o.hol[a+1]=['Kurban Bayramı 2. gün',1.3];o.hol[a+2]=['Kurban Bayramı 3. gün',1.2];o.hol[a+3]=['Kurban Bayramı 4. gün',1.1];
  }
  return RELMAP[y]=o;
}
function holidayOf(t){const di=dateInfo(t),ri=relInfo(di.y);return ri.hol[t]||HOLI[di.key]||null}
function ramadanOn(t){const ri=relInfo(dateInfo(t).y);return !!(ri.ram&&t>=ri.ram[0]&&t<=ri.ram[1])}
/* ---- Saat eğrileri (kişi/saat dağılımı, toplamı 1) ---- */
function norm(a){const s=a.reduce((x,y)=>x+y,0);return a.map(v=>v/s)}
const CURVE={
 wk:norm([0,0,0,0,0,0,.1,.3,.5,.7,.8,.9,.9,.8,.8,.9,1.2,1.7,1.7,1.3,.8,.5,.15,0]),
 we:norm([0,0,0,0,0,0,.05,.2,.5,.9,1.2,1.3,1.2,1.1,1.1,1.2,1.2,1.2,1.1,.9,.6,.3,.1,0]),
 nt:norm([.45,.3,.2,.12,.1,.12,.2,.25,.3,.35,.4,.5,.55,.5,.5,.55,.65,.9,1.2,1.4,1.3,1.1,.9,.65]),
 rm:norm([0,0,0,.2,.3,.1,.1,.2,.4,.6,.7,.8,.8,.7,.7,.8,1.4,2.3,1.7,1.4,1,.5,.2,0])
};
/* ---- Şube tipleri ---- */
const BT={
 mahalle:{n:'Mahalle Marketi',ic:'🏪',m2:150,cap:14,vol:1,fit:900000,rentF:1,open:[8,22],tf:1,bk:1,pr:0,st:[3,3],desc:'Başlangıç tipi: mahalle halkına hizmet eder.'},
 kampus:{n:'Kampüs Market',ic:'🎓',m2:180,cap:15,vol:0.95,fit:1100000,rentF:.95,open:[8,23],tf:1,bk:.75,pr:1,st:[3,3],need:'Öğrenci oranı en az %25',desc:'Öğrenci yoğun semtlerde atıştırmalık ve hazır gıda satar.'},
 gece:{n:'Gece Marketi',ic:'🌙',m2:120,cap:14,vol:0.7,fit:1050000,rentF:1.05,open:[0,24],tf:.8,bk:.8,pr:2,st:[3,2],desc:'24 saat açık; gece kuşları ve vardiyalı işçiler.'},
 sahil:{n:'Sahil Marketi',ic:'🏖️',m2:220,cap:14,vol:1.1,fit:1600000,rentF:1.2,open:[8,24],tf:1,bk:1.15,pr:2,st:[4,3],need:'Kıyı ilçesi',desc:'Yazın turist akını; kışın sakin.'},
 metro:{n:'Metro Express',ic:'🚇',m2:80,cap:20,vol:1.6,fit:800000,rentF:1.6,open:[6,24],tf:1.5,bk:.55,pr:2,st:[3,1],need:'Trafik skoru en az 60',desc:'Yoğun geçiş trafiği, küçük sepet.'},
 avm:{n:'AVM Marketi',ic:'🏬',m2:400,cap:14,vol:1.9,fit:3200000,rentF:1.5,open:[10,22],tf:1.1,bk:1.3,pr:3,st:[5,4],need:'Trafik skoru en az 65 ve Normal+ semt',desc:'AVM ziyaretçilerine büyük sepetli alışveriş.'},
 katli:{n:'Katlı Süpermarket',ic:'🏢',m2:1200,cap:14,vol:2.8,fit:6500000,rentF:1.25,open:[8,23],tf:1.2,bk:1.7,pr:4,st:[8,6],need:'Trafik skoru en az 55',desc:'İki katlı geniş reyon ve ürün çeşidi.'},
 hiper:{n:'Hipermarket',ic:'🛒',m2:3500,cap:13,vol:6.5,fit:16000000,rentF:1.05,open:[9,23],tf:1.5,bk:2.4,pr:6,st:[16,12],need:'Trafik skoru en az 50, nüfus 60 bin+',desc:'Aylık alışverişe gelen geniş müşteri kitlesi.'}
};
const BTK=Object.keys(BT);
/* ---- İl sınıfları ---- */
const PCLS={'İstanbul':'A','Ankara':'B','İzmir':'B','Bursa':'C','Antalya':'C','Kocaeli':'C','Adana':'C','Konya':'C','Gaziantep':'C','Mersin':'C','Kayseri':'C','Eskişehir':'C','Tekirdağ':'C','Muğla':'C','Aydın':'C','Denizli':'C','Samsun':'C','Trabzon':'C','Manisa':'C','Sakarya':'C','Balıkesir':'C','Diyarbakır':'C','Şanlıurfa':'C','Hatay':'C','Malatya':'C','Erzurum':'C'};
const PRENT={A:1100,B:670,C:450,D:290},PLEV={A:1.04,B:1.02,C:1,D:.96};
const COAST=['Adana','Antalya','Artvin','Aydın','Balıkesir','Bartın','Çanakkale','Edirne','Giresun','Hatay','İstanbul','İzmir','Kastamonu','Kırklareli','Kocaeli','Mersin','Muğla','Ordu','Rize','Samsun','Sakarya','Sinop','Tekirdağ','Trabzon','Yalova','Zonguldak','Düzce'];
const POPW={A:1,B:.7,C:.45,D:.25}; // ilçe nüfus ölçeği
const LUX=['Beşiktaş','Şişli','Sarıyer','Beykoz','Bakırköy','Kadıköy','Çankaya','Çeşme','Bodrum','Urla','Karşıyaka','Bornova','Muratpaşa','Konak','Nilüfer','Marmaris','Fethiye','Kuşadası'];
const PREM=['Üsküdar','Ataşehir','Maltepe','Beylikdüzü','Esenyurt','Zeytinburnu','Kartal','Yenimahalle','Çankaya','Bayraklı','Buca','Osmangazi','Konyaaltı','Kepez','Selçuklu','Meram','Odunpazarı','Tepebaşı','Çukurova','Seyhan','Şehitkamil','Şahinbey','Melikgazi','Talas','Ortahisar','Atakum','İlkadım','Tepecik','Efeler','Pamukkale','Merkezefendi','Mezitli','Yenişehir','Karabağlar','Gaziemir','Narlıdere','Balçova','Çiğli','Antakya','Menteşe','Gebze','Darıca','İzmit','Başiskele','Gölcük','Çorlu','Süleymanpaşa','Yıldırım','Altındağ','Etimesgut','Gölbaşı','Alanya','Manavgat','Lara','Serdivan','Adapazarı','Altıeylül','Karesi'];
/* ---- Deterministik üreteç ---- */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const TIERS=['Düşük','Normal','Premium','Lüks'];
const TIERC={Düşük:'#7d8a96',Normal:'#4f9d69',Premium:'#d6a53a',Lüks:'#b86bd6'};
const TIERLOCK={Düşük:0,Normal:0,Premium:2,Lüks:5}; // gereken prestij seviyesi
const dcache={};
function dprof(pi,di){
  const key=pi+'/'+di;if(dcache[key])return dcache[key];
  const P=GEO.P[pi],D=P[7][di],name=D[0],pn=P[0];
  const r=mulberry(hash(pn+'|'+name+'|'+di));
  const cls=PCLS[pn]||'D',merkez=name=='Merkez';
  const nd=P[7].length;
  let tier=1,rv=r();
  if(LUX.includes(name)&&cls!='D'||(LUX.includes(name)&&rv<.7))tier=3;
  else if(PREM.includes(name))tier=rv<.25?1:2;
  else{const u=rv;tier=u<.28?0:u<.9?1:2;if(cls=='D'&&tier==2&&r()<.7)tier=1;if(merkez&&tier==0)tier=1}
  if(cls=='D'&&tier==3)tier=2;
  const area=D[4];
  const dens=clamp(Math.log(1+area)/Math.log(2500),.2,1);
  const pop=Math.round(POPW[cls]*(60+r()*380)*(1.3-dens*.6)*(merkez?1.25:1))*1000;
  const traffic=clamp(Math.round(25+POPW[cls]*30+tier*6+(merkez?14:0)+r()*28-(area>1500?10:0)),12,98);
  const student=clamp(Math.round(r()*18+(/Odunpazarı|Tepebaşı|Selçuklu|Meram|Çankaya|Bornova|Beşiktaş|Atakum|Yıldırım|Nilüfer|Palandöken|Yakutiye|Seyhan|Esenyurt|Merkez/.test(name)?22:0)),0,60);
  const office=clamp(Math.round(r()*18+(tier>=2?14:0)+(['Şişli','Çankaya','Kadıköy','Ataşehir','Beşiktaş','Konak','Bayraklı','Maslak','Levent','Kozyatağı','Muratpaşa'].includes(name)?30:0)),0,70);
  const coast=COAST.includes(pn)&&(r()<.45||merkez)?1:0;
  const rivals=Math.round(1+traffic/18+tier+r()*3);
  const semt=clamp(Math.round(40+tier*13+r()*20+(merkez?5:0)),10,100);
  const rentm2=Math.round(PRENT[cls]*[.6,1,1.5,2.3][tier]*(.85+r()*.3)*(.85+traffic/200));
  const lev=PLEV[cls]*[.94,1,1.04,1.1][tier];
  return dcache[key]={pi,di,name,prov:pn,cls,tier,tn:TIERS[tier],pop,traffic,student,office,coast,rivals,semt,rentm2,lev,area,merkez:!!merkez,lock:TIERLOCK[TIERS[tier]]};
}
/* ---- Zincir menüsü: [id,ad,kategori,referans fiyat (₺, KDV dahil),maliyet oranı (net fiyata göre),KDV,100 müşteride adet,esneklik,bozulma] ---- */
const MENU=[
 ['ekmek','Ekmek (250 g)','Fırın',12,.82,.01,70,.5,.02],['sut','Süt (1 L)','Süt',38,.84,.01,35,.9,.01],['yogurt','Yoğurt (1 kg)','Süt',78,.80,.01,22,1,.01],
 ['yumurta','Yumurta (30\'lu)','Kahvaltılık',145,.83,.01,14,1,.02],['peynir','Beyaz peynir (500 g)','Süt',210,.78,.01,16,1.1,.01],['zeytin','Zeytin (500 g)','Kahvaltılık',130,.75,.01,12,1.2,0],
 ['cay','Çay (1 kg)','Temel gıda',290,.80,.10,10,.9,0],['seker','Toz şeker (1 kg)','Temel gıda',48,.88,.10,14,.6,0],['un','Un (2 kg)','Temel gıda',70,.85,.10,12,.7,0],
 ['pirinc','Pirinç (1 kg)','Temel gıda',95,.82,.10,12,.8,0],['makarna','Makarna (500 g)','Temel gıda',34,.80,.10,24,1,0],['yag','Ayçiçek yağı (2 L)','Temel gıda',230,.86,.10,12,.8,0],
 ['bakliyat','Bakliyat (1 kg)','Temel gıda',105,.78,.10,12,1,0],['konserve','Konserve','Temel gıda',65,.76,.10,14,1.2,0],['su','Su (5 L)','İçecek',32,.78,.10,22,.9,0],
 ['gazli','Gazlı içecek (2,5 L)','İçecek',65,.74,.20,18,1.3,0],['mesrubat','Meyve suyu (1 L)','İçecek',58,.74,.10,12,1.3,0],['atistirma','Cips / bisküvi','Atıştırmalık',55,.70,.10,28,1.5,0],
 ['cikolata','Çikolata','Atıştırmalık',48,.68,.10,22,1.5,0],['dondurma','Dondurma','Atıştırmalık',70,.66,.10,10,1.4,.01],['tavuk','Tavuk (1 kg)','Et',150,.86,.01,16,.9,.04],
 ['et','Kırmızı et (1 kg)','Et',640,.88,.01,6,1.1,.04],['sebze','Sebze (karma)','Manav',95,.72,.01,48,1,.08],['meyve','Meyve (karma)','Manav',110,.72,.01,34,1.1,.08],
 ['temizlik','Deterjan','Temizlik',220,.76,.20,12,1.1,0],['kisisel','Kişisel bakım','Temizlik',150,.70,.20,12,1.3,0],['kagit','Kâğıt ürünler','Temizlik',160,.80,.20,14,1,0],
 ['kahve','Kahve','Temel gıda',180,.74,.10,8,1.3,0],['hazir','Hazır yemek','Hazır gıda',95,.66,.10,10,1.5,.03]
];
const CRK=.96;
const MI={};MENU.forEach((m,i)=>MI[m[0]]={i,id:m[0],n:m[1],cat:m[2],ref:m[3],cr:m[4],kdv:m[5],pen:m[6],el:m[7],wst:m[8]});
const MID=MENU.map(m=>m[0]);
/* ---- Tedarikçiler ---- */
const SUP=[
 {id:'yerel',n:'Yerel Toptancı',cost:1.03,q:.9,lead:0,vade:0,min:0,pr:0,d:'Anında teslim, peşin, biraz pahalı.'},
 {id:'bolge',n:'Bölge Dağıtım',cost:.98,q:.93,lead:1,vade:15,min:150000,pr:1,d:'1 gün teslim, 15 gün vade.'},
 {id:'ulusal',n:'Ulusal Dağıtıcı',cost:.94,q:.96,lead:2,vade:30,min:0,pr:3,d:'2 gün teslim, 30 gün vade.'},
 {id:'marka',n:'Marka Doğrudan',cost:.91,q:1,lead:3,vade:45,min:2000000,pr:5,d:'Üreticiden doğrudan; en ucuz ve kaliteli.'}
];
/* ---- Personel rolleri ---- */
const ROLES=[{id:'kasa',n:'Kasiyer',w:1.0},{id:'reyon',n:'Reyon görevlisi',w:1.0},{id:'sarkuteri',n:'Kasap / Şarküteri',w:1.25},{id:'depo',n:'Depo görevlisi',w:1.0},{id:'temiz',n:'Temizlik görevlisi',w:.9},{id:'kurye',n:'Kurye',w:1.0}];
const WAGE0=39000; // 2027 işveren maliyeti (asgari ücret + yan haklar), ₺/ay
const WLV=[['Düşük',.9,-6],['Normal',1,0],['Yüksek',1.18,8],['Çok yüksek',1.4,15]];
/* ---- Şube yükseltme seviyeleri ---- */
const UPG=[{n:'Standart',cost:0,cap:1,dec:0,u:1},{n:'Yenilenmiş',cost:.35,cap:1.12,dec:6,u:1.0},{n:'Modern',cost:.6,cap:1.25,dec:12,u:.95},{n:'Premium',cost:1.0,cap:1.4,dec:20,u:.9},{n:'Amiral',cost:1.6,cap:1.6,dec:30,u:.85}];
/* ---- POS sözleşmeleri: komisyon, valör (gün) ---- */
const POS=[{n:'Anında (D+1)',com:.0235,val:1},{n:'Haftalık (D+7)',com:.0185,val:7},{n:'Aylık (D+30)',com:.0125,val:30}];
const PAYMIX={nakit:.27,kart:.66,yemek:.07};
/* ---- Prestij seviyeleri ---- */
const PLV=[0,300,1000,2500,5000,9000,15000,24000,38000,60000];
/* ---- Platformlar (kurgusal) ---- */
const PLAT=[
 {id:'hizli',n:'Hızlı Sepet',com:.18,reach:.06,pr:0,d:'Dakikalar içinde teslimat; yüksek komisyon.'},
 {id:'koprusu',n:'Sipariş Köprüsü',com:.14,reach:.045,pr:1,d:'Planlı teslimat; orta komisyon.'},
 {id:'pazar',n:'Pazar Online',com:.10,reach:.03,pr:3,d:'Büyük sepetli siparişler; düşük komisyon.'}
];
/* ---- Pazarlama ---- */
const MKT=[
 {id:'sosyal',g:'dig',n:'Sosyal medya reklamı',cost:180000,aw:4,days:30,pr:0,d:'Hedefli sosyal medya reklamları.',fol:15000},
 {id:'arama',g:'dig',n:'Arama motoru reklamı',cost:120000,aw:3,days:30,pr:1,d:'Arama sonuçlarında üst sıra.'},
 {id:'video',g:'dig',n:'Video reklam',cost:300000,aw:5.5,days:30,pr:2,d:'Platform içi video reklamlar.',fol:30000},
 {id:'sadakat',g:'dig',n:'Sadakat kartı',cost:250000,aw:0,days:30,pr:1,d:'Memnuniyeti ve tekrar alışverişi artırır.'},
 {id:'brosur',g:'out',n:'Broşür dağıtımı',cost:60000,aw:1.5,days:7,pr:0,d:'Mahalleye broşür. Yerel etki.'},
 {id:'durak',g:'out',n:'Otobüs durağı panoları',cost:400000,aw:5,days:30,pr:2,d:'Şehir içi durak panoları.'},
 {id:'radyo',g:'out',n:'Radyo kampanyası',cost:350000,aw:6,days:30,pr:2,d:'Bölgesel radyo.'},
 {id:'billboard',g:'out',n:'Billboard',cost:520000,aw:9,days:30,pr:3,d:'Büyük şehir panoları.'},
 {id:'avmekran',g:'out',n:'AVM ve metro ekranları',cost:700000,aw:8,days:30,pr:3,d:'Yoğun geçiş noktalarında dijital ekranlar.'},
 {id:'tvb',g:'tv',n:'Bölgesel TV reklamı',cost:700000,aw:8,days:30,pr:3,d:'Bölgesel kanal reklamı.'},
 {id:'tv',g:'tv',n:'Ulusal TV reklamı',cost:1800000,aw:20,days:30,pr:5,d:'Ulusal kanal reklamı.'},
 {id:'prime',g:'tv',n:'Prime-time TV kampanyası',cost:3200000,aw:32,days:30,pr:6,d:'Akşam kuşağında en yüksek erişim.'},
 {id:'inf1',g:'inf',n:'Mikro influencer',cost:90000,aw:1.8,days:7,pr:1,d:'Yerel içerik üreticisi.',fol:8000},
 {id:'inf2',g:'inf',n:'Orta ölçekli influencer',cost:400000,aw:5,days:14,pr:3,d:'Yaşam tarzı fenomeni.',fol:40000},
 {id:'inf3',g:'inf',n:'Ünlü isim anlaşması',cost:1500000,aw:14,days:14,pr:5,d:'Ulusal bilinen yüz.',fol:220000}
];
/* ---- Yatırımlar ---- */
const INV=[
 {id:'erp',n:'Kurumsal yazılım (ERP)',cost:2500000,pr:1,d:'Sipariş ve personel yönetimi daha verimli: işletme gideri −%3.'},
 {id:'ges',n:'Güneş enerjisi (GES)',cost:6000000,pr:2,d:'Elektrik giderleri −%35.'},
 {id:'ozel',n:'Özel markalı ürünler',cost:5000000,pr:3,d:'Temel gıdada kâr marjı +%1,5 puan.'},
 {id:'akademi',n:'Eğitim akademisi',cost:3500000,pr:2,d:'Personel morali ve verimlilik artar; işten ayrılma azalır.'},
 {id:'kurye',n:'Kurye filosu',cost:2800000,pr:2,d:'Online sipariş komisyonları %20 daha düşük.'},
 {id:'rfid',n:'Akıllı raf sistemi',cost:7000000,pr:4,d:'Stok tükenmesi %40 azalır; sepet büyür.'}
];
/* ---- Şirket departmanları ---- */
const DEPT=[
 {id:'satin',n:'Satın alma',d:'Mal maliyetini düşürür (her seviye −%0,7).'},
 {id:'ik',n:'İnsan kaynakları',d:'Personel moralini artırır, işten ayrılmayı azaltır.'},
 {id:'pazarlama',n:'Pazarlama',d:'Kampanya etkisini artırır (her seviye +%6).'},
 {id:'finans',n:'Finans',d:'Kredi/KMH faizi düşer (her seviye −%2).'},
 {id:'operasyon',n:'Operasyon',d:'Kasa hızı ve raf verimi artar (her seviye +%2).'}
];
/* ---- Ülkeler ---- */
const COUNTRIES=[{id:'tr',n:'Türkiye',fl:'🇹🇷',pr:0},{id:'az',n:'Azerbaycan',fl:'🇦🇿',pr:6},{id:'de',n:'Almanya',fl:'🇩🇪',pr:8},{id:'gb',n:'İngiltere',fl:'🇬🇧',pr:9},{id:'ae',n:'Birleşik Arap Emirlikleri',fl:'🇦🇪',pr:9}];
/* ---- Rakip zincirler (kurgusal) ---- */
const RIVALN=['Bereket Market','Yıldız Gıda','Kervan Süper','Anadolu Çarşı','Mavi Kasa','Pınar Hipermarket','Güneş Market','Sofra Zincir','Ada Süpermarket','Pazar Plus','Doruk Gıda','Lale Market','Kuzey Süper','Atlas Market','Hızır Gıda'];
/* ---- Bankalar/kredi ---- */
const LOANS=[{n:'İşletme kredisi 12 ay',mo:12,rate:.031,pr:0},{n:'İşletme kredisi 24 ay',mo:24,rate:.034,pr:1},{n:'Yatırım kredisi 36 ay',mo:36,rate:.037,pr:2},{n:'Yatırım kredisi 60 ay',mo:60,rate:.040,pr:4}];
