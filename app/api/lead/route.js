const BACKEND = process.env.BACKEND_URL || 'http://localhost:5000/website-builder';

/** Forward a lead submission to the backend public API (PRD Flow G). */
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (!body?.slug) return Response.json({ error: 'slug required' }, { status: 400 });

  const xff = request.headers.get('x-forwarded-for') || '';
  const meta = {
    ua: request.headers.get('user-agent') || '',
    ip: xff.split(',')[0].trim(),
    referrer: request.headers.get('referer') || '',
  };

  try {
    const res = await fetch(`${BACKEND}/public/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: body.slug, page: body.page || 'index', formData: body.formData || {}, source: 'website', meta }),
    });
    const data = await res.json().catch(() => ({}));
    return Response.json(data, { status: res.status });
  } catch {
    return Response.json({ error: 'upstream unavailable' }, { status: 502 });
  }
}
