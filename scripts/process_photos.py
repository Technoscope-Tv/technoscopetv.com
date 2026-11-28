#!/usr/bin/env python3
"""photos/ klasörünü düzenler ve content/gallery.json'u günceller.

- JPG/PNG/HEIC/TIF -> WebP (en uzun kenar 1920 px), orijinal silinir
- Tüm fotoğraflardan EXIF/GPS bilgisi silinir, döndürme düzeltilir
- thumbs/ altında 640 px küçük kopyalar üretilir, artık kullanılmayanlar silinir
- Yeni eklenen fotoğraflar galeriye eklenir (kategori = klasör adı)
- Dosyası silinmiş galeri kayıtları kaldırılır
"""
import json
import os
import sys
from pathlib import Path

from PIL import Image, ImageOps

try:
    import pillow_heif  # HEIC desteği (isteğe bağlı)
    pillow_heif.register_heif_opener()
except ImportError:
    pass

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = ROOT / "photos"
THUMBS = ROOT / "thumbs"
GALLERY = ROOT / "content" / "gallery.json"
CATS = ROOT / "content" / "categories.json"
MAX_FULL, MAX_THUMB = 1920, 640
CONVERT = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".tif", ".tiff"}

changed = False


def save_webp(img, dest, size, quality):
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    img.thumbnail((size, size), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    # exif/icc/xmp verilmediği için hiçbir meta veri yazılmaz
    img.save(dest, "WEBP", quality=quality, method=6)


def has_meta(img):
    return bool(img.info.get("exif") or img.info.get("xmp") or img.getexif())


def safe_name(p: Path) -> Path:
    stem = p.stem.lower()
    tr = str.maketrans("çğıöşüâîû ", "cgiosuaiu-")
    stem = "".join(ch for ch in stem.translate(tr) if ch.isalnum() or ch in "-_") or "foto"
    out = p.with_name(stem + ".webp")
    i = 2
    while out.exists() and out != p:
        out = p.with_name(f"{stem}-{i}.webp")
        i += 1
    return out


def rel_url(p: Path) -> str:
    return "/" + p.relative_to(ROOT).as_posix()


renames = {}
if PHOTOS.exists():
    for p in sorted(PHOTOS.rglob("*")):
        if not p.is_file() or p.name.startswith("."):
            continue
        ext = p.suffix.lower()
        if ext in CONVERT:
            dest = safe_name(p)
            with Image.open(p) as im:
                save_webp(im, dest, MAX_FULL, 82)
            p.unlink()
            renames[rel_url(p)] = rel_url(dest)
            print(f"WebP: {p.relative_to(ROOT)} -> {dest.relative_to(ROOT)}")
            changed = True
        elif ext == ".webp":
            with Image.open(p) as im:
                big = max(im.size) > MAX_FULL
                meta = has_meta(im)
                if big or meta:
                    im.load()
                    tmp = p.with_suffix(".tmp.webp")
                    save_webp(im, tmp, MAX_FULL, 82)
            if big or meta:
                tmp.replace(p)
                print(f"Temizlendi: {p.relative_to(ROOT)}")
                changed = True

# küçük kopyalar
wanted = set()
for p in PHOTOS.rglob("*.webp") if PHOTOS.exists() else []:
    t = THUMBS / p.relative_to(PHOTOS)
    wanted.add(t)
    if not t.exists() or t.stat().st_mtime < p.stat().st_mtime:
        with Image.open(p) as im:
            save_webp(im, t, MAX_THUMB, 75)
        changed = True
for t in list(THUMBS.rglob("*")) if THUMBS.exists() else []:
    if t.is_file() and t not in wanted:
        t.unlink()
        changed = True

# galeri listesi
gallery = json.loads(GALLERY.read_text("utf-8")) if GALLERY.exists() else []
cat_ids = {c["id"] for c in json.loads(CATS.read_text("utf-8"))} if CATS.exists() else set()
before = json.dumps(gallery, ensure_ascii=False)
for g in gallery:
    img = "/" + str(g.get("image", "")).lstrip("/")
    g["image"] = renames.get(img, img)
gallery = [g for g in gallery if (ROOT / g["image"].lstrip("/")).is_file()]
known = {g["image"] for g in gallery}
for p in sorted(PHOTOS.rglob("*.webp")) if PHOTOS.exists() else []:
    u = rel_url(p)
    if u in known:
        continue
    folder = p.relative_to(PHOTOS).parts[0] if len(p.relative_to(PHOTOS).parts) > 1 else ""
    gallery.append({
        "image": u,
        "category": folder if folder in cat_ids else (sorted(cat_ids)[0] if cat_ids else folder),
        "caption_tr": "", "caption_en": "", "caption_de": "",
        "multiviewer": "none",
    })
    print(f"Galeriye eklendi: {u}")
for g in gallery:
    for k in ("caption_tr", "caption_en", "caption_de"):
        g.setdefault(k, "")
    g.setdefault("multiviewer", "none")
if json.dumps(gallery, ensure_ascii=False) != before:
    GALLERY.write_text(json.dumps(gallery, ensure_ascii=False, indent=2) + "\n", "utf-8")
    changed = True

print("Değişiklik var" if changed else "Değişiklik yok")
sys.exit(0)
