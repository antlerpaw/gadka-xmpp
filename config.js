// gadka XMPP web client configuration.
// Edit these after a human deploys the Prosody server on a real domain.
// Query parameters override everything, for example:
//   ?domain=xmpp.example.org&room=gadka&ws=wss://xmpp.example.org/xmpp-websocket
window.GADKA_XMPP = {
  domain: "xmpp.example.org",
  mucDomain: "conference.xmpp.example.org",
  room: "gadka",
  websocketUrl: "wss://xmpp.example.org/xmpp-websocket",
  boshUrl: "https://xmpp.example.org/http-bind",
  reconnect: {
    maxAttempts: 8,
    baseDelayMs: 1000,
    maxDelayMs: 30000,
    jitterRatio: 0.2
  }
};
