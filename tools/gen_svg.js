#!/usr/bin/env node
/* Generate periodic-table.svg (A0 landscape, mm units) from the CURRENT pdf.html.
   Geometry mirrors the print layout: A0 1189x841, 28mm margins, --s:4 scale.
   Re-run after any pdf.html content change to regenerate. */
const fs = require("fs");

const SRC = "/Users/yulyan.misyukevich/proj/mentable/pdf.html";
const OUT = "/Users/yulyan.misyukevich/proj/mentable/periodic-table.svg";

const html = fs.readFileSync(SRC, "utf8");
const S = 4;                                   // scale factor (A0)
const PAGE = { w: 1189, h: 841 };
const MARGIN = 28;
const AREA_W = PAGE.w - 2 * MARGIN;            // 1133
const GAP = 0.9 * S;                           // 3.6
const COLS = 18;
const TABLE_W = AREA_W - 8 * S;                // 1101 (calc(100% - 8mm))
const COL_W = (TABLE_W - (COLS - 1) * GAP) / COLS;
const ROW_H = [4, 13.5, 13.5, 13.5, 13.5, 13.5, 13.5, 13.5, 4, 13.5, 13.5].map(v => v * S);
const rowY = [];                               // y of each grid row, relative to table
{ let y = 0; for (const h of ROW_H) { rowY.push(y); y += h + GAP; } }
const TABLE_Y_REL = 0;                          // filled below from measured stack
// content stack (measured from live print layout):
const H1_H = 30.69, H1_MB = 16;
const TABLE_H = ROW_H.reduce((a, b) => a + b, 0) + (ROW_H.length - 1) * GAP; // 553.96
const LEGEND_MT = 5 * S, LI_H = 16, FOOT_MT = 2.5 * S, FOOT_H = 12;
const CONTENT_H = H1_H + H1_MB + TABLE_H + LEGEND_MT + LI_H + FOOT_MT + FOOT_H;
const PAGE_CONTENT_H = 196 * S;                // .page height in print = 784
const PAGE_TOP = MARGIN + (785 - PAGE_CONTENT_H) / 2;   // 28.5 (centered in 785mm page area)
const CONTENT_TOP = PAGE_TOP + (PAGE_CONTENT_H - CONTENT_H) / 2;
const TABLE_X = MARGIN + (AREA_W - TABLE_W) / 2;        // 44
const TABLE_Y = CONTENT_TOP + H1_H + H1_MB;

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f2 = n => +n.toFixed(2);

// ---- parse cells from pdf.html ----
const cellRe = /<div class="el" style="background:([^;]+);color:([^;]+);grid-column:([\d.]+);grid-row:(\d+)">\s*<span class="num">([^<]*)<\/span>\s*<span class="sym">([^<]*)<\/span>\s*<span class="(nm[^"]*)">([^<]*)<\/span>\s*<span class="ms">([^<]*)<\/span>/g;
const cells = [];
let m;
while ((m = cellRe.exec(html))) {
  cells.push({ bg: m[1], tx: m[2], col: Math.round(parseFloat(m[3])), row: +m[4],
    num: m[5], sym: m[6], nmCls: m[7], nm: m[8], ms: m[9] });
}
// ---- legend ----
const liRe = /<span class="li"><span class="sw" style="background:([^;]+);border-color:([^"]+)"><\/span>([^<]+)<\/span>/g;
const legend = [];
while ((m = liRe.exec(html))) legend.push({ bg: m[1], tx: m[2], t: m[3] });
// ---- footnote & title ----
const foot = (/<p class="foot">([^<]+)<\/p>/.exec(html) || [])[1] || "";
const title = (/<h1>([^<]+)<\/h1>/.exec(html) || [])[1] || "";

// ---- measured text offsets (from live print layout, relative to their block) ----
const F = { num: 1.9 * S, sym: 4.7 * S, nm: 2 * S, nml: 2.1 * S, ms: 1.9 * S, gh: 2 * S, li: 2 * S, fblab: 2.2 * S, foot: 2.2 * S, h1: 6.5 * S };
const cap = font => 0.36 * font;               // cap-height/2 approximation
const OFF = { num: [3.6, 3.2, 8.4], sym: [3.6, 8.39, 21.6], nm: [3.6, 29.99, 11.6], ms: [3.6, 42.38, 8.4] };

const t = [];
const add = s => t.push(s);
add(`<?xml version="1.0" encoding="UTF-8"?>`);
add(`<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE.w}mm" height="${PAGE.h}mm" viewBox="0 0 ${PAGE.w} ${PAGE.h}" font-family='Roboto, "Segoe UI", Arial, sans-serif'>`);
add(`<rect width="${PAGE.w}" height="${PAGE.h}" fill="#ffffff"/>`);
// title
add(`<text x="${PAGE.w / 2}" y="${f2(CONTENT_TOP + H1_H / 2 + cap(F.h1) * 2)}" font-size="${F.h1}" font-weight="700" fill="#202124" text-anchor="middle">${esc(title)}</text>`);
// group header numbers
for (let c = 1; c <= COLS; c++) {
  const x = TABLE_X + (c - 1) * (COL_W + GAP);
  add(`<text x="${f2(x + COL_W / 2)}" y="${f2(TABLE_Y + ROW_H[0] / 2 + cap(F.gh) * 2)}" font-size="${F.gh}" font-weight="700" fill="#5f6368" text-anchor="middle">${c}</text>`);
}
// f-block row labels
[["58–71", 10], ["90–103", 11]].forEach(([txt, row]) => {
  const y = TABLE_Y + rowY[row - 1];
  const right = TABLE_X + 3 * COL_W + 2 * GAP - 1.5 * S;
  add(`<text x="${f2(right)}" y="${f2(y + ROW_H[row - 1] / 2 + cap(F.fblab) * 2)}" font-size="${F.fblab}" fill="#5f6368" text-anchor="end">${txt}</text>`);
});
// element cells
for (const c of cells) {
  const x = TABLE_X + (c.col - 1) * (COL_W + GAP);
  const y = TABLE_Y + rowY[c.row - 1];
  add(`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(COL_W)}" height="${f2(ROW_H[c.row - 1])}" rx="${1 * S}" fill="${c.bg}"/>`);
  const font = { num: F.num, sym: F.sym, nm: c.nmCls.includes("nm-l") ? F.nml : F.nm, ms: F.ms };
  const spec = [
    ["num", c.num, "start", x + OFF.num[0], null, F.num, "0.85", "400"],
    ["sym", c.sym, "middle", x + COL_W / 2, null, F.sym, "1", "700"],
    ["nm", c.nm, "middle", x + COL_W / 2, null, font.nm, "1", "400"],
    ["ms", c.ms, "middle", x + COL_W / 2, null, F.ms, "0.7", "400"]
  ];
  for (const [cls, text, anchor, tx, , fnt, op, weight] of spec) {
    const relY = OFF[cls][1], relH = OFF[cls][2];
    add(`<text x="${f2(tx)}" y="${f2(y + relY + relH / 2 + cap(fnt) * 2)}" font-size="${fnt}" fill="${c.tx}" fill-opacity="${op}" font-weight="${weight}" text-anchor="${anchor}">${esc(text)}</text>`);
  }
}
// legend
const liY = TABLE_Y + TABLE_H + LEGEND_MT;
legend.forEach((it, i) => {
  // x positions taken from measured live layout (items flow left-to-right from table x)
  const xs = [16, 126.78, 204.85, 304.51, 440.71, 511.76, 630.82, 732.66, 805.75, 875.67];
  const x = MARGIN + (AREA_W - TABLE_W) / 2 + (xs[i] - 16);
  add(`<rect x="${f2(x)}" y="${f2(liY + 1.2)}" width="${f2(13.59)}" height="${f2(13.59)}" rx="${f2(0.6 * S)}" fill="${it.bg}" stroke="${it.tx}" stroke-width="${f2(0.3 * S)}"/>`);
  add(`<text x="${f2(x + 13.59 + 4.8)}" y="${f2(liY + LI_H / 2 + cap(F.li) * 2)}" font-size="${F.li}" fill="#3c4043">${esc(it.t)}</text>`);
});
// footnote
const footY = liY + LI_H + FOOT_MT;
add(`<text x="${f2(TABLE_X)}" y="${f2(footY + FOOT_H / 2 + cap(F.foot) * 2)}" font-size="${F.foot}" fill="#5f6368">${esc(foot)}</text>`);
add(`</svg>`);

fs.writeFileSync(OUT, t.join("\n"));
console.log("written", OUT, fs.statSync(OUT).size, "bytes | cells:", cells.length, "| legend:", legend.length);
