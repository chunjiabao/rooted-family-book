/* i18n: port of i18n.js + messages.js. en/zh/ms UI dictionary with the same keys,
   translate() with exact/phrase/template matching, plus a small React context. */
import { createContext, useContext } from 'react';
import { RootedMessages } from './messages';
import type { Lang } from '../types';

const storageKey = 'rooted_ui_language';
export const locales: Record<Lang, string> = { en: 'en-MY', zh: 'zh-Hans', ms: 'ms-MY' };
const entries = new Map<string, string[]>();
const reverse = new Map<string, string>();
const templates: { row: string[]; names: string[]; regex: RegExp }[] = [];
const normalize = (value: string) => String(value).replace(/\s+/g, ' ').trim();
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const row of RootedMessages || []) {
  const source = normalize(row[0]);
  entries.set(source, row);
  for (const variant of row.slice(1)) reverse.set(normalize(variant), source);
  for (const form of new Set(row.map(normalize))) if (/\{\w+\}/.test(form)) {
    const names: string[] = [];
    const pattern = form.split(/(\{\w+\})/).map(part => {
      if (/^\{\w+\}$/.test(part)) { names.push(part.slice(1, -1)); return '(.+?)'; }
      return escapeRegex(part);
    }).join('');
    templates.push({ row, names, regex: new RegExp('^' + pattern + '$', 'u') });
  }
}
templates.sort((a, b) => b.row[0].length - a.row[0].length);
const phrases = [...entries.keys()].filter(key => !key.includes('{') && key.length >= 28 && /[.!?。！？]$/.test(key)).sort((a, b) => b.length - a.length);

export function validLanguage(value: string | null | undefined): Lang {
  return value === 'zh' || value === 'ms' || value === 'en' ? value : 'en';
}
let language: Lang = 'en';
try { language = validLanguage(globalThis.localStorage?.getItem(storageKey)); } catch { /* ignore */ }

function target(row: string[], lang: Lang) { return lang === 'en' ? row[3] || row[0] : row[lang === 'zh' ? 1 : 2]; }
export function translate(value: string | undefined | null, lang: Lang = language): string {
  lang = validLanguage(lang);
  const input = String(value ?? '');
  const text = normalize(input);
  const source = entries.has(text) ? text : reverse.get(text) || text;
  const exact = entries.get(source);
  let result: string | null = exact ? target(exact, lang) : null;
  if (result === null) for (const template of templates) {
    const match = template.regex.exec(source);
    if (!match) continue;
    const values = Object.fromEntries(template.names.map((name, i) => [name, match[i + 1]]));
    result = target(template.row, lang).replace(/\{(\w+)\}/g, (_, name) => values[name]);
    break;
  }
  if (result === null) {
    const prefix = phrases.find(key => text.startsWith(key + ' '));
    if (!prefix) return input;
    result = target(entries.get(prefix)!, lang) + ' ' + translate(text.slice(prefix.length + 1), lang);
  }
  return (input.match(/^\s*/)?.[0] || '') + result + (input.match(/\s*$/)?.[0] || '');
}
export function formatDate(value: string | number) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(locales[language]);
}
export function setLanguage(value: string) {
  language = validLanguage(value);
  try { localStorage.setItem(storageKey, language); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('rooted:languagechange', { detail: { language } }));
}
export const getLanguage = () => language;
export const speechLanguage = (): string => ({ en: 'en-MY', zh: 'zh-CN', ms: 'ms-MY' })[language];

interface I18nCtx { lang: Lang; setLang: (l: string) => void; t: (s: string | undefined | null) => string }
export const I18nContext = createContext<I18nCtx>({ lang: 'en', setLang: () => {}, t: s => String(s ?? '') });
export const useI18n = () => useContext(I18nContext);
