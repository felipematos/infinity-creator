import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/style/globals.css";

import TranslationsProvider from '@/components/provider/TranslationsProvider';
import { ThemeProvider } from '@/components/provider/ThemeProvider';
import i18nConfig from '@/lib/i18n/i18nConfig';
import initTranslations from '@/lib/i18n/i18n';
import AnalyzeProvider from '@/components/provider/AnalyzeProvider';

import { notFound } from 'next/navigation';

const inter = Inter({
  weight: ['300', '400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-inter',
});

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return i18nConfig.locales.map(locale => ({ locale }));
}
const i18nNamespaces = [ 'pageInfo', 'components', 'app/generator'];

export default async function PageLayout(props: Props) {
  const params = await props.params;

  const {
    locale
  } = params;

  const {
    children
  } = props;
  if (!i18nConfig.locales.includes(locale)) {
    notFound();
  }
  const { t, resources } = await initTranslations(locale, i18nNamespaces);

  return (
    <ThemeProvider>
      <AnalyzeProvider />
      <div
        className={`antialiased ${inter.className}`}
      >
        <TranslationsProvider
          namespaces={i18nNamespaces}
          locale={locale}
          resources={resources}>

          {children}

        </TranslationsProvider>
      </div>
    </ThemeProvider>
  );
}
