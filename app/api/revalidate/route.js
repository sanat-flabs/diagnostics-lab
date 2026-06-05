import { revalidateTag } from 'next/cache';

/**
 * On-demand ISR revalidation endpoint (PRD §8.7, §11). The backend calls this
 * (signed with REVALIDATE_SECRET) after publish or config change to bust the
 * cached payload for a slug.
 */
const SECRET = process.env.REVALIDATE_SECRET || 'dev-revalidate-secret';

export async function POST(request) {
  const secret = request.headers.get('x-revalidate-secret');
  if (secret !== SECRET) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { slug } = await request.json().catch(() => ({}));
  if (!slug) return Response.json({ error: 'slug required' }, { status: 400 });

  revalidateTag(`site:${slug}`);
  return Response.json({ revalidated: true, slug });
}
