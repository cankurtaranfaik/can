// Uygulamanın Türkçe verilerinden D'Adamo tabanlı bir Türkçe REHBER (HTML) üretir; Chrome ile PDF'e basılır.
// Bu rehber kitabın ÇEVİRİSİ DEĞİLDİR: kitabın bilgilerinin kendi cümlelerimizle yazılmış özetidir.
// Kullanım: node rehber_olustur.js <cikti.html>
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

// Veri dosyalarını (tarayıcı için yazılmış "const X = ..." dosyaları) bir sanal ortamda yükle
const ctx = {}; vm.createContext(ctx);
for (const f of ["besinler.js", "kitap.js", "dadamo.js"]) {
  const kod = fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8").replace(/^const (\w+) =/gm, "this.$1 =");
  vm.runInContext(kod, ctx);
}
const { BESINLER, KATEGORILER, DADAMO, DADAMO_GENEL, UYARI_METNI } = ctx;
const G = ["0", "A", "B", "AB"];
const SINIF = { s: "Şifa (çok faydalı)", y: "Yenilebilir (nötr)", z: "Zararlı (kaçının)" };
const kac = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const liste = a => `<ul>${a.map(x => `<li>${kac(x)}</li>`).join("")}</ul>`;
const tablo = (basliklar, satirlar) => `<table><thead><tr>${basliklar.map(b => `<th>${b}</th>`).join("")}</tr></thead>
  <tbody>${satirlar.map(r => `<tr>${r.map(h => `<td>${kac(h)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

/** Bir kan grubu için D'Adamo sınıflandırmalı besin listesi: kategori × (şifa / yenilebilir / zararlı) */
function besinListesi(gi) {
  let html = "";
  for (const k of KATEGORILER) {
    const bes = BESINLER.filter(b => b.k === k.id && b.d && b.d[gi]);
    if (!bes.length) continue;
    const grup = { s: [], y: [], z: [] };
    bes.forEach(b => grup[b.d[gi]].push(b.ad));
    for (const s of "syz") grup[s].sort((a, b) => a.localeCompare(b, "tr"));
    html += `<div class="kat"><h4>${kac(k.ad)}</h4>
      ${["s", "y", "z"].filter(s => grup[s].length).map(s =>
        `<p class="${s}"><b>${SINIF[s]}:</b> ${grup[s].map(kac).join(", ")}</p>`).join("")}</div>`;
  }
  return html;
}

const bugun = new Date().toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric" });
let govde = `
<section class="kapak">
  <div class="damla">🩸</div>
  <h1>Kan Grubuna Göre Beslenme</h1>
  <h2>Türkçe Başvuru Rehberi</h2>
  <p class="alt">Peter J. D'Adamo'nun <i>Eat Right for Your Type</i> kitabındaki bilgilere dayanan,<br>Türkiye'ye ve Türk mutfağına uyarlanmış özet</p>
  <div class="not-kutu"><b>Bu belge kitabın çevirisi değildir.</b> Kitabın bilgileri kendi cümlelerimizle özetlenmiş, besin adları
  Türkiye'de kullanılan adlarla verilmiştir. Kitabın tamamını Türkçe okumak için yayımlanmış çevirisine başvurun:
  <i>Kan Grubunuza Göre Beslenme</i>, Yakamoz Yayıncılık (ISBN 978-605-384-486-0).</div>
  <p class="tarih">${bugun}</p>
</section>

<section>
  <h2 class="bolum">1. Kitap ve temel fikri</h2>
  <h3>Kitabın yapısı</h3>
  ${tablo(["Kısım", "İçerik"], [
    ["Giriş", "Yazarın kan grubu ile beslenme arasındaki bağı nasıl ele aldığı; babası James D'Adamo'nun gözlemleri."],
    ["1. Kısım (Bölüm 1–3)", "Kan gruplarının tarihsel kökeni, antijen–antikor ilişkisi, lektinler ve kan grubu planının nasıl kullanılacağı."],
    ["2. Kısım (Bölüm 4–7)", "Her kan grubu için ayrı plan: diyet ve besin listeleri, örnek menüler, takviyeler, stres–egzersiz, kişilik."],
    ["3. Kısım (Bölüm 8–10)", "İlaçlar, aşılar, ameliyat; hastalıklar; kanser. (Bu rehbere yalnızca beslenme notları alınmıştır.)"],
    ["Ekler", "Kan grubu özet tabloları, sık sorulan sorular, salgılayıcı/Rh/MN sistemleri, kaynakça."],
  ])}
  <h3>Temel fikir</h3>
  <p>Kitaba göre kan grupları insanlık tarihinde sırayla ortaya çıkmıştır: <b>0</b> en eski avcı-toplayıcıların, <b>A</b> tarıma geçen
  yerleşik toplulukların, <b>B</b> göçebe toplulukların, <b>AB</b> ise A ile B'nin karışımıyla oluşan en yeni gruptur.</p>
  <p>Besinlerdeki <b>lektin</b> adlı proteinler bazı kan gruplarının hücreleriyle tepkimeye girip onları kümeleştirir (aglütinasyon),
  diğerlerinde girmez. Yazar bu yüzden aynı besinin bir grup için “ilaç”, başka bir grup için “zehir” olabileceğini savunur.</p>
  <h3>Üç sınıf</h3>
  ${tablo(["Sınıf", "Anlamı"], [
    ["Şifa (çok faydalı)", "Kitaba göre ilaç gibi etki eden besinler."],
    ["Yenilebilir (nötr)", "Özel bir şifası olmayan ama vücudun ihtiyaç duyduğu besin öğelerini içeren besinler."],
    ["Zararlı (kaçının)", "Kitaba göre o kan grubunda zehir gibi etki eden besinler."],
  ])}
  <div class="uyari"><b>Bilimsel durum:</b> ${kac(UYARI_METNI)}</div>
</section>

<section>
  <h2 class="bolum">2. Tüm kan grupları için genel öneriler</h2>
  ${DADAMO_GENEL.map((k, n) => `<h4>${n + 1}. ${kac(k.baslik)}</h4><p>${kac(k.metin)}</p>`).join("")}
</section>`;

G.forEach((g, gi) => {
  const D = DADAMO[g];
  govde += `
<section class="grup">
  <h2 class="bolum">${gi + 3}. ${g} kan grubu — “${kac(D.lakap)}”</h2>
  <h3>Profil</h3>${liste(D.profil)}
  ${tablo(["", ""], [["Güçlü yanları", D.guclu], ["Zayıf yanları", D.zayif], ["Sağlık riskleri", D.riskler], ["Beslenme biçimi", D.diyet]])}
  <h3>Kilo aldıran besinler</h3>${tablo(["Besin", "Kitaba göre etkisi"], D.kiloAldiran)}
  <h3>Kilo verdiren besinler</h3>${tablo(["Besin", "Kitaba göre etkisi"], D.kiloVerdiren)}
  <h3>Porsiyon ve sıklık</h3>
  <p class="kucuk">Sıklık Avrupa kökenliler (Türkiye) için verilmiştir; parantez içi: (Afrika / Asya kökenli). Kitaba göre sıklık porsiyondan önemlidir.</p>
  ${tablo(["Besin", "Porsiyon", "Sıklık"], D.porsiyon)}
  <h3>Besin listesi</h3>
  ${besinListesi(gi)}
  <h3>Takviyeler</h3>
  <p><b>Odak:</b> ${D.takviyeOdak.map(kac).join(" · ")}</p>
  <h4>Faydalı</h4>${liste(D.takviyeFaydali)}
  ${D.takviyeDikkat.length ? `<h4>Dikkat / önerilmeyen</h4>${liste(D.takviyeDikkat)}` : ""}
  <p class="kucuk">Takviye kullanmadan önce mutlaka hekiminize danışın.</p>
  <h3>Stres ve egzersiz</h3><p>${kac(D.egzersizNot)}</p>
  ${tablo(["Egzersiz", "Süre", "Sıklık"], D.egzersiz)}
  <h3>Hastalık bölümünden beslenme notları</h3>${liste(D.hastalikNotlari)}
  <p class="kucuk">Kitabın iddialarıdır; bilimsel olarak kanıtlanmamıştır ve tanı/tedavi yerine geçmez.</p>
</section>`;
});

govde += `
<section>
  <h2 class="bolum">7. Bu rehbere bilerek alınmayanlar</h2>
  ${liste([
    "Kitabın ilaç, aşı, antibiyotik ve ameliyat önerileri: güncel tıbbi kılavuzlarla çelişir ve zarar verebilir. Bu konularda yalnızca hekiminize uyun.",
    "D'Adamo'daki domuz ürünleri, bira ve şarap: Türk mutfağı ve kültürü gözetilerek besin listelerine alınmadı (Bulut'un tablosundaki “Alkollü içkiler” maddesi dört grup için de zararlı olarak korundu).",
    "Türkiye'de bulunmayan marka ve yabancı ürünler (bazı kahvaltılık gevrekler, gevrek ekmekler, peynir çeşitleri).",
    "Örnek menüler, tarifler ve kişilik bölümleri: kitaba özgü içerik olduğu için alınmadı.",
  ])}
  <p class="kucuk">Rehber, “Kan Grubuna Göre Beslenme” web uygulamasının verilerinden otomatik üretilmiştir (https://cankurtaranfaik.github.io/can/).</p>
</section>`;

const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Kan Grubuna Göre Beslenme — Türkçe Rehber</title>
<style>
  @page { size: A4; margin: 16mm 15mm; }
  body { font-family: Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1c1c1e; }
  .kapak { height: 250mm; display: flex; flex-direction: column; justify-content: center; text-align: center; page-break-after: always; }
  .kapak .damla { font-size: 60pt; } .kapak h1 { font-size: 30pt; color: #b3202c; margin: 10px 0 4px; }
  .kapak h2 { font-size: 18pt; font-weight: 400; margin: 0 0 18px; } .kapak .alt { font-size: 12pt; color: #444; }
  .not-kutu { margin: 30px auto 0; max-width: 150mm; border: 1.5px solid #b3202c; border-radius: 8px; padding: 12px 14px; text-align: left; font-size: 10pt; }
  .tarih { margin-top: 24px; color: #666; }
  h2.bolum { color: #b3202c; border-bottom: 2px solid #b3202c; padding-bottom: 4px; page-break-after: avoid; }
  section.grup { page-break-before: always; }
  h3 { margin: 16px 0 6px; font-size: 12.5pt; page-break-after: avoid; } h4 { margin: 10px 0 3px; font-size: 11pt; page-break-after: avoid; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 9.5pt; page-break-inside: auto; }
  tr { page-break-inside: avoid; } th { background: #f4e3e4; text-align: left; } th, td { border: 1px solid #ddd; padding: 4px 6px; vertical-align: top; }
  thead th:empty { display: none; }
  .kat { margin: 4px 0 8px; page-break-inside: avoid; } .kat h4 { color: #444; }
  .kat p { margin: 2px 0; padding: 3px 6px; border-radius: 4px; font-size: 9.5pt; }
  .kat p.s { background: #e3f5ea; } .kat p.y { background: #fdf3dc; } .kat p.z { background: #fbe4e5; }
  .uyari { background: #fdf3dc; border-radius: 6px; padding: 8px 10px; font-size: 9.5pt; }
  .kucuk { font-size: 9pt; color: #555; } ul { margin: 4px 0 8px; padding-left: 18px; } li { margin: 2px 0; }
</style></head><body>${govde}</body></html>`;
fs.writeFileSync(process.argv[2], html, "utf8");
console.log("HTML yazıldı:", process.argv[2], Math.round(html.length / 1024) + " KB");
