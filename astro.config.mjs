// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.radioiqrabf.com',
  // 'ignore' permet de servir aussi les fichiers sans slash final (/media/*.webp, /podcast.xml, etc.).
  trailingSlash: 'ignore',
  // Site statique par défaut ; les pages d'administration et les pages
  // qui lisent le contenu éditable passent en rendu serveur (prerender=false).
  output: 'static',
  // Déploiement sur Vercel : les pages SSR tournent dans des fonctions serverless
  // et le contenu éditable est lu dans Neon (voir src/lib/db).
  adapter: vercel(),
  integrations: [sitemap()],
  // Nécessaire pour que Astro fasse confiance à Host et X-Forwarded-* derrière
  // le proxy HTTPS de Vercel lors de la vérification CSRF d'origine.
  security: {
    allowedDomains: [
      { protocol: 'https', hostname: 'www.radioiqrabf.com' },
      { protocol: 'https', hostname: 'radioiqrabf.com' },
      { protocol: 'https', hostname: 'radio-iqra-bf-site-neo.vercel.app' },
      { protocol: 'https', hostname: '*.vercel.app' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'http', hostname: '127.0.0.1' },
    ],
  },
});
