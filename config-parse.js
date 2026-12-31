(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaConfig = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var LIMITS = { domain: 253, muc: 253, room: 1023, ws: 2048, bosh: 2048 };
  var DEFAULTS = {
    domain: "xmpp.example.org",
    room: "gadka"
  };

  function fail(field, message) {
    return { ok: false, field: field, error: message };
  }

  function cleanString(value, field, maxLength) {
    if (typeof value !== "string") return fail(field, "must be text");
    if (value.length > maxLength) return fail(field, "is too long");
    if (/[\u0000-\u0020\u007f-\u009f]/.test(value)) return fail(field, "contains whitespace or control characters");
    return { ok: true, value: value };
  }

  function validDomain(value, field) {
    var checked = cleanString(value, field, LIMITS[field]);
    if (!checked.ok) return checked;
    var domain = checked.value;
    if (!domain || domain.indexOf("@") !== -1 || domain.indexOf("/") !== -1 || domain.indexOf(":") !== -1 || domain.indexOf("?") !== -1 || domain.indexOf("#") !== -1) {
      return fail(field, "must be a domain name");
    }
    var labels = domain.split(".");
    if (labels.some(function (label) {
      return !label || label.length > 63 || !/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label);
    })) return fail(field, "must be a valid domain name");
    return { ok: true, value: domain };
  }

  function validRoom(value) {
    var checked = cleanString(value, "room", LIMITS.room);
    if (!checked.ok) return checked;
    if (!checked.value || checked.value.indexOf("@") !== -1 || /[\/\\?#]/.test(checked.value)) {
      return fail("room", "must be a room name without @, slash, or URL delimiters");
    }
    return { ok: true, value: checked.value };
  }

  function validEndpoint(value, field, allowedProtocols) {
    var checked = cleanString(value, field, LIMITS[field]);
    if (!checked.ok) return checked;
    var url;
    try { url = new URL(checked.value); } catch (_) { return fail(field, "must be an absolute URL"); }
    if (allowedProtocols.indexOf(url.protocol) === -1) return fail(field, "uses an unsupported URL protocol");
    if (!url.hostname || url.username || url.password) return fail(field, "must have a host and no embedded credentials");
    return { ok: true, value: url.href };
  }

  function sourceValue(params, config, key, configKey, fallback) {
    var fromQuery = params && typeof params.get === "function" ? params.get(key) : null;
    if (fromQuery !== null && fromQuery !== "") return fromQuery;
    var cfg = configKey && configKey in config ? config[configKey] : undefined;
    return cfg !== undefined && cfg !== null && cfg !== "" ? cfg : fallback;
  }

  function parse(params, config) {
    params = params || new URLSearchParams();
    config = config && typeof config === "object" ? config : {};
    var domain = validDomain(sourceValue(params, config, "domain", "domain", DEFAULTS.domain), "domain");
    if (!domain.ok) return domain;
    var muc = validDomain(sourceValue(params, config, "muc", "mucDomain", "conference." + domain.value), "muc");
    if (!muc.ok) return muc;
    var room = validRoom(sourceValue(params, config, "room", "room", DEFAULTS.room));
    if (!room.ok) return room;
    var ws = validEndpoint(sourceValue(params, config, "ws", "websocketUrl", "wss://" + domain.value + "/xmpp-websocket"), "ws", ["ws:", "wss:"]);
    if (!ws.ok) return ws;
    var boshValue = sourceValue(params, config, "bosh", "boshUrl", "https://" + domain.value + "/http-bind");
    var bosh = validEndpoint(boshValue, "bosh", ["http:", "https:"]);
    if (!bosh.ok) return bosh;
    return { ok: true, domain: domain.value, mucDomain: muc.value, room: room.value, websocketUrl: ws.value, boshUrl: bosh.value, roomJid: room.value + "@" + muc.value };
  }

  return { parse: parse };
});
