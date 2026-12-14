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
- Kan grubu bölümlerindeki “Highly Beneficial / Neutral / Avoid” listeleri bir durum makinesiyle okundu: **598 kayıt, 1888 sınıflandırma** (kitapta 1889 madde var; portakal suyu AB grubunda hem nötr hem zararlı listesinde geçtiği için aynı kayda düşüyor; bkz. `araclar/dadamo_ic_celiskiler.txt`).
- Bulunan ve düzeltilen ayrıştırma hataları: iki satıra yayılan uzun besin adları listenin geri kalanını kesiyordu (37 kayıt + 30 kaydın eksik grupları kurtarıldı); editör notları ("[See lists…]") maddeleri birleştiriyordu.
- **Çapraz kontrol:** bağımsız bir kaynakla (ndhealthfacts.org) 374 ortak kayıttan 326'sı aynı; 48 farktan örneklenenler kitabın metninde tek tek doğrulandı — hepsinde kitap ayrıştırılan değeri veriyor (farklar baskı/kaynak farkı, ayrıştırma hatası değil).

## 7. Eşleştirme (`araclar/dadamo_eslesme.py`)
- Bizim 349 besin D'Adamo karşılığıyla elle eşleştirildi; her eşleştirme veri üretiminde anahtar varlık kontrolünden geçer.
- D'Adamo'da olup Bulut'ta olmayan **77 besin Türkçe, Türkiye'de kullanılan adlarla** eklendi (işkembe, böbrek, orfoz, fener balığı, kinoa, Horasan buğdayı, alabaş, eskarol, zahter, çemen, ekinezya…).
- Bilerek eklenmeyen 71 kayıt `araclar/dadamo_eklenmeyenler.txt` dosyasında: domuz ürünleri, alkollü içkiler, Türkiye'de bulunmayan marka/yabancı ürünler (Grape-Nuts, Ryvita, Jarlsberg…).
- Düzeltilen çeviri hataları: caraway = Karaman kimyonu (çörekotu değil), savory = zahter/sater, gentian = centiyan.

## 8. Bulut ↔ D'Adamo farkları
- Karşılaştırılabilen 349 besinin **257'si aynı**, **92'si** en az bir grupta farklı.
- **39 hücrede (35 besin) Bulut'un tablosu kendi metniyle çelişiyor ve metin D'Adamo ile aynı** (ilk sayımda 37/34 bulunmuştu; kelime sınırlı kesin eşleştirmeyle Muz [0] ve Ceviz [A] eklendi, bkz. §11) → muhtemel baskı/aktarım hatası; uygulamada 🖨️ notuyla gösterilir. Örnekler: Pırasa (0: tablo zararlı, metin+D'Adamo şifa), Kültür mantarı (A: tablo şifa, metin+D'Adamo zararlı), Barlam (AB: tablo zararlı, metin+D'Adamo şifa), Kuzu/Koyun/Tavşan (AB: tablo yenilebilir, metin+D'Adamo şifa).
- Kalan farklar iki yazarın görüş farkıdır (ör. Barbunya 0: Bulut metni ve tablosu zararlı, D'Adamo şifa).

## 9. Kitaptan eklenen diğer bilgiler (`js/dadamo.js`, Türkçe özet)
Her kan grubu için profil, güçlü/zayıf yanlar, sağlık riskleri, kilo aldıran/verdiren besinler, porsiyon ve haftalık sıklık tablosu (Avrupa kökenli değerler esas, Afrika/Asya parantez içinde), takviyeler (hekim uyarısıyla) ve egzersiz programı; tüm gruplar için soru-cevap bölümünden 12 genel öneri. Yumurta O/B/AB listelerinde sınıflandırılmadığı için porsiyon tablosundaki sıklık not olarak verildi.

## 10. Eksiksiz doğrulama (D'Adamo verisi)
- Kitaptan ayrıştırılan **1888 sınıflandırmanın tamamı** (598 besin × kan grupları) ayrıştırıcıdan bağımsız ikinci bir yöntemle (her besin satırından geriye doğru en yakın liste başlığı) kontrol edildi: **1888/1888 uyuştu, hata yok.** (İlk sürümde 600 kayıt / 1887 idi; bozuk anahtarlar düzeltilince 598 / 1888 oldu, değerler değişmedi.)

## 11. Bulut ↔ D'Adamo farklarının tam listesi (119 hücre)
Her farklı hücre için Bulut'un kendi metnindeki (6. bölüm) listelere bakıldı (kelime sınırlı eşleşme):
- **a — tablo hatası:** Bulut'un metni D'Adamo ile aynı → 39 hücre (35 besin); uygulamada 🖨️ notu.
- **b — bilinçli fark:** Bulut'un metni kendi tablosuyla aynı → 23 hücre.
- **c — Bulut metninde yok** → 39 hücre.
- **metin birden çok listede** (Bulut'un iç tutarsızlığı) → 18 hücre.
**Karar (kullanıcı, 14.12.2026): “D'Adamo referans al, burası doğru.”** Bu nedenle 119 hücrenin tamamında doğru kabul edilen değer D'Adamo'nunkidir; bu hücreler kesinleşmiştir. Bulut'un değeri detay ekranında yalnızca karşılaştırma olarak görünür.

| Besin | Grup | Bulut tablosu | D'Adamo | Değerlendirme |
|---|---|---|---|---|
| Bıldırcın eti | 0 | zararlı | yenilebilir | c · Bulut metninde yok |
| Bıldırcın eti | A | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Bıldırcın eti | AB | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Kaz eti | 0 | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Koyun eti | AB | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Kuzu eti | AB | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Ördek eti | A | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Tavşan eti | AB | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Alabalık (dere) | 0 | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Alabalık (dere) | A | yenilebilir | şifa | metin birden çok listede: şifa+yenilebilir |
| Alabalık (dere) | B | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Alabalık (dere) | AB | zararlı | şifa | metin birden çok listede: yenilebilir |
| Kalamar | 0 | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Deniz alası (deniz alabalığı) | B | zararlı | şifa | c · Bulut metninde yok |
| Deniz alası (deniz alabalığı) | AB | zararlı | şifa | c · Bulut metninde yok |
| Dil balığı | B | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Havyar | 0 | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Havyar | B | şifa | yenilebilir | c · Bulut metninde yok |
| Kum midyesi (deniz kulağı) | 0 | zararlı | yenilebilir | c · Bulut metninde yok |
| Levrek (deniz) | 0 | şifa | yenilebilir | c · Bulut metninde yok |
| Lüfer | 0 | yenilebilir | şifa | c · Bulut metninde yok |
| Barlam (berlam) | 0 | yenilebilir | şifa | c · Bulut metninde yok |
| Barlam (berlam) | AB | zararlı | şifa | a · tablo hatası (metin = D'Adamo) |
| Midye | B | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Sardalya | 0 | yenilebilir | şifa | c · Bulut metninde yok |
| Somon | 0 | yenilebilir | şifa | metin birden çok listede: zararlı |
| Somon | B | şifa | yenilebilir | metin birden çok listede: zararlı |
| Somon | AB | şifa | yenilebilir | metin birden çok listede: zararlı |
| Uskumru | 0 | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Ekşi krema / şanti (az yağlı) | A | yenilebilir | zararlı | c · Bulut metninde yok |
| Ekşi krema / şanti (az yağlı) | AB | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Yoğurt | AB | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Ananas | AB | şifa | yenilebilir | metin birden çok listede: zararlı |
| Böğürtlen / suyu | A | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Çilek / suyu | 0 | yenilebilir | zararlı | c · Bulut metninde yok |
| Greyfurt | AB | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Hurma | 0 | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Karpuz / suyu | B | şifa | yenilebilir | c · Bulut metninde yok |
| Karpuz / suyu | AB | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Kavun (kantalup) | A | yenilebilir | zararlı | metin birden çok listede: şifa+zararlı |
| Kiraz / Vişne | 0 | şifa | yenilebilir | metin birden çok listede: şifa+yenilebilir |
| Kivi | 0 | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Kivi | AB | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Kızılcık | A | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Limon / limon suyu | AB | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Mango / suyu | 0 | şifa | yenilebilir | metin birden çok listede: şifa+yenilebilir |
| Misket limonu | A | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Muz | 0 | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Muz | AB | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Portakal / suyu | AB | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Guava / suyu | 0 | şifa | yenilebilir | c · Bulut metninde yok |
| Yaban mersini | 0 | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Yaban mersini | A | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Balkabağı | AB | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Havuç | A | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Salatalık (hıyar) | 0 | zararlı | yenilebilir | metin birden çok listede: yenilebilir+zararlı |
| Salatalık suyu | 0 | zararlı | yenilebilir | c · Bulut metninde yok |
| Kapari | 0 | zararlı | yenilebilir | c · Bulut metninde yok |
| Kapari | A | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Kereviz / suyu | A | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Lahana (beyaz / kırmızı / Çin) | 0 | yenilebilir | zararlı | metin birden çok listede: şifa+zararlı |
| Lahana suyu | 0 | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Mantar (genel) | AB | zararlı | yenilebilir | c · Bulut metninde yok |
| Kültür mantarı | A | şifa | zararlı | a · tablo hatası (metin = D'Adamo) |
| Shiitake mantarı | A | zararlı | yenilebilir | c · Bulut metninde yok |
| Shiitake mantarı | AB | zararlı | yenilebilir | c · Bulut metninde yok |
| Marul | 0 | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Patlıcan | 0 | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Pırasa | 0 | zararlı | şifa | a · tablo hatası (metin = D'Adamo) |
| Rezene | A | şifa | yenilebilir | c · Bulut metninde yok |
| Sarımsak | 0 | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Turşu (tuzlu suda) | A | yenilebilir | zararlı | c · Bulut metninde yok |
| Zencefil | 0 | şifa | yenilebilir | metin birden çok listede: yenilebilir+şifa |
| Zencefil | B | şifa | yenilebilir | metin birden çok listede: yenilebilir+şifa |
| Arpa | 0 | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Arpa | B | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Esmer buğday | A | yenilebilir | zararlı | metin birden çok listede: şifa |
| Esmer buğday | AB | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Beyaz un ürünleri | A | yenilebilir | zararlı | c · Bulut metninde yok |
| Horoz ibiği tohumu (amarant) | AB | şifa | yenilebilir | c · Bulut metninde yok |
| İrmik ürünleri / makarna | A | yenilebilir | zararlı | c · Bulut metninde yok |
| Pirinç keki / unu | A | yenilebilir | şifa | c · Bulut metninde yok |
| Yulaf unu | 0 | yenilebilir | zararlı | a · tablo hatası (metin = D'Adamo) |
| Yulaf kepeği / yulaf ezmesi | A | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Bakla | A | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Bakla | AB | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Barbunya | 0 | zararlı | şifa | b · Bulut bilinçli farklı (metin = tablo) |
| Taze fasulye | A | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Soya fasulyesi | 0 | yenilebilir | zararlı | b · Bulut bilinçli farklı (metin = tablo) |
| Soya sütü | B | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Ayçiçeği çekirdeği | 0 | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Ceviz | A | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Kestane | 0 | zararlı | yenilebilir | metin birden çok listede: yenilebilir+zararlı |
| Susam yağı | A | yenilebilir | zararlı | c · Bulut metninde yok |
| Yerfıstığı yağı | B | yenilebilir | zararlı | c · Bulut metninde yok |
| Yerfıstığı yağı | AB | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Acı toz biber | 0 | yenilebilir | şifa | c · Bulut metninde yok |
| Acı toz biber | AB | yenilebilir | zararlı | c · Bulut metninde yok |
| Hardal tozu | A | şifa | yenilebilir | c · Bulut metninde yok |
| Meyan kökü | AB | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Tarçın | 0 | yenilebilir | zararlı | c · Bulut metninde yok |
| Vanilya | 0 | yenilebilir | zararlı | c · Bulut metninde yok |
| Yeşil çay | 0 | şifa | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Kahve | AB | zararlı | şifa | c · Bulut metninde yok |
| Hardal (sirkeli, unlu) | 0 | zararlı | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Hardal (sirkeli, unlu) | A | zararlı | yenilebilir | metin birden çok listede: yenilebilir+şifa |
| Hardal (sirkeli, unlu) | AB | zararlı | yenilebilir | metin birden çok listede: şifa |
| Mayonez (hazır) | 0 | yenilebilir | zararlı | c · Bulut metninde yok |
| Elma sirkesi | 0 | yenilebilir | zararlı | c · Bulut metninde yok |
| Elma sirkesi | AB | zararlı | yenilebilir | c · Bulut metninde yok |
| Soya sosu | B | zararlı | yenilebilir | a · tablo hatası (metin = D'Adamo) |
| Miso (tofu türü) | B | zararlı | yenilebilir | c · Bulut metninde yok |
| Arpa maltı | A | yenilebilir | şifa | a · tablo hatası (metin = D'Adamo) |
| Mısır şurubu | 0 | zararlı | yenilebilir | c · Bulut metninde yok |
| Mısır şurubu | A | zararlı | yenilebilir | c · Bulut metninde yok |
| Maydanoz | A | şifa | yenilebilir | metin birden çok listede: şifa+yenilebilir |
| Adaçayı çayı | AB | şifa | yenilebilir | c · Bulut metninde yok |
| Çilek yaprağı çayı | AB | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |
| Demirhindi | 0 | şifa | yenilebilir | b · Bulut bilinçli farklı (metin = tablo) |

## 12. Kitabın okunan ama bilerek eklenmeyen kısımları
- **1. kısım (s. 10–44, teori):** kan gruplarının kökeni, antijen/antikor, lektinler. Uygulamaya yalnızca kısa bir özet (Hakkında) eklendi.
- **3. kısım (s. 185–241, tıbbi):** reçetesiz ilaçların bitkisel alternatifleri, aşı ve antibiyotik hassasiyetleri, ameliyat öncesi vitamin protokolü, hastalıklar ve kanser. Güncel tıbbi kılavuzlarla çelişen ve zarar verebilecek öneriler içerdiği için (ör. gebelerde grip aşısından kaçınma, ameliyat öncesi 30.000 IU A vitamini, penisilinden kaçınma) **uygulamaya alınmadı.**
- **Örnek menüler ve tarifler:** kitaba özgü telifli içerik olduğu için alınmadı.
- **Kişilik bölümleri:** kitabın kendisi bilimsel olmadığını belirttiği için alınmadı.

## 13. Okumanın tamamlanması
- **D'Adamo, 3. kısım (s. 185–241) baştan sona okundu.** Beslenmeyle ilgili iddialar her grubun D'Adamo bölümüne “Hastalık bölümünden beslenme notları” olarak eklendi (kitabın iddiası olduğu ve tedavi yerine geçmediği belirtilerek). Sayfa atıfları metinde tek tek doğrulandı (Tip 2 diyabet atfı s. 210 → s. 212 olarak düzeltildi). İlaç, aşı, antibiyotik ve ameliyat önerileri alınmadı (bkz. §12).
- **Bulut, 6. bölüm dışındaki bölümler kan grubu geçen her cümle için tarandı** (PDF s. 1–239). 6. bölümde olmayan bilgiler (0'da peynir sıklığı, B'de haftalık dana eti, A/AB'de tereyağı yerine sade yağ, AB'de dana eti, 0/B'de sıvı yağlar vb.) “Kitabın diğer bölümlerinden … grubu notları” olarak sayfa atıflarıyla eklendi. Anne ile bebeğin kan grubu farklıysa anne sütünün ağır geleceği iddiası (s. 220) emzirmeden caydırabileceği ve tıbbi dayanağı olmadığı için alınmadı.

## 14. Bulunan teknik hata: güncellemede eski dosya
Service Worker kurulurken dosyalar tarayıcının HTTP önbelleğinden alınıyordu; yeni sürüm kurulsa bile eski veri kaydedilebiliyordu (testte yakalandı). `sw.js` kurulumu artık her dosyayı `cache: "reload"` ile sunucudan taze alıyor.

## 15. Sınırlar (açıkça)
- Gerçek iPhone'da test kullanıcı tarafından yapılmalıdır; geliştirme sırasında yalnızca 390 px genişlikte (iPhone CSS genişliği) tarayıcı çerçevesinde test edildi.
- Yapılan doğrulamalar (iki bağımsız ayrıştırma yöntemi, hücre hücre fark sınıflandırması, sayfa atıflarının tek tek kontrolü) bilinen tüm hataları yakalamıştır; ancak hiçbir doğrulama sıfır hatayı kanıtlayamaz. Hata bulunursa `araclar/` altındaki betiklerle veri yeniden üretilebilir.

## 16. Aynı besinin farklı D'Adamo kayıtları
Bir besin birden fazla D'Adamo kaydına bağlıysa (ör. elma + elma suyu, karaturp sebze + baharat) uygulama her grup için ilk kaydın değerini gösterir. Bu kayıtların aynı grupta farklı sınıf verdiği 12 besin bulundu (Elma, Papaya, Portakal, Karaturp, Kereviz, Pirinç, Maydanoz, Yeşil çay, Sirke, İrmik, Tapyoka, Durum buğdayı); her birine sayfa atıflı D'Adamo notu eklendi. `veri_olustur.py` artık notsuz bir çelişki bulursa durur, böylece bu bilgi bir daha sessizce kaybolamaz.
