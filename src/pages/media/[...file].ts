import type { APIRoute } from 'astro';

import { isMediaFileName, readMedia } from '../../lib/media';

export const prerender = false;

/** Images (WebP) et pièces jointes des annonces, lues dans Neon (ou sur disque en dev). */
export const GET: APIRoute = async ({ params }) => {
  const file = params.file ?? '';
  if (!isMediaFileName(file)) {
    return new Response('Fichier introuvable.', { status: 404 });
  }

  try {
    const media = await readMedia(file);
    if (!media) return new Response('Fichier introuvable.', { status: 404 });
    const headers: Record<string, string> = {
      'Content-Type': media.mime,
      'Content-Length': String(media.data.byteLength),
      'Cache-Control': 'public, max-age=31536000, immutable',
    };
    if (file.endsWith('.webp')) {
      headers['Content-Disposition'] = 'inline';
    } else {
      headers['Content-Disposition'] = `inline; filename="${file}"`;
    }
    return new Response(new Uint8Array(media.data), { headers });
  } catch (error) {
    console.error('[media] Lecture impossible:', error);
    return new Response('Fichier introuvable.', { status: 404 });
  }
};
