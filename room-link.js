(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaRoomLink = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function build(pageUrl, config) {
    if (!config || !config.ok) throw new TypeError("Valid room configuration required");
    var url = new URL(pageUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new TypeError("HTTP page URL required");
    url.username = "";
    url.password = "";
    url.search = "";
    url.hash = "";
    url.searchParams.set("domain", config.domain);
    url.searchParams.set("muc", config.mucDomain);
    url.searchParams.set("room", config.room);
    url.searchParams.set("ws", config.websocketUrl);
    url.searchParams.set("bosh", config.boshUrl);
    return url.href;
  }

  return { build: build };
});
