const fs = require("fs");
const d = require("/tmp/elements_be.json");

const OUT = "/Users/yulyan.misyukevich/proj/mentable";

const COLORS = {
  "alkali_metal":                 { bg: "hsl(191,100%,92%)", tx: "#00758C" },
  "alkaline_earth_metal":         { bg: "hsl(0,100%,95%)",   tx: "#D60024" },
  "transition_metal":             { bg: "hsl(271,84%,95%)",  tx: "#6232EC" },
  "post-transition_metal":        { bg: "hsl(151,74%,91%)",  tx: "#002C00" },
  "metalloid":                    { bg: "hsl(46,94%,94%)",   tx: "#945700" },
  "reactive_nonmetal":            { bg: "hsl(215,100%,94%)", tx: "#0060F0" },
  "noble_gas":                    { bg: "hsl(350,100%,95%)", tx: "#CD1D5E" },
  "lanthanide":                   { bg: "hsl(203,100%,94%)", tx: "#003355" },
  "actinide":                     { bg: "hsl(25,100%,92%)",  tx: "#C73200" },
  "unknown_chemical_properties":  { bg: "hsl(240,7%,91%)",   tx: "#3F374F" }
};
const typeKey = t => t.toLowerCase().split(" ").join("_");

// Atomic masses per IUPAC (Periodic Table of the Elements, 4 May 2022 / CIAAW 2021),
// abbreviated as in the official IUPAC table. Elements with no stable nuclides use
// the mass number of the longest-lived (most stable) known isotope in brackets,
// e.g. Bohrium [270] (NUBASE2020 evaluation).
const MASS = [
  null, // index 0 unused
  "1.008", "4.0026", "6.94", "9.0122", "10.81", "12.011", "14.007", "15.999",
  "18.998", "20.180", "22.990", "24.305", "26.982", "28.085", "30.974", "32.06",
  "35.45", "39.95", "39.098", "40.078", "44.956", "47.867", "50.942", "51.996",
  "54.938", "55.845", "58.933", "58.693", "63.546", "65.38", "69.723", "72.630",
  "74.922", "78.971", "79.904", "83.798", "85.468", "87.62", "88.906", "91.224",
  "92.906", "95.95", "[97]", "101.07", "102.91", "106.42", "107.87", "112.41",
  "114.82", "118.71", "121.76", "127.60", "126.90", "131.29", "132.91", "137.33",
  "138.91", "140.12", "140.91", "144.24", "[145]", "150.36", "151.96", "157.25",
  "158.93", "162.50", "164.93", "167.26", "168.93", "173.05", "174.97", "178.49",
  "180.95", "183.84", "186.21", "190.23", "192.22", "195.08", "196.97", "200.59",
  "204.38", "207.2", "208.98", "[209]", "[210]", "[222]", "[223]", "[226]",
  "[227]", "232.04", "231.04", "238.03", "[237]", "[244]", "[243]", "[247]",
  "[247]", "[251]", "[252]", "[257]", "[258]", "[259]", "[266]", "[267]",
  "[268]", "[269]", "[270]", "[269]", "[277]", "[281]", "[282]", "[285]",
  "[286]", "[290]", "[290]", "[293]", "[294]", "[294]"
];
const massOf = e => MASS[e.number];

// scale unit: every dimension in the stylesheet is written as
// calc(var(--s) * N mm), so the same stylesheet serves A4 (--s:1) and A0 (--s:4)
const u = n => `calc(var(--s) * ${n}mm)`;

const css = `/* Periodic table for PDF printing.
   Scale factor --s: 1 = A4 landscape, 4 = A0 landscape.
   Every dimension is calc(var(--s) * Nmm) so the layout scales exactly. */

:root { --s: 1; }

* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; padding: 0; }

body {
  background: #e8eaed;
  font-family: "Google Sans", Roboto, "Segoe UI", Arial, sans-serif;
  color: #202124;
  min-width: 1120px;              /* desktop-only: scroll instead of reflow */
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  justify-content: safe center;
}

.page {
  width: ${u(283)};            /* A4 landscape minus 7mm margins */
  margin: 24px auto;
  padding: ${u(6)} 0 ${u(4)};
  background: #fff;
  box-shadow: 0 2px 12px rgba(0,0,0,.18);
}

h1 {
  margin: 0 0 ${u(4)};
  font-size: ${u(6.5)};
  font-weight: 700;
  text-align: center;
  letter-spacing: ${u(0.2)};
}

.table {
  display: grid;
  grid-template-columns: repeat(18, 1fr);
  grid-template-rows: ${u(4)} repeat(7, ${u(13.5)}) ${u(4)} repeat(2, ${u(13.5)});
  gap: ${u(1)};
  width: calc(100% - ${u(8)});
  margin: 0 auto;
}

.gh {
  font-size: ${u(2.4)};
  line-height: ${u(4)};
  text-align: center;
  color: #5f6368;
  font-weight: 700;
}

.el {
  position: relative;
  height: 100%;
  border-radius: ${u(1)};
  padding: ${u(0.8)} ${u(0.9)};
  overflow: hidden;
  text-align: center;
}

.num, .ms { display: block; font-size: ${u(1.9)}; line-height: ${u(2.4)}; opacity: .85; }
.num { position: absolute; top: ${u(0.8)}; left: ${u(0.9)}; }
.sym { display: block; font-size: ${u(4.8)}; font-weight: 700; line-height: ${u(6)}; margin-top: ${u(2.4)}; }
.nm  { display: block; font-size: ${u(2.05)}; line-height: ${u(2.5)}; white-space: nowrap; }
.nm-l { font-size: ${u(1.75)}; letter-spacing: ${u(-0.05)}; }
.ms  { margin-top: ${u(0.2)}; opacity: .7; }

.fblab {
  font-size: ${u(2.2)};
  color: #5f6368;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: ${u(1.5)};
}

.legend {
  width: calc(100% - ${u(8)});
  margin: ${u(5)} auto 0;
  display: flex;
  flex-wrap: wrap;
  gap: ${u(1.2)} ${u(4)};
}

.foot {
  width: calc(100% - ${u(8)});
  margin: ${u(2.5)} auto 0;
  font-size: ${u(2.2)};
  line-height: ${u(3)};
  color: #5f6368;
}

.li {
  font-size: ${u(2.4)};
  line-height: ${u(4)};
  color: #3c4043;
  display: inline-flex;
  align-items: center;
}

.sw {
  display: inline-block;
  width: ${u(3.4)};
  height: ${u(3.4)};
  border-radius: ${u(0.6)};
  border: ${u(0.3)} solid;
  margin-right: ${u(1.2)};
}

.hint {
  text-align: center;
  color: #5f6368;
  font-size: ${u(3)};
  margin: 14px 0 0;
}

/* Print: A4 landscape, single page, content centered on the page */
@page { size: A4 landscape; margin: 7mm; }
@media print {
  html, body { height: 100%; background: #fff; min-width: 0; }
  .page {
    width: auto;
    height: calc(var(--s) * 196mm);   /* printable height of the page */
    margin: 0;
    padding: 0;
    box-shadow: none;
    display: flex;
    flex-direction: column;
    justify-content: center;          /* vertical centering */
  }
  .hint { display: none; }
  .table, .legend { page-break-inside: avoid; }
}
`;

const style = (e, col, row) => {
  const c = COLORS[typeKey(e.type)];
  const ms = massOf(e);
  const nmCls = e.name.length >= 11 ? "nm nm-l" : "nm";
  return `    <div class="el" style="background:${c.bg};color:${c.tx};grid-column:${col};grid-row:${row}">` +
    `<span class="num">${e.number}</span><span class="sym">${e.symbol}</span>` +
    `<span class="${nmCls}">${e.name}</span><span class="ms">${ms}</span></div>`;
};

// f-block rows (lanthanides / actinides placed under columns 4-17)
const lanth = d.filter(e => e.period === 6 && e.group > 3 && e.group < 4);
const actin = d.filter(e => e.period === 7 && e.group > 3 && e.group < 4);
const fbRow = (list, row) => list
  .map(e => style(e, 3 + Math.round((e.group - 3) * 100), row))
  .join("\n");

const groupHeader = Array.from({ length: 18 }, (_, i) =>
  `    <div class="gh" style="grid-column:${i + 1};grid-row:1">${i + 1}</div>`).join("\n");

// legend in order of first appearance, Belarusian type names
const legendTypes = [];
const seen = new Set();
for (const e of d) { if (!seen.has(e.type)) { seen.add(e.type); legendTypes.push(e); } }
const legend = legendTypes.map(e => {
  const c = COLORS[typeKey(e.type)];
  return `      <span class="li"><span class="sw" style="background:${c.bg};border-color:${c.tx}"></span>${e.type_localized}</span>`;
}).join("\n");

const markup = (extraHead, hintText) => `<!DOCTYPE html>
<html lang="be" class="notranslate" translate="no">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Перыядычная табліца элементаў — для друку PDF</title>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap" rel="stylesheet" />
<link rel="stylesheet" type="text/css" href="./pdf.css" />
${extraHead}
</head>
<body>
<div class="page">
  <h1>Перыядычная табліца элементаў</h1>
  <div class="table">
${groupHeader}
${d.filter(e => e.line).map(e => style(e, e.group, e.period + 1)).join("\n")}
${`    <div class="fblab" style="grid-column:1 / span 3;grid-row:10">58–71</div>`}
${fbRow(lanth, 10)}
${`    <div class="fblab" style="grid-column:1 / span 3;grid-row:11">90–103</div>`}
${fbRow(actin, 11)}
  </div>
  <div class="legend">
${legend}
  </div>
  <p class="foot">[266] — масавы нумар найбольш стабільнага вядомага ізатопа (IUPAC, NUBASE2020)</p>
</div>
<p class="hint">${hintText}</p>
</body>
</html>
`;

fs.writeFileSync(`${OUT}/pdf.css`, css);
fs.writeFileSync(`${OUT}/pdf.html`, markup("", "Друк: Ctrl+P / ⌘P → A4 (альбомная арыентацыя) → «Фонавая графіка» укл."));

console.log("written: pdf.css, pdf.html");
