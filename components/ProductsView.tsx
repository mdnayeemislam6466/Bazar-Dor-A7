'use client';

import { useMemo, useState } from 'react';
import ProductCard from '@/components/ProductCard';
import type { Product } from '@/lib/products';
import { useLanguage } from '@/components/LanguageProvider';

export default function ProductsView({
  products,
}: {
  products: Product[];
}) {
  const [sort, setSort] = useState('default');
  const { language, t } = useLanguage();

  const sorted = useMemo(() => {
    const a = [...products];

    if (sort === 'asc') a.sort((x, y) => x.price - y.price);
    if (sort === 'desc') a.sort((x, y) => y.price - x.price);

    return a;
  }, [products, sort]);

  const numberFormat = new Intl.NumberFormat(
    language === 'bn' ? 'bn-BD' : 'en-US',
  );

  return (
    <>
      <div className="sort-row">
        <label htmlFor="sort">{t('sort')}</label>

        <select
          id="sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="default">{t('defaultSort')}</option>
          <option value="asc">{t('priceLowHigh')}</option>
          <option value="desc">{t('priceHighLow')}</option>
        </select>
      </div>

      <p className="result-count">
        {t('totalProducts')} {numberFormat.format(sorted.length)}{' '}
        {t('productsShown')}
      </p>

      <div className="product-grid">
        {sorted.map((p) => (
          <ProductCard key={p.id} product={p} language={language} />
        ))}
      </div>
    </>
  );
}
