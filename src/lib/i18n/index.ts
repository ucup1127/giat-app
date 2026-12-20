import { en } from "./en";
import { id } from "./id";
import type { Dictionary, Locale } from "./types";

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "giat_locale";
export const LOCALE_STORAGE_KEY = "giat_locale";

const dictionaries: Record<Locale, Dictionary> = { id, en };

export function isValidLocale(value: string | undefined | null): value is Locale {
  return value === "id" || value === "en";
}

export function resolveLocale(value: string | undefined | null): Locale {
  return isValidLocale(value) ? value : DEFAULT_LOCALE;
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

export type { Dictionary, Locale };
