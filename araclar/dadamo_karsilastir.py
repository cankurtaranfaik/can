# -*- coding: utf-8 -*-
"""
Bizim besinler (js/besinler.js, kitabın tablosundaki İngilizce adlar) ile D'Adamo listelerini
(dadamo_ayristir.py veya dadamo_siniflar.json; anahtarlar "grup|besin") eşleştirir.

Eşleştirme sırası (ilk tutan kazanır):
  1) elle verilen eşleşme (ELLE sözlüğü)
  2) birebir aynı ad
  3) parantezsiz / tekil-çoğul varyantları
Çıktı: eslesme.json  {bizim_ad: dadamo_adi}  ve ekrana özet (farklar + eşleşmeyen D'Adamo adları)

Kullanım: python -I dadamo_karsilastir.py <dadamo.json> <cikti_klasoru>
"""
import sys, os, re, json

BURASI = os.path.dirname(os.path.abspath(__file__))


def bizim_besinler():
    with open(os.path.join(BURASI, "..", "js", "besinler.js"), encoding="utf-8") as f:
        js = f.read()
    return [json.loads(satir.strip().rstrip(",")) for satir in js.splitlines() if satir.strip().startswith('{"ad"')]


def varyantlar(ad):
    """'Trout (Brook)' -> {'trout (brook)', 'trout brook', 'trout', 'brook trout'} ve tekil/çoğul"""
    a = ad.lower().strip()
    v = {a, re.sub(r"[()]", "", a).strip(), re.sub(r"\s*\(.*?\)", "", a).strip()}
    m = re.match(r"(.+?)\s*\((.+)\)", a)
    if m:
        v.add(f"{m.group(2)} {m.group(1)}")
    for x in list(v):
        v |= {x + "s", x + "es", x[:-1] if x.endswith("s") else x}
    return {re.sub(r"\s+", " ", x) for x in v if x}


# Otomatik eşleşmenin yanlış ya da eksik kaldığı yerler (bizim ad -> D'Adamo adı)
ELLE = {}


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # -I kipinde PYTHONIOENCODING yok sayılır
    with open(sys.argv[1], encoding="utf-8") as f:
        dad = json.load(f)                         # anahtarlar "grup|besin" biçiminde
    # besin adı (| sonrası) -> o adı taşıyan tam anahtarlar (aynı ad farklı gruplarda geçebilir)
    ada_gore = {}
    for k in dad:
        ada_gore.setdefault(k.split("|", 1)[1], []).append(k)
    hedef = sys.argv[2]
    bizim = bizim_besinler()
    eslesme, kullanilan = {}, set()
    for b in bizim:
        if b["ad"] in ELLE:
            eslesme[b["ad"]] = ELLE[b["ad"]]; kullanilan.add(ELLE[b["ad"]]); continue
        if not b["en"]:
            continue
        for v in sorted(varyantlar(b["en"]), key=len, reverse=True):
            if v in ada_gore:
                eslesme[b["ad"]] = ada_gore[v][0]; kullanilan.update(ada_gore[v]); break
    with open(os.path.join(hedef, "eslesme.json"), "w", encoding="utf-8") as f:
        json.dump(eslesme, f, ensure_ascii=False, indent=1)

    G = ["0", "A", "B", "AB"]
    ayni = fark = 0
    print("=== EŞLEŞEN ve FARKLI olanlar (kitap -> D'Adamo) ===")
    for b in bizim:
        if b["ad"] not in eslesme:
            continue
        d = dad[eslesme[b["ad"]]]
        dg = [d.get(g) for g in G]
        farklar = [f"{g}:{b['g'][i] or '-'}→{dg[i] or '-'}" for i, g in enumerate(G) if dg[i] and b["g"][i] and dg[i] != b["g"][i]]
        if farklar:
            fark += 1
            print(f"  {b['ad']}  [{eslesme[b['ad']]}]  " + "  ".join(farklar))
        else:
            ayni += 1
    print(f"\nEşleşen: {len(eslesme)} | tamamen aynı: {ayni} | en az bir grupta farklı: {fark}")
    eslesmeyen_biz = [f"{b['ad']} [{b['en']}]" for b in bizim if b["ad"] not in eslesme and b["en"]]
    print(f"\n=== Bizde olup eşleşmeyen ({len(eslesmeyen_biz)}) ===\n  " + "\n  ".join(eslesmeyen_biz))
    eksik = sorted(set(dad) - kullanilan)
    print(f"\n=== D'Adamo'da olup bizde eşleşmeyen ({len(eksik)}) ===")
    for k in eksik:
        d = dad[k]
        grup, ad = k.split("|", 1)
        print(f"  {ad} | {grup} | " + " ".join(f"{g}:{d.get(g, '-')}" for g in G))


if __name__ == "__main__":
    main()
