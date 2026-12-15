# Перыядычная табліца элементаў · Periodic Table PWA

A Belarusian-language, offline-capable PWA periodic table: tap any element to see a
3D model of its atom, its properties, and a fun fact. Includes print-ready A0
vector deliverables (PDF/SVG) generated from the same verified data.

## Features

- Mobile-first periodic table (horizontal scrolling, sticky group headers and first column)
- Element card with a 3D atom model — supports **AR on iOS** (AR Quick Look, `.usdz`)
  and Android (Scene Viewer / WebXR)
- Search by name, symbol, or atomic number
- Light / dark theme (follows the system, manually overridable)
- Legend chips that filter elements by type
- **Fully offline** after the first visit (service worker + "download all models" button, ~300 MB)
- Deep links: `index.html#el79` opens the element card directly
- Verified data: Belarusian element names, IUPAC 2022 / NUBASE2020 atomic masses,
  physical properties, electron shells

## Print deliverables

`assets/docs/periodic-table.pdf` and `assets/docs/periodic-table.svg` — exact A0
landscape, single page, vector. Regeneratable from `pdf.html` (see `tools/`).

## Run locally

Any static file server from the project root works:

```bash
python3 -m http.server 8999
# open http://localhost:8999/
```

A server (not `file://`) is required so the service worker can register.

## Tests

Zero dependencies (Node's built-in runner):

```bash
npm test --prefix test
# or: cd test && npm test
```

The suite validates the generated dataset (ordering, fields, palette, files on disk)
and every URL the app references (service-worker precache entries, asset references,
manifest) — it catches broken references and offline breakage.

## Project structure

```
index.html            markup only
sw.js                 service worker (precache + runtime cache) — must stay at the root
assets/               app.css, app.js, core.js, pwa-data.js, model-viewer.min.js, pdf.css
assets/docs/          periodic-table.pdf, periodic-table.svg
resources/            118 atom models (.glb + .usdz), one folder per element
pdf.html              script-free periodic table for PDF printing (A0)
tools/                data regeneration scripts + source datasets
test/                 Node test suite
```

Regenerating the data after edits to `pdf.html` (the source of truth for
names/masses/colors/positions):

```bash
python3 tools/gen_pwa_data.py
node tools/gen_svg.js
node tools/gen_pdf_cdp.js   # requires Google Chrome
```

## Data sources & attribution

- **3D atom models** (`.glb` / `.usdz`) — from the Google
  ["3D Periodic Table"](https://artsexperiments.withgoogle.com/periodic-table/) experiment.
- **`model-viewer.min.js`** — [Google's model-viewer](https://github.com/google/model-viewer) (Apache-2.0).
- **Belarusian element dataset** — parsed from the Google app, then verified and corrected
  against the Belarusian Wikipedia «Спіс хімічных элементаў».
- **Physical properties / electron shells** —
  [Bowserinator/Periodic-Table-JSON](https://github.com/Bowserinator/Periodic-Table-JSON)
  (Wikipedia-derived, CC0-1.0); values for elements ≥ 104 are predictions and are marked as such.
- **Atomic masses** — IUPAC 2022 + NUBASE2020 (bracketed values are the mass numbers of the
  longest-lived known isotopes).

## License

Project code: [MIT](LICENSE).
Third-party assets remain under the terms of their original sources (see attribution above).
