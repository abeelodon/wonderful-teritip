/**
 * Wonderful Teritip — Destinations Listing, Enhanced 3D Carousel & Full-Width Balanced Destination Detail
 */
window.TeritipDestinations = (function () {
  'use strict';

  const filterState = {
    keyword: '',
    category: 'Semua',
    maxPrice: 'all',
    facilities: new Set(),
    sortBy: 'rating',
  };

  let carouselIndex = 1;
  let detailGalleryIdx = 0;
  let lastDetailSlug = null;

  const CATEGORIES = ['Semua', 'Pantai', 'Ekowisata', 'Pasar Wisata', 'Rekreasi Air', 'Pemancingan', 'Konservasi & Satwa', 'Wisata Edukasi', 'Wisata Belanja'];
  const FACILITIES = ['Parkir Luas', 'Gazebo', 'Mushola', 'Kuliner', 'Spot Foto', 'Edukasi Konservasi'];

  function getDestinations() {
    return window.TeritipApp.state.destinations;
  }

  function findBySlug(slug) {
    const list = getDestinations();
    return list.find((d) => d.slug === slug || d.id === slug) || list[0];
  }

  /* =========================================================================
     1. CAROUSEL 3D CENTER-FOCUSED (BERANDA — JELAJAHI AKTIVITAS)
     ========================================================================= */
  function shiftCarousel(delta) {
    const total = getDestinations().length;
    carouselIndex = (carouselIndex + delta + total) % total;
    renderCarouselCards();
  }

  function goToCarousel(idx) {
    carouselIndex = idx;
    renderCarouselCards();
  }

  function renderCarouselCards() {
    const track = document.getElementById('home-carousel-track');
    const dots = document.getElementById('home-carousel-dots');
    if (!track || !dots) return;

    const esc = window.TeritipApp.escapeHTML;
    const items = getDestinations();
    const total = items.length;
    const vw = window.innerWidth;
    const isMobile = vw < 640;
    const isTablet = vw >= 640 && vw < 1024;

    let html = '';
    items.forEach((dest, i) => {
      let offset = i - carouselIndex;
      if (offset > Math.floor(total / 2)) offset -= total;
      if (offset < -Math.floor(total / 2)) offset += total;
      const absOff = Math.abs(offset);

      let tx = 0;
      let scale = 1;
      let z = 30;
      let opacity = 1;

      if (isMobile) {
        tx = offset * 84;
        scale = offset === 0 ? 1 : 0.85;
        z = 30 - absOff * 10;
        opacity = absOff > 1 ? 0 : offset === 0 ? 1 : 0.55;
      } else if (isTablet) {
        tx = offset * 56;
        scale = offset === 0 ? 1 : absOff === 1 ? 0.88 : 0.76;
        z = 30 - absOff * 8;
        opacity = absOff > 2 ? 0 : offset === 0 ? 1 : absOff === 1 ? 0.9 : 0.65;
      } else {
        tx = offset * 74;
        scale = offset === 0 ? 1 : absOff === 1 ? 0.88 : absOff === 2 ? 0.76 : 0.66;
        z = 35 - absOff * 8;
        opacity = absOff > 2 ? 0 : offset === 0 ? 1 : absOff === 1 ? 0.95 : 0.82;
      }

      const isActive = offset === 0;
      const stats = window.TeritipReviews.computeDestinationStats(dest);

      html += `
        <article
          onclick="${isActive ? `TeritipNav.navigate('#destinasi/${dest.slug}')` : `TeritipDestinations.goToCarousel(${i})`}"
          style="--card-x:${tx}%; --card-scale:${scale}; --card-hover-scale:${isActive ? 1.025 : 1.06}; z-index:${z}; opacity:${opacity}; ${opacity === 0 ? 'pointer-events:none;' : ''}"
          tabindex="${opacity === 0 ? -1 : 0}"
          role="button"
          aria-label="${esc(dest.name)} — ${esc(dest.category)}"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${isActive ? `TeritipNav.navigate('#destinasi/${dest.slug}')` : `TeritipDestinations.goToCarousel(${i})`}}"
          class="carousel-card absolute w-[285px] sm:w-[310px] h-[415px] sm:h-[448px] rounded-xl overflow-hidden cursor-pointer bg-gradient-to-br ${dest.gradient} ${
            isActive ? 'shadow-2xl ring-2 ring-white/40' : 'shadow-lg'
          }"
        >
          <img
            src="${dest.image}"
            alt="${esc(dest.name)}"
            loading="lazy"
            onerror="this.onerror=null;this.src='${dest.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-[#0B1B22]/95 via-[#16262E]/30 to-[#0B1B22]/15"></div>

          <div class="absolute top-4 inset-x-4 flex items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-[11px] font-bold text-white">
              <span class="text-[#D98A1C]">★</span> ${stats.avgRating}
            </span>
            <span class="px-3 py-1 rounded-full bg-[#0E7C6B]/90 backdrop-blur-md text-[11px] font-bold text-white">
              ${esc(dest.category)}
            </span>
          </div>

          <div class="absolute inset-x-0 bottom-0 p-5 text-white">
            <h3 class="font-display text-xl font-bold leading-snug">${esc(dest.name)}</h3>
            <p class="mt-1.5 text-xs text-white/85 leading-relaxed line-clamp-2">${esc(dest.tagline)}</p>
            <div class="mt-3 flex items-center justify-between text-[11px] text-white/80 font-semibold">
              <span>${esc(dest.priceLabel)}</span>
              <span class="truncate max-w-[140px]">${esc(dest.openHoursShort.split('(')[0].trim())}</span>
            </div>
            <button
              type="button"
              onclick="event.stopPropagation(); TeritipNav.navigate('#destinasi/${dest.slug}')"
              class="mt-3.5 w-full py-2.5 px-4 rounded-lg bg-white hover:bg-[#F7F9F9] text-[#16262E] font-display text-xs font-bold transition-colors"
            >
              Jelajahi Destinasi
            </button>
          </div>
        </article>
      `;
    });

    track.innerHTML = html;

    dots.innerHTML = items
      .map(
        (d, idx) => `
        <button
          type="button"
          onclick="TeritipDestinations.goToCarousel(${idx})"
          aria-label="Pilih ${esc(d.name)}"
          class="h-2 rounded-full transition-all ${idx === carouselIndex ? 'w-7 bg-[#0E7C6B]' : 'w-2 bg-slate-300 hover:bg-slate-400'}"
        ></button>
      `
      )
      .join('');
  }

  function bindHomeCarouselInteractions() {
    const track = document.getElementById('home-carousel-track');
    if (!track || track.dataset.bound === '1') return;
    track.dataset.bound = '1';

    let touchX = 0;
    track.addEventListener('touchstart', (e) => (touchX = e.changedTouches[0].screenX), { passive: true });
    track.addEventListener(
      'touchend',
      (e) => {
        const diff = e.changedTouches[0].screenX - touchX;
        if (Math.abs(diff) > 40) shiftCarousel(diff < 0 ? 1 : -1);
      },
      { passive: true }
    );

    let wheelDist = 0;
    let lastWheel = 0;
    let lastSlide = 0;
    track.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey) return;
        const isShift = e.shiftKey && Math.abs(e.deltaY) > 0;
        const isHoriz = Math.abs(e.deltaX) > 2 && Math.abs(e.deltaX) >= Math.abs(e.deltaY) * 0.75;
        if (!isShift && !isHoriz) return;
        e.preventDefault();
        const delta = isShift ? e.deltaY : e.deltaX;
        const now = performance.now();
        if (now - lastWheel > 180) wheelDist = 0;
        lastWheel = now;
        wheelDist += delta;
        if (Math.abs(wheelDist) >= 34 && now - lastSlide > 400) {
          shiftCarousel(wheelDist > 0 ? 1 : -1);
          wheelDist = 0;
          lastSlide = now;
        }
      },
      { passive: false }
    );

    track.addEventListener('keydown', (e) => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        shiftCarousel(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        shiftCarousel(-1);
      }
    });
  }

  /* =========================================================================
     2. HALAMAN DAFTAR DESTINASI (#destinasi — EDITORIAL PHOTO-FIRST SHOWCASE)
     ========================================================================= */
  function renderListingPage() {
    const esc = window.TeritipApp.escapeHTML;

    const categoryChips = CATEGORIES.map((cat) => {
      const active = filterState.category === cat;
      return `
        <button
          type="button"
          onclick="TeritipDestinations.setCategory('${cat}')"
          class="px-3.5 py-1.5 rounded-md font-display text-xs font-semibold transition-colors ${
            active
              ? 'bg-[#0E7C6B] text-white'
              : 'bg-[#F1F5F5] text-[#46545D] hover:bg-[#E5ECEB]'
          }"
        >${esc(cat)}</button>
      `;
    }).join('');

    const facilityPills = FACILITIES.map((fac) => {
      const checked = filterState.facilities.has(fac);
      return `
        <button
          type="button"
          onclick="TeritipDestinations.toggleFacility('${fac}')"
          class="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
            checked
              ? 'bg-[#0E7C6B] text-white border-[#0E7C6B]'
              : 'bg-white text-[#46545D] border-[#E5ECEB] hover:border-[#0E7C6B]'
          }"
        >
          <span>${esc(fac)}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="page-fade-in bg-[#F7F9F9]">
        <!-- Hero Destinasi -->
        <section class="relative min-h-[54vh] flex items-center justify-center overflow-hidden bg-[#0B1B22]">
          <img
            src="assets/images/tanjung-bayur-aerial.jpg"
            alt="Pesisir Kelurahan Teritip"
            class="absolute inset-0 w-full h-full object-cover scale-[1.03]"
          />
          <div class="absolute inset-0 bg-gradient-to-b from-[#0B1B22]/60 via-[#0B1B22]/45 to-[#0B1B22]/85"></div>
          <div class="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-28 pb-24">
            <h1 class="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-tight drop-shadow-md">
              Destinasi Wisata Teritip
            </h1>
            <p class="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-white/90 leading-relaxed">
              Pantai pasir putih, jembatan bakau, pasar tradisional uang kayu, kolam rekreasi, pemancingan, konservasi satwa, hingga wisata edukasi tambak &amp; IKM.
            </p>
          </div>
          ${window.TeritipApp.waveDividerSVG('#F7F9F9', true)}
        </section>

        <!-- Search & Filter Bar -->
        <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20 pb-20">
          <div class="bg-white rounded-xl shadow-sm border border-[#E5ECEB] p-5 sm:p-6 space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div class="md:col-span-6 relative">
                <label for="dest-search-input" class="sr-only">Cari destinasi wisata Teritip</label>
                <svg class="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z"/></svg>
                <input
                  id="dest-search-input"
                  type="search"
                  value="${esc(filterState.keyword)}"
                  oninput="TeritipDestinations.setKeyword(this.value)"
                  placeholder="Cari pantai, mangrove, pasar uang kayu, buaya, tambak, IKM..."
                  class="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none"
                />
              </div>
              <div class="md:col-span-3">
                <select
                  id="dest-price-filter"
                  aria-label="Filter rentang tarif"
                  onchange="TeritipDestinations.setMaxPrice(this.value)"
                  class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm font-medium text-[#46545D] outline-none focus:border-[#0E7C6B]"
                >
                  <option value="all" ${filterState.maxPrice === 'all' ? 'selected' : ''}>Semua Tarif</option>
                  <option value="0" ${filterState.maxPrice === '0' ? 'selected' : ''}>Bebas Masuk / Akses Alam</option>
                  <option value="15000" ${filterState.maxPrice === '15000' ? 'selected' : ''}>≤ Rp 15.000</option>
                  <option value="25000" ${filterState.maxPrice === '25000' ? 'selected' : ''}>≤ Rp 25.000</option>
                </select>
              </div>
              <div class="md:col-span-3">
                <select
                  id="dest-sort-select"
                  aria-label="Urutkan destinasi"
                  onchange="TeritipDestinations.setSort(this.value)"
                  class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm font-medium text-[#46545D] outline-none focus:border-[#0E7C6B]"
                >
                  <option value="rating" ${filterState.sortBy === 'rating' ? 'selected' : ''}>Rating Tertinggi</option>
                  <option value="price-asc" ${filterState.sortBy === 'price-asc' ? 'selected' : ''}>Tarif Terendah</option>
                  <option value="name-asc" ${filterState.sortBy === 'name-asc' ? 'selected' : ''}>Nama A – Z</option>
                </select>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 pt-1">${categoryChips}</div>

            <div class="pt-3 border-t border-[#F1F5F5] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-semibold text-[#6B7B84] mr-1">Fasilitas:</span>
                ${facilityPills}
              </div>
              <button
                type="button"
                onclick="TeritipDestinations.resetFilters()"
                class="self-start lg:self-auto text-xs font-semibold text-rose-600 hover:underline"
              >
                Reset Filter
              </button>
            </div>
          </div>

          <div class="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#6B7B84]">
            <p id="dest-result-count" class="font-display font-bold text-[#16262E]"></p>
            <p>Klik kartu destinasi untuk melihat galeri, peta arah, ulasan, dan jadwal kunjungan.</p>
          </div>

          <!-- Clean Editorial 3x3 Grid -->
          <div id="dest-listing-grid" class="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>

          <div id="dest-listing-empty" class="hidden mt-8 bg-white rounded-xl border border-[#E5ECEB] p-14 text-center">
            <p class="font-display text-lg font-bold text-[#16262E]">Destinasi Tidak Ditemukan</p>
            <p class="mt-1.5 text-sm text-[#6B7B84]">Coba ubah kata kunci atau atur ulang filter yang aktif.</p>
            <button type="button" onclick="TeritipDestinations.resetFilters()" class="mt-5 px-6 py-2.5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs font-semibold transition-colors">
              Tampilkan Semua Destinasi
            </button>
          </div>
        </section>
      </div>
    `;
  }

  function applyListingFilters() {
    const grid = document.getElementById('dest-listing-grid');
    const empty = document.getElementById('dest-listing-empty');
    const countEl = document.getElementById('dest-result-count');
    if (!grid) return;

    const esc = window.TeritipApp.escapeHTML;
    const kw = filterState.keyword.trim().toLowerCase();

    let filtered = getDestinations().filter((d) => {
      if (filterState.category !== 'Semua' && d.category !== filterState.category) return false;
      if (filterState.maxPrice !== 'all' && d.priceWeekday > Number(filterState.maxPrice)) return false;
      for (const f of filterState.facilities) {
        if (!d.facilities.some((df) => df.toLowerCase().includes(f.toLowerCase()))) return false;
      }
      if (kw) {
        const hay = `${d.name} ${d.category} ${d.tagline} ${d.description} ${d.facilities.join(' ')} ${d.activities.join(' ')}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (filterState.sortBy === 'rating') {
      filtered.sort((a, b) => window.TeritipReviews.computeDestinationStats(b).avgRating - window.TeritipReviews.computeDestinationStats(a).avgRating);
    } else if (filterState.sortBy === 'price-asc') {
      filtered.sort((a, b) => a.priceWeekday - b.priceWeekday);
    } else if (filterState.sortBy === 'name-asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (countEl) {
      countEl.textContent = `Menampilkan ${filtered.length} dari ${getDestinations().length} destinasi wisata`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }

    if (empty) empty.classList.add('hidden');

    grid.innerHTML = filtered
      .map((d, idx) => {
        const stats = window.TeritipReviews.computeDestinationStats(d);
        return `
          <article
            onclick="TeritipNav.navigate('#destinasi/${d.slug}')"
            data-reveal
            style="--reveal-delay:${(idx % 3) * 60}ms"
            class="editorial-card-lift bg-white rounded-lg overflow-hidden border border-[#E5E7EB] flex flex-col cursor-pointer group"
          >
            <div class="relative aspect-[16/10] overflow-hidden bg-slate-900">
              <img
                src="${d.image}"
                alt="${esc(d.name)}"
                loading="lazy"
                onerror="this.onerror=null;this.src='${d.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'"
                class="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
              />
              <span class="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B1B22]/75 backdrop-blur-sm text-white text-xs font-bold tabular-nums">
                <span class="text-[#F4C466]">★</span> ${stats.avgRating}
              </span>
            </div>

            <div class="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span class="text-[#0E7C6B]">${esc(d.category)}</span>
                  <span class="text-[#6B7280] font-normal truncate max-w-[155px]">${esc(d.openHoursShort.split('(')[0].trim())}</span>
                </div>
                <h2 class="mt-1.5 font-display text-lg font-bold text-[#212529] group-hover:text-[#0E7C6B] transition-colors leading-snug">
                  ${esc(d.name)}
                </h2>
                <p class="mt-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed line-clamp-2">${esc(d.tagline)}</p>
              </div>

              <div class="mt-4 pt-3.5 border-t border-[#F3F4F6] flex items-center justify-between gap-2">
                <div>
                  <span class="font-display text-sm font-bold text-[#16262E]">${esc(d.priceLabel)}</span>
                </div>
                <div class="flex items-center gap-3">
                  <a
                    href="${d.mapsUrl}"
                    target="_blank"
                    rel="noopener noreferrer"
                    onclick="event.stopPropagation()"
                    aria-label="Buka Google Maps ${esc(d.name)}"
                    class="text-xs font-medium text-[#6B7280] hover:text-[#16262E] inline-flex items-center gap-1"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                    Peta
                  </a>
                  <span class="font-display text-xs font-bold text-[#0E7C6B]">Detail →</span>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    window.TeritipApp.initScrollReveal();
  }

  function setKeyword(val) {
    filterState.keyword = val;
    applyListingFilters();
  }
  function setCategory(cat) {
    filterState.category = cat;
    window.TeritipApp.renderRoute('destinasi', null, { preserveScroll: true });
  }
  function setMaxPrice(val) {
    filterState.maxPrice = val;
    applyListingFilters();
  }
  function setSort(val) {
    filterState.sortBy = val;
    applyListingFilters();
  }
  function toggleFacility(fac) {
    if (filterState.facilities.has(fac)) filterState.facilities.delete(fac);
    else filterState.facilities.add(fac);
    window.TeritipApp.renderRoute('destinasi', null, { preserveScroll: true });
  }
  function resetFilters() {
    filterState.keyword = '';
    filterState.category = 'Semua';
    filterState.maxPrice = 'all';
    filterState.facilities.clear();
    filterState.sortBy = 'rating';
    window.TeritipApp.renderRoute('destinasi', null, { preserveScroll: true });
    window.TeritipApp.showToast('Filter destinasi diatur ulang.', 'info');
  }

  /* =========================================================================
     3. HALAMAN DETAIL DESTINASI (#destinasi/<slug> — FULL-WIDTH BALANCED LAYOUT)
     ========================================================================= */
  function selectGallery(idx, slug) {
    detailGalleryIdx = idx;
    renderDetail(slug, { keepScroll: true });
  }

  function openDestLightbox(slug, startIndex) {
    const dest = findBySlug(slug);
    if (!dest) return;
    const items = (dest.gallery || []).map((g) => ({
      url: g.url,
      fallback: dest.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG,
      title: dest.name,
      caption: g.caption,
    }));
    window.TeritipApp.openLightbox(items, startIndex);
  }

  function renderDetailHTML(slug) {
    const dest = findBySlug(slug);
    if (lastDetailSlug !== dest.slug) {
      lastDetailSlug = dest.slug;
      detailGalleryIdx = 0;
    }

    const esc = window.TeritipApp.escapeHTML;
    const rupiah = window.TeritipApp.formatRupiah;
    const stats = window.TeritipReviews.computeDestinationStats(dest);
    const activePhoto = (dest.gallery && dest.gallery[detailGalleryIdx]) || { url: dest.image, caption: dest.name };
    const related = getDestinations()
      .filter((d) => d.id !== dest.id)
      .slice(0, 3);

    return `
      <div class="page-fade-in bg-[#F7F9F9]">
        <!-- 1. Hero Destinasi (Bersih tanpa teks thumbnail & tanpa tombol sumber) -->
        <section class="relative min-h-[64vh] lg:min-h-[74vh] flex items-end overflow-hidden bg-[#0B1B22]">
          <img
            src="${dest.image}"
            alt="${esc(dest.name)}"
            onerror="this.onerror=null;this.src='${dest.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'"
            class="absolute inset-0 w-full h-full object-cover scale-[1.03]"
          />
          <div class="absolute inset-0 bg-gradient-to-b from-[#0B1B22]/65 via-[#0B1B22]/35 to-[#0B1B22]/90"></div>

          <div class="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 sm:pb-24">
            <nav aria-label="Breadcrumb" class="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-teal-200/90">
              <button type="button" onclick="TeritipNav.navigate('#beranda')" class="hover:text-white transition-colors">Beranda</button>
              <span aria-hidden="true">/</span>
              <button type="button" onclick="TeritipNav.navigate('#destinasi')" class="hover:text-white transition-colors">Destinasi</button>
              <span aria-hidden="true">/</span>
              <span class="text-white font-bold">${esc(dest.name)}</span>
            </nav>

            <div class="flex flex-wrap items-center gap-2.5 mb-3">
              <span class="px-3 py-1 rounded-md bg-[#0E7C6B] text-white font-display text-xs font-semibold">${esc(dest.category)}</span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-semibold">
                <span class="text-[#F4C466]">★</span> ${stats.avgRating} (${stats.total} ulasan)
              </span>
            </div>

            <h1 class="font-display text-3xl sm:text-5xl font-extrabold text-white max-w-4xl leading-[1.1] drop-shadow">
              ${esc(dest.name)}
            </h1>
            <p class="mt-3 max-w-2xl text-sm sm:text-base text-white/90 leading-relaxed">
              ${esc(dest.tagline)}
            </p>

            <div class="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="${dest.mapsUrl}"
                target="_blank"
                rel="noopener noreferrer"
                class="px-5 py-3 rounded-lg bg-white hover:bg-[#F7F9F9] text-[#16262E] font-display font-bold text-xs sm:text-sm transition-colors inline-flex items-center gap-2 shadow-lg"
              >
                <svg class="w-4 h-4 text-[#0E7C6B]" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                <span>Buka Rute Google Maps</span>
              </a>
              <button
                type="button"
                onclick="TeritipApp.openVideoModal('${dest.youtubeId}', '${esc(dest.name)}', '${dest.youtubeUrl}', '${dest.localVideo || ''}')"
                class="px-5 py-3 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-display font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2"
              >
                <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.344-5.891a1.5 1.5 0 000-2.538L6.3 2.84z"/></svg>
                <span>Tonton Video</span>
              </button>
            </div>
          </div>
          ${window.TeritipApp.waveDividerSVG('#F7F9F9', true)}
        </section>

        <!-- 2. Overlapping Quick-Info Bar -->
        <div class="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 sm:-mt-12">
          <div class="bg-white rounded-xl border border-[#E5ECEB] shadow-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            <div class="p-4 sm:p-5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#0E7C6B]">Jam Operasional</span>
              <p class="mt-1 text-xs sm:text-sm font-extrabold text-[#16262E]">${esc(dest.openHoursShort)}</p>
            </div>
            <div class="p-4 sm:p-5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#0E7C6B]">Tarif Masuk</span>
              <p class="mt-1 text-xs sm:text-sm font-extrabold text-[#16262E]">${esc(dest.priceLabel)} <span class="text-xs font-medium text-slate-400">${esc(dest.priceSub)}</span></p>
            </div>
            <div class="p-4 sm:p-5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#0E7C6B]">Lokasi</span>
              <p class="mt-1 text-xs sm:text-sm font-extrabold text-[#16262E] line-clamp-2">${esc(dest.locationArea)}</p>
            </div>
            <div class="p-4 sm:p-5">
              <span class="text-[10px] font-bold uppercase tracking-wider text-[#0E7C6B]">Kepuasan &amp; Kebersihan</span>
              <p class="mt-1 text-xs sm:text-sm font-extrabold text-[#16262E]">★ ${stats.avgRating} · Bersih ${stats.avgCleanliness}/5</p>
            </div>
          </div>
        </div>

        <!-- 3. BAND ATAS (SEIMBANG 7/5): TENTANG + GALERI DI KIRI | RESERVASI DI KANAN -->
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div class="lg:col-span-7 space-y-8">
              <!-- Deskripsi & Daya Tarik -->
              <article class="bg-white rounded-lg border border-[#E5E7EB] p-6 sm:p-8">
                <span class="eyebrow">Tentang Destinasi</span>
                <h2 class="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#16262E]">Mengenal ${esc(dest.name)}</h2>
                <p class="mt-4 text-[15px] sm:text-base text-[#374151] leading-[1.75]">${esc(dest.description)}</p>
                <div class="mt-5 p-4 rounded-lg bg-[#F7F9F9] border-l-4 border-[#0E7C6B] text-sm text-[#374151] leading-relaxed">
                  ${esc(dest.storyHighlight)}
                </div>
                ${
                  dest.extraDocUrl
                    ? `<div class="mt-5">
                         <a href="${dest.extraDocUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16262E] hover:bg-[#0E7C6B] text-white font-display text-xs font-semibold transition-colors">
                           <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                           <span>${esc(dest.extraDocLabel)} ↗</span>
                         </a>
                       </div>`
                    : ''
                }
              </article>

              <!-- Galeri Foto Interaktif -->
              <section class="bg-white rounded-lg border border-[#E5E7EB] p-6 sm:p-8">
                <div class="flex items-center justify-between gap-2 mb-4">
                  <h2 class="font-display text-xl sm:text-2xl font-bold text-[#16262E]">Galeri Foto</h2>
                  <button
                    type="button"
                    onclick="TeritipDestinations.openDestLightbox('${dest.slug}', ${detailGalleryIdx})"
                    class="px-3.5 py-2 rounded-lg bg-[#F3F4F6] hover:bg-[#E5E7EB] font-display text-xs font-semibold text-[#16262E] transition-colors"
                  >
                    Lihat Layar Penuh
                  </button>
                </div>

                <div
                  onclick="TeritipDestinations.openDestLightbox('${dest.slug}', ${detailGalleryIdx})"
                  class="relative h-72 sm:h-[360px] rounded-xl overflow-hidden bg-slate-900 cursor-zoom-in group"
                >
                  <img
                    src="${activePhoto.url}"
                    alt="${esc(activePhoto.caption)}"
                    onerror="this.onerror=null;this.src='${dest.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'"
                    class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div class="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 to-transparent text-white text-xs">
                    ${esc(activePhoto.caption)}
                  </div>
                </div>

                <div class="mt-3 grid grid-cols-3 gap-3">
                  ${(dest.gallery || [])
                    .map(
                      (g, idx) => `
                      <button
                        type="button"
                        onclick="TeritipDestinations.selectGallery(${idx}, '${dest.slug}')"
                        class="relative h-20 sm:h-24 rounded-xl overflow-hidden border-2 transition-all ${
                          idx === detailGalleryIdx ? 'border-[#0E7C6B] ring-2 ring-teal-200' : 'border-transparent opacity-75 hover:opacity-100'
                        }"
                      >
                        <img
                          src="${g.url}"
                          alt="Foto ${idx + 1} ${esc(dest.name)}"
                          onerror="this.onerror=null;this.src='${dest.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'"
                          class="w-full h-full object-cover"
                        />
                      </button>
                    `
                    )
                    .join('')}
                </div>
              </section>
            </div>

            <!-- Booking Card Seimbang di Kanan -->
            <div class="lg:col-span-5">
              ${window.TeritipBooking.renderBookingCard(dest)}
            </div>
          </div>
        </div>

        <!-- 4. BAND FULL-WIDTH: AKTIVITAS, FASILITAS & INFO KUNJUNGAN (TANPA RUANG KOSONG DI KANAN!) -->
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 pb-16">
          <section class="grid grid-cols-1 lg:grid-cols-12 gap-6" data-reveal>
            <!-- Aktivitas -->
            <div class="lg:col-span-4 bg-white rounded-lg border border-[#E5E7EB] p-6 sm:p-7">
              <span class="eyebrow">Rekomendasi Kegiatan</span>
              <h2 class="mt-2 font-display text-xl font-bold text-[#16262E] mb-4">Aktivitas Wisata</h2>
              <ul class="space-y-3">
                ${dest.activities
                  .map(
                    (act) => `
                    <li class="flex items-start gap-2.5 text-sm text-[#374151]">
                      <span class="w-5 h-5 rounded-full bg-[#ECF6F4] text-[#0E7C6B] flex items-center justify-center shrink-0 mt-0.5">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                      </span>
                      <span>${esc(act)}</span>
                    </li>
                  `
                  )
                  .join('')}
              </ul>
            </div>

            <!-- Fasilitas & Waktu Terbaik -->
            <div class="lg:col-span-4 bg-white rounded-lg border border-[#E5E7EB] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <span class="eyebrow">Kenyamanan Pengunjung</span>
                <h2 class="mt-2 font-display text-xl font-bold text-[#16262E] mb-4">Fasilitas Tersedia</h2>
                <ul class="grid grid-cols-2 gap-2.5">
                  ${dest.facilities
                    .map(
                      (fac) => `
                      <li class="flex items-center gap-2 text-xs sm:text-sm text-[#374151]">
                        <span class="w-1.5 h-1.5 rounded-full bg-[#0E7C6B] shrink-0"></span>
                        <span>${esc(fac)}</span>
                      </li>
                    `
                    )
                    .join('')}
                </ul>
              </div>
              <div class="mt-6 pt-4 border-t border-[#F3F4F6] text-xs text-[#4B5563] leading-relaxed">
                <strong class="block font-display text-[#16262E] mb-1">Waktu Kunjungan Terbaik</strong>
                ${esc(dest.bestTime)}
              </div>
            </div>

            <!-- Jam, Tarif & Peta Lokasi (Clean Light Card — Tanpa Heavy Dark Slab) -->
            <div class="lg:col-span-4 bg-white rounded-xl border border-[#E5ECEB] p-6 sm:p-7 flex flex-col justify-between">
              <div class="space-y-4">
                <div>
                  <span class="text-xs font-semibold text-[#0E7C6B]">Panduan Kunjungan</span>
                  <h2 class="mt-1 font-display text-xl font-bold text-[#16262E]">Tarif, Jam &amp; Lokasi</h2>
                </div>
                <div class="space-y-2 text-xs text-[#46545D] border-t border-[#E5ECEB] pt-3.5">
                  <div class="flex justify-between gap-2"><span>Dewasa (Weekday / Weekend)</span><strong class="text-[#16262E]">${dest.priceWeekday > 0 ? rupiah(dest.priceWeekday) + ' / ' + rupiah(dest.priceWeekend) : 'Bebas Masuk'}</strong></div>
                  <div class="flex justify-between gap-2"><span>Anak-anak (3–10 thn)</span><strong class="text-[#16262E]">${dest.priceChild > 0 ? rupiah(dest.priceChild) : 'Bebas Masuk'}</strong></div>
                  <div class="flex justify-between gap-2"><span>Parkir Motor / Mobil</span><strong class="text-[#16262E]">${dest.parkingMotor > 0 ? rupiah(dest.parkingMotor) + ' / ' + rupiah(dest.parkingCar) : 'Di Lokasi'}</strong></div>
                </div>
                <div class="text-xs text-[#46545D] border-t border-[#E5ECEB] pt-3.5 space-y-1.5">
                  <p><strong class="text-[#16262E]">Hari Kerja:</strong> ${esc(dest.scheduleWeekday)}</p>
                  <p><strong class="text-[#16262E]">Akhir Pekan:</strong> ${esc(dest.scheduleWeekend)}</p>
                  <p class="pt-1 text-[#6B7B84]">${esc(dest.locationArea)} (${esc(dest.distanceCity)})</p>
                </div>
              </div>

              <div class="mt-5 pt-4 border-t border-[#E5ECEB] flex flex-col gap-2">
                <a
                  href="${dest.mapsUrl}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="w-full py-3 px-4 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  <span>Petunjuk Arah Google Maps ↗</span>
                </a>
                ${
                  dest.instagramUrl
                    ? `<a href="${dest.instagramUrl}" target="_blank" rel="noopener noreferrer" class="w-full py-2.5 px-4 rounded-lg bg-[#F1F5F5] hover:bg-[#ECF6F4] text-[#16262E] font-display text-xs font-semibold text-center transition-colors">Instagram ${esc(dest.instagramUrl.replace('https://www.instagram.com/', '@'))} ↗</a>`
                    : ''
                }
              </div>
            </div>
          </section>

          <!-- 5. Rating & Ulasan Pengunjung (FULL WIDTH!) -->
          ${window.TeritipReviews.renderDestinationReviewsSection(dest)}

          <!-- 6. Rekomendasi Destinasi Lainnya (FULL WIDTH!) -->
          <section class="pt-8 border-t border-[#E5E7EB]" data-reveal>
            <div class="flex items-end justify-between gap-4 mb-6">
              <div>
                <span class="eyebrow">Eksplorasi Sekitar</span>
                <h2 class="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#16262E]">Destinasi Teritip Lainnya</h2>
              </div>
              <button type="button" onclick="TeritipNav.navigate('#destinasi')" class="font-display text-xs font-bold text-[#0E7C6B] hover:underline">
                Lihat Semua →
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              ${related
                .map((rd) => {
                  const rStats = window.TeritipReviews.computeDestinationStats(rd);
                  return `
                    <article onclick="TeritipNav.navigate('#destinasi/${rd.slug}')" class="editorial-card-lift bg-white rounded-lg border border-[#E5E7EB] overflow-hidden cursor-pointer group flex flex-col">
                      <div class="relative aspect-[16/10] overflow-hidden bg-slate-900">
                        <img src="${rd.image}" alt="${esc(rd.name)}" loading="lazy" onerror="this.onerror=null;this.src='${rd.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
                        <span class="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-[#0B1B22]/75 text-white text-[11px] font-bold"><span class="text-[#F4C466]">★</span> ${rStats.avgRating}</span>
                      </div>
                      <div class="p-4 flex-1">
                        <span class="text-[11px] font-semibold text-[#0E7C6B]">${esc(rd.category)}</span>
                        <h3 class="mt-1 font-display text-base font-bold text-[#212529] group-hover:text-[#0E7C6B] transition-colors">${esc(rd.name)}</h3>
                        <p class="mt-1.5 text-xs text-[#4B5563] line-clamp-2">${esc(rd.tagline)}</p>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderDetail(slug, options = {}) {
    const main = document.getElementById('app-main');
    if (!main) return;
    main.innerHTML = renderDetailHTML(slug);
    const dest = findBySlug(slug);
    window.TeritipBooking.recalculate(dest.id);
    if (!options.keepScroll) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    window.TeritipApp.initScrollReveal();
  }

  return {
    shiftCarousel,
    goToCarousel,
    renderCarouselCards,
    bindHomeCarouselInteractions,
    renderListingPage,
    applyListingFilters,
    setKeyword,
    setCategory,
    setMaxPrice,
    setSort,
    toggleFacility,
    resetFilters,
    selectGallery,
    openDestLightbox,
    renderDetailHTML,
    renderDetail,
  };
})();
