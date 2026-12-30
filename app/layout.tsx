import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Toaster } from 'react-hot-toast';
import LanguageProvider from '@/components/LanguageProvider';
import { getLanguage } from '@/lib/language';

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();

  return {
    title:
      language === 'bn'
        ? 'বাজার দর | আজকের বাজারের দাম'
        : "Bazar Dor | Today's Market Prices",
    description:
      language === 'bn'
        ? 'বাংলাদেশের নিত্যপ্রয়োজনীয় পণ্যের বাজার দর এক নজরে দেখুন।'
        : "Check the latest market prices of essential products across Bangladesh.",
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const language = await getLanguage();

  return (
    <html lang={language}>
      <body>
        <LanguageProvider initialLanguage={language}>
          <Header />
          <main className="main-content">{children}</main>
          <Footer />
          <Toaster position="top-center" />
        </LanguageProvider>
      </body>
    </html>
  );
}
