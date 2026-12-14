#!/usr/bin/env python3
"""Build pwa-data.js: pdf.html (назвы/масы/позіцыі/колеры) + адкрыты датасэт (шчыльнасць, адзіны стандарт, абалонкі) + Google-датасэт (факты, mp/bp дзе ёсць)."""
import json, re, html
from html.parser import HTMLParser

BE = {e["number"]: e for e in json.load(open("tools/data/elements_be.json"))}
OPEN = {e["number"]: e for e in json.load(open("tools/data/pt_open.json"))["elements"] if e["number"] <= 118}

TYPE_BY_BG = {
    "hsl(191,100%,92%)": "Шчолачны метал",
    "hsl(0,100%,95%)": "Шчолачназямельны метал",
    "hsl(271,84%,95%)": "Пераходны метал",
    "hsl(151,74%,91%)": "Постпераходны метал",
    "hsl(46,94%,94%)": "Паўметал",
    "hsl(215,100%,94%)": "Рэактыўны неметал",
    "hsl(316,100%,94%)": "Інэртны газ",
    "hsl(203,100%,94%)": "Лантаноід",
    "hsl(25,100%,92%)": "Актыноід",
    "hsl(240,7%,91%)": "Невядомыя ўласцівасці",
}

# Колькі для PWA: «Інэртны газ» пераведзены з ружовага (hsl 350, блізка да чырвонага
# шчолачназямельных) у маджэнтавы, каб дзве групы выразна адрозніваліся.
# pdf.html (друк) не закранаем.
BG_OVERRIDES = {
    "hsl(350,100%,95%)": {"bg": "hsl(316,100%,94%)", "fg": "#AD0DA0"},
}

def clean_num(v):
    v = str(v).strip()
    if not v:
        return None
    try:
        float(v)
        return float(v)
    except ValueError:
        m = re.search(r"[-+]?\d+(?:\.\d+)?", v)
        return float(m.group(0)) if m else None

def density_of(n):
    """Адзіная канвенцыя: шчыльнасць пры звычайных умовах (з адкрытага датасэту).
    Газы (<0.01 g/cm³) пераводзім у g/L для чытальнасці."""
    v = OPEN[n].get("density_g_cm3") or clean_num(OPEN[n].get("density"))
    if v is None:
        return None, None, None
    note = "прагноз" if n >= 104 else None
    if v < 0.01:
        return round(v * 1000, 5), "g/L", note
    return v, "g/cm³", note

class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.els = []
        self.cur = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "div" and "el" in a.get("class", "").split():
            st = dict(item.split(":", 1) for item in a["style"].split(";") if ":" in item)
            self.cur = {
                "bg": st["background"].strip(),
                "fg": st["color"].strip(),
                "col": int(st["grid-column"]), "row": int(st["grid-row"]),
            }
        elif tag == "span" and self.cur is not None:
            cls = a.get("class", "")
            if cls == "num": self.cur["_k"] = "n"
            elif cls == "sym": self.cur["_k"] = "s"
            elif cls.startswith("nm"): self.cur["_k"] = "name"
            elif cls == "ms": self.cur["_k"] = "mass"
    def handle_data(self, data):
        if self.cur is not None and "_k" in self.cur:
            k = self.cur.pop("_k")
            self.cur[k] = html.unescape(data).strip()
    def handle_endtag(self, tag):
        if tag == "div" and self.cur is not None and "n" in self.cur:
            self.els.append(self.cur)
            self.cur = None

p = P()
p.feed(open("pdf.html", encoding="utf-8").read())
assert len(p.els) == 118, len(p.els)

out = []
for e in sorted(p.els, key=lambda x: int(x["n"])):
    n = int(e["n"])
    be, op = BE[n], OPEN[n]
    ovr = BG_OVERRIDES.get(e["bg"])
    if ovr:
        e["bg"], e["fg"] = ovr["bg"], ovr["fg"]
    density, dunit, dnote = density_of(n)
    mp = clean_num(be["melting"]) or clean_num(op.get("melt"))
    bp = clean_num(be["boiling"]) or clean_num(op.get("boil"))
    out.append({
        "n": n, "s": e["s"], "name": e["name"], "mass": e["mass"],
        "bg": e["bg"], "fg": e["fg"], "col": e["col"], "row": e["row"],
        "type": TYPE_BY_BG[e["bg"]],
        "period": be["period"], "model": be["model"],
        "density": density, "dunit": dunit, "dnote": dnote,
        "mp": mp, "bp": bp,
        "disc": be["discovery"], "fact": be["fun_fact"],
        "shells": op.get("shells"),
    })

data = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
open("pwa-data.js", "w", encoding="utf-8").write(
    "// Звесткі: назвы/масы — правераныя (IUPAC 2022 + NUBASE2020, pdf.html);\n"
    "// шчыльнасць і электронныя абалонкі — адкрыты датасэт (Bowserinator/Wikipedia);\n"
    "// mp/bp — Google-датасэт, дапоўнена адкрытым; прагнозы пазначаны\n"
    "window.PT_DATA = " + data + ";\n"
)
print("wrote pwa-data.js,", len(out), "elements,", len(data), "bytes")
