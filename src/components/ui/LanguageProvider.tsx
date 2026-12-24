"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AutoI18n } from "@/components/ui/AutoI18n";
import {
  applyLangToDom,
  LANG_EVENT,
  readStoredLang,
  saveAndApplyLang,
  STORAGE_LANG,
  translations,
  type Language,
  type TranslationDict,
} from "@/lib/i18n";

type LanguageContextValue = {
  lang: Language;
  setLang: (next: Language) => void;
  dict: TranslationDict;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "id",
  setLang: () => {},
  dict: translations.id,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>("id");

  useEffect(() => {
    const initial = readStoredLang();
    setLangState(initial);
    applyLangToDom(initial);

    function onLangChange(event: Event) {
      const next = (event as CustomEvent<Language>).detail;
      if (next === "en" || next === "id") {
        setLangState(next);
      } else {
        setLangState(readStoredLang());
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_LANG) {
        const next = readStoredLang();
        setLangState(next);
        applyLangToDom(next);
      }
    }

    window.addEventListener(LANG_EVENT, onLangChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LANG_EVENT, onLangChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    saveAndApplyLang(next);
  }, []);

  const value = useMemo(
    () => ({ lang, setLang, dict: translations[lang] }),
    [lang, setLang],
  );

  return (
    <LanguageContext.Provider value={value}>
      <AutoI18n />
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
