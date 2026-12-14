# -*- coding: utf-8 -*-
"""
kitap.js'teki 6. bölüm listelerini kitabın metniyle iki yönlü karşılaştırır.
  ileri : bizim listedeki madde kitabın o grubunun sayfalarında geçiyor mu?
  geri  : kitabın "Şifa/Yenilebilir/Zararlı Olanlar" listesindeki madde bizde var mı?
OCR metni harflere bölündüğü için (S ığ ır) karşılaştırma boşluksuz yapılır.

Kullanım: python -I metin_kontrol.py <pdf>
"""
import sys, re, json, os
from pathlib import Path
import pymupdf

BURASI = os.path.dirname(os.path.abspath(__file__))
PDF = pymupdf.open(sys.argv[1])
ARALIK = {"0": (244, 261), "A": (262, 278), "B": (279, 290), "AB": (291, 300)}  # PDF sayfaları


def sade(s):
    """küçük harf + boşluk/işaret temizliği: 'Sığır Eti' -> 'sığıreti'"""
    s = s.replace("İ", "i").replace("I", "ı").lower()
    return re.sub(r"[^a-zçğıöşüâîû]", "", s)


def kitap_metni(g):
    a, b = ARALIK[g]
    return "\n".join(PDF[i - 1].get_text() for i in range(a, b + 1))


def js_gruplari():
    """kitap.js'ten GRUPLAR nesnesini kaba bir dönüşümle oku (Node gerektirmeden)."""
    js = Path(BURASI, "..", "js", "kitap.js").read_text(encoding="utf-8")
    govde = js[js.index("const GRUPLAR = ") + len("const GRUPLAR = "): js.index("};\n\n// Kitabın tüm") + 1]
    # listeler: { baslik: "...", s: "...", y: "...", z: "..." }
    sonuc = {}
    for g in ("0", "A", "B", "AB"):
        bas = govde.index(f'"{g}": {{')
        son = govde.index("uyarilar:", bas)
        parca = govde[bas:son]
        lst = re.findall(r'baslik: "([^"]+)",\s*s: "([^"]*)",\s*y: "([^"]*)",\s*z: "([^"]*)"', parca)
        sonuc[g] = lst
    return sonuc


# Kitaptaki liste başlıkları (boşluksuz hâlde)
ISARET = re.compile(r"(şifa(?:lı)?olan(?:lar)?[a-zçğıöşü]*?:|"
                    r"yenilebilir(?:olan(?:lar)?)?[a-zçğıöşü]*?:|"
                    r"içilebilirolanlar:|zararlıolanlar[a-zçğıöşü]*?:?)")


def kitap_listeleri(metin):
    """Boşluksuz metinde 'şifaolanlar:' ... sonraki işarete kadar olan parçaları döndür."""
    t = sade_ama_noktalama(metin)
    parcalar = []
    for m in ISARET.finditer(t):
        tur = "s" if m.group().startswith("şifa") else ("z" if m.group().startswith("zarar") else "y")
        bas = m.end()
        sonraki = ISARET.search(t, bas)
        bit = sonraki.start() if sonraki else len(t)
        bit = min(bit, bas + 700)
        parcalar.append((tur, t[bas:bit]))
    return parcalar


def sade_ama_noktalama(s):
    """boşlukları sil, ama virgül/nokta/parantez kalsın (madde ayırmak için)"""
    s = s.replace("İ", "i").replace("I", "ı").lower()
    return re.sub(r"[^a-zçğıöşüâîû,.()\-:]", "", s)


def main():
    js = js_gruplari()
    for g in ("0", "A", "B", "AB"):
        metin = kitap_metni(g)
        tum = sade(metin)
        print(f"\n================ {g} GRUBU ================")
        # İLERİ: bizim maddeler kitapta geçiyor mu?
        for (baslik, s, y, z) in js[g]:
            for tur, liste in (("s", s), ("y", y), ("z", z)):
                for madde in re.split(r",|;| ve |\(|\)", liste):
                    m = sade(madde)
                    if len(m) < 4 or m in ("yok", "özellikle", "hertürlüsü", "hertürü"):
                        continue
                    # ilk 6 harf kitapta geçiyorsa kabul (ek/çekim farkları için)
                    if m[:6] not in tum and m not in tum:
                        print(f"  [ileri] {baslik}/{tur}: '{madde.strip()}' kitapta bulunamadı")
        # GERİ: kitap maddeleri bizde var mı?
        bizim = {tur: sade(" ".join(x[i] for x in js[g])) for i, tur in ((1, "s"), (2, "y"), (3, "z"))}
        bizim_tum = bizim["s"] + bizim["y"] + bizim["z"]
        for tur, parca in kitap_listeleri(metin):
            cumle = parca.split(".")[0]
            for madde in re.split(r",|-|\(|\)", cumle):
                m = re.sub(r"[^a-zçğıöşü]", "", madde)
                m = re.sub(r"^ve|ve$", "", m)
                if len(m) < 4:
                    continue
                for alt in m.split("ve"):
                    if len(alt) >= 4 and alt[:6] not in bizim[tur]:
                        yer = "başka sınıfta var" if alt[:6] in bizim_tum else "YOK"
                        print(f"  [geri] kitap {tur}: '{alt}' bizim {tur} listesinde yok ({yer})")


if __name__ == "__main__":
    main()
