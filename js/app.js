/* Kan Grubuna Göre Beslenme — uygulama mantığı
 * Veri: js/besinler.js (BESINLER, KATEGORILER) ve js/kitap.js (GRUPLAR, GENEL_KURALLAR, UYARI_METNI)
 * Durum kodları: s = şifa, y = yenilebilir, z = zararlı, null = kitapta bilgi yok
 */
"use strict";

// ---------- Sabitler ----------
const GRUP_SIRA = ["0", "A", "B", "AB"];
const GRUP_IDX = { "0": 0, "A": 1, "B": 2, "AB": 3 };       // BESINLER[i].g dizisindeki yer
const DURUM_AD = { s: "Şifa", y: "Yenilebilir", z: "Zararlı", n: "Bilgi yok" };
const KAT = Object.fromEntries(KATEGORILER.map(k => [k.id, k]));

// ---------- Güvenli depolama ----------
// Gizli mod / kısıtlı tarayıcılarda localStorage hata fırlatabilir; uygulama çökmesin.
function depoOku(anahtar) { try { return localStorage.getItem(anahtar); } catch (e) { return null; } }
function depoYaz(anahtar, deger) { try { localStorage.setItem(anahtar, deger); } catch (e) { /* yoksay */ } }
const GECERLI_GRUP = ["0", "A", "B", "AB"], GECERLI_KAYNAK = ["bulut", "dadamo"];

// ---------- Uygulama durumu ----------
const durum = {
  grup: GECERLI_GRUP.includes(depoOku("kanGrubu")) ? depoOku("kanGrubu") : null,   // bozuk/eksik değer -> sor
  sekme: "ara",
  filtre: "s",
  ogun: [],                                 // öğüne eklenen besinlerin BESINLER indeksleri
  // Öncelikli kaynak: "bulut" (Can Boğazdan Çıkar) ya da "dadamo" (Eat Right for Your Type).
  // Öncelikli kaynakta bilgi yoksa diğer kaynağın değeri gösterilir (etiketle).
  kaynak: GECERLI_KAYNAK.includes(depoOku("kaynak")) ? depoOku("kaynak") : "dadamo",   // referans D'Adamo
};
const KAYNAK_AD = { bulut: "Can Boğazdan Çıkar", dadamo: "D'Adamo" };
// Türkçe ek uyumu kaynağa göre değişir: "Çıkar'a", "D'Adamo'ya"
const KAYNAK_GORE = { bulut: "Can Boğazdan Çıkar'a göre", dadamo: "D'Adamo'ya göre" };

// ---------- Yardımcılar ----------
const $ = (s) => document.querySelector(s);

/** HTML'e yazacağımız metinleri kaçışla (XSS ve bozuk görüntüyü önler) */
function kac(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Türkçe duyarsız arama için normalleştirme: "Soğan" -> "sogan", "IŞIK" -> "isik" */
function normal(s) {
  return s.toLocaleLowerCase("tr")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i")
    .replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u")
    .trim();
}

// Arama indeksini bir kez hazırla (her tuşta yeniden normalleştirmemek için).
// metinler[0] = besinin adı, sonrakiler = eş anlamlı adlar (leblebi -> Nohut gibi)
const INDEKS = BESINLER.map((b, i) => ({
  i,
  metinler: [b.ad, ...(b.es || [])].map(normal),
  en: normal(b.en || ""),
}));

/**
 * Bir besinin bir kan grubundaki durumu, iki kaynağı birlikte değerlendirerek.
 *   b.g = Bulut (Can Boğazdan Çıkar) değerleri, b.d = D'Adamo değerleri; sıra [0, A, B, AB]
 * Dönüş: { kod: "s"|"y"|"z"|"n", kaynak: "bulut"|"dadamo"|null, yedek: true/false, diger: öbür kaynağın kodu }
 *   yedek=true -> öncelikli kaynakta bilgi yoktu, değer diğer kaynaktan geldi
 */
function durumBilgi(b, grup = durum.grup) {
  const i = GRUP_IDX[grup];
  const deger = { bulut: b.g[i] || null, dadamo: (b.d && b.d[i]) || null };
  const ana = durum.kaynak, oteki = ana === "bulut" ? "dadamo" : "bulut";
  if (deger[ana]) return { kod: deger[ana], kaynak: ana, yedek: false, diger: deger[oteki] };
  if (deger[oteki]) return { kod: deger[oteki], kaynak: oteki, yedek: true, diger: null };
  return { kod: "n", kaynak: null, yedek: false, diger: null };
}

/** Kısa yol: yalnızca durum kodu ("s" | "y" | "z" | "n") */
function durumu(b, grup = durum.grup) {
  return durumBilgi(b, grup).kod;
}

function rozet(kod) {
  return `<span class="rozet ${kod}">${DURUM_AD[kod]}</span>`;
}

/** Sorguyla eşleşen kısmı <mark> ile vurgula (normalleştirilmiş eşleşmeyi orijinal metne eşler) */
function vurgula(ad, sorguN) {
  if (!sorguN) return kac(ad);
  const n = normal(ad);
  const yer = n.indexOf(sorguN);
  if (yer < 0) return kac(ad);
  // normal() harf sayısını değiştirmediği için konumlar orijinalle birebir örtüşür
  return kac(ad.slice(0, yer)) + "<mark>" + kac(ad.slice(yer, yer + sorguN.length)) + "</mark>" + kac(ad.slice(yer + sorguN.length));
}

/** Tek bir metnin sorguya puanı (0 = eşleşmedi) */
function puanla(metin, q, kelimeler) {
  if (metin === q || metin.replace(/\s*\(.*?\)/g, "") === q) return 4;  // tam eşleşme her zaman ilk ("kivi" -> Kivi)
  if (metin.startsWith(q)) return 3;                                   // "lebl" -> "leblebi"
  if (metin.split(/[\s/(),-]+/).some(k => k.startsWith(q))) return 2; // "eti" -> "dana eti"
  if (kelimeler.every(k => metin.includes(k))) return 1;              // "kuru incir" -> "incir (taze / kuru)"
  return 0;
}

/**
 * Arama: her besinin adını ve eş anlamlılarını puanla, en iyisini al, sırala.
 * Dönüş: [{ i: besin indeksi, es: eşleşen eş anlamlı (ad eşleştiyse null) }]
 */
function ara(sorgu) {
  const q = normal(sorgu);
  if (!q) return [];
  const kelimeler = q.split(/\s+/);
  const sonuc = [];
  for (const x of INDEKS) {
    let enIyi = 0, es = null;
    x.metinler.forEach((m, k) => {
      const p = puanla(m, q, kelimeler);
      if (p > enIyi) { enIyi = p; es = k === 0 ? null : BESINLER[x.i].es[k - 1]; }
    });
    if (!enIyi && kelimeler.every(k => x.en.includes(k))) enIyi = 1;  // İngilizce adı
    if (enIyi) sonuc.push({ i: x.i, p: enIyi, es });
  }
  sonuc.sort((a, b) => b.p - a.p || BESINLER[a.i].ad.localeCompare(BESINLER[b.i].ad, "tr"));
  return sonuc;
}

function besinSatiri(i, sorguN = "", es = null) {
  const b = BESINLER[i];
  const bilgi = durum.grup ? durumBilgi(b) : null;
  const parca = [es ? `“${kac(es)}” olarak` : "", kac(KAT[b.k].ad)];
  if (bilgi) {
    if (bilgi.yedek) parca.push(`<span class="kaynak-etiket">${KAYNAK_GORE[bilgi.kaynak]}</span>`);
    else if (bilgi.diger && bilgi.diger !== bilgi.kod)       // iki kaynak farklı söylüyor
      parca.push(`<span class="fark-etiket">${durum.kaynak === "bulut" ? "D'Adamo" : "Bulut"}: ${DURUM_AD[bilgi.diger]}</span>`);
  }
  return `<li data-i="${i}">
      <span class="emo">${KAT[b.k].emoji}</span>
      <span class="ad">${vurgula(b.ad, sorguN)}<small>${parca.filter(Boolean).join(" · ")}</small></span>
      ${bilgi ? rozet(bilgi.kod) : ""}
    </li>`;
}

// ---------- Kan grubu seçimi ----------
function grupSec(g) {
  durum.grup = g;
  depoYaz("kanGrubu", g);
  document.querySelectorAll(".ust .segment button").forEach(b =>
    b.setAttribute("aria-checked", String(b.dataset.grup === g)));
  ciz();
}

/** Grup seçilmemişse karşılama kartı göster; seçiliyse false döner */
function grupSorKarti() {
  if (durum.grup) return "";
  return `<div class="kart">
    <h2>Kan grubunuzu seçin</h2>
    <p class="soluk">Seçiminiz bu cihazda saklanır; üstteki düğmelerden istediğiniz zaman değiştirebilirsiniz.</p>
    <div class="dortlu">${GRUP_SIRA.map(g =>
      `<div class="n" data-sec="${g}" style="cursor:pointer;color:#fff;background:${GRUPLAR[g].renk}"><b>${g}</b>${GRUPLAR[g].kisa.split(" — ")[0]}</div>`).join("")}
    </div>
  </div>`;
}

// ---------- 1) ARA ----------
function cizAra() {
  const q = $("#arama").value;
  const qN = normal(q);
  const sonuc = ara(q);
  $("#ara-sonuc").innerHTML = sonuc.slice(0, 80).map(s => besinSatiri(s.i, qN, s.es)).join("") +
    (sonuc.length > 80 ? `<li class="bilgi-satir">İlk 80 sonuç gösteriliyor (toplam ${sonuc.length}). Aramayı daraltın.</li>` : "");

  if (q.trim() && !sonuc.length) {
    $("#ara-ozet").innerHTML = `<p class="bos">“${kac(q)}” kitabın listelerinde bulunamadı.<br>
      Daha kısa ya da farklı bir ad deneyin (ör. “köfte” yerine “dana eti”, “menemen” yerine “domates”).<br>
      Kitap yalnızca tek tek besinleri sınıflandırır; yemeklerde içindeki malzemelere bakın.</p>`;
    return;
  }
  if (q.trim()) { $("#ara-ozet").innerHTML = ""; return; }

  // Boş sorgu: grup özeti
  if (!durum.grup) { $("#ara-ozet").innerHTML = grupSorKarti(); return; }
  const say = { s: 0, y: 0, z: 0, n: 0 };
  BESINLER.forEach(b => { const k = durumu(b); if (say[k] !== undefined) say[k]++; });
  const G = GRUPLAR[durum.grup];
  $("#ara-ozet").innerHTML = `
    <div class="kart">
      <div class="grup-bas">
        <div class="grup-harf" style="background:${G.renk}">${durum.grup}</div>
        <div><h2>${G.ad}</h2><div class="soluk">${G.kisa}</div></div>
      </div>
      <div class="sayaclar">
        <button class="sayac s" data-git="s"><b>${say.s}</b>Şifa</button>
        <button class="sayac y" data-git="y"><b>${say.y}</b>Yenilebilir</button>
        <button class="sayac z" data-git="z"><b>${say.z}</b>Zararlı</button>
      </div>
      ${say.n ? `<p class="soluk">${say.n} besin için iki kitapta da bu kan grubuna ait bilgi yok.</p>` : ""}
      <p class="soluk">Bir besin adı yazın ya da yukarıdaki kutulara dokunarak listeye gidin.</p>
    </div>`;
}

// ---------- 2) LİSTE ----------
function cizListe() {
  document.querySelectorAll("#durum-filtre .cip").forEach(c =>
    c.classList.toggle("aktif", c.dataset.d === durum.filtre));
  if (!durum.grup) { $("#liste-govde").innerHTML = grupSorKarti(); return; }

  const html = KATEGORILER.map(k => {
    const ogeler = BESINLER.map((b, i) => i)
      .filter(i => BESINLER[i].k === k.id && (!durum.filtre || durumu(BESINLER[i]) === durum.filtre))
      .sort((a, b) => BESINLER[a].ad.localeCompare(BESINLER[b].ad, "tr"));
    if (!ogeler.length) return "";
    return `<details class="kat">
        <summary><span>${k.emoji}</span>${kac(k.ad)} <span class="sayi">${ogeler.length}</span></summary>
        <ul class="liste">${ogeler.map(i => besinSatiri(i)).join("")}</ul>
      </details>`;
  }).join("");
  $("#liste-govde").innerHTML = html || `<p class="bos">Bu filtrede besin yok.</p>`;
}

// ---------- 3) ÖĞÜN KONTROLÜ ----------
// Her besine kural denetimi için etiketler çıkar
// Kalıplar normal() ile Türkçe karakterleri sadeleştirilmiş adlara uygulanır ("İşkembe" -> "iskembe").
// JavaScript'in /i bayrağı Türkçe "İ"yi "i" ile eşleştiremediği için bu yol seçildi.
const KIRMIZI_ET = /dana|sigir|koyun|kuzu|keci eti|manda|geyik|ciger|yurek|uykuluk|karisik|tavsan|bobrek|iskembe|okuz/;
const YOGURT = /yogurt|ayran|kefir/;
const MEYVE_DEGIL = /limon|avokado/;   // limon ve avokado çeşni/sebze gibi kullanılır; "meyve ayrı" kuralına girmez

function etiketler(b) {
  const e = new Set();
  const n = normal(b.ad);
  if (b.k === "et") e.add(KIRMIZI_ET.test(n) ? "kirmizi" : "beyaz");
  if (b.k === "balik") e.add("balik");
  if (b.k === "sut" && !/yumurta/.test(n)) e.add("sut");
  if (b.k === "sut" && YOGURT.test(n)) e.add("yogurt");
  // Nişasta: bütün tahıllar (ekmek, pirinç, makarna, bulgur, kinoa…) ve patates
  if ((b.k === "tahil" && !/sutu/.test(n)) || (b.k === "sebze" && /patates/.test(n))) e.add("hamur");   // "pirinç sütü" içecek, nişasta sayılmaz
  if (b.k === "bakliyat" && !/soya (sutu|peyniri)/.test(n)) e.add("bakliyat");
  if (b.k === "meyve" && !MEYVE_DEGIL.test(n)) e.add("meyve");
  return e;
}

/** Kitabın birleştirme kurallarını öğündeki besinlere uygula */
function ogunDenetle(idxler) {
  const B = idxler.map(i => ({ b: BESINLER[i], e: etiketler(BESINLER[i]) }));
  const var_ = (t) => B.filter(x => x.e.has(t)).map(x => x.b.ad);
  const proteinEt = [...var_("kirmizi"), ...var_("beyaz"), ...var_("balik")];
  const bulgu = [];

  if (proteinEt.length && var_("hamur").length)
    bulgu.push(["kotu", "🍞", `<b>Et/balık + nişasta (ekmek, tahıl, patates)</b> (${kac(proteinEt.join(", "))} + ${kac(var_("hamur").join(", "))}). <b>Her iki kitap:</b> hayvansal protein ile ekmek/patates gibi nişasta birlikte yenmemeli; yanına yeşil sebze koyun (D'Adamo s. 255; Bulut s. 114, 207).`]);
  if (proteinEt.length && var_("sut").length)
    bulgu.push(["kotu", "🥛", `<b>Et/balık + süt ürünü</b> (${kac(proteinEt.join(", "))} + ${kac(var_("sut").join(", "))}). <b>Bulut'a göre:</b> süt ürünleri et ve balıkla birlikte yenmemeli; yoğurt ile et arasına en az 8 saat konmalı (s. 209, 243). D'Adamo bu kuralı vermez.`]);
  if (var_("bakliyat").length && var_("yogurt").length)
    bulgu.push(["kotu", "🫘", `<b>Bakliyat + yoğurt/ayran</b> (${kac(var_("bakliyat").join(", "))} + ${kac(var_("yogurt").join(", "))}). <b>Bulut'a göre:</b> nohut, kuru ve yeşil fasulye ile birlikte yoğurt ve ayran tüketilmemeli (s. 274). D'Adamo bu kuralı vermez.`]);
  if (["kirmizi", "beyaz", "balik"].filter(t => var_(t).length).length >= 2)   // herhangi iki farklı protein türü
    bulgu.push(["kotu", "🥩", `<b>Farklı et türleri karışmış (kırmızı et / beyaz et / balık).</b> <b>Bulut'a göre</b> kırmızı ve beyaz eti hazmettiren enzimler farklıdır; etler karıştırılmamalı (s. 113, 244).`]);
  const meyveler = var_("meyve");
  if (meyveler.length && B.some(x => !x.e.has("meyve")))
    bulgu.push(["not", "🍎", `<b>Meyve yemekle aynı öğünde.</b> <b>Bulut'a göre</b> meyveyi yemekten 40–50 dk önce veya en az 2 saat sonra, aç karnına yiyin (s. 233, 257).`]);
  if (meyveler.length > 1)
    bulgu.push(["not", "🍇", `<b>Birden fazla meyve.</b> <b>Bulut'a göre</b> farklı cins meyveler karıştırılmamalı; greyfurt–limon, vişne–kiraz gibi aynı cinsler hariç (s. 257).`]);

  return bulgu;
}

function cizOgun() {
  const tabak = $("#ogun-tabak"), sonuc = $("#ogun-sonuc");
  if (!durum.grup) { tabak.innerHTML = grupSorKarti(); sonuc.innerHTML = ""; return; }

  tabak.innerHTML = durum.ogun.length
    ? `<div class="tabak">${durum.ogun.map((i, s) => {
        const k = durumu(BESINLER[i]);
        return `<span class="oge ${k}">${KAT[BESINLER[i].k].emoji} ${kac(BESINLER[i].ad)}<button data-sil="${s}" aria-label="Çıkar">×</button></span>`;
      }).join("")}</div>`
    : `<p class="bos">Tabağınız boş. Yukarıdan besin ekleyin.</p>`;

  if (!durum.ogun.length) { sonuc.innerHTML = ""; return; }

  const satirlar = [];
  // 1) Seçili kan grubuna zararlı olanlar
  const zararli = durum.ogun.filter(i => durumu(BESINLER[i]) === "z").map(i => BESINLER[i].ad);
  if (zararli.length)
    satirlar.push(["kotu", "🩸", `<b>${durum.grup} grubu için zararlı:</b> ${kac(zararli.join(", "))}`]);
  // 2) Birleştirme kuralları
  satirlar.push(...ogunDenetle(durum.ogun));
  if (!satirlar.length)
    satirlar.push(["iyi", "✅", `Bu öğünde ${durum.grup} grubu için zararlı besin ya da kitabın yasakladığı bir birleşim görünmüyor.`]);

  const sifa = durum.ogun.filter(i => durumu(BESINLER[i]) === "s").map(i => BESINLER[i].ad);
  if (sifa.length && satirlar[0][0] !== "iyi")
    satirlar.push(["iyi", "🌿", `<b>Şifa olanlar:</b> ${kac(sifa.join(", "))}`]);

  sonuc.innerHTML = `<div class="bolum-baslik">Değerlendirme</div>` +
    satirlar.map(([t, ik, m]) => `<div class="uyari-satir ${t}"><span>${ik}</span><span>${m}</span></div>`).join("") +
    `<button class="kapat" id="ogun-temizle">Tabağı temizle</button>`;
}

function cizOgunOneri() {
  const q = $("#ogun-arama").value;
  $("#ogun-oneri").innerHTML = ara(q).slice(0, 8).map(s => besinSatiri(s.i, normal(q), s.es)).join("");
}

// ---------- 4) GRUBUM ----------
function cizGrup() {
  const kap = $("#g-grup");
  if (!durum.grup) { kap.innerHTML = grupSorKarti(); return; }
  const G = GRUPLAR[durum.grup];
  const tablo = (satirlar) => `<table class="etki">${satirlar.map(([a, b]) => `<tr><td>${kac(a)}</td><td>${kac(b)}</td></tr>`).join("")}</table>`;

  kap.innerHTML = `
    ${dadamoBolumu(durum.grup)}
    <div class="bolum-baslik">Can Boğazdan Çıkar'a göre (M. A. Bulut)</div>
    <div class="kart">
      <div class="grup-bas">
        <div class="grup-harf" style="background:${G.renk}">${durum.grup}</div>
        <div><h2>${G.ad}</h2><div class="soluk">${G.kisa}</div></div>
      </div>
      <p>${kac(G.tanitim)}</p>
      ${G.not ? `<p class="soluk">💡 ${kac(G.not)}</p>` : ""}
    </div>
    ${G.kiloAldiran.length ? `<div class="kart"><h3>⚠️ Kilo aldıran / sıkıntı veren</h3>${tablo(G.kiloAldiran)}</div>` : ""}
    ${G.yarayan.length ? `<div class="kart"><h3>✅ Yarayan</h3>${tablo(G.yarayan)}</div>` : ""}
    <div class="bolum-baslik">Kitaptaki listeler (6. bölüm)</div>
    <p class="aciklama">Bulut'un kitap metnindeki listeler aynen aktarılmıştır. Arama ve Liste sekmeleri ise öncelikli kaynak olarak <b>${KAYNAK_AD[durum.kaynak]}</b> kitabını esas alır (Hakkında ekranından değiştirilebilir); bu yüzden bazı besinlerde buradaki listelerden farklı sınıf görebilirsiniz.</p>
    ${G.listeler.map(l => `
      <details class="kat">
        <summary>${kac(l.baslik)}</summary>
        <div class="kart" style="box-shadow:none;margin:0">
          <div class="uclu">
            <div class="s"><b>Şifa olanlar</b>${kac(l.s)}</div>
            <div class="y"><b>Yenilebilir</b>${kac(l.y)}</div>
            <div class="z"><b>Zararlı</b>${kac(l.z)}</div>
          </div>
          ${l.not ? `<p class="soluk">📖 ${kac(l.not)}</p>` : ""}
        </div>
      </details>`).join("")}
    <div class="bolum-baslik">Kitabın diğer bölümlerinden ${durum.grup} grubu notları</div>
    <div class="kart"><ul class="madde">${G.ekNotlar.map(u => `<li>${kac(u)}</li>`).join("")}</ul></div>
    <div class="bolum-baslik">${durum.grup} grubu için sağlık uyarıları</div>
    <div class="kart"><ul class="madde">${G.uyarilar.map(u => `<li>${kac(u)}</li>`).join("")}</ul></div>`;
}

/** Grubum ekranının D'Adamo ("Eat Right for Your Type") bölümü */
function dadamoBolumu(g) {
  const D = DADAMO[g];
  const tablo2 = (satirlar) => `<table class="etki">${satirlar.map(([a, b]) => `<tr><td>${kac(a)}</td><td>${kac(b)}</td></tr>`).join("")}</table>`;
  const tablo3 = (satirlar, basliklar) => `<table class="etki uc"><tr>${basliklar.map(h => `<th>${h}</th>`).join("")}</tr>
      ${satirlar.map(r => `<tr>${r.map(h => `<td>${kac(h)}</td>`).join("")}</tr>`).join("")}</table>`;
  const madde = (liste) => `<ul class="madde">${liste.map(x => `<li>${kac(x)}</li>`).join("")}</ul>`;
  const kutu = (baslik, icerik, acik = false) =>
    `<details class="kat"${acik ? " open" : ""}><summary>${baslik}</summary><div class="kart" style="box-shadow:none;margin:0">${icerik}</div></details>`;
  return `
    <div class="bolum-baslik">D'Adamo'ya göre: ${g} grubu, “${kac(D.lakap)}”</div>
    <p class="aciklama">Peter J. D'Adamo, <i>Eat Right for Your Type</i> (${kac(D.sayfa)}). Bulut'un kitabındaki kilo listeleri bu kitaptan alınmıştır; bilgiler Türkçe özetlenmiştir.</p>
    ${kutu("🧬 Profil", `${madde(D.profil)}
        <p><b>Güçlü yanları:</b> ${kac(D.guclu)}</p>
        <p><b>Zayıf yanları:</b> ${kac(D.zayif)}</p>
        <p><b>Sağlık riskleri:</b> ${kac(D.riskler)}</p>
        <p><b>Beslenme biçimi:</b> ${kac(D.diyet)}</p>`, true)}
    ${kutu("⚖️ Kilo aldıran / verdiren besinler",
        `<h3 style="margin-top:0">Kilo aldıranlar</h3>${tablo2(D.kiloAldiran)}<h3>Kilo verdirenler</h3>${tablo2(D.kiloVerdiren)}`)}
    ${kutu("🍽️ Porsiyon ve sıklık",
        `<p class="soluk">Sıklık Avrupa kökenliler (Türkiye) için; parantez içi: (Afrika / Asya kökenli). Kitaba göre sıklık porsiyondan önemlidir.</p>
         ${tablo3(D.porsiyon, ["Besin", "Porsiyon", "Sıklık"])}`)}
    ${kutu("💊 Takviyeler (vitamin, mineral, bitki)",
        `<p><b>Odak:</b> ${D.takviyeOdak.map(kac).join(" · ")}</p>
         <h3>Faydalı</h3>${madde(D.takviyeFaydali)}
         ${D.takviyeDikkat.length ? `<h3>Dikkat / önerilmeyen</h3>${madde(D.takviyeDikkat)}` : ""}
         <div class="uyari-satir not"><span>⚕️</span><span>Takviye kullanmadan önce mutlaka hekiminize danışın; özellikle ilaç kullanıyor, hamile ya da emziriyorsanız.</span></div>`)}
    ${kutu("🩺 Hastalık bölümünden beslenme notları",
        `${madde(D.hastalikNotlari)}
         <div class="uyari-satir not"><span>⚕️</span><span>Bunlar kitabın iddialarıdır, bilimsel olarak kanıtlanmamıştır ve tanı/tedavi yerine geçmez. Kitabın ilaç, aşı ve ameliyat önerileri bilerek alınmamıştır.</span></div>`)}
    ${kutu("🏃 Stres ve egzersiz",
        `<p>${kac(D.egzersizNot)}</p>${tablo3(D.egzersiz, ["Egzersiz", "Süre", "Sıklık"])}`)}`;
}

// ---------- 5) KURALLAR ----------
function cizKural() {
  $("#g-kural").innerHTML = `
    <div class="bolum-baslik">Eat Right for Your Type (P. J. D'Adamo) · referans</div>
    <p class="aciklama">D'Adamo'nun kitabındaki soru-cevap bölümünden (s. 252–260) Türkçe özet.</p>
    ${DADAMO_GENEL.map((k, n) => `
      <div class="kart">
        <h3 style="margin-top:0">${n + 1}. ${kac(k.baslik)}</h3>
        <p>${kac(k.metin)}</p>
      </div>`).join("")}
    <div class="bolum-baslik">Can Boğazdan Çıkar (M. A. Bulut)</div>
    <p class="aciklama">Kitabın tüm kan grupları için önerdiği yeme-içme usulleri.</p>
    ${GENEL_KURALLAR.map((k, n) => `
      <div class="kart">
        <h3 style="margin-top:0">${n + 1}. ${kac(k.baslik)}</h3>
        <p>${kac(k.metin)}</p>
        <div class="soluk">Kitap s. ${k.sayfa}</div>
      </div>`).join("")}`;
}

// ---------- HAKKINDA ----------
function cizHakkinda() {
  const tablo = BESINLER.filter(b => !b.m && !b.dk).length;
  const metin = BESINLER.filter(b => b.m).length;
  const dadamoEsli = BESINLER.filter(b => b.d && !b.dk).length;
  const dadamoYeni = BESINLER.filter(b => b.dk).length;
  $("#g-hakkinda").innerHTML = `
    <div class="kart">
      <h2>Bu uygulama hakkında</h2>
      <p><b>1. kaynak:</b> Mehmet Ali Bulut, <b>“Can Boğazdan Çıkar – Kan Gruplarına Göre Beslenme”</b>, Hayat Yayınları. Kitabın sonundaki renkli besinler tablosundan ${tablo}, 6. bölümün metninden ${metin} besin.</p>
      <p><b>2. kaynak:</b> Peter J. D'Adamo, <b>“Eat Right for Your Type”</b> (İngiltere baskısı). ${dadamoEsli} besin için karşılaştırma değeri; Bulut'ta olmayan ${dadamoYeni} besin Türkçe adlarıyla eklendi. Bulut'un tablosu D'Adamo'nun listelerinden uyarlanmıştır; iki kitap bazı besinlerde farklıdır.</p>
      <h3>Öncelikli kaynak</h3>
      <p class="soluk">Varsayılan referans D'Adamo'dur: Bulut'un renkli tablosu D'Adamo'dan uyarlanmıştır ve kendi metniyle çeliştiği hücrelerde metin D'Adamo ile aynıdır. Seçili kitapta bilgi yoksa diğerininki etiketle gösterilir.</p>
      <div class="segment kaynak-sec" role="radiogroup" aria-label="Öncelikli kaynak">
        <button role="radio" data-kaynak="bulut" aria-checked="${durum.kaynak === "bulut"}">Can Boğazdan Çıkar</button>
        <button role="radio" data-kaynak="dadamo" aria-checked="${durum.kaynak === "dadamo"}">D'Adamo</button>
      </div>
      <div class="uclu">
        <div class="s"><b>Şifa</b>Kitapta “en faydalı besinler (şifa olanlar)” — tablodaki yeşil.</div>
        <div class="y"><b>Yenilebilir</b>“Gıda olanlar”: zararı yok, şifa da değil — tablodaki sarı.</div>
        <div class="z"><b>Zararlı</b>Bünyenin hazmedemediği / zor hazmettiği besinler — tablodaki kırmızı.</div>
      </div>
      <p class="soluk">“Bilgi yok”: kitap o kan grubu için bir şey söylemiyor.</p>
    </div>
    <div class="kart">
      <h3 style="margin-top:0">🧬 D'Adamo'nun temel fikri</h3>
      <p>Kitaba göre kan grupları insanlık tarihinde sırayla ortaya çıktı: 0 en eski avcı-toplayıcıların, A tarıma geçen yerleşik toplulukların, B göçebe toplulukların, AB ise A ile B'nin karışımıyla ortaya çıkan en yeni gruptur.</p>
      <p>Besinlerde bulunan <b>lektin</b> adlı proteinler bazı kan gruplarının hücreleriyle tepkimeye girip onları kümeleştirir (aglütinasyon), diğerlerinde girmez. D'Adamo bu yüzden aynı besinin bir grup için “ilaç” (şifa), başka bir grup için “zehir” (zararlı) olabileceğini, nötr besinlerin ise sadece “besin” olduğunu savunur. Bu iddia bilimsel olarak kanıtlanmamıştır (aşağıdaki uyarıya bakın).</p>
    </div>
    <div class="kart">
      <h3 style="margin-top:0">🚫 Bilerek dahil edilmeyenler</h3>
      <p>D'Adamo'nun kitabının ilaç, aşı, antibiyotik, ameliyat ve hastalık tedavisi bölümleri (s. 185–241) okunmuş fakat uygulamaya <b>alınmamıştır</b>: bu öneriler (ör. gebelerde grip aşısından kaçınma, yüksek doz A vitamini) güncel tıbbi kılavuzlarla çelişir ve zarar verebilir. Bu konularda yalnızca hekiminizin önerilerine uyun. D'Adamo'daki domuz ürünleri, bira ve şarap besin listesine eklenmemiştir (Bulut'un tablosundaki “Alkollü içkiler” maddesi, dört grup için de zararlı olarak korunmuştur).</p>
    </div>
    <div class="kart">
      <h3 style="margin-top:0">⚕️ Önemli uyarı</h3>
      <p>${kac(UYARI_METNI)}</p>
    </div>
    <div class="kart">
      <h3 style="margin-top:0">📱 iPhone'a uygulama olarak ekleme</h3>
      <ol class="madde"><li>Bu sayfayı Safari'de açın.</li><li>Alttaki <b>Paylaş</b> (□↑) düğmesine dokunun.</li><li><b>Ana Ekrana Ekle</b>'yi seçin.</li></ol>
      <p class="soluk">Bir kez açıldıktan sonra internet olmadan da çalışır.</p>
    </div>
    <button class="kapat" id="hakkinda-kapat">Geri dön</button>`;
}

// ---------- Besin detayı (alt sayfa) ----------
// Detay kapanınca odağın döneceği öğe. Metin kutusuysa geri verilmez (iPhone'da klavye yeniden açılmasın).
let detayOncekiOdak = null;
const METIN_KUTUSU = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");

function detayAc(i) {
  const b = BESINLER[i];
  $("#detay").innerHTML = `
    <div class="tutamac"></div>
    <div class="soluk">${KAT[b.k].emoji} ${kac(KAT[b.k].ad)}</div>
    <h2 id="detay-ad">${kac(b.ad)}</h2>
    ${b.en ? `<div class="soluk">${kac(b.en)}</div>` : ""}
    ${(() => {
        const bulut = kaynakSatiri("Can Boğazdan Çıkar", "M. A. Bulut", b.dk ? null : b.g,
          b.m ? "6. bölüm metni (tabloda yok)" : "kitabın sonundaki renkli tablo");
        const dadamo = kaynakSatiri("Eat Right for Your Type", "P. J. D'Adamo · referans", b.d || null, "kan grubu besin listeleri");
        return durum.kaynak === "dadamo" ? dadamo + bulut : bulut + dadamo;
      })()}
    ${b.bc ? `<div class="uyari-satir not"><span>🖨️</span><span>Bulut'un renkli tablosu <b>${b.bc.join(", ")}</b> grubunda kendi kitabının metniyle çelişiyor; metin D'Adamo ile aynı sınıfı veriyor. Muhtemel baskı/aktarım hatası.</span></div>` : ""}
    ${farkNotu(b)}
    ${b.not ? `<div class="uyari-satir not"><span>📖</span><span><b>Bulut:</b> ${kac(b.not)}</span></div>` : ""}
    ${b.nd ? `<div class="uyari-satir not"><span>📘</span><span><b>D'Adamo:</b> ${kac(b.nd)}</span></div>` : ""}
    ${b.es ? `<p class="soluk">Diğer adlarla arama: ${b.es.map(kac).join(", ")}</p>` : ""}
    <p class="soluk">“Bilgi yok”: o kitap bu besin için o kan grubuna bir şey söylemiyor.</p>
    <button class="birincil" data-ogune="${i}">🍽️ Öğüne ekle</button>
    <button class="kapat" id="detay-kapat">Kapat</button>`;
  const aktif = document.activeElement;
  if (METIN_KUTUSU(aktif)) aktif.blur();                // açık klavyeyi kapat
  detayOncekiOdak = METIN_KUTUSU(aktif) ? null : aktif; // kapanınca odağı geri vermek için
  $("#detay").hidden = false;
  document.body.style.overflow = "hidden";              // arka plan kaymasın
  const baslik = $("#detay-ad"); baslik.setAttribute("tabindex", "-1"); baslik.focus();
  $("#perde").hidden = false;
}
function detayKapat() {
  if ($("#detay").hidden) return;
  $("#detay").hidden = true; $("#perde").hidden = true;
  document.body.style.overflow = "";
  if (detayOncekiOdak && document.contains(detayOncekiOdak)) detayOncekiOdak.focus();
  else if (document.activeElement && $("#detay").contains(document.activeElement)) document.activeElement.blur();  // gizli öğede odak kalmasın
}

/** Detay sayfasında bir kaynağın 4 grup değerini gösteren satır (değer yoksa "listede yok" yazar) */
function kaynakSatiri(kitap, yazar, degerler, aciklama) {
  if (!degerler || degerler.every(x => !x))
    return `<div class="kaynak-baslik">${kac(kitap)} <span>· ${kac(yazar)}</span></div>
            <p class="soluk" style="margin:4px 0 10px">Bu kitapta bu besin yer almıyor.</p>`;
  return `<div class="kaynak-baslik">${kac(kitap)} <span>· ${kac(yazar)} · ${kac(aciklama)}</span></div>
    <div class="dortlu">${GRUP_SIRA.map((g, i) => {
      const k = degerler[i] || "n";
      return `<div class="${k}${g === durum.grup ? " secili" : ""}"><b>${g}</b>${DURUM_AD[k]}</div>`;
    }).join("")}</div>`;
}

/** İki kitap aynı besin için farklı sınıf veriyorsa hangi gruplarda farklı olduğunu söyle */
function farkNotu(b) {
  if (!b.d || b.dk) return "";
  const farkli = GRUP_SIRA.filter((g, i) => b.g[i] && b.d[i] && b.g[i] !== b.d[i]);
  if (!farkli.length) return "";
  return `<div class="uyari-satir not"><span>⚖️</span><span>İki kitap ${farkli.join(", ")} grubu için farklı sınıf veriyor.
    Uygulama öncelik olarak <b>${KAYNAK_AD[durum.kaynak]}</b> kitabını kullanıyor (Hakkında ekranından değiştirilebilir).</span></div>`;
}

// ---------- Sekmeler ----------
const BASLIK = { ara: "Ara", liste: "Liste", ogun: "Öğün kontrolü", grup: "Grubum", kural: "Genel kurallar", hakkinda: "Hakkında" };

function sekmeyeGit(ad) {
  durum.sekme = ad;
  document.querySelectorAll(".gorunum").forEach(s => s.hidden = s.id !== "g-" + ad);
  document.querySelectorAll(".sekmeler button").forEach(b => b.classList.toggle("aktif", b.dataset.hedef === ad));
  $("#baslik").textContent = BASLIK[ad];
  ciz();
  window.scrollTo(0, 0);
}

/** Yalnız görünen sekmeyi yeniden çiz */
function ciz() {
  ({ ara: cizAra, liste: cizListe, ogun: () => { cizOgun(); cizOgunOneri(); }, grup: cizGrup,
     kural: cizKural, hakkinda: cizHakkinda })[durum.sekme]();
}

// ---------- Olaylar ----------
// Olay delegasyonu: tek dinleyici, data-* niteliklerine bakarak ne yapılacağına karar verir.
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-kaynak],[data-grup],[data-sec],[data-hedef],[data-git],[data-d],[data-sil],[data-ogune],li[data-i],#perde,#detay-kapat,#hakkinda-dugme,#hakkinda-kapat,#ogun-temizle");
  if (!t) return;

  if (t.dataset.kaynak) {                              // öncelikli kitap seçimi (Hakkında)
    durum.kaynak = t.dataset.kaynak;
    depoYaz("kaynak", durum.kaynak);
    return cizHakkinda();
  }
  if (t.dataset.grup) return grupSec(t.dataset.grup);
  if (t.dataset.sec) return grupSec(t.dataset.sec);
  if (t.dataset.hedef) return sekmeyeGit(t.dataset.hedef);
  if (t.dataset.git) { durum.filtre = t.dataset.git; return sekmeyeGit("liste"); }
  if (t.dataset.d !== undefined && t.classList.contains("cip")) { durum.filtre = t.dataset.d; return cizListe(); }
  if (t.dataset.sil !== undefined) { durum.ogun.splice(+t.dataset.sil, 1); return cizOgun(); }
  if (t.dataset.ogune !== undefined) {
    const i = +t.dataset.ogune;
    if (!durum.ogun.includes(i)) durum.ogun.push(i);
    detayKapat();
    return sekmeyeGit("ogun");
  }
  if (t.matches("li[data-i]")) {
    const i = +t.dataset.i;
    // Öğün önerilerinden seçilirse doğrudan tabağa ekle
    if (t.closest("#ogun-oneri")) {
      if (!durum.ogun.includes(i)) durum.ogun.push(i);
      $("#ogun-arama").value = "";
      cizOgunOneri(); return cizOgun();
    }
    return detayAc(i);
  }
  if (t.id === "perde" || t.id === "detay-kapat") return detayKapat();
  if (t.id === "hakkinda-dugme") return sekmeyeGit("hakkinda");
  if (t.id === "hakkinda-kapat") return sekmeyeGit("ara");
  if (t.id === "ogun-temizle") { durum.ogun = []; return cizOgun(); }
});

$("#arama").addEventListener("input", cizAra);
$("#ogun-arama").addEventListener("input", cizOgunOneri);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") detayKapat(); });

// ---------- Başlat ----------
document.querySelectorAll(".ust .segment button").forEach(b =>
  b.setAttribute("aria-checked", String(b.dataset.grup === durum.grup)));
ciz();

// Service Worker: çevrimdışı çalışma (yalnız https veya localhost'ta çalışır)
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
  // Yeni sürüm devreye girince (controllerchange) sayfayı bir kez yenile: telefonda açık duran eski sürüm kalmasın.
  // İlk kurulumda (önceden kontrol eden bir sürüm yokken) yenileme yapılmaz.
  const oncekiSurumVardi = !!navigator.serviceWorker.controller;
  let yenilendi = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!oncekiSurumVardi || yenilendi) return;
    yenilendi = true;
    location.reload();
  });
}
