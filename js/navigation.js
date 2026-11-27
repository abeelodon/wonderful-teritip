/**
 * Wonderful Teritip — Hash Router, Navbar Adaptive Behavior, Accessible Dropdowns & Mobile Drawer
 */
window.TeritipNav = (function () {
  'use strict';

  const state = {
    page: 'beranda',
    param: null,
    openDropdown: null,
    drawerOpen: false,
  };

  function parseHash() {
    const raw = (window.location.hash || '#beranda').replace(/^#\/?/, '').trim();
    if (!raw) return { page: 'beranda', param: null };
    const parts = raw.split('/').filter(Boolean);
    const first = (parts[0] || 'beranda').toLowerCase();
    const second = parts[1] ? decodeURIComponent(parts[1]) : null;

    if (['beranda', 'profil', 'destinasi', 'pustaka', 'kesan', 'tiket'].includes(first)) {
      return { page: first, param: second };
    }
    return { page: 'beranda', param: null };
  }

  function navigate(hashPath, options = {}) {
    const normalized = hashPath.startsWith('#') ? hashPath : '#' + hashPath;
    closeAllDropdowns();
    closeMobileDrawer();

    if (window.location.hash === normalized) {
      handleRouteChange(options);
    } else {
      window.location.hash = normalized;
    }
  }

  function handleRouteChange(options = {}) {
    const { page, param } = parseHash();
    const prevPage = state.page;
    state.page = page;
    state.param = param;

    if (window.TeritipApp && typeof window.TeritipApp.renderRoute === 'function') {
      window.TeritipApp.renderRoute(page, param, { prevPage, ...options });
    }

    updateActiveNav();
    updateNavbarTheme();

    // Smooth scroll to section anchor on Profil if specified
    if (page === 'profil' && param) {
      requestAnimationFrame(() => {
        const target = document.getElementById('profil-' + param);
        if (target) {
          const y = target.getBoundingClientRect().top + window.scrollY - 92;
          window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
          return;
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    } else if (!options.preserveScroll) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function updateActiveNav() {
    document.querySelectorAll('[data-nav-page]').forEach((el) => {
      const isActive = el.dataset.navPage === state.page;
      el.classList.toggle('is-active', isActive);
      if (el.tagName === 'A' || el.tagName === 'BUTTON') {
        if (isActive) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
      }
    });
  }

  function hasHeroBanner() {
    return ['beranda', 'profil', 'destinasi', 'pustaka', 'kesan'].includes(state.page);
  }

  function updateNavbarTheme() {
    const navbar = document.getElementById('site-navbar');
    if (!navbar) return;

    const transparent = hasHeroBanner() && window.scrollY < 56;
    navbar.classList.toggle('is-transparent', transparent);
    navbar.classList.toggle('is-solid', !transparent);

    const brandTitle = document.getElementById('nav-brand-title');
    const brandSub = document.getElementById('nav-brand-sub');
    const ticketBtn = document.getElementById('nav-ticket-btn');
    const mobileBtn = document.getElementById('mobile-menu-trigger');

    if (brandTitle) {
      brandTitle.className = transparent
        ? 'block font-display text-[15px] sm:text-base font-extrabold tracking-[-0.01em] uppercase text-white leading-tight'
        : 'block font-display text-[15px] sm:text-base font-extrabold tracking-[-0.01em] uppercase text-[#16262E] leading-tight';
    }
    if (brandSub) {
      brandSub.className = transparent
        ? 'block text-[11px] font-medium text-white/85 leading-tight mt-0.5'
        : 'block text-[11px] font-medium text-[#6B7B84] leading-tight mt-0.5';
    }
    if (ticketBtn) {
      ticketBtn.className = transparent
        ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md transition-all'
        : 'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0E7C6B] hover:bg-[#0A6254] text-white border border-transparent transition-all';
    }
    if (mobileBtn) {
      mobileBtn.className = transparent
        ? 'lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md transition-all'
        : 'lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#F1F5F5] hover:bg-[#E5ECEB] text-[#16262E] border border-[#E5ECEB] transition-all';
    }

    // Back-to-top visibility
    const btt = document.getElementById('back-to-top');
    if (btt) {
      btt.classList.toggle('is-visible', window.scrollY > 420);
    }
  }

  /* =========================================================================
     DROPDOWN MANAGEMENT (MOUSE, CLICK, KEYBOARD, ESCAPE, OUTSIDE-CLICK)
     ========================================================================= */
  function openDropdown(id) {
    if (state.openDropdown && state.openDropdown !== id) {
      closeDropdown(state.openDropdown);
    }
    const wrapper = document.querySelector(`[data-dropdown="${id}"]`);
    if (!wrapper) return;
    const trigger = wrapper.querySelector('[data-dropdown-trigger]');
    const panel = wrapper.querySelector('.nav-dropdown-menu');
    const chevron = wrapper.querySelector('.dd-chevron');
    if (panel) panel.classList.add('is-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    if (chevron) chevron.style.transform = 'rotate(180deg)';
    state.openDropdown = id;
  }

  function closeDropdown(id) {
    const wrapper = document.querySelector(`[data-dropdown="${id}"]`);
    if (!wrapper) return;
    const trigger = wrapper.querySelector('[data-dropdown-trigger]');
    const panel = wrapper.querySelector('.nav-dropdown-menu');
    const chevron = wrapper.querySelector('.dd-chevron');
    if (panel) panel.classList.remove('is-open');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (chevron) chevron.style.transform = '';
    if (state.openDropdown === id) state.openDropdown = null;
  }

  function closeAllDropdowns() {
    document.querySelectorAll('[data-dropdown]').forEach((w) => {
      closeDropdown(w.dataset.dropdown);
    });
    state.openDropdown = null;
  }

  function toggleDropdown(id) {
    if (state.openDropdown === id) closeDropdown(id);
    else openDropdown(id);
  }

  /* =========================================================================
     MOBILE DRAWER & ACCORDIONS
     ========================================================================= */
  function openMobileDrawer() {
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    if (!backdrop) return;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    state.drawerOpen = true;
    const closeBtn = document.getElementById('mobile-drawer-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeMobileDrawer() {
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    state.drawerOpen = false;
  }

  function toggleMobileAccordion(id) {
    const content = document.getElementById('mob-acc-' + id);
    const btn = document.querySelector(`[data-mob-acc="${id}"]`);
    if (!content || !btn) return;
    const isHidden = content.classList.contains('hidden');
    content.classList.toggle('hidden', !isHidden);
    btn.setAttribute('aria-expanded', String(isHidden));
    const icon = btn.querySelector('.acc-chevron');
    if (icon) icon.style.transform = isHidden ? 'rotate(180deg)' : '';
  }

  function bindEvents() {
    window.addEventListener('hashchange', () => handleRouteChange());
    window.addEventListener('scroll', updateNavbarTheme, { passive: true });

    // Desktop dropdown hover + click + keyboard
    document.querySelectorAll('[data-dropdown]').forEach((wrapper) => {
      const id = wrapper.dataset.dropdown;
      const trigger = wrapper.querySelector('[data-dropdown-trigger]');
      const panel = wrapper.querySelector('.nav-dropdown-menu');
      let hoverTimer = null;
      let openedByHoverAt = 0;

      wrapper.addEventListener('mouseenter', () => {
        clearTimeout(hoverTimer);
        if (window.innerWidth >= 1024) {
          if (state.openDropdown !== id) openedByHoverAt = Date.now();
          openDropdown(id);
        }
      });
      wrapper.addEventListener('mouseleave', () => {
        hoverTimer = setTimeout(() => closeDropdown(id), 140);
      });

      if (trigger) {
        trigger.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          // If mouseenter just opened this menu moments before click, keep it open
          if (state.openDropdown === id && Date.now() - openedByHoverAt < 450) {
            openDropdown(id);
            return;
          }
          toggleDropdown(id);
        });
        trigger.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDropdown(id);
            const firstItem = panel && panel.querySelector('a, button');
            if (firstItem) firstItem.focus();
          } else if (e.key === 'Escape') {
            closeDropdown(id);
            trigger.focus();
          }
        });
      }

      if (panel) {
        panel.addEventListener('keydown', (e) => {
          const items = Array.from(panel.querySelectorAll('a, button'));
          const idx = items.indexOf(document.activeElement);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            items[(idx + 1) % items.length]?.focus();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            items[(idx - 1 + items.length) % items.length]?.focus();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            closeDropdown(id);
            trigger?.focus();
          }
        });
      }
    });

    // Outside click closes dropdown
    document.addEventListener('click', (e) => {
      if (state.openDropdown && !e.target.closest('[data-dropdown]')) {
        closeAllDropdowns();
      }
    });

    // Escape closes dropdown & mobile drawer
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.openDropdown) closeAllDropdowns();
        if (state.drawerOpen) closeMobileDrawer();
      }
    });

    // Mobile drawer backdrop click
    const backdrop = document.getElementById('mobile-drawer-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeMobileDrawer();
      });
    }
  }

  return {
    state,
    parseHash,
    navigate,
    handleRouteChange,
    updateActiveNav,
    updateNavbarTheme,
    openDropdown,
    closeAllDropdowns,
    openMobileDrawer,
    closeMobileDrawer,
    toggleMobileAccordion,
    bindEvents,
  };
})();
