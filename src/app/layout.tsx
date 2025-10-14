import type { Metadata } from "next";
import { Ubuntu } from "next/font/google";
import "@/style/globals.css";

import i18nConfig from '@/lib/i18n/i18nConfig';

const ubuntu = Ubuntu({
  weight: ['300', '400', '500', '700'],
  subsets: ['latin'],
  variable: '--font-ubuntu',
});

type Props = {
  children: React.ReactNode;
};

export default async function RootLayout(props: Props) {
  const {
      children
  } = props;
  return (
    <html suppressHydrationWarning className={ubuntu.variable}>
      <body suppressHydrationWarning className={ubuntu.className}>
        {children}
      </body>
    </html>
  );
}