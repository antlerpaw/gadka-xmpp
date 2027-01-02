(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaDiagnosticReport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var descriptions = {
    missing_endpoint: "Brak adresu endpointu.", invalid_url: "Nieprawidłowy adres endpointu.",
    invalid_port: "Nieprawidłowy port.", wrong_protocol: "Nieprawidłowy protokół.",
    embedded_credentials: "Adres zawiera dane logowania.", missing_host: "Brak hosta.",
    mixed_content: "Niezabezpieczony transport na stronie HTTPS.",
    endpoint_url_suffix: "Endpoint zawiera parametry lub fragment adresu.",
    unexpected_path: "Nietypowa ścieżka endpointu.", host_mismatch: "Host różni się od domeny XMPP.",
    invalid_reconnect_policy: "Nieprawidłowe ustawienia ponawiania połączenia."
  };
  var statuses = {
    waiting: "Oczekiwanie na połączenie.", connected: "Połączono z serwerem XMPP.",
    reconnected: "Połączenie z serwerem XMPP przywrócone.", disconnected: "Nie udało się połączyć.",
    reconnecting: "Trwa ponawianie połączenia.", exhausted: "Wyczerpano próby ponownego połączenia.",
    configuration_error: "Nieprawidłowa konfiguracja połączenia."
  };
  function count(value) { return Number.isSafeInteger(value) && value >= 0 ? value : 0; }
  function build(input, timestamp) {
    input = input || {};
    var mam = input.mam || {};
    var issues = Array.isArray(input.diagnostics) ? input.diagnostics : [];
    return {
      timestamp: new Date(timestamp).toISOString(),
      state: ["ok", "warning", "problem"].indexOf(input.state) !== -1 ? input.state : "problem",
      status: Object.prototype.hasOwnProperty.call(statuses, input.status) ? statuses[input.status] : statuses.waiting,
      mam: { responses: count(mam.responses), entries: count(mam.entries) },
      diagnostics: issues.map(function (issue) {
        issue = issue || {};
        var code = Object.prototype.hasOwnProperty.call(descriptions, issue.code) ? issue.code : "unknown";
        return {
          severity: issue.severity === "error" ? "error" : "warning",
          code: code,
          endpoint: ["BOSH", "WebSocket", "Domena XMPP"].indexOf(issue.endpoint) !== -1 ? issue.endpoint : null,
          message: descriptions[code] || "Nieznany problem diagnostyczny."
        };
      })
    };
  }
  return { build: build };
});
