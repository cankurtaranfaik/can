# -*- coding: utf-8 -*-
"""
Kitabın sonundaki renkli "Kan Gruplarına Göre Besinler Tablosu"nu okur.
Renk anlamları (kitaptan): Yeşil = Şifa, Sarı = Yenilebilir, Kırmızı = Zararlı.

Yöntem:
  1) Sayfayı taramanın doğal çözünürlüğünde (600 DPI) resme çevir, numpy dizisi yap.
  2) Her pikseli sarı / kırmızı / yeşil / diğer diye etiketle (maske).
  3) Sütunlar: renkli bloğun sol-sağ ucunu bul, eşit 4'e böl  -> A, B, AB, 0
  4) Satırlar: blok içinde yatay "renkli piksel oranı" profilini çıkar;
     ince beyaz ayırıcı çizgilerde oran keskin düşer -> o noktalardan böl.
  5) Her hücrede çoğunluk rengi = o kan grubu için sınıf.
  6) Satırın y aralığındaki OCR kelimeleri = besin adı.

Kullanım: python -I tablo_oku.py <pdf_yolu> <cikti.json>
"""
import sys, json
import numpy as np
import pymupdf

DPI = 600
S = DPI / 72  # 1 pt kaç piksel


def maskeler(page):
    pix = page.get_pixmap(dpi=DPI)
    a = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, pix.n)
    r, g, b = (a[..., i].astype(int) for i in range(3))
    sari = (r > 200) & (g > 200) & (b < 200)
    kirmizi = (r > 190) & (g < 185) & (b < 180) & (r - g > 50)
    yesil = (g > r + 12) & (g > 110) & (r < 200)
    return sari, kirmizi, yesil


def araliklar(bool_dizi):
    """True olan ardışık bölgeleri [(bas, son), ...] olarak döndürür."""
    out, bas = [], None
    for i, v in enumerate(list(bool_dizi) + [False]):
        if v and bas is None:
            bas = i
        elif not v and bas is not None:
            out.append((bas, i))
            bas = None
    return out


def sayfa_oku(page):
    sari, kirmizi, yesil = maskeler(page)
    renkli = sari | kirmizi | yesil
    H, W = renkli.shape

    # --- Sütunlar: sayfanın %40-%80 genişliğinde, renkli oranı yüksek x'ler ---
    x0, x1 = int(W * 0.40), int(W * 0.80)
    sut = renkli[int(H * .1):int(H * .95), x0:x1].mean(axis=0)
    dolu = np.where(sut > sut.max() * 0.5)[0] + x0
    sol, sag = int(dolu.min()), int(dolu.max())
    gen = (sag - sol) / 4
    kolon = [(int(sol + k * gen), int(sol + (k + 1) * gen)) for k in range(4)]

    # --- Satırlar: blok içindeki yatay profil ---
    prof = renkli[:, sol + int(gen * .1): sag - int(gen * .1)].mean(axis=1)
    # Göreli çukur: her y'de ±0.6 pt penceredeki en yüksek değerden ne kadar aşağıda?
    # Ayırıcı çizgiler dar ve derin çukur, yazı bantları geniş ve sığ çukur oluşturur.
    w = int(0.6 * S)
    pad = np.pad(prof, w, mode="edge")
    yerel_max = np.lib.stride_tricks.sliding_window_view(pad, 2 * w + 1).max(axis=1)
    ayirici = ((yerel_max - prof) > 0.20) | (prof < 0.5)

    # İkinci sinyal: herhangi bir sütunda baskın renk değişiyorsa orası da satır sınırı.
    # (Soluk ayırıcı çizgili ama renkleri farklı iki satırın birleşmesini önler.)
    for (cx0, cx1) in kolon:
        ic = slice(cx0 + int(gen * .2), cx1 - int(gen * .2))
        say = np.stack([sari[:, ic].mean(1), kirmizi[:, ic].mean(1), yesil[:, ic].mean(1)])
        sinif = np.where(say.max(0) > 0.4, say.argmax(0), -1)   # -1 = belirsiz
        son, son_y = -1, 0
        for y in range(H):
            c = sinif[y]
            if c < 0:
                continue
            if son >= 0 and c != son:
                ayirici[son_y:y + 1] = True    # iki renk arasını ayırıcı say
            son, son_y = c, y

    satirlar = [(y0, y1) for (y0, y1) in araliklar(~ayirici) if 4 * S < (y1 - y0)]

    kelimeler = page.get_text("words")
    a_sol_pt = sol / S

    sonuc = []
    for (ry0, ry1) in satirlar:
        siniflar = []
        for (cx0, cx1) in kolon:
            mx, my = int((cx1 - cx0) * .2), int((ry1 - ry0) * .2)
            ys, xs = slice(ry0 + my, ry1 - my), slice(cx0 + mx, cx1 - mx)
            oy = {"Y": int(sari[ys, xs].sum()), "R": int(kirmizi[ys, xs].sum()),
                  "G": int(yesil[ys, xs].sum())}
            siniflar.append(max(oy, key=oy.get))

        py0, py1 = ry0 / S, ry1 / S
        ws = [w for w in kelimeler
              if py0 - 0.3 <= (w[1] + w[3]) / 2 <= py1 + 0.3
              and w[2] <= a_sol_pt + 1
              and (w[2] - w[0]) * 2.5 > (w[3] - w[1])]   # dikey yazıları (kategori adı) at
        ws.sort(key=lambda w: (round(w[1] / 2), w[0]))
        ad = " ".join(w[4] for w in ws)
        # Sağdaki İngilizce "LINK" sütunu: isim belirsizse doğru adı bulmaya yarar
        en = [w for w in kelimeler
              if py0 - 0.3 <= (w[1] + w[3]) / 2 <= py1 + 0.3 and w[0] >= sag / S + 1]
        en.sort(key=lambda w: (round(w[1] / 2), w[0]))
        sonuc.append({"ad": ad, "en": " ".join(w[4] for w in en),
                      "A": siniflar[0], "B": siniflar[1],
                      "AB": siniflar[2], "0": siniflar[3],
                      "y": round(py0, 1), "h": round(py1 - py0, 1)})
    return sonuc


def main():
    doc = pymupdf.open(sys.argv[1])
    hepsi = []
    for i in range(314, 330):  # PDF sayfa 315..330
        for r in sayfa_oku(doc[i]):
            r["sayfa"] = i + 1
            hepsi.append(r)
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        json.dump(hepsi, f, ensure_ascii=False, indent=1)
    print(len(hepsi), "satır yazıldı")


if __name__ == "__main__":
    main()
