# Kan Grubuna Göre Beslenme (iPhone web uygulaması)

Mehmet Ali Bulut'un **“Can Boğazdan Çıkar – Kan Gruplarına Göre Beslenme”** kitabına göre, seçilen kan grubu (0, A, B, AB) için ~400 besinin **Şifa / Yenilebilir / Zararlı** durumunu gösteren, iPhone'a “Ana Ekrana Ekle” ile kurulabilen (PWA) web uygulaması.

> ⚕️ Bilgilendirme amaçlıdır, tıbbi tavsiye değildir. Kan grubu diyetinin bilimsel kanıtı yoktur (bkz. `benzer_kitaplar.md` §4).

## Özellikler
- **Ara:** Türkçe karakter duyarsız arama (“sogan” → Soğan).
- **Liste:** Kategoriye göre şifa / yenilebilir / zararlı listeleri.
- **Öğün:** Tabağa eklenen besinleri kitabın kurallarıyla denetler (et+ekmek, et+süt ürünü, bakliyat+yoğurt, meyve+yemek, farklı etler).
- **Grubum:** Kitabın o grup için anlattıkları, 6. bölüm listeleri ve sağlık uyarıları.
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
| `js/kitap.js` | Grup açıklamaları, kitap listeleri, uyarılar, genel kurallar |
| `sw.js`, `manifest.webmanifest`, `ikonlar/` | PWA (çevrimdışı + ana ekran) |
| `araclar/tablo_oku.py` | PDF'teki renkli tabloyu piksel renginden okur → `tablo_ham.json` |
| `araclar/veri_olustur.py` | Ham tabloyu adlandırır/kategorize eder → `js/besinler.js` |
| `araclar/ikon_ciz.py` | Uygulama ikonlarını çizer |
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
