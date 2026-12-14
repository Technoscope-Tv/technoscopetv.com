#!/usr/bin/env python3
"""Yayın sırasında _site/sitemap.xml ve _site/robots.txt üretir (TR/EN/DE ana sayfa + her kılavuz)."""
import json
import sys
from datetime import date
from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "_site"
SITE = "https://technoscopetv.com"
LANGS = ["tr", "en", "de"]
today = date.today().isoformat()

pages = [lambda l: f"{SITE}/" if l == "tr" else f"{SITE}/?dil={l}"]
for t in json.loads((ROOT / "content" / "tools.json").read_text("utf-8")):
    slug = t["repo"].split("/")[1].lower()
    pages.append(lambda l, s=slug: f"{SITE}/kilavuz.html?arac={s}&dil={l}")

out = ['<?xml version="1.0" encoding="UTF-8"?>',
       '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
for p in pages:
    alts = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{a}" href="{escape(p(a))}"/>' for a in LANGS)
    alts += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{escape(p("tr"))}"/>'
    for l in LANGS:
        out.append(f"  <url>\n    <loc>{escape(p(l))}</loc>\n    <lastmod>{today}</lastmod>{alts}\n  </url>")
out.append("</urlset>\n")
(OUT / "sitemap.xml").write_text("\n".join(out), "utf-8")
(OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n", "utf-8")
print("sitemap.xml:", len(pages) * len(LANGS), "adres")
