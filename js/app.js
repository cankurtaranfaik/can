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

// ---------- Uygulama durumu ----------
const durum = {
  grup: localStorage.getItem("kanGrubu"),   // ilk açılışta null -> kullanıcıya sorulur
  sekme: "ara",
  filtre: "s",
  ogun: [],                                 // öğüne eklenen besinlerin BESINLER indeksleri
};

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

/** Bir besinin seçili gruptaki durum kodu ("s" | "y" | "z" | "n") */
function durumu(b, grup = durum.grup) {
  return b.g[GRUP_IDX[grup]] || "n";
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
  const kod = durum.grup ? durumu(b) : null;
  const alt = es ? `“${kac(es)}” olarak · ${kac(KAT[b.k].ad)}` : kac(KAT[b.k].ad);
  return `<li data-i="${i}">
      <span class="emo">${KAT[b.k].emoji}</span>
      <span class="ad">${vurgula(b.ad, sorguN)}<small>${alt}${b.m ? " · kitap metni" : ""}</small></span>
      ${kod ? rozet(kod) : ""}
    </li>`;
}

// ---------- Kan grubu seçimi ----------
function grupSec(g) {
  durum.grup = g;
  localStorage.setItem("kanGrubu", g);
  document.querySelectorAll(".segment button").forEach(b =>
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
  $("#ara-sonuc").innerHTML = sonuc.slice(0, 80).map(s => besinSatiri(s.i, qN, s.es)).join("");

  if (q.trim() && !sonuc.length) {
    $("#ara-ozet").innerHTML = `<p class="bos">“${kac(q)}” kitabın listelerinde bulunamadı.<br>
      Daha kısa ya da farklı bir ad deneyin (ör. “köfte” yerine “dana eti”, “menemen” yerine “domates”).<br>
      Kitap yalnızca tek tek besinleri sınıflandırır; yemeklerde içindeki malzemelere bakın.</p>`;
    return;
  }
  if (q.trim()) { $("#ara-ozet").innerHTML = ""; return; }

  // Boş sorgu: grup özeti
  if (!durum.grup) { $("#ara-ozet").innerHTML = grupSorKarti(); return; }
  const say = { s: 0, y: 0, z: 0 };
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
const KIRMIZI_ET = /dana|sığır|koyun|kuzu|keçi eti|manda|geyik|deve|ciğer|yürek|uykuluk|karışık|tavşan/i;
const HAMUR = /ekme|unu|un ürün|makarna|bulgur|kuskus|irmik|buğday|glüten/i;
const YOGURT = /yoğurt|ayran|kefir/i;

function etiketler(b) {
  const e = new Set();
  if (b.k === "et") e.add(KIRMIZI_ET.test(b.ad) ? "kirmizi" : "beyaz");
  if (b.k === "balik") e.add("balik");
  if (b.k === "sut" && !/yumurta/i.test(b.ad)) e.add("sut");
  if (b.k === "sut" && YOGURT.test(b.ad)) e.add("yogurt");
  if (b.k === "tahil" && HAMUR.test(b.ad)) e.add("hamur");
  if (b.k === "bakliyat" && !/soya (sütü|peyniri)/i.test(b.ad)) e.add("bakliyat");
  if (b.k === "meyve") e.add("meyve");
  return e;
}

/** Kitabın birleştirme kurallarını öğündeki besinlere uygula */
function ogunDenetle(idxler) {
  const B = idxler.map(i => ({ b: BESINLER[i], e: etiketler(BESINLER[i]) }));
  const var_ = (t) => B.filter(x => x.e.has(t)).map(x => x.b.ad);
  const proteinEt = [...var_("kirmizi"), ...var_("beyaz"), ...var_("balik")];
  const bulgu = [];

  if (proteinEt.length && var_("hamur").length)
    bulgu.push(["kotu", "🍞", `<b>Et/balık + ekmek-hamur</b> (${kac(proteinEt.join(", "))} + ${kac(var_("hamur").join(", "))}). Kitap: “Et asla ekmekle yenmemeli; illa yenecekse ekmek et suyuna batırılmalı.” (s. 114, 207)`]);
  if (proteinEt.length && var_("sut").length)
    bulgu.push(["kotu", "🥛", `<b>Et/balık + süt ürünü</b> (${kac(proteinEt.join(", "))} + ${kac(var_("sut").join(", "))}). Kitap: süt ürünleri et ve balıkla birlikte yenmemeli; yoğurt ile et arasına en az 8 saat konmalı. (s. 209, 243)`]);
  if (var_("bakliyat").length && var_("yogurt").length)
    bulgu.push(["kotu", "🫘", `<b>Bakliyat + yoğurt/ayran</b> (${kac(var_("bakliyat").join(", "))} + ${kac(var_("yogurt").join(", "))}). Kitap: “Nohut, kuru ve yeşil fasulye ile birlikte zinhar yoğurt ve ayran tüketmeyin!” (s. 274)`]);
  if (var_("kirmizi").length && (var_("beyaz").length || var_("balik").length))
    bulgu.push(["kotu", "🥩", `<b>Farklı et türleri karışmış.</b> Kırmızı eti ve beyaz eti hazmettiren enzimler farklıdır; etler karıştırılmamalı. (s. 113, 244)`]);
  const meyveler = var_("meyve");
  if (meyveler.length && B.some(x => !x.e.has("meyve")))
    bulgu.push(["not", "🍎", `<b>Meyve yemekle aynı öğünde.</b> Meyveyi yemekten 40–50 dk önce veya en az 2 saat sonra, aç karnına yiyin. (s. 233, 257)`]);
  if (meyveler.length > 1)
    bulgu.push(["not", "🍇", `<b>Birden fazla meyve.</b> Farklı cins meyveler karıştırılmamalı (greyfurt–limon, vişne–kiraz gibi aynı cinsler hariç). (s. 257)`]);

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
    <p class="aciklama">Kitabın metnindeki listeler aynen aktarılmıştır. Arama ve Liste sekmeleri kitabın sonundaki renkli tabloyu esas alır; ikisi bazı besinlerde farklı olabilir.</p>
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
    <div class="bolum-baslik">${durum.grup} grubu için sağlık uyarıları</div>
    <div class="kart"><ul class="madde">${G.uyarilar.map(u => `<li>${kac(u)}</li>`).join("")}</ul></div>`;
}

// ---------- 5) KURALLAR ----------
function cizKural() {
  $("#g-kural").innerHTML = `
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
  const tablo = BESINLER.filter(b => !b.m).length;
  $("#g-hakkinda").innerHTML = `
    <div class="kart">
      <h2>Bu uygulama hakkında</h2>
      <p>Kaynak: <b>Mehmet Ali Bulut, “Can Boğazdan Çıkar – Kan Gruplarına Göre Beslenme”</b>, Hayat Yayınları.</p>
      <p>Besin durumları kitabın sonundaki renkli <b>“Kan Gruplarına Göre Besinler Tablosu”</b>ndan (${tablo} besin) ve 6. bölümün metninden (bitki çayları vb.) alınmıştır.</p>
      <div class="uclu">
        <div class="s"><b>Şifa</b>Kitapta “en faydalı besinler (şifa olanlar)” — tablodaki yeşil.</div>
        <div class="y"><b>Yenilebilir</b>“Gıda olanlar”: zararı yok, şifa da değil — tablodaki sarı.</div>
        <div class="z"><b>Zararlı</b>Bünyenin hazmedemediği / zor hazmettiği besinler — tablodaki kırmızı.</div>
      </div>
      <p class="soluk">“Bilgi yok”: kitap o kan grubu için bir şey söylemiyor.</p>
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
function detayAc(i) {
  const b = BESINLER[i];
  $("#detay").innerHTML = `
    <div class="tutamac"></div>
    <div class="soluk">${KAT[b.k].emoji} ${kac(KAT[b.k].ad)}</div>
    <h2 id="detay-ad">${kac(b.ad)}</h2>
    ${b.en ? `<div class="soluk">${kac(b.en)}</div>` : ""}
    <div class="dortlu">${GRUP_SIRA.map(g => {
      const k = durumu(b, g);
      return `<div class="${k}${g === durum.grup ? " secili" : ""}"><b>${g}</b>${DURUM_AD[k]}</div>`;
    }).join("")}</div>
    ${b.not ? `<div class="uyari-satir not"><span>📖</span><span>${kac(b.not)}</span></div>` : ""}
    ${b.es ? `<p class="soluk">Diğer adlarla arama: ${b.es.map(kac).join(", ")}</p>` : ""}
    ${b.g.includes(null) ? `<p class="soluk">“Bilgi yok”: kitap bu besin için o kan grubuna bir şey söylemiyor.</p>` : ""}
    <p class="soluk">Kaynak: ${b.m ? "kitabın 6. bölüm metni (tabloda yer almıyor)" : "kitabın sonundaki renkli besinler tablosu"}.</p>
    <button class="birincil" data-ogune="${i}">🍽️ Öğüne ekle</button>
    <button class="kapat" id="detay-kapat">Kapat</button>`;
  $("#detay").hidden = false;
  $("#perde").hidden = false;
}
function detayKapat() { $("#detay").hidden = true; $("#perde").hidden = true; }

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
  const t = e.target.closest("[data-grup],[data-sec],[data-hedef],[data-git],[data-d],[data-sil],[data-ogune],li[data-i],#perde,#detay-kapat,#hakkinda-dugme,#hakkinda-kapat,#ogun-temizle");
  if (!t) return;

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
document.querySelectorAll(".segment button").forEach(b =>
  b.setAttribute("aria-checked", String(b.dataset.grup === durum.grup)));
ciz();

// Service Worker: çevrimdışı çalışma (yalnız https veya localhost'ta çalışır)
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
