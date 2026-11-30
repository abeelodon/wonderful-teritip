/**
 * Wonderful Teritip — Synchronized Review & Natural Visitor Stories Engine
 * Ulasan kiriman pengunjung disimpan di server; ulasan contoh tetap di data.js.
 */
window.TeritipReviews = (function () {
  'use strict';

  const formState = {
    detailRating: 5,
    detailCleanliness: 5,
    detailFilter: 'all',
    detailSort: 'newest',
    kesanDestFilter: 'all',
    kesanRatingFilter: 'all',
    kesanSort: 'newest',
    kesanRating: 5,
    kesanCleanliness: 5,
  };

  let serverLoaded = false;

  function getDestinations() {
    return window.TeritipApp.state.destinations;
  }

  async function loadFromServer(options = {}) {
    if (serverLoaded && !options.force) return true;

    try {
      const data = await window.TeritipAPI.get('/reviews');
      const list = Array.isArray(data.reviews) ? data.reviews : [];
      const grouped = new Map();
      list.forEach((review) => {
        if (!grouped.has(review.destinationId)) grouped.set(review.destinationId, []);
        grouped.get(review.destinationId).push(review);
      });

      getDestinations().forEach((dest) => {
        const samples = (dest.reviews || []).filter((review) => review.isSample);
        dest.reviews = [...(grouped.get(dest.id) || []), ...samples];
      });

      serverLoaded = true;
      return true;
    } catch (err) {
      console.warn('[reviews] Gagal memuat ulasan dari server:', err);
      serverLoaded = false;
      return false;
    }
  }

  function getAllReviewsFlat() {
    const flat = [];
    getDestinations().forEach((d) => {
      (d.reviews || []).forEach((rev, idx) => {
        flat.push({
          ...rev,
          destinationId: d.id,
          destinationSlug: d.slug,
          destinationName: d.name,
          destinationCategory: d.category,
          destinationImage: d.image,
          destinationFallback: d.fallbackImage,
          _order: idx,
        });
      });
    });
    return flat;
  }

  function computeDestinationStats(dest) {
    const list = dest.reviews || [];
    if (list.length === 0) {
      return {
        avgRating: dest.baseRating || 0,
        avgCleanliness: dest.baseRating || 0,
        total: 0,
        distribution: [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, pct: 0 })),
      };
    }
    const sumR = list.reduce((a, r) => a + Number(r.rating || 5), 0);
    const sumC = list.reduce((a, r) => a + Number(r.cleanliness || r.rating || 5), 0);
    const distribution = [5, 4, 3, 2, 1].map((star) => {
      const count = list.filter((r) => Number(r.rating) === star).length;
      return { star, count, pct: Math.round((count / list.length) * 100) };
    });
    return {
      avgRating: Number((sumR / list.length).toFixed(1)),
      avgCleanliness: Number((sumC / list.length).toFixed(1)),
      total: list.length,
      distribution,
    };
  }

  function computeGlobalStats() {
    const all = getAllReviewsFlat();
    if (all.length === 0) {
      return {
        avgRating: 0,
        avgCleanliness: 0,
        total: 0,
        distribution: [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, pct: 0 })),
      };
    }
    const sumR = all.reduce((a, r) => a + Number(r.rating || 5), 0);
    const sumC = all.reduce((a, r) => a + Number(r.cleanliness || r.rating || 5), 0);
    const distribution = [5, 4, 3, 2, 1].map((star) => {
      const count = all.filter((r) => Number(r.rating) === star).length;
      return { star, count, pct: Math.round((count / all.length) * 100) };
    });
    return {
      avgRating: Number((sumR / all.length).toFixed(1)),
      avgCleanliness: Number((sumC / all.length).toFixed(1)),
      total: all.length,
      distribution,
    };
  }

  async function addReview({ destinationId, author, visitType, rating, cleanliness, comment, suggestion }) {
    const dest = getDestinations().find((d) => d.id === destinationId);
    if (!dest) return null;

    const result = await window.TeritipAPI.post('/reviews', {
      destinationId,
      author: author.trim(),
      visitType: visitType || 'Keluarga',
      rating: Number(rating) || 5,
      cleanliness: Number(cleanliness) || 5,
      comment: comment.trim(),
      suggestion: (suggestion || '').trim(),
    });

    const entry = result.review;
    dest.reviews.unshift(entry);
    return entry;
  }

  function getInitials(name) {
    const parts = String(name || 'PG').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function getAvatarPalette(name) {
    const colors = [
      'bg-[#EEF2F6] text-[#16262E]',
      'bg-[#ECF6F4] text-[#0E7C6B]',
      'bg-[#F3F4F6] text-[#374151]',
      'bg-[#F5F2EB] text-[#7C5318]',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  }

  function renderStarPicker(prefix, currentVal, colorClass) {
    return [1, 2, 3, 4, 5]
      .map(
        (n) => `
        <button
          type="button"
          onclick="TeritipReviews.setPickerValue('${prefix}', ${n})"
          class="star-btn p-0.5 rounded focus-visible:outline-teal-600 ${n <= currentVal ? colorClass : 'text-slate-200'}"
          aria-label="Pilih nilai ${n} dari 5"
        >
          <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
          </svg>
        </button>
      `
      )
      .join('');
  }

  function setPickerValue(prefix, val) {
    if (prefix === 'detail-rating') formState.detailRating = val;
    else if (prefix === 'detail-clean') formState.detailCleanliness = val;
    else if (prefix === 'kesan-rating') formState.kesanRating = val;
    else if (prefix === 'kesan-clean') formState.kesanCleanliness = val;

    const wrap = document.getElementById(`picker-${prefix}`);
    const label = document.getElementById(`picker-label-${prefix}`);
    const isClean = prefix.endsWith('clean');
    const activeCls = isClean ? 'text-[#0E7C6B]' : 'text-[#D98A1C]';
    if (wrap) wrap.innerHTML = renderStarPicker(prefix, val, activeCls);
    if (label) label.textContent = `${val} / 5`;
  }

  function filterAndSortReviews(list, ratingFilter, sortBy) {
    let filtered = list.filter((r) => {
      const rate = Number(r.rating);
      if (ratingFilter === '5') return rate === 5;
      if (ratingFilter === '4') return rate === 4;
      if (ratingFilter === '3down') return rate <= 3;
      return true;
    });

    if (sortBy === 'highest') {
      filtered = filtered.slice().sort((a, b) => Number(b.rating) - Number(a.rating));
    } else if (sortBy === 'lowest') {
      filtered = filtered.slice().sort((a, b) => Number(a.rating) - Number(b.rating));
    } else {
      filtered = filtered.slice().sort((a, b) => (b.createdTs || 0) - (a.createdTs || 0));
    }
    return filtered;
  }

  /* =========================================================================
     1. ULASAN TERINTEGRASI DI DETAIL DESTINASI (FULL-WIDTH 12-COL)
     ========================================================================= */
  function renderDestinationReviewsSection(dest) {
    const esc = window.TeritipApp.escapeHTML;
    const stars = window.TeritipApp.renderStarsSVG;
    const stats = computeDestinationStats(dest);
    const filtered = filterAndSortReviews(dest.reviews || [], formState.detailFilter, formState.detailSort);

    const distRows = stats.distribution
      .map(
        (row) => `
        <div class="flex items-center gap-3 text-xs">
          <span class="w-8 font-bold text-slate-700">${row.star}★</span>
          <div class="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div class="h-full rounded-full bg-[#0E7C6B] transition-all duration-500" style="width:${row.pct}%"></div>
          </div>
          <span class="w-8 text-right text-slate-500 font-semibold">${row.count}</span>
        </div>
      `
      )
      .join('');

    const cardsHtml =
      filtered.length === 0
        ? `<div class="p-8 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB] text-center">
             <p class="text-sm font-bold text-slate-800">Belum ada ulasan pada filter ini.</p>
           </div>`
        : filtered
            .map(
              (rev) => `
              <article class="p-5 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB]">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full ${getAvatarPalette(rev.author)} flex items-center justify-center text-xs font-extrabold shrink-0" aria-hidden="true">
                      ${esc(getInitials(rev.author))}
                    </div>
                    <div>
                      <p class="text-sm font-bold text-slate-900">${esc(rev.author)}</p>
                      <p class="text-[11px] text-slate-500">${esc(rev.visitType)} · ${esc(rev.date)}</p>
                    </div>
                  </div>
                  <div class="text-right">
                    <div>${stars(rev.rating, 'w-3.5 h-3.5', 'text-[#D98A1C]')}</div>
                    <p class="text-[10px] font-semibold text-[#0E7C6B] mt-0.5">Kebersihan ${rev.cleanliness || rev.rating}/5</p>
                  </div>
                </div>

                <p class="mt-3 text-sm text-slate-700 leading-relaxed">“${esc(rev.comment)}”</p>

                ${
                  rev.suggestion
                    ? `<p class="mt-3 pt-2.5 border-t border-[#E5ECEB]/70 text-xs text-slate-600"><strong class="text-[#16262E]">Saran:</strong> ${esc(rev.suggestion)}</p>`
                    : ''
                }
              </article>
            `
            )
            .join('');

    return `
      <section id="detail-reviews-section" class="bg-white rounded-lg border border-[#E5E7EB] p-6 sm:p-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#F3F4F6]">
          <div>
            <span class="eyebrow">Cerita Wisatawan</span>
            <h2 class="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#16262E]">Rating &amp; Ulasan Pengunjung</h2>
          </div>
          <button type="button" onclick="TeritipNav.navigate('#kesan')" class="font-display text-xs font-bold text-[#0E7C6B] hover:underline self-start sm:self-auto">
            Lihat Semua Cerita di Halaman Kesan →
          </button>
        </div>

        <div class="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <!-- Kiri (5 col): Ringkasan + Form -->
          <div class="lg:col-span-5 space-y-6">
            <div class="p-5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB]">
              <div class="grid grid-cols-2 gap-4 pb-4 border-b border-[#E5E7EB]">
                <div>
                  <span class="text-xs font-semibold text-[#6B7280]">Kepuasan</span>
                  <div class="mt-1 flex items-baseline gap-1">
                    <span class="font-display text-3xl font-extrabold text-[#16262E] tabular-nums">${stats.avgRating}</span>
                    <span class="text-xs text-[#9CA3AF]">/ 5.0</span>
                  </div>
                  <div class="mt-1">${stars(stats.avgRating, 'w-3.5 h-3.5', 'text-[#D98A1C]')}</div>
                </div>
                <div>
                  <span class="text-xs font-semibold text-[#6B7280]">Kebersihan</span>
                  <div class="mt-1 flex items-baseline gap-1">
                    <span class="font-display text-3xl font-extrabold text-[#0E7C6B] tabular-nums">${stats.avgCleanliness}</span>
                    <span class="text-xs text-[#9CA3AF]">/ 5.0</span>
                  </div>
                  <div class="mt-1">${stars(stats.avgCleanliness, 'w-3.5 h-3.5', 'text-[#0E7C6B]')}</div>
                </div>
              </div>
              <div class="mt-4 space-y-1.5">${distRows}</div>
            </div>

            <form onsubmit="TeritipReviews.handleDetailSubmit(event, '${dest.id}')" class="p-5 rounded-lg border border-[#E5E7EB] bg-white space-y-4">
              <h3 class="font-display text-sm font-bold text-[#16262E]">Bagikan Ulasan Anda</h3>

              <div class="space-y-3 p-3.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB]">
                <div class="flex items-center justify-between gap-2">
                  <label class="text-xs font-semibold text-[#4B5563]">Kepuasan</label>
                  <div class="flex items-center gap-1.5">
                    <div id="picker-detail-rating" class="flex items-center">${renderStarPicker('detail-rating', formState.detailRating, 'text-[#D98A1C]')}</div>
                    <span id="picker-label-detail-rating" class="text-xs font-bold text-[#212529] w-9 text-right">${formState.detailRating} / 5</span>
                  </div>
                </div>
                <div class="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E7EB]">
                  <label class="text-xs font-semibold text-[#4B5563]">Kebersihan</label>
                  <div class="flex items-center gap-1.5">
                    <div id="picker-detail-clean" class="flex items-center">${renderStarPicker('detail-clean', formState.detailCleanliness, 'text-[#0E7C6B]')}</div>
                    <span id="picker-label-detail-clean" class="text-xs font-bold text-[#212529] w-9 text-right">${formState.detailCleanliness} / 5</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input id="det-rev-author" type="text" required maxlength="32" placeholder="Nama Panggilan *" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />
                <select id="det-rev-type" aria-label="Tipe kunjungan" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none">
                  <option value="Keluarga">Keluarga</option>
                  <option value="Teman">Teman</option>
                  <option value="Solo">Solo</option>
                  <option value="Rombongan">Rombongan</option>
                </select>
              </div>

              <textarea id="det-rev-comment" required rows="3" maxlength="320" placeholder="Ceritakan pengalaman Anda di sini..." class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none resize-none"></textarea>
              <input id="det-rev-suggestion" type="text" maxlength="200" placeholder="Masukan / saran untuk pengelola (opsional)" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />

              <button type="submit" class="w-full py-3 px-5 rounded-lg bg-[#16262E] hover:bg-[#0E7C6B] text-white font-display text-xs sm:text-sm font-semibold transition-colors">
                Kirim Ulasan
              </button>
            </form>
          </div>

          <!-- Kanan (7 col): Daftar Ulasan -->
          <div class="lg:col-span-7">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div class="flex flex-wrap gap-1.5">
                ${[
                  ['all', 'Semua'],
                  ['5', '5 ★'],
                  ['4', '4 ★'],
                  ['3down', '≤ 3 ★'],
                ]
                  .map(
                    ([val, label]) => `
                    <button
                      type="button"
                      onclick="TeritipReviews.setDetailFilter('${val}', '${dest.slug}')"
                      class="px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                        formState.detailFilter === val
                          ? 'bg-[#16262E] text-white border-[#16262E]'
                          : 'bg-white text-slate-600 border-[#E5ECEB] hover:border-slate-400'
                      }"
                    >${label}</button>
                  `
                  )
                  .join('')}
              </div>

              <select
                aria-label="Urutkan ulasan"
                onchange="TeritipReviews.setDetailSort(this.value, '${dest.slug}')"
                class="px-3 py-1.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="newest" ${formState.detailSort === 'newest' ? 'selected' : ''}>Terbaru</option>
                <option value="highest" ${formState.detailSort === 'highest' ? 'selected' : ''}>Rating Tertinggi</option>
                <option value="lowest" ${formState.detailSort === 'lowest' ? 'selected' : ''}>Rating Terendah</option>
              </select>
            </div>

            <div class="space-y-4">${cardsHtml}</div>
          </div>
        </div>
      </section>
    `;
  }

  function setDetailFilter(val, slug) {
    formState.detailFilter = val;
    window.TeritipDestinations.renderDetail(slug, { keepScroll: true });
  }

  function setDetailSort(val, slug) {
    formState.detailSort = val;
    window.TeritipDestinations.renderDetail(slug, { keepScroll: true });
  }

  async function handleDetailSubmit(event, destId) {
    event.preventDefault();
    const author = document.getElementById('det-rev-author')?.value || '';
    const visitType = document.getElementById('det-rev-type')?.value || 'Keluarga';
    const comment = document.getElementById('det-rev-comment')?.value || '';
    const suggestion = document.getElementById('det-rev-suggestion')?.value || '';

    if (!author.trim() || !comment.trim()) {
      window.TeritipApp.showToast('Mohon lengkapi nama panggilan dan isi pengalaman Anda.', 'error');
      return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      await addReview({
        destinationId: destId,
        author,
        visitType,
        rating: formState.detailRating,
        cleanliness: formState.detailCleanliness,
        comment,
        suggestion,
      });

      formState.detailRating = 5;
      formState.detailCleanliness = 5;
      const dest = getDestinations().find((d) => d.id === destId);
      if (dest) window.TeritipDestinations.renderDetail(dest.slug, { keepScroll: true });
      window.TeritipApp.showToast('Terima kasih! Ulasan Anda sudah tersimpan dan tampil di halaman Kesan.');
    } catch (err) {
      window.TeritipApp.showToast(
        window.TeritipAPI.firstErrorMessage(err, 'Gagal menyimpan ulasan.'),
        'error'
      );
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  /* =========================================================================
     2. HALAMAN KESAN (#kesan — HANGAT, HIDUP, PHOTO-BACKED STORIES)
     ========================================================================= */
  function renderKesanPage() {
    const esc = window.TeritipApp.escapeHTML;
    const stars = window.TeritipApp.renderStarsSVG;
    const globalStats = computeGlobalStats();
    const destinations = getDestinations();

    let allReviews = getAllReviewsFlat();
    if (formState.kesanDestFilter !== 'all') {
      allReviews = allReviews.filter((r) => r.destinationId === formState.kesanDestFilter);
    }
    allReviews = filterAndSortReviews(allReviews, formState.kesanRatingFilter, formState.kesanSort);

    const distBars = globalStats.distribution
      .map(
        (row) => `
        <div class="flex items-center gap-2.5 text-xs">
          <span class="w-7 font-bold text-slate-600">${row.star}★</span>
          <div class="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div class="h-full rounded-full bg-[#0E7C6B] transition-all duration-700" style="width:${row.pct}%"></div>
          </div>
          <span class="w-9 text-right text-slate-500 font-semibold">${row.count}</span>
        </div>
      `
      )
      .join('');

    const cardsHtml =
      allReviews.length === 0
        ? `<div class="col-span-full bg-white rounded-lg border border-[#E5E7EB] p-14 text-center">
             <p class="font-display text-lg font-bold text-[#16262E]">Belum Ada Cerita pada Filter Ini</p>
             <button type="button" onclick="TeritipReviews.resetKesanFilters()" class="mt-4 px-5 py-2.5 rounded-lg bg-[#16262E] text-white font-display text-xs font-semibold hover:bg-[#0E7C6B] transition-colors">
               Tampilkan Semua Cerita
             </button>
           </div>`
        : allReviews
            .map(
              (rev, idx) => `
              <article
                data-reveal
                style="--reveal-delay:${(idx % 3) * 55}ms"
                class="editorial-card-lift bg-white rounded-lg border border-[#E5E7EB] p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <!-- Header Penulis + Rating (Bersih & Natural ala Portal Ulasan Nyata) -->
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-10 h-10 rounded-full ${getAvatarPalette(rev.author)} font-display flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">
                        ${esc(getInitials(rev.author))}
                      </div>
                      <div class="min-w-0">
                        <p class="font-display text-sm font-bold text-[#212529] truncate">${esc(rev.author)}</p>
                        <p class="text-[11px] text-[#6B7280]">${esc(rev.visitType)} · ${esc(rev.date)}</p>
                      </div>
                    </div>
                    <div class="text-right shrink-0">
                      <div class="flex items-center justify-end gap-1">
                        ${stars(rev.rating, 'w-3.5 h-3.5', 'text-[#D98A1C]')}
                        <span class="font-display text-xs font-bold text-[#212529] tabular-nums">${rev.rating}.0</span>
                      </div>
                      <p class="text-[11px] text-[#0E7C6B] font-medium mt-0.5">Kebersihan ${rev.cleanliness || rev.rating}/5</p>
                    </div>
                  </div>

                  <!-- Isi Cerita Natural -->
                  <p class="mt-4 text-sm text-[#374151] leading-[1.7]">${esc(rev.comment)}</p>

                  ${
                    rev.suggestion
                      ? `<p class="mt-3.5 pt-3 border-t border-[#F3F4F6] text-xs text-[#4B5563] leading-relaxed">
                           <span class="font-semibold text-[#16262E]">Saran:</span> ${esc(rev.suggestion)}
                         </p>`
                      : ''
                  }
                </div>

                <!-- Tautan Destinasi Ringkas dengan Thumbnail Kecil -->
                <button
                  type="button"
                  onclick="TeritipNav.navigate('#destinasi/${rev.destinationSlug}')"
                  class="pt-3.5 border-t border-[#F3F4F6] flex items-center gap-3 text-left group w-full"
                >
                  <img
                    src="${rev.destinationImage}"
                    alt="${esc(rev.destinationName)}"
                    loading="lazy"
                    onerror="this.onerror=null;this.src='${rev.destinationFallback || window.TERITIP_DATA.FALLBACK_IMG}'"
                    class="w-10 h-10 rounded-md object-cover shrink-0 bg-slate-200"
                  />
                  <div class="min-w-0 flex-1">
                    <span class="block text-[11px] text-[#6B7280]">Destinasi dikunjungi</span>
                    <span class="block font-display text-xs font-bold text-[#16262E] group-hover:text-[#0E7C6B] truncate">${esc(rev.destinationName)}</span>
                  </div>
                  <span class="text-xs font-semibold text-[#9CA3AF] group-hover:text-[#0E7C6B] shrink-0">→</span>
                </button>
              </article>
            `
            )
            .join('');

    return `
      <div class="page-fade-in bg-[#F7F9F9]">
        <!-- Hero Kesan Pengunjung -->
        <section class="relative min-h-[56vh] flex items-center justify-center overflow-hidden bg-[#0B1B22]">
          <img
            src="assets/images/sunset-pantai-teritip.jpg"
            alt="Suasana hangat senja di pesisir Kelurahan Teritip"
            class="absolute inset-0 w-full h-full object-cover scale-[1.03]"
          />
          <div class="absolute inset-0 bg-gradient-to-b from-[#0B1B22]/65 via-[#16262E]/55 to-[#0B1B22]/90"></div>
          <div class="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-28 pb-24">
            <h1 class="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-tight drop-shadow-md">
              Cerita &amp; Kesan Pengunjung
            </h1>
            <p class="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-white/90 leading-relaxed">
              Setiap kunjungan di pesisir Teritip menyimpan pengalaman berbeda. Simak ulasan wisatawan lain atau bagikan cerita perjalanan Anda.
            </p>
            <div class="mt-7">
              <button
                type="button"
                onclick="document.getElementById('kesan-form-section')?.scrollIntoView({behavior:'smooth'})"
                class="px-7 py-3 rounded-lg bg-white hover:bg-[#F7F9F9] text-[#16262E] font-display font-bold text-sm shadow-lg transition-colors"
              >
                Tulis Pengalaman Anda
              </button>
            </div>
          </div>
          ${window.TeritipApp.waveDividerSVG('#F7F9F9', true)}
        </section>

        <!-- Ringkasan Statistik Menyatu & Seimbang -->
        <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 pb-16">
          <div class="bg-white rounded-lg shadow-md border border-[#E5E7EB] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-3 text-center lg:text-left lg:border-r lg:border-[#F3F4F6] lg:pr-6">
              <span class="text-xs font-semibold text-[#6B7280]">Kepuasan Pengunjung</span>
              <div class="mt-1 flex items-baseline justify-center lg:justify-start gap-1.5">
                <span class="font-display text-4xl font-extrabold text-[#16262E] tabular-nums">${globalStats.avgRating}</span>
                <span class="text-sm font-medium text-[#9CA3AF]">/ 5.0</span>
              </div>
              <div class="mt-2 flex justify-center lg:justify-start">${stars(globalStats.avgRating, 'w-4 h-4', 'text-[#D98A1C]')}</div>
            </div>

            <div class="lg:col-span-3 text-center lg:text-left lg:border-r lg:border-[#F3F4F6] lg:pr-6">
              <span class="text-xs font-semibold text-[#6B7280]">Indeks Kebersihan</span>
              <div class="mt-1 flex items-baseline justify-center lg:justify-start gap-1.5">
                <span class="font-display text-4xl font-extrabold text-[#0E7C6B] tabular-nums">${globalStats.avgCleanliness}</span>
                <span class="text-sm font-medium text-[#9CA3AF]">/ 5.0</span>
              </div>
              <div class="mt-2 flex justify-center lg:justify-start">${stars(globalStats.avgCleanliness, 'w-4 h-4', 'text-[#0E7C6B]')}</div>
            </div>

            <div class="lg:col-span-4 space-y-1.5">
              ${distBars}
            </div>

            <div class="lg:col-span-2 text-center lg:border-l lg:border-[#F3F4F6] lg:pl-6">
              <p class="font-display text-4xl font-extrabold text-[#16262E] tabular-nums">${globalStats.total}</p>
              <p class="mt-1 text-xs font-semibold text-[#6B7280]">Ulasan Terhimpun</p>
            </div>
          </div>

          <!-- Filter Bar Minimalis -->
          <div class="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-2">
              <select
                id="kesan-dest-filter"
                aria-label="Filter destinasi"
                onchange="TeritipReviews.setKesanDestFilter(this.value)"
                class="px-3.5 py-2 rounded-lg bg-white border border-[#E5E7EB] text-xs font-semibold text-[#212529] outline-none focus:border-[#0E7C6B]"
              >
                <option value="all" ${formState.kesanDestFilter === 'all' ? 'selected' : ''}>Semua Destinasi (${destinations.length})</option>
                ${destinations
                  .map(
                    (d) => `<option value="${d.id}" ${formState.kesanDestFilter === d.id ? 'selected' : ''}>${esc(d.name)} (${d.reviews.length})</option>`
                  )
                  .join('')}
              </select>

              ${[
                ['all', 'Semua Rating'],
                ['5', '5 ★'],
                ['4', '4 ★'],
                ['3down', '≤ 3 ★'],
              ]
                .map(
                  ([val, label]) => `
                  <button
                    type="button"
                    onclick="TeritipReviews.setKesanRatingFilter('${val}')"
                    class="px-3.5 py-2 rounded-lg font-display text-xs font-semibold border transition-colors ${
                      formState.kesanRatingFilter === val
                        ? 'bg-[#16262E] text-white border-[#16262E]'
                        : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#16262E]'
                    }"
                  >${label}</button>
                `
                )
                .join('')}
            </div>

            <div class="flex items-center gap-3">
              <span class="text-xs text-[#6B7280] font-medium">${allReviews.length} ulasan</span>
              <select
                aria-label="Urutkan cerita"
                onchange="TeritipReviews.setKesanSort(this.value)"
                class="px-3.5 py-2 rounded-lg bg-white border border-[#E5E7EB] text-xs font-semibold text-[#374151] outline-none"
              >
                <option value="newest" ${formState.kesanSort === 'newest' ? 'selected' : ''}>Terbaru</option>
                <option value="highest" ${formState.kesanSort === 'highest' ? 'selected' : ''}>Rating Tertinggi</option>
                <option value="lowest" ${formState.kesanSort === 'lowest' ? 'selected' : ''}>Rating Terendah</option>
              </select>
            </div>
          </div>

          <!-- Grid Kartu Cerita Pengunjung -->
          <div class="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${cardsHtml}
          </div>
        </section>

        <!-- Form Bagikan Cerita (Airy Sunlit Coastal Surface — Tanpa Dark Slab AI) -->
        <section id="kesan-form-section" class="py-16 sm:py-20 bg-[#ECF6F4] border-t border-[#D8EAE5]">
          <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div class="lg:col-span-5 space-y-4" data-reveal="left">
              <span class="text-xs font-semibold text-[#0E7C6B]">Suara Wisatawan</span>
              <h2 class="font-display text-3xl sm:text-4xl font-bold text-[#16262E] leading-tight">
                Pernah Berkunjung ke Teritip?
              </h2>
              <p class="text-sm sm:text-base text-[#46545D] leading-relaxed">
                Cerita singkat dan saran Anda membantu wisatawan lain merencanakan perjalanan sekaligus menjadi masukan berharga bagi pengembangan pariwisata Kelurahan Teritip.
              </p>
              <p class="text-xs text-[#6B7B84] pt-2">
                Ulasan tersimpan di server Wonderful Teritip dan langsung tampil pada halaman detail destinasi terkait.
              </p>
            </div>

            <div class="lg:col-span-7" data-reveal="right">
              <form onsubmit="TeritipReviews.handleKesanSubmit(event)" class="bg-white rounded-2xl border border-[#D8EAE5] p-6 sm:p-8 shadow-sm space-y-5">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label for="kesan-dest-select" class="block text-xs font-semibold text-[#16262E] mb-1.5">Destinasi yang Dikunjungi *</label>
                    <select id="kesan-dest-select" required class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm font-medium focus:bg-white focus:border-[#0E7C6B] outline-none">
                      ${destinations.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label for="kesan-visit-type" class="block text-xs font-semibold text-[#16262E] mb-1.5">Berkunjung Bersama</label>
                    <select id="kesan-visit-type" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm font-medium focus:bg-white focus:border-[#0E7C6B] outline-none">
                      <option value="Keluarga">Keluarga</option>
                      <option value="Teman">Teman</option>
                      <option value="Solo">Sendiri (Solo)</option>
                      <option value="Rombongan">Rombongan</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label for="kesan-author" class="block text-xs font-semibold text-[#16262E] mb-1.5">Nama Panggilan *</label>
                  <input id="kesan-author" type="text" required maxlength="36" placeholder="Mis. Nadya K. atau Raka S." class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB]">
                  <div>
                    <span class="block text-xs font-semibold text-[#46545D] mb-1.5">Kepuasan</span>
                    <div class="flex items-center gap-1">
                      <div id="picker-kesan-rating" class="flex items-center">${renderStarPicker('kesan-rating', formState.kesanRating, 'text-[#D98A1C]')}</div>
                      <span id="picker-label-kesan-rating" class="text-xs font-bold text-[#16262E] ml-1">${formState.kesanRating} / 5</span>
                    </div>
                  </div>
                  <div>
                    <span class="block text-xs font-semibold text-[#46545D] mb-1.5">Kebersihan</span>
                    <div class="flex items-center gap-1">
                      <div id="picker-kesan-clean" class="flex items-center">${renderStarPicker('kesan-clean', formState.kesanCleanliness, 'text-[#0E7C6B]')}</div>
                      <span id="picker-label-kesan-clean" class="text-xs font-bold text-[#16262E] ml-1">${formState.kesanCleanliness} / 5</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label for="kesan-comment" class="block text-xs font-semibold text-[#16262E] mb-1.5">Cerita &amp; Pengalaman Anda *</label>
                  <textarea id="kesan-comment" required rows="3" maxlength="360" placeholder="Apa momen paling berkesan selama berada di destinasi ini?" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none resize-none"></textarea>
                </div>

                <div>
                  <label for="kesan-suggestion" class="block text-xs font-semibold text-[#16262E] mb-1.5">Masukan &amp; Saran (Opsional)</label>
                  <input id="kesan-suggestion" type="text" maxlength="220" placeholder="Saran untuk pengelola wisata..." class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />
                </div>

                <button type="submit" class="w-full py-3.5 px-6 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display font-bold text-sm transition-colors">
                  Bagikan Cerita Sekarang
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function setKesanDestFilter(val) {
    formState.kesanDestFilter = val;
    window.TeritipApp.renderRoute('kesan', null, { preserveScroll: true });
  }
  function setKesanRatingFilter(val) {
    formState.kesanRatingFilter = val;
    window.TeritipApp.renderRoute('kesan', null, { preserveScroll: true });
  }
  function setKesanSort(val) {
    formState.kesanSort = val;
    window.TeritipApp.renderRoute('kesan', null, { preserveScroll: true });
  }
  function resetKesanFilters() {
    formState.kesanDestFilter = 'all';
    formState.kesanRatingFilter = 'all';
    formState.kesanSort = 'newest';
    window.TeritipApp.renderRoute('kesan', null, { preserveScroll: true });
  }

  async function handleKesanSubmit(event) {
    event.preventDefault();
    const destinationId = document.getElementById('kesan-dest-select')?.value;
    const visitType = document.getElementById('kesan-visit-type')?.value || 'Keluarga';
    const author = document.getElementById('kesan-author')?.value || '';
    const comment = document.getElementById('kesan-comment')?.value || '';
    const suggestion = document.getElementById('kesan-suggestion')?.value || '';

    if (!author.trim() || !comment.trim()) {
      window.TeritipApp.showToast('Mohon lengkapi nama panggilan dan cerita pengalaman Anda.', 'error');
      return;
    }

    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      await addReview({
        destinationId,
        author,
        visitType,
        rating: formState.kesanRating,
        cleanliness: formState.kesanCleanliness,
        comment,
        suggestion,
      });

      formState.kesanRating = 5;
      formState.kesanCleanliness = 5;
      window.TeritipApp.renderRoute('kesan', null, { preserveScroll: false });
      window.TeritipApp.showToast('Cerita Anda berhasil dipublikasikan dan tampil di halaman destinasi terkait!');
    } catch (err) {
      window.TeritipApp.showToast(
        window.TeritipAPI.firstErrorMessage(err, 'Gagal mengirim cerita.'),
        'error'
      );
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  return {
    loadFromServer,
    computeDestinationStats,
    computeGlobalStats,
    setPickerValue,
    renderDestinationReviewsSection,
    setDetailFilter,
    setDetailSort,
    handleDetailSubmit,
    renderKesanPage,
    setKesanDestFilter,
    setKesanRatingFilter,
    setKesanSort,
    resetKesanFilters,
    handleKesanSubmit,
  };
})();
