'use client';

import React, { useState, useEffect, createContext, useContext, useCallback, ReactNode } from 'react';
import enMaster from '../modules/learning-module/i18n/en.json';

const englishToKeyMap: Record<string, string> = {};
Object.entries(enMaster).forEach(([key, value]) => {
  if (typeof value === 'string') {
    englishToKeyMap[value.toLowerCase().trim()] = key;
  }
});

export interface Language {
  code: string;
  name: string;
}

interface TranslationContextType {
  currentLang: string;
  setCurrentLang: (lang: string) => void;
  languages: Language[];
  t: (text: string, replacements?: Record<string, string | number>) => string;
  isLoading: boolean;
}

const TranslationContext = createContext<TranslationContextType | null>(null);

export function useTranslation() {
  const ctx = useContext(TranslationContext);
  if (!ctx) throw new Error('useTranslation must be inside TranslationProvider');
  return ctx;
}

export const LANGUAGES: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh-CN', name: '简体中文' },
  { code: 'zh-TW', name: '繁體中文' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' },
  { code: 'ar', name: 'العربية' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'bn', name: 'বাংলা' },
  { code: 'id', name: 'Bahasa Indonesia' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'vi', name: 'Tiếng Việt' },
  { code: 'it', name: 'Italiano' },
  { code: 'pl', name: 'Polski' },
  { code: 'th', name: 'ไทย' },
  { code: 'tl', name: 'Filipino / Tagalog' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'sv', name: 'Svenska' },
  { code: 'no', name: 'Norsk' },
  { code: 'da', name: 'Dansk' },
  { code: 'fi', name: 'Suomi' },
  { code: 'cs', name: 'Čeština' },
  { code: 'el', name: 'Ελληνικά' },
  { code: 'ro', name: 'Română' },
  { code: 'hu', name: 'Magyar' },
  { code: 'uk', name: 'Українська' },
  { code: 'he', name: 'עברית' },
  { code: 'ms', name: 'Bahasa Melayu' },
  { code: 'ta', name: 'தமிழ்' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'ur', name: 'اردو' }
];

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [currentLang, setCurrentLangState] = useState('en');
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);

  const loadTranslations = useCallback(async (lang: string) => {
    setIsLoading(true);
    try {
      let filename = lang;
      if (lang === 'zh-cn') filename = 'zh-CN';
      if (lang === 'zh-tw') filename = 'zh-TW';

      // Load dynamically from the isolated module folder inside Vite project structure
      const module = await import(`../modules/learning-module/i18n/${filename}.json`);
      setTranslations(module.default || module);

      // Update document direction for RTL support
      const isRtl = ['ar', 'he', 'ur'].includes(lang.toLowerCase());
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    } catch (err) {
      console.error(`Failed to load translations for ${lang}:`, err);
      // Fallback to English
      if (lang !== 'en') {
        try {
          const enModule = await import('../modules/learning-module/i18n/en.json');
          setTranslations(enModule.default || enModule);
          document.documentElement.dir = 'ltr';
        } catch (enErr) {
          console.error('Failed to load fallback en translations:', enErr);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang')?.toLowerCase();

    // Validate if the language exists in our supported list
    const foundLang = LANGUAGES.find(l => l.code.toLowerCase() === langParam);
    const initialLang = foundLang ? foundLang.code : 'en';

    setCurrentLangState(initialLang);
    loadTranslations(initialLang);
  }, [loadTranslations]);

  const setCurrentLang = useCallback(async (lang: string) => {
    setCurrentLangState(lang);
    await loadTranslations(lang);

    const url = new URL(window.location.href);
    if (lang === 'en') {
      url.searchParams.delete('lang');
    } else {
      url.searchParams.set('lang', lang);
    }
    window.history.replaceState({}, '', url.toString());
  }, [loadTranslations]);

  const t = useCallback((text: string, replacements?: Record<string, string | number>): string => {
    if (!text) return '';

    // 1. Direct lookup in translations dictionary
    let raw = translations[text];

    // 2. Lookup in the reverse master English map (English value to key)
    if (raw === undefined) {
      const lookupKey = text.toLowerCase().trim();
      const mappedKey = englishToKeyMap[lookupKey];
      if (mappedKey && translations[mappedKey] !== undefined) {
        raw = translations[mappedKey];
      }
    }

    // 3. Fallback: normalize key to snake_case on the fly
    if (raw === undefined) {
      const normalizedKey = text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      if (translations[normalizedKey] !== undefined) {
        raw = translations[normalizedKey];
      }
    }

    // 4. Default fallback: keep original text
    if (raw === undefined) {
      raw = text;
    }

    // Decode common HTML entities
    raw = raw
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');

    // Apply template replacements
    if (replacements) {
      Object.entries(replacements).forEach(([key, value]) => {
        raw = raw.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), String(value));
      });
    }

    return raw;
  }, [translations]);

  return (
    <TranslationContext.Provider value={{ currentLang, setCurrentLang, languages: LANGUAGES, t, isLoading }}>
      {children}
    </TranslationContext.Provider>
  );
}
