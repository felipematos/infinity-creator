"use client"

import React from 'react';
import { Globe } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/shadcn-ui/card";
import { Label } from "@/components/ui/shadcn-ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/shadcn-ui/select';
import { useRouter, usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import i18nConfig, { languageNames } from '@/lib/i18n/i18nConfig';

interface LanguageSettingsProps {
  className?: string;
}

export function LanguageSettings({ className }: LanguageSettingsProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const currentPathname = usePathname();
  const currentLocale = i18n.language || 'en';

  const asPath = currentLocale === i18nConfig.defaultLocale ?
    currentPathname : currentPathname.replace(`/${currentLocale}`, ``) || '/';

  const languages = i18nConfig.locales.map(lang => ({
    lang,
    language: languageNames[lang as keyof typeof languageNames] || lang
  }));

  const handleChange = (newLocale: string) => {
    // Set cookie for next-i18n-router
    const days = 30;
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `NEXT_LOCALE=${newLocale};expires=${date.toUTCString()};path=/`;

    // Redirect to the new locale path
    if (newLocale === i18nConfig.defaultLocale && !i18nConfig.prefixDefault) {
      router.push(asPath);
    } else if (currentLocale === i18nConfig.defaultLocale && !i18nConfig.prefixDefault) {
      router.push('/' + newLocale + asPath);
    } else {
      router.push(
        currentPathname.replace(`/${currentLocale}`, `/${newLocale}`)
      );
    }

    router.refresh();
  };

  return (
    <div className={className}>
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">{t('components:language-settings.title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('components:language-settings.description')}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4" />
              {t('components:language-settings.displayLanguage')}
            </CardTitle>
            <CardDescription className="text-xs">
              {t('components:language-settings.displayLanguageDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="language-select" className="text-sm font-medium">
                {t('components:language-settings.selectLanguage')}
              </Label>
              <Select value={currentLocale} onValueChange={handleChange}>
                <SelectTrigger id="language-select" className="w-full">
                  <SelectValue placeholder={currentLocale} />
                </SelectTrigger>
                <SelectContent>
                  {languages.map(({ lang, language }) => (
                    <SelectItem key={lang} value={lang}>
                      {language}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
