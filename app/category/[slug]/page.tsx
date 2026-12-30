import { notFound } from 'next/navigation';
import { getProducts, categories } from '@/lib/products';
import ProductsView from '@/components/ProductsView';
import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';

export const revalidate = 300;

const categoryNames: Record<string, string> = {
  rice: 'Rice',
  lentils: 'Lentils',
  oil: 'Oil',
  vegetables: 'Vegetables',
  fish: 'Fish',
  meat: 'Meat',
  eggs: 'Eggs & Dairy',
  spices: 'Spices',
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const language = await getLanguage();

  const category = categories.find((c) => c.slug === slug);

  if (!category) notFound();

  const products = (await getProducts()).filter(
    (p) => p.category === slug,
  );

  const numberFormat = new Intl.NumberFormat(
    language === 'bn' ? 'bn-BD' : 'en-US',
  );

  if (!products.length) {
    return (
      <div className="wrap empty-state">
        <h1>{translate(language, 'noProducts')}</h1>
        <p>{translate(language, 'exploreOtherCategories')}</p>
        <a className="button" href="/">
          {translate(language, 'returnHome')}
        </a>
      </div>
    );
  }

  return (
    <div className="wrap listing-page">
      <div className="page-heading">
        <span className="large-emoji">{category.emoji}</span>

        <div>
          <h1>
            {language === 'bn'
              ? category.name
              : categoryNames[slug] || category.name}
          </h1>

          <p>
            {numberFormat.format(products.length)}{' '}
            {translate(language, 'productsToday')}
          </p>
        </div>
      </div>

      <ProductsView products={products} />
    </div>
  );
}
