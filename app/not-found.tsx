'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';

export default function NotFound() {
  const { language, t } = useLanguage();

  return (
    <div className="empty-state">
      <div className="not-found-number">
        {language === 'bn' ? '৪০৪' : '404'}
      </div>

      <h1>{t('sorryNotFound')}</h1>

      <p>{t('pageNotFoundDescription')}</p>

      <Link className="button" href="/">
        {t('returnHome')}
      </Link>
    </div>
  );
}
