'use strict';
/* Sabit veriler: reyonlar, ürünler, markalar, yükseltmeler, olaylar, başarımlar. Oyun mantığı game.js içinde. */
const DOW=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],SEASON=['Kış','İlkbahar','Yaz','Sonbahar'];
const SIZE=['Mahalle Marketi','Mini Market','Süpermarket','Büyük Süpermarket','Hipermarket','Mega Market','Alışveriş Merkezi'];
const RANK=[[0,'Çırak Müdür'],[50000,'Reyon Şefi'],[200000,'Mağaza Müdürü'],[700000,'Bölge Müdürü'],[2e6,'Market Patronu'],[6e6,'Zincir Kralı'],[15e6,'Holding Başkanı'],[40e6,'Market İmparatoru'],[100e6,'Perakende Efsanesi']];
const DEPTS=[
 {id:'manav',n:'Manav',c:'#4FA84B',cost:0},{id:'temel',n:'Temel Gıda',c:'#D99A2B',cost:0},
 {id:'sut',n:'Süt & Kahvaltı',c:'#4C9BD6',cost:6000},{id:'firin',n:'Fırın',c:'#C7773F',cost:7500},
 {id:'icecek',n:'İçecek',c:'#8A5BC7',cost:9000},{id:'et',n:'Et & Tavuk',c:'#C94B55',cost:14000},
 {id:'temiz',n:'Temizlik',c:'#2FB3A8',cost:5000},{id:'kuru',n:'Atıştırmalık',c:'#B8693A',cost:12000},
 {id:'dondur',n:'Dondurma',c:'#5BC0DE',cost:16000},{id:'bebek',n:'Bebek & Bakım',c:'#E58FB4',cost:20000},
 {id:'ev',n:'Ev & Mutfak',c:'#7B8F3A',cost:24000},{id:'evcil',n:'Evcil Hayvan',c:'#A9744F',cost:28000},
 {id:'elek',n:'Elektronik',c:'#4F5D75',cost:45000},
 {id:'kozm',n:'Kozmetik',c:'#C2579A',cost:30000},{id:'kirt',n:'Kırtasiye',c:'#3F7FBF',cost:18000},{id:'oyun',n:'Oyuncak',c:'#E5703A',cost:34000}];
// marka adları: ekonomik, standart, premium (kendi markan: dördüncü kademe)
const BR={manav:['Pazar Tezgâhı','Bahçe Taze','Organik Vadi'],temel:['Günlük','Altın Başak','Sultan Sofrası'],sut:['Köy Sofrası','Mavi Çiftlik','Ada Çiftliği'],firin:['Mahalle Fırını','Taş Fırın','Sarı Buğday'],icecek:['Çınar','Buzdağı','Alp Kaynak'],et:['Çiftlik Yolu','Kırmızı Bayrak','Mera Premium'],temiz:['Pırıl','Köpük','Ferah Plus'],kuru:['Tıkır','Çıtır Köşk','Gurme Atölye'],dondur:['Kar Tanesi','Buz Sarayı','Kuzey Krema'],bebek:['Minik','Pamuk Bebek','Anne Seçimi'],ev:['Evim','Dayanıklı','Atölye Pro'],evcil:['Pati','Tüylü Dost','Pati Premium'],elek:['Voltix','Teknova','Aurion'],kozm:['Bahar','Lila','Seda Paris'],kirt:['Kalem Köşesi','Okul Yolu','Atölye Kağıt'],oyun:['Neşeli','Rengarenk','Bilge Oyun']};
const TIERS=['Ekonomik','Standart','Premium','Kendi Markam'],TC=[.78,1,1.4,.62],TR=[.85,1,1.35,.88],NEED=[1,0,2,3];
// id, ad, reyon, alış, piyasa fiyatı, raf ömrü (gün, 999 = bozulmaz), talep ağırlığı, sepetteki en çok adet
const BP=[
 ['domates','Domates 1 kg','manav',14,24,4,10,3],['muz','Muz 1 kg','manav',30,46,4,6,2],['patates','Patates 1 kg','manav',9,16,12,8,3],['elma','Elma 1 kg','manav',16,28,8,6,3],['karpuz','Karpuz','manav',40,70,6,8,1],['mandalina','Mandalina 1 kg','manav',18,32,10,6,3],
 ['makarna','Makarna 500 g','temel',11,18,999,8,3],['pirinc','Pirinç 1 kg','temel',28,44,999,5,2],['yag','Ayçiçek yağı 1 L','temel',55,82,999,5,1],['cay','Çay 500 g','temel',95,140,999,4,1],
 ['sut','Süt 1 L','sut',22,34,5,10,2],['yumurta','Yumurta 15’li','sut',60,88,10,7,1],['peynir','Beyaz peynir 500 g','sut',95,140,14,6,1],['yogurt','Yoğurt 1 kg','sut',20,32,7,7,2],
 ['ekmek','Ekmek','firin',6,10,1,14,2],['simit','Simit','firin',5,9,1,7,3],['pogaca','Poğaça','firin',7,13,2,5,3],['kek','Kek','firin',40,70,3,3,1],
 ['su','Su 5 L','icecek',12,22,999,8,2],['kola','Gazlı içecek 2,5 L','icecek',32,52,999,6,2],['meyve','Meyve suyu 1 L','icecek',22,38,200,5,2],['ayran','Ayran 1 L','icecek',9,15,5,6,3],
 ['tavuk','Tavuk but 1 kg','et',80,125,3,6,1],['kiyma','Dana kıyma 500 g','et',120,175,3,5,1],['sucuk','Sucuk 250 g','et',95,145,30,4,1],
 ['deterjan','Deterjan 3 kg','temiz',70,110,999,4,1],['camasir','Çamaşır suyu 2 L','temiz',22,38,999,3,1],['kagit','Tuvalet kağıdı 12’li','temiz',55,85,999,5,1],
 ['cikolata','Çikolata 80 g','kuru',18,30,999,9,3],['cips','Cips 150 g','kuru',16,28,999,9,2],['kuruyem','Karışık kuruyemiş 200 g','kuru',45,75,999,5,1],['biskuvi','Bisküvi 300 g','kuru',20,34,999,7,2],
 ['dondurma','Dondurma 1 L','dondur',55,90,30,6,2],['pizza','Dondurulmuş pizza','dondur',60,95,20,4,2],['patatesd','Dondurulmuş patates','dondur',45,70,20,4,1],
 ['bez','Bebek bezi 40’lı','bebek',160,240,999,4,1],['sampuan','Şampuan 500 ml','bebek',55,90,999,5,1],['dis','Diş macunu','bebek',30,52,999,5,2],['mama','Bebek maması','bebek',70,110,999,3,1],
 ['pil','AA pil 4’lü','ev',40,70,999,3,2],['ampul','LED ampul','ev',25,45,999,3,2],['tava','Tava 24 cm','ev',180,290,999,2,1],['bardak','Cam bardak seti','ev',90,150,999,2,1],
 ['kedi','Kedi maması 1 kg','evcil',90,140,999,4,1],['kopek','Köpek maması 2 kg','evcil',160,240,999,3,1],['kum','Kedi kumu 5 L','evcil',70,110,999,3,1],
 ['sarj','Şarj aleti','elek',120,220,999,3,1],['kulak','Kulaklık','elek',150,280,999,2,1],['power','Powerbank','elek',200,360,999,2,1],
 ['parfum','Parfüm 50 ml','kozm',220,380,999,2,1],['ruj','Ruj','kozm',70,130,999,3,1],['krem','El kremi','kozm',35,65,999,4,2],['sabun','Sabun 4’lü','kozm',28,50,999,5,2],
 ['defter','Defter 80 yaprak','kirt',20,38,999,7,3],['kalem','Kurşun kalem 12’li','kirt',25,45,999,6,2],['canta','Okul çantası','kirt',280,480,999,2,1],['boya','Pastel boya','kirt',45,80,999,4,1],
 ['lego','Yapı blokları seti','oyun',150,260,999,3,1],['bebekm','Oyuncak bebek','oyun',90,160,999,3,1],['araba','Oyuncak araba','oyun',40,75,999,4,2],['puzzle','Yapboz 100 parça','oyun',50,90,999,3,1]];
const PR=[];
BP.forEach(a=>{for(let t=0;t<4;t++)PR.push({id:a[0]+t,b:a[0],t,n:t<3?BR[a[2]][t]:'Kendi Markam',pn:a[1],d:a[2],cost:Math.round(a[3]*TC[t]*10)/10,ref:Math.round(a[4]*TR[t]*2)/2,life:a[5],w:a[6],mq:a[7]});});
// mevsim çarpanları: kış, ilkbahar, yaz, sonbahar
const SEAS={dondurma:[.3,.8,2.5,.8],pizza:[1.2,1,.7,1.1],ayran:[.6,1,1.6,1],su:[.8,1,1.5,1],kola:[.8,1,1.4,1],meyve:[.9,1,1.3,1],cay:[1.4,1,.7,1.1],karpuz:[.05,.3,2.5,.4],mandalina:[2.2,.4,.02,1],sucuk:[1.3,1,.8,1],kuruyem:[1.3,1,.8,1.1],cikolata:[1.3,1,.8,1],pil:[1.2,1,1,1],muz:[1,1,.8,1],defter:[.6,.8,.5,2],kalem:[.6,.8,.5,2],canta:[.5,.7,.4,2.4],boya:[.6,.8,.5,2],lego:[1.6,.9,.9,1],bebekm:[1.5,.9,.9,1],araba:[1.4,1,1,1],puzzle:[1.5,.9,.8,1],parfum:[1.3,1,.8,1.2]};
// özel günler (yıl 120 gün): [başlangıç günü, bitiş günü, ad, müşteri çarpanı, sepet çarpanı, ürün talep çarpanları]
const SPEC=[
 [5,7,'Yılbaşı alışverişi',1.35,1.2,{cikolata:2,kuruyem:2,kola:1.6,meyve:1.4,lego:2.5,bebekm:2.5,araba:2,parfum:2}],
 [36,54,'Ramazan ayı',1.1,1.15,{pirinc:1.6,makarna:1.5,yag:1.5,yumurta:1.5,peynir:1.5,ayran:1.5,tavuk:1.3,cay:1.3}],
 [55,57,'Ramazan Bayramı',1.5,1.3,{cikolata:2.5,kuruyem:2,meyve:1.5,kek:2,araba:2,lego:1.8,parfum:1.8}],
 [84,87,'Kurban Bayramı',1.4,1.3,{tavuk:1.8,kiyma:2.2,sucuk:1.5}],
 [91,100,'Okul açılışı',1.15,1.1,{biskuvi:2,cips:1.5,cikolata:1.5,ayran:1.3,defter:3,kalem:3,canta:3,boya:2.5}],
 [110,113,'Efsane Cuma',1.5,1.15,{sarj:3,kulak:3,power:3,tava:2,bardak:2,bez:1.5,lego:2,parfum:2}]];
const TY=[{n:'Normal',b:1,s:1,p:18,c:'#3E7CB1',a:[.9,1.2,.8,.9]},{n:'İndirimci',b:.9,s:1.8,p:20,c:'#E0A100',a:[1.7,1,.35,1.2]},{n:'Aile',b:1.8,s:1.1,p:25,c:'#2E9E6B',a:[1.1,1.2,.9,1]},{n:'Aceleci',b:.6,s:.6,p:8,c:'#D9382C',a:[.8,1,1.3,.8]},{n:'Gurme',b:.9,s:.4,p:15,c:'#8A5BC7',a:[.25,.8,2.4,.5]}];
const HM=[.55,.8,.9,1,1.3,1.5,1.2,.9,.9,1.1,1.5,1.7,1.3,.7]; // 08:00 - 22:00 saatlik yoğunluk
const EV=[
 {n:'Yağmurlu gün',d:'Dışarı çıkan az, müşteri %25 azalır.',tm:.75},
 {n:'Tedarikçi zammı',d:'Bugün alış fiyatları %12 yüksek.',costM:1.12},
 {n:'Rakip kampanyası',d:'Karşı marketin indirimi müşteriyi çeker, müşteri %20 azalır.',tm:.8},
 {n:'Bayram alışverişi',d:'Müşteri %40, sepet %30 artar.',tm:1.4,bm:1.3},
 {n:'Mahalle festivali',d:'Sokak kalabalık: müşteri %30 artar.',tm:1.3},
 {n:'Elektrik kesintisi',d:'Soğutucular durur: taze ürünlerin raf ömrü bu gece 1 gün kısalır, müşteri %10 azalır.',tm:.9,cf:1},
 {n:'Soğutucu arızası',d:'Taze ürünlerin raf ömrü bu gece 1 gün kısalır.',cf:1}];
const PAYDAY={n:'Maaş günü',d:'Müşteri %35 artar.',tm:1.35};
const STF=[{k:'kas',n:'Kasiyer',w:700,mx:6,d:'Bir kasa açar ve kuyruğu eritir.'},{k:'rey',n:'Reyon görevlisi',w:650,mx:5,d:'Sepetleri %6 büyütür, bozulan ürünün %8’ini kurtarır.'},{k:'tem',n:'Temizlik görevlisi',w:500,mx:3,d:'Müşteri memnuniyetine +3 puan katar.'},
 {k:'bar',n:'Barista',w:650,mx:2,d:'Kafe köşesi tam verimle çalışır. Barista yoksa gelir yarıya düşer.'},{k:'kur',n:'Kurye',w:600,mx:6,d:'Günde 16 online sipariş teslim eder.'}];
const SHIFT=[['Normal','Dengeli çalışma.',1],['Rahat vardiya','Kasalar %10 yavaş, moral her gün +2.',.9],['Yoğun mesai','Kasalar %15 hızlı, maaşlar %15 fazla, moral her gün −4.',1.15]];
// g: 0 mağaza, 1 ticaret, 2 hizmetler. Hizmetlerde pc: müşteri başına kullanma ihtimali, rv: gelir, mg: kâr oranı, tr: saatlik müşteri artışı
const UP=[
 {k:'size',g:0,n:'Dükkân alanı',d:'Müşteri +2,5 kişi/saat, mağaza kapasitesi artar, kira artar.',c:[12000,28000,60000,120000,300000,700000]},
 {k:'shelf',g:0,n:'Raf kapasitesi',d:'Her ürün için +30 adet stok alanı.',c:[4000,9000,18000,35000,70000,140000]},
 {k:'cool',g:0,n:'Soğutma sistemi',d:'Taze ürünlerin raf ömrü +1 gün.',c:[8000,20000]},
 {k:'self',g:0,n:'Self servis kasa',d:'Maaşsız ek kasa, biraz daha yavaş.',c:[7000,15000,30000]},
 {k:'depo',g:0,n:'Depo',d:'Toplu alımları %8 ucuza depoya al (çabuk bozulan taze ürünler hariç). Depo ürün başına 150 adet/seviye tutar, her saat başı raflara sevkiyat yapar. Günlük işletme gideri vardır.',c:[15000,40000,90000]},
 {k:'solar',g:0,n:'Enerji tasarrufu',d:'Elektrik gideri %20 düşer.',c:[5000,12000,25000]},
 {k:'brand',g:1,n:'Marka ortaklıkları',d:'1: Ekonomik markalar. 2: Premium markalar. 3: Kendi markan (yüksek kâr, tanınması zaman alır).',c:[8000,20000,45000]},
 {k:'fab',g:1,rq:3,n:'Kendi marka fabrikası',d:'Kendi markanın maliyeti −%12/seviye, raf ömrü +1 gün/seviye ve marka tanınırlığı her gün artar. Marka ortaklıkları 3. seviye gerekir. Günlük işletme gideri vardır.',c:[60000,150000,350000]},
 {k:'loy',g:1,n:'Sadakat kartı',d:'Müşteri sayısı %8/seviye artar.',c:[6000,15000,35000]},
 {k:'toptan',g:1,n:'Toptan sözleşmesi',d:'Alış fiyatları %5/seviye düşer.',c:[10000,25000,60000]},
 {k:'egit',g:1,n:'Personel eğitimi',d:'Kasiyerler %15/seviye hızlanır.',c:[8000,16000,32000]},
 {k:'onl',g:1,n:'Online sipariş',d:'Uygulamadan sipariş gelir, teslimat ücreti ₺25. Kurye gerekir.',c:[15000,35000,80000]},
 {k:'dzemin',g:3,n:'Parke zemin',d:'Zemin yenilenir: memnuniyet +2/seviye.',c:[8000,20000]},
 {k:'dtab',g:3,n:'Işıklı tabela',d:'Sokaktan görünür: müşteri %4/seviye artar.',c:[6000,18000]},
 {k:'dbitki',g:3,n:'Bitki ve aydınlatma',d:'Müşteri kuyrukta %8/seviye daha sabırlı, memnuniyet +1/seviye.',c:[5000,14000]},
 {k:'kafe',g:2,n:'Kafe köşesi',d:'Müşterilerin bir kısmı kahve alır. Barista gerekir.',c:[9000,22000,50000],pc:.1,rv:42,mg:.65,tr:0},
 {k:'kargo',g:2,n:'Kargo noktası',d:'Müşteri +1,5 kişi/saat ve paket komisyonu.',c:[12000,30000],pc:.05,rv:30,mg:1,tr:1.5},
 {k:'fatura',g:2,n:'Fatura ve ATM',d:'Müşteri +1 kişi/saat ve işlem komisyonu.',c:[8000,20000],pc:.06,rv:12,mg:1,tr:1}];
const PROMO=[['Yok',0,0],['%15 indirim',.15,0],['%25 indirim',.25,0],['2 al 1 öde',.33,2],['Fırsat ürünü',.25,0]]; // ad, indirim, en az adet
const PLACE=['Normal raf','Göz hizası','Kasa önü'];
const SUP=[
 {n:'Güvenilir toptancı',d:'Standart fiyat, eksiksiz teslimat.',cm:1,late:0,save:0,sat:0,g:0,tol:0},
 {n:'Ucuz toptancı',d:'%8 ucuz ama siparişlerin bir kısmı yarı yarıya eksik gelebilir (her sipariş için %25 ihtimal).',cm:.92,late:.25,save:0,sat:0,g:0,tol:0},
 {n:'Premium tedarikçi',d:'%5 pahalı ama ürünler taze: müşteri fiyatı %6 daha makul bulur, fire %40 azalır, memnuniyet +4, gurme müşteri artar.',cm:1.05,late:0,save:.4,sat:4,g:.6,tol:.06}];
const LOANS=[20000,100000,500000,2000000];
const BRC=[400000,900000,2000000,4500000,10000000];
const CITY=[{n:'Eskişehir',tm:1,rm:1},{n:'Trabzon',tm:.9,rm:.8},{n:'Ankara',tm:1.1,rm:1.2},{n:'İzmir',tm:1.2,rm:1.4},{n:'İstanbul',tm:1.4,rm:2}];
const AD=[['Broşür',1200,1.25],['Radyo',6000,1.5],['TV reklamı',25000,2]];
const ACH=[
 ['kar','İlk kâr','Bir günü kârla kapat',500,r=>r.net>0],
 ['c100','Dolu mağaza','Bir günde 100 müşteri',1000,r=>r.n>=100],
 ['c300','Kuyruk var','Bir günde 300 müşteri',5000,r=>r.n>=300],
 ['rep','Güvenilir market','İtibarı 80’e çıkar',3000,(r,g)=>g.rep>=80],
 ['d5','Geniş çeşit','5 reyon aç',3000,(r,g)=>g.dp.length>=5],
 ['d10','Tam kadro','10 reyon aç',12000,(r,g)=>g.dp.length>=10],
 ['k10','İyi gün','Bir günde ₺10.000 net kâr',5000,r=>r.net>=10000],
 ['k50','Muhteşem gün','Bir günde ₺50.000 net kâr',25000,r=>r.net>=50000],
 ['own','Kendi markan','Satışların %15’i kendi markandan olsun',8000,r=>r.own>=.15],
 ['kafe','Kahve kokusu','Kafe köşesi aç',2000,(r,g)=>g.lv.kafe>0],
 ['onl','Kapıda teslimat','Bir günde 20 online sipariş',6000,r=>r.on>=20],
 ['s1','İkinci dükkân','İlk şubeni aç',10000,(r,g)=>g.br>=1],
 ['s5','Zincir','5 şubeye ulaş',100000,(r,g)=>g.br>=5],
 ['rak','Rakibe rağmen','2 rakip varken kârla kapat',8000,(r,g)=>g.comp>=2&&r.net>0],
 ['full','Boş raf yok','En az 60 müşteriyle rafta ürün kaçırmadan kapat',4000,r=>r.n>=60&&r.miss===0],
 ['pr','Kampanya ustası','5 üründe aynı anda kampanya yap',2000,(r,g)=>Object.values(g.promo).filter(v=>v).length>=5],
 ['fab','Fabrikatör','Kendi marka fabrikasını kur',15000,(r,g)=>g.lv.fab>0],
 ['d16','Her şey var','Tüm 16 reyonu aç',40000,(r,g)=>g.dp.length>=DEPTS.length],
 ['war','Fiyat savaşı gazisi','Rakibin fiyat savaşı sürerken kârla kapat',6000,(r,g)=>g.war>0&&r.net>0],
 ['q5','Görev avcısı','5 görevi tamamla',5000,(r,g)=>g.qdone>=5],
 ['mor','Mutlu ekip','Personel morali 90’ın üstüne çıksın',4000,(r,g)=>g.mor>=90]];
// mağaza krokisi (tuval birimi)
const W=360,H=250,ENT={x:350,y:150},SW=76,SHH=24,SH=DEPTS.map((d,i)=>[10+(i%4)*86,22+Math.floor(i/4)*38]);
const laneX=i=>14+i*42,LANE_Y=216;
