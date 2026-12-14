# technoscopetv.com

Kamil Özgen'in technoscope sitesi. GitHub Pages'te yayınlanıyor, içerik **Pages CMS** paneliyle yönetiliyor.

## Siteyi yönetmek

1. https://app.pagescms.org adresine git, **GitHub ile giriş yap**.
2. `Technoscope-Tv/technoscopetv.com` reposunu seç.
3. Soldaki menü:
   - **Sahadan (galeri):** fotoğraf ekle/çıkar, sırayı sürükle-bırak ile değiştir, TR/EN/DE başlık yaz, kategori seç. *Multiviewer* alanı fotoğrafın üstteki multiviewer bölümünde görünüp görünmeyeceğini belirler (1 PGM, 1 PVW, 4 normal kare idealdir).
   - **Galeri kategorileri:** kategori adları. Yeni kategori eklersen `.pages.yml` içindeki kategori listesine de eklenmeli.
   - **Hakkımda ve iletişim:** deneyim yılı, unvan, uzmanlık alanları, ülkeler, e-posta adresleri, sosyal medya. *Cusdis App ID* alanı kılavuz sayfalarındaki yorum bölümünü açar (boşsa yorum bölümü görünmez).
   - **Araçlar:** program açıklamaları ve özellikleri. Sürüm numarası ve indirme linki GitHub Releases'tan otomatik gelir.
   - **Video serileri:** Videolar bölümündeki seri kartları.
   - **Site metinleri (TR/EN/DE):** başlıklar ve paragraflar. `{years}` yazan yere deneyim yılı otomatik yazılır.
4. **Save** dediğinde değişiklik repoya kaydedilir, site 1–2 dakika içinde güncellenir.

## Otomatik işler (GitHub Actions)

| İş | Ne zaman | Ne yapar |
|---|---|---|
| Fotoğrafları işle | `photos/` değişince | JPG/PNG/HEIC → WebP (en fazla 1920 px), **EXIF/GPS siler**, `thumbs/` küçük kopyaları üretir, galeri listesini günceller |
| Sürümleri ve videoları güncelle | Her gün 05:17 UTC | Araçların son sürümünü ve YouTube kanalının son videolarını `data/` altına yazar |
| Siteyi yayınla | Her değişiklikte | Siteyi GitHub Pages'e yükler |

Fotoğrafı GitHub web arayüzünden `photos/<kategori>/` klasörüne sürükleyerek de ekleyebilirsin. Galeriye boş başlıkla eklenir, başlığı panelden yazarsın.

## Klasörler

```
index.html, assets/      site kodu ve sabit görseller
content/                 panelden düzenlenen içerik (JSON)
data/                    otomatik üretilen veriler (elle düzenleme)
photos/<kategori>/       galeri fotoğrafları
thumbs/                  otomatik küçük kopyalar (elle düzenleme)
scripts/                 otomasyon betikleri
tools/foto-secici.html   bilgisayarda açılan fotoğraf seçme aracı (siteye yüklenmez)
```

## İndirme sayacı (GoatCounter)

Sitedeki ve kılavuzlardaki İndir butonları, Pages CMS'te *GoatCounter kodu* doluysa her tıklamayı GoatCounter'a `indir/<program>` olarak kaydeder (ülke ve tarihle, çerezsiz). Sayfa ziyaretleri de sayılır. Kod boşsa sayaç yüklenmez.

## Kılavuz yorumları (Cusdis)

Her programın kılavuz sayfasının altında yorum bölümü var. Yorumlar https://cusdis.com panelinde onaylanmadan sitede görünmez. Yeni yorum gelince e-posta bildirimi panelden açılır.

Yayına girmeden önce fotoğraflarda müşteri logosu, ekranda görünen bilgi veya yaka kartı olmadığını kontrol et.
