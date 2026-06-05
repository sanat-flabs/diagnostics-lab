import { NextResponse } from 'next/server';

/**
 * Subdomain -> slug routing (PRD §4.2, §16).
 *
 * Extracts the lab slug from the Host header (everything to the left of the
 * configured SITES_DOMAIN) and rewrites the request to /site/<slug>, so a
 * visit to https://ayushlabs.<sites-domain>/ renders the ayushlabs site.
 *
 * Works locally with lvh.me (any *.lvh.me resolves to 127.0.0.1).
 */
const SITES_DOMAIN = process.env.SITES_DOMAIN || 'lvh.me:3001';
const baseHost = SITES_DOMAIN.split(':')[0]; // strip port for comparison

export function middleware(request) {
  const url = request.nextUrl;

  // Never rewrite Next internals or our proxy API routes.
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/_next') || url.pathname.startsWith('/site')) {
    return NextResponse.next();
  }

  const host = (request.headers.get('host') || '').split(':')[0];

  // Determine the subdomain relative to the base host.
  let slug = null;
  if (host !== baseHost && host.endsWith(`.${baseHost}`)) {
    slug = host.slice(0, -(`.${baseHost}`.length));
  }
  // Strip a leading "www".
  if (slug === 'www') slug = null;

  if (slug) {
    const rewritten = url.clone();
    // Preserve the path so multi-page sites resolve: "/" -> home, "/about" ->
    // the about page. /site/<slug>/<...path> is handled by the catch-all route.
    const sub = url.pathname.replace(/^\/+|\/+$/g, ''); // trim slashes
    rewritten.pathname = sub ? `/site/${slug}/${sub}` : `/site/${slug}`;
    return NextResponse.rewrite(rewritten);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
