// Katalog: zeigt die im DCardsLab-Manager mit "Im Website-Katalog zeigen" markierten Karten.
// Nur Anzeige (kein Warenkorb): Links zu eBay/Kanaelen und eine Anfrage per E-Mail.
// Datenquelle: oeffentlicher Endpunkt des Tools (CORS nur fuer dcardslab.de freigegeben).
(function () {
  var API_URL = "https://app.dcardslab.de/api/public/catalog";
  var MAIL = "dcardslab@gmail.com";
  var CHANNELS = { kleinanzeigen: "Kleinanzeigen", vinted: "Vinted", facebook: "Facebook", cardmarket: "Cardmarket" };
  var status = document.getElementById("katalog-status");
  var grid = document.getElementById("katalog-grid");
  if (!status || !grid) return;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text; // textContent: Fremdtext wird nie als HTML ausgewertet
    return node;
  }
  function httpsUrl(value) { return typeof value === "string" && /^https:\/\//.test(value) ? value : null; }
  function link(text, href, cls) {
    var a = el("a", cls || "katalog-link", text);
    a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  }

  // Anonymer Klickzaehler (keine Cookies/Besucher-ID); text/plain vermeidet den CORS-Preflight.
  var BASE = API_URL.replace(/\/catalog$/, "");
  function track(item, kind) {
    try {
      var body = JSON.stringify({ id: item.id, kind: kind });
      if (navigator.sendBeacon) navigator.sendBeacon(BASE + "/catalog-click", new Blob([body], { type: "text/plain" }));
    } catch (err) { /* Zaehlen darf nie stoeren */ }
  }
  var LIST_KEY = "dcl_merkliste";
  function loadList() {
    try { var v = JSON.parse(localStorage.getItem(LIST_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (err) { return []; }
  }
  function saveList(list) {
    try { localStorage.setItem(LIST_KEY, JSON.stringify(list.slice(0, 20))); } catch (err) { /* privat/voll */ }
  }
  var wishlist = loadList(); // [{id, title}]
  function inList(id) { return wishlist.some(function (w) { return w.id === id; }); }
  function isNew(item) {
    if (!item.added) return false;
    return (Date.now() - new Date(item.added).getTime()) < 14 * 86400000;
  }

  function renderCard(item) {
    var card = el("article", "katalog-card");
    card.id = "karte-" + item.id;
    if (isNew(item)) card.appendChild(el("span", "katalog-badge", "Neu"));
    var image = httpsUrl(item.image);
    if (image) {
      var img = el("img");
      img.src = image; img.alt = item.title || "Sammelkarte"; img.loading = "lazy"; img.decoding = "async";
      var back = httpsUrl(item.image_back);
      if (back) {
        img.className = "katalog-swap"; img.title = "Klicken für Rückseite";
        var showBack = false;
        img.addEventListener("click", function () { showBack = !showBack; img.src = showBack ? back : image; });
      }
      card.appendChild(img);
    }
    card.appendChild(el("h3", "", item.title || "Sammelkarte"));
    if (item.facts && item.facts.length) card.appendChild(el("p", "katalog-facts", item.facts.join(" · ")));
    if (typeof item.price === "number") {
      card.appendChild(el("p", "katalog-price", item.price.toLocaleString("de-DE", { style: "currency", currency: "EUR" })));
    }
    if (typeof item.quantity === "number" && item.quantity > 1) {
      card.appendChild(el("p", "katalog-lot", item.quantity + " Exemplare verfügbar"));
    }
    if (item.lot) {
      var lotText = "Teil eines Lots" + (item.lot.size ? " (" + item.lot.size + " Karten)" : "");
      if (typeof item.lot.price === "number") {
        lotText += " · Lot-Preis " + item.lot.price.toLocaleString("de-DE", { style: "currency", currency: "EUR" });
      }
      card.appendChild(el("p", "katalog-lot", lotText));
    }
    var links = el("div", "katalog-links");
    var ebay = httpsUrl(item.ebay_url);
    if (ebay) {
      var ebayLink = link(item.lot ? "Lot auf eBay ansehen" : "Auf eBay ansehen", ebay, "btn btn-primary");
      ebayLink.addEventListener("click", function () { track(item, "ebay"); });
      links.appendChild(ebayLink);
    }
    Object.keys(item.links || {}).forEach(function (key) {
      var url = httpsUrl(item.links[key]);
      if (url) {
        var channelLink = link(CHANNELS[key] || key, url);
        channelLink.addEventListener("click", function () { track(item, "kanal"); });
        links.appendChild(channelLink);
      }
    });
    var ask = el("a", "btn btn-secondary", "Anfrage senden");
    ask.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Anfrage: " + (item.title || "Sammelkarte")) +
      "&body=" + encodeURIComponent("Hallo,\n\nich interessiere mich für die Karte:\n" + (item.title || "") + "\n\nBitte um Rückmeldung zu Verfügbarkeit und Versand.\n");
    ask.addEventListener("click", function () { track(item, "anfrage"); });
    links.appendChild(ask);
    var keep = el("button", "btn btn-secondary", inList(item.id) ? "Auf der Merkliste ✓" : "Merken");
    keep.type = "button";
    keep.addEventListener("click", function () {
      if (inList(item.id)) {
        wishlist = wishlist.filter(function (w) { return w.id !== item.id; });
      } else {
        wishlist.push({ id: item.id, title: item.title || "Sammelkarte" });
        track(item, "merkliste");
      }
      saveList(wishlist);
      keep.textContent = inList(item.id) ? "Auf der Merkliste ✓" : "Merken";
      updateListButton();
    });
    links.appendChild(keep);
    var share = el("button", "btn btn-secondary", "Teilen");
    share.type = "button";
    share.addEventListener("click", function () {
      var url = location.origin + location.pathname + "#karte-" + item.id;
      track(item, "teilen");
      if (navigator.share) { navigator.share({ title: item.title || "Sammelkarte", url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { share.textContent = "Link kopiert"; });
    });
    links.appendChild(share);
    card.appendChild(links);
    return card;
  }

  var PAGE = 12; // erst 12 Karten, der Rest per "Mehr anzeigen" - spart langes Scrollen
  var all = [];
  var shown = PAGE;
  var tools = document.getElementById("katalog-tools");
  var search = document.getElementById("katalog-search");
  var more = document.getElementById("katalog-more");

  function haystack(item) {
    return [item.title].concat(item.facts || []).join(" ").toLowerCase();
  }
  var categorySel = document.getElementById("katalog-category");
  var sortSel = document.getElementById("katalog-sort");
  function sorted(list) {
    var mode = sortSel ? sortSel.value : "new";
    var copy = list.slice();
    if (mode === "price-asc" || mode === "price-desc") {
      var dir = mode === "price-asc" ? 1 : -1;
      copy.sort(function (a, b) {
        var pa = typeof a.price === "number" ? a.price : Infinity, pb = typeof b.price === "number" ? b.price : Infinity;
        if (pa === pb) return 0;
        if (pa === Infinity) return 1; if (pb === Infinity) return -1;
        return (pa - pb) * dir;
      });
    } else {
      copy.sort(function (a, b) { return String(b.added || "").localeCompare(String(a.added || "")); });
    }
    return copy;
  }
  function render() {
    var q = search ? search.value.trim().toLowerCase() : "";
    var cat = categorySel ? categorySel.value : "";
    var list = all.filter(function (item) {
      return (!q || haystack(item).indexOf(q) !== -1) && (!cat || item.category === cat);
    });
    list = sorted(list);
    grid.textContent = "";
    list.slice(0, shown).forEach(function (item) { grid.appendChild(renderCard(item)); });
    status.hidden = list.length > 0;
    if (!list.length) status.textContent = "Keine Karte passt zur Suche.";
    if (more) {
      more.hidden = list.length <= shown;
      more.textContent = "Mehr anzeigen (" + (list.length - shown) + " weitere)";
    }
  }
  if (more) more.addEventListener("click", function () { shown += PAGE; render(); });
  if (search) search.addEventListener("input", function () { shown = PAGE; render(); });
  if (categorySel) categorySel.addEventListener("change", function () { shown = PAGE; render(); });
  if (sortSel) sortSel.addEventListener("change", function () { shown = PAGE; render(); });

  // Merkliste und Sammelanfrage
  var listBtn = document.getElementById("katalog-list-btn");
  var form = document.getElementById("katalog-form");
  function updateListButton() {
    var count = document.getElementById("katalog-list-count");
    if (count) count.textContent = String(wishlist.length);
    if (listBtn) listBtn.hidden = wishlist.length === 0;
    if (tools && wishlist.length) tools.hidden = false;
  }
  function openForm() {
    var ul = document.getElementById("katalog-form-items");
    ul.textContent = "";
    wishlist.forEach(function (w) { ul.appendChild(el("li", "", w.title)); });
    form.hidden = false;
    form.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  if (listBtn) listBtn.addEventListener("click", openForm);
  if (form) {
    document.getElementById("katalog-form-cancel").addEventListener("click", function () { form.hidden = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = document.getElementById("katalog-form-status");
      var data = new FormData(form);
      var payload = {
        name: data.get("name"), email: data.get("email"), message: data.get("message"), website: data.get("website"),
        consent: form.elements.consent.checked, items: wishlist
      };
      if (!payload.name || !payload.email) { msg.textContent = "Bitte Name und E-Mail angeben."; return; }
      if (!payload.consent) { msg.textContent = "Bitte stimme der Speicherung deiner Angaben zu."; return; }
      msg.textContent = "Wird gesendet …";
      fetch(BASE + "/inquiries", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(payload) })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; }); })
        .then(function (r) {
          if (!r.ok) { msg.textContent = r.body.detail || "Senden fehlgeschlagen. Bitte schreibe uns eine E-Mail."; return; }
          msg.textContent = "Danke! Wir melden uns per E-Mail.";
          wishlist = []; saveList(wishlist); updateListButton(); render();
          form.reset();
        })
        .catch(function () { msg.textContent = "Senden fehlgeschlagen. Bitte schreibe uns eine E-Mail an " + MAIL + "."; });
    });
  }
  updateListButton();

  fetch(API_URL).then(function (res) {
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }).then(function (data) {
    var items = (data && data.items) || [];
    if (!items.length) {
      status.textContent = "Aktuell sind keine Karten im Katalog – schau gern bei eBay vorbei.";
      return;
    }
    all = items;
    // Werkzeuge (Suche/Filter) erst ab einer Menge, bei der Scrollen laestig wird; Merkliste immer, wenn vorhanden.
    if (tools && (items.length > PAGE || wishlist.length)) tools.hidden = false;
    if (categorySel) {
      var cats = {};
      items.forEach(function (i) { if (i.category) cats[i.category] = true; });
      Object.keys(cats).sort().forEach(function (c) { var o = el("option", "", c); o.value = c; categorySel.appendChild(o); });
      if (Object.keys(cats).length < 2) categorySel.hidden = true;
    }
    // Geteilter Link (#karte-ID): die Karte sicher in die erste Seite holen.
    var m = /^#karte-(.+)$/.exec(location.hash);
    if (m) {
      var idx = sorted(all).findIndex(function (i) { return i.id === m[1]; });
      if (idx >= shown) shown = idx + 1;
    }
    render();
    if (m) { var target = document.getElementById("karte-" + m[1]); if (target) target.scrollIntoView({ block: "center" }); }
  }).catch(function () {
    status.textContent = "Der Katalog ist gerade nicht erreichbar. Bitte versuche es später noch einmal oder schau bei eBay vorbei.";
  });
})();
