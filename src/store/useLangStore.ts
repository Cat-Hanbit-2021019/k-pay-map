import { create } from 'zustand';
import type { LangCode } from '@/lib/i18n';

const LANG_STORAGE_KEY = 'kpay_lang';

interface LangState {
  lang: LangCode;
  initLang: () => void;
  setLang: (lang: LangCode) => void;
}

function detectBrowserLang(): LangCode {
  if (typeof navigator === 'undefined') return 'en';
  const raw = navigator.language.toLowerCase();
  if (raw.startsWith('ko')) return 'ko';
  if (raw.startsWith('ja')) return 'ja';
  if (raw.startsWith('zh')) return 'zh';
  return 'en';
}

export const useLangStore = create<LangState>((set) => ({
  lang: 'en',

  initLang: () => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as LangCode | null;
    if (saved === 'en' || saved === 'ja' || saved === 'zh' || saved === 'ko') {
      set({ lang: saved });
      return;
    }
    const detected = detectBrowserLang();
    set({ lang: detected });
  },

  setLang: (lang) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
    set({ lang });
  },
}));