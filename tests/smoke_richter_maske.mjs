// KI-Richter nur mit Maske (Sage Bau 04.K): der eigene Richter der Seite.
// Erfundene Daten; der Anbieter-Aufruf ist abgefangen. Ohne Browser.
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lies = (p) => readFileSync(resolve(root, p), "utf8");
const still = { info() {}, warn() {}, log() {} };
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log("  ✓ " + n); } else { fail++; console.log("  ✗ " + n + (x !== undefined ? "  →  " + x : "")); } };

const html = lies(process.env.SBKIM_SEITE || "index.html");
const stueck = (von, bis) => { const i = html.indexOf(von); return i < 0 ? "" : html.slice(i, html.indexOf(bis, i)); };

async function lauf({ namen, aus } = {}, anbieter = "claude") {
  const w = {}; w.window = w;
  for (const f of ["modules/25_pseudonym.js", "modules/04_match.js"]) new Function("window", "globalThis", "console", lies(f))(w, w, still);
  if (namen) w.SAGE_KI_MASKE_NAMEN = namen;
  if (aus) w.SAGE_KI_RICHTER_AUS = true;
  const gesendet = [];
  const el = () => ({ style: {}, setAttribute() {}, textContent: "", className: "" });
  const antwort = { ev: { content: "Frag Zenobia Quellwasser" }, judgeBadge: el(), grund: el(), li: el() };
  const fn = new Function("window", "$", "CLOUD_PROVIDERS", "getVerdicts", "richterAuswahl", "RICHTER_AUSGESCHLOSSEN",
    stueck("function richterSperre(", "// Schalter ausgrauen") +
    stueck("function buildJudgePrompt(", "// ==== RICHTER-PRÜFUNG-ANFANG") +
    stueck("async function judgeView(", "// UI-Verdrahtung.") + "\nreturn judgeView;")(
    w, () => ({ value: anbieter }), ["claude", "gemini", "openrouter"],
    async (p) => { gesendet.push(p); return [{ i: 0, score: 0.9, grund: "nennt ⟦NAME-1⟧" }]; },
    () => ({ frageGesperrt: false, senden: [0], ausgeschlossen: [] }), "");
  let fehler = null;
  try { await fn({ qEv: { content: "Wer kennt Zenobia Quellwasser?" }, answers: [antwort], answersUl: { appendChild() {} } }); }
  catch (e) { fehler = e.message; }
  return { gesendet, fehler, grund: antwort.grund.textContent };
}

for (const a of ["claude", "gemini", "openrouter"]) {
  const r = await lauf({ namen: ["Zenobia Quellwasser"] }, a);
  ok(a + ": mit Maske kein Name in der Anfrage", r.gesendet.length === 1 && !/zenobia|quellwasser/i.test(r.gesendet[0]), r.fehler);
  const s = await lauf({}, a);
  ok(a + ": ohne Namensliste geht nichts hinaus", s.gesendet.length === 0 && /gesperrt/.test(s.fehler || ""), s.gesendet.length);
}
ok("Begründung wird lokal zurückgesetzt", /Zenobia|Quellwasser/.test((await lauf({ namen: ["Zenobia Quellwasser"] })).grund));
ok("SAGE_KI_RICHTER_AUS sperrt", (await lauf({ namen: ["Zenobia Quellwasser"], aus: true })).gesendet.length === 0);
ok("die Maske steht im Offline-Vorrat", /"\.\/modules\/25_pseudonym\.js"/.test(lies("sw.js")));

console.log(`\n${pass} Proben grün, ${fail} rot`);
if (fail) process.exit(1);
