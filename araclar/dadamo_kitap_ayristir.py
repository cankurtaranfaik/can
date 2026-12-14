# -*- coding: utf-8 -*-
"""
D'Adamo, "Eat Right for Your Type" PDF'inden besin sınıflandırmalarını ayrıştırır.
Yalnızca SINIFLANDIRMA (besin adı + kan grubu + sınıf) çıkarılır; kitabın metni kopyalanmaz.

Durum makinesi:
  "BLOOD TYPE O."           -> hangi kan grubu
  "--Seafood.--"            -> hangi besin grubu
  "HIGHLY BENEFICIAL:" vb.  -> hangi liste (s / y / z)
  kısa ve noktayla biten satır -> bir besin
Paragraflar (uzun satırlar), porsiyon bilgileri ve sayfa üst yazıları atlanır.

Çıktı: { "grup|besin": {"0": "s|y|z", "A": .., "B": .., "AB": ..} }   (dadamo_ayristir.py ile aynı biçim)
Kullanım: python -I dadamo_kitap_ayristir.py <pdf> <cikti.json>
"""
import sys, re, json
from pathlib import Path
import pymupdf

# Kitabın kan grubu bölümleri (PDF sayfa aralıkları, 1 tabanlı)
BOLUM = {"0": (45, 67), "A": (83, 105), "B": (121, 143), "AB": (154, 175)}
LISTE = {"HIGHLY BENEFICIAL": "s", "NEUTRAL": "y", "AVOID": "z"}
GRUP = [  # başlıkta geçen kelime -> standart grup kodu (ilk eşleşen)
    ("meat", "et"), ("poultry", "et"), ("seafood", "deniz"), ("dairy", "sut"), ("egg", "sut"),
    ("oil", "yag"), ("nut", "kuruyemis"), ("seed", "kuruyemis"), ("bean", "bakliyat"),
    ("legume", "bakliyat"), ("cereal", "tahil"), ("bread", "tahil"), ("grain", "tahil"),
    ("pasta", "tahil"), ("vegetable", "sebze"), ("fruit", "meyve"), ("juice", "meyvesuyu"),
    ("spice", "baharat"), ("condiment", "sos"), ("herbal", "cay"), ("tea", "cay"),
    ("beverage", "icecek"),
]
ATLA = re.compile(r"^(food:|portion|weekly|african|caucasian|asian|blood type|weight loss research|\d)", re.I)


def grup_kodu(baslik):
    b = baslik.lower()
    for kelime, kod in GRUP:
        if kelime in b:
            return kod
    return None


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    doc = pymupdf.open(sys.argv[1])
    veri, sayac, celiski = {}, {}, []
    for tip, (a, b) in BOLUM.items():
        grup, liste, bekleyen = None, None, ""
        for i in range(a - 1, b):
            # Editör notlarını ("[See lists under ...]", "[*]") satırlara bölmeden önce sil
            sayfa = doc[i].get_text()
            sayfa = re.sub(r"\[([a-z])\]", r"\1", sayfa)                    # "essen[c]e" -> "essence" (harf düzeltmesi)
            sayfa = re.sub(r"\[\*+\]", " ", sayfa)                            # dipnot işareti
            sayfa = re.sub(r"\[[^\]]{2,400}\]", " ", sayfa, flags=re.S)      # uzun editör notları
            for satir in sayfa.splitlines():
                s = satir.strip()
                if not s:
                    continue
                m = re.match(r"^--\s*(.+?)\.?\s*--$", s)
                if not m and re.match(r"^Herbal Teas\.?$", s):   # A bölümünde başlık tiresiz yazılmış
                    m = re.match(r"(.+)", s)
                if m:                                        # yeni besin grubu
                    grup, liste, bekleyen = grup_kodu(m.group(1)), None, ""
                    continue
                if re.match(r"^-[A-Za-z]", s):              # "-Meal planning for Type A.-" gibi alt başlık
                    liste, bekleyen = None, ""
                    continue
                isaret = s.rstrip(":").upper()
                if isaret in LISTE:                          # yeni liste
                    liste, bekleyen = LISTE[isaret], ""
                    continue
                if not (grup and liste) or ATLA.match(s):
                    continue
                if bekleyen:                                 # önceki satırda yarım kalan besin adı
                    bekleyen = bekleyen + " " + s
                elif len(s) > 60 and "--" not in s:          # uzun ve çeşit işareti yok: paragraf
                    liste = None
                    continue
                else:
                    bekleyen = s
                if not bekleyen.endswith((".", ".)")):        # ad bir sonraki satıra taşıyor
                    if len(bekleyen) > 220:                  # güvenlik: hiç bitmeyen birleştirme
                        bekleyen = ""
                    continue
                ad = re.sub(r"\s+", " ", re.sub(r"\.\)$", ")", bekleyen).rstrip(".")).lower()
                ad = re.sub(r"\s+on (page|pp?\.)\s*[\d\-]+\.?", "", ad).strip()   # sayfa atfı (parantez korunur)
                bekleyen = ""
                kayit = veri.setdefault(f"{grup}|{ad}", {})
                if tip in kayit and kayit[tip] != liste:   # kitap aynı besini iki listede saymış
                    celiski.append(f"{grup}|{ad}  [{tip}]  önce={kayit[tip]}  sonra={liste}  (PDF s.{i + 1})")
                kayit[tip] = liste                          # sonraki kayıt geçerli; çelişki raporlanır
                sayac[tip] = sayac.get(tip, 0) + 1
    Path(sys.argv[2]).write_text(json.dumps(veri, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    print(len(veri), "farklı kayıt; grup başına madde:", sayac)
    # Kitabın kendi iç çelişkileri: aynı kan grubunda aynı besin iki farklı listede
    rapor = Path(sys.argv[2]).with_name("dadamo_ic_celiskiler.txt")
    rapor.write_text("# D'Adamo kitabında aynı kan grubu için iki farklı listede geçen besinler\n"
                     + "".join(c + "\n" for c in celiski), encoding="utf-8")
    print(f"kitabın iç çelişkisi: {len(celiski)} (-> {rapor.name})")


if __name__ == "__main__":
    main()
