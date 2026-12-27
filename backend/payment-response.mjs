import { json } from './plan.mjs';

export function isNavigation(request) {
  return request.headers.get('sec-fetch-mode') === 'navigate' || /\btext\/html\b/i.test(request.headers.get('accept') || '');
}

export function redirect(location, status = 302) {
  return new Response(null, { status, headers: { Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' } });
}

export function unavailable(request, error, location, status = 503) {
  return isNavigation(request) ? redirect(location) : json({ error }, status);
}
