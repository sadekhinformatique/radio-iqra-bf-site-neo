import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

/**
 * Le projet `neo` utilise le driver HTTP de Neon (`neon()`), qui exécute chaque
 * requête via une requête fetch vers l'API serverless : aucun socket TCP
 * persistant, donc compatible avec les fonctions serverless éphémères de Vercel.
 * L'endpoint est dérivé automatiquement de l'hôte de la chaîne de connexion.
 */
export type Sql = NeonQueryFunction<false, false>;

let sql: Sql | null = null;

/** Instance partagée du client HTTP Neon (une seule par processus). */
export function db(): Sql {
  if (sql) return sql;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL manquante : ajoutez la chaîne de connexion Neon dans les variables de Vercel.',
    );
  }
  sql = neon(url);
  return sql;
}
