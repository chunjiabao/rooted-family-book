/* Translate interface nodes in place so language changes preserve forms and live calls. */
'use strict';
(function () {
  const storageKey = 'rooted_ui_language';
  const locales = { en: 'en-MY', zh: 'zh-Hans', ms: 'ms-MY' };
  const entries = new Map();
  const reverse = new Map();
  const templates = [];
  const normalize = value => String(value).replace(/\s+/g, ' ').trim();
  const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const row of globalThis.RootedMessages || []) {
    const source = normalize(row[0]);
    entries.set(source, row);
    for (const variant of row.slice(1)) reverse.set(normalize(variant), source);
    for (const form of new Set(row.map(normalize))) if (/\{\w+\}/.test(form)) {
      const names = [];
      const pattern = form.split(/(\{\w+\})/).map(part => {
        if (/^\{\w+\}$/.test(part)) { names.push(part.slice(1, -1)); return '(.+?)'; }
        return escapeRegex(part);
      }).join('');
      templates.push({ row, names, regex: new RegExp('^' + pattern + '$', 'u') });
    }
  }
  templates.sort((a, b) => b.row[0].length - a.row[0].length);
  const phrases = [...entries.keys()].filter(key => !key.includes('{') && key.length >= 28 && /[.!?。！？]$/.test(key)).sort((a, b) => b.length - a.length);
  function validLanguage(value) { return Object.hasOwn(locales, value) ? value : 'en'; }
  let language = 'en';
  try { language = validLanguage(globalThis.localStorage?.getItem(storageKey)); } catch {}
  function target(row, lang) { return lang === 'en' ? row[3] || row[0] : row[lang === 'zh' ? 1 : 2]; }
  function translate(value, lang = language) {
    lang = validLanguage(lang);
    const input = String(value ?? '');
    const text = normalize(input);
    const source = entries.has(text) ? text : reverse.get(text) || text;
    const exact = entries.get(source);
    let result = exact ? target(exact, lang) : null;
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
      result = target(entries.get(prefix), lang) + ' ' + translate(text.slice(prefix.length + 1), lang);
    }
    return (input.match(/^\s*/)?.[0] || '') + result + (input.match(/\s*$/)?.[0] || '');
  }
  const textRecords = new WeakMap();
  const attributeRecords = new WeakMap();
  const skip = 'script,style,textarea,svg,[data-i18n-skip],.orig,.trans,.tline,.ln .t,.mem2,.cl,.scene,.tt b,.cover h2,.intro h2,.mem,.cap h2,.call-question>p:not([class]):not([data-i18n-sample]),.timeline-entry article h2,select[name=person] option,select[data-discovery-person] option,select[name=par] option,select[name=sp] option,#who option,#tUserName,#tBook,.pc b';
  function translateText(node) {
    if (!node.parentElement || node.parentElement.closest(skip) || node.parentElement.matches('.who2 .nm') || !/\p{L}/u.test(node.data)) return;
    let record = textRecords.get(node);
    if (!record || node.data !== record.rendered) record = { source: node.data };
    // Options without explicit values must retain the values expected by forms.
    if (node.parentElement.tagName === 'OPTION' && !node.parentElement.hasAttribute('value')) node.parentElement.setAttribute('value', node.parentElement.value);
    record.rendered = translate(record.source);
    textRecords.set(node, record);
    if (node.data !== record.rendered) node.data = record.rendered;
  }
  function translateAttributes(element) {
    if (element.closest('[data-i18n-skip]')) return;
    let records = attributeRecords.get(element);
    if (!records) { records = {}; attributeRecords.set(element, records); }
    for (const name of ['placeholder', 'title', 'aria-label']) {
      const current = element.getAttribute(name);
      if (current === null) continue;
      let record = records[name];
      if (!record || current !== record.rendered) record = { source: current };
      record.rendered = translate(record.source);
      records[name] = record;
      if (current !== record.rendered) element.setAttribute(name, record.rendered);
    }
  }
  function apply(root = document.body) {
    if (root.nodeType === 3) { translateText(root); return; }
    if (root.nodeType !== 1 || root.closest(skip)) return;
    translateAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateText(node);
    root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(translateAttributes);
    root.querySelectorAll('time[datetime]').forEach(element => {
      const formatted = formatDate(element.dateTime);
      if (element.textContent !== formatted) element.textContent = formatted;
    });
  }
  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(locales[language]);
  }
  function setLanguage(value) {
    language = validLanguage(value);
    try { localStorage.setItem(storageKey, language); } catch {}
    document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language;
    document.documentElement.dataset.uiLanguage = language;
    document.querySelectorAll('[data-ui-language]').forEach(select => select.value = language);
    apply();
    window.dispatchEvent(new CustomEvent('rooted:languagechange', { detail: { language } }));
  }
  globalThis.I18n = { translate, validLanguage, getLanguage: () => language, setLanguage, formatDate,
    locale: () => locales[language], speechLanguage: () => ({ en: 'en-MY', zh: 'zh-CN', ms: 'ms-MY' })[language], apply };
  if (typeof document === 'undefined') return;
  document.addEventListener('change', e => {
    if (e.target.matches('[data-ui-language]')) setLanguage(e.target.value);
  });
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') translateText(record.target);
      if (record.type === 'attributes') translateAttributes(record.target);
      if (record.type === 'childList') for (const node of record.addedNodes) apply(node);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
  setLanguage(language);
})();
