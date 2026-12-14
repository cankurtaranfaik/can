# Kan Grubuna Göre Beslenme (iPhone web uygulaması)

Peter J. D'Adamo'nun **“Eat Right for Your Type”** (referans) ve Mehmet Ali Bulut'un **“Can Boğazdan Çıkar – Kan Gruplarına Göre Beslenme”** kitaplarına göre, seçilen kan grubu (0, A, B, AB) için 482 besinin **Şifa / Yenilebilir / Zararlı** durumunu gösteren, iPhone'a “Ana Ekrana Ekle” ile kurulabilen (PWA) web uygulaması.

> ⚕️ Bilgilendirme amaçlıdır, tıbbi tavsiye değildir. Kan grubu diyetinin bilimsel kanıtı yoktur (bkz. `benzer_kitaplar.md` §4).

## Özellikler
- **Ara:** Türkçe karakter duyarsız arama (“sogan” → Soğan).
- **Liste:** Kategoriye göre şifa / yenilebilir / zararlı listeleri.
- **Öğün:** Tabağa eklenen besinleri kitabın kurallarıyla denetler (et+ekmek, et+süt ürünü, bakliyat+yoğurt, meyve+yemek, farklı etler).
- **Grubum:** D'Adamo'ya göre profil, kilo aldıran/verdiren besinler, porsiyonlar, takviyeler, egzersiz; Bulut'a göre anlatım, 6. bölüm listeleri ve uyarılar.
- **İki kaynak:** Detayda iki kitabın değerleri yan yana; varsayılan referans D'Adamo (Hakkında ekranından değiştirilebilir).
- **Kurallar:** Tüm gruplar için genel yeme-içme usulleri.
- Çevrimdışı çalışır (Service Worker), karanlık mod destekler.

## Çalıştırma
```bash
python -m http.server 8765      # proje klasöründe
# tarayıcıda http://localhost:8765
```
iPhone'da denemek için dosyaları HTTPS veren bir statik barındırıcıya (ör. GitHub Pages) koyun, Safari'de açıp **Paylaş → Ana Ekrana Ekle** deyin.

## Dosya yapısı
| Dosya | Görev |
|---|---|
| `index.html`, `css/stil.css`, `js/app.js` | Arayüz ve mantık |
| `js/besinler.js` | Besin veritabanı (**otomatik üretilir**) |
| `js/kitap.js` | Bulut: grup açıklamaları, kitap listeleri, uyarılar, genel kurallar |
| `js/dadamo.js` | D'Adamo: grup profilleri, kilo, porsiyon, takviye, egzersiz, genel öneriler (Türkçe özet) |
| `sw.js`, `manifest.webmanifest`, `ikonlar/` | PWA (çevrimdışı + ana ekran) |
| `araclar/tablo_oku.py` | PDF'teki renkli tabloyu piksel renginden okur → `tablo_ham.json` |
| `araclar/veri_olustur.py` | Ham tabloyu adlandırır/kategorize eder → `js/besinler.js` |
| `araclar/ikon_ciz.py` | Uygulama ikonlarını çizer |
| `araclar/dadamo_kitap_ayristir.py` | D'Adamo kitabının besin listelerini ayrıştırır → `dadamo_siniflar.json` |
| `araclar/dadamo_eslesme.py` | Bizim besinler ↔ D'Adamo eşleştirmesi + Türkçe eklenen yeni besinler |
| `araclar/dadamo_ayristir.py`, `dadamo_karsilastir.py` | Bağımsız web listesiyle çapraz kontrol |
| `araclar/veri_testi.js` | Uygulama kodundan bağımsız veri bütünlüğü testi: `node araclar/veri_testi.js` |
| `araclar/rehber_olustur.js` | Uygulama verilerinden Türkçe özet rehber (HTML → PDF) üretir; kitap çevirisi değildir |
| `araclar/dadamo_ic_celiskiler.txt` | D'Adamo kitabının aynı grupta iki listede saydığı besinler |
| `araclar/kontrol_resmi.py` | Doğrulama: tablo sayfası ile uygulama verisini yan yana çizer |
| `araclar/metin_kontrol.py` | Doğrulama: `kitap.js` listelerini kitap metniyle iki yönlü karşılaştırır |
| `DOGRULAMA.md` | Kitapla yapılan veri kontrolünün sonuçları ve kitabın iç tutarsızlıkları |

## Veri nasıl çıkarıldı?
Kitabın sonundaki tablo renk kodludur (yeşil = şifa, sarı = yenilebilir, kırmızı = zararlı) ve OCR metninde renk kaybolur. `tablo_oku.py`:
1. Sayfayı 600 DPI resme çevirir, her pikseli sarı/kırmızı/yeşil diye etiketler.
2. Renkli bloğu eşit 4 sütuna böler (A, B, AB, 0).
3. Satırları, ince beyaz ayırıcı çizgilerdeki “göreli çukur” ve sütunlardaki renk değişimiyle bulur.
4. Her hücrede çoğunluk rengini alır; satırdaki OCR kelimelerini besin adı yapar.

Sonuçlar sayfa görüntüleriyle elle karşılaştırılarak doğrulandı (örn. s. 316, 318, 322 satırların tamamı birebir).

## Güncelleme
- Veriyi değiştirince: `cd araclar && python -I veri_olustur.py`
- Yayına alırken `sw.js` içindeki `SURUM` değerini artırın (`kan-v2` …), yoksa telefonlar eski önbelleği gösterir.
