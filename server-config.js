(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaServerConfig = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function issue(field, message) { return { field: field, message: message }; }

  function domain(value, field) {
    if (typeof value !== "string" || !value) return issue(field, "musi być niepustą nazwą domenową.");
    if (value.length > 253) return issue(field, "przekracza limit 253 znaków.");
    var labels = value.split(".");
    if (labels.some(function (label) {
      return !label || label.length > 63 || !/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label);
    })) return issue(field, "musi być poprawną domeną DNS (bez protokołu, portu i ścieżki).");
    return null;
  }

  function jid(value, field, allowedDomain) {
    if (typeof value !== "string" || !value) return issue(field, "musi być niepustym JID-em w formacie konto@domena.");
    if (value.length > 3071 || /[\u0000-\u0020\u007f-\u009f]/.test(value)) return issue(field, "JID przekracza limit lub zawiera białe znaki.");
    var at = value.indexOf("@");
    if (at < 1 || at !== value.lastIndexOf("@") || at === value.length - 1) return issue(field, "musi mieć format konto@domena.");
    var local = value.slice(0, at), host = value.slice(at + 1);
    if (local.length > 1023 || /["&'/:<>@]/.test(local)) return issue(field, "część konta JID jest nieprawidłowa.");
    var invalidHost = domain(host, field);
    if (invalidHost) return issue(field, "domena JID musi być poprawną nazwą DNS.");
    if (allowedDomain && host.toLowerCase() !== allowedDomain.toLowerCase()) return issue(field, "domena JID musi być równa domenie XMPP.");
    return null;
  }

  function email(value) {
    if (typeof value !== "string" || value.length > 254 || /[\u0000-\u0020\u007f-\u009f]/.test(value)) return issue("acmeEmail", "musi być poprawnym adresem e-mail ACME.");
    var parts = value.split("@");
    if (parts.length !== 2 || !parts[0] || parts[0].length > 64 || /[<>(),;:\\"\[\]]/.test(parts[0]) || domain(parts[1], "acmeEmail")) return issue("acmeEmail", "musi być poprawnym adresem e-mail ACME z domeną DNS.");
    return null;
  }

  function validate(config) {
    var errors = [];
    if (!config || typeof config !== "object" || Array.isArray(config)) return [issue("config", "konfiguracja musi być obiektem.")];
    ["domain", "mucDomain", "uploadDomain", "webDomain"].forEach(function (key) {
      if (typeof config[key] !== "string" || !config[key]) errors.push(issue(key, "jest wymagane i musi być nazwą domenową."));
    });
    ["domain", "mucDomain", "uploadDomain", "webDomain"].forEach(function (key) {
      if (config[key] !== undefined && config[key] !== null) {
        var problem = domain(config[key], key);
        if (problem) errors.push(problem);
      }
    });
    if (typeof config.domain === "string") {
      var seenDomains = Object.create(null);
      ["domain", "mucDomain", "uploadDomain", "webDomain"].forEach(function (key) {
        if (typeof config[key] !== "string") return;
        var normalized = config[key].toLowerCase();
        if ((key === "mucDomain" || key === "uploadDomain") && normalized === config.domain.toLowerCase()) errors.push(issue(key, "musi różnić się od domeny XMPP, bo używa jej osobny komponent Prosody."));
        if (key !== "webDomain" && seenDomains[normalized]) errors.push(issue(key, "koliduje z domeną komponentu „" + seenDomains[normalized] + "”."));
        if (key !== "webDomain") seenDomains[normalized] = key;
      });
    }
    var port = config.port === undefined ? 5222 : config.port;
    if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push(issue("port", "musi być liczbą całkowitą z zakresu 1–65535."));
    if (config.tls !== undefined && typeof config.tls !== "boolean") errors.push(issue("tls", "musi mieć wartość true albo false."));
    else if (config.tls === false) errors.push(issue("tls", "TLS jest wymagany dla połączeń klientów i federacji."));
    var mailProblem = email(config.acmeEmail);
    if (mailProblem) errors.push(mailProblem);
    if (config.admins !== undefined && !Array.isArray(config.admins)) errors.push(issue("admins", "musi być listą JID-ów administratorów."));
    else {
      var seenAdmins = Object.create(null);
      (config.admins || []).forEach(function (value, index) {
      var problem = jid(value, "admins[" + index + "]", config.domain);
      if (problem) errors.push(problem);
        else {
          var normalized = value.toLowerCase();
          if (seenAdmins[normalized]) errors.push(issue("admins[" + index + "]", "powtarza JID administratora „" + value + "”."));
          seenAdmins[normalized] = true;
        }
      });
    }
    return errors;
  }

  function format(errors) {
    return errors.map(function (item) { return "BŁĄD [" + item.field + "] " + item.message; }).join("\n");
  }

  return { validate: validate, format: format };
});
