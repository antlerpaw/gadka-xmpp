#!/usr/bin/env node
"use strict";

var fs = require("node:fs");
var path = require("node:path");
var healthcheck = require("./healthcheck.js");

function loadConfig(file) {
  var source = fs.readFileSync(file, "utf8");
  if (source.length > 65536) throw new Error("Plik konfiguracji przekracza limit 64 KiB.");
  // config.js is a small, local JavaScript object; run it in an isolated context.
  var vm = require("node:vm");
  var sandbox = { window: Object.create(null) };
  vm.runInNewContext(source, sandbox, { timeout: 1000, filename: file });
  var config = sandbox.window.GADKA_XMPP;
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error("window.GADKA_XMPP musi być obiektem konfiguracji.");
  }
  return config;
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
