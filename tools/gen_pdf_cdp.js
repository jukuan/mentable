#!/usr/bin/env node
/* Final: build a print-copy of pdf.html (no CSS @page, no zoom) and emit exact A0
   landscape PDF via CDP Page.printToPDF with explicit paper + 28mm margins. */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SRC = "/Users/yulyan.misyukevich/proj/mentable/pdf.html";
const OUT = "/Users/yulyan.misyukevich/proj/mentable/periodic-table.pdf";
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "a0print-"));
const MM2IN = 1 / 25.4;
const MARGIN = 28 * MM2IN;                 // 28mm margins
const PAPER = { paperWidth: 1189 * MM2IN, paperHeight: 841 * MM2IN }; // A0 landscape

// 1. print-copy: keep --s:4; replace the named @page size (A0) with explicit
//    dimensions — headless Chrome ignores named sizes but honors length values
let html = fs.readFileSync(SRC, "utf8");
html = html
  .replace(/@media screen \{ body \{ zoom: \.25; \} \}[\s\S]*?@media print \{ body \{ zoom: 1; \} \}\n?/g, "")
  .replace(/@page\s*\{[^}]*\}/g, "@page { size: 1189mm 841mm; margin: 28mm; }");
fs.writeFileSync(path.join(TMP, "pdf.html"), html);
fs.copyFileSync("/Users/yulyan.misyukevich/proj/mentable/pdf.css", path.join(TMP, "pdf.css"));
console.log("print-copy written; @page removed:", !/@page\s*\{/.test(html), "| zoom removed:", !html.includes("zoom"));

const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run",
  `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "chrome-a0-"))}`, "--remote-debugging-port=0", "about:blank"],
  { stdio: ["ignore", "pipe", "pipe"] });
const wait = ms => new Promise(r => setTimeout(r, ms));
const getWs = () => new Promise((res, rej) => {
  let buf = "";
  const on = d => { buf += d; const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf); if (m) { chrome.stderr.off("data", on); res(m[1]); } };
  chrome.stderr.on("data", on);
  setTimeout(() => rej(new Error("no ws")), 10000);
});

(async () => {
  const ws = new WebSocket(await getWs());
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, m => m.error ? rej(new Error(method + " " + JSON.stringify(m.error))) : res(m.result));
    ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Page.navigate", { url: "file://" + path.join(TMP, "pdf.html") }, sessionId);
  await wait(2500); // fonts settle

  const { data } = await send("Page.printToPDF", {
    ...PAPER,
    printBackground: true,
    preferCSSPageSize: true,
    marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0,
  }, sessionId);
  const buf = Buffer.from(data, "base64");
  fs.writeFileSync(OUT, buf);
  const mb = (/\bMediaBox\s*\[[^\]]*\]/.exec(buf.toString("latin1")) || [])[0];
  const pages = (buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log("written", OUT, buf.length, "bytes | MediaBox:", mb, "| pages:", pages);
  process.exit(0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
