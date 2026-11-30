/* Wonderful Teritip — Dashboard Admin (vanilla JS) */
(function () {
  'use strict';

  const DESTINATIONS = [
    { id: 'pantai-tanjung-bayur', name: 'Pantai Tanjung Bayur' },
    { id: 'pantai-mangrove-pendopo', name: 'Pantai Mangrove Pendopo' },
    { id: 'pasar-tumpah-pringgondani', name: 'Pasar Tumpah Pringgondani' },
    { id: 'kolam-renang-teritip', name: 'Kolam Renang Teritip' },
    { id: 'pemancingan-pondok-nipah', name: 'Pemancingan Pondok Nipah' },
    { id: 'penangkaran-buaya-teritip', name: 'Penangkaran Buaya Teritip' },
    { id: 'pantai-madani-teritip', name: 'Pantai Madani Teritip' },
    { id: 'tambak-soka-teritip', name: 'Tambak Soka Teritip' },
    { id: 'sentra-industri-kecil-teritip', name: 'Sentra Industri Kecil Teritip' },
  ];

  const state = {
    admin: null,
    tab: 'ringkasan',
    recentBookings: [],
    bookings: { page: 1, status: 'all', search: '', items: [], total: 0, pages: 1 },
    reviews: { page: 1, status: 'all', destinationId: 'all', items: [], total: 0, pages: 1 },
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case '&':
          return '&amp;';
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '"':
          return '&quot;';
        default:
          return '&#39;';
      }
    });
  }

  function rupiah(value) {
    return 'Rp ' + Number(value || 0).toLocaleString('id-ID');
  }

  function stars(rating) {
    const n = Math.max(0, Math.min(5, Number(rating) || 0));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  function $(id) {
    return document.getElementById(id);
  }

  async function api(path, options = {}) {
    const method = options.method || 'GET';
    const body = options.body;
    const response = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (err) {
        data = null;
      }
    }

    if (!response.ok) {
      if (response.status === 401 && path !== '/admin/login') {
        showLogin();
      }
      const error = new Error(
        (data && data.error && data.error.message) || `Permintaan gagal (${response.status})`
      );
      error.status = response.status;
      throw error;
    }

    return data;
  }

  let toastTimer = null;
  function toast(message, type = 'success') {
    const el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.style.background = type === 'error' ? '#be123c' : type === 'info' ? '#16262e' : '#0e7c6b';
    el.style.color = '#ffffff';
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3800);
  }

  function showLogin() {
    state.admin = null;
    $('dashboard-view').classList.add('hidden');
    $('login-view').classList.remove('hidden');
    const error = $('login-error');
    if (error) error.classList.add('hidden');
    const password = $('login-password');
    if (password) password.value = '';
  }

  function showDashboard() {
    $('login-view').classList.add('hidden');
    $('dashboard-view').classList.remove('hidden');
    const name = $('admin-username');
    if (name) name.textContent = state.admin ? state.admin.username : '';
  }

  function activateTab(tab) {
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tab);
    });
    ['ringkasan', 'booking', 'ulasan'].forEach((name) => {
      const section = $(`tab-${name}`);
      if (section) section.classList.toggle('hidden', name !== tab);
    });
  }

  async function switchTab(tab) {
    state.tab = tab;
    activateTab(tab);
    if (tab === 'ringkasan') await loadStats();
    if (tab === 'booking') await loadBookings(state.bookings.page || 1);
    if (tab === 'ulasan') await loadReviews(state.reviews.page || 1);
  }

  async function refreshAll() {
    if (state.tab === 'booking') {
      await loadBookings(state.bookings.page || 1);
      await loadStats();
      return;
    }
    if (state.tab === 'ulasan') {
      await loadReviews(state.reviews.page || 1);
      await loadStats();
      return;
    }
    await loadStats();
  }

  function statCard(label, value, accent) {
    return `
      <div class="admin-stat-card">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">${esc(label)}</p>
        <p class="mt-2 font-display text-2xl font-extrabold tabular-nums ${accent || 'text-[#16262E]'}">${esc(value)}</p>
      </div>
    `;
  }

  async function loadStats() {
    try {
      const data = await api('/admin/stats');
      const s = data.stats;
      state.recentBookings = s.recentBookings || [];

      const cards = $('stats-cards');
      if (cards) {
        cards.innerHTML = [
          statCard('Total Booking', String(s.totalBookings)),
          statCard('Booking Aktif', String(s.activeBookings), 'text-[#0E7C6B]'),
          statCard('Dibatalkan', String(s.cancelledBookings), 'text-rose-700'),
          statCard('Ulasan Pengguna', String(s.totalReviews)),
          statCard('Rata-rata Rating', `${Number(s.avgRating || 0).toFixed(1)} / 5`, 'text-[#D98A1C]'),
        ].join('');
      }

      const recent = $('recent-bookings');
      if (recent) recent.innerHTML = state.recentBookings.length
        ? bookingTable(state.recentBookings, true)
        : emptyState('Belum ada booking', 'Reservasi yang dibuat pengunjung akan muncul di sini.');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function bookingTable(items, compact) {
    const rows = items
      .map((item) => {
        const badge =
          item.status === 'Terkonfirmasi'
            ? '<span class="admin-badge is-active"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>Terkonfirmasi</span>'
            : '<span class="admin-badge is-cancelled"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>Dibatalkan</span>';

        return `
          <tr>
            <td class="font-mono font-extrabold text-[#16262E] whitespace-nowrap">${esc(item.code)}</td>
            <td>
              <p class="font-semibold text-[#16262E]">${esc(item.visitorName)}</p>
              <p class="text-[11px] text-slate-400">${esc(item.phone)}</p>
            </td>
            <td>${esc(item.destinationName)}<p class="text-[11px] text-slate-400">${esc(item.category)}</p></td>
            <td class="whitespace-nowrap">${esc(item.date)}<p class="text-[11px] text-slate-400">${esc(item.session)}</p></td>
            <td class="font-semibold whitespace-nowrap">${rupiah(item.total)}</td>
            <td>${badge}</td>
            <td class="text-right whitespace-nowrap">
              <button type="button" onclick="AdminApp.openBookingModal('${esc(item.code)}')"
                class="px-3 py-1.5 rounded-lg border border-[#DDE7E5] text-[11px] font-bold text-[#0E7C6B] hover:bg-[#F1F7F5] transition-colors">
                Detail
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    return `
      <div class="bg-white rounded-xl border border-[#DDE7E5] shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Pengunjung</th>
                <th>Destinasi</th>
                <th>Kunjungan</th>
                <th>Total</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        ${compact ? `<div class="px-4 py-3 border-t border-[#EEF3F2] text-[11px] text-slate-400">Menampilkan ${items.length} booking terbaru.</div>` : ''}
      </div>
    `;
  }

  function emptyState(title, description) {
    return `
      <div class="bg-white rounded-xl border border-dashed border-[#DDE7E5] p-10 text-center">
        <p class="font-display text-base font-bold text-[#16262E]">${esc(title)}</p>
        <p class="mt-1.5 text-sm text-slate-500">${esc(description)}</p>
      </div>
    `;
  }

  async function loadBookings(page) {
    const search = $('booking-search') ? $('booking-search').value.trim() : '';
    const status = $('booking-status') ? $('booking-status').value : 'all';
    state.bookings.search = search;
    state.bookings.status = status;

    try {
      const params = new URLSearchParams({ page: String(page || 1), limit: '10', status });
      if (search) params.set('search', search);
      const data = await api(`/admin/bookings?${params.toString()}`);
      state.bookings.items = data.items;
      state.bookings.page = data.page;
      state.bookings.total = data.total;
      state.bookings.pages = data.pages;

      const wrap = $('bookings-table');
      if (wrap) {
        wrap.innerHTML = data.items.length
          ? bookingTable(data.items, false)
          : emptyState('Tidak ada booking', 'Tidak ada data yang cocok dengan filter saat ini.');
      }
      renderPagination('bookings-pagination', data, 'AdminApp.loadBookings');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function renderPagination(elementId, data, handlerName) {
    const el = $(elementId);
    if (!el) return;
    const from = data.total === 0 ? 0 : (data.page - 1) * data.limit + 1;
    const to = Math.min(data.total, data.page * data.limit);

    el.innerHTML = `
      <p class="text-xs text-slate-500">Menampilkan ${from}–${to} dari ${data.total} data</p>
      <div class="flex items-center gap-2">
        <button type="button" ${data.page <= 1 ? 'disabled' : ''} onclick="${handlerName}(${data.page - 1})"
          class="px-3 py-2 rounded-lg border border-[#DDE7E5] bg-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#0E7C6B] transition-colors">
          Sebelumnya
        </button>
        <span class="text-xs font-semibold text-slate-600">${data.page} / ${data.pages}</span>
        <button type="button" ${data.page >= data.pages ? 'disabled' : ''} onclick="${handlerName}(${data.page + 1})"
          class="px-3 py-2 rounded-lg border border-[#DDE7E5] bg-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#0E7C6B] transition-colors">
          Berikutnya
        </button>
      </div>
    `;
  }

  async function openBookingModal(code) {
    let item = state.bookings.items.find((row) => row.code === code);
    if (!item) item = state.recentBookings.find((row) => row.code === code);

    try {
      if (!item) {
        const data = await api(`/admin/bookings?search=${encodeURIComponent(code)}&limit=10`);
        item = data.items.find((row) => row.code === code);
      }
    } catch (err) {
      toast(err.message, 'error');
      return;
    }

    if (!item) {
      toast('Booking tidak ditemukan.', 'error');
      return;
    }

    const isActive = item.status === 'Terkonfirmasi';
    $('modal-booking-code').textContent = item.code;
    $('modal-booking-body').innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        ${
          isActive
            ? '<span class="admin-badge is-active">Terkonfirmasi</span>'
            : '<span class="admin-badge is-cancelled">Dibatalkan</span>'
        }
        <span class="text-xs text-slate-500">Dibuat ${esc(item.createdAt)}</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div class="p-3 rounded-lg bg-[#F7F9F9] border border-[#EDF2F2]">
          <p class="text-[11px] text-slate-400">Pengunjung</p>
          <p class="font-bold">${esc(item.visitorName)}</p>
          <p class="text-xs text-slate-500 mt-0.5">${esc(item.phone)}</p>
          <p class="text-xs text-slate-500">${esc(item.email || 'Email tidak diisi')}</p>
        </div>
        <div class="p-3 rounded-lg bg-[#F7F9F9] border border-[#EDF2F2]">
          <p class="text-[11px] text-slate-400">Destinasi</p>
          <p class="font-bold">${esc(item.destinationName)}</p>
          <p class="text-xs text-slate-500 mt-0.5">${esc(item.category)}</p>
        </div>
        <div class="p-3 rounded-lg bg-[#F7F9F9] border border-[#EDF2F2]">
          <p class="text-[11px] text-slate-400">Jadwal Kunjungan</p>
          <p class="font-bold">${esc(item.date)}</p>
          <p class="text-xs text-slate-500 mt-0.5">${esc(item.session)}</p>
        </div>
        <div class="p-3 rounded-lg bg-[#F7F9F9] border border-[#EDF2F2]">
          <p class="text-[11px] text-slate-400">Jumlah Pengunjung</p>
          <p class="font-bold">${esc(item.adults)} dewasa${item.children > 0 ? `, ${esc(item.children)} anak` : ''}</p>
          <p class="text-xs text-slate-500 mt-0.5">${rupiah(item.total)}</p>
        </div>
      </div>

      ${
        item.addons && item.addons.length
          ? `<div class="p-3 rounded-lg bg-[#ECF6F4] border border-[#D4E8E3]">
               <p class="text-[11px] font-bold uppercase tracking-wider text-[#0E7C6B]">Layanan Tambahan</p>
               <ul class="mt-1.5 space-y-1 text-xs text-slate-600">
                 ${item.addons.map((addon) => `<li>• ${esc(addon)}</li>`).join('')}
               </ul>
             </div>`
          : ''
      }

      ${
        item.cancelledAt
          ? `<p class="text-xs text-rose-700">Dibatalkan pada ${esc(item.cancelledAt)}</p>`
          : ''
      }

      <div class="pt-3 border-t border-[#EEF3F2] space-y-2">
        <label for="modal-admin-note" class="block text-xs font-bold text-slate-700">Catatan Admin (opsional)</label>
        <textarea id="modal-admin-note" rows="2" maxlength="300" placeholder="Alasan pembatalan atau catatan internal..."
          class="w-full px-3 py-2 rounded-lg bg-[#F7F9F9] border border-[#E5ECEB] text-sm focus:bg-white focus:border-[#0E7C6B] outline-none resize-none">${esc(item.adminNote || '')}</textarea>
        <div class="flex flex-wrap gap-2 justify-end">
          <button type="button" onclick="AdminApp.closeBookingModal()" class="px-4 py-2.5 rounded-lg border border-[#DDE7E5] text-xs font-semibold text-slate-600 hover:bg-[#F7F9F9]">Tutup</button>
          ${
            isActive
              ? `<button type="button" onclick="AdminApp.setBookingStatus('${esc(item.code)}', 'Dibatalkan')" class="px-4 py-2.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition-colors">Batalkan Booking</button>`
              : `<button type="button" onclick="AdminApp.setBookingStatus('${esc(item.code)}', 'Terkonfirmasi')" class="px-4 py-2.5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white text-xs font-bold transition-colors">Aktifkan Kembali</button>`
          }
        </div>
      </div>
    `;

    const modal = $('booking-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  function closeBookingModal() {
    const modal = $('booking-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }

  async function setBookingStatus(code, status) {
    const noteEl = $('modal-admin-note');
    const adminNote = noteEl ? noteEl.value.trim() : '';

    try {
      await api(`/admin/bookings/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        body: { status, adminNote },
      });
      closeBookingModal();
      toast(`Booking ${code} diubah menjadi ${status}.`);
      await Promise.all([loadStats(), loadBookings(state.bookings.page)]);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadReviews(page) {
    const status = $('review-status') ? $('review-status').value : 'all';
    const destinationId = $('review-destination') ? $('review-destination').value : 'all';
    state.reviews.status = status;
    state.reviews.destinationId = destinationId;

    try {
      const params = new URLSearchParams({ page: String(page || 1), limit: '10', status });
      if (destinationId !== 'all') params.set('destinationId', destinationId);
      const data = await api(`/admin/reviews?${params.toString()}`);
      state.reviews.items = data.items;
      state.reviews.page = data.page;
      state.reviews.total = data.total;
      state.reviews.pages = data.pages;

      const wrap = $('reviews-list');
      if (wrap) {
        wrap.innerHTML = data.items.length
          ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${data.items.map(reviewCard).join('')}</div>`
          : emptyState('Tidak ada ulasan', 'Ulasan pengunjung yang cocok dengan filter akan muncul di sini.');
      }
      renderPagination('reviews-pagination', data, 'AdminApp.loadReviews');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function reviewCard(review) {
    const dest = DESTINATIONS.find((item) => item.id === review.destinationId);
    const destinationName = dest ? dest.name : review.destinationId;
    const hidden = review.status === 'hidden';

    return `
      <article class="bg-white rounded-xl border border-[#DDE7E5] p-4 sm:p-5 shadow-sm ${hidden ? 'opacity-80' : ''}">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-display text-sm font-bold text-[#16262E]">${esc(review.author)}</p>
            <p class="text-xs text-slate-500">${esc(destinationName)} · ${esc(review.visitType)}</p>
          </div>
          <span class="admin-badge ${hidden ? 'is-hidden' : 'is-active'}">${hidden ? 'Disembunyikan' : 'Tampil'}</span>
        </div>

        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span class="font-bold text-[#D98A1C]">${stars(review.rating)} <span class="text-slate-500 font-semibold">${esc(review.rating)}/5</span></span>
          <span class="text-[#0E7C6B] font-semibold">Kebersihan ${esc(review.cleanliness)}/5</span>
          <span class="text-slate-400">${esc(review.date)}</span>
        </div>

        <p class="mt-3 text-sm text-slate-700 leading-relaxed">${esc(review.comment)}</p>
        ${
          review.suggestion
            ? `<p class="mt-2 text-xs text-slate-500 leading-relaxed"><strong class="text-slate-600">Saran:</strong> ${esc(review.suggestion)}</p>`
            : ''
        }

        <div class="mt-4 pt-3 border-t border-[#EEF3F2] flex flex-wrap gap-2 justify-end">
          ${
            hidden
              ? `<button type="button" onclick="AdminApp.setReviewStatus('${esc(review.id)}', 'published')" class="px-3 py-2 rounded-lg bg-[#ECF6F4] text-[#0A6254] border border-[#CBE2DC] text-[11px] font-bold hover:bg-[#DCF0EB] transition-colors">Tampilkan</button>`
              : `<button type="button" onclick="AdminApp.setReviewStatus('${esc(review.id)}', 'hidden')" class="px-3 py-2 rounded-lg bg-[#F1F5F9] text-slate-700 border border-[#CBD5E1] text-[11px] font-bold hover:bg-[#E2E8F0] transition-colors">Sembunyikan</button>`
          }
          <button type="button" onclick="AdminApp.deleteReview('${esc(review.id)}')" class="px-3 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold hover:bg-rose-100 transition-colors">Hapus</button>
        </div>
      </article>
    `;
  }

  async function setReviewStatus(id, status) {
    try {
      await api(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } });
      toast(status === 'hidden' ? 'Ulasan disembunyikan dari publik.' : 'Ulasan ditampilkan kembali.');
      await Promise.all([loadReviews(state.reviews.page), loadStats()]);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function deleteReview(id) {
    if (!window.confirm('Hapus ulasan ini secara permanen? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await api(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
      toast('Ulasan dihapus permanen.', 'info');
      await Promise.all([loadReviews(state.reviews.page), loadStats()]);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function populateDestinations() {
    const select = $('review-destination');
    if (!select) return;
    select.innerHTML =
      '<option value="all">Semua Destinasi</option>' +
      DESTINATIONS.map((item) => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
  }

  async function login(event) {
    event.preventDefault();
    const errorBox = $('login-error');
    const button = $('login-submit');
    if (errorBox) errorBox.classList.add('hidden');
    if (button) button.disabled = true;

    try {
      const username = $('login-username').value.trim();
      const password = $('login-password').value;
      const data = await api('/admin/login', { method: 'POST', body: { username, password } });
      state.admin = data.admin;
      showDashboard();
      await switchTab('ringkasan');
      toast('Selamat datang, ' + state.admin.username + '.');
    } catch (err) {
      if (errorBox) {
        errorBox.textContent = err.message;
        errorBox.classList.remove('hidden');
      }
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function logout() {
    try {
      await api('/admin/logout', { method: 'POST' });
      showLogin();
      toast('Anda telah keluar.', 'info');
    } catch (err) {
      if (err.status === 401) {
        showLogin();
        toast('Sesi Anda sudah berakhir.', 'info');
      } else {
        toast('Gagal keluar: ' + err.message, 'error');
      }
    }
  }

  function bindEvents() {
    const loginForm = $('login-form');
    if (loginForm) loginForm.addEventListener('submit', login);
    const logoutBtn = $('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    document.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    const bookingSearch = $('booking-search');
    if (bookingSearch) {
      bookingSearch.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          loadBookings(1);
        }
      });
    }

    const modal = $('booking-modal');
    if (modal) {
      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeBookingModal();
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeBookingModal();
    });
  }

  async function boot() {
    populateDestinations();
    bindEvents();
    activateTab('ringkasan');

    try {
      const data = await api('/admin/me');
      state.admin = data.admin;
      showDashboard();
      await loadStats();
    } catch (err) {
      showLogin();
    }
  }

  window.AdminApp = {
    switchTab,
    refreshAll,
    loadBookings,
    loadReviews,
    openBookingModal,
    closeBookingModal,
    setBookingStatus,
    setReviewStatus,
    deleteReview,
    logout,
  };

  document.addEventListener('DOMContentLoaded', boot);
})();
