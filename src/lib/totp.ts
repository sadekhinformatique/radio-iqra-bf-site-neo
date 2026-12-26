import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as OTPAuth from 'otpauth';
import { z } from 'zod';

import { getDataDir } from './content';
import { kvGet, kvSet, useDatabase } from './db/kv';

/** Second facteur TOTP (application d'authentification), stocké sur le volume. */

const ISSUER = 'RADIO IQRA BF';
const LABEL = 'admin';
const AUTH_FILE = 'auth.json';

const TotpFileSchema = z.object({
  totpSecret: z.string().min(16).nullable(),
});

export interface TotpState {
  totpSecret: string | null;
}

const EMPTY: TotpState = { totpSecret: null };

export async function readTotpState(): Promise<TotpState> {
  try {
    if (useDatabase()) {
      const stored = await kvGet<unknown>(AUTH_FILE, null);
      const parsed = TotpFileSchema.safeParse(stored);
      return parsed.success ? parsed.data : EMPTY;
    }
    const raw = await readFile(path.join(getDataDir(), AUTH_FILE), 'utf8');
    const parsed = TotpFileSchema.safeParse(JSON.parse(raw) as unknown);
    return parsed.success ? parsed.data : EMPTY;
  } catch {
    return EMPTY;
  }
}

export async function saveTotpSecret(secret: string | null): Promise<void> {
  const value = TotpFileSchema.parse({ totpSecret: secret });
  if (useDatabase()) {
    await kvSet(AUTH_FILE, value);
    return;
  }
  const directory = getDataDir();
  await mkdir(directory, { recursive: true });
  const target = path.join(directory, AUTH_FILE);
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  try {
    await rename(temp, target);
  } catch {
    await unlink(target).catch(() => undefined);
    await rename(temp, target);
  }
}

export function generateTotpSecret(): string {
  return new OTPAuth.Secret({ size: 20 }).base32;
}

function buildTotp(secret: string): OTPAuth.TOTP {
  return new OTPAuth.TOTP({
    issuer: ISSUER,
    label: LABEL,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
}

/** URI otpauth:// à encoder en QR code pour l'application d'authentification. */
export function totpUri(secret: string): string {
  return buildTotp(secret).toString();
}

/** Vérifie un code à 6 chiffres, avec une tolérance d'une période. */
export function verifyTotp(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  try {
    return buildTotp(secret).validate({ token: code, window: 1 }) !== null;
  } catch {
    return false;
  }
}
