import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

function preference(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function usePreference(key: string, fallback: boolean, yes: string, no: string) {
  const [value, setValue] = useState(() => {
    const saved = preference(key);
    return saved ? saved === yes : fallback;
  });
  return [value, () => {
    setValue(!value);
    try { localStorage.setItem(key, value ? no : yes); } catch { /* Session only */ }
  }] as const;
}

const Context = createContext({
  dark: false, english: false, toggleTheme: () => {}, toggleLanguage: () => {},
  t: (id: string, _en: string) => id,
});

export const usePreferences = () => useContext(Context);

export function Preferences({ children }: { children: ReactNode }) {
  const [english, toggleLanguage] = usePreference('sunsaki.lang',
    !/^id(-|$)/i.test(navigator.languages?.[0] || navigator.language), 'en', 'id');
  const [dark, toggleTheme] = usePreference('sunsaki.theme',
    matchMedia('(prefers-color-scheme: dark)').matches, 'dark', 'light');
  useLayoutEffect(() => {
    document.documentElement.lang = english ? 'en' : 'id';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [english, dark]);
  return <Context.Provider value={{ english, dark, toggleLanguage, toggleTheme,
    t: (id, en) => english ? en : id }}>{children}</Context.Provider>;
}
