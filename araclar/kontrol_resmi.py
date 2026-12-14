# -*- coding: utf-8 -*-
"""
Doğrulama: her tablo sayfasının yanına, uygulamadaki veriyi (atanan Türkçe ad +
A/B/AB/0 renkleri, kitaptaki sütun sırasıyla) aynı satır hizasında çizer.
Kitap satırı ile uygulama satırı yan yana durduğu için renk/isim kayması tek bakışta görülür.

Kullanım: python -I kontrol_resmi.py <pdf> <cikti_klasoru>
"""
import sys, os, json
from pathlib import Path
import pymupdf
from PIL import Image, ImageDraw, ImageFont

BURASI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BURASI)
from veri_olustur import ADLAR  # indeks -> uygulamadaki isim

HAM = json.loads(Path(BURASI, "tablo_ham.json").read_text(encoding="utf-8"))
RENK = {"G": (46, 160, 80), "Y": (240, 200, 40), "R": (220, 60, 60)}
DPI = 170
S = DPI / 72

try:
    YAZI = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 15)
except OSError:
    YAZI = ImageFont.load_default()


def main():
    doc = pymupdf.open(sys.argv[1])
    hedef = sys.argv[2]
    os.makedirs(hedef, exist_ok=True)
    for sayfa in sorted({r["sayfa"] for r in HAM}):
        p = doc[sayfa - 1]
        r = p.rect
        kirp = pymupdf.Rect(r.width * 0.20, 0, r.width * 0.70, r.height)
        pix = p.get_pixmap(dpi=DPI, clip=kirp)
        sol = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        PANEL = 330
        im = Image.new("RGB", (sol.width + PANEL, sol.height), "white")
        im.paste(sol, (0, 0))
        d = ImageDraw.Draw(im)
        x0 = sol.width + 6
        for i, satir in enumerate(HAM):
            if satir["sayfa"] != sayfa:
                continue
            ad = ADLAR.get(i)
            y0 = (satir["y"] - kirp.y0) * S
            y1 = y0 + satir["h"] * S
            # kitaptaki sütun sırası: A, B, AB, 0
            for k, g in enumerate(("A", "B", "AB", "0")):
                d.rectangle([x0 + k * 22, y0 + 1, x0 + k * 22 + 20, y1 - 1], fill=RENK[satir[g]])
            etiket = "—" if ad is None else (" + ".join(ad) if isinstance(ad, list) else ad)
            d.text((x0 + 94, (y0 + y1) / 2 - 8), f"{i}: {etiket}", fill="black", font=YAZI)
            d.line([(sol.width - 40, y0), (im.width, y0)], fill=(150, 150, 150), width=1)
        im.save(os.path.join(hedef, f"k{sayfa}.png"))
    print("tamam")


if __name__ == "__main__":
    main()
