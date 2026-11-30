/**
 * Wonderful Teritip — Main Application Controller
 * Mengoordinasikan Beranda, Profil (visual & animasi), Destinasi, Pustaka (bergambar penuh),
 * Kesan, Tiket Saya, serta modal Video lokal/YouTube, Lightbox, Artikel, & Scroll Reveal.
 */
window.TeritipApp = (function () {
  'use strict';

  const state = {
    destinations: [],
    pustakaTab: 'ebook',
    pustakaSearch: '',
    pustakaCategory: 'Semua',
    lightboxItems: [],
    lightboxIndex: 0,
  };

  /* =========================================================================
     UTILITAS GLOBAL
     ========================================================================= */
  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(num) {
    return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
  }

  function formatTanggalIndo(dateStr) {
    if (!dateStr) return '—';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const parts = dateStr.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isNaN(dt.getTime())) return dateStr;
    return `${days[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
  }

  function renderStarsSVG(rating, sizeCls = 'w-4 h-4', activeCls = 'text-[#D98A1C]') {
    const full = Math.round(Number(rating || 0));
    let html = '<span class="inline-flex items-center gap-0.5" aria-label="Rating ' + rating + ' dari 5">';
    for (let i = 1; i <= 5; i++) {
      html += `<svg class="${sizeCls} ${i <= full ? activeCls : 'text-slate-200'}" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`;
    }
    html += '</span>';
    return html;
  }

  function waveDividerSVG(fillColor = '#FFFFFF', compact = false) {
    // Gentle wide 3-layer coastal ocean swell inspired by Punjulharjo
    return `
      <div class="wave-divider ${compact ? 'wave-compact' : ''}" aria-hidden="true">
        <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0,32 C320,76 680,10 1040,54 C1220,74 1360,52 1440,42 L1440,120 L0,120 Z" fill="rgba(116, 157, 178, 0.52)"/>
          <path d="M0,58 C360,26 760,92 1140,62 C1280,50 1380,58 1440,64 L1440,120 L0,120 Z" fill="rgba(15, 41, 54, 0.78)"/>
          <path d="M0,88 C380,108 720,66 1120,92 C1280,102 1380,90 1440,84 L1440,120 L0,120 Z" fill="${fillColor}"/>
        </svg>
      </div>
    `;
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const tone =
      type === 'error'
        ? 'bg-rose-600 text-white'
        : type === 'info'
        ? 'bg-[#16262E] text-white'
        : 'bg-[#0E7C6B] text-white';

    const el = document.createElement('div');
    el.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-xs sm:text-sm font-semibold ${tone} page-fade-in`;
    el.innerHTML = `
      <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
        ${type === 'error' ? '<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>' : '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>'}
      </svg>
      <span>${escapeHTML(message)}</span>
    `;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
    el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
    el.setAttribute('aria-hidden', 'true');
    if (id === 'video-modal') {
      const wrap = document.getElementById('video-modal-frame');
      if (wrap) wrap.innerHTML = '';
    }
    const anyOpen = document.querySelectorAll('.app-modal.flex').length > 0;
    if (!anyOpen) document.body.style.overflow = '';
  }

  /* =========================================================================
     SCROLL REVEAL + ANIMATED COUNT-UP NUMBERS
     ========================================================================= */
  let revealObserver = null;

  function animateCounter(el) {
    if (el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    const raw = el.dataset.countTo || '';
    const suffix = el.dataset.countSuffix || '';
    const isDecimal = raw.includes(',');
    const isThousands = raw.includes('.');
    const targetNum = parseFloat(raw.replace(/\./g, '').replace(',', '.'));
    if (isNaN(targetNum)) {
      el.textContent = raw + suffix;
      return;
    }
    const duration = 900;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const cur = targetNum * eased;
      let formatted = '';
      if (isDecimal) formatted = cur.toFixed(2).replace('.', ',');
      else if (isThousands) formatted = Math.round(cur).toLocaleString('id-ID');
      else formatted = String(Math.round(cur));
      el.textContent = formatted + suffix;
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = raw + suffix;
    }
    requestAnimationFrame(tick);
  }

  function initScrollReveal() {
    const els = document.querySelectorAll('[data-reveal]');
    const counters = document.querySelectorAll('[data-count-to]');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-revealed'));
      counters.forEach((c) => (c.textContent = (c.dataset.countTo || '') + (c.dataset.countSuffix || '')));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            if (entry.target.dataset.countTo) animateCounter(entry.target);
            entry.target.querySelectorAll('[data-count-to]').forEach(animateCounter);
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    els.forEach((el) => revealObserver.observe(el));
    counters.forEach((c) => revealObserver.observe(c));
  }

  /* =========================================================================
     LIGHTBOX GALERI, VIDEO MODAL (LOKAL MP4 + YOUTUBE), & ARTIKEL MODAL
     ========================================================================= */
  function openLightbox(items, index = 0) {
    state.lightboxItems = items || [];
    state.lightboxIndex = Math.max(0, Math.min(index, state.lightboxItems.length - 1));
    renderLightboxContent();
    openModal('lightbox-modal');
  }

  function openHomeGalleryLightbox(idx) {
    const items = window.TERITIP_DATA.GALLERY_PHOTOS.map((g) => ({
      url: g.url,
      fallback: g.fallback,
      title: g.title,
      caption: g.caption,
      destSlug: g.destSlug,
    }));
    openLightbox(items, idx);
  }

  function shiftLightbox(delta) {
    if (!state.lightboxItems.length) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxItems.length) % state.lightboxItems.length;
    renderLightboxContent();
  }

  function renderLightboxContent() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item) return;
    const img = document.getElementById('lightbox-img');
    const title = document.getElementById('lightbox-title');
    const caption = document.getElementById('lightbox-caption');
    const counter = document.getElementById('lightbox-counter');
    const actionWrap = document.getElementById('lightbox-action');

    if (img) {
      img.src = item.url;
      img.alt = item.title || 'Foto Teritip';
      img.onerror = function () {
        this.onerror = null;
        this.src = item.fallback || window.TERITIP_DATA.FALLBACK_IMG;
      };
    }
    if (title) title.textContent = item.title || '';
    if (caption) caption.textContent = item.caption || '';
    if (counter) counter.textContent = `${state.lightboxIndex + 1} / ${state.lightboxItems.length}`;
    if (actionWrap) {
      actionWrap.innerHTML = item.destSlug
        ? `<button type="button" onclick="TeritipApp.closeModal('lightbox-modal'); TeritipNav.navigate('#destinasi/${item.destSlug}')" class="px-4 py-2 rounded-lg bg-[#D98A1C] hover:bg-[#BA7414] text-white text-xs font-semibold uppercase tracking-wider transition-colors">Lihat Destinasi →</button>`
        : '';
    }
  }

  function openVideoModal(youtubeId, title, youtubeUrl, localVideo) {
    const titleEl = document.getElementById('video-modal-title');
    const frameEl = document.getElementById('video-modal-frame');
    const linkEl = document.getElementById('video-modal-yt-link');
    const noteEl = document.getElementById('video-modal-note');

    const cleanYtUrl = youtubeUrl || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : 'https://www.youtube.com/@kelurahanTeritip-f5q');
    if (titleEl) titleEl.textContent = title || 'Video Dokumentasi Teritip';
    if (linkEl) linkEl.href = cleanYtUrl;

    if (frameEl) {
      if (localVideo) {
        // Putar MP4 lokal langsung — instan, HD, tidak pernah terblokir origin YouTube
        frameEl.innerHTML = `
          <video class="w-full h-full object-contain bg-black" controls autoplay playsinline src="${localVideo}"></video>
        `;
        if (noteEl) noteEl.textContent = 'Memutar cuplikan HD lokal. Versi penuh juga dapat dibuka di YouTube.';
      } else if (youtubeId) {
        frameEl.innerHTML = `
          <iframe
            class="w-full h-full"
            src="https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&playsinline=1"
            title="${escapeHTML(title)}"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        `;
        if (noteEl) noteEl.textContent = 'Apabila pemutar tertanam dibatasi browser, klik tombol Buka di YouTube.';
      }
    }
    openModal('video-modal');
  }

  function openArticleModal(articleId) {
    const art = window.TERITIP_DATA.PUSTAKA.articles.find((a) => a.id === articleId);
    if (!art) return;
    const titleEl = document.getElementById('article-modal-title');
    const metaEl = document.getElementById('article-modal-meta');
    const bodyEl = document.getElementById('article-modal-body');
    const srcEl = document.getElementById('article-modal-source');

    if (titleEl) titleEl.textContent = art.title;
    if (metaEl) metaEl.textContent = `${art.category} · ${art.date}`;
    if (srcEl) srcEl.href = art.sourceUrl;
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="rounded-xl overflow-hidden h-56 sm:h-64 mb-5 bg-slate-900">
          <img src="${art.image}" alt="${escapeHTML(art.title)}" onerror="this.onerror=null;this.src='${art.fallback || window.TERITIP_DATA.FALLBACK_IMG}'" class="w-full h-full object-cover" />
        </div>
        <div class="space-y-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
          ${art.body.map((p) => `<p>${escapeHTML(p)}</p>`).join('')}
        </div>
      `;
    }
    openModal('article-modal');
  }

  /* =========================================================================
     PAGE 01 — BERANDA (POLISHED 9-SECTION CINEMATIC FLOW)
     ========================================================================= */
  function renderHomePage() {
    const D = window.TERITIP_DATA;
    const esc = escapeHTML;

    const galleryTiles = D.GALLERY_PHOTOS.map(
      (g, idx) => `
      <figure
        onclick="TeritipApp.openHomeGalleryLightbox(${idx})"
        tabindex="0"
        role="button"
        aria-label="Perbesar foto ${esc(g.title)}"
        onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();TeritipApp.openHomeGalleryLightbox(${idx})}"
        class="potret-tile ${g.layoutClass} group"
      >
        <img
          src="${g.url}"
          alt="${esc(g.caption)}"
          loading="lazy"
          onerror="this.onerror=null;this.src='${g.fallback || D.FALLBACK_IMG}'"
        />
        <figcaption class="absolute inset-0 bg-gradient-to-t from-[#0B1B22]/85 via-transparent to-transparent opacity-90 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 text-white">
          <span class="text-[11px] font-semibold text-white/80">${esc(g.category)}</span>
          <span class="font-display text-sm sm:text-base font-bold leading-snug">${esc(g.title)}</span>
        </figcaption>
      </figure>
    `
    ).join('');

    const previewArticles = D.PUSTAKA.articles
      .slice(0, 3)
      .map(
        (art, idx) => `
        <article onclick="TeritipApp.openArticleModal('${art.id}')" data-reveal style="--reveal-delay:${idx * 70}ms" class="editorial-card-lift bg-white rounded-xl border border-[#E5ECEB] overflow-hidden cursor-pointer group flex flex-col">
          <div class="relative aspect-[16/10] overflow-hidden bg-[#16262E]">
            <img src="${art.image}" alt="${esc(art.title)}" loading="lazy" onerror="this.onerror=null;this.src='${art.fallback || D.FALLBACK_IMG}'" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
          </div>
          <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between">
            <div>
              <div class="flex items-center gap-2 text-xs font-medium">
                <span class="text-[#0E7C6B] font-semibold">${esc(art.category)}</span>
                <span class="text-[#CBD5E1]">•</span>
                <span class="text-[#6B7B84]">${esc(art.date)}</span>
              </div>
              <h3 class="mt-1.5 font-display text-[15px] font-bold text-[#16262E] group-hover:text-[#0E7C6B] transition-colors leading-snug">${esc(art.title)}</h3>
              <p class="mt-2 text-xs text-[#46545D] line-clamp-2 leading-relaxed">${esc(art.excerpt)}</p>
            </div>
            <span class="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0E7C6B]">Baca selengkapnya →</span>
          </div>
        </article>
      `
      )
      .join('');

    const mainVideo = D.PUSTAKA.videos[0];

    return `
      <div class="page-fade-in">
        <!-- 1. CINEMATIC VIDEO HERO -->
        ${window.TeritipHero.renderHTML()}

        <!-- 2. SELAMAT DATANG DI TERITIP (CLEAN EDITORIAL — FOTO ALAM BERSIH + FLOATING BUBBLE) -->
        <section id="selamat-datang" class="py-16 sm:py-24 bg-white">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
              <div class="lg:col-span-6" data-reveal="left">
                <h2 class="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#16262E] leading-[1.15]">
                  Selamat Datang di Teritip
                </h2>
                <p class="mt-5 text-[15px] sm:text-base text-[#46545D] leading-[1.8]">
                  Membentang seluas <strong class="text-[#16262E] font-semibold">44,84 km²</strong> di ujung timur Kota Balikpapan, <strong class="text-[#16262E] font-semibold">Kelurahan Teritip</strong> adalah kelurahan terluas di Kecamatan Balikpapan Timur yang menyatukan ketenangan pesisir Selat Makassar, sabuk hijau mangrove, dan ruang rekreasi keluarga.
                </p>
                <p class="mt-3.5 text-[15px] sm:text-base text-[#46545D] leading-[1.8]">
                  Dari pantai berpasir putih di Tanjung Bayur, jembatan kayu ulin di Mangrove Pendopo, transaksi uang kayu di Pasar Pringgondani, hingga edukasi konservasi satwa — setiap sudut Teritip punya cerita tersendiri.
                </p>

                <div class="mt-8 grid grid-cols-3 gap-6 py-5 border-t border-[#E5ECEB]">
                  <div>
                    <p class="font-display text-2xl sm:text-[28px] font-extrabold text-[#16262E] tabular-nums" data-count-to="44,84" data-count-suffix=" km²">44,84 km²</p>
                    <p class="text-xs text-[#6B7B84] mt-1">Luas Wilayah</p>
                  </div>
                  <div>
                    <p class="font-display text-2xl sm:text-[28px] font-extrabold text-[#0E7C6B] tabular-nums" data-count-to="9" data-count-suffix="">9</p>
                    <p class="text-xs text-[#6B7B84] mt-1">Destinasi Wisata</p>
                  </div>
                  <div>
                    <p class="font-display text-2xl sm:text-[28px] font-extrabold text-[#16262E] tabular-nums" data-count-to="48" data-count-suffix=" RT">48 RT</p>
                    <p class="text-xs text-[#6B7B84] mt-1">Desa Cantik 2021</p>
                  </div>
                </div>

                <div class="mt-6 flex flex-wrap items-center gap-3.5">
                  <button type="button" onclick="TeritipNav.navigate('#profil/sekilas')" class="px-6 py-3 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-sm font-semibold transition-colors">
                    Kenali Profil Kelurahan
                  </button>
                  <button type="button" onclick="TeritipNav.navigate('#kesan')" class="px-6 py-3 rounded-lg border border-[#D5E0DF] hover:border-[#0E7C6B] text-[#16262E] hover:text-[#0E7C6B] font-display text-sm font-semibold transition-colors">
                    Cerita Pengunjung
                  </button>
                  <img src="assets/icons/balikpapan-nyaman.webp" alt="Balikpapan Nyaman" class="h-8 w-auto object-contain ml-auto opacity-90 hidden sm:block" />
                </div>
              </div>

              <div class="lg:col-span-6" data-reveal="right">
                <div class="relative rounded-2xl overflow-hidden shadow-sm bg-[#16262E]">
                  <img
                    src="assets/images/tanjung-bayur-palms.jpg"
                    alt="Deretan pohon kelapa dan perairan jernih pesisir Kelurahan Teritip"
                    loading="lazy"
                    class="w-full h-[360px] sm:h-[440px] object-cover hover:scale-[1.02] transition-transform duration-700"
                  />
                  <span class="photo-bubble absolute bottom-4 left-4">
                    <span class="w-2 h-2 rounded-full bg-[#0E7C6B]"></span>
                    <span>Pesisir Tanjung Bayur · Teritip</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 3. PESONA ALAM TERITIP (PANORAMIC FIXED-WINDOW BANNER) -->
        <section
          class="fixed-window-banner py-24 sm:py-32 text-white overflow-hidden"
          style="background-image: url('assets/images/tanjung-bayur-aerial.jpg');"
        >
          <div class="absolute inset-0 bg-[#0B1B22]/65"></div>
          <div class="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center" data-reveal>
            <h2 class="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
              Pesona Alam Teritip
            </h2>
            <p class="mt-4 text-sm sm:text-base text-white/90 leading-relaxed">
              Dari pasir putih Pantai Tanjung Bayur, rimbunnya jembatan bakau Pantai Mangrove Pendopo, hingga ketenangan Pantai Madani — temukan ragam wisata alam terbuka di pesisir timur Balikpapan.
            </p>
            <div class="mt-8">
              <button
                type="button"
                onclick="TeritipNav.navigate('#destinasi')"
                class="px-7 py-3.5 rounded-lg bg-white hover:bg-[#ECF6F4] text-[#16262E] font-display font-bold text-sm shadow-lg transition-colors"
              >
                Lihat 9 Destinasi Teritip →
              </button>
            </div>
          </div>
        </section>

        <!-- 4. POTRET TERITIP (GALERI FOTO INTERAKTIF + LIGHTBOX) -->
        <section class="py-16 sm:py-24 bg-white">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8" data-reveal>
            <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Potret Teritip</h2>
              <p class="max-w-md text-xs sm:text-sm text-[#6B7B84]">
                Klik foto untuk memperbesar tampilan layar penuh dan jelajahi destinasi langsung dari setiap potret.
              </p>
            </div>
          </div>

          <div class="max-w-[1440px] mx-auto px-2 sm:px-4">
            <div class="potret-grid rounded-2xl overflow-hidden">
              ${galleryTiles}
            </div>
          </div>
        </section>

        <!-- 5. KEHIDUPAN DAN BUDAYA (CLEAN ASYMMETRIC — FOTO UTUH + BUBBLE DI DEPAN) -->
        <section class="py-16 sm:py-24 bg-[#F7F9F9]">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
              <div class="lg:col-span-6 order-2 lg:order-1" data-reveal="left">
                <div class="relative rounded-2xl overflow-hidden shadow-sm bg-[#16262E]">
                  <img
                    src="assets/images/rumah-lamin-2.jpg"
                    alt="Arsitektur tradisional Rumah Lamin di Kelurahan Teritip"
                    loading="lazy"
                    class="w-full h-[350px] sm:h-[430px] object-cover hover:scale-[1.02] transition-transform duration-700"
                  />
                  <span class="photo-bubble absolute bottom-4 left-4">
                    <span class="w-2 h-2 rounded-full bg-[#0E7C6B]"></span>
                    <span>Rumah Lamin · Kelurahan Teritip</span>
                  </span>
                </div>
              </div>

              <div class="lg:col-span-6 order-1 lg:order-2" data-reveal="right">
                <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E] leading-[1.15]">
                  Kehidupan &amp; Budaya Warga
                </h2>
                <p class="mt-4 text-[15px] sm:text-base text-[#46545D] leading-[1.8]">
                  Denyut nadi Kelurahan Teritip tumbuh dari gotong royong masyarakat pesisir. Mulai dari tradisi transaksi uang kayu di <strong class="text-[#16262E] font-semibold">Pasar Tumpah Pringgondani</strong>, 20 rumah produksi di <strong class="text-[#16262E] font-semibold">Sentra Industri Kecil</strong>, hingga budidaya kepiting soka ramah lingkungan di <strong class="text-[#16262E] font-semibold">Tambak Soka Teritip</strong>.
                </p>

                <ul class="mt-6 space-y-3.5 text-sm text-[#46545D]">
                  <li class="flex items-start gap-3">
                    <span class="w-2 h-2 rounded-full bg-[#0E7C6B] mt-2 shrink-0"></span>
                    <span><strong class="text-[#16262E] font-semibold">234 Kios Pasar Teritip &amp; Klaster UMKM</strong> yang menopang pedagang lokal, 80 PKL, serta olahan hasil laut dan pertanian.</span>
                  </li>
                  <li class="flex items-start gap-3">
                    <span class="w-2 h-2 rounded-full bg-[#0E7C6B] mt-2 shrink-0"></span>
                    <span><strong class="text-[#16262E] font-semibold">Konservasi Pesisir Berkelanjutan</strong> melalui penanaman bibit mangrove pencegah abrasi, budidaya rumput laut, dan pelestarian satwa.</span>
                  </li>
                </ul>

                <div class="mt-8">
                  <button type="button" onclick="TeritipNav.navigate('#profil/ekonomi-budaya')" class="px-6 py-3 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-sm font-semibold transition-colors">
                    Pelajari Ekonomi &amp; Budaya →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 6. JELAJAHI AKTIVITAS (ENHANCED 3D CENTER-FOCUSED CAROUSEL) -->
        <section class="py-16 sm:py-24 bg-white overflow-hidden">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="text-center max-w-2xl mx-auto" data-reveal>
              <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">
                Jelajahi Aktivitas
              </h2>
              <p class="mt-3 text-sm sm:text-base text-[#46545D]">
                Geser kartu destinasi unggulan Kelurahan Teritip untuk melihat detail, rute peta, dan jadwal kunjungan.
              </p>
            </div>

            <div class="mt-12 relative">
              <div
                id="home-carousel-track"
                class="carousel-stage relative h-[430px] sm:h-[465px] flex items-center justify-center select-none"
                tabindex="0"
                aria-label="Carousel destinasi wisata Kelurahan Teritip"
              ></div>

              <div class="mt-8 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onclick="TeritipDestinations.shiftCarousel(-1)"
                  aria-label="Destinasi sebelumnya"
                  class="w-11 h-11 rounded-full bg-white border border-[#D5E0DF] hover:border-[#0E7C6B] hover:bg-[#0E7C6B] hover:text-white text-[#16262E] flex items-center justify-center transition-all"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
                </button>
                <div id="home-carousel-dots" class="flex items-center gap-2"></div>
                <button
                  type="button"
                  onclick="TeritipDestinations.shiftCarousel(1)"
                  aria-label="Destinasi berikutnya"
                  class="w-11 h-11 rounded-full bg-white border border-[#D5E0DF] hover:border-[#0E7C6B] hover:bg-[#0E7C6B] hover:text-white text-[#16262E] flex items-center justify-center transition-all"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- 7. MULAI KUNJUNGAN ANDA (AIRY SUNLIT COASTAL CALLOUT — BUKAN SLAB GELAP AI) -->
        <section class="py-16 sm:py-20 bg-[#ECF6F4] border-y border-[#D8EAE5]">
          <div class="max-w-4xl mx-auto px-4 sm:px-6 text-center" data-reveal>
            <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">
              Mulai Kunjungan Anda ke Teritip
            </h2>
            <p class="mt-3.5 max-w-2xl mx-auto text-sm sm:text-base text-[#46545D] leading-relaxed">
              Pilih destinasi favorit Anda di Kelurahan Teritip, cek rute Google Maps, dan rencanakan perjalanan akhir pekan bersama keluarga.
            </p>
            <div class="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onclick="TeritipNav.navigate('#destinasi')"
                class="px-7 py-3.5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display font-semibold text-sm transition-colors"
              >
                Lihat Semua Destinasi
              </button>
              <button
                type="button"
                onclick="TeritipNav.navigate('#profil/kontak')"
                class="px-7 py-3.5 rounded-lg bg-white hover:bg-[#F7F9F9] text-[#16262E] border border-[#CFE0DC] font-display font-semibold text-sm transition-colors"
              >
                Peta Lokasi &amp; Kontak
              </button>
            </div>
          </div>
        </section>

        <!-- 8. PUSTAKA TERITIP (PREVIEW ARTIKEL, GUIDE BOOK & VIDEO) -->
        <section class="py-16 sm:py-24 bg-white">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10" data-reveal>
              <div>
                <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Pustaka Teritip</h2>
                <p class="mt-1.5 text-sm text-[#6B7B84]">Arsip artikel, video dokumentasi, dan panduan digital resmi Kelurahan Teritip.</p>
              </div>
              <button type="button" onclick="TeritipNav.navigate('#pustaka/ebook')" class="self-start sm:self-auto px-5 py-2.5 rounded-lg border border-[#D5E0DF] hover:border-[#0E7C6B] text-[#16262E] hover:text-[#0E7C6B] font-display text-sm font-semibold transition-colors">
                Buka Pustaka Lengkap →
              </button>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-5">
                ${previewArticles}
              </div>

              <div class="lg:col-span-4 space-y-5" data-reveal="right">
                <article
                  onclick="TeritipApp.openVideoModal('${mainVideo.youtubeId}', '${esc(mainVideo.title)}', '${mainVideo.youtubeUrl}', '${mainVideo.localVideo || ''}')"
                  class="editorial-card-lift bg-white rounded-xl border border-[#E5ECEB] overflow-hidden cursor-pointer group"
                >
                  <div class="relative aspect-video bg-[#16262E] overflow-hidden">
                    <img src="${mainVideo.thumbnail}" alt="${esc(mainVideo.title)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                    <div class="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <span class="w-12 h-12 rounded-full bg-white/95 text-[#0E7C6B] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                        <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.84z"/></svg>
                      </span>
                    </div>
                    <span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-semibold">${esc(mainVideo.duration)}</span>
                  </div>
                  <div class="p-4">
                    <span class="text-xs font-semibold text-[#0E7C6B]">Video Profil Utama</span>
                    <h3 class="mt-1 font-display text-sm font-bold text-[#16262E] leading-snug">${esc(mainVideo.title)}</h3>
                  </div>
                </article>

                <div class="rounded-xl bg-[#F7F9F9] border border-[#E5ECEB] p-5 sm:p-6">
                  <span class="text-xs font-semibold text-[#0E7C6B]">Panduan Digital</span>
                  <h3 class="mt-1 font-display text-lg font-bold text-[#16262E] leading-snug">Guide Book Kelurahan Teritip</h3>
                  <p class="mt-2 text-xs text-[#46545D] leading-relaxed">Akses buku panduan digital, katalog UMKM, serta panduan spesies mangrove dan konservasi satwa.</p>
                  <div class="mt-4 flex flex-wrap gap-2">
                    <a href="${D.OFFICIAL_LINKS.guideBook}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs font-semibold transition-colors">
                      Buka Guide Book ↗
                    </a>
                    <button type="button" onclick="TeritipNav.navigate('#pustaka/ebook')" class="px-4 py-2 rounded-lg bg-white hover:bg-[#ECF6F4] text-[#16262E] border border-[#D5E0DF] font-display text-xs font-semibold transition-colors">
                      Semua Panduan
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* =========================================================================
     PAGE 02 — PROFIL KELURAHAN TERITIP (DYNAMIC VIDEO, FOTO, & MOTION!)
     ========================================================================= */
  function renderProfilPage() {
    const P = window.TERITIP_DATA.PROFILE;
    const L = window.TERITIP_DATA.OFFICIAL_LINKS;
    const esc = escapeHTML;

    const anchorPills = [
      ['sekilas', 'Sekilas'],
      ['visi-misi', 'Visi & Misi'],
      ['pemerintahan', 'Pemerintahan'],
      ['potensi', 'Potensi Unggulan'],
      ['ekonomi-budaya', 'Ekonomi & Budaya'],
      ['kontak', 'Kontak'],
    ]
      .map(
        ([id, label]) => `
        <button
          type="button"
          onclick="TeritipNav.navigate('#profil/${id}')"
          class="px-3.5 py-2 rounded-md font-display text-xs font-semibold text-[#374151] hover:bg-[#F3F4F6] hover:text-[#16262E] transition-colors whitespace-nowrap"
        >${label}</button>
      `
      )
      .join('');

    return `
      <div class="page-fade-in">
        <!-- Video-Backed Cinematic Hero Profil -->
        <section class="relative min-h-[66vh] flex items-center justify-center overflow-hidden bg-[#0B1B22]">
          <video
            class="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
            src="assets/videos/hero-teritip.mp4"
            poster="assets/images/teritip-panorama.jpg"
            autoplay
            muted
            loop
            playsinline
            aria-hidden="true"
          ></video>
          <div class="absolute inset-0 bg-gradient-to-b from-[#0B1B22]/65 via-[#16262E]/55 to-[#0B1B22]/90"></div>
          <div class="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-28 pb-24">
            <span class="inline-block font-display text-xs font-bold uppercase tracking-[0.08em] text-[#F4C466] mb-2.5">
              Kecamatan Balikpapan Timur · Kota Balikpapan
            </span>
            <h1 class="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-tight drop-shadow-md">
              Profil Kelurahan Teritip
            </h1>
            <p class="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-white/90 leading-relaxed">
              Mengenal lebih dekat gerbang pesisir timur Balikpapan — wilayah terluas di Balikpapan Timur yang tumbuh bersama harmoni alam, budaya, dan ekonomi warga.
            </p>
          </div>
          ${waveDividerSVG('#FFFFFF', true)}
        </section>

        <!-- Sub-Navigasi Cepat 6 Anchor -->
        <div class="sticky top-[72px] md:top-[78px] z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] py-2.5">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-start md:justify-center gap-1.5 overflow-x-auto no-scrollbar">
            ${anchorPills}
          </div>
        </div>

        <!-- 1. SEKILAS TENTANG KELURAHAN -->
        <section id="profil-sekilas" class="py-16 sm:py-24 bg-white scroll-mt-28">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div class="lg:col-span-6 space-y-4" data-reveal="left">
                <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E] leading-[1.15]">
                  Gerbang Pesisir Timur Balikpapan
                </h2>
                <p class="text-[15px] sm:text-base text-[#46545D] leading-[1.8]">
                  <strong class="text-[#16262E] font-semibold">Kelurahan Teritip</strong> adalah kelurahan terluas dari empat kelurahan di Kecamatan Balikpapan Timur (Teritip, Lamaru, Manggar, dan Manggar Baru). Membentang dari tepian Selat Makassar hingga kawasan perbukitan Gunung Binjai, Teritip memadukan lanskap pantai, sabuk hijau mangrove, pertanian, perikanan tambak, dan kawasan permukiman yang asri.
                </p>
                <p class="text-sm text-[#6B7B84] leading-relaxed">
                  ${esc(P.historyNote)}
                </p>
              </div>

              <!-- 2-Photo Clean Collage -->
              <div class="lg:col-span-6 relative" data-reveal="right">
                <div class="grid grid-cols-12 gap-4 items-end">
                  <div class="col-span-8 rounded-2xl overflow-hidden bg-[#16262E]">
                    <img src="assets/images/teritip-panorama.jpg" alt="Panorama hijau pesisir Kelurahan Teritip" loading="lazy" class="w-full h-72 sm:h-80 object-cover hover:scale-[1.03] transition-transform duration-700" />
                  </div>
                  <div class="col-span-4 rounded-2xl overflow-hidden bg-[#16262E]">
                    <img src="assets/images/pantai-madani-1.jpg" alt="Garis pantai pesisir Kelurahan Teritip" loading="lazy" class="w-full h-56 sm:h-64 object-cover hover:scale-[1.03] transition-transform duration-700" />
                  </div>
                </div>
              </div>
            </div>

            <!-- Animated Metrics Band -->
            <div class="mt-14 pt-10 border-t border-[#E5ECEB] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8" data-reveal>
              ${P.stats
                .map(
                  (st) => `
                  <div>
                    <p class="font-display text-3xl sm:text-4xl font-extrabold text-[#16262E] tabular-nums" data-count-to="${esc(st.value)}" data-count-suffix="${esc(st.suffix)}">${esc(st.value + st.suffix)}</p>
                    <p class="mt-1 font-display text-xs font-bold text-[#0E7C6B]">${esc(st.label)}</p>
                    <p class="mt-1 text-xs text-[#6B7B84] leading-relaxed">${esc(st.detail)}</p>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- 2. VISI & MISI (KONTRAST TINGGI — 100% JELAS DIBACA DI ATAS FOTO) -->
        <section
          id="profil-visi-misi"
          class="fixed-window-banner relative py-20 sm:py-28 text-white scroll-mt-28 overflow-hidden"
          style="background-image: url('assets/images/bendungan-teritip.jpg');"
        >
          <div class="absolute inset-0 bg-[#0B1B22]/85"></div>
          <div class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="max-w-4xl mx-auto text-center" data-reveal>
              <span class="inline-block font-display text-xs font-semibold text-[#F4C466]">Visi Kelurahan Teritip</span>
              <blockquote class="mt-3 font-display text-2xl sm:text-4xl font-bold leading-snug text-white">
                “${esc(P.visi)}”
              </blockquote>
            </div>

            <div class="mt-14 pt-10 border-t border-white/20">
              <p class="font-display text-xs font-semibold text-white/80 mb-8 text-center">7 Misi Pembangunan Kelurahan</p>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-5 max-w-5xl mx-auto">
                ${P.misi
                  .map(
                    (m, i) => `
                    <div data-reveal style="--reveal-delay:${i * 50}ms" class="flex items-start gap-4 py-3.5 border-b border-white/15 hover:border-[#F4C466]/70 transition-colors">
                      <span class="font-display text-lg font-extrabold text-[#F4C466] tabular-nums leading-none shrink-0 mt-0.5">0${i + 1}</span>
                      <p class="text-sm sm:text-[15px] text-white/95 font-normal leading-relaxed">${esc(m)}</p>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </section>

        <!-- 3. PEMERINTAHAN KELURAHAN (INDEPENDEN: BAGAN RESMI LOKAL + TAB TUGAS & FUNGSI) -->
        <section id="profil-pemerintahan" class="py-16 sm:py-24 bg-white scroll-mt-28">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="max-w-3xl mb-10" data-reveal>
              <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Pemerintahan Kelurahan</h2>
              <p class="mt-3 text-sm sm:text-base text-[#46545D] leading-relaxed">
                Struktur organisasi dan pembagian tugas perangkat Kelurahan Teritip dalam melayani masyarakat di 48 Rukun Tetangga.
              </p>
            </div>

            <!-- Bagan Struktur Organisasi Resmi (Aset Lokal + Klik Perbesar Lightbox) -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div class="lg:col-span-7" data-reveal="left">
                <div
                  onclick="TeritipApp.openLightbox([{url:'${P.strukturImage}', title:'Struktur Organisasi Kelurahan Teritip', caption:'Bagan resmi pimpinan dan perangkat Kelurahan Teritip, Kecamatan Balikpapan Timur.'}], 0)"
                  role="button"
                  tabindex="0"
                  onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();TeritipApp.openLightbox([{url:'${P.strukturImage}', title:'Struktur Organisasi Kelurahan Teritip', caption:'Bagan resmi pimpinan dan perangkat Kelurahan Teritip, Kecamatan Balikpapan Timur.'}], 0)}"
                  class="group relative rounded-2xl overflow-hidden border border-[#E5ECEB] bg-white cursor-zoom-in"
                >
                  <img
                    src="${P.strukturImage}"
                    alt="Bagan Struktur Organisasi Kelurahan Teritip"
                    loading="lazy"
                    class="w-full h-auto object-contain group-hover:scale-[1.01] transition-transform duration-500"
                  />
                  <span class="photo-bubble absolute bottom-3.5 right-3.5">
                    <span>Perbesar Bagan</span>
                  </span>
                </div>
              </div>

              <!-- Panel Interaktif Tugas & Fungsi (100% Di Dalam Website) -->
              <div class="lg:col-span-5 space-y-5" data-reveal="right">
                <div class="rounded-2xl border border-[#E5ECEB] bg-[#F7F9F9] p-6">
                  <p class="font-display text-sm font-bold text-[#16262E]">Tugas &amp; Fungsi Perangkat</p>
                  <div class="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih jabatan perangkat kelurahan">
                    ${P.tugasFungsi
                      .map(
                        (tf, idx) => `
                        <button
                          type="button"
                          role="tab"
                          data-tf-tab="${tf.id}"
                          aria-selected="${idx === 0}"
                          onclick="TeritipApp.selectTugasFungsi('${tf.id}')"
                          class="tf-tab-btn px-3 py-1.5 rounded-lg font-display text-xs font-semibold border transition-colors ${
                            idx === 0
                              ? 'bg-[#0E7C6B] text-white border-[#0E7C6B]'
                              : 'bg-white text-[#46545D] border-[#E5ECEB] hover:border-[#0E7C6B]'
                          }"
                        >${esc(tf.shortTitle)}</button>
                      `
                      )
                      .join('')}
                  </div>

                  <div id="profil-tf-content" class="mt-5 pt-5 border-t border-[#E5ECEB]">
                    <h3 class="font-display text-base font-bold text-[#16262E]">${esc(P.tugasFungsi[0].title)}</h3>
                    <p class="mt-2 text-xs sm:text-sm text-[#46545D] leading-relaxed">${esc(P.tugasFungsi[0].tugas)}</p>
                    <p class="mt-4 font-display text-xs font-bold text-[#0E7C6B]">Fungsi Utama</p>
                    <ul class="mt-2 space-y-2">
                      ${P.tugasFungsi[0].fungsi
                        .map(
                          (fn) => `
                          <li class="flex items-start gap-2.5 text-xs sm:text-sm text-[#46545D]">
                            <span class="w-1.5 h-1.5 rounded-full bg-[#0E7C6B] mt-2 shrink-0"></span>
                            <span>${esc(fn)}</span>
                          </li>
                        `
                        )
                        .join('')}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 4. POTENSI UNGGULAN -->
        <section id="profil-potensi" class="py-16 sm:py-24 bg-[#F7F9F9] border-y border-[#E5ECEB] scroll-mt-28">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10" data-reveal>
              <div>
                <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Potensi Unggulan Teritip</h2>
                <p class="mt-1.5 text-sm text-[#6B7B84]">Empat pilar wisata dan kekayaan alam pesisir Kelurahan Teritip.</p>
              </div>
              <button type="button" onclick="TeritipNav.navigate('#destinasi')" class="self-start sm:self-auto px-5 py-2.5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs sm:text-sm font-semibold transition-colors">
                Jelajahi 9 Destinasi →
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              ${P.unggulan
                .map(
                  (u, idx) => `
                  <article
                    onclick="TeritipNav.navigate('#destinasi/${u.destSlug}')"
                    data-reveal
                    style="--reveal-delay:${idx * 65}ms"
                    class="editorial-card-lift bg-white rounded-xl border border-[#E5ECEB] overflow-hidden cursor-pointer group flex flex-col"
                  >
                    <div class="relative aspect-[16/10] overflow-hidden bg-[#16262E]">
                      <img src="${u.image}" alt="${esc(u.title)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700" />
                    </div>
                    <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <span class="text-xs font-semibold text-[#0E7C6B]">${esc(u.tag)}</span>
                        <h3 class="mt-1 font-display text-base font-bold text-[#16262E] group-hover:text-[#0E7C6B] transition-colors leading-snug">${esc(u.title)}</h3>
                        <p class="mt-2 text-xs text-[#46545D] leading-relaxed">${esc(u.desc)}</p>
                      </div>
                      <span class="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0E7C6B]">Lihat destinasi →</span>
                    </div>
                  </article>
                `
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- 5. EKONOMI & BUDAYA -->
        <section id="profil-ekonomi-budaya" class="py-16 sm:py-24 bg-white scroll-mt-28">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            <div class="max-w-3xl" data-reveal>
              <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Ekonomi Kreatif &amp; Budaya</h2>
              <p class="mt-3 text-sm sm:text-base text-[#46545D] leading-relaxed">
                Selain wisata alam, kekuatan Kelurahan Teritip bertumpu pada perikanan tambak, klaster industri kecil, 234 kios Pasar Teritip, serta tradisi budaya lokal yang terjaga.
              </p>
            </div>

            ${P.economicHubs
              .map(
                (hub, idx) => `
                <article class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center" data-reveal>
                  <div class="lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}">
                    <div class="relative rounded-2xl overflow-hidden bg-[#16262E] group">
                      <img src="${hub.image}" alt="${esc(hub.name)}" loading="lazy" class="w-full h-72 sm:h-80 object-cover group-hover:scale-[1.03] transition-transform duration-700" />
                      <button
                        type="button"
                        onclick="TeritipApp.openVideoModal('${hub.youtubeId}', '${esc(hub.name)}', '${hub.youtubeUrl}', '${hub.localVideo || ''}')"
                        aria-label="Putar video ${esc(hub.name)}"
                        class="photo-bubble absolute bottom-4 right-4 hover:bg-white transition-colors"
                      >
                        <svg class="w-3.5 h-3.5 text-[#0E7C6B]" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.84z"/></svg>
                        <span>Tonton Video</span>
                      </button>
                    </div>
                  </div>
                  <div class="lg:col-span-6 ${idx % 2 === 1 ? 'lg:order-1' : ''} space-y-4">
                    <span class="text-xs font-semibold text-[#0E7C6B]">${esc(hub.category)}</span>
                    <h3 class="font-display text-2xl sm:text-3xl font-bold text-[#16262E]">${esc(hub.name)}</h3>
                    <p class="text-[15px] sm:text-base text-[#46545D] leading-relaxed">${esc(hub.summary)}</p>
                    <ul class="space-y-2 pt-1">
                      ${hub.highlights
                        .map(
                          (h) => `
                          <li class="flex items-start gap-2.5 text-xs sm:text-sm text-[#46545D]">
                            <span class="w-1.5 h-1.5 rounded-full bg-[#0E7C6B] mt-2 shrink-0"></span>
                            <span>${esc(h)}</span>
                          </li>
                        `
                        )
                        .join('')}
                    </ul>
                    <div class="pt-3 flex flex-wrap gap-2.5">
                      <button type="button" onclick="TeritipNav.navigate('#destinasi/${hub.id}')" class="px-5 py-2.5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs font-semibold transition-colors">
                        Lihat Detail &amp; Jadwal →
                      </button>
                      <a href="${hub.mapsUrl}" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-lg border border-[#D5E0DF] hover:border-[#0E7C6B] text-[#16262E] font-display text-xs font-semibold transition-colors">
                        Buka Google Maps ↗
                      </a>
                      ${
                        hub.catalogUrl
                          ? `<a href="${hub.catalogUrl}" target="_blank" rel="noopener noreferrer" class="px-5 py-2.5 rounded-lg bg-[#ECF6F4] hover:bg-[#D8EAE5] text-[#0A6254] font-display text-xs font-semibold transition-colors">Booklet Katalog Produk ↗</a>`
                          : ''
                      }
                    </div>
                  </div>
                </article>
              `
              )
              .join('')}

            <!-- Cultural Visual Banner (Light Editorial Surface) -->
            <div class="rounded-2xl overflow-hidden bg-[#F7F9F9] border border-[#E5ECEB] grid grid-cols-1 lg:grid-cols-12" data-reveal>
              <div class="lg:col-span-5 relative min-h-[260px]">
                <img src="assets/images/rumah-lamin-2.jpg" alt="Rumah Lamin Kelurahan Teritip" loading="lazy" class="absolute inset-0 w-full h-full object-cover" />
              </div>
              <div class="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
                <span class="text-xs font-semibold text-[#0E7C6B]">Jejak Budaya Lokal</span>
                <h3 class="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#16262E]">Rumah Lamin &amp; Gotong Royong Warga</h3>
                <p class="mt-3 text-sm sm:text-[15px] text-[#46545D] leading-relaxed">
                  Keberadaan arsitektur tradisional Rumah Lamin di kawasan Gunung Binjai, pasar tradisional bertransaksi uang kayu di Pasar Tumpah Pringgondani, serta kegiatan bersih pantai dan penanaman mangrove bersama Pokdarwis mencerminkan jati diri masyarakat Teritip yang hangat dan berbudaya.
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- 6. KONTAK & PETA KELURAHAN (CLEAN LIGHT EDITORIAL — TANPA KOTAK GELAP BERAT) -->
        <section id="profil-kontak" class="py-16 sm:py-24 bg-[#F7F9F9] border-t border-[#E5ECEB] scroll-mt-28">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="mb-8" data-reveal>
              <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Kontak Kantor Kelurahan</h2>
              <p class="mt-1.5 text-sm text-[#6B7B84]">Lokasi kantor pelayanan, alamat surat elektronik, dan kanal informasi resmi Kelurahan Teritip.</p>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-7">
              <div class="lg:col-span-5 bg-white rounded-2xl border border-[#E5ECEB] p-7 sm:p-8 flex flex-col justify-between space-y-6">
                <div class="space-y-5">
                  <div>
                    <span class="text-xs font-semibold text-[#0E7C6B]">Alamat Kantor</span>
                    <p class="mt-1 text-sm sm:text-base font-semibold text-[#16262E] leading-relaxed">${esc(P.address)}</p>
                  </div>
                  <div>
                    <span class="text-xs font-semibold text-[#0E7C6B]">Email</span>
                    <p class="mt-1 text-sm font-semibold text-[#16262E]">
                      <a href="mailto:${esc(P.email)}" class="underline underline-offset-2 hover:text-[#0E7C6B]">${esc(P.email)}</a>
                    </p>
                  </div>
                  <div>
                    <span class="text-xs font-semibold text-[#0E7C6B]">Kanal Digital</span>
                    <div class="mt-2.5 flex flex-wrap gap-2">
                      <a href="${L.portal}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs font-semibold transition-colors">Website Kelurahan ↗</a>
                      <a href="${L.instagram}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-lg bg-[#F1F5F5] hover:bg-[#ECF6F4] text-[#16262E] font-display text-xs font-semibold transition-colors">Instagram ↗</a>
                      <a href="${L.facebook}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-lg bg-[#F1F5F5] hover:bg-[#ECF6F4] text-[#16262E] font-display text-xs font-semibold transition-colors">Facebook ↗</a>
                      <a href="${L.youtubeChannel}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-lg bg-[#F1F5F5] hover:bg-[#ECF6F4] text-[#16262E] font-display text-xs font-semibold transition-colors">YouTube ↗</a>
                    </div>
                  </div>
                </div>
                <p class="pt-4 border-t border-[#E5ECEB] text-xs text-[#6B7B84] leading-relaxed">${esc(P.contactAvailabilityNote)}</p>
              </div>

              <div class="lg:col-span-7 bg-white rounded-2xl border border-[#E5ECEB] overflow-hidden min-h-[360px]">
                <iframe
                  title="Peta Wilayah Kelurahan Teritip, Balikpapan Timur"
                  src="${L.mapsEmbed}"
                  class="w-full h-full min-h-[360px] border-0"
                  loading="lazy"
                  referrerpolicy="no-referrer-when-downgrade"
                ></iframe>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* =========================================================================
     PAGE 04 — PUSTAKA TERITIP (VISUAL COVER DI SEMUA TAB: EBOOK, VIDEO, BLOG)
     ========================================================================= */
  function setPustakaTab(tab) {
    if (['ebook', 'video', 'artikel'].includes(tab)) {
      state.pustakaTab = tab;
      window.TeritipNav.navigate('#pustaka/' + tab, { preserveScroll: true });
    }
  }
  function setPustakaSearch(val) {
    state.pustakaSearch = val;
    renderPustakaGrid();
  }
  function setPustakaCategory(cat) {
    state.pustakaCategory = cat;
    renderRoute('pustaka', state.pustakaTab, { preserveScroll: true });
  }
  function resetPustakaFilters() {
    state.pustakaSearch = '';
    state.pustakaCategory = 'Semua';
    renderRoute('pustaka', state.pustakaTab, { preserveScroll: true });
  }

  function renderPustakaPage(tabParam) {
    if (['ebook', 'video', 'artikel'].includes(tabParam)) {
      state.pustakaTab = tabParam;
    }
    const esc = escapeHTML;
    const tabs = [
      ['ebook', 'E-Book & Panduan', window.TERITIP_DATA.PUSTAKA.ebooks.length],
      ['video', 'Video Dokumentasi', window.TERITIP_DATA.PUSTAKA.videos.length],
      ['artikel', 'Artikel & Blog', window.TERITIP_DATA.PUSTAKA.articles.length],
    ];
    const cats = ['Semua', 'Pariwisata', 'Konservasi', 'Ekonomi Kreatif', 'Pemerintahan'];

    return `
      <div class="page-fade-in bg-[#F7F9F9]">
        <!-- Hero Banner Pustaka -->
        <section class="relative min-h-[54vh] flex items-center justify-center overflow-hidden bg-[#0B1B22]">
          <img
            src="assets/images/bendungan-teritip.jpg"
            alt="Pustaka Digital Kelurahan Teritip"
            class="absolute inset-0 w-full h-full object-cover scale-[1.03]"
          />
          <div class="absolute inset-0 bg-gradient-to-b from-[#0B1B22]/60 via-[#0B1B22]/45 to-[#0B1B22]/85"></div>
          <div class="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-28 pb-24">
            <h1 class="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-tight drop-shadow-md">
              Pustaka &amp; Dokumentasi
            </h1>
            <p class="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-white/90 leading-relaxed">
              Koleksi buku panduan digital, katalog UMKM, panduan konservasi, galeri video pariwisata, dan artikel pilihan tentang Kelurahan Teritip.
            </p>
          </div>
          ${waveDividerSVG('#F7F9F9', true)}
        </section>

        <!-- Editorial Tab & Search Bar -->
        <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 pb-20 min-h-[55vh]">
          <div class="bg-white rounded-xl shadow-sm border border-[#E5ECEB] overflow-hidden">
            <div class="px-5 sm:px-6 border-b border-[#E5ECEB] flex items-center gap-6 overflow-x-auto no-scrollbar" role="tablist" aria-label="Kategori Pustaka Teritip">
              ${tabs
                .map(
                  ([key, label, count]) => `
                  <button
                    type="button"
                    role="tab"
                    aria-selected="${state.pustakaTab === key}"
                    onclick="TeritipApp.setPustakaTab('${key}')"
                    class="py-4 font-display text-sm font-bold border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-2 ${
                      state.pustakaTab === key
                        ? 'border-[#0E7C6B] text-[#16262E]'
                        : 'border-transparent text-[#6B7B84] hover:text-[#16262E]'
                    }"
                  >
                    <span>${label}</span>
                    <span class="text-xs font-semibold ${state.pustakaTab === key ? 'text-[#0E7C6B]' : 'text-[#94A3B8]'}">(${count})</span>
                  </button>
                `
                )
                .join('')}
            </div>

            <!-- Search & Category Filter -->
            <div class="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div class="relative flex-1 max-w-md">
                <label for="pustaka-search-input" class="sr-only">Cari koleksi pustaka</label>
                <svg class="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"/></svg>
                <input
                  id="pustaka-search-input"
                  type="search"
                  value="${esc(state.pustakaSearch)}"
                  oninput="TeritipApp.setPustakaSearch(this.value)"
                  placeholder="Cari panduan, video, atau artikel..."
                  class="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none"
                />
              </div>

              <div class="flex flex-wrap gap-1.5">
                ${cats
                  .map(
                    (c) => `
                    <button
                      type="button"
                      onclick="TeritipApp.setPustakaCategory('${c}')"
                      class="px-3.5 py-1.5 rounded-md font-display text-xs font-semibold transition-colors ${
                        state.pustakaCategory === c
                          ? 'bg-[#0E7C6B] text-white'
                          : 'bg-[#F1F5F5] text-[#46545D] hover:bg-[#E5ECEB]'
                      }"
                    >${c}</button>
                  `
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div id="pustaka-content-grid" class="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>

          <div id="pustaka-empty-state" class="hidden mt-8 bg-white rounded-xl border border-[#E5ECEB] p-14 text-center">
            <p class="font-display text-lg font-bold text-[#16262E]">Konten Pustaka Tidak Ditemukan</p>
            <p class="mt-1 text-sm text-[#6B7B84]">Ubah kata kunci pencarian atau pilih kategori "Semua".</p>
            <button type="button" onclick="TeritipApp.resetPustakaFilters()" class="mt-4 px-5 py-2.5 rounded-lg bg-[#0E7C6B] text-white font-display text-xs font-semibold hover:bg-[#0A6254] transition-colors">
              Reset Pencarian
            </button>
          </div>
        </section>
      </div>
    `;
  }

  function renderPustakaGrid() {
    const grid = document.getElementById('pustaka-content-grid');
    const empty = document.getElementById('pustaka-empty-state');
    if (!grid) return;

    const esc = escapeHTML;
    const kw = state.pustakaSearch.trim().toLowerCase();
    const cat = state.pustakaCategory;
    const P = window.TERITIP_DATA.PUSTAKA;

    const matchItem = (item, extra = '') => {
      if (cat !== 'Semua' && item.category !== cat) return false;
      if (kw) {
        const hay = `${item.title} ${item.category} ${item.summary || item.description || item.excerpt || ''} ${extra}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    };

    let items = [];
    if (state.pustakaTab === 'ebook') items = P.ebooks.filter((x) => matchItem(x, x.format));
    else if (state.pustakaTab === 'video') items = P.videos.filter((x) => matchItem(x, x.duration));
    else items = P.articles.filter((x) => matchItem(x, x.date));

    if (items.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    if (state.pustakaTab === 'ebook') {
      grid.innerHTML = items
        .map(
          (doc, idx) => `
          <article data-reveal style="--reveal-delay:${(idx % 3) * 60}ms" class="editorial-card-lift bg-white rounded-lg border border-[#E5E7EB] overflow-hidden flex flex-col group">
            <div class="relative aspect-[16/10] overflow-hidden bg-[#16262E]">
              <img src="${doc.cover}" alt="${esc(doc.title)}" loading="lazy" onerror="this.onerror=null;this.src='${window.TERITIP_DATA.FALLBACK_IMG}'" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
            </div>
            <div class="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span class="text-[#0E7C6B]">${esc(doc.category)}</span>
                  <span class="text-[#6B7280]">${esc(doc.format)}</span>
                </div>
                <h2 class="mt-1.5 font-display text-base font-bold text-[#212529] leading-snug">${esc(doc.title)}</h2>
                <p class="mt-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed">${esc(doc.summary)}</p>
              </div>
              <div class="mt-5 pt-3.5 border-t border-[#F3F4F6]">
                <a href="${doc.url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#16262E] hover:text-[#0E7C6B] transition-colors">
                  <span>Buka Dokumen</span>
                  <span>↗</span>
                </a>
              </div>
            </div>
          </article>
        `
        )
        .join('');
    } else if (state.pustakaTab === 'video') {
      grid.innerHTML = items
        .map(
          (vid, idx) => `
          <article data-reveal style="--reveal-delay:${(idx % 3) * 60}ms" class="editorial-card-lift bg-white rounded-lg border border-[#E5E7EB] overflow-hidden flex flex-col group">
            <div
              onclick="TeritipApp.openVideoModal('${vid.youtubeId}', '${esc(vid.title)}', '${vid.youtubeUrl}', '${vid.localVideo || ''}')"
              class="relative aspect-video bg-slate-900 overflow-hidden cursor-pointer"
            >
              <img src="${vid.thumbnail}" alt="${esc(vid.title)}" loading="lazy" onerror="this.onerror=null;this.src='${window.TERITIP_DATA.FALLBACK_IMG}'" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
              <div class="absolute inset-0 bg-black/25 flex items-center justify-center">
                <span class="w-12 h-12 rounded-full bg-white/95 text-[#16262E] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                  <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.84z"/></svg>
                </span>
              </div>
              <span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-semibold">${esc(vid.duration)}</span>
            </div>
            <div class="p-5 flex-1 flex flex-col justify-between">
              <div>
                <span class="text-[11px] font-semibold text-[#0E7C6B]">${esc(vid.category)}</span>
                <h2 class="mt-1 font-display text-base font-bold text-[#212529] leading-snug">${esc(vid.title)}</h2>
                <p class="mt-2 text-xs text-[#4B5563] leading-relaxed">${esc(vid.description)}</p>
              </div>
              <div class="mt-4 pt-3.5 border-t border-[#F3F4F6] flex items-center justify-between gap-2">
                <button type="button" onclick="TeritipApp.openVideoModal('${vid.youtubeId}', '${esc(vid.title)}', '${vid.youtubeUrl}', '${vid.localVideo || ''}')" class="font-display text-xs font-bold text-[#16262E] hover:text-[#0E7C6B] transition-colors">
                  Putar Video →
                </button>
                <a href="${vid.youtubeUrl}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-[#6B7280] hover:text-[#16262E]">
                  YouTube ↗
                </a>
              </div>
            </div>
          </article>
        `
        )
        .join('');
    } else {
      // News/Editorial Layout ala portal berita Indonesia (lead story + 3-col cards)
      grid.innerHTML = items
        .map((art, idx) => {
          const isLead = idx === 0 && items.length >= 2;
          if (isLead) {
            return `
              <article onclick="TeritipApp.openArticleModal('${art.id}')" data-reveal class="editorial-card-lift md:col-span-2 lg:col-span-3 bg-white rounded-lg border border-[#E5E7EB] overflow-hidden cursor-pointer group grid grid-cols-1 lg:grid-cols-12">
                <div class="lg:col-span-6 relative min-h-[260px] bg-slate-900 overflow-hidden">
                  <img src="${art.image}" alt="${esc(art.title)}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                </div>
                <div class="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center">
                  <div class="flex items-center gap-2 text-xs font-semibold">
                    <span class="text-[#0E7C6B]">${esc(art.category)}</span>
                    <span class="text-slate-300">•</span>
                    <span class="text-[#6B7280] font-normal">${esc(art.date)}</span>
                  </div>
                  <h2 class="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#212529] group-hover:text-[#0E7C6B] transition-colors leading-snug">${esc(art.title)}</h2>
                  <p class="mt-3 text-sm text-[#4B5563] leading-relaxed">${esc(art.excerpt)}</p>
                  <span class="mt-6 inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#16262E] group-hover:text-[#0E7C6B]">Baca artikel lengkap →</span>
                </div>
              </article>
            `;
          }
          return `
            <article onclick="TeritipApp.openArticleModal('${art.id}')" data-reveal style="--reveal-delay:${idx * 60}ms" class="editorial-card-lift bg-white rounded-lg border border-[#E5E7EB] overflow-hidden cursor-pointer group flex flex-col">
              <div class="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                <img src="${art.image}" alt="${esc(art.title)}" loading="lazy" onerror="this.onerror=null;this.src='${art.fallback || window.TERITIP_DATA.FALLBACK_IMG}'" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
              </div>
              <div class="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div class="flex items-center gap-2 text-[11px] font-semibold">
                    <span class="text-[#0E7C6B]">${esc(art.category)}</span>
                    <span class="text-slate-300">•</span>
                    <span class="text-[#6B7280] font-normal">${esc(art.date)}</span>
                  </div>
                  <h2 class="mt-1.5 font-display text-base font-bold text-[#212529] group-hover:text-[#0E7C6B] transition-colors leading-snug">${esc(art.title)}</h2>
                  <p class="mt-2 text-xs text-[#4B5563] leading-relaxed">${esc(art.excerpt)}</p>
                </div>
                <span class="mt-4 pt-3.5 border-t border-[#F3F4F6] font-display text-xs font-bold text-[#16262E] group-hover:text-[#0E7C6B]">Baca artikel →</span>
              </div>
            </article>
          `;
        })
        .join('');
    }

    initScrollReveal();
  }

  /* =========================================================================
     ROUTER RENDERER
     ========================================================================= */
  function renderRoute(page, param, options = {}) {
    const main = document.getElementById('app-main');
    if (!main) return;

    if (page !== 'beranda') {
      window.TeritipHero.unmount();
    }

    if (page === 'beranda') {
      document.title = 'Wonderful Teritip | Pariwisata Kelurahan Teritip';
      main.innerHTML = renderHomePage();
      window.TeritipHero.mount();
      window.TeritipDestinations.renderCarouselCards();
      window.TeritipDestinations.bindHomeCarouselInteractions();
    } else if (page === 'profil') {
      document.title = 'Profil Kelurahan Teritip — Wonderful Teritip';
      if (options.prevPage !== 'profil' || !document.getElementById('profil-sekilas')) {
        main.innerHTML = renderProfilPage();
      }
    } else if (page === 'destinasi') {
      if (param) {
        const dest = state.destinations.find((d) => d.slug === param || d.id === param) || state.destinations[0];
        document.title = `${dest.name} — Wonderful Teritip`;
        window.TeritipDestinations.renderDetail(dest.slug, { keepScroll: !!options.preserveScroll });
        return;
      } else {
        document.title = 'Destinasi Wisata — Wonderful Teritip';
        main.innerHTML = window.TeritipDestinations.renderListingPage();
        window.TeritipDestinations.applyListingFilters();
      }
    } else if (page === 'pustaka') {
      document.title = 'Pustaka Digital — Wonderful Teritip';
      main.innerHTML = renderPustakaPage(param);
      renderPustakaGrid();
    } else if (page === 'kesan') {
      document.title = 'Kesan Pengunjung — Wonderful Teritip';
      main.innerHTML = window.TeritipReviews.renderKesanPage();
    } else if (page === 'tiket') {
      document.title = 'Tiket Saya — Wonderful Teritip';
      main.innerHTML = window.TeritipBooking.renderTicketsPage();
    }

    initScrollReveal();
  }

  function selectTugasFungsi(id) {
    const list = window.TERITIP_DATA.PROFILE.tugasFungsi || [];
    const item = list.find((x) => x.id === id) || list[0];
    if (!item) return;
    const esc = escapeHTML;
    document.querySelectorAll('.tf-tab-btn').forEach((btn) => {
      const active = btn.dataset.tfTab === item.id;
      btn.setAttribute('aria-selected', String(active));
      btn.className = active
        ? 'tf-tab-btn px-3 py-1.5 rounded-lg font-display text-xs font-semibold border transition-colors bg-[#0E7C6B] text-white border-[#0E7C6B]'
        : 'tf-tab-btn px-3 py-1.5 rounded-lg font-display text-xs font-semibold border transition-colors bg-white text-[#46545D] border-[#E5ECEB] hover:border-[#0E7C6B]';
    });
    const box = document.getElementById('profil-tf-content');
    if (box) {
      box.innerHTML = `
        <h3 class="font-display text-base font-bold text-[#16262E]">${esc(item.title)}</h3>
        <p class="mt-2 text-xs sm:text-sm text-[#46545D] leading-relaxed">${esc(item.tugas)}</p>
        <p class="mt-4 font-display text-xs font-bold text-[#0E7C6B]">Fungsi Utama</p>
        <ul class="mt-2 space-y-2">
          ${item.fungsi
            .map(
              (fn) => `
              <li class="flex items-start gap-2.5 text-xs sm:text-sm text-[#46545D]">
                <span class="w-1.5 h-1.5 rounded-full bg-[#0E7C6B] mt-2 shrink-0"></span>
                <span>${esc(fn)}</span>
              </li>
            `
            )
            .join('')}
        </ul>
      `;
    }
  }

  async function resetAllPrototypeData() {
    closeModal('proto-modal');
    state.destinations = JSON.parse(JSON.stringify(window.TERITIP_DATA.DEFAULT_DESTINATIONS));
    await Promise.allSettled([
      window.TeritipBooking.refresh(),
      window.TeritipReviews.loadFromServer({ force: true }),
    ]);
    window.TeritipNav.handleRouteChange({ preserveScroll: false });
    showToast('Data terbaru berhasil dimuat ulang dari server.', 'info');
  }

  async function init() {
    state.destinations = JSON.parse(JSON.stringify(window.TERITIP_DATA.DEFAULT_DESTINATIONS));

    const apiReady = await window.TeritipAPI.init();
    if (!apiReady) {
      showToast(
        'Backend tidak aktif. Halaman tetap dapat dibaca, tetapi booking dan ulasan dinonaktifkan.',
        'error'
      );
    }

    await Promise.allSettled([
      window.TeritipBooking.init(),
      window.TeritipReviews.loadFromServer(),
    ]);

    window.TeritipNav.bindEvents();

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['lightbox-modal', 'video-modal', 'article-modal', 'eticket-modal', 'cancel-modal', 'proto-modal'].forEach(closeModal);
      } else if (document.getElementById('lightbox-modal')?.classList.contains('flex')) {
        if (e.key === 'ArrowRight') shiftLightbox(1);
        else if (e.key === 'ArrowLeft') shiftLightbox(-1);
      }
    });

    window.addEventListener('resize', () => {
      if (window.TeritipNav.state.page === 'beranda') {
        window.TeritipDestinations.renderCarouselCards();
      }
    });

    window.TeritipNav.handleRouteChange();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    state,
    escapeHTML,
    formatRupiah,
    formatTanggalIndo,
    renderStarsSVG,
    waveDividerSVG,
    showToast,
    openModal,
    closeModal,
    initScrollReveal,
    openLightbox,
    openHomeGalleryLightbox,
    shiftLightbox,
    openVideoModal,
    openArticleModal,
    setPustakaTab,
    setPustakaSearch,
    setPustakaCategory,
    resetPustakaFilters,
    selectTugasFungsi,
    renderRoute,
    resetAllPrototypeData,
  };
})();
