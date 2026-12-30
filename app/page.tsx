import Link from 'next/link';
import { getProducts } from '@/lib/products';
import ProductCard from '@/components/ProductCard';
import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';

export const revalidate = 300;

export default async function Home() {
  const language = await getLanguage();
  const products = await getProducts();

  const risers = [...products]
    .filter((p) => p.change > 0)
    .sort((a, b) => b.change - a.change)
    .slice(0, 6);

  const fallers = [...products]
    .filter((p) => p.change < 0)
    .sort((a, b) => a.change - b.change)
    .slice(0, 6);

  return (
    <div className="wrap home-page">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            {language === 'bn' ? 'শনিবার, ১০ অক্টোবর, ২০২৬' : 'Saturday, October 10, 2026'}
          </span>

          <h1>{translate(language, 'homeTitle')}</h1>

          <p>{translate(language, 'homeDescription')}</p>

          <Link className="button" href="#all-products">
            {translate(language, 'viewAllProducts')} <span>↘</span>
          </Link>
        </div>

        <div className="hero-art">
          <img
            src="/bazar-hero.png"
            alt={language === 'bn' ? 'তাজা সবজির ঝুড়ি' : 'Basket of fresh vegetables'}
          />
        </div>
      </section>

      <section className="product-section">
        <h2>
          <span className="red">▲</span> {translate(language, 'priceIncreased')}
        </h2>
        <div className="product-grid">
          {risers.map((p) => (
            <ProductCard key={p.id} product={p} language={language} />
          ))}
        </div>
      </section>

      <section className="product-section">
        <h2>
          <span className="green">▼</span> {translate(language, 'priceDecreased')}
        </h2>
        <div className="product-grid">
          {fallers.map((p) => (
            <ProductCard key={p.id} product={p} language={language} />
          ))}
        </div>
      </section>

      <section className="product-section" id="all-products">
        <h2>{translate(language, 'allProducts')}</h2>
        <p className="section-subtitle">
          {translate(language, 'latestPrices')}
        </p>
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} language={language} />
          ))}
        </div>
      </section>
    </div>
  );
}
