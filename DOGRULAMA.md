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

---

# D'Adamo ("Eat Right for Your Type") ile karşılaştırma — referans kaynak

Kullanıcı kararıyla **D'Adamo referans** kabul edildi: Bulut'un renkli tablosu D'Adamo'nun listelerinden uyarlanmıştır ve tablonun Bulut'un kendi metniyle çeliştiği her hücrede metin D'Adamo ile aynı sınıfı verir.

## 6. Kitabın ayrıştırılması (`araclar/dadamo_kitap_ayristir.py` → `dadamo_siniflar.json`)
- Kan grubu bölümlerindeki “Highly Beneficial / Neutral / Avoid” listeleri bir durum makinesiyle okundu: **600 kayıt**.
- Bulunan ve düzeltilen ayrıştırma hataları: iki satıra yayılan uzun besin adları listenin geri kalanını kesiyordu (37 kayıt + 30 kaydın eksik grupları kurtarıldı); editör notları ("[See lists…]") maddeleri birleştiriyordu.
- **Çapraz kontrol:** bağımsız bir kaynakla (ndhealthfacts.org) 374 ortak kayıttan 326'sı aynı; 48 farktan örneklenenler kitabın metninde tek tek doğrulandı — hepsinde kitap ayrıştırılan değeri veriyor (farklar baskı/kaynak farkı, ayrıştırma hatası değil).

## 7. Eşleştirme (`araclar/dadamo_eslesme.py`)
- Bizim 349 besin D'Adamo karşılığıyla elle eşleştirildi; her eşleştirme veri üretiminde anahtar varlık kontrolünden geçer.
- D'Adamo'da olup Bulut'ta olmayan **77 besin Türkçe, Türkiye'de kullanılan adlarla** eklendi (işkembe, böbrek, orfoz, fener balığı, kinoa, Horasan buğdayı, alabaş, eskarol, zahter, çemen, ekinezya…).
- Bilerek eklenmeyen 71 kayıt `araclar/dadamo_eklenmeyenler.txt` dosyasında: domuz ürünleri, alkollü içkiler, Türkiye'de bulunmayan marka/yabancı ürünler (Grape-Nuts, Ryvita, Jarlsberg…).
- Düzeltilen çeviri hataları: caraway = Karaman kimyonu (çörekotu değil), savory = zahter/sater, gentian = centiyan.

## 8. Bulut ↔ D'Adamo farkları
- Karşılaştırılabilen 349 besinin **257'si aynı**, **92'si** en az bir grupta farklı.
- **37 hücrede (34 besin) Bulut'un tablosu kendi metniyle çelişiyor ve metin D'Adamo ile aynı** → muhtemel baskı/aktarım hatası; uygulamada 🖨️ notuyla gösterilir. Örnekler: Pırasa (0: tablo zararlı, metin+D'Adamo şifa), Kültür mantarı (A: tablo şifa, metin+D'Adamo zararlı), Barlam (AB: tablo zararlı, metin+D'Adamo şifa), Kuzu/Koyun/Tavşan (AB: tablo yenilebilir, metin+D'Adamo şifa).
- Kalan farklar iki yazarın görüş farkıdır (ör. Barbunya 0: Bulut metni ve tablosu zararlı, D'Adamo şifa).

## 9. Kitaptan eklenen diğer bilgiler (`js/dadamo.js`, Türkçe özet)
Her kan grubu için profil, güçlü/zayıf yanlar, sağlık riskleri, kilo aldıran/verdiren besinler, porsiyon ve haftalık sıklık tablosu (Avrupa kökenli değerler esas, Afrika/Asya parantez içinde), takviyeler (hekim uyarısıyla) ve egzersiz programı; tüm gruplar için soru-cevap bölümünden 12 genel öneri. Yumurta O/B/AB listelerinde sınıflandırılmadığı için porsiyon tablosundaki sıklık not olarak verildi.
