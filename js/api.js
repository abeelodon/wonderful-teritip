/**
 * Wonderful Teritip — API client.
 * Semua data dinamis (booking & ulasan) kini disimpan di server lokal.
 */
window.TeritipAPI = (function () {
  'use strict';

  const BASE = '/api';
  const VISITOR_KEY = 'wonderful-teritip_visitor_id';
  const state = {
    available: false,
    checked: false,
    visitorId: null,
  };

  function makeVisitorId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function getVisitorId() {
    if (state.visitorId) return state.visitorId;
    try {
      const saved = localStorage.getItem(VISITOR_KEY);
      if (saved) {
        state.visitorId = saved;
        return saved;
      }
      const created = makeVisitorId();
      localStorage.setItem(VISITOR_KEY, created);
      state.visitorId = created;
      return created;
    } catch (err) {
      state.visitorId = makeVisitorId();
      return state.visitorId;
    }
  }

  async function request(path, options = {}) {
    const { method = 'GET', body, timeout = 10000 } = options;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(`${BASE}${path}`, {
        method,
        credentials: 'same-origin',
        headers: {
          'X-Visitor-Id': getVisitorId(),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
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
        const error = new Error(
          (data && data.error && data.error.message) || `Permintaan gagal (${response.status})`
        );
        error.status = response.status;
        error.code = (data && data.error && data.error.code) || 'HTTP_ERROR';
        error.fields = (data && data.error && data.error.fields) || null;
        throw error;
      }

      return data;
    } catch (err) {
      if (err.name === 'AbortError') {
        const timeoutError = new Error('Server tidak merespons. Silakan coba lagi.');
        timeoutError.code = 'TIMEOUT';
        throw timeoutError;
      }
      if (err instanceof TypeError && !err.status) {
        const networkError = new Error(
          'Tidak dapat terhubung ke server. Pastikan backend Wonderful Teritip sudah berjalan.'
        );
        networkError.code = 'NETWORK_ERROR';
        throw networkError;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async function init() {
    if (state.checked) return state.available;
    try {
      await request('/health', { timeout: 4000 });
      state.available = true;
    } catch (err) {
      state.available = false;
      console.warn('[TeritipAPI]', err.message);
    }
    state.checked = true;
    return state.available;
  }

  function firstErrorMessage(err, fallback) {
    if (err && err.fields) {
      const first = Object.values(err.fields)[0];
      if (first) return first;
    }
    return (err && err.message) || fallback || 'Terjadi kesalahan.';
  }

  const api = {
    init,
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    del: (path, options) => request(path, { ...options, method: 'DELETE' }),
    getVisitorId,
    firstErrorMessage,
    state,
  };

  Object.defineProperty(api, 'available', {
    get() {
      return state.available;
    },
  });

  return api;
})();
