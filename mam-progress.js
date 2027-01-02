(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GadkaMamProgress = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function create() {
    var pages = 0;
    var entries = 0;
    return {
      record: function (result) {
        if (!result || !Array.isArray(result.messages)) return false;
        pages += 1;
        entries += result.messages.length;
        return true;
      },
      snapshot: function () { return { responses: pages, entries: entries }; },
      text: function () {
        return "Historia MAM: odpowiedzi " + pages + ", otrzymane pozycje " + entries + ". Liczba pozycji obejmuje powtórzenia.";
      }
    };
  }

  return { create: create };
});
