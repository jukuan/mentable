#!/usr/bin/env node
/* Generate assets/docs/og-image.png (1200x630) from assets/docs/periodic-table.svg
 * via headless Chrome + CDP Page.captureScreenshot. Run from the project root.
 * Social scrapers can't render SVG og:image, so we rasterize the existing SVG. */
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SRC = path.resolve("assets/docs/periodic-table.svg");
const OUT = path.resolve("assets/docs/og-image.png");
const W = 1200, H = 630;                       // canonical Open Graph image size

const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run",
  `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "chrome-og-"))}`,
  "--remote-debugging-port=0", "about:blank"],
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
  await send("Emulation.setDeviceMetricsOverride",
    { width: W, height: H, deviceScaleFactor: 1, mobile: false }, sessionId);
  // wrap the SVG in a page that scales it to fit the OG frame (the SVG is sized in mm)
  const wrapper = path.join(path.dirname(OUT), "og-wrapper.html");
  fs.writeFileSync(wrapper,
    `<!doctype html><html><body style="margin:0;background:#fff;display:flex;align-items:center;justify-content:center;height:${H}px">` +
    `<img src="file://${SRC}" style="height:${H}px"></body></html>`);
  await send("Page.navigate", { url: "file://" + wrapper }, sessionId);
  await wait(2000);
  const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
  fs.writeFileSync(OUT, Buffer.from(data, "base64"));
  console.log("written", OUT, fs.statSync(OUT).size, "bytes");
  process.exit(0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
