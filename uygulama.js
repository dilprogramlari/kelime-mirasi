/* Kelime Mirası – her gün üç kelime. Veri: veri.js (window.KM). Kayıt: localStorage. */
(function () {
  "use strict";
  var KM = window.KM, ANAHTAR = "kelimeMirasi.v1";
  var KEL = {}; KM.kelimeler.forEach(function (k) { KEL[k.id] = k; });
  var ANA = KM.kelimeler.filter(function (k) { return k.kaynak === "ana"; });
  var EKLENEN = KM.kelimeler.filter(function (k) { return k.kaynak === "eklenen"; });
  var GUNSAY = KM.gunler.length;
  var ARALIK = [0, 0, 1, 2, 4, 8, 16, 32]; // kutu → kaç gün sonra sorulur
  var $ana = document.getElementById("ana");
  /* "Bize Yazın" Google Formu (sahibin hesabında). Boşsa ilgili düğmeler görünmez. kelime: KELIME yerine kelime konur. */
  var FORM = { adres: "https://docs.google.com/forms/d/e/1FAIpQLSeuSCH2P_x5XPhgyOiDm8ZpHlH_c7hMmn-Hm3PxMeN4ePvjJg/viewform", kelime: "https://docs.google.com/forms/d/e/1FAIpQLSeuSCH2P_x5XPhgyOiDm8ZpHlH_c7hMmn-Hm3PxMeN4ePvjJg/viewform?usp=pp_url&entry.708250724=%F0%9F%93%9D+Kelime+%C3%B6nermek+istiyorum&entry.838904751=KELIME" };
  function formKelime(w) { return FORM.kelime ? FORM.kelime.replace("KELIME", encodeURIComponent(w)) : FORM.adres; }

  /* ---------- kayıt ---------- */
  function yukle() {
    var d; try { d = JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { d = {}; }
    d.tamam = d.tamam || {}; d.kutu = d.kutu || {}; d.istekler = d.istekler || [];
    d.gorulen = d.gorulen || {}; d.ayar = d.ayar || { saat: "09:00", olcek: 1 };
    d.sinav = d.sinav || { dogru: 0, yanlis: 0 };
    return d;
  }
  var S = yukle();
  function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(S)); } catch (e) { bildir("Kayıt yapılamadı (tarayıcı izin vermiyor)."); } }

  /* ---------- yardımcılar ---------- */
  function bugun() { var t = new Date(); return t.getFullYear() + "-" + p2(t.getMonth() + 1) + "-" + p2(t.getDate()); }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function gunFark(a, b) { return Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function osm(s, cls) { return '<span class="osm ' + (cls || "") + '" lang="ota" dir="rtl">' + esc(s) + "</span>"; }
  function karistir(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function bildir(m) { var b = document.getElementById("bildirim"); b.textContent = m; b.hidden = false; clearTimeout(bildir.t); bildir.t = setTimeout(function () { b.hidden = true; }, 2600); }
  function norm(s) { return String(s).toLocaleLowerCase("tr").replace(/[âáà]/g, "a").replace(/[îí]/g, "i").replace(/[ûú]/g, "u").replace(/[’'`\-\s]/g, ""); }
  function slug(s) {
    return String(s).toLocaleLowerCase("tr").replace(/â/g, "a").replace(/î/g, "i").replace(/û/g, "u").replace(/ı/g, "i").replace(/ö/g, "o")
      .replace(/ü/g, "u").replace(/ç/g, "c").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/['’ ]/g, "_").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  function kelimeBul(yazi) { var n = norm(yazi); return KM.kelimeler.filter(function (k) { return norm(k.kelime) === n || norm(k.kelime.split(" ")[0]) === n; })[0]; }
  function gunuBul(id) { for (var i = 0; i < GUNSAY; i++) if (KM.gunler[i].indexOf(id) >= 0) return i + 1; return 0; }

  /* ---------- sesli okuma ---------- */
  var sesler = [];
  function sesYukle() { if (window.speechSynthesis) sesler = speechSynthesis.getVoices().filter(function (v) { return /^tr/i.test(v.lang); }); }
  if (window.speechSynthesis) { sesYukle(); speechSynthesis.onvoiceschanged = sesYukle; }
  function oku(metin) {
    if (!window.speechSynthesis) { bildir("Bu cihazda sesli okuma yok."); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(metin); u.lang = "tr-TR"; u.rate = 0.85;
    if (sesler.length) u.voice = sesler.filter(function (v) { return /yelda/i.test(v.name); })[0] || sesler[0];
    speechSynthesis.speak(u);
  }
  var calan = null;
  function sesAttr(k, tur) { var t = KM.sesli && KM.sesli[k.id]; return (t && (t === 1 || String(t).indexOf(tur) >= 0)) ? ' data-ses="ses/' + k.id + '-' + tur + '.m4a"' : ""; }
  function cal(yol, yedek) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (calan) { calan.pause(); calan = null; }
    var a = new Audio(yol); calan = a;
    a.onerror = function () { if (calan === a) { calan = null; oku(yedek); } };
    var p = a.play(); if (p && p.catch) p.catch(function () { if (calan === a) { calan = null; oku(yedek); } });
  }
  function okunusMetni(k) { return k.okunus.replace(/-/g, "").replace(/['’]/g, ""); }

  /* ---------- gün mantığı ---------- */
  function sonTamam() { var m = 0; Object.keys(S.tamam).forEach(function (g) { m = Math.max(m, +g); }); return m; }
  function aktifGun() {
    // Sıradaki gün = henüz tamamlanmamış ilk gün. Bugün bir gün bitirildiyse (ve "devam" denmediyse) o gün gösterilir.
    var t = bugun(), bugunBiten = 0, ilk = 0;
    Object.keys(S.tamam).forEach(function (g) { if (S.tamam[g] === t) bugunBiten = Math.max(bugunBiten, +g); });
    for (var i = 1; i <= GUNSAY; i++) if (!S.tamam[i]) { ilk = i; break; }
    if (bugunBiten && S.izin !== t) return bugunBiten;
    return ilk || GUNSAY;
  }
  function gunuTamamla(n) {
    var t = bugun();
    S.tamam[n] = S.tamam[n] || t; S.izin = null;
    KM.gunler[n - 1].forEach(function (id) { if (!S.kutu[id]) S.kutu[id] = { k: 1, son: t }; });
    bekleyenEklenen().forEach(function (k) { S.gorulen[k.id] = t; if (!S.kutu[k.id]) S.kutu[k.id] = { k: 1, son: t }; });
    kaydet();
  }
  function bekleyenEklenen() { return EKLENEN.filter(function (k) { return !S.gorulen[k.id]; }); }
  function vadesiGelen() {
    var t = bugun();
    return Object.keys(S.kutu).filter(function (id) { var x = S.kutu[id]; return KEL[id] && gunFark(x.son, t) >= ARALIK[x.k]; })
      .sort(function (a, b) { return S.kutu[a].k - S.kutu[b].k; });
  }
  function seri() {
    var tarihler = {}; Object.keys(S.tamam).forEach(function (g) { tarihler[S.tamam[g]] = 1; });
    var n = 0, d = new Date(); if (!tarihler[bugun()]) d.setDate(d.getDate() - 1);
    while (true) { var s = d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); if (!tarihler[s]) break; n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------- kelime kartı ---------- */
  function kart(k, baslik) {
    var c = k.cumle;
    return '<article class="kart">' +
      '<div class="kart-ust"><div>' + (baslik ? '<div class="sira">' + esc(baslik) + "</div>" : "") +
      '<div class="kelime">' + esc(k.kelime) + ' <button class="ses" data-oku="' + esc(okunusMetni(k)) + '"' + sesAttr(k, "k") + ' title="Okunuşunu dinle" aria-label="Okunuşunu dinle">🔊</button></div>' +
      '<div class="okunus">Okunuşu: <b>' + esc(k.okunus) + "</b></div>" +
      '<div><span class="etiket">' + esc(k.koken) + '</span><span class="etiket">' + esc(k.tur) + "</span></div></div>" +
      '<div>' + osm(k.osmanlica, "kelime-osm") + "</div></div>" +
      '<div class="anlam">Bugünkü karşılığı: <b>' + esc(k.anlam) + "</b></div>" +
      '<p class="not"><i>Kökeni:</i> ' + esc(k.koken_not) + "</p>" +
      '<p class="not"><i>Kullanımı:</i> ' + esc(k.aciklama) + "</p>" +
      '<div class="cumle"><span class="bas">Örnek cümle — Osmanlıca</span>' + osm(c.osmanlica) +
      '<span class="bas">Okunuşu</span><div class="lat">' + esc(c.latin) + ' <button class="ses" data-oku="' + esc(c.latin) + '"' + sesAttr(k, "c") + ' aria-label="Cümleyi dinle">🔊</button></div>' +
      '<span class="bas">Bugünkü Türkçeyle</span><div class="bugun">' + esc(c.gunumuz) + "</div></div>" +
      "</article>";
  }

  /* ---------- sayfalar ---------- */
  function sayfaBugun(n) {
    var akt = aktifGun(); n = n || akt;
    var bitti = !!S.tamam[n], kelimeler = KM.gunler[n - 1].map(function (id) { return KEL[id]; });
    var ekl = (n === akt) ? bekleyenEklenen() : [];
    var h = '<div class="gunbar"><div><h1>' + (n === akt ? "Bugünün kelimeleri" : n + ". günün kelimeleri") + "</h1>" +
      '<p class="alt">' + n + ". gün / " + GUNSAY + " · " + ANA.length + " kelimelik yolculuk</p></div><div>" +
      '<button class="btn" data-git="' + (n - 1) + '" ' + (n <= 1 ? "disabled" : "") + '>‹ Önceki gün</button> ' +
      '<button class="btn" data-git="' + (n + 1) + '" ' + (n >= GUNSAY ? "disabled" : "") + ">Sonraki gün ›</button></div></div>" +
      '<div class="ilerleme-cubuk"><i style="width:' + Math.round(100 * Object.keys(S.tamam).length / GUNSAY) + '%"></i></div>';
    if (n > akt && !bitti) h += '<p class="kutu-not">Bu günün sırası henüz gelmedi. İstersen şimdiden okuyup tamamlayabilirsin; sıradaki gün: <a href="#gun/' + akt + '">' + akt + '. gün</a>.</p>';
    kelimeler.forEach(function (k, i) { h += kart(k, (i + 1) + ". kelime"); });
    ekl.forEach(function (k) { h += kart(k, "Senin eklediğin kelime"); });
    h += '<div class="tamam-kutu">';
    if (bitti) {
      h += '<p><span class="rozet">✓ Bu günü tamamladın</span></p>';
      if (n === akt && n < GUNSAY && S.tamam[n] === bugun()) h += '<p class="ipucu">Yarın yeni üç kelime gelecek. İstersen şimdiden devam edebilirsin.</p><button class="btn" id="ileri">Bir sonraki güne geç</button> ';
      var v = vadesiGelen().length; if (v) h += '<a class="btn dolu" href="#tekrar" style="text-decoration:none">🔁 Tekrar et (' + v + ")</a>";
    } else {
      h += '<button class="btn dolu" id="tamamla">✓ Öğrendim, bu günü tamamla</button><p class="ipucu">Tamamladığın kelimeler tekrar listesine girer; 1, 2, 4, 8… gün arayla yeniden sorulur.</p>';
    }
    h += '<p><button class="btn kucuk" id="paylas">Bu günün kelimelerini paylaş</button> <button class="btn kucuk" onclick="print()">Yazdır</button></p></div>';
    $ana.innerHTML = h;
    var t = document.getElementById("tamamla");
    if (t) t.onclick = function () { gunuTamamla(n); bildir("Tebrikler! " + n + ". gün tamamlandı."); sayfaBugun(n); scrollTo(0, document.body.scrollHeight); };
    var il = document.getElementById("ileri");
    if (il) il.onclick = function () { S.izin = bugun(); kaydet(); location.hash = "#bugun"; sayfaBugun(); scrollTo(0, 0); };
    document.getElementById("paylas").onclick = function () { paylas(kelimeler.concat(ekl), n); };
  }

  function paylas(liste, n) {
    var m = "Kelime Mirası – " + n + ". gün\n\n" + liste.map(function (k) {
      return "• " + k.kelime + " (" + k.osmanlica + ") — " + k.anlam + "\n  " + k.cumle.latin + "\n  " + k.cumle.osmanlica + "\n  Bugün: " + k.cumle.gunumuz;
    }).join("\n\n");
    if (navigator.share) navigator.share({ title: "Kelime Mirası", text: m }).catch(function () {});
    else kopyala(m, "Metin kopyalandı; istediğin yere yapıştırabilirsin.");
  }
  function kopyala(m, ileti) {
    function eski() { var t = document.createElement("textarea"); t.value = m; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); bildir(ileti); } catch (e) { bildir("Kopyalanamadı."); } t.remove(); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(m).then(function () { bildir(ileti); }, eski); else eski();
  }

  /* --- tekrar / sınav --- */
  var oturum = null;
  function sayfaTekrar() {
    if (!Object.keys(S.kutu).length) {
      $ana.innerHTML = '<h1>Tekrar</h1><div class="kart"><p>Henüz tekrar edilecek kelime yok. Önce <a href="#bugun">bugünün kelimelerini</a> öğrenip günü tamamla.</p></div>'; return;
    }
    var vade = vadesiGelen();
    if (!oturum) {
      var h = "<h1>Tekrar</h1><p class=\"alt\">Aralıklı tekrar: bildiğin kelime daha seyrek, bilemediğin ertesi gün yeniden sorulur.</p>";
      h += '<div class="kart"><p>Bugün sorulacak kelime: <b>' + vade.length + "</b></p>" +
        (vade.length ? '<button class="btn dolu" id="basla">Tekrara başla</button> ' : "<p>Bugünkü tekrarların bitti. 👏</p>") +
        '<button class="btn" id="serbest">Serbest alıştırma (karışık 10 soru)</button></div>';
      $ana.innerHTML = h;
      var b = document.getElementById("basla"); if (b) b.onclick = function () { oturumBaslat(vade.slice(0, 15), true); };
      document.getElementById("serbest").onclick = function () { oturumBaslat(karistir(Object.keys(S.kutu)).slice(0, 10), false); };
      return;
    }
    soruGoster();
  }
  function oturumBaslat(ids, sayilsin) { oturum = { sira: karistir(ids), i: 0, d: 0, y: 0, sayilsin: sayilsin, tekrar: {} }; soruGoster(); }
  function soruGoster() {
    if (oturum.i >= oturum.sira.length) {
      var s = oturum; oturum = null;
      $ana.innerHTML = '<h1>Tekrar bitti</h1><div class="kart"><p>Doğru: <b>' + s.d + "</b> · Yanlış: <b>" + s.y + '</b></p><a class="btn dolu" href="#bugun" style="text-decoration:none">Bugüne dön</a> <button class="btn" id="yeniden">Tekrar sayfası</button></div>';
      document.getElementById("yeniden").onclick = sayfaTekrar; return;
    }
    var id = oturum.sira[oturum.i], k = KEL[id], tur = Math.floor(Math.random() * 4);
    var havuz = karistir(ANA.filter(function (x) { return x.id !== id; })).slice(0, 3).concat([k]);
    havuz = karistir(havuz);
    var soru, sec;
    if (tur === 0) { soru = "Bu kelime hangisi?" + osm(k.osmanlica); sec = function (x) { return esc(x.kelime); }; }
    else if (tur === 1) { soru = "<b>" + esc(k.kelime) + "</b> kelimesinin bugünkü karşılığı nedir?"; sec = function (x) { return esc(x.anlam); }; }
    else if (tur === 2) { soru = "“" + esc(k.anlam) + "” anlamına gelen kelimenin Osmanlıca yazılışı hangisi?"; sec = function (x) { return osm(x.osmanlica); }; }
    else { soru = "Boşluğa hangi kelime gelir?<div class=\"cumle\"><div class=\"lat\">" + bosluklu(k) + "</div></div>"; sec = function (x) { return esc(x.kelime); }; }
    var h = '<p class="alt">Soru ' + (oturum.i + 1) + " / " + oturum.sira.length + '</p><div class="kart"><div class="soru">' + soru + '</div><div class="secenekler">';
    havuz.forEach(function (x) { h += '<button class="secenek" data-id="' + x.id + '">' + sec(x) + "</button>"; });
    h += '</div><div id="geri"></div></div>';
    $ana.innerHTML = h;
    Array.prototype.forEach.call($ana.querySelectorAll(".secenek"), function (b) {
      b.onclick = function () {
        var dogru = b.getAttribute("data-id") === id;
        Array.prototype.forEach.call($ana.querySelectorAll(".secenek"), function (x) { x.disabled = true; if (x.getAttribute("data-id") === id) x.classList.add("dogru"); });
        if (!dogru) b.classList.add("yanlis");
        sonucIsle(id, dogru);
        document.getElementById("geri").innerHTML = '<p class="' + (dogru ? "hazir" : "bekliyor") + '">' + (dogru ? "✓ Doğru!" : "Yanlış — doğrusu işaretlendi.") + "</p>" +
          '<p class="not"><b>' + esc(k.kelime) + "</b> " + osm(k.osmanlica) + " · " + esc(k.okunus) + " — " + esc(k.anlam) + "</p>" +
          '<button class="btn dolu" id="devam">Devam ›</button>';
        document.getElementById("devam").onclick = function () { oturum.i++; soruGoster(); };
        document.getElementById("devam").focus();
      };
    });
  }
  function bosluklu(k) {
    var c = k.cumle.latin, kok = norm(k.kelime.split(" ")[0]).slice(0, Math.max(4, Math.min(6, norm(k.kelime).length - 1)));
    var parcalar = c.split(/(\s+)/), bulundu = false;
    for (var i = 0; i < parcalar.length; i++) if (!bulundu && norm(parcalar[i]).indexOf(kok) === 0) { parcalar[i] = "______"; bulundu = true; }
    return bulundu ? esc(parcalar.join("")) : esc(k.cumle.gunumuz) + " <i>(eski söylenişi?)</i>";
  }
  function sonucIsle(id, dogru) {
    var x = S.kutu[id] || { k: 1, son: bugun() };
    if (dogru) { S.sinav.dogru++; oturum.d++; if (oturum.sayilsin) { x.k = Math.min(x.k + 1, 7); x.son = bugun(); } }
    else {
      S.sinav.yanlis++; oturum.y++; x.k = 1; x.son = bugun();
      if (!oturum.tekrar[id]) { oturum.tekrar[id] = 1; oturum.sira.push(id); }
    }
    S.kutu[id] = x; kaydet();
  }

  /* --- sözlük --- */
  function sayfaSozluk(arama, tumu) {
    var liste = tumu ? KM.kelimeler : KM.kelimeler.filter(function (k) { return S.kutu[k.id]; });
    var h = '<h1>Sözlük</h1><p class="alt">' + (tumu ? "Programdaki bütün kelimeler (" + KM.kelimeler.length + ")" : "Öğrendiğin kelimeler (" + liste.length + ")") +
      ' · <a href="#" id="degis">' + (tumu ? "Yalnız öğrendiklerim" : "Bütün kelimeleri göster") + "</a></p>" +
      '<input class="ara" id="ara" placeholder="Kelime ya da anlam ara… (ör. bununla birlikte)" value="' + esc(arama || "") + '">';
    h += '<div id="liste"></div>';
    $ana.innerHTML = h;
    function ciz() {
      var q = norm(document.getElementById("ara").value || "");
      var l = liste.filter(function (k) { return !q || norm(k.kelime).indexOf(q) >= 0 || norm(k.anlam).indexOf(q) >= 0; })
        .sort(function (a, b) { return a.kelime.localeCompare(b.kelime, "tr"); });
      document.getElementById("liste").innerHTML = l.length ? l.map(function (k) {
        return '<div class="sozluk-satir" data-k="' + k.id + '"><div><b>' + esc(k.kelime) + "</b> <small>(" + esc(k.okunus) + ")</small></div>" + osm(k.osmanlica) +
          "<div>" + esc(k.anlam) + (S.kutu[k.id] ? "" : ' <small>· ' + (k.kaynak === "eklenen" ? "eklenen" : gunuBul(k.id) + ". gün") + "</small>") + "</div></div>";
      }).join("") : '<p class="alt">Sonuç yok.</p>';
    }
    document.getElementById("ara").oninput = ciz; ciz();
    document.getElementById("degis").onclick = function (e) { e.preventDefault(); sayfaSozluk(document.getElementById("ara").value, !tumu); };
    document.getElementById("liste").onclick = function (e) { var r = e.target.closest(".sozluk-satir"); if (r) location.hash = "#kelime/" + r.getAttribute("data-k"); };
  }
  function sayfaKelime(id) {
    var k = KEL[id]; if (!k) { location.hash = "#sozluk"; return; }
    var g = gunuBul(id);
    $ana.innerHTML = '<p><a href="#sozluk">‹ Sözlüğe dön</a></p>' + kart(k, k.kaynak === "eklenen" ? "Senin eklediğin kelime" : g + ". günün kelimesi");
  }

  /* --- kelime ekle --- */
  function sayfaEkle() {
    var h = '<h1>Kelime ekle</h1><p class="alt">Öğrenmek istediğin eski bir kelimeyi yaz ve programın hazırlayıcısına öner. Uygun görülen kelimeler örnek cümlesi, Osmanlıca yazılışı ve okunuşuyla programa eklenir; bir sonraki güncellemeyle senin programına da gelir.</p>' +
      '<div class="kart form"><label for="yk">Kelime</label><input id="yk" placeholder="ör. müstesna" autocomplete="off">' +
      '<label for="yn">Bildiğin anlamı ya da nerede duyduğun (isteğe bağlı)</label><input id="yn" placeholder="ör. bir kitapta okudum, ‘benzeri az bulunan’ gibi">' +
      '<p><button class="btn dolu" id="ykaydet">Listeme ekle</button></p></div>';
    var bek = S.istekler.filter(function (x) { return !kelimeBul(x.kelime); });
    h += "<h2>Eklediğim kelimeler</h2>";
    if (!S.istekler.length) h += '<p class="alt">Henüz kelime eklemedin.</p>';
    S.istekler.forEach(function (x, i) {
      var k = kelimeBul(x.kelime);
      h += '<div class="istek"><div><b>' + esc(x.kelime) + "</b>" + (x.not ? " <small>— " + esc(x.not) + "</small>" : "") + "<br>" +
        (k ? '<span class="hazir">✓ Hazır: ' + (k.kaynak === "ana" ? "programda zaten var (" + gunuBul(k.id) + ". gün)" : "cümlesi ve Osmanlıcası eklendi") + ' — <a href="#kelime/' + k.id + '">aç</a></span>'
           : '<span class="bekliyor">⏳ Henüz programda yok — önerdiysen inceleniyor</span>') +
        '</div><button class="btn kucuk" data-sil="' + i + '">Sil</button></div>';
    });
    if (bek.length) {
      if (FORM.adres) h += '<div class="kutu-not" style="margin-top:14px"><b>Bekleyen ' + bek.length + ' kelimeni öner:</b> düğmeye basınca öneri formu açılır, kelime yazılı gelir; göndermen yeterli.<p>' +
        bek.map(function (x) { return '<a class="btn kucuk" target="_blank" rel="noopener" href="' + esc(formKelime(x.kelime)) + '">✉️ “' + esc(x.kelime) + '” kelimesini öner</a>'; }).join(" ") + "</p></div>";
    }
    $ana.innerHTML = h;
    document.getElementById("ykaydet").onclick = function () {
      var w = document.getElementById("yk").value.trim(), n = document.getElementById("yn").value.trim();
      if (!w) { bildir("Önce bir kelime yaz."); return; }
      if (S.istekler.some(function (x) { return norm(x.kelime) === norm(w); })) { bildir("Bu kelime listende zaten var."); return; }
      S.istekler.push({ kelime: w, not: n, tarih: bugun() }); kaydet();
      var k = kelimeBul(w); bildir(k ? "Bu kelime programda zaten var!" : "Eklendi. Şimdi aşağıdaki düğmeyle öner.");
      sayfaEkle();
    };
    Array.prototype.forEach.call($ana.querySelectorAll("[data-sil]"), function (b) {
      b.onclick = function () { S.istekler.splice(+b.getAttribute("data-sil"), 1); kaydet(); sayfaEkle(); };
    });
  }

  /* --- ilerleme --- */
  function sayfaIlerleme() {
    var ogr = Object.keys(S.kutu).length, tg = Object.keys(S.tamam).length, akt = aktifGun();
    var usta = Object.keys(S.kutu).filter(function (id) { return S.kutu[id].k >= 5; }).length;
    var h = '<h1>İlerleme</h1><div class="sayilar">' +
      '<div class="sayi"><b>' + ogr + "</b>öğrenilen kelime</div>" + '<div class="sayi"><b>' + tg + " / " + GUNSAY + "</b>tamamlanan gün</div>" +
      '<div class="sayi"><b>' + seri() + "</b>gün üst üste</div>" + '<div class="sayi"><b>' + usta + "</b>iyice yerleşen kelime</div>" +
      '<div class="sayi"><b>' + vadesiGelen().length + "</b>bugün tekrar bekleyen</div>" + '<div class="sayi"><b>' + S.sinav.dogru + " / " + (S.sinav.dogru + S.sinav.yanlis) + "</b>doğru cevap</div></div>";
    h += '<h2>Günler</h2><div class="takvim">';
    for (var i = 1; i <= GUNSAY; i++) h += '<a href="' + "#gun/" + i + '" class="' + (S.tamam[i] ? "bitti " : "") + (i === akt ? "bugun" : "") + '" title="' + (S.tamam[i] ? "Tamamlandı: " + S.tamam[i] : i + ". gün") + '">' + i + "</a>";
    h += "</div><h2>Yedek</h2><p class=\"alt\">İlerlemen yalnız bu cihazda, bu tarayıcıda saklanır. Başka cihaza taşımak için yedek al.</p>" +
      '<button class="btn" id="yedekal">Yedeği indir</button> <label class="btn" style="display:inline-flex">Yedeği yükle<input type="file" id="yedekyukle" accept=".json" hidden></label>';
    $ana.innerHTML = h;
    document.getElementById("yedekal").onclick = function () { indir("kelime-mirasi-yedek-" + bugun() + ".json", JSON.stringify(S, null, 1), "application/json"); };
    document.getElementById("yedekyukle").onchange = function (e) {
      var f = e.target.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { try { var d = JSON.parse(r.result); if (!d.tamam || !d.kutu) throw 0; localStorage.setItem(ANAHTAR, JSON.stringify(d)); S = yukle(); bildir("Yedek yüklendi."); sayfaIlerleme(); } catch (x) { bildir("Bu dosya bir Kelime Mirası yedeği değil."); } };
      r.readAsText(f);
    };
  }
  function indir(ad, icerik, tur) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([icerik], { type: tur })); a.download = ad; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* --- hatırlatıcı ve ayarlar --- */
  function sayfaAyarlar() {
    var adres = /^https?:/.test(location.href) ? location.href.split("#")[0] : "";
    var h = '<h1>Hatırlatıcı</h1><p class="alt">Her gün aynı saatte telefonunun ya da bilgisayarının takvimi sana “Bugünün üç kelimesi seni bekliyor” diye hatırlatsın.</p>' +
      '<div class="kart form"><label for="saat">Hatırlatma saati</label><input type="time" id="saat" value="' + esc(S.ayar.saat) + '" style="max-width:180px">' +
      '<p><button class="btn dolu" id="ics">📅 Takvimime günlük hatırlatma ekle</button></p>' +
      '<p class="ipucu">Düğme küçük bir takvim dosyası (.ics) indirir. Dosyayı açınca telefonun ya da bilgisayarının takvimi “ekle” diye sorar; bir kez eklemen yeter, her gün tekrarlanır. İnternet ya da üyelik gerekmez.</p></div>' +
      '<h2>Programı paylaş</h2><div class="kart"><p>Adres: <b>https://dilprogramlari.github.io/kelime-mirasi/</b></p><button class="btn" id="sitepaylas">Adresi paylaş</button> <a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent("Kelime Mirası – unutulmaya yüz tutmuş kelimelerimiz, her gün üç kelime: https://dilprogramlari.github.io/kelime-mirasi/") + '">WhatsApp ile gönder</a><p class="ipucu">Telefonda tarayıcının menüsünden “Ana ekrana ekle” derseniz uygulama gibi açılır ve internetsiz de çalışır.</p></div>' +
      (KM.sesli && Object.keys(KM.sesli).length && window.caches ? '<h2>İnternetsiz dinleme</h2><div class="kart"><p>Kelimeleri ve cümleleri internet yokken de dinlemek isterseniz sesleri bir kez cihazınıza indirin (yaklaşık ' + Math.max(1, Math.round(Object.keys(KM.sesli).length * 0.07)) + ' MB). Dinlediğiniz sesler zaten kendiliğinden saklanır.</p><button class="btn" id="sesindir">🔊 Sesleri cihaza indir</button> <span id="sesdurum" class="ipucu"></span></div>' : '') +
      '<h2>Yazı boyutu</h2><div class="kart"><button class="btn" data-olcek="1">Normal</button> <button class="btn" data-olcek="1.15">Büyük</button> <button class="btn" data-olcek="1.3">Çok büyük</button></div>' +
      '<h2>Bu program hakkında</h2><div class="kart"><p>' + ANA.length + " kelime, " + GUNSAY + ' günde üçer üçer verilir. Her kelimede okunuş, Osmanlıca yazılış, köken, bugünkü karşılık ve Osmanlıca–Latin–bugünkü Türkçe üçlüsüyle bir örnek cümle vardır.</p>' +
      '<p class="ipucu">Osmanlıca yazılışlar ve örnek cümleler bu program için hazırlanmıştır; Osmanlıca bilen bir uzmanın gözden geçirmesi önerilir. Kelimeler ve örnek cümleler program hazırlayıcısının sesinden, yapay zekâ ses kopyasıyla seslendirilmiştir; sesi henüz hazırlanmamış kelimelerde cihazın kendi Türkçe sesi okur. Veri sürümü: ' + esc(KM.surum) + "</p></div>";
    $ana.innerHTML = h;
    var si = document.getElementById("sesindir");
    if (si) si.onclick = function () {
      var yollar = []; Object.keys(KM.sesli).forEach(function (id) { var t = String(KM.sesli[id]); if (t === "1") t = "kc"; t.split("").forEach(function (x) { yollar.push("ses/" + id + "-" + x + ".m4a"); }); });
      var d = document.getElementById("sesdurum"), n = 0, hata = 0; si.disabled = true;
      caches.open("km-ses").then(function (c) {
        function sonraki() {
          if (!yollar.length) { d.textContent = hata ? (hata + " ses indirilemedi; internet bağlantısını kontrol edip yeniden deneyin.") : "Tamam ✓ Tüm sesler cihazınızda."; si.disabled = false; return; }
          var y = yollar.shift();
          c.match(y).then(function (v) { return v || c.add(y); }).catch(function () { hata++; }).then(function () { n++; d.textContent = n + " / " + (n + yollar.length); sonraki(); });
        }
        sonraki();
      });
    };
    document.getElementById("sitepaylas").onclick = function () {
      var u = "https://dilprogramlari.github.io/kelime-mirasi/";
      if (navigator.share) navigator.share({ title: "Kelime Mirası", text: "Unutulmaya yüz tutmuş kelimelerimiz – her gün üç kelime", url: u }).catch(function () {});
      else kopyala(u, "Adres kopyalandı.");
    };
    document.getElementById("saat").onchange = function (e) { S.ayar.saat = e.target.value || "09:00"; kaydet(); };
    document.getElementById("ics").onclick = function () {
      var s = (S.ayar.saat || "09:00").split(":"), d = bugun().replace(/-/g, "");
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kelime Mirasi//TR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
        "UID:kelime-mirasi-" + Date.now() + "@kelime-mirasi", "DTSTAMP:" + d + "T000000Z",
        "DTSTART:" + d + "T" + p2(+s[0]) + p2(+s[1]) + "00", "DURATION:PT10M", "RRULE:FREQ=DAILY",
        "SUMMARY:📜 Kelime Mirası: bugünün 3 kelimesi", "DESCRIPTION:Bugünün üç kelimesini öğrenmeyi ve tekrarını yapmayı unutma." + (adres ? "\\n" + adres : ""),
        adres ? "URL:" + adres : "", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Kelime Mirası", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"]
        .filter(Boolean).join("\r\n");
      indir("kelime-mirasi-hatirlatici.ics", ics, "text/calendar"); bildir("Takvim dosyası indirildi; açıp takvimine ekle.");
    };
    Array.prototype.forEach.call($ana.querySelectorAll("[data-olcek]"), function (b) {
      b.onclick = function () { S.ayar.olcek = +b.getAttribute("data-olcek"); kaydet(); olcekUygula(); };
    });
  }
  function sayfaYazin() {
    $ana.innerHTML = '<h1>Bize yazın</h1><p class="alt">Kelime önerebilir, bir hata bildirebilir ya da görüşünüzü yazabilirsiniz. Ad ya da telefon sorulmaz.</p>' +
      '<div class="kart"><p>📝 Önerdiğiniz kelimeler incelenir; uygun görülenler örnek cümlesi ve Osmanlıcasıyla herkesin programına eklenir.</p>' +
      '<p>⚠️ Bir yazılışı, okunuşu ya da anlamı yanlış bulursanız lütfen bildirin.</p>' +
      '<p><a class="btn dolu" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(FORM.adres) + '">✉️ Formu aç</a></p>' +
      '<p class="ipucu">Form Google Formlar’da açılır; internet bağlantısı gerekir.</p></div>';
  }
  function olcekUygula() { document.documentElement.style.setProperty("--olcek", S.ayar.olcek || 1); }

  /* ---------- yönlendirme ---------- */
  function yonlendir() {
    var r = (location.hash || "#bugun").slice(1).split("/");
    if (r[0] !== "tekrar") oturum = null;
    Array.prototype.forEach.call(document.querySelectorAll(".menu a"), function (a) { a.classList.toggle("secili", a.getAttribute("data-r") === r[0] || (r[0] === "gun" && a.getAttribute("data-r") === "bugun")); });
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (calan) { calan.pause(); calan = null; }
    var yz = document.getElementById("menuYazin"); if (yz) yz.hidden = !FORM.adres;
    if (r[0] === "gun") sayfaBugun(Math.max(1, Math.min(GUNSAY, +r[1] || 1)));
    else if (r[0] === "tekrar") sayfaTekrar();
    else if (r[0] === "sozluk") sayfaSozluk("", false);
    else if (r[0] === "kelime") sayfaKelime(r[1]);
    else if (r[0] === "ekle") sayfaEkle();
    else if (r[0] === "ilerleme") sayfaIlerleme();
    else if (r[0] === "ayarlar") sayfaAyarlar();
    else if (r[0] === "yazin") sayfaYazin();
    else sayfaBugun();
    scrollTo(0, 0);
  }
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-oku]"); if (o) { if (o.getAttribute("data-ses")) cal(o.getAttribute("data-ses"), o.getAttribute("data-oku")); else oku(o.getAttribute("data-oku")); return; }
    var g = e.target.closest("[data-git]"); if (g && !g.disabled) location.hash = "#gun/" + g.getAttribute("data-git");
  });
  window.addEventListener("hashchange", yonlendir);
  olcekUygula(); yonlendir();
  /* Güncelleme: internet varken her açılışta ve uygulamaya dönüldüğünde yeni sürüm denetlenir;
     yeni sürüm gelince sayfa bir kez kendini yeniler ve kısa bir not gösterir. İlerleme kayıtları korunur. */
  if ("serviceWorker" in navigator && /^https:/.test(location.href)) {
    var ilkKontrol = !!navigator.serviceWorker.controller, yenilendi = false;
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (kayit) {
      function denetle() { if (navigator.onLine) kayit.update().catch(function () {}); }
      denetle();
      document.addEventListener("visibilitychange", function () { if (!document.hidden) denetle(); });
      setInterval(denetle, 30 * 60 * 1000);
    }).catch(function () {});
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!ilkKontrol || yenilendi) return; yenilendi = true;
      try { sessionStorage.setItem("kmGuncellendi", "1"); } catch (e) {}
      location.reload();
    });
  }
  try { if (sessionStorage.getItem("kmGuncellendi")) { sessionStorage.removeItem("kmGuncellendi"); bildir("Program güncellendi ✓ (kayıtların korundu)"); } } catch (e) {}
})();
