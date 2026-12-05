'use strict';
/* Marka ve çeşit: her ürün grubu için 3 marka (uygun / klasik / seçkin). Marka adları gerçek markaların birer harf değiştirilmiş hâlidir. */
const NB=MENU.length; // temel ürün sayısı
const BRANDS={
 ekmek:['Mahalle Fırını','Tazem Ekmek','Artizan Ekşi Maya'],sut:['Dost Süt','Pınal','İçem'],yogurt:['Dost Yoğurt','Sütas','Danona'],
 peynir:['Köy Peyniri','Pınal Peynir','Sütas Gurme'],yumurta:['Köy Yumurtası','Keskinoglu','Gezen Tavuk'],zeytin:['Sofra Zeytin','Marmaribirlik','Kemal Kükrel'],
 cay:['Filis','Çaykar','Lipten'],seker:['Dökme Şeker','Türkşekel','Billuk'],un:['Köy Unu','Sökü','Çakmak Altın'],pirinc:['Dökme Pirinç','Yayka','Reiz'],
 makarna:['Nuk','Barilfa','La Molisano'],aycicek:['Yudun','Orkida','Komilo'],bakliyat:['Dökme Bakliyat','Duro','Reiz Seçme'],konserve:['Tak','Tukas','Dardanol'],
 su:['Sırna','Erikle','Hayal'],gazli:['Cola Turko','Coka-Cola','Schweppas'],mesrubat:['Dimas','Cappi','Tamel'],atistirma:['Ruffler','Lais','Prangles'],
 cikolata:['Ülkar','Nestlo','Lindl'],dondurma:['Pandı','Algido','Magnam'],tavuk:['Mahalle Tavuk','Banvik','Gerza'],et:['Mahalle Kasap','Namel','Dana Gurme'],
 sebze:['Hal Sebzesi','Seçme Sebze','Organik Sebze'],meyve:['Hal Meyvesi','Seçme Meyve','İthal Meyve'],temizlik:['Fak','Oma','Persal'],kisisel:['Evone','Dave','Nivia'],
 kagit:['Selpek','Sola','Sofie'],kahve:['Mehmet Efendo','Nescafa','Jacobz'],hazir:['Ev Yemeği','Lezzet Sofrası','Şef Mutfak'],
 bebekbezi:['Sleepi','Pampars','Molfax'],mama:['Ülkar Bebe','Hipo','Aptamel'],petmama:['Whiskos','Royal Canun','Pro Plon'],
 organik:['Doğal Köy Sepeti','Organik Bahçe','Gurme Organik'],glutensiz:['Glutensiz Ev','Schor','Genios'],salata:['Taze Kutu','Yeşil Salata','Şef Salata']};
const TIERF={pf:[.72,1,1.42],cr:[.025,0,-.035],w:[.32,.5,.18],el:[1.2,1,.8],fq:[.95,1,.88],n:['Uygun','Klasik','Seçkin']};
const GV=[];
(function(){
  for(let g=0;g<NB;g++){
    const m=MENU[g],B=BRANDS[m[0]]||['Ekonomik','Klasik','Seçkin'],base=m[1];
    m[9]=g;m[10]=1;m[11]=B[1];m[1]=base+' · '+B[1];GV[g]=[null,g,null];
    for(const t of [0,2]){
      const v=[m[0]+'_'+t,base+' · '+B[t],m[2],Math.round(m[3]*TIERF.pf[t]),m[4]+TIERF.cr[t],m[5],0,m[7]*TIERF.el[t],m[8],g,t,B[t]];
      MENU.push(v);GV[g][t]=MENU.length-1;
    }
  }
})();
