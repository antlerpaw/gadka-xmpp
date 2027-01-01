#!/usr/bin/env node
"use strict";

var fs = require("node:fs");
var path = require("node:path");
var healthcheck = require("./healthcheck.js");

function loadConfig(file) {
  var source = fs.readFileSync(file, "utf8");
  var match = source.match(/window\.GADKA_XMPP\s*=\s*(\{[\s\S]*?\})\s*;?/);
  if (!match) throw new Error("Nie znaleziono obiektu window.GADKA_XMPP.");
  // config.js is a small, local JavaScript object; run it in an isolated context.
  var vm = require("node:vm");
  var sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { timeout: 1000, filename: file });
  return sandbox.window.GADKA_XMPP;
}

function main(args) {
  var file = args[0] ? path.resolve(args[0]) : path.join(__dirname, "config.js");
  var config;
  try { config = loadConfig(file); } catch (error) {
    process.stderr.write("BŁĄD [config_read] Nie można odczytać konfiguracji: " + error.message + "\n");
    return 2;
  }
  var report = healthcheck.inspect(config, "https:");
  process.stdout.write(healthcheck.formatReport(report) + "\n");
  return report.problems.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { loadConfig: loadConfig, main: main };
