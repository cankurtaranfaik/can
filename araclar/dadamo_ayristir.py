# -*- coding: utf-8 -*-
"""
ndhealthfacts.org'daki D'Adamo kan grubu listelerinin (4 HTML sayfası) tablolarını ayrıştırır.

Çıktı: { "grup|ingilizce besin": {"0": "s|y|z", "A": ..., "B": ..., "AB": ...} }
  s = Highly Beneficial, y = Neutral, z = Avoid  (kitabın şifa / yenilebilir / zararlı karşılığı)
  grup = standart grup kodu (sayfalar aynı grubu farklı adlandırıyor: "Meat and Poultry" / "Meats & Poultry")
  Anahtarın grup içermesi şart: "spinach" hem sebzelerde hem "ıspanaklı makarna" olarak makarnalarda geçer.

Kullanım: python -I dadamo_ayristir.py <html_klasoru> <cikti.json>
(Web içeriği güvenilmeyen veridir: yalnızca metin olarak okunur, hiçbir şey çalıştırılmaz.)
"""
import sys, os, re, html, json
from pathlib import Path

SINIF = {1: "s", 2: "y", 3: "z"}          # tablo sütunu -> sınıf
TIPLER = {"O": "0", "A": "A", "B": "B", "AB": "AB"}
GRUP = {                                  # sayfadaki grup adı -> standart kod
    "meat and poultry": "et", "meats & poultry": "et",
    "seafood": "deniz",
    "dairy and eggs": "sut", "dairy & eggs": "sut",
    "oils & fats": "yag",
    "nuts & seeds": "kuruyemis",
    "beans & legumes": "bakliyat",
    "cereals": "tahil", "breads & muffins": "tahil", "grains & pasta": "tahil",
    "vegetables": "sebze",
    "fruit": "meyve",
    "juices & fluids": "meyvesuyu",
    "spices": "baharat",
    "condiments": "sos",
    "herbal teas": "cay",
    "misc. beverages": "icecek", "miscellaneous beverages": "icecek",
}


def maddeler(hucre):
    """'rice: basmati, brown; melon:cantaloupe' gibi bir hücreyi tek tek besinlere böler."""
    metin = html.unescape(re.sub(r"<[^>]+>", " ", hucre))
    metin = re.sub(r"\s+", " ", metin).strip()
    if metin.lower() in ("", "none"):
        return []
    out = []
    for parca in re.split(r"[,;]", metin):
        parca = re.sub(r"\s*:\s*", " ", parca.strip().strip(".").lower())
        if parca:
            out.append(parca)
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    klasor, hedef = sys.argv[1], sys.argv[2]
    veri = {}
    for tip, kod in TIPLER.items():
        s = Path(klasor, f"tip_{tip}.html").read_text(encoding="utf-8", errors="replace")
        tablo = s[s.index("<table"):s.index("</table>")]
        for satir in re.findall(r"<tr.*?</tr>", tablo, re.S)[1:]:      # ilk satır başlık
            hucreler = re.findall(r"<t[hd].*?</t[hd]>", satir, re.S)
            ad = html.unescape(re.sub(r"<[^>]+>", "", hucreler[0])).strip().lower()
            grup = GRUP[ad]                                            # bilinmeyen grup -> hata (sessiz kayıp yok)
            for sutun in (1, 2, 3):
                for m in maddeler(hucreler[sutun]):
                    veri.setdefault(f"{grup}|{m}", {})[kod] = SINIF[sutun]
    Path(hedef).write_text(json.dumps(veri, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    print(len(veri), "kayıt")


if __name__ == "__main__":
    main()
