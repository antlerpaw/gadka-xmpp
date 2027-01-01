(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaHealthcheck = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function issue(severity, code, endpoint, message) {
    return { severity: severity, code: code, endpoint: endpoint, message: message };
  }

  function expectedPath(name) {
    if (name === "BOSH") return "/http-bind";
    if (name === "WebSocket") return "/xmpp-websocket";
    return null;
  }

  function inspect(config, pageProtocol) {
    config = config && typeof config === "object" ? config : {};
    pageProtocol = pageProtocol || "https:";
    var endpoints = [
      { name: "BOSH", key: "boshUrl", url: config.boshUrl, protocols: ["http:", "https:"] },
      { name: "WebSocket", key: "websocketUrl", url: config.websocketUrl, protocols: ["ws:", "wss:"] },
      { name: "Domena XMPP", key: "domain", url: config.domain ? "https://" + config.domain : null, protocols: ["http:", "https:"] }
    ];
    var problems = [];
    var warnings = [];
    var present = [];
    endpoints.forEach(function (endpoint) {
      if (typeof endpoint.url !== "string" || !endpoint.url) {
        problems.push(issue("error", "missing_endpoint", endpoint.name, endpoint.name + ": brak endpointu. Uzupełnij „" + endpoint.key + "” w config.js poprawnym adresem."));
        return;
      }
      var url;
      try { url = new URL(endpoint.url); } catch (_) {
        var rawPort = endpoint.url.match(/:(\d+)(?:\/|$)/);
        if (rawPort && Number(rawPort[0].slice(1).replace("/", "")) > 65535) {
          problems.push(issue("error", "invalid_port", endpoint.name, endpoint.name + ": port jest poza zakresem 1–65535. Popraw port w adresie config.js."));
        } else {
          problems.push(issue("error", "invalid_url", endpoint.name, endpoint.name + ": adres jest nieprawidłowy. Sprawdź URL w config.js i podaj pełny adres z protokołem."));
        }
        return;
      }
      present.push({ name: endpoint.name, key: endpoint.key, url: url, protocols: endpoint.protocols });
      if (!endpoint.protocols.includes(url.protocol)) {
        problems.push(issue("error", "wrong_protocol", endpoint.name, endpoint.name + ": protokół nie pasuje do typu endpointu. W config.js ustaw " + (endpoint.name === "WebSocket" ? "wss:// lub ws://" : "https:// lub http://") + "."));
      }
      if (url.username || url.password) {
        problems.push(issue("error", "embedded_credentials", endpoint.name, endpoint.name + ": URL zawiera dane logowania. Usuń nazwę użytkownika i hasło z adresu config.js."));
      }
      if (!url.hostname) problems.push(issue("error", "missing_host", endpoint.name, endpoint.name + ": brak hosta. Ustaw pełny adres z nazwą hosta w config.js."));
      if (pageProtocol === "https:" && (url.protocol === "http:" || url.protocol === "ws:")) {
        warnings.push(issue("warning", "mixed_content", endpoint.name, endpoint.name + ": wykryto mixed-content („" + url.protocol + "” na stronie HTTPS). Zmień adres na HTTPS lub WSS i skonfiguruj TLS na serwerze."));
      }
      if (url.port && (!/^\d+$/.test(url.port) || Number(url.port) < 1 || Number(url.port) > 65535)) {
        problems.push(issue("error", "invalid_port", endpoint.name, endpoint.name + ": port jest poza zakresem 1–65535. Popraw port w adresie config.js."));
      }
      if (endpoint.name !== "Domena XMPP" && (url.search || url.hash)) {
        problems.push(issue("error", "endpoint_url_suffix", endpoint.name, endpoint.name + ": endpoint transportu nie powinien zawierać parametrów zapytania ani fragmentu URL. Usuń część po „?” lub „#” z config.js."));
      }
      var route = expectedPath(endpoint.name);
      if (route && url.pathname !== route) {
        warnings.push(issue("warning", "unexpected_path", endpoint.name, endpoint.name + ": ścieżka „" + (url.pathname || "/") + "” różni się od trasy Prosody „" + route + "”. Sprawdź proxy nginx i adres w config.js."));
      }
    });
    var domain = typeof config.domain === "string" ? config.domain.toLowerCase() : "";
    present.forEach(function (endpoint) {
      if (endpoint.name !== "Domena XMPP" && domain && endpoint.url.hostname.toLowerCase() !== domain) {
        warnings.push(issue("warning", "host_mismatch", endpoint.name, endpoint.name + ": host „" + endpoint.url.hostname + "” nie zgadza się z domeną XMPP „" + domain + "”. Ustaw ten sam host w " + endpoint.key + " albo popraw domain w config.js."));
      }
    });
    return { endpoints: endpoints.map(function (endpoint) { return { name: endpoint.name, url: endpoint.url || null }; }), problems: problems, warnings: warnings, ok: problems.length === 0 };
  }

  function formatReport(report) {
    var lines = ["Diagnostyka konfiguracji gadka-xmpp", "Status: " + (report.ok ? "OK" : "BŁĘDY")];
    if (!report.problems.length && !report.warnings.length) lines.push("Brak błędów i ostrzeżeń.");
    report.problems.forEach(function (item) { lines.push("BŁĄD [" + item.code + "] " + item.message); });
    report.warnings.forEach(function (item) { lines.push("OSTRZEŻENIE [" + item.code + "] " + item.message); });
    return lines.join("\n");
  }

  return { inspect: inspect, formatReport: formatReport };
});
