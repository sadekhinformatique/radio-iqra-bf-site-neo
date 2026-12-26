import { db } from './config';
import { ensureSchema } from './schema';

/**
 * Paire clé/valeur JSON : c'est le successeur des fichiers `data/*.json`
 * de l'ancien site. Deux modes :
 *  - `DATABASE_URL` définie (production Vercel + Neon) → table `kv` ;
 *  - sinon (tests, dev local sans base) → fichiers sur disque, comme avant.
 */

/** Vrai quand la base Neon est configurée (sinon on retombe sur les fichiers). */
export function useDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/** Lit une valeur JSON ; `fallback` si la clé est absente. */
export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  await ensureSchema();
  const rows = await db()`SELECT value FROM kv WHERE key = ${key}`;
  if (rows.length === 0) return fallback;
  return rows[0].value as T;
}

/** Enregistre (ou remplace) une valeur JSON. */
export async function kvSet(key: string, value: unknown): Promise<void> {
  await ensureSchema();
  await db()`
    INSERT INTO kv (key, value, updated_at)
    VALUES (${key}, ${JSON.stringify(value)}::jsonb, now())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
  `;
}
