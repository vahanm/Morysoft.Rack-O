// The studio languages (STUDIO.md): English defines the keys, every other language has them all
// (tests/i18n.test.ts). The first launch follows the device; a choice in Settings is kept on this device.
import { effect, signal } from '@preact/signals';
import { de } from './lang/de.ts';
import { en, type Key, type Messages } from './lang/en.ts';
import { es } from './lang/es.ts';
import { hy } from './lang/hy.ts';
import { it } from './lang/it.ts';
import { ru } from './lang/ru.ts';

export type { Key };
export { en };

/** In the order Settings lists them: each by its own name, with the English name under it. */
export const LANGUAGES = [
  { code: 'en', name: 'English', english: 'English' },
  { code: 'ru', name: 'Русский', english: 'Russian' },
  { code: 'hy', name: 'Հայերեն', english: 'Armenian' },
  { code: 'es', name: 'Español', english: 'Spanish' },
  { code: 'it', name: 'Italiano', english: 'Italian' },
  { code: 'de', name: 'Deutsch', english: 'German' },
] as const;
export type Lang = (typeof LANGUAGES)[number]['code'];

const texts: Record<Lang, Messages> = { en, ru, hy, es, it, de };
const KEY = 'rungly.lang';

function deviceLanguage(): Lang {
  const wanted = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of wanted) {
    const code = tag?.toLowerCase().split('-')[0];
    if (code && code in texts) return code as Lang;
  }
  return 'en';
}

function saved(): Lang | null {
  try {
    const value = localStorage.getItem(KEY);
    return value && value in texts ? (value as Lang) : null;
  } catch { return null; }
}

export const lang = signal<Lang>(saved() ?? deviceLanguage());

export function setLang(code: Lang): void {
  lang.value = code;
  try { localStorage.setItem(KEY, code); } catch { /* kept for this visit only */ }
}

if (typeof document !== 'undefined') effect(() => { document.documentElement.lang = lang.value; });

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  const text = texts[lang.value][key] ?? en[key];
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

/** An API reason or Firebase error code as a sentence. */
export function errorText(reason: string): string {
  const key = `err_${reason}` as Key;
  if (key in en) return t(key);
  if (/wrong-password|invalid-credential|user-not-found|invalid-login/.test(reason)) return t('err_auth');
  if (reason.includes('email-already-in-use')) return t('err_auth_exists');
  if (reason.includes('weak-password')) return t('err_auth_weak');
  if (reason.includes('invalid-email')) return t('err_auth_email');
  return t('err_generic');
}
