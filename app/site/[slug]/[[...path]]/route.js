import { hydrate } from '@/lib/hydrate';
import { buildInjectedScript } from '@/lib/inject';

const BACKEND = process.env.BACKEND_URL || 'http://localhost:5000/website-builder';

/**
 * Public serving endpoint for a MULTI-PAGE site. Hit via middleware rewrite from
 * https://<slug>.<sites-domain>/<path>.
 *
 *   /              -> /site/<slug>            -> home (index) page
 *   /about         -> /site/<slug>/about      -> the "about" page
 *
 * 1. Fetch the published HTML + settings + config for the requested page from the
 *    backend (Next Data Cache, tagged `site:<slug>`; busted on publish/settings/config change).
 * 2. Hydrate ALL placeholders live: {{TAG}} static values + sections from settings,
 *    {{SOCIAL_LINKS}} footer icons, and [TAG] catalog blocks from config.
 * 3. Inject analytics beacon + wire the lead form.
 * 4. Serve the final HTML document.
 *
 * Internal links between pages are root-relative ("/", "/about", …) so they map
 * straight back through the middleware to the right page.
 */
export async function GET(_request, { params }) {
  const { slug, path } = await params;
  const page = (Array.isArray(path) && path[0]) || 'index';

  // index -> base endpoint; named page -> /page/<name>.
  const endpoint =
    page === 'index'
      ? `${BACKEND}/public/sites/${encodeURIComponent(slug)}`
      : `${BACKEND}/public/sites/${encodeURIComponent(slug)}/page/${encodeURIComponent(page)}`;

  let payload;
  try {
    const res = await fetch(endpoint, {
      next: { revalidate: 60, tags: [`site:${slug}`] },
    });
    if (res.status === 404) return notFoundPage(slug, page);
    if (!res.ok) throw new Error(`backend ${res.status}`);
    payload = await res.json();
  } catch (err) {
    return new Response(errorPage(slug), { status: 502, headers: { 'Content-Type': 'text/html' } });
  }

  let html = hydrate(payload.html || '', payload.config || {}, payload.settings || {});

  // Inject runtime before </body> (fall back to appending).
  const script = buildInjectedScript(slug, page);
  if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `${script}</body>`);
  } else {
    html += script;
  }

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}

function shell(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${title}</title><script src="https://cdn.tailwindcss.com"></script></head>
  <body class="min-h-screen grid place-items-center bg-slate-50 text-slate-700 font-sans">${body}</body></html>`;
}

function notFoundPage(slug, page) {
  const where = page && page !== 'index' ? `page <b>/${page}</b> of <b>${slug}</b>` : `<b>${slug}</b>`;
  return new Response(
    shell('Page not found', `<div class="text-center"><h1 class="text-4xl font-bold">404</h1><p class="mt-2 text-slate-500">No published ${where}.</p></div>`),
    { status: 404, headers: { 'Content-Type': 'text/html' } }
  );
}

function errorPage(slug) {
  return shell('Temporarily unavailable', `<div class="text-center"><h1 class="text-3xl font-bold">We'll be right back</h1><p class="mt-2 text-slate-500">The site <b>${slug}</b> is temporarily unavailable.</p></div>`);
}
