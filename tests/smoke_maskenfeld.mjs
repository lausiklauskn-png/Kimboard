#!/usr/bin/env node
/* Smoke — Kimboard: Masken-Feld im echten Browser. Erfundene Angaben, kein Netz nach draußen. */
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const wurzel = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let chromium;
const hole = createRequire(import.meta.url);
try { try { ({ chromium } = hole("playwright-core")); } catch { ({ chromium } = hole("playwright")); } }
catch { console.log("nicht lauffähig: Cannot find package 'playwright'"); process.exit(2); }
let pass = 0, fail = 0;
const ok = (c, n, i) => { if (c) { pass++; console.log("  ok   " + n); } else { fail++; console.log("  FAIL " + n + (i !== undefined ? "  → " + i : "")); } };
const TYP = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".css": "text/css" };
const dienst = createServer((q, a) => {
  const p = resolve(wurzel, "." + decodeURIComponent(q.url.split("?")[0]));
  if (!p.startsWith(wurzel) || !existsSync(p) || statSync(p).isDirectory()) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { "content-type": TYP[extname(p)] || "application/octet-stream" }); a.end(readFileSync(p));
}).listen(0);
const basis = "http://127.0.0.1:" + dienst.address().port;
const fest = "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(fest) ? { executablePath: fest, args: ["--no-sandbox"] } : {});
const seite = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
await seite.route((u) => !u.href.startsWith(basis), (r) => r.abort());
const fehler = []; seite.on("pageerror", (e) => fehler.push(e.message));
await seite.goto(basis + "/index.html", { waitUntil: "load" });
await seite.waitForFunction(() => window.SbkimMatch && window.SbkimPseudonym);
ok(!(await seite.isVisible("#maskebox")), "1 ohne Cloud-Anbieter kein Feld");
await seite.selectOption("#judgeprov", "claude");
ok(await seite.isVisible("#maskebox"), "2 bei Cloud-Anbieter ist das Feld da");
const sperre = () => seite.evaluate(() => window.SbkimMatch.kiRichterSperre());
ok((await sperre()) !== null, "3 leer: gesperrt");
await seite.click("#maskebox summary");
await seite.fill("#maskewerte", "Zenobia Quellwasser\nKundennummer 4711-22");
ok((await sperre()) === null, "4 mit Eintrag: frei", await sperre());
const t = await seite.evaluate(() => window.SbkimMatch.kiMaske(["Zenobia hat Kundennummer 4711-22, IBAN DE89 3704 0044 0532 0130 00, Mail a@beispiel.test. Die Kundennummer fehlt sonst."]).texte[0]);
ok(!/Zenobia|4711-22|DE89|a@beispiel/.test(t), "5 Eingetragenes und Erkanntes ist verdeckt", t);
ok(t.includes("Die Kundennummer fehlt sonst"), "6 eine Angabe mit Ziffern wird nicht in Wörter zerlegt", t);
await seite.reload({ waitUntil: "load" });
await seite.waitForFunction(() => window.SbkimMatch && window.SbkimPseudonym);
ok((await seite.inputValue("#maskewerte")).includes("4711-22") && (await sperre()) === null, "7 die Liste bleibt nach dem Neuladen");
ok(fehler.length === 0, "8 keine Seitenfehler", fehler.join(" | "));
await browser.close(); dienst.close();
console.log(`\n== Ergebnis: ${pass} ok, ${fail} FAIL ==`);
process.exit(fail ? 1 : 0);
