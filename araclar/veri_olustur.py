# -*- coding: utf-8 -*-
"""
tablo_ham.json (tablo_oku.py çıktısı) -> ../js/besinler.js

Ham tablodaki her satırın sıra numarasına (indeks) temiz bir Türkçe isim verir,
birleşik satırları ayırır, kopyaları atar, eksik satırları ekler ve kategorize eder.

Renk kodları:  G = Şifa (yeşil)  Y = Yenilebilir (sarı)  R = Zararlı (kırmızı)
Kan grubu sırası her yerde: 0, A, B, AB

Kullanım:  python -I veri_olustur.py
"""
import json, os, re, sys
from pathlib import Path

BURASI = os.path.dirname(os.path.abspath(__file__))
HAM = json.loads(Path(BURASI, "tablo_ham.json").read_text(encoding="utf-8"))

# ---------------------------------------------------------------------------
# 1) İndeks -> isim.  None = satırı at (başlık / yarım kopya).
#    Liste = birleşik satır; aynı renklerle birden fazla besine bölünür.
# ---------------------------------------------------------------------------
ADLAR = {
    0: None, 1: None,  # renk açıklaması (lejant) satırları
    # --- Et, kümes ve av hayvanları ---
    2: "Bıldırcın eti", 3: "Dana eti", 4: "Dana karaciğeri (ciğer)", 5: "Deve kuşu eti",
    6: "Geyik eti", 7: "Hindi eti", 8: "Kaz eti", 9: "Keçi eti", 10: "Keklik eti",
    11: "Koyun eti", 12: "Kuzu eti", 13: "Manda eti", 14: "Orman tavuğu",
    15: "Ördek eti", 16: "Sığır eti", 17: "Sülün eti", 18: "Tavşan eti", 19: "Tavuk eti",
    20: ["Uykuluk (timüs bezi)", "Yürek (sığır)"],
    # --- Balık ve deniz ürünleri ---
    21: "Ahtapot", 22: "Alabalık (dere)", 23: "Kalamar", 24: "Palamut / Torik / Ton balığı",
    25: "Deniz alası (deniz alabalığı)", 26: "Dil balığı", 27: "Gri dil balığı", 28: "Hamsi",
    29: "Havyar", 30: "İskorpit", 31: ["Istakoz", "İstiridye"], 32: "Kalkan (pisi türü)",
    33: "Karides", 34: "Kılıç balığı", 35: "Köpek balığı", 36: "Kum midyesi (deniz kulağı)",
    37: "Levrek", 38: "Levrek (ak)", 39: "Levrek (çizgili)", 40: "Levrek (deniz)",
    41: "Levrek (gümüş)", 42: "Levrek (sarı)", 43: "Lüfer", 44: "Mercan",
    45: "Mersin (beluga)", 46: "Mersin balığı", 47: "Barlam (berlam)", 48: "Mezgit",
    49: "Midye (akivades / clam)", 50: "Midye", 51: "Morina", 52: "Ringa", 53: "Sardalya",
    54: "Sazan", 55: "Somon", 56: "Somon havyarı", 57: "Sudak (tatlı su)",
    58: "Deniz tarağı", 59: "Tekir", 60: "Tirsi", 61: "Turna balığı", 62: "Uskumru",
    63: "Yayın balığı", 64: "Yengeç", 65: "Yılan balığı",
    # --- Süt ürünleri ve yumurta ---
    66: "Beyaz peynir (feta)", 67: "Kamamber peyniri", 68: "Çedar peyniri",
    69: "Dondurma (hazır)", 70: "Edam peyniri", 71: "Emmental peyniri", 72: "Gouda peyniri",
    73: "Gravyer peyniri", 74: "Kaymak", 75: "Keçi peyniri", 76: "Kefir",
    77: "Kesik süt suyu (peynir altı suyu)", 78: "Köy beyaz peyniri", 79: "Krem peynir",
    80: "Mozzarella ve dil peyniri", 81: "Parmesan peyniri", 82: "Rokfor ve küflü peynirler",
    83: "Sade yağ", 84: "Süt (inek, tam yağlı)", 85: "Süt (inek, yağsız)",
    86: "Lor / süzme peynir", 87: "Ekşi krema / şanti (az yağlı)", 88: "Tereyağı",
    89: "Amerikan peyniri (turuncu)", 90: "Yoğurt", 91: "Yumurta akı", 92: None,
    93: "Ördek yumurtası", 94: "Tavuk yumurtası", 95: "Bıldırcın yumurtası",
    96: "Kaz yumurtası", 97: "Yumurta sarısı", 98: None,
    # --- Meyveler ve meyve suları ---
    99: "Ahududu / suyu", 100: "Ananas", 101: "Ananas suyu", 102: "Armut / suyu",
    103: "Avokado", 104: "Ayva / suyu", 105: "Loganberi (bir tür böğürtlen)",
    106: "Böğürtlen / suyu", 107: "Çilek / suyu", 108: "Dut", 109: "Elma / suyu",
    110: "Erik / suyu", 111: "Greyfurt", 112: "Greyfurt suyu",
    113: ["Hindistan cevizi", "Hindistan cevizi sütü"], 114: "Hurma",
    115: "İncir (taze / kuru)", 116: "Kaktüs meyvesi (Hint inciri)", 117: "Karpuz / suyu",
    118: "Kavun (kantalup)", 119: "Kavun (Kırkağaç)", 120: "Kavun (bal damlası)",
    121: "Kavun (yerli)", 122: "Kayısı / suyu", 123: "Kiraz / Vişne", 124: "Kivi",
    125: "Kızılcık", 126: "Kızılcık suyu", 127: "Kuru erik / suyu", 128: "Kuru üzüm",
    129: "Kuşüzümü", 130: "Limon / limon suyu", 131: "Limonlu su", 132: "Mandalina / suyu",
    133: "Mango / suyu", 134: "Misket limonu", 135: "Muz", 136: "Nar / suyu",
    137: "Papaya / suyu", 138: "Portakal / suyu", 139: "Şeftali", 140: "Guava / suyu",
    141: "Nektarin / suyu", 142: None, 143: "Üzüm", 144: "Vişne / kiraz suyu",
    145: "Yaban mersini", 146: "Yıldız meyvesi (karambola)", 147: None,
    # --- Sebzeler ve sebze suları ---
    148: "Acur / kudret narı", 149: "Balkabağı", 150: "Bambu filizi", 151: "Bamya",
    152: "Bezelye (taze)", 153: "Kırmızı biber (kapya)", 154: "Yeşil biber (sivri / çarliston)",
    155: "Brokoli", 156: "Brüksel lahanası", 157: ["Kelp (deniz yosunu)", "Deniz yosunu"],
    158: "Domates / suyu", 159: "Enginar ve yer elması", 160: "Hardal otu (yaprağı)",
    161: "Havuç", 162: "Yabani havuç", 163: "Havuç suyu", 164: "Salatalık (hıyar)",
    165: "Salatalık suyu", 166: "Ispanak / suyu", 167: "Kabak (yazlık / kışlık)",
    168: "Kapari", 169: "Sakız kabağı (kara kabak)",
    170: ["Kara lahana", "Kıvırcık kara lahana (kale)"], 171: "Karahindiba",
    172: "Karaturp (bayır turpu)", 173: "Karnabahar", 174: "Kereviz / suyu",
    175: "Acı biber (çili)", 176: "Kıvırcık marul", 177: "Kuşkonmaz",
    178: "Lahana (beyaz / kırmızı / Çin)", 179: "Lahana suyu", 180: "Mantar (genel)",
    181: "Kayın mantarı (istiridye mantarı)", 182: "Kültür mantarı", 183: "Shiitake mantarı",
    184: "Marul", 185: "Pancar", 186: "Pancar yaprağı", 187: "Patates", 188: None,
    189: "Tatlı patates", 190: "Yam", 191: "Patlıcan", 192: "Pazı", 193: "Pırasa",
    194: "Radika", 195: "Ravent", 196: "Rezene", 197: "Roka", 198: "Sarısabır (aloe)",
    199: "Sarımsak", 200: "Soğan", 201: "Su teresi", 202: "Şalgam",
    203: "Kırmızı turp", 204: "Turp", 205: "Turpotu (turp filizi)", 206: "Turşu (sirkeli)",
    207: "Turşu (tuzlu suda)", 208: "Zencefil", 209: "Siyah zeytin (kimyasalla karartılmış)",
    210: "Yeşil zeytin",
    # --- Tahıllar ve unlu ürünler ---
    211: "Akdarı / kumdarı", 212: "Kavılca (Alman buğdayı) ürünleri",
    213: "Kavılca (Alman buğdayı)", 214: "Arpa", 215: "Beyaz buğday",
    216: "Esmer buğday", 217: "Beyaz un ürünleri", 218: "Buğday kepeği",
    219: "Tam buğday / kepekli ürünler", 220: "Bulgur / kuskus", 221: "Karabuğday",
    222: "Karabuğday makarnası", 223: "Çavdar (unu)", 224: "Enginar unu / makarnası",
    225: "Horoz ibiği tohumu (amarant)", 226: "İrmik ürünleri / makarna",
    227: "Çimlendirilmiş çavdar ekmeği (Esene)", 228: "Çimlendirilmiş buğday ekmeği (Hezekiel)",
    229: "Mısır", 230: "Glütensiz ekmek", 231: "Patlamış mısır", 232: "Pirinç lapası",
    233: "Patlamış pirinç", 234: "Yabani pirinç", 235: "Pirinç keki / unu",
    236: "Pirinç kepeği", 237: "Pirinç sütü", 238: "Pirinç (beyaz / esmer / basmati) ve ekmeği",
    239: "Saf çavdar ekmeği", 240: "Soya unu / ekmeği", 241: "Buğday unu (glüten unu)",
    242: "Yulaf unu", 243: "Yulaf kepeği / yulaf ezmesi",
    # --- Baklagiller ---
    244: "Bakla", 245: "Barbunya", 246: "Börülce", 247: "Taze fasulye",
    248: "Beyaz fasulye", 249: "Demirhindi fasulyesi", 250: "Kuru fasulye",
    251: "Kırmızı mercimek", 252: "Sarı mercimek", 253: "Yeşil mercimek", 254: "Nohut",
    255: "Soya fasulyesi", 256: "Tempeh (fermente soya)", 257: "Soya ezmesi (flakes)",
    258: "Soya granülü", 259: "Tofu (soya keki)", 260: "Soya peyniri", 261: "Soya sütü",
    # --- Kuruyemiş ve tohumlar ---
    262: ["Kaju", "Antep fıstığı"], 263: "Ayçiçeği çekirdeği",
    264: ["Badem peyniri", "Badem sütü", "Badem"], 265: "Ceviz", 266: "Kara ceviz",
    267: "Amerikan cevizi (hickory)", 268: "Çam fıstığı", 269: "Fındık",
    270: "Haşhaş tohumu", 271: "Kabak çekirdeği", 272: "Kestane", 273: "Keten tohumu",
    274: "Susam", 275: "Tahin", 276: "Yerfıstığı / fıstık ezmesi",
    # --- Yağlar ---
    277: ["Avokado yağı", "Ayçiçeği yağı"], 278: "Badem yağı",
    279: "Balık yağı (morina karaciğer yağı)", 280: "Ceviz yağı", 281: "Hindistan cevizi yağı",
    282: "Keten tohumu yağı", 283: "Kanola (kolza) yağı", 284: "Mısırözü yağı",
    285: "Pamuk yağı", 286: "Soya yağı", 287: "Susam yağı", 288: "Yerfıstığı yağı",
    289: "Zeytinyağı",
    # --- Baharatlar ---
    290: "Adaçayı (baharat)", 291: "Akasya (Arap zamkı)", 292: "Anason", 293: "Bergamot",
    294: "Karabiber / beyaz biber (toz)", 295: "Acı toz biber", 296: "Biberiye", 297: "Köri",
    298: "Çikolata", 299: "Defne yaprağı", 300: "Dereotu", 301: "Fesleğen",
    302: "Frenk soğanı", 303: "Hardal tozu", 304: "Muskat (Hindistan cevizi baharatı)",
    305: "Karanfil", 306: "Keçiboynuzu", 307: "Kekik (dağ kekiği / oregano)",
    308: "Kekik (thyme)", 309: "Kimyon", 310: "Tatlı toz kırmızı biber (paprika)",
    311: "Pul biber / tane karabiber", 312: "Kişniş", 313: "Mercanköşk", 314: "Meyan kökü",
    315: "Mısır nişastası", 316: "Nane", 317: "Frenk nanesi", 318: "Safran", 319: "Tarçın",
    320: "Tarhun", 321: "Vanilya",
    # --- İçecekler ---
    322: "Siyah çay", 323: "Yeşil çay", 324: "Kahve", 325: "Alkollü içkiler (distile)",
    326: "Gazoz / kola", 327: "Sade soda (maden suyu)", 328: "Tuzlu soda",
    # --- Çeşniler ve soslar ---
    329: ["Deniz tuzu", "Elma pektini"], 330: "Hardal (sirkeli, unlu)",
    331: "Hardal (sirkeli, unsuz)", 332: "Hardal (sirkesiz, unlu)",
    333: "Hardal (sirkesiz, unsuz)", 334: None, 335: "Jöle / jelatin", 336: "Ketçap",
    337: "Bira mayası", 338: None, 339: "Ekmek mayası", 340: "Mayonez (hazır)",
    341: "MSG (monosodyum glutamat)", 342: "Reçel (uygun meyvelerden)", 343: None,
    344: "Salata sosu (uygun malzemeli)", 345: "Sirke (beyaz / kırmızı / balzamik)",
    346: "Elma sirkesi", 347: "Soya sosu", 348: "Tamari (buğdaysız soya sosu)",
    349: "Miso (tofu türü)", 350: "Turşu (çeşni)",
    # --- Tatlandırıcılar ---
    351: "Akçaağaç şurubu", 352: "Arpa maltı", 353: "Badem özü", 354: "Bal",
    355: "Mısır şurubu", 356: "Pirinç şurubu", 357: "Şeker (beyaz / esmer)", 358: "Stevya (şeker bitkisi)",
    359: "Dekstroz", 360: "Fruktoz", 361: "İnvert şeker", 362: "Maltodekstrin",
    363: "Sukanat (ham şeker kamışı)", 364: "Aspartam",
}

# 2) Kategoriler: (ilk indeks, son indeks, kimlik, görünen ad, emoji)
KATEGORILER = [
    (2, 20, "et", "Et ve kümes hayvanları", "🥩"),
    (21, 65, "balik", "Balık ve deniz ürünleri", "🐟"),
    (66, 98, "sut", "Süt ürünleri ve yumurta", "🧀"),
    (99, 147, "meyve", "Meyveler ve meyve suları", "🍎"),
    (148, 210, "sebze", "Sebzeler", "🥦"),
    (211, 243, "tahil", "Tahıllar ve unlu ürünler", "🌾"),
    (244, 261, "bakliyat", "Baklagiller", "🫘"),
    (262, 276, "kuruyemis", "Kuruyemiş ve tohumlar", "🥜"),
    (277, 289, "yag", "Yağlar", "🫒"),
    (290, 321, "baharat", "Baharatlar", "🌿"),
    (322, 328, "icecek", "İçecekler", "☕"),
    (329, 350, "sos", "Çeşniler ve soslar", "🧂"),
    (351, 364, "tatli", "Tatlandırıcılar", "🍯"),
]

# 3) Görüntü işlemenin kaçırdığı, sayfa resminden gözle doğrulanan satırlar
EKSIKLER = [
    # (kategori, isim, 0, A, B, AB)
    ("sut", "Keçi sütü", "R", "Y", "G", "G"),        # PDF s.318, satır 19
    ("baharat", "Maydanoz", "G", "G", "G", "G"),     # PDF s.328, satır 24
]

# 4) Tabloda olmayan, kitabın METNİNDEN (6. bölüm) alınan besinler.
#    None = kitap o grup için bir şey söylemiyor.
METIN = [
    ("et", "Karışık etler (salam, sucuk, sosis, hazır kıyma)", "R", "R", "R", "R"),
    ("sut", "Yayık ayranı", "R", "R", "Y", "R"),
    ("sut", "Kaşar peyniri (yağlı, eski / yeni)", None, "R", None, None),   # A süt/zararlı (s. 265)
    ("sut", "Hellim peyniri", None, "Y", None, None),                         # A süt/yenilebilir (s. 265)
    ("tatli", "Pekmez (melas)", None, None, "Y", "Y"),
    ("meyve", "Trabzon hurması (cennet meyvesi)", "Y", "Y", "R", "R"),  # 0 ve A yenilebilir; B ve AB zararlı (s. 254, 270, 284, 295)                        # B ve AB baharat/yenilebilir: "Melas"
    # Bitki çayları: her grubun "Çaylar" listesinden
    ("cay", "Adaçayı çayı", "Y", None, "G", "G"),
    ("cay", "Ahududu yaprağı çayı", "Y", "Y", "G", "Y"),
    ("cay", "Akdiken çayı", None, "G", "Y", "G"),
    ("cay", "Arnavut biberi", "G", "R", None, "Y"),
    ("cay", "Binbirdelik otu (sarı kantaron)", None, "G", None, None),
    ("cay", "Civanperçemi", "Y", "Y", "Y", "Y"),
    ("cay", "Çilek yaprağı çayı", None, None, "Y", "G"),
    ("cay", "Çobançantası", None, "Y", "R", None),
    ("cay", "Demirhindi", "G", None, None, None),
    ("cay", "Dulavratotu", "R", "G", "Y", "G"),
    ("cay", "Ginseng", "Y", "G", "G", "G"),
    ("cay", "Huş ağacı çayı", None, "Y", "Y", None),
    ("cay", "Ihlamur", "G", "Y", "R", "R"),
    ("cay", "Karahindiba çayı", "G", "Y", None, "Y"),
    ("cay", "Kediotu", "Y", "G", None, None),
    ("cay", "Kedinanesi", None, None, "Y", None),
    ("cay", "Kekik çayı", None, "Y", "Y", "Y"),
    ("cay", "Kızılyonca", None, None, "R", "R"),
    ("cay", "Kuşburnu", "G", "G", "G", "G"),
    ("cay", "Meyan kökü çayı", "Y", "Y", "G", "G"),
    ("cay", "Mine çiçeği", None, None, "Y", "Y"),
    ("cay", "Mısır püskülü", "R", "R", "R", "R"),
    ("cay", "Mürver", None, "Y", "Y", "Y"),
    ("cay", "Nane çayı", "G", "Y", "G", "Y"),
    ("cay", "Öksürük otu", None, "Y", "R", "R"),
    ("cay", "Papatya", "Y", "G", "Y", None),
    ("cay", "Sarısabır çayı", None, "G", "R", "R"),
    ("cay", "Sığırkuyruğu", None, None, "R", "R"),
    ("cay", "Sinameki", "R", "Y", "R", "R"),
    ("cay", "Şerbetçiotu", "G", "Y", "R", None),
    ("cay", "Zencefil çayı", "G", "G", "G", "G"),
    ("cay", "Maydanoz çayı", None, "Y", "G", None),            # A çay/yenilebilir, B çay/şifa
]
KATEGORI_EK = {"cay": ("Bitki çayları", "🍵")}

# 5) Eş anlamlı / gündelik adlar: aramada bu adlar yazılınca ilgili besin bulunur.
#    Yalnızca (a) kitabın kendisinin kurduğu eşleşmeler ya da (b) aynı yiyeceğin
#    başka adı olan açık eş anlamlılar. Yeni bir sınıflandırma UYDURULMAZ.
ESANLAM = {
    "Nohut": ["leblebi", "kavrulmuş nohut"],                 # kitap s.247: "Leblebi bakliyat kısmına girer"
    "Yoğurt": ["ayran", "cacık", "ev yoğurdu"],               # kitap ayranı/cacığı yoğurtla birlikte anar
    "Karışık etler (salam, sucuk, sosis, hazır kıyma)": ["jambon", "kıyma", "sucuk", "salam", "sosis"],
    "Pirinç (beyaz / esmer / basmati) ve ekmeği": ["pilav", "pirinç pilavı", "pirinç ekmeği", "basmati"],
    "Beyaz un ürünleri": ["beyaz ekmek", "francala", "pide", "somun", "simit", "yufka", "lavaş", "poğaça", "börek"],
    "Tam buğday / kepekli ürünler": ["kepekli ekmek", "tam buğday ekmeği", "tam buğday unu"],
    "İrmik ürünleri / makarna": ["spagetti", "erişte", "şehriye"],
    "Tavuk eti": ["piliç", "tavuk göğsü", "tavuk but"],
    "Taze fasulye": ["yeşil fasulye", "çalı fasulyesi"],
    "Yeşil biber (sivri / çarliston)": ["dolmalık biber", "sivri biber"],
    "Pancar": ["kırmızı pancar"],
    "Ayçiçeği çekirdeği": ["çekirdek", "ayçekirdeği", "ay çekirdeği"],
    "Siyah çay": ["çay", "demli çay"],
    "Kahve": ["türk kahvesi", "filtre kahve"],
    "Gazoz / kola": ["gazlı içecek", "meşrubat", "kola"],
    "Şeker (beyaz / esmer)": ["toz şeker", "kesme şeker"],
    "Kayısı / suyu": ["kuru kayısı", "zerdali"],
    "Üzüm": ["kara üzüm", "siyah üzüm", "yeşil üzüm"],
    "Kırmızı mercimek": ["mercimek çorbası"],
    "Dana karaciğeri (ciğer)": ["karaciğer", "arnavut ciğeri"],
    "Kıvırcık marul": ["kıvırcık"],
    "Lor / süzme peynir": ["lor peyniri", "çökelek"],
    "Sakız kabağı (kara kabak)": ["kabak yemeği"],
    "Zeytinyağı": ["sızma zeytinyağı"],
    "Sade soda (maden suyu)": ["maden suyu", "soda"],
    "Hurma": ["medine hurması", "acve", "ajve", "kudüs hurması", "kuru hurma"],  # tablo: "Date (all)" = tüm hurmalar
}

# 6) Kullanıcıya gösterilecek açıklama notları (kitaptaki etiket belirsizse vb.)
NOTLAR = {
    "Nohut": "Kitap (s. 247): “Leblebi bakliyat kısmına girer.” Leblebi için nohut değerlendirmesi geçerlidir.",
    "Pirinç lapası": "Kitabın tablosunda bu satırda yalnızca “Pirinç” yazıyor; İngilizce karşılığı “Cream of rice” (pirinç lapası/kreması).",
    "Patlamış pirinç": "Kitabın tablosunda bu satırda yalnızca “Pirinç” yazıyor; İngilizce karşılığı “Puffed rice” (patlamış pirinç).",
    "Pirinç (beyaz / esmer / basmati) ve ekmeği": "Kitabın tablosunda “Pirinç ekmeği” yazıyor; İngilizce karşılığı pirinç (beyaz/esmer/basmati) ve pirinç ekmeği. Kitap metni B ve AB için pirinci şifa sayar.",
    "Kırmızı turp": "Kitabın tablosunda “Turp / Kırmızı”; İngilizce karşılığı “Daikon”.",
    "Midye (akivades / clam)": "Kitabın tablosunda iki ayrı “Midye” satırı var; bu satırın İngilizce karşılığı “Clam” (akivades).",
    "Kaymak": "Kitabın tablosunda “Kaymak”; İngilizce karşılığı “Buttermilk” (yayık altı).",
    "Yoğurt": "Ayran ve cacık yoğurttan yapıldığı için yoğurt değerlendirmesi esas alınabilir. Kitap: bakliyat ve et ile birlikte yoğurt/ayran yenmemeli.",
    "Hurma": "Tablodaki satır tüm hurma çeşitlerini kapsar (İngilizcesi “Date (all)”); Medine hurması (acve) da buna girer. Kitap: bağırsak florasını en hızlı düzelten besinlerin başında hurma ve sarımsak gelir, hurma yıkanmadan yenmeli (s. 123–124); 0 grubu için hurma sıkıntılıdır (s. 253); B grubunun hurmalara, özellikle yapay olan Kudüs hurmasına tepkisi vardır (s. 284).",
    "Kuru fasulye": "Kitap A grubu için dermason türünü zararlı, normal Anadolu kuru fasulyesini yenilebilir sayar (s. 267).",
}


# 7) Bulut'un renkli tablosunun KENDİ METNİYLE çeliştiği ve metnin D'Adamo ile aynı olduğu hücreler
#    (muhtemel baskı/aktarım hatası). Uygulama D'Adamo'yu referans aldığı için bu hücrelerde D'Adamo
#    değeri gösterilir; Bulut tablosunun değeri karşılaştırmada bu notla birlikte görünür.
TABLO_CELISKI = {
    "Bıldırcın eti": ["A", "AB"],
    "Kaz eti": ["0"],
    "Koyun eti": ["AB"],
    "Kuzu eti": ["AB"],
    "Ördek eti": ["A"],
    "Tavşan eti": ["AB"],
    "Alabalık (dere)": ["0", "B"],
    "Kalamar": ["0"],
    "Havyar": ["0"],
    "Barlam (berlam)": ["AB"],
    "Uskumru": ["0"],
    "Hurma": ["0"],
    "Karpuz / suyu": ["AB"],
    "Misket limonu": ["A"],
    "Muz": ["0", "AB"],
    "Yaban mersini": ["0"],
    "Balkabağı": ["AB"],
    "Kereviz / suyu": ["A"],
    "Lahana suyu": ["0"],
    "Kültür mantarı": ["A"],
    "Marul": ["0"],
    "Patlıcan": ["0"],
    "Pırasa": ["0"],
    "Sarımsak": ["0"],
    "Arpa": ["0", "B"],
    "Yulaf unu": ["0"],
    "Yulaf kepeği / yulaf ezmesi": ["A"],
    "Bakla": ["A"],
    "Soya sütü": ["B"],
    "Ceviz": ["A"],
    "Yerfıstığı yağı": ["AB"],
    "Meyan kökü": ["AB"],
    "Yeşil çay": ["0"],
    "Soya sosu": ["B"],
    "Arpa maltı": ["A"],
}

# 8) Tablonun İngilizce sütunundaki OCR bozukluklarının elle düzeltilmiş halleri (detay ekranında ve aramada görünür)
EN_DUZELT = {
    "Koyun eti": "Mutton",
    "Uykuluk (timüs bezi)": "Sweetbreads",
    "Yürek (sığır)": "Heart (Beef)",
    "Istakoz": "Lobster",
    "İstiridye": "Oyster",
    "Mezgit": "Whiting",
    "Midye": "Mussels",
    "Sazan": "Carp",
    "Somon havyarı": "Salmon Roe",
    "Tekir": "Mullet",
    "Yılan balığı": "Eel / Japanese Eel",
    "Kamamber peyniri": "Camembert Cheese",
    "Çedar peyniri": "Cheddar Cheese",
    "Kesik süt suyu (peynir altı suyu)": "Whey",
    "Süt (inek, tam yağlı)": "Milk (Cow, Whole)",
    "Süt (inek, yağsız)": "Milk (Cow, Skim or 2%)",
    "Yoğurt": "Yogurt",
    "Yumurta akı": "Egg White (Chicken)",
    "Ördek yumurtası": "Duck Egg",
    "Tavuk yumurtası": "Egg (Chicken)",
    "Bıldırcın yumurtası": "Quail Egg",
    "Yumurta sarısı": "Egg Yolk (Chicken)",
    "Böğürtlen / suyu": "Blackberry / Blackberry Juice",
    "Erik / suyu": "Plum (Dark / Green / Red)",
    "Hindistan cevizi": "Coconut",
    "Hindistan cevizi sütü": "Coconut Milk",
    "Hurma": "Date (all)",
    "İncir (taze / kuru)": "Fig (Fresh / Dried)",
    "Kiraz / Vişne": "Cherry (all)",
    "Kuşüzümü": "Currants (Black / Red)",
    "Limonlu su": "Water & Lemon",
    "Mandalina / suyu": "Tangerine / Tangerine Juice",
    "Nektarin / suyu": "Nectarine / Nectarine Juice",
    "Üzüm": "Grape (all)",
    "Bambu filizi": "Bamboo Shoot",
    "Bezelye (taze)": "Pea (Green / Pod / Snow)",
    "Kırmızı biber (kapya)": "Pepper (Red / Cayenne)",
    "Yeşil biber (sivri / çarliston)": "Pepper (Green / Yellow / Jalapeño)",
    "Kelp (deniz yosunu)": "Kelp",
    "Deniz yosunu": "Seaweed",
    "Enginar ve yer elması": "Artichoke (Globe / Jerusalem)",
    "Hardal otu (yaprağı)": "Mustard Greens",
    "Salatalık suyu": "Cucumber Juice",
    "Ispanak / suyu": "Spinach / Spinach Juice",
    "Kabak (yazlık / kışlık)": "Squash (Summer / Winter)",
    "Kara lahana": "Collard Greens",
    "Kıvırcık kara lahana (kale)": "Kale",
    "Kayın mantarı (istiridye mantarı)": "Mushroom (Oyster)",
    "Kültür mantarı": "Mushroom (Domestic White / Button)",
    "Shiitake mantarı": "Mushroom (Shiitake)",
    "Patates": "Potato (White / Red / Blue / Yellow)",
    "Yam": "Yam",
    "Soğan": "Onion (Red / Spanish / Yellow / White / Green)",
    "Su teresi": "Watercress",
    "Kavılca (Alman buğdayı) ürünleri": "Spelt Flour / Products",
    "Beyaz buğday": "Wheat (Gluten Flour Products)",
    "Esmer buğday": "Wheat (Refined Unbleached)",
    "Beyaz un ürünleri": "Wheat (White Flour Products)",
    "Buğday kepeği": "Wheat (Bran)",
    "Tam buğday / kepekli ürünler": "Wheat (Whole Wheat Products)",
    "Karabuğday": "Buckwheat / Kasha",
    "İrmik ürünleri / makarna": "Wheat (Semolina Flour Products)",
    "Çimlendirilmiş çavdar ekmeği (Esene)": "Essene Bread (Manna Bread)",
    "Mısır": "Corn (all)",
    "Glütensiz ekmek": "Gluten-Free Bread",
    "Pirinç (beyaz / esmer / basmati) ve ekmeği": "Rice (White / Brown / Basmati) / Bread",
    "Buğday unu (glüten unu)": "Gluten Flour",
    "Yulaf unu": "Oat Flour",
    "Yulaf kepeği / yulaf ezmesi": "Oat Bran / Oatmeal",
    "Taze fasulye": "Green / Snap / String Bean",
    "Beyaz fasulye": "White Bean",
    "Kaju": "Cashew / Cashew Butter",
    "Antep fıstığı": "Pistachio",
    "Ayçiçeği çekirdeği": "Sunflower Seed / Sunflower Seed Butter",
    "Badem peyniri": "Almond Cheese",
    "Badem sütü": "Almond Milk",
    "Badem": "Almond / Almond Butter",
    "Kabak çekirdeği": "Pumpkin Seed / Pumpkin Seed Butter",
    "Tahin": "Sesame Butter / Tahini",
    "Yerfıstığı / fıstık ezmesi": "Peanut / Peanut Butter",
    "Avokado yağı": "Avocado Oil",
    "Ayçiçeği yağı": "Sunflower Oil",
    "Badem yağı": "Almond Oil",
    "Ceviz yağı": "Walnut Oil",
    "Susam yağı": "Sesame Oil",
    "Akasya (Arap zamkı)": "Acacia (Arabic Gum)",
    "Karabiber / beyaz biber (toz)": "Pepper (Black / White)",
    "Dereotu": "Dill",
    "Muskat (Hindistan cevizi baharatı)": "Nutmeg",
    "Pul biber / tane karabiber": "Pepper (Peppercorn / Red Flakes)",
    "Siyah çay": "Tea (Black, Regular / Decaf)",
    "Kahve": "Coffee (Regular / Decaf)",
    "Gazoz / kola": "Soda (Misc / Diet / Cola)",
    "Sade soda (maden suyu)": "Seltzer Water",
    "Deniz tuzu": "Sea Salt",
    "Elma pektini": "Apple Pectin",
    "Hardal (sirkeli, unsuz)": "Mustard (with vinegar, wheat-free)",
    "Hardal (sirkesiz, unlu)": "Mustard (with wheat, vinegar-free)",
    "Hardal (sirkesiz, unsuz)": "Mustard (wheat-free, vinegar-free)",
    "Bira mayası": "Yeast (Brewer's / Nutritional)",
    "Mayonez (hazır)": "Mayonnaise",
    "MSG (monosodyum glutamat)": "MSG",
    "Reçel (uygun meyvelerden)": "Jam / Jelly (from acceptable fruits)",
    "Salata sosu (uygun malzemeli)": "Salad Dressing (acceptable ingredients)",
    "Sirke (beyaz / kırmızı / balzamik)": "Vinegar (Balsamic / White / Red / Rice)",
    "Tamari (buğdaysız soya sosu)": "Tamari (wheat-free)",
    "Miso (tofu türü)": "Miso",
    "Akçaağaç şurubu": "Maple Syrup",
    "Arpa maltı": "Barley Malt",
    "Badem özü": "Almond Extract",
}

# 9) Yalnız D'Adamo kaynaklı besinlerin İngilizce adı: kitabın ham anahtarından okunur biçim.
#    "herring--pickled" -> "Herring (Pickled)"; kitaptaki yazım hataları elle düzeltilir.
EN_YENI = {"Minekop (croaker)": "Croaker"}

def en_guzel(ad, anahtar):
    if ad in EN_YENI:
        return EN_YENI[ad]
    metin = anahtar.split("|", 1)[1]
    if "--" in metin:
        bas, ek = metin.split("--", 1)
        metin = f"{bas} ({ek})"
    metin = metin[:1].upper() + metin[1:]                        # cümle düzeni: yalnız ilk harf
    return re.sub(r"\((\w)", lambda m: "(" + m.group(1).upper(), metin)   # ve parantez içinin ilk harfi

def main():
    sys.stdout.reconfigure(encoding="utf-8")   # -I kipinde PYTHONIOENCODING yok sayılır (Windows cp1254)
    sys.stderr.reconfigure(encoding="utf-8")   # hata mesajları da okunur olsun
    kat_ad = {k: (ad, emo) for (_, _, k, ad, emo) in KATEGORILER}
    kat_ad.update(KATEGORI_EK)

    def kategori(i):
        for (a, b, k, _, _) in KATEGORILER:
            if a <= i <= b:
                return k
        raise ValueError(i)

    besinler = []
    for i, satir in enumerate(HAM):
        ad = ADLAR.get(i, "EKSIK")
        if ad == "EKSIK":
            raise SystemExit(f"İndeks {i} için isim yok: {satir['ad']}")
        if ad is None:
            continue
        for tek in (ad if isinstance(ad, list) else [ad]):
            besinler.append({"ad": tek, "k": kategori(i), "en": satir["en"],
                             "g": [satir["0"], satir["A"], satir["B"], satir["AB"]],
                             "kaynak": "tablo"})
    for (k, ad, o, a, b, ab) in EKSIKLER:
        besinler.append({"ad": ad, "k": k, "en": "", "g": [o, a, b, ab], "kaynak": "tablo"})
    for (k, ad, o, a, b, ab) in METIN:
        besinler.append({"ad": ad, "k": k, "en": "", "g": [o, a, b, ab], "kaynak": "metin"})

    # İngilizce karşılıklardaki OCR hatalarını hafifçe temizle (VV -> W gibi)
    for b in besinler:
        b["en"] = b["en"].replace("VV", "W").replace("vv", "w").replace(" ^", "").strip()
    adlar_tum = {b["ad"] for b in besinler}
    for anahtar in EN_DUZELT:
        if anahtar not in adlar_tum:
            raise SystemExit(f"EN_DUZELT içindeki besin yok: {anahtar}")
    for b in besinler:
        if b["ad"] in EN_DUZELT:
            b["en"] = EN_DUZELT[b["ad"]]

    # Aynı isim iki kez geçmesin (veri hatasını erken yakala)
    gorulen = set()
    for b in besinler:
        anahtar = (b["k"], b["ad"])
        if anahtar in gorulen:
            raise SystemExit(f"Tekrarlanan besin: {anahtar}")
        gorulen.add(anahtar)

    # Harf kodlarını uygulamanın kullandığı kodlara çevir: s=şifa, y=yenilebilir, z=zararlı, null=bilgi yok
    kod = {"G": "s", "Y": "y", "R": "z", None: None}
    cikti = []
    for b in besinler:
        o = {"ad": b["ad"], "k": b["k"], "en": b["en"],
             "g": [kod[x] for x in b["g"]], "m": b["kaynak"] == "metin"}
        if b["ad"] in ESANLAM:
            o["es"] = ESANLAM[b["ad"]]
        if b["ad"] in NOTLAR:
            o["not"] = NOTLAR[b["ad"]]
        cikti.append(o)
    # Eş anlam / not anahtarları gerçekten var olan besinlere mi bağlı? (yazım hatasını yakala)
    adlar = {b["ad"] for b in besinler}
    for anahtar in list(ESANLAM) + list(NOTLAR):
        if anahtar not in adlar:
            raise SystemExit(f"Eş anlam/not anahtarı bulunamadı: {anahtar}")

    # ---------- D'Adamo ("Eat Right for Your Type") karşılaştırması ----------
    # d = [0, A, B, AB]: her grup için anahtarlar sırayla taranır, o grubu içeren ilk anahtar kazanır.
    sys.path.insert(0, BURASI)   # -I kipinde betiğin klasörü yolda değildir
    from dadamo_eslesme import ESLE, YENI, NOT_D
    siniflar = json.loads(Path(BURASI, "dadamo_siniflar.json").read_text(encoding="utf-8"))

    def dval(anahtarlar, kimin):
        for a in anahtarlar:
            if a not in siniflar:
                raise SystemExit(f"[{kimin}] D'Adamo anahtarı yok: {a}")
        return [next((siniflar[a][g] for a in anahtarlar if g in siniflar[a]), None)
                for g in ("0", "A", "B", "AB")]

    for anahtar in ESLE:
        if anahtar not in adlar:
            raise SystemExit(f"D'Adamo eşleştirmesindeki besin bizde yok: {anahtar}")
    for anahtar in TABLO_CELISKI:
        if anahtar not in adlar:
            raise SystemExit(f"Çelişki listesindeki besin yok: {anahtar}")
    for o in cikti:
        if o["ad"] in TABLO_CELISKI:
            o["bc"] = TABLO_CELISKI[o["ad"]]
        if o["ad"] in ESLE:
            o["d"] = dval(ESLE[o["ad"]], o["ad"])
    kullanilan = {a for v in ESLE.values() for a in v}
    for (k, ad, anahtarlar, es) in YENI:
        if ad in adlar:
            raise SystemExit(f"Yeni D'Adamo besini zaten var: {ad}")
        adlar.add(ad)
        o = {"ad": ad, "k": k, "en": en_guzel(ad, anahtarlar[0]), "g": [None] * 4, "m": False,
             "dk": True, "d": dval(anahtarlar, ad)}
        if es:
            o["es"] = es
        cikti.append(o)
        kullanilan.update(anahtarlar)
    # D'Adamo notları (yeni eklenen besinler dahil); her not gerçek bir besine bağlı olmalı
    for anahtar in NOT_D:
        if anahtar not in adlar:
            raise SystemExit(f"NOT_D içindeki besin bizde yok: {anahtar}")
    for o in cikti:
        if o["ad"] in NOT_D:
            o["nd"] = NOT_D[o["ad"]]

    # Güvenlik: bir besinin birden fazla D'Adamo kaydı aynı kan grubunda FARKLI sınıf veriyorsa
    # uygulama yalnız ilkini gösterir. Bu bilgi sessizce kaybolmasın: notu (NOT_D) yoksa dur.
    eslesmeler = dict(ESLE); eslesmeler.update({ad: a for (_, ad, a, _) in YENI})
    for ad, anahtarlar in eslesmeler.items():
        for g in ("0", "A", "B", "AB"):
            siniflar_g = {siniflar[a][g] for a in anahtarlar if g in siniflar[a]}
            if len(siniflar_g) > 1 and ad not in NOT_D:
                raise SystemExit(f"D'Adamo kayıtları çelişiyor ama not yok: {ad} [{g}] {sorted(siniflar_g)}")

    # Hiçbir besine bağlanmamış D'Adamo kayıtları (bilinçli olarak eklenmeyenler) raporlansın
    disarida = sorted(set(siniflar) - kullanilan)
    with open(os.path.join(BURASI, "dadamo_eklenmeyenler.txt"), "w", encoding="utf-8") as f:
        f.write("# D'Adamo listelerinde olup uygulamaya bağlanmayan kayıtlar (domuz, alkol, Türkiye'de bulunmayan ürünler vb.)\n")
        for a in disarida:
            f.write(a + "  " + "".join(siniflar[a].get(g, "-") for g in ("0", "A", "B", "AB")) + "\n")
    esli = sum(1 for o in cikti if "d" in o and not o.get("dk"))
    print(f"D'Adamo: {esli} besin eşleşti, {len(YENI)} yeni besin eklendi, {len(disarida)} kayıt bağlanmadı")

    sira = [k for (_, _, k, _, _) in KATEGORILER] + list(KATEGORI_EK)
    kat_liste = [{"id": k, "ad": kat_ad[k][0], "emoji": kat_ad[k][1]} for k in sira]

    hedef = os.path.join(BURASI, "..", "js", "besinler.js")
    os.makedirs(os.path.dirname(hedef), exist_ok=True)
    with open(hedef, "w", encoding="utf-8") as f:
        f.write("// OTOMATİK ÜRETİLDİ: araclar/veri_olustur.py — elle düzenlemeyin.\n")
        f.write("// g dizisi sırası: [0, A, B, AB]  |  s=şifa, y=yenilebilir, z=zararlı, null=kitapta bilgi yok\n")
        f.write("// es=eş anlamlı adlar (aramada kullanılır), not=açıklama notu, bc=Bulut tablosunun kendi metniyle çeliştiği gruplar\n")
        f.write("// m=true -> kaynak kitabın metni (6. bölüm); aksi halde kitabın sonundaki renkli tablo\n")
        f.write("// d=[0,A,B,AB] D'Adamo (Eat Right for Your Type) sınıfı, nd=D'Adamo notu, dk=true -> yalnız D'Adamo kaynaklı besin\n")
        f.write("const KATEGORILER = " + json.dumps(kat_liste, ensure_ascii=False) + ";\n")
        f.write("const BESINLER = [\n")
        for b in cikti:
            f.write("  " + json.dumps(b, ensure_ascii=False) + ",\n")
        f.write("];\n")
    print(f"{len(cikti)} besin yazıldı -> {os.path.normpath(hedef)}")
    say = {}
    for b in cikti:
        say[b["k"]] = say.get(b["k"], 0) + 1
    print(say)


if __name__ == "__main__":
    main()
