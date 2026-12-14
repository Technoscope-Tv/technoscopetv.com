#!/usr/bin/env python3
"""Araç sürümlerini (GitHub Releases) ve son YouTube videolarını data/ altına yazar."""
import json
import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)
TOKEN = os.environ.get("GITHUB_TOKEN", "")


def get(url, headers=None):
    req = urllib.request.Request(url, headers={"User-Agent": "technoscopetv-site", **(headers or {})})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def write(path, obj):
    new = json.dumps(obj, ensure_ascii=False, indent=2) + "\n"
    if not path.exists() or path.read_text("utf-8") != new:
        path.write_text(new, "utf-8")
        print("Güncellendi:", path.relative_to(ROOT))


# --- sürümler
tools = json.loads((ROOT / "content" / "tools.json").read_text("utf-8"))
old_rel = json.loads((DATA / "releases.json").read_text("utf-8")) if (DATA / "releases.json").exists() else {}
releases = {}
# sitede gösterilen sayaç bu tarihten itibaren sayar (GitHub'daki gerçek toplam değişmez)
bp = ROOT / "content" / "download_baseline.json"
baseline = json.loads(bp.read_text("utf-8")) if bp.exists() else {}
for t in tools:
    repo = t.get("repo")
    if not repo:
        continue
    try:
        h = {"Accept": "application/vnd.github+json"}
        if TOKEN:
            h["Authorization"] = f"Bearer {TOKEN}"
        r = json.loads(get(f"https://api.github.com/repos/{repo}/releases/latest", h))
        asset = next((a for a in r.get("assets", []) if a["name"].lower().endswith((".exe", ".zip", ".msi"))), None)
        releases[repo] = {
            "version": r.get("tag_name", ""),
            "date": (r.get("published_at") or "")[:10],
            "page": r.get("html_url", ""),
            "download": asset["browser_download_url"] if asset else r.get("html_url", ""),
        }
        # toplam indirme: tüm sürümlerin dosyaları
        total = 0
        for page in range(1, 6):
            rs = json.loads(get(f"https://api.github.com/repos/{repo}/releases?per_page=100&page={page}", h))
            total += sum(a.get("download_count", 0) for x in rs for a in x.get("assets", []))
            if len(rs) < 100:
                break
        releases[repo]["downloads"] = max(0, total - int(baseline.get(repo, 0)))
    except Exception as e:  # ağ hatasında eski bilgiyi koru
        print("Sürüm alınamadı:", repo, e)
        if repo in old_rel:
            releases[repo] = old_rel[repo]
write(DATA / "releases.json", releases)

# --- videolar
profile = json.loads((ROOT / "content" / "profile.json").read_text("utf-8"))
cid = profile.get("youtube_channel_id")
if cid:
    try:
        xml = get(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}")
        ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
        root = ET.fromstring(xml)
        vids = []
        for e in root.findall("a:entry", ns):
            vid = e.findtext("yt:videoId", namespaces=ns)
            link = e.find("a:link", ns)
            href = link.get("href", "") if link is not None else ""
            title = re.sub(r"\s*#shorts\b", "", e.findtext("a:title", namespaces=ns) or "", flags=re.I).strip()
            vids.append({"id": vid, "title": title, "short": "/shorts/" in href,
                         "published": (e.findtext("a:published", namespaces=ns) or "")[:10]})
        if vids:
            write(DATA / "videos.json", vids[:9])
    except Exception as e:
        print("Video listesi alınamadı:", e)
