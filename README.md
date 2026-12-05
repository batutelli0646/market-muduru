# Market Müdürü – Zincir

Tek bir mahalle marketinden Türkiye çapında bir market zincirine uzanan, tarayıcıda çalışan yönetim simülasyonu (PWA).

**Oyna:** https://batutelli0646.github.io/market-muduru/

## Özellikler
- 81 il, 973 ilçe: il → ilçe haritası, ilçe kartı (nüfus, trafik, semt skoru, öğrenci/ofis oranı, rakip sayısı, kira), dükkân ilanları, yer gezme
- 8 şube tipi (Mahalle, Kampüs, Gece, Sahil, Metro Express, AVM, Katlı Süpermarket, Hipermarket) ve koşulları
- Şube yönetimi: özet, menü ve fiyat (semt referans fiyatı/marj), personel ve müdür, dükkân yükseltme, POS valör/komisyon, mahalle reklamı, devren satış
- Zincir menüsü, tedarikçiler (vade/teslim süresi), platformlar, pazarlama, yatırımlar, departmanlar
- Banka: krediler, KMH, blokeyi çözme, KDV/kurumlar vergisi, aylık gelir tablosu ve grafikler
- Prestij seviyeleri, rakip zincirlerle sıralama, enflasyon, gerçek 2027 takvimi (bayramlar, Ramazan, özel günler), hava durumu
- Dikey/yatay ekran, kayıt (otomatik), içe/dışa aktarma

## Dosyalar
`index.html`, `style.css`, `geo-tr.js` (sadeleştirilmiş sınırlar: OSM + geoBoundaries), `data.js`, `sim.js`, `fin.js`, `ext.js` (tedarik, depo, sözleşme, filo, sosyal medya, kredi notu), `biz.js`, `ui-*.js`, `main.js`, `sw.js`, `manifest.json`. Her dosya 1000 satırın altındadır.

## v13
- Bölgesel farklar: 7 bölgede kira, satın alma gücü, ücret ve yoğunluk katsayıları (Doğu ucuz/düşük gelir, Marmara pahalı/yoğun).
- Şube yönetimi: ürün aç/kapat (6 niş ürün), 5 raf düzeni, kategori bazlı özel marka (3 seviye).
- Kampanya günleri: indirim günü, 3 al 2 öde, hafta sonu fırsatı.
- İstatistik sekmesi: bölge ısı haritası, şube sıralaması/karşılaştırma, kategori marjı, kampanya ve özel marka sonuçları.

## v14
- Marka ve çeşit: her ürün 3 marka (uygun/klasik/seçkin; gerçek markaların bir harfi değiştirilmiş adları), şube bazlı seçim, bölgeye göre marka talebi.
- Depo + raf: şube depo ve raf kapasitesi (alım sınırı), reyon alanı, otomatik depodan rafa dizme, SKT partileri ve son gün indirimi.
- Adet indirimi ve marka anlaşmaları (taahhüt/ceza), özel markalar Basic/Seçim/Gurme.
- Düzeltme: kayıtta merkez depo seviyesi (x.dp) kayboluyordu.
