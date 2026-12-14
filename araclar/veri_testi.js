// Uygulama verilerinin bağımsız bütünlük testi (uygulama kodunu KULLANMAZ).
// Kullanım: node araclar/veri_testi.js     -> hata varsa çıkış kodu 1
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ctx = {}; vm.createContext(ctx);
for (const f of ["besinler.js", "kitap.js", "dadamo.js"])
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8").replace(/^const (\w+) =/gm, "this.$1 ="), ctx);
const { BESINLER, KATEGORILER, GRUPLAR, GENEL_KURALLAR, DADAMO, DADAMO_GENEL } = ctx;

let hata = 0, test = 0;
const kontrol = (kosul, mesaj) => { test++; if (!kosul) { hata++; console.log("  ✗ " + mesaj); } };
const G = ["0", "A", "B", "AB"], KOD = new Set(["s", "y", "z", null]);
// Arama ile aynı Türkçe sadeleştirme (bağımsız kopya): eş anlamlı çakışmalarını yakalamak için
const sade = s => s.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i")
  .replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").trim();

console.log("1) Kategoriler");
const katId = new Set(KATEGORILER.map(k => k.id));
kontrol(katId.size === KATEGORILER.length, "kategori kimlikleri tekrarlanıyor");
for (const k of KATEGORILER) kontrol(k.ad && k.emoji, `kategori eksik alan: ${k.id}`);

console.log("2) Besin kayıtları (" + BESINLER.length + ")");
const adSay = {};
for (const b of BESINLER) {
  const ad = b.ad || "(adsız)";
  adSay[sade(ad)] = (adSay[sade(ad)] || 0) + 1;
  kontrol(typeof b.ad === "string" && b.ad === b.ad.trim() && b.ad.length > 1, `geçersiz ad: "${ad}"`);
  kontrol(katId.has(b.k), `bilinmeyen kategori: ${ad} -> ${b.k}`);
  kontrol(Array.isArray(b.g) && b.g.length === 4 && b.g.every(x => KOD.has(x)), `g dizisi bozuk: ${ad}`);
  if (b.d !== undefined) kontrol(Array.isArray(b.d) && b.d.length === 4 && b.d.every(x => KOD.has(x)), `d dizisi bozuk: ${ad}`);
  kontrol(!(b.m && b.dk), `hem Bulut metni hem yalnız-D'Adamo işaretli: ${ad}`);
  if (b.dk) {   // yalnız D'Adamo kaynaklı: Bulut değeri olmamalı, D'Adamo değeri olmalı
    kontrol(b.g.every(x => x === null), `yalnız-D'Adamo besinde Bulut değeri var: ${ad}`);
    kontrol(b.d && b.d.some(Boolean), `yalnız-D'Adamo besinde D'Adamo değeri yok: ${ad}`);
  }
  kontrol(b.g.some(Boolean) || (b.d && b.d.some(Boolean)), `hiçbir kaynakta hiçbir grup değeri yok: ${ad}`);
  if (b.bc) {   // tablo hatası işaretli gruplarda iki kitap gerçekten farklı olmalı
    for (const g of b.bc) {
      const i = G.indexOf(g);
      kontrol(i >= 0 && b.g[i] && b.d && b.d[i] && b.g[i] !== b.d[i], `bc işareti tutarsız: ${ad} [${g}]`);
    }
  }
  if (b.en) kontrol(!/\b[A-Z] [a-z]|[İıöüşğç]|_|\(ali\)|--/.test(b.en) && b.en.split("(").length === b.en.split(")").length,
    `İngilizce adda bozukluk: ${ad} -> "${b.en}"`);
  for (const alan of ["not", "nd"]) if (b[alan] !== undefined) kontrol(typeof b[alan] === "string" && b[alan].length > 10, `${alan} alanı boş: ${ad}`);
}
for (const [ad, n] of Object.entries(adSay)) kontrol(n === 1, `aynı ad ${n} kez: ${ad}`);

console.log("3) Eş anlamlılar");
const adlarSade = new Set(BESINLER.map(b => sade(b.ad)));
const esSahibi = {};
for (const b of BESINLER) for (const e of b.es || []) {
  kontrol(typeof e === "string" && e.trim().length > 1, `boş eş anlamlı: ${b.ad}`);
  kontrol(!adlarSade.has(sade(e)) || sade(e) === sade(b.ad), `eş anlamlı başka bir besinin adıyla aynı: "${e}" (${b.ad})`);
  if (esSahibi[sade(e)] && esSahibi[sade(e)] !== b.ad) kontrol(false, `eş anlamlı iki besinde: "${e}" -> ${esSahibi[sade(e)]} / ${b.ad}`);
  esSahibi[sade(e)] = b.ad;
}

console.log("4) Bulut grup içerikleri");
for (const g of G) {
  const X = GRUPLAR[g];
  kontrol(X && X.ad && X.tanitim && X.renk, `GRUPLAR[${g}] temel alan eksik`);
  for (const l of X.listeler) kontrol(l.baslik && l.s && l.y && l.z, `GRUPLAR[${g}] liste eksik: ${l.baslik}`);
  kontrol(X.uyarilar.length >= 5 && X.ekNotlar.length >= 3, `GRUPLAR[${g}] uyarı/ek not az`);
  for (const [a, b] of [...X.kiloAldiran, ...X.yarayan]) kontrol(a && b, `GRUPLAR[${g}] kilo satırı eksik`);
}
kontrol(GENEL_KURALLAR.every(k => k.baslik && k.metin && k.sayfa), "GENEL_KURALLAR eksik alan");

console.log("5) D'Adamo grup içerikleri");
for (const g of G) {
  const D = DADAMO[g];
  for (const alan of ["lakap", "guclu", "zayif", "riskler", "diyet", "egzersizNot", "sayfa"]) kontrol(D[alan], `DADAMO[${g}].${alan} eksik`);
  kontrol(D.profil.length >= 5, `DADAMO[${g}] profil kısa`);
  kontrol(D.kiloAldiran.every(r => r.length === 2) && D.kiloVerdiren.every(r => r.length === 2), `DADAMO[${g}] kilo satırı 2 sütun değil`);
  kontrol(D.porsiyon.every(r => r.length === 3 && r.every(Boolean)), `DADAMO[${g}] porsiyon satırı 3 sütun değil`);
  kontrol(D.egzersiz.every(r => r.length === 3 && r.every(Boolean)), `DADAMO[${g}] egzersiz satırı 3 sütun değil`);
  kontrol(D.porsiyon.some(r => /Çiğ sebze/.test(r[0])) && D.porsiyon.some(r => /Pişmiş/.test(r[0])), `DADAMO[${g}] sebze porsiyonu eksik`);
  kontrol(D.takviyeFaydali.length && D.takviyeOdak.length && D.hastalikNotlari.length, `DADAMO[${g}] takviye/hastalık notu eksik`);
}
kontrol(DADAMO_GENEL.length >= 10 && DADAMO_GENEL.every(k => k.baslik && k.metin), "DADAMO_GENEL eksik");

console.log("6) Kaynak verilerle tutarlılık");
// D'Adamo değerleri: eşleştirme + sınıf dosyasından bağımsızca yeniden hesapla ve karşılaştır
const siniflar = JSON.parse(fs.readFileSync(path.join(__dirname, "dadamo_siniflar.json"), "utf8"));
const esPy = fs.readFileSync(path.join(__dirname, "dadamo_eslesme.py"), "utf8");
const esleme = {};
for (const m of esPy.matchAll(/^\s+"([^"]+)": \[((?:\s*"[^"]*",?\s*)+)\],/gm))
  esleme[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map(x => x[1]);
// YENI listesi: ("kategori", "Türkçe ad", ["anahtar", ...], [eş anlamlılar])
for (const m of esPy.matchAll(/^\s+\("\w+", "([^"]+)", \[([^\]]*)\],\s*\[[^\]]*\]\),/gm))
  esleme[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map(x => x[1]);
let karsilastirilan = 0, yeniKarsilastirilan = 0;
for (const b of BESINLER) {
  if (!esleme[b.ad]) { kontrol(!b.dk, `yalnız-D'Adamo besinin eşleştirmesi bulunamadı: ${b.ad}`); continue; }
  for (const a of esleme[b.ad]) kontrol(a in siniflar, `eşleştirmedeki anahtar sınıf dosyasında yok: ${b.ad} -> ${a}`);
  if (b.dk) yeniKarsilastirilan++;
  const beklenen = G.map(g => { for (const a of esleme[b.ad]) if (siniflar[a] && siniflar[a][g]) return siniflar[a][g]; return null; });
  kontrol(JSON.stringify(beklenen) === JSON.stringify(b.d), `D'Adamo değeri kaynakla uyuşmuyor: ${b.ad}`);
  karsilastirilan++;
}
kontrol(karsilastirilan > 300, `D'Adamo karşılaştırması çok az besini kapsadı (${karsilastirilan})`);
kontrol(yeniKarsilastirilan === BESINLER.filter(b => b.dk).length, `yalnız-D'Adamo besinlerin hepsi doğrulanmadı (${yeniKarsilastirilan})`);
console.log(`   D'Adamo değeri kaynaktan yeniden hesaplanıp karşılaştırılan besin: ${karsilastirilan} (${yeniKarsilastirilan} tanesi yalnız D'Adamo kaynaklı)`);

console.log(`\nSONUÇ: ${test} kontrol, ${hata} hata`);
process.exit(hata ? 1 : 0);
