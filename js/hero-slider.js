/**
 * Wonderful Teritip — Cinematic Fullscreen Video Hero Slider (Punjulharjo VR-Like Panning Edition)
 *
 * Fitur:
 * - Bersih tanpa tombol CTA yang menutupi video (hanya WONDERFUL TERITIP + subjudul + navigasi slide bawah)
 * - Mouse-move panoramic panning (`translate3d` + `scale(1.13)` dengan lerp halus) sehingga
 *   video terasa lebih luas & hidup seperti jendela VR saat kursor digerakkan ke kiri/kanan/atas/bawah
 * - Rotating 3-slot bottom bar (slide aktif selalu tampil tebal di tengah di bawah panah putih)
 * - Lazy active-only MP4 loading + 3-layer SVG ocean wave divider
 */
window.TeritipHero = (function () {
  'use strict';

  const AUTO_INTERVAL_MS = 13000;
  let activeIndex = 0;
  let timerId = null;
  let touchStartX = 0;
  let mounted = false;

  // Smooth VR-like panoramic mouse pan state
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let rafId = null;

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pauseAllVideos() {
    document.querySelectorAll('.hero-video-el').forEach((vid) => {
      try {
        vid.pause();
      } catch (e) {}
    });
  }

  function activateSlideVideo(idx) {
    pauseAllVideos();
    const slides = window.TERITIP_DATA.HERO_SLIDES;
    const slide = slides[idx];
    if (!mounted || !slide || prefersReducedMotion()) return;

    const vid = document.getElementById(`hero-video-${idx}`);
    if (!vid || !slide.localVideo) return;

    if (!vid.dataset.loaded) {
      vid.src = slide.localVideo;
      vid.dataset.loaded = '1';
      vid.load();
    }

    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;

    const p = vid.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (mounted && activeIndex === idx) {
          vid.classList.add('is-playing');
        }
      }).catch(() => {
        vid.classList.remove('is-playing');
      });
    } else {
      vid.classList.add('is-playing');
    }
  }

  function renderRotatingTabs() {
    const container = document.getElementById('hero-rotating-tabs');
    if (!container) return;
    const slides = window.TERITIP_DATA.HERO_SLIDES;
    const n = slides.length;
    const prevIdx = (activeIndex - 1 + n) % n;
    const nextIdx = (activeIndex + 1) % n;
    const esc = window.TeritipApp.escapeHTML;

    // Exact Punjulharjo pattern: [prev (muted)] | [ACTIVE (bold white center under pointer)] | [next (muted)]
    container.innerHTML = `
      <button
        type="button"
        onclick="TeritipHero.goTo(${prevIdx})"
        class="flex-1 text-center pt-3 font-display text-xs sm:text-sm font-medium text-white/65 hover:text-white/95 transition-colors"
      >
        ${esc(slides[prevIdx].label)}
      </button>
      <button
        type="button"
        aria-current="true"
        onclick="TeritipHero.goTo(${activeIndex})"
        class="flex-1 text-center pt-3 font-display text-sm sm:text-base font-bold text-white transition-all"
      >
        ${esc(slides[activeIndex].label)}
      </button>
      <button
        type="button"
        onclick="TeritipHero.goTo(${nextIdx})"
        class="flex-1 text-center pt-3 font-display text-xs sm:text-sm font-medium text-white/65 hover:text-white/95 transition-colors"
      >
        ${esc(slides[nextIdx].label)}
      </button>
    `;
  }

  function updateUI() {
    const slides = window.TERITIP_DATA.HERO_SLIDES;
    const current = slides[activeIndex];
    if (!current) return;

    document.querySelectorAll('.hero-slide-layer').forEach((layer, i) => {
      layer.classList.toggle('is-active', i === activeIndex);
    });

    const subEl = document.getElementById('hero-slide-subtitle');
    if (subEl) subEl.textContent = current.subtitle;

    renderRotatingTabs();
    activateSlideVideo(activeIndex);
  }

  function startAutoSlide() {
    stopAutoSlide();
    if (prefersReducedMotion()) return;
    timerId = setInterval(() => {
      if (!mounted) return;
      goTo((activeIndex + 1) % window.TERITIP_DATA.HERO_SLIDES.length);
    }, AUTO_INTERVAL_MS);
  }

  function stopAutoSlide() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function goTo(index) {
    const total = window.TERITIP_DATA.HERO_SLIDES.length;
    activeIndex = ((index % total) + total) % total;
    updateUI();
    startAutoSlide();
  }

  function next() {
    goTo(activeIndex + 1);
  }

  function prev() {
    goTo(activeIndex - 1);
  }

  /* =========================================================================
     VR-LIKE PANORAMIC MOUSE PANNING LOOP (SMOOTH LERP)
     ========================================================================= */
  function startPanLoop() {
    stopPanLoop();
    if (prefersReducedMotion()) return;

    const stage = document.getElementById('hero-pan-stage');
    if (!stage) return;

    function loop() {
      if (!mounted) return;
      // Smooth exponential damping
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      stage.style.transform = `translate3d(${currentX.toFixed(2)}%, ${currentY.toFixed(2)}%, 0) scale(1.13)`;
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
  }

  function stopPanLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function renderHTML() {
    const slides = window.TERITIP_DATA.HERO_SLIDES;
    const esc = window.TeritipApp.escapeHTML;
    const fallback = window.TERITIP_DATA.FALLBACK_IMG;

    const layersHtml = slides
      .map(
        (s, idx) => `
        <div class="hero-slide-layer ${idx === activeIndex ? 'is-active' : ''}" data-hero-layer="${idx}">
          <img
            src="${s.poster}"
            alt="${esc(s.label)} — Kelurahan Teritip"
            onerror="this.onerror=null;this.src='${fallback}'"
            class="hero-poster-img"
          />
          <video
            id="hero-video-${idx}"
            class="hero-video-el"
            muted
            loop
            playsinline
            preload="none"
            poster="${s.poster}"
            aria-hidden="true"
            tabindex="-1"
          ></video>
        </div>
      `
      )
      .join('');

    const current = slides[activeIndex];

    return `
      <section id="hero-cinematic" class="hero-cinematic flex flex-col justify-between" aria-label="Sorotan Video Wonderful Teritip">
        <!-- Panoramic Mouse-Reactive Stage (113% scale for VR-like wider panning) -->
        <div id="hero-pan-stage" class="hero-pan-stage">
          ${layersHtml}
        </div>

        <div class="hero-scrim-top"></div>
        <div class="hero-scrim-main"></div>

        <!-- Konten Tengah Hero (Bersih & Sinematik persis referensi Punjulharjo, tanpa tombol CTA) -->
        <div class="relative z-20 flex-1 flex items-center justify-center px-4 sm:px-6 pt-24 pb-4 pointer-events-none">
          <div class="max-w-3xl mx-auto text-center">
            <h1 id="hero-slide-title" class="font-hero-display text-4xl sm:text-6xl lg:text-[66px] font-extrabold uppercase tracking-[-0.025em] text-white drop-shadow-md leading-[1.06]">
              WONDERFUL<br/>TERITIP
            </h1>

            <p id="hero-slide-subtitle" class="mt-4 max-w-xl mx-auto text-sm sm:text-[16px] text-white/90 leading-relaxed font-normal drop-shadow-sm">
              ${esc(current.subtitle)}
            </p>
          </div>
        </div>

        <!-- Bar Kontrol Slide Bawah (Exact Punjulharjo: garis halus + segitiga putih di tengah + label aktif di tengah) -->
        <div class="relative z-20 max-w-xl w-full mx-auto px-4 sm:px-6 pb-20 sm:pb-24 md:pb-32">
          <div class="flex items-center justify-between gap-4">
            <button
              type="button"
              onclick="TeritipHero.prev()"
              aria-label="Slide video sebelumnya"
              class="w-9 h-9 rounded-full hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/></svg>
            </button>

            <div class="flex-1 relative">
              <!-- Centered downward white triangle pointer directly above active middle label -->
              <div class="flex justify-center mb-1" aria-hidden="true">
                <span class="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[6px] border-t-white"></span>
              </div>
              <div class="hero-theme-hairline"></div>
              <div id="hero-rotating-tabs" class="flex items-baseline justify-between gap-2"></div>
            </div>

            <button
              type="button"
              onclick="TeritipHero.next()"
              aria-label="Slide video berikutnya"
              class="w-9 h-9 rounded-full hover:bg-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>
            </button>
          </div>
        </div>

        <!-- 3-Layer Ocean Wave Divider ala Punjulharjo -->
        ${window.TeritipApp.waveDividerSVG('#FFFFFF')}
      </section>
    `;
  }

  function mount() {
    mounted = true;
    targetX = 0;
    targetY = 0;
    currentX = 0;
    currentY = 0;

    const heroEl = document.getElementById('hero-cinematic');
    if (heroEl) {
      // Mouse-move VR-like panoramic panning
      heroEl.addEventListener(
        'mousemove',
        (e) => {
          if (prefersReducedMotion()) return;
          const rect = heroEl.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 .. +0.5
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          // Pan opposite to mouse so looking right reveals more of the right panorama
          targetX = -nx * 10.5; // ±5.25%
          targetY = -ny * 5.8;  // ±2.9%
        },
        { passive: true }
      );

      heroEl.addEventListener(
        'mouseleave',
        () => {
          targetX = 0;
          targetY = 0;
        },
        { passive: true }
      );

      // Mobile touch swipe
      heroEl.addEventListener(
        'touchstart',
        (e) => {
          touchStartX = e.changedTouches[0].screenX;
        },
        { passive: true }
      );
      heroEl.addEventListener(
        'touchend',
        (e) => {
          const diff = e.changedTouches[0].screenX - touchStartX;
          if (Math.abs(diff) > 48) {
            if (diff < 0) next();
            else prev();
          }
        },
        { passive: true }
      );
    }

    updateUI();
    startAutoSlide();
    startPanLoop();
  }

  function unmount() {
    mounted = false;
    stopAutoSlide();
    stopPanLoop();
    pauseAllVideos();
  }

  return {
    renderHTML,
    mount,
    unmount,
    goTo,
    next,
    prev,
  };
})();
