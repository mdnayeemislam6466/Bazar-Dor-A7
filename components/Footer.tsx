import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';

export default async function Footer() {
  const language = await getLanguage();

  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <span>
          {language === 'bn' ? 'বাজার দর' : 'Bazar Dor'} — {translate(language, 'footerDescription')}
        </span>
        <span>{translate(language, 'priceDisclaimer')}</span>
      </div>
    </footer>
  );
}
