(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaHealthcheck = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function inspect(config, pageProtocol) {
    config = config && typeof config === "object" ? config : {};
    pageProtocol = pageProtocol || "https:";
    var endpoints = [
      { name: "BOSH", url: config.boshUrl, protocols: ["http:", "https:"] },
      { name: "WebSocket", url: config.websocketUrl, protocols: ["ws:", "wss:"] },
      { name: "Domena XMPP", url: config.domain ? "https://" + config.domain : null, protocols: ["http:", "https:"] }
    ];
    var problems = [];
    var present = [];
    endpoints.forEach(function (endpoint) {
      if (typeof endpoint.url !== "string" || !endpoint.url) {
        problems.push({ endpoint: endpoint.name, message: endpoint.name + ": brak endpointu. Uzupełnij „" + (endpoint.name === "BOSH" ? "boshUrl" : endpoint.name === "WebSocket" ? "websocketUrl" : "domain") + "” w config.js poprawnym adresem." });
        return;
      }
      var url;
      try { url = new URL(endpoint.url); } catch (_) {
        var rawPort = endpoint.url.match(/:\\d+(?:\/|$)/);
        if (rawPort && Number(rawPort[0].slice(1).replace("/", "")) > 65535) {
          problems.push({ endpoint: endpoint.name, message: endpoint.name + ": port jest poza zakresem 1–65535. Popraw port w adresie config.js." });
        } else {
          problems.push({ endpoint: endpoint.name, message: endpoint.name + ": adres jest nieprawidłowy. Sprawdź URL w config.js i podaj pełny adres z protokołem." });
        }
        return;
      }
      present.push({ name: endpoint.name, url: url, protocols: endpoint.protocols });
      var securePage = pageProtocol === "https:";
      if (securePage && (url.protocol === "http:" || url.protocol === "ws:")) {
        problems.push({ endpoint: endpoint.name, message: endpoint.name + ": wykryto mixed-content („" + url.protocol + "” na stronie HTTPS). Zmień adres na HTTPS lub WSS i skonfiguruj TLS na serwerze." });
      }
      if (!endpoint.protocols.includes(url.protocol)) {
        problems.push({ endpoint: endpoint.name, message: endpoint.name + ": protokół nie pasuje do typu endpointu. W config.js ustaw " + (endpoint.name === "WebSocket" ? "wss:// lub ws://" : "https:// lub http://") + "." });
      }
      if (url.port && (!/^\d+$/.test(url.port) || Number(url.port) < 1 || Number(url.port) > 65535)) {
        problems.push({ endpoint: endpoint.name, message: endpoint.name + ": port jest poza zakresem 1–65535. Popraw port w adresie config.js." });
      }
    });
    var domain = typeof config.domain === "string" ? config.domain.toLowerCase() : "";
    present.forEach(function (endpoint) {
      if (endpoint.name !== "Domena XMPP" && domain && endpoint.url.hostname.toLowerCase() !== domain) {
        problems.push({ endpoint: endpoint.name, message: endpoint.name + ": host „" + endpoint.url.hostname + "” nie zgadza się z domeną XMPP „" + domain + "”. Ustaw ten sam host w " + (endpoint.name === "BOSH" ? "boshUrl" : "websocketUrl") + " albo popraw domain w config.js." });
      }
    });
    return { endpoints: endpoints.map(function (endpoint) { return { name: endpoint.name, url: endpoint.url || null }; }), problems: problems };
  }

  return { inspect: inspect };
});
