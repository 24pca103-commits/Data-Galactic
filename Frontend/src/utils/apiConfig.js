export const PRODUCTION_API_URL = 'https://api.datagalactic.in';

/**
 * Resolve the backend API base URL for local development and production.
 * Uses VITE_API_BASE_URL when explicitly provided (ignoring localhost in production),
 * otherwise defaults to the local backend in dev or the Hostinger API in production.
 */
export function resolveApiBaseUrl() {
  const isBrowser = typeof window !== 'undefined';
  const isLocalHost =
    isBrowser &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  let rawUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();

  if (rawUrl.includes(',')) {
    const parts = rawUrl.split(',').map((s) => s.trim()).filter(Boolean);
    rawUrl = parts.find((p) => !p.includes(':5173') && !p.includes(':5174')) || parts[0] || '';
  }

  if (rawUrl.includes(':5173') || rawUrl.includes(':5174') || rawUrl.includes('#')) {
    rawUrl = '';
  }

  if (!isLocalHost && (rawUrl.includes('127.0.0.1') || rawUrl.includes('localhost'))) {
    rawUrl = '';
  }

  if (!rawUrl) {
    rawUrl = import.meta.env.DEV || isLocalHost ? 'http://127.0.0.1:5000' : PRODUCTION_API_URL;
  }

  return rawUrl.replace(/\/+$/, '');
}
