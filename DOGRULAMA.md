# Veri doğrulama raporu

Uygulamadaki veriler 14 Aralık 2026'da kitapla (“Can Boğazdan Çıkar”, Hayat Yayınları, 2015 baskısı) baştan sona karşılaştırıldı.

## 1. Renkli besin tablosu (PDF s. 315–330) → `js/besinler.js`
- **Yöntem:** `araclar/kontrol_resmi.py` her tablo sayfasının yanına uygulamadaki veriyi (ad + A/B/AB/0 renkleri) aynı satır hizasında çizdi; 16 sayfanın tamamı gözle karşılaştırıldı, şüpheli hücreler 500 DPI'da yakından incelendi.
- **Sonuç:** ~360 satırın **renklerinde hata bulunmadı**.
- **Düzeltilen isimler** (İngilizce karşılığa göre verilmişti, kitabın Türkçe etiketine çekildi):

  | Eski | Yeni (kitaptaki etiket) |
  |---|---|
  | Beyaz turp (daikon) | Kırmızı turp (“Turp / Kırmızı”) |
  | Turp filizi | Turpotu (turp filizi) |
  | Buğday (glütenli un ürünleri) | Beyaz buğday (“Buğday - beyaz”) |
  | Glüten unu | Buğday unu (glüten unu) |
  | Miso | Miso (tofu türü) |
  | Stevya | Stevya (şeker bitkisi) |
  | Akivades (clam) | Midye (akivades / clam) |
  | Ayçekirdeği / Ayçiçek yağı | Ayçiçeği çekirdeği / Ayçiçeği yağı |
  | Turşu sosu | Turşu (çeşni) |

- Tabloda belirsiz etiketler için besin detayına not eklendi (ör. iki ayrı satırda yalnızca “Pirinç” yazması).

## 2. Kitap metni listeleri (6. bölüm, s. 242–298) → `js/kitap.js`
- **Yöntem:** `araclar/metin_kontrol.py` iki yönlü karşılaştırma yaptı (bizim madde kitapta var mı / kitabın maddesi bizde var mı); OCR harf bölünmeleri nedeniyle boşluksuz karşılaştırma, sonra elle ayıklama.
- **Uydurma veya yanlış madde bulunmadı.** Eksik bırakılmış ve eklenen maddeler:
  - 0: deniz tarağı (yenilebilir), kestane (zararlı), salatalık (zararlı)
  - A: mersin balığı ve alabalık (yenilebilir), mersin balığı (zararlı), domates ve balkabağı (yenilebilir sebze), karnabahar (zararlı sebze)
  - B: patates (yenilebilir), sebze/zararlı listesindeki meyveler (yeşil/kırmızı üzüm, ananas, erikler, papaya), kuşu otu (çay)
  - AB: turna balığı (yenilebilir), salatalık/havuç/patates (yenilebilir), sebze/zararlı listesindeki meyveler ve domates

## 3. Kitabın kendi içindeki tutarsızlıklar (uygulamada not olarak gösteriliyor)
- **Aynı besin iki listede:** ör. 0 için kestane ve salatalık; A için domates, karnabahar, mersin balığı; B için patates; AB için turna balığı, domates.
- **Yanlış listeye konmuş meyveler:** B ve AB “sebzeler/zararlı” listelerinde ananas, erik, üzüm, papaya geçiyor; meyveler listesinde ise bunların bir kısmı şifa.
- **Dizgi hatası:** AB süt ürünleri “şifalı” listesine deniz ürünleri listesi basılmış (metin kefir/yoğurt/yağsız ekşi kremayı yararlı sayıyor).
- **Metin ↔ tablo farkları:** Metin listeleri ile sondaki tablo bazı besinlerde farklıdır (ör. A grubu için kuzu: metin “yenilebilir”, tablo “zararlı”; A için nohut: metin “yenilebilir”, tablo “zararlı”). Arama/Liste tabloyu, “Grubum” ekranı metni gösterir.

## 4. Genel kurallar ve sayfa numaraları
`GENEL_KURALLAR` ve Öğün ekranındaki kaynak sayfaları (s. 84, 113, 114, 119, 135, 154, 191, 207, 209, 233, 243, 244, 257, 274) kitapla kontrol edildi; doğru.

## 5. Arama iyileştirmesi
Tablo D'Adamo'dan çevrildiği için gündelik Türkçe adlar eksikti. Kitabın kurduğu eşleşmeler (s. 247: “Leblebi bakliyat kısmına girer” → Nohut) ve açık eş anlamlılar (ayran/cacık → yoğurt, pilav → pirinç, simit/pide → beyaz un ürünleri, piliç → tavuk vb.) eklendi. Kitap metninden kaşar (A), hellim (A) ve pekmez/melas (B, AB) eklendi. Çok kelimeli arama sırasız çalışır (“kuru incir”).
