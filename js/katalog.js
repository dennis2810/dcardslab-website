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

  function renderCard(item) {
    var card = el("article", "katalog-card");
    var image = httpsUrl(item.image);
    if (image) {
      var img = el("img");
      img.src = image; img.alt = item.title || "Sammelkarte"; img.loading = "lazy"; img.decoding = "async";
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
    if (ebay) links.appendChild(link(item.lot ? "Lot auf eBay ansehen" : "Auf eBay ansehen", ebay, "btn btn-primary"));
    Object.keys(item.links || {}).forEach(function (key) {
      var url = httpsUrl(item.links[key]);
      if (url) links.appendChild(link(CHANNELS[key] || key, url));
    });
    var ask = el("a", "btn btn-secondary", "Anfrage senden");
    ask.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent("Anfrage: " + (item.title || "Sammelkarte")) +
      "&body=" + encodeURIComponent("Hallo,\n\nich interessiere mich für die Karte:\n" + (item.title || "") + "\n\nBitte um Rückmeldung zu Verfügbarkeit und Versand.\n");
    links.appendChild(ask);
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
  function render() {
    var q = search ? search.value.trim().toLowerCase() : "";
    var list = q ? all.filter(function (item) { return haystack(item).indexOf(q) !== -1; }) : all;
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
    // Suchfeld erst ab einer Menge, bei der Scrollen laestig wird.
    if (tools && items.length > PAGE) tools.hidden = false;
    render();
  }).catch(function () {
    status.textContent = "Der Katalog ist gerade nicht erreichbar. Bitte versuche es später noch einmal oder schau bei eBay vorbei.";
  });
})();
