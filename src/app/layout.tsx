import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/style/globals.css";

import i18nConfig from '@/lib/i18n/i18nConfig';

const inter = Inter({
  weight: ['300', '400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-inter',
});

type Props = {
  children: React.ReactNode;
};

export default async function RootLayout(props: Props) {
  const {
      children
  } = props;
  return (
    <html suppressHydrationWarning className={inter.variable}>
      <body suppressHydrationWarning className={inter.className}>
        {children}
      </body>
    </html>
  );
}