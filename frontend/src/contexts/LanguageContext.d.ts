import { ReactNode } from 'react';

export type Language = 'en' | 'hi';

export interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

export function LanguageProvider(props: { children: ReactNode }): JSX.Element;
export function useLanguage(): LanguageContextValue;
