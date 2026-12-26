import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { getDataDir } from './content';
import { db } from './db/config';
import { useDatabase } from './db/kv';
import { ensureSchema } from './db/schema';

/** Journal d'audit minimal des actions d'administration (table `audit` ou fichier JSONL). */

export interface AuditEntry {
  at: string;
  actor: string;
  action: string;
  detail?: string;
  ip?: string;
}

const AUDIT_FILE = 'audit.log';

export async function appendAudit(entry: Omit<AuditEntry, 'at'>): Promise<void> {
  try {
    const at = new Date().toISOString();
    if (useDatabase()) {
      await ensureSchema();
      await db()`
        INSERT INTO audit (at, actor, action, detail, ip)
        VALUES (${at}, ${entry.actor}, ${entry.action}, ${entry.detail ?? null}, ${entry.ip ?? null})
      `;
      return;
    }
    const directory = getDataDir();
    await mkdir(directory, { recursive: true });
    const line = JSON.stringify({ at, ...entry });
    await appendFile(path.join(directory, AUDIT_FILE), `${line}\n`, 'utf8');
  } catch {
    // Le journal ne doit jamais bloquer une action métier.
  }
}

export async function readAudit(limit = 20): Promise<AuditEntry[]> {
  try {
    if (useDatabase()) {
      await ensureSchema();
      const rows = await db()`
        SELECT at, actor, action, detail, ip
        FROM audit
        ORDER BY seq DESC
        LIMIT ${limit}
      `;
      return rows.map((row) => ({
        at: new Date(row.at as string).toISOString(),
        actor: String(row.actor),
        action: String(row.action),
        ...(row.detail ? { detail: String(row.detail) } : {}),
        ...(row.ip ? { ip: String(row.ip) } : {}),
      }));
    }
    const raw = await readFile(path.join(getDataDir(), AUDIT_FILE), 'utf8');
    return raw
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .slice(-limit)
      .reverse()
      .map((line) => {
        try {
          return JSON.parse(line) as AuditEntry;
        } catch {
          return null;
        }
      })
      .filter((entry): entry is AuditEntry => entry !== null);
  } catch {
    return [];
  }
}
