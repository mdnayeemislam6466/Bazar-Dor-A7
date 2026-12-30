import Link from 'next/link';
import type { Product } from '@/lib/products';
import type { Language } from '@/lib/i18n';
import { translate } from '@/lib/i18n';
import { getProductName, getProductUnit } from '@/lib/product-translations';

export default function ProductCard({
  product: p,
  language,
}: {
  product: Product;
  language: Language;
}) {
  const dir = p.change > 0 ? 'down' : p.change < 0 ? 'up' : 'flat';

  const numberFormat = new Intl.NumberFormat(
    language === 'bn' ? 'bn-BD' : 'en-US',
    { maximumFractionDigits: 2 },
  );

  return (
    <Link href={`/product/${p.slug}`} className="product-card">
      <div className="product-top">
        <div className="product-emoji">{p.emoji}</div>
        <div>
          <h3>{getProductName(p, language)}</h3>
          <p>{getProductUnit(p.unit, language)}</p>
        </div>
      </div>

      <div className="price-bottom">
        <div>
          <small>{translate(language, 'todaysPrice')}</small>
          <strong>
            {numberFormat.format(p.price)}{' '}
            <span>{translate(language, 'taka')}</span>
          </strong>
        </div>

        <span className={`change ${dir}`}>
          {p.change > 0 ? '▲' : p.change < 0 ? '▼' : '—'}{' '}
          {numberFormat.format(Math.abs(p.change))}%
        </span>
      </div>
    </Link>
  );
}
