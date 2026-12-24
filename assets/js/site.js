/* technoscopetv.com — tüm içerik /content ve /data altındaki JSON dosyalarından okunur. */
(async () => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = async (p, fb) => { try { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw 0; return await r.json(); } catch (e) { return fb; } };
  const url = p => !p ? '' : /^https?:/.test(p) ? p : '/' + String(p).replace(/^\/+/, '');
  const thumb = p => url(p).replace(/^\/photos\//, '/thumbs/');

  const [i18n_tr, i18n_en, i18n_de, profile, cats, gallery, tools, series, releases, videos] = await Promise.all([
    load('/content/i18n/tr.json', {}), load('/content/i18n/en.json', {}), load('/content/i18n/de.json', {}),
    load('/content/profile.json', {}), load('/content/categories.json', []), load('/content/gallery.json', []),
    load('/content/tools.json', []), load('/content/series.json', []),
    load('/data/releases.json', {}), load('/data/videos.json', [])
  ]);
  const T = { tr: i18n_tr, en: i18n_en, de: i18n_de };
  let lang = 'tr', cat = 'all', cur = 0, list = [];
  const t = k => (T[lang][k] ?? T.tr[k] ?? '').replace('{years}', profile.years ?? '');
  const pick = (o, base) => o[base ? base + '_' + lang : lang] || o[base ? base + '_tr' : 'tr'] || '';
  const cap = g => pick(g, 'caption');
  const locale = () => lang === 'en' ? 'en-GB' : lang === 'de' ? 'de-DE' : 'tr-TR';

  /* GoatCounter: kod Pages CMS > Hakkımda ve iletişim > GoatCounter kodu; boşsa sayaç yüklenmez */
  const gcCode = String(profile.goatcounter_code || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (gcCode) {
    const g = document.createElement('script'); g.async = true; g.src = 'https://gc.zgo.at/count.js';
    g.dataset.goatcounter = `https://${gcCode}.goatcounter.com/count`; document.head.appendChild(g);
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-dl]');
      if (a && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'indir/' + a.dataset.dl, title: a.dataset.name || a.dataset.dl, event: true });
    });
  }

  /* multiviewer: tek sıra; PVW, PGM, saat, iki kaynak, ses metresi */
  function renderMV() {
    const withImg = gallery.filter(g => g.image);
    const take = (f) => { const i = withImg.findIndex(f); return i < 0 ? null : withImg.splice(i, 1)[0]; };
    const pvw = take(g => g.multiviewer === 'pvw') || take(() => true);
    const pgm = take(g => g.multiviewer === 'pgm') || take(() => true);
    // küçük kareler: işaretliler önce, sonra farklı kategorilerden
    const small = [];
    while (small.length < 2 && withImg.length) {
      const kul = new Set(small.map(g => g.category));
      let i = withImg.findIndex(g => g.multiviewer && g.multiviewer !== 'none');
      if (i < 0) i = Math.max(0, withImg.findIndex(g => !kul.has(g.category)));
      small.push(withImg.splice(i, 1)[0]);
    }
    // UMD: gerçek multiviewer gibi kısa kaynak adı (kategoriye göre), tam başlık alt/title'da
    const UMD = { obvan: ['OB VAN', 'OB VAN', 'Ü-WAGEN'], ob: ['OB VAN', 'OB VAN', 'Ü-WAGEN'], reji: ['REJİ', 'GALLERY', 'REGIE'], kablo: ['KABLO', 'CABLE', 'KABEL'], saha: ['SAHA', 'FIELD', 'AUSSEN'], egitim: ['EĞİTİM', 'TRAINING', 'SCHULUNG'] };
    const used = {};
    const umd = g => { const n = (UMD[g.category] || ['KAYNAK', 'SOURCE', 'QUELLE'])[{ tr: 0, en: 1, de: 2 }[lang]]; used[n] = (used[n] || 0) + 1; return used[n] > 1 ? `${n} ${used[n]}` : n; };
    const tile = (g, cls, tag) => g ? `<div class="tile ${cls}" title="${esc(cap(g))}"><img src="${esc(thumb(g.image))}" onerror="this.onerror=null;this.src='${esc(url(g.image))}'" alt="${esc(cap(g))}">${tag ? `<span class="tag">${tag}</span>` : ''}<span class="umd">${esc(umd(g))}</span></div>` : '';
    const meters = [78, 64, 88, 70, 92, 60, 82, 74].map((h, i) => `<i style="--h:${h}%;--d:${(i * .17).toFixed(2)}s"></i>`).join('');
    $('mv').innerHTML = tile(pvw, 't-pvw', 'PVW') + tile(pgm, 't-pgm', 'PGM')
      + `<div class="tile clock"><b id="clk">--:--:--</b><span class="umd">${esc(t('clockLabel'))}</span></div>`
      + small.map(g => tile(g, 'sm', '')).join('')
      + `<div class="tile sm"><div class="meters">${meters}</div><span class="umd">AUDIO 1–8</span></div>`; tick();
  }
  function tick() { const d = new Date(), c = $('clk'); if (!c) return; c.textContent = d.toLocaleTimeString('de-DE', { hour12: false }); }
  setInterval(tick, 1000);

  /* programs: rack list; ayrıntılar kılavuz sayfasında */
  const isNew = r => r.date && (Date.now() - Date.parse(r.date)) < 7 * 864e5;
  function renderTools() {
    $('toolList').innerHTML = tools.map(a => {
      const r = releases[a.repo] || {};
      const dl = r.download || `https://github.com/${a.repo}/releases/latest`;
      const name = esc(pick(a, 'name') || a.name);
      const man = `/kilavuz.html?arac=${esc(a.repo.split('/')[1].toLowerCase())}&dil=${lang}`;
      return `<li class="unit">
        <a class="th" href="${man}" tabindex="-1" aria-hidden="true"><img class="shot l" src="${esc(url(a['shot_light_' + lang] || a.shot_light))}" alt="" loading="lazy"><img class="shot d" src="${esc(url(a['shot_dark_' + lang] || a.shot_dark || a.shot_light))}" alt="" loading="lazy"></a>
        <div><h3><a href="${man}">${name}</a>${r.version ? `<span class="ver">${esc(r.version)}</span>` : ''}${r.downloads ? `<span class="ver">${esc(t('downloads').replace('{n}', r.downloads.toLocaleString(locale())))}</span>` : ''}${isNew(r) ? `<span class="new">${esc(t('newVer'))}</span>` : ''}</h3>
          <p>${esc(pick(a, 'desc'))}</p></div>
        <div class="acts"><a class="btn" href="${man}">${esc(t('manual'))}</a><a class="btn p" href="${esc(dl)}" data-dl="${esc(a.repo.split('/')[1].toLowerCase())}" data-name="${name}">${esc(t('dl'))}</a></div></li>`;
    }).join('');
  }

  /* videos */
  let vidCur = 0;
  function renderVideos() {
    $('series').innerHTML = series.map(s => `<li><b>${esc(pick(s, 'title'))}</b><span>${esc(pick(s, 'desc'))}</span></li>`).join('');
    if (!videos.length) { $('vlist').innerHTML = ''; return; }
    $('vlist').innerHTML = videos.slice(0, 6).map((v, i) => `<li><button data-v="${i}" aria-current="${i === vidCur}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><span>${esc(v.title)}</span></button></li>`).join('');
  }
  function playVideo(i, autoplay) {
    const v = videos[i]; if (!v) return; vidCur = i;
    $('player').src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}${autoplay ? '?autoplay=1' : ''}`;
    $('player').title = v.title; renderVideos();
  }
  $('vlist').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) playVideo(+b.dataset.v, true); });

  /* gallery */
  function renderChips() {
    const all = [{ id: 'all', tr: 'Tümü', en: 'All', de: 'Alle' }, ...cats];
    $('chips').innerHTML = all.filter(c => c.id === 'all' || gallery.some(g => g.category === c.id))
      .map(c => `<button data-c="${esc(c.id)}" aria-pressed="${c.id === cat}">${esc(pick(c))}</button>`).join('');
  }
  function renderGal() {
    list = gallery.filter(g => g.image && (cat === 'all' || g.category === cat));
    $('gal').innerHTML = list.map((g, i) => `<figure data-i="${i}"><img src="${esc(thumb(g.image))}" onerror="this.onerror=null;this.src='${esc(url(g.image))}'" alt="${esc(cap(g))}" loading="lazy">${cap(g) ? `<figcaption>${esc(cap(g))}</figcaption>` : ''}</figure>`).join('');
  }
  const dlg = $('dlg');
  function show(i) { cur = (i + list.length) % list.length; const g = list[cur]; $('dimg').src = url(g.image); $('dimg').alt = cap(g); $('dcap').textContent = cap(g); }
  $('gal').addEventListener('click', e => { const f = e.target.closest('figure'); if (!f) return; show(+f.dataset.i); dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); });
  $('prev').onclick = () => show(cur - 1); $('next').onclick = () => show(cur + 1); $('close').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  document.addEventListener('keydown', e => { if (!dlg.open) return; if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  $('chips').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; renderChips(); renderGal(); });

  /* about + contact */
  function renderAbout() {
    $('pname').textContent = profile.name || 'Kamil Özgen';
    $('role').textContent = profile.role || '';
    $('expertise').innerHTML = (profile.expertise || []).map(x => `<li>${esc(pick(x))}</li>`).join('');
    $('countries').innerHTML = (profile.countries || []).map(c => `<span>${esc(pick(c))}</span>`).join('');
  }
  function renderContact() {
    const rows = [['infoMail', profile.email_info], ['kamilMail', profile.email_personal]].filter(r => r[1]);
    $('mails').innerHTML = rows.map(([k, m], i) => `<div><small>${esc(t(k))}</small><span class="mail">${esc(m)}</span>
      <div class="row"><a class="btn${i ? '' : ' p'}" href="mailto:${esc(m)}">${esc(t('write'))}</a><button class="btn" data-copy="${esc(m)}">${esc(t('copy'))}</button></div></div>`).join('');
    const soc = [['YouTube', profile.youtube], ['Instagram', profile.instagram], ['Facebook', profile.facebook], ['GitHub', profile.github]].filter(s => s[1]);
    $('soc').innerHTML = soc.map(([n, h]) => `<a class="btn" href="${esc(h)}">${n}</a>`).join('');
    if (profile.youtube) { $('ytBtn').href = profile.youtube; $('subBtn').href = profile.youtube + '?sub_confirmation=1'; }
  }
  $('mails').addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = t('copied'); } catch (err) { prompt('', b.dataset.copy); }
    setTimeout(() => b.textContent = t('copy'), 2000);
  });

  /* language + theme */
  function setLang(l) {
    lang = T[l] && Object.keys(T[l]).length ? l : 'tr';
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(e => { const v = t(e.dataset.t); if (v) e.textContent = v; });
    document.querySelectorAll('#langs [data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
    { const m = profile.email_info || 'info@technoscopetv.com';
      $('toolsMail').innerHTML = esc(t('toolsMail')).replace('{m}', `<a href="mailto:${esc(m)}">${esc(m)}</a>`); }
    renderMV(); renderTools(); renderVideos(); renderChips(); renderGal(); renderAbout(); renderContact();
    try { localStorage.setItem('ts-lang', lang); } catch (e) { }
  }
  $('langs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) setLang(b.dataset.l); });
  const root = document.documentElement, tb = $('theme');
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const ICON = { sun: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>', moon: '<svg class="i" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>' };
  const syncTheme = () => tb.innerHTML = isDark() ? ICON.sun : ICON.moon;
  /* mobil menü */
  const nav = document.querySelector('nav'), mb = $('menu');
  mb.onclick = () => { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
  $('links').addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });
  tb.onclick = () => { root.dataset.theme = isDark() ? 'light' : 'dark'; syncTheme(); try { localStorage.setItem('ts-theme', root.dataset.theme); } catch (e) { } };
  syncTheme();
  $('yr').textContent = new Date().getFullYear();

  let start = 'tr';
  let saved = null;
  try { saved = localStorage.getItem('ts-lang'); } catch (e) { }
  const qd = new URLSearchParams(location.search).get('dil');
  if (qd && T[qd]) start = qd;
  else if (saved && T[saved]) start = saved;
  else { const n = (navigator.language || '').slice(0, 2); if (n === 'de' || n === 'en') start = n; }
  setLang(start);
  /* canlı sürüm: yeni sürüm çıkar çıkmaz doğrudan GitHub'dan (10 dk önbellek) */
  (async () => {
    let c = null; try { c = JSON.parse(sessionStorage.getItem('ts-rel') || 'null'); } catch (e) { }
    if (!c || Date.now() - c.t > 600000) {
      const r = await Promise.all(tools.filter(a => a.repo).map(a => fetch(`https://api.github.com/repos/${a.repo}/releases/latest`).then(x => x.ok ? x.json() : null).catch(() => null).then(j => [a.repo, j])));
      const d = {};
      for (const [repo, j] of r) {
        if (!j || !j.tag_name) continue;
        const as = (j.assets || []).find(x => /\.(exe|zip|msi)$/i.test(x.name));
        d[repo] = { version: j.tag_name, date: (j.published_at || '').slice(0, 10), page: j.html_url, download: as ? as.browser_download_url : j.html_url };
      }
      c = { t: Date.now(), d }; try { sessionStorage.setItem('ts-rel', JSON.stringify(c)); } catch (e) { }
    }
    let ch = false;
    for (const k in c.d) if (!releases[k] || releases[k].version !== c.d[k].version) { releases[k] = { ...c.d[k], downloads: (releases[k] || {}).downloads }; ch = true; }
    if (ch) renderTools();
  })();
  if (videos.length) playVideo(Math.max(0, videos.findIndex(v => !v.short)), false);
})();
