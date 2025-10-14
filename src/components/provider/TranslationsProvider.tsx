'use client';

import { I18nextProvider } from 'react-i18next';
import { ReactNode, useEffect, useState, useMemo } from 'react';
import initTranslations from '@/lib/i18n/i18n';
import { Resource, createInstance } from 'i18next';

export default function TranslationsProvider({
  children,
  locale,
  namespaces,
  resources
}: {
  children: ReactNode;
  locale: string;
  namespaces: string[];
  resources: Resource;
}) {
  const [i18n, setI18n] = useState(() => createInstance());
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const initI18n = async () => {
      const instance = createInstance();
      await initTranslations(locale, namespaces, instance, resources);

      if (!cancelled) {
        setI18n(instance);
        setIsInitialized(true);
      }
    };

    initI18n();

    return () => {
      cancelled = true;
    };
  }, [locale]);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}