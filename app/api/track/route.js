const BACKEND = process.env.BACKEND_URL || 'http://localhost:5000/website-builder';

/**
 * Forward a view beacon to the backend analytics API.
 *
 * The browser beacon carries client-only signals (referrer/language/timezone/
 * screen/viewport/page). Here — on the server, where we can see the real visitor
 * request — we add the user-agent and client IP, then forward everything in
 * `meta`. The backend parses the UA -> device/os/browser and the IP -> geo.
 */
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (!body?.slug) return Response.json({ error: 'slug required' }, { status: 400 });

  const xff = request.headers.get('x-forwarded-for') || '';
  const ip = xff.split(',')[0].trim();

  const meta = {
    ua: request.headers.get('user-agent') || '',
    ip,
    referrer: body.referrer || request.headers.get('referer') || '',
    language: body.language || '',
    timezone: body.timezone || '',
    screen: body.screen || '',
    viewport: body.viewport || '',
  };

  try {
    const res = await fetch(`${BACKEND}/public/analytics/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: body.slug, page: body.page || 'index', meta }),
    });
    return Response.json({ ok: res.ok }, { status: res.ok ? 202 : res.status });
  } catch {
    return Response.json({ ok: false }, { status: 502 });
  }
}
