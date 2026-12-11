"use client";

import React, { createContext, useContext, useEffect, useState, useTransition } from "react";
import { en } from "@/i18n/dictionaries/en";
import { hi } from "@/i18n/dictionaries/hi";
import { mr } from "@/i18n/dictionaries/mr";
import type { Dictionary } from "@/i18n/types";
import type { Locale } from "@/types/los";

const LOCALE_STORAGE_KEY = "mghf-locale-v1";

const DICTIONARIES: Record<Locale, Dictionary> = { en, hi, mr };

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Dictionary;
  isSwitching: boolean;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === "en" || saved === "hi" || saved === "mr") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage access errors in private contexts
    }
  }, []);

  const setLocale = (next: Locale) => {
    startTransition(() => {
      setLocaleState(next);
      if (typeof document !== "undefined") {
        document.documentElement.lang = next;
      }
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
    });
  };

  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale,
        t: DICTIONARIES[locale],
        isSwitching: isPending,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useTranslation(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useTranslation must be used within LocaleProvider");
  }
  return ctx;
}
