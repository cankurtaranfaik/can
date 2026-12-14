# -*- coding: utf-8 -*-
"""Uygulama ikonlarını çizer: kırmızı zemin + beyaz kan damlası + yeşil yaprak.
Kullanım: python -I ikon_ciz.py  ->  ../ikonlar/ikon-180.png, ikon-192.png, ikon-512.png
"""
import math, os
from PIL import Image, ImageDraw

BURASI = os.path.dirname(os.path.abspath(__file__))
HEDEF = os.path.join(BURASI, "..", "ikonlar")
os.makedirs(HEDEF, exist_ok=True)

K = 4            # süper örnekleme katsayısı: 4 kat büyük çiz, sonra küçült (pürüzsüz kenar)
N = 512 * K


def damla(cx, cy, r):
    """Damla çokgeni: altta r yarıçaplı daire, üstte sivri uç.
    Dairenin alt 3/4'lük yayı + uçtan yaya teğet iki doğru."""
    d = 1.6 * r                                    # uç ile merkez arası uzaklık
    uc = (cx, cy - d)                              # damlanın sivri ucu
    # Uçtan daireye çizilen teğetin değme noktası, merkeze göre (dikeyden) a kadar
    # açılıdır; cos(a) = r / d. Yay bu iki teğet noktası arasında alttan dolaşır.
    a = math.acos(r / d)
    noktalar = [uc]
    adim = 200
    bas, son = -math.pi / 2 + a, 3 * math.pi / 2 - a   # ekran koordinatında (y aşağı) açı aralığı
    for k in range(adim + 1):
        aci = bas + k * (son - bas) / adim
        noktalar.append((cx + r * math.cos(aci), cy + r * math.sin(aci)))
    return noktalar


def ciz():
    im = Image.new("RGB", (N, N), (179, 32, 44))
    dr = ImageDraw.Draw(im)
    # hafif koyu alt yarı (derinlik hissi)
    for y in range(N):
        t = y / N
        dr.line([(0, y), (N, y)], fill=(int(196 - 40 * t), int(40 - 14 * t), int(52 - 14 * t)))
    # beyaz damla
    cx, cy, r = N / 2, N * 0.58, N * 0.26
    dr.polygon(damla(cx, cy, r), fill=(255, 255, 255))
    # yeşil yaprak (iki yay kesişimi gibi bir elips, döndürülmüş)
    yaprak = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    yd = ImageDraw.Draw(yaprak)
    w, h = r * 0.95, r * 0.48
    yd.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=(31, 157, 85, 255))
    yd.line([(cx - w / 2 + 10 * K, cy), (cx + w / 2 - 6 * K, cy)], fill=(220, 245, 228, 255), width=5 * K)
    yaprak = yaprak.rotate(35, center=(cx, cy), resample=Image.BICUBIC)
    im.paste(yaprak, (0, 0), yaprak)
    return im


if __name__ == "__main__":
    buyuk = ciz()
    for boy in (180, 192, 512):
        buyuk.resize((boy, boy), Image.LANCZOS).save(os.path.join(HEDEF, f"ikon-{boy}.png"))
    print("ikonlar yazıldı:", os.path.normpath(HEDEF))
