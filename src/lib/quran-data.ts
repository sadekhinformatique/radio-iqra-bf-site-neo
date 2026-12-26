import { readFileSync } from 'node:fs';

import quranRaw from '../server/quran.json?raw';

/** Accès serveur aux textes coraniques (arabe + traduction française). */

export interface QuranVerse {
  number: number;
  ar: string;
  fr: string;
}

export interface QuranSurah {
  number: number;
  nameAr: string;
  nameFr: string;
  subtitleFr: string;
  verseCount: number;
  bismillahAr: string;
  bismillahFr: string;
  verses: QuranVerse[];
}

interface QuranData {
  generatedAt: string;
  totalVerses: number;
  surahs: QuranSurah[];
}

let cache: QuranData | null = null;

/**
 * Le fichier est intégré au bundle par Vite (`?raw`) : sur Vercel, la fonction
 * serverless n'a pas accès aux fichiers du dépôt, seulement à son propre bundle.
 * `QURAN_DATA_PATH` reste possible pour une source externe.
 */
function quranSource(): string {
  if (process.env.QURAN_DATA_PATH) return readFileSync(process.env.QURAN_DATA_PATH, 'utf8');
  return quranRaw;
}

function titleCase(value: string): string {
  return value
    .toLocaleLowerCase('fr-FR')
    .replace(/(^|[\s\-–/])(\p{L})/gu, (_match, separator: string, letter: string) => {
      return `${separator}${letter.toLocaleUpperCase('fr-FR')}`;
    });
}

function load(): QuranData {
  if (cache) return cache;
  const parsed = JSON.parse(quranSource()) as QuranData;
  if (!Array.isArray(parsed.surahs) || parsed.surahs.length !== 114) {
    throw new Error('Données coraniques invalides : 114 sourates attendues.');
  }
  parsed.surahs = parsed.surahs.map((surah) => ({
    ...surah,
    nameFr: titleCase(surah.nameFr),
    subtitleFr: titleCase(surah.subtitleFr),
  }));
  cache = parsed;
  return parsed;
}

export function allSurahs(): QuranSurah[] {
  return load().surahs;
}

export function totalVerses(): number {
  return load().totalVerses;
}

export function findSurah(number: number): QuranSurah | undefined {
  return load().surahs.find((surah) => surah.number === number);
}

export function findVerse(
  surahNumber: number,
  verseNumber: number,
): { surah: QuranSurah; verse: QuranVerse } | undefined {
  const surah = findSurah(surahNumber);
  const verse = surah?.verses.find((entry) => entry.number === verseNumber);
  return surah && verse ? { surah, verse } : undefined;
}

/** Verset précédent/suivant dans tout le Coran, ou null aux extrémités. */
export function adjacentVerse(
  surahNumber: number,
  verseNumber: number,
  delta: 1 | -1,
): { surah: number; verse: number } | null {
  const surahs = load().surahs;
  const index = surahs.findIndex((surah) => surah.number === surahNumber);
  const surah = surahs[index];
  if (!surah) return null;
  if (delta === 1) {
    if (verseNumber < surah.verseCount) return { surah: surahNumber, verse: verseNumber + 1 };
    const next = surahs[index + 1];
    return next ? { surah: next.number, verse: 1 } : null;
  }
  if (verseNumber > 1) return { surah: surahNumber, verse: verseNumber - 1 };
  const previous = surahs[index - 1];
  return previous ? { surah: previous.number, verse: previous.verseCount } : null;
}

/** Toutes les paires sourate/verset, pour générer le quiz. */
export function allVerseEntries(): { surah: number; verse: number; ar: string; fr: string }[] {
  return load().surahs.flatMap((surah) =>
    surah.verses.map((verse) => ({
      surah: surah.number,
      verse: verse.number,
      ar: verse.ar,
      fr: verse.fr,
    })),
  );
}

export interface DailyVerseEntry {
  surah: number;
  verse: number;
  surahNameFr: string;
  surahNameAr: string;
  ar: string;
  fr: string;
}

/** Verset du jour, choisi de façon déterministe à partir de la date (UTC). */
export function dailyVerse(date: Date = new Date()): DailyVerseEntry | null {
  const pool = allVerseEntries().filter(
    (entry) =>
      entry.ar.trim().length > 0 &&
      entry.fr.trim().length >= 20 &&
      entry.fr.trim().length <= 320,
  );
  if (pool.length === 0) return null;
  const day = Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000,
  );
  const entry = pool[((day % pool.length) + pool.length) % pool.length];
  const surah = findSurah(entry.surah);
  return {
    surah: entry.surah,
    verse: entry.verse,
    surahNameFr: surah?.nameFr ?? `Sourate ${entry.surah}`,
    surahNameAr: surah?.nameAr ?? '',
    ar: entry.ar,
    fr: entry.fr,
  };
}
