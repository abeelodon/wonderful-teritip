/**
 * Wonderful Teritip — Integrated Booking Simulation, Real QR E-Ticket & Tiket Saya
 *
 * Fitur:
 * - Form reservasi terintegrasi (sticky card di desktop, ergonomis di mobile) terkunci pada destinasi aktif
 * - Perhitungan biaya real-time (weekday/weekend, dewasa, anak, layanan tambahan relevan)
 * - Penandaan tegas untuk destinasi tanpa reservasi tiket resmi terkonfirmasi (mis. Pantai Madani & Pasar Pringgondani)
 * - Generator QR Code standar ISO/IEC 18004 melalui TeritipQR (bukan pola acak palsu)
 * - E-Ticket modal, fitur cetak (@media print), penyimpanan server (SQLite), daftar Tiket Saya & pembatalan
 */
window.TeritipBooking = (function () {
  'use strict';

  const state = {
    reservations: [],
    activeDestId: null,
    adults: 2,
    children: 0,
    ticketFilter: 'all',
    pendingCancelCode: null,
    loadError: '',
    loading: false,
  };

  async function init() {
    state.reservations = [];
    state.loadError = '';
    state.loading = true;
    try {
      const data = await window.TeritipAPI.get('/bookings/mine');
      state.reservations = Array.isArray(data.bookings) ? data.bookings : [];
    } catch (err) {
      state.loadError = window.TeritipAPI.firstErrorMessage(err, 'Gagal memuat tiket.');
      console.warn('[booking] Gagal memuat reservasi:', err);
    } finally {
      state.loading = false;
      updateBadges();
    }
  }

  async function refresh() {
    return init();
  }

  function updateBadges() {
    const activeCount = state.reservations.filter((r) => r.status === 'Terkonfirmasi').length;
    const navBadge = document.getElementById('nav-ticket-count');
    const mobBadge = document.getElementById('mob-ticket-count');
    if (navBadge) navBadge.textContent = activeCount;
    if (mobBadge) mobBadge.textContent = activeCount;
  }

  function getDefaultTomorrowISO() {
    const dt = new Date();
    dt.setDate(dt.getDate() + 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function isWeekendDate(dateStr) {
    if (!dateStr) return false;
    const p = dateStr.split('-').map(Number);
    const dt = new Date(p[0], p[1] - 1, p[2]);
    return dt.getDay() === 0 || dt.getDay() === 6;
  }

  function getDestination(destId) {
    return window.TeritipApp.state.destinations.find((d) => d.id === destId);
  }

  /* =========================================================================
     1. STICKY BOOKING CARD TERINTEGRASI PADA HALAMAN DETAIL DESTINASI
     ========================================================================= */
  function renderBookingCard(dest) {
    const esc = window.TeritipApp.escapeHTML;
    const rupiah = window.TeritipApp.formatRupiah;
    const defaultDate = getDefaultTomorrowISO();

    // Reset visitor counts cleanly when switching to a different destination
    if (state.activeDestId !== dest.id) {
      state.activeDestId = dest.id;
      state.adults = 2;
      state.children = 0;
    }

    const isInfoOnly = dest.bookingMode === 'info-simulation';
    const hasAddons = Array.isArray(dest.addons) && dest.addons.length > 0;

    return `
      <aside id="dest-booking-card" class="lg:sticky lg:top-24 bg-white rounded-xl border border-[#E5ECEB] border-t-4 border-t-[#0E7C6B] shadow-sm overflow-hidden">
        <!-- Header Card Bersih (Light Editorial — Tidak Berat) -->
        <div class="p-5 pb-4 border-b border-[#E5ECEB]">
          <span class="text-xs font-semibold text-[#0E7C6B]">
            ${isInfoOnly ? 'Rencana Kunjungan' : 'Reservasi Kunjungan'}
          </span>
          <h2 class="mt-1 font-display text-xl font-bold text-[#16262E] leading-snug">
            ${esc(dest.name)}
          </h2>
          <div class="mt-2 flex items-baseline gap-1.5">
            <span class="font-display text-2xl font-extrabold text-[#0E7C6B]">${esc(dest.priceLabel)}</span>
            <span class="text-xs text-[#6B7B84]">${esc(dest.priceSub)}</span>
          </div>
        </div>

        <!-- Form Reservasi -->
        <form id="integrated-booking-form" onsubmit="TeritipBooking.handleSubmit(event, '${dest.id}')" class="p-5 space-y-4">
          <input type="hidden" id="book-dest-id" value="${dest.id}" />
          <p class="text-[11px] text-slate-500 leading-relaxed">${esc(dest.bookingNotice)}</p>

          ${
            window.TeritipAPI && !window.TeritipAPI.available
              ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                   <strong>Layanan reservasi offline.</strong> Jalankan backend (<code>cd server && npm start</code>) lalu muat ulang halaman untuk menerbitkan e-ticket.
                 </div>`
              : ''
          }

          <div id="booking-error-box" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"></div>

          <!-- Tanggal & Sesi -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div>
              <div class="flex items-center justify-between mb-1">
                <label for="book-date" class="text-xs font-bold text-slate-700">Tanggal Kunjungan *</label>
                <span id="book-day-badge" class="text-[10px] font-bold text-[#0E7C6B]"></span>
              </div>
              <input
                type="date"
                id="book-date"
                min="${defaultDate}"
                value="${defaultDate}"
                required
                onchange="TeritipBooking.recalculate('${dest.id}')"
                class="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB] text-sm font-medium focus:bg-white focus:border-[#0E7C6B] outline-none"
              />
            </div>

            <div>
              <label for="book-session" class="block text-xs font-bold text-slate-700 mb-1">Sesi Kunjungan</label>
              <select
                id="book-session"
                onchange="TeritipBooking.recalculate('${dest.id}')"
                class="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB] text-sm font-medium focus:bg-white focus:border-[#0E7C6B] outline-none"
              >
                <option value="Pagi (08.00 – 12.00 WITA)">Pagi (08.00 – 12.00 WITA)</option>
                ${
                  dest.id !== 'pasar-tumpah-pringgondani'
                    ? `<option value="Siang (12.00 – 15.00 WITA)">Siang (12.00 – 15.00 WITA)</option>
                       <option value="Sore (15.00 – 17.30 WITA)">Sore (15.00 – 17.30 WITA)</option>`
                    : ''
                }
              </select>
            </div>
          </div>

          <!-- Jumlah Pengunjung -->
          <div class="space-y-2.5 pt-1">
            <div class="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB]">
              <div>
                <p class="text-xs font-bold text-slate-800">Pengunjung Dewasa</p>
                <p id="book-adult-rate-label" class="text-[11px] text-slate-500">${dest.priceWeekday > 0 ? rupiah(dest.priceWeekday) + ' / orang' : 'Tanpa tarif tiket tetap'}</p>
              </div>
              <div class="flex items-center gap-2.5">
                <button type="button" onclick="TeritipBooking.adjust('adults', -1, '${dest.id}')" aria-label="Kurangi jumlah dewasa" class="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:border-[#0E7C6B]">-</button>
                <span id="book-adults-val" class="w-5 text-center text-sm font-extrabold text-[#16262E]">${state.adults}</span>
                <button type="button" onclick="TeritipBooking.adjust('adults', 1, '${dest.id}')" aria-label="Tambah jumlah dewasa" class="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:border-[#0E7C6B]">+</button>
              </div>
            </div>

            <div class="flex items-center justify-between p-3 rounded-xl bg-[#F7F9F9] border border-[#E5ECEB]">
              <div>
                <p class="text-xs font-bold text-slate-800">Anak-anak (3–10 thn)</p>
                <p id="book-child-rate-label" class="text-[11px] text-slate-500">${dest.priceChild > 0 ? rupiah(dest.priceChild) + ' / anak' : 'Tanpa tarif tiket tetap'}</p>
              </div>
              <div class="flex items-center gap-2.5">
                <button type="button" onclick="TeritipBooking.adjust('children', -1, '${dest.id}')" aria-label="Kurangi jumlah anak" class="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:border-[#0E7C6B]">-</button>
                <span id="book-children-val" class="w-5 text-center text-sm font-extrabold text-[#16262E]">${state.children}</span>
                <button type="button" onclick="TeritipBooking.adjust('children', 1, '${dest.id}')" aria-label="Tambah jumlah anak" class="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:border-[#0E7C6B]">+</button>
              </div>
            </div>
          </div>

          <!-- Layanan Tambahan Relevan -->
          ${
            hasAddons
              ? `<div>
                   <p class="text-xs font-semibold text-[#374151] mb-2">Layanan Tambahan (Opsional)</p>
                   <div class="space-y-2">
                     ${dest.addons
                       .map(
                         (a) => `
                         <label class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] cursor-pointer hover:border-[#0E7C6B] transition-colors">
                           <span class="flex items-center gap-2 text-xs font-medium text-[#374151]">
                             <input type="checkbox" class="booking-addon-cb rounded border-slate-300 text-[#0E7C6B] focus:ring-teal-600" data-addon-id="${esc(a.id)}" data-addon-label="${esc(a.label)}" data-addon-price="${a.price}" onchange="TeritipBooking.recalculate('${dest.id}')" />
                             <span>${esc(a.label)}</span>
                           </span>
                           <span class="text-xs font-bold text-[#16262E] shrink-0">+${rupiah(a.price)}</span>
                         </label>
                       `
                       )
                       .join('')}
                   </div>
                 </div>`
              : ''
          }

          <!-- Data Pengunjung -->
          <div class="pt-2 border-t border-[#F3F4F6] space-y-2.5">
            <div class="flex items-center justify-between">
              <p class="text-xs font-semibold text-[#374151]">Data Pengunjung</p>
              <button type="button" onclick="TeritipBooking.fillDemoContact()" class="text-[11px] font-semibold text-[#0E7C6B] hover:underline">
                Isi Contoh
              </button>
            </div>
            <input id="book-name" type="text" required maxlength="45" placeholder="Nama Panggilan *" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-xs sm:text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />
            <input id="book-phone" type="tel" required maxlength="22" placeholder="No. WhatsApp (mis. 0812-0000-1234) *" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-xs sm:text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />
            <input id="book-email" type="email" maxlength="60" placeholder="Email (opsional)" class="w-full px-3.5 py-2.5 rounded-lg bg-[#F7F9F9] border border-[#E5E7EB] text-xs sm:text-sm focus:bg-white focus:border-[#0E7C6B] outline-none" />
          </div>

          <!-- Rincian Biaya Real-Time (Light Coastal Summary) -->
          <div class="p-4 rounded-xl bg-[#ECF6F4] border border-[#D4E8E3] text-[#16262E] space-y-2 text-xs">
            <div id="booking-summary-rows" class="space-y-1.5"></div>
            <div class="pt-2.5 border-t border-[#CBE2DC] flex items-baseline justify-between">
              <span class="font-semibold text-[#46545D]">Total Estimasi</span>
              <span id="booking-summary-total" class="font-display text-xl font-extrabold text-[#0E7C6B] tabular-nums">Rp 0</span>
            </div>
          </div>

          <button
            type="submit"
            id="booking-submit-btn"
            class="w-full py-3.5 px-5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-wait"
          >
            <span id="booking-submit-label">${isInfoOnly ? 'Buat E-Ticket Rencana Kunjungan' : 'Terbitkan E-Ticket'}</span>
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
          </button>

          <p class="text-[11px] text-[#6B7280] text-center leading-relaxed">
            Simulasi e-ticket tersimpan di server lokal tanpa pembayaran daring.
          </p>

          <button
            type="button"
            onclick="TeritipNav.navigate('#tiket')"
            class="w-full py-2 text-center text-xs font-bold text-[#16262E] hover:text-[#0E7C6B] transition-colors"
          >
            Lihat Riwayat Tiket Saya →
          </button>
        </form>
      </aside>
    `;
  }

  function adjust(type, delta, destId) {
    if (type === 'adults') {
      state.adults = Math.max(1, Math.min(25, state.adults + delta));
    } else {
      state.children = Math.max(0, Math.min(20, state.children + delta));
    }
    const aEl = document.getElementById('book-adults-val');
    const cEl = document.getElementById('book-children-val');
    if (aEl) aEl.textContent = state.adults;
    if (cEl) cEl.textContent = state.children;
    recalculate(destId);
  }

  function fillDemoContact() {
    const n = document.getElementById('book-name');
    const p = document.getElementById('book-phone');
    const e = document.getElementById('book-email');
    if (n) n.value = 'Dimas Pratama (Contoh)';
    if (p) p.value = '0812-0000-5678';
    if (e) e.value = 'dimas.contoh@wonderful-teritip.example';
    window.TeritipApp.showToast('Kontak simulasi contoh berhasil diisi.', 'info');
  }

  function recalculate(destId) {
    const dest = getDestination(destId);
    if (!dest) return null;

    const rupiah = window.TeritipApp.formatRupiah;
    const esc = window.TeritipApp.escapeHTML;
    const dateVal = document.getElementById('book-date')?.value || getDefaultTomorrowISO();
    const sessionVal = document.getElementById('book-session')?.value || 'Pagi (08.00 – 12.00 WITA)';
    const weekend = isWeekendDate(dateVal);

    const adultRate = weekend ? dest.priceWeekend : dest.priceWeekday;
    const childRate = dest.priceChild;

    const dayBadge = document.getElementById('book-day-badge');
    if (dayBadge) {
      dayBadge.textContent = weekend ? 'Akhir Pekan' : 'Hari Kerja';
    }
    const aRateEl = document.getElementById('book-adult-rate-label');
    if (aRateEl) {
      aRateEl.textContent =
        adultRate > 0
          ? `${rupiah(adultRate)} / orang${dest.priceWeekend !== dest.priceWeekday ? (weekend ? ' (Weekend)' : ' (Weekday)') : ''}`
          : 'Tanpa tarif tiket tetap';
    }

    const subtotalAdult = state.adults * adultRate;
    const subtotalChild = state.children * childRate;

    const addons = [];
    let addonTotal = 0;
    document.querySelectorAll('.booking-addon-cb:checked').forEach((cb) => {
      const price = Number(cb.dataset.addonPrice || 0);
      const label = cb.dataset.addonLabel || 'Tambahan';
      addons.push(`${label} (+${rupiah(price)})`);
      addonTotal += price;
    });

    const total = subtotalAdult + subtotalChild + addonTotal;

    const rowsEl = document.getElementById('booking-summary-rows');
    const totalEl = document.getElementById('booking-summary-total');

    let rowsHtml = `
      <div class="flex justify-between gap-2 text-[#46545D]">
        <span>Dewasa (${state.adults} × ${adultRate > 0 ? rupiah(adultRate) : 'Rp 0'})</span>
        <span class="font-bold text-[#16262E]">${rupiah(subtotalAdult)}</span>
      </div>
    `;
    if (state.children > 0) {
      rowsHtml += `
        <div class="flex justify-between gap-2 text-[#46545D]">
          <span>Anak-anak (${state.children} × ${childRate > 0 ? rupiah(childRate) : 'Rp 0'})</span>
          <span class="font-bold text-[#16262E]">${rupiah(subtotalChild)}</span>
        </div>
      `;
    }
    addons.forEach((lbl) => {
      rowsHtml += `
        <div class="flex justify-between gap-2 text-[#0A6254] font-medium">
          <span class="truncate">${esc(lbl)}</span>
        </div>
      `;
    });

    if (rowsEl) rowsEl.innerHTML = rowsHtml;
    if (totalEl) totalEl.textContent = total > 0 ? rupiah(total) : 'Rp 0 (Akses Alam/Konfirmasi Lokasi)';

    return {
      dest,
      dateVal,
      sessionVal,
      adults: state.adults,
      children: state.children,
      adultRate,
      childRate,
      addons,
      addonTotal,
      total,
    };
  }

  async function handleSubmit(event, destId) {
    event.preventDefault();
    const errBox = document.getElementById('booking-error-box');
    if (errBox) errBox.classList.add('hidden');

    const calc = recalculate(destId);
    if (!calc) return;

    const name = (document.getElementById('book-name')?.value || '').trim();
    const phone = (document.getElementById('book-phone')?.value || '').trim();
    const email = (document.getElementById('book-email')?.value || '').trim();

    if (!name || name.length < 2 || !phone || phone.length < 7 || !calc.dateVal) {
      if (errBox) {
        errBox.textContent = 'Mohon lengkapi tanggal kunjungan, nama panggilan minimal 2 karakter, dan nomor WhatsApp contoh yang valid.';
        errBox.classList.remove('hidden');
      }
      return;
    }

    if (!window.TeritipAPI.available) {
      if (errBox) {
        errBox.textContent = 'Backend belum aktif. Jalankan server lokal lalu muat ulang halaman.';
        errBox.classList.remove('hidden');
      }
      return;
    }

    const addonIds = Array.from(document.querySelectorAll('.booking-addon-cb:checked'))
      .map((cb) => cb.dataset.addonId)
      .filter(Boolean);
    const submitBtn = document.getElementById('booking-submit-btn');
    const submitLabel = document.getElementById('booking-submit-label');
    const previousLabel = submitLabel ? submitLabel.textContent : '';

    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = 'Memproses...';

    try {
      const result = await window.TeritipAPI.post('/bookings', {
        destinationId: calc.dest.id,
        date: calc.dateVal,
        session: calc.sessionVal,
        adults: calc.adults,
        children: calc.children,
        addonIds,
        visitorName: name,
        phone,
        email,
      });

      const booking = result.booking;
      state.reservations.unshift(booking);
      updateBadges();

      document.querySelectorAll('.booking-addon-cb').forEach((cb) => (cb.checked = false));
      recalculate(destId);

      openETicketModal(booking, true);
      window.TeritipApp.showToast(`E-Ticket simulasi ${booking.code} berhasil diterbitkan!`);
    } catch (err) {
      const message = window.TeritipAPI.firstErrorMessage(err, 'Gagal menerbitkan e-ticket.');
      if (errBox) {
        errBox.textContent = message;
        errBox.classList.remove('hidden');
      } else {
        window.TeritipApp.showToast(message, 'error');
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = previousLabel;
    }
  }

  /* =========================================================================
     2. MODAL E-TICKET (QR CODE STANDAR ISO/IEC 18004 + PRINT)
     ========================================================================= */
  function openETicketByCode(code) {
    const item = state.reservations.find((r) => r.code === code);
    if (item) openETicketModal(item, false);
  }

  function openETicketModal(booking, isJustCreated) {
    const esc = window.TeritipApp.escapeHTML;
    const rupiah = window.TeritipApp.formatRupiah;
    const fmtDate = window.TeritipApp.formatTanggalIndo;

    const modal = document.getElementById('eticket-modal');
    const badge = document.getElementById('eticket-badge');
    const title = document.getElementById('eticket-title');
    const body = document.getElementById('eticket-body');
    const goTicketsBtn = document.getElementById('eticket-go-list');
    if (!modal || !body) return;

    const isConfirmed = booking.status === 'Terkonfirmasi';
    if (badge) {
      badge.className = isConfirmed
        ? 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold'
        : 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold';
      badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${isConfirmed ? 'bg-emerald-500' : 'bg-rose-500'}"></span> ${
        isJustCreated ? 'E-Ticket Simulasi Diterbitkan' : 'Status: ' + esc(booking.status)
      }`;
    }
    if (title) title.textContent = booking.destinationName;

    // Encode rich scannable payload into genuine ISO/IEC 18004 QR Code
    const qrPayload = `WONDERFUL-TERITIP|${booking.code}|${booking.destinationId}|${booking.date}|${booking.adults}D${booking.children}A`;
    const qrSvg = window.TeritipQR.renderSVG(qrPayload, 120, '#16262E');

    body.innerHTML = `
      <div class="rounded-xl bg-[#16262E] text-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4 mb-5">
        <div class="text-center sm:text-left">
          <span class="text-[10px] font-bold uppercase tracking-widest text-teal-200">Kode Reservasi Simulasi</span>
          <p class="mt-1 text-2xl font-mono font-extrabold tracking-wider">${esc(booking.code)}</p>
          <p class="mt-1 text-xs text-slate-200">${esc(booking.category)} · Kelurahan Teritip</p>
        </div>
        <div class="shrink-0 bg-white p-1.5 rounded-xl shadow">
          ${qrSvg}
        </div>
      </div>

      <div class="space-y-3 text-sm divide-y divide-slate-100">
        <div class="pt-1 flex justify-between gap-3">
          <span class="text-slate-500">Nama Pengunjung</span>
          <span class="font-bold text-slate-900 text-right">${esc(booking.visitorName)}</span>
        </div>
        <div class="pt-2.5 flex justify-between gap-3">
          <span class="text-slate-500">Kontak Simulasi</span>
          <span class="font-semibold text-slate-800 text-right">${esc(booking.phone)}</span>
        </div>
        <div class="pt-2.5 flex justify-between gap-3">
          <span class="text-slate-500">Tanggal & Sesi</span>
          <span class="font-bold text-slate-900 text-right">${fmtDate(booking.date)}<br/><span class="text-xs font-medium text-[#0E7C6B]">${esc(booking.session)}</span></span>
        </div>
        <div class="pt-2.5 flex justify-between gap-3">
          <span class="text-slate-500">Jumlah Pengunjung</span>
          <span class="font-bold text-slate-900 text-right">${booking.adults} Dewasa${booking.children > 0 ? `, ${booking.children} Anak` : ''}</span>
        </div>
        ${
          booking.addons && booking.addons.length > 0
            ? `<div class="pt-2.5 flex justify-between gap-3">
                 <span class="text-slate-500">Layanan Tambahan</span>
                 <span class="font-semibold text-slate-800 text-right text-xs">${esc(booking.addons.join(', '))}</span>
               </div>`
            : ''
        }
        <div class="pt-2.5 flex justify-between items-baseline gap-3">
          <span class="font-bold text-slate-900">Estimasi Biaya</span>
          <span class="text-xl font-extrabold text-[#16262E]">${booking.total > 0 ? rupiah(booking.total) : 'Rp 0 (Akses Alam)'}</span>
        </div>
      </div>

      <p class="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-900 leading-relaxed">
        <strong>Simulasi Prototipe Akademik:</strong> E-Ticket ini bukan bukti transaksi pembayaran nyata dan tidak menyimpan NIK atau alamat rumah. QR Code dihasilkan dengan standar ISO/IEC 18004 dan dapat dipindai untuk membaca kode reservasi simulasi.
      </p>
    `;

    if (goTicketsBtn) {
      goTicketsBtn.classList.toggle('hidden', window.TeritipNav.state.page === 'tiket');
    }
    window.TeritipApp.openModal('eticket-modal');
  }

  /* =========================================================================
     3. HALAMAN TIKET SAYA (#tiket) & PEMBATALAN RESERVASI
     ========================================================================= */
  function setTicketFilter(status) {
    state.ticketFilter = status;
    window.TeritipApp.renderRoute('tiket', null, { preserveScroll: true });
  }

  function openCancelModal(code) {
    state.pendingCancelCode = code;
    const desc = document.getElementById('cancel-modal-desc');
    if (desc) {
      desc.textContent = `Anda akan membatalkan reservasi simulasi dengan kode ${code}. Status tiket akan berubah menjadi Dibatalkan.`;
    }
    window.TeritipApp.openModal('cancel-modal');
  }

  async function confirmCancel() {
    const code = state.pendingCancelCode;
    state.pendingCancelCode = null;
    if (!code) return;

    try {
      const result = await window.TeritipAPI.post(`/bookings/${encodeURIComponent(code)}/cancel`, undefined);
      const updated = result.booking;
      const index = state.reservations.findIndex((r) => r.code === updated.code);
      if (index >= 0) state.reservations[index] = updated;
      updateBadges();
      window.TeritipApp.renderRoute('tiket', null, { preserveScroll: true });
      window.TeritipApp.showToast(`Reservasi ${updated.code} berhasil dibatalkan.`, 'info');
    } catch (err) {
      window.TeritipApp.showToast(
        window.TeritipAPI.firstErrorMessage(err, 'Gagal membatalkan reservasi.'),
        'error'
      );
    } finally {
      window.TeritipApp.closeModal('cancel-modal');
    }
  }

  function renderTicketsPage() {
    const esc = window.TeritipApp.escapeHTML;
    const rupiah = window.TeritipApp.formatRupiah;
    const fmtDate = window.TeritipApp.formatTanggalIndo;
    const filtered = state.reservations.filter((r) => state.ticketFilter === 'all' || r.status === state.ticketFilter);

    const tabsHtml = [
      ['all', `Semua (${state.reservations.length})`],
      ['Terkonfirmasi', `Aktif (${state.reservations.filter((r) => r.status === 'Terkonfirmasi').length})`],
      ['Dibatalkan', `Dibatalkan (${state.reservations.filter((r) => r.status === 'Dibatalkan').length})`],
    ]
      .map(
        ([val, label]) => `
        <button
          type="button"
          onclick="TeritipBooking.setTicketFilter('${val}')"
          class="px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
            state.ticketFilter === val
              ? 'bg-[#16262E] text-white border-[#16262E] shadow-sm'
              : 'bg-white text-slate-600 border-[#E5ECEB] hover:border-slate-400'
          }"
        >${label}</button>
      `
      )
      .join('');

    const listHtml =
      filtered.length === 0
        ? `<div class="bg-white rounded-xl border border-[#E5ECEB] p-12 text-center shadow-sm">
             <p class="text-base font-bold text-[#16262E]">Belum Ada Tiket pada Kategori Ini</p>
             <p class="mt-1.5 text-sm text-slate-500">Buka salah satu halaman destinasi wisata Kelurahan Teritip untuk membuat e-ticket kunjungan simulasi.</p>
             <button type="button" onclick="TeritipNav.navigate('#destinasi')" class="mt-5 px-6 py-3 rounded-xl bg-[#0E7C6B] hover:bg-[#0A6254] text-white text-sm font-bold transition-colors">
               Pilih Destinasi Wisata
             </button>
           </div>`
        : filtered
            .map((r) => {
              const isConfirmed = r.status === 'Terkonfirmasi';
              const dest = getDestination(r.destinationId) || window.TeritipApp.state.destinations[0];
              const qrPayload = `WONDERFUL-TERITIP|${r.code}|${r.destinationId}|${r.date}|${r.adults}D${r.children}A`;
              return `
                <article class="relative bg-white rounded-xl border border-[#E5ECEB] shadow-sm overflow-hidden ${!isConfirmed ? 'opacity-75' : ''}">
                  <div class="hidden md:block ticket-notch-left"></div>
                  <div class="hidden md:block ticket-notch-right"></div>

                  <div class="grid grid-cols-1 md:grid-cols-12">
                    <div class="md:col-span-8 p-6 flex flex-col justify-between">
                      <div>
                        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                          <div class="flex items-center gap-2">
                            <span class="px-3 py-1 rounded-full text-[11px] font-bold border ${
                              isConfirmed
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }">${esc(r.status)}</span>
                            <span class="font-mono text-xs font-extrabold text-slate-500">${esc(r.code)}</span>
                          </div>
                          <span class="text-[11px] text-slate-400">Dibuat: ${esc(r.createdAt)}</span>
                        </div>

                        <div class="flex items-center gap-4">
                          <img
                            src="${dest.image}"
                            alt="${esc(r.destinationName)}"
                            onerror="this.onerror=null;this.src='${dest.fallbackImage || window.TERITIP_DATA.FALLBACK_IMG}'"
                            class="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-200"
                          />
                          <div>
                            <span class="text-[11px] font-bold uppercase tracking-wider text-[#0E7C6B]">${esc(r.category)}</span>
                            <h3 class="text-lg sm:text-xl font-extrabold text-[#16262E] leading-tight">
                              <button type="button" onclick="TeritipNav.navigate('#destinasi/${dest.slug}')" class="hover:underline text-left">
                                ${esc(r.destinationName)}
                              </button>
                            </h3>
                            <p class="text-xs text-slate-500 mt-0.5">Pengunjung: <strong class="text-slate-700">${esc(r.visitorName)}</strong></p>
                          </div>
                        </div>

                        <div class="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#F7F9F9] border border-[#EDF2F2] text-xs">
                          <div>
                            <span class="block text-slate-400">Tanggal</span>
                            <span class="font-bold text-slate-900">${fmtDate(r.date)}</span>
                          </div>
                          <div>
                            <span class="block text-slate-400">Sesi</span>
                            <span class="font-bold text-slate-900">${esc(r.session)}</span>
                          </div>
                          <div class="col-span-2 sm:col-span-1">
                            <span class="block text-slate-400">Jumlah</span>
                            <span class="font-bold text-slate-900">${r.adults} Dewasa${r.children > 0 ? `, ${r.children} Anak` : ''}</span>
                          </div>
                        </div>

                        ${
                          r.addons && r.addons.length > 0
                            ? `<p class="mt-3 text-xs text-slate-600"><strong class="text-slate-800">Tambahan:</strong> ${esc(r.addons.join(' · '))}</p>`
                            : ''
                        }
                      </div>

                      <div class="mt-5 pt-4 border-t border-[#EDF2F2] flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span class="block text-[11px] text-slate-400">Estimasi Biaya (Simulasi)</span>
                          <span class="text-lg font-extrabold text-[#16262E]">${r.total > 0 ? rupiah(r.total) : 'Rp 0 (Akses Alam)'}</span>
                        </div>
                        <div class="flex items-center gap-2">
                          <button type="button" onclick="TeritipBooking.openETicketByCode('${r.code}')" class="px-4 py-2.5 rounded-xl bg-[#16262E] hover:bg-[#0E7C6B] text-white text-xs font-bold transition-colors">
                            Lihat & Cetak E-Ticket
                          </button>
                          ${
                            isConfirmed
                              ? `<button type="button" onclick="TeritipBooking.openCancelModal('${r.code}')" class="px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors">
                                   Batalkan
                                 </button>`
                              : ''
                          }
                        </div>
                      </div>
                    </div>

                    <div class="md:col-span-4 bg-[#F7F9F9]/80 border-t md:border-t-0 md:border-l-2 border-dashed border-[#E5ECEB] p-6 flex flex-col items-center justify-center text-center">
                      ${window.TeritipQR.renderSVG(qrPayload, 118, '#16262E')}
                      <p class="mt-3 font-mono text-xs font-extrabold text-[#16262E] tracking-wider">${esc(r.code)}</p>
                      <p class="mt-1 text-[11px] text-slate-500">QR Standar ISO/IEC 18004 (Simulasi)</p>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('');

    return `
      <div class="page-fade-in bg-[#F7F9F9] min-h-screen pt-28 pb-20">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" class="mb-4 text-xs font-semibold text-slate-500 flex items-center gap-2">
            <button type="button" onclick="TeritipNav.navigate('#beranda')" class="hover:text-[#0E7C6B]">Beranda</button>
            <span>/</span>
            <span class="text-[#16262E] font-bold">Tiket Saya</span>
          </nav>

          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <span class="eyebrow">Riwayat Reservasi</span>
              <h1 class="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#16262E]">Tiket Saya</h1>
              <p class="mt-1 text-sm text-[#4B5563]">Seluruh e-ticket tersimpan di server Wonderful Teritip dan terikat pada browser ini, tanpa transaksi pembayaran nyata.</p>
            </div>
            <button type="button" onclick="TeritipNav.navigate('#destinasi')" class="px-5 py-2.5 rounded-lg bg-[#0E7C6B] hover:bg-[#0A6254] text-white font-display text-xs font-semibold transition-colors self-start sm:self-auto">
              + Buat Rencana Baru
            </button>
          </div>

          ${
            state.loadError
              ? `<div class="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                   <strong>Tiket tidak dapat dimuat.</strong> ${esc(state.loadError)}
                 </div>`
              : ''
          }

          <div class="flex flex-wrap gap-2 mb-6">${tabsHtml}</div>

          <div class="space-y-5">${listHtml}</div>
        </div>
      </div>
    `;
  }

  return {
    init,
    refresh,
    updateBadges,
    renderBookingCard,
    adjust,
    fillDemoContact,
    recalculate,
    handleSubmit,
    openETicketByCode,
    openETicketModal,
    setTicketFilter,
    openCancelModal,
    confirmCancel,
    renderTicketsPage,
  };
})();
