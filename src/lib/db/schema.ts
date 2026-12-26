import { db } from './config';

/**
 * Schéma minimal de la base `neo` : tout ce qui, sur l'ancien site, vivait sur
 * le disque du serveur (annonces, contact, TOTP, médias, journal d'audit).
 * Les textes figés (Coran, index audio) restent des fichiers du dépôt.
 *
 * Les instructions sont écrites en gabarits littéraux : le driver HTTP de Neon
 * n'exécute pas `sql.unsafe()` sans paramètres.
 */

let ready: Promise<void> | null = null;

/** Crée les tables si elles n'existent pas (une seule fois par processus). */
export function ensureSchema(): Promise<void> {
  ready ??= (async () => {
    const sql = db();
    await sql`
      CREATE TABLE IF NOT EXISTS kv (
        key        text PRIMARY KEY,
        value      jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS media (
        url        text PRIMARY KEY,
        filename   text NOT NULL,
        mime       text NOT NULL,
        bytes      integer NOT NULL,
        width      integer,
        height     integer,
        kind       text NOT NULL DEFAULT 'image',
        data       bytea NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS audit (
        seq    bigserial PRIMARY KEY,
        at     timestamptz NOT NULL,
        actor  text NOT NULL,
        action text NOT NULL,
        detail text,
        ip     text
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS audit_at_idx ON audit (at DESC)`;
  })();
  return ready;
}
