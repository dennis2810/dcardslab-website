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
    var links = el("div", "katalog-links");
    var ebay = httpsUrl(item.ebay_url);
    if (ebay) links.appendChild(link("Auf eBay ansehen", ebay, "btn btn-primary"));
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

  fetch(API_URL).then(function (res) {
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }).then(function (data) {
    var items = (data && data.items) || [];
    if (!items.length) {
      status.textContent = "Aktuell sind keine Karten im Katalog – schau gern bei eBay vorbei.";
      return;
    }
    status.hidden = true;
    items.forEach(function (item) { grid.appendChild(renderCard(item)); });
  }).catch(function () {
    status.textContent = "Der Katalog ist gerade nicht erreichbar. Bitte versuche es später noch einmal oder schau bei eBay vorbei.";
  });
})();
