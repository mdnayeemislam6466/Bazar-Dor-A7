import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getProducts } from '@/lib/products';
import { auth } from '@/lib/auth';
import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';
import { getProductName, getProductUnit } from '@/lib/product-translations';

export const revalidate = 300;

const categoriesEnglish: Record<string, string> = {
  rice: 'Rice',
  lentils: 'Lentils',
  oil: 'Oil',
  vegetables: 'Vegetables',
  fish: 'Fish',
  meat: 'Meat',
  eggs: 'Eggs & Dairy',
  spices: 'Spices',
};

const marketNames: Record<string, string> = {
  'কারওয়ান বাজার': 'Karwan Bazar',
  'গ্রীন মার্কেট, মিরপুর': 'Green Market, Mirpur',
  'চৌদগ্রাম বাজার': 'Choudogram Bazar',
  'আমতলী বাজার': 'Amtali Bazar',
  'সদর বাজার': 'Sadar Bazar',
  'Sadar Bazar': 'Sadar Bazar',
  'বাসারহাট বাজার': 'Basarhat Bazar',
  'Basarhat': 'Basarhat',
  'মাঠ বাজার': 'Math Bazar',
  'Math Bazar': 'Math Bazar',
  'চৌর বাজার': 'Chour Bazar',
  'বাজারহাট': 'Bazarhat',
  'Bazarhat': 'Bazarhat',
  'ডবলগেট বাজার': 'Double Gate Bazar',
  'আমবাজার': 'Ambazar',
  'চৌরাস্তা বাজার': 'Chourasta Bazar',
};

const districtNames: Record<string, string> = {
  'ঢাকা': 'Dhaka',
  'Dhaka': 'Dhaka',
  'চট্টগ্রাম': 'Chattogram',
  'Chattogram': 'Chattogram',
  'রাজশাহী': 'Rajshahi',
  'Rajshahi': 'Rajshahi',
  'ময়মনসিংহ': 'Mymensingh',
  'Mymensingh': 'Mymensingh',
  'খুলনা': 'Khulna',
  'Khulna': 'Khulna',
  'সিলেট': 'Sylhet',
  'Sylhet': 'Sylhet',
};

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect(`/signin?callbackURL=${encodeURIComponent(`/product/${slug}`)}`);
  }

  const language = await getLanguage();
  const products = await getProducts();
  const p = products.find((x) => x.slug === slug || String(x.id) === slug);

  if (!p) notFound();

  const markets = p.markets?.length
    ? p.markets
    : [
        {
          market: 'মাঠ বাজার',
          district: 'ময়মনসিংহ',
          min: Math.max(1, p.price - 7),
          max: p.price + 5,
          avg: p.price - 2,
        },
        {
          market: 'সদর বাজার',
          district: 'রাজশাহী',
          min: Math.max(1, p.price - 4),
          max: p.price + 8,
          avg: p.price + 1,
        },
        {
          market: 'বাজারহাট',
          district: 'খুলনা',
          min: Math.max(1, p.price - 6),
          max: p.price + 4,
          avg: p.price,
        },
      ];

  const numberFormat = new Intl.NumberFormat(
    language === 'bn' ? 'bn-BD' : 'en-US',
    { maximumFractionDigits: 2 },
  );

  const formatMoney = (value: number) =>
    `${numberFormat.format(value)} ${translate(language, 'taka')}`;

  const productName = getProductName(p, language);
  const productUnit = getProductUnit(p.unit, language);
  const categoryName =
    language === 'bn'
      ? p.categoryName
      : categoriesEnglish[p.category] || p.categoryName;

  const priceChangeText =
    p.change > 0
      ? translate(language, 'increased')
      : p.change < 0
        ? translate(language, 'decreased')
        : translate(language, 'unchanged');

  return (
    <div className="wrap detail-page">
      <div className="breadcrumbs">
        <Link href="/">{translate(language, 'home')}</Link>
        {' › '}
        <Link href={`/category/${p.category}`}>{categoryName}</Link>
        {' › '}
        {productName}
      </div>

      <section className="detail-summary">
        <div className="detail-product">
          <div className="product-emoji detail-emoji">{p.emoji}</div>

          <div>
            <h1>{productName}</h1>
            <p>{productUnit} · {categoryName}</p>
            <small>
              {translate(language, 'priceChange')} {priceChangeText} ·{' '}
              {numberFormat.format(Math.abs(p.change))}%
            </small>
          </div>
        </div>

        <div className="today-price">
          <small>{translate(language, 'todaysPrice')}</small>
          <strong>{numberFormat.format(p.price)}</strong>
          <span>{translate(language, 'taka')} / {translate(language, 'perUnit')}</span>
          <b className={p.change > 0 ? 'red' : p.change < 0 ? 'green' : ''}>
            {p.change > 0 ? '▲' : p.change < 0 ? '▼' : '—'}{' '}
            {numberFormat.format(Math.abs(p.change))}%
          </b>
        </div>
      </section>

      <section className="detail-panel">
        <h2>{translate(language, 'priceSummary')}</h2>

        <div className="stats-grid">
          <div className="stat-card">
            <small>{translate(language, 'minimumPrice')}</small>
            <strong className="green">
              {formatMoney(Math.min(...markets.map((m) => m.min)))}
            </strong>
            <span>{translate(language, 'lowestMarket')}</span>
          </div>

          <div className="stat-card">
            <small>{translate(language, 'maximumPrice')}</small>
            <strong className="red">
              {formatMoney(Math.max(...markets.map((m) => m.max)))}
            </strong>
            <span>{translate(language, 'highestMarket')}</span>
          </div>

          <div className="stat-card">
            <small>{translate(language, 'averagePrice')}</small>
            <strong>
              {formatMoney(
                Math.round(
                  markets.reduce((s, m) => s + m.avg, 0) / markets.length,
                ),
              )}
            </strong>
            <span>{translate(language, 'perUnitCalculation')}</span>
          </div>
        </div>

        <h2 className="table-title">
          {translate(language, 'marketPricesToday')}
        </h2>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>{translate(language, 'market')}</th>
                <th>{translate(language, 'district')}</th>
                <th>{translate(language, 'minimum')}</th>
                <th>{translate(language, 'maximum')}</th>
                <th>{translate(language, 'average')}</th>
              </tr>
            </thead>

            <tbody>
              {markets.map((m) => (
                <tr key={m.market}>
                  <td>
                    {language === 'bn' ? m.market : marketNames[m.market] || m.market}
                  </td>
                  <td>
                    {language === 'bn' ? m.district : districtNames[m.district] || m.district}
                  </td>
                  <td>{formatMoney(m.min)}</td>
                  <td>{formatMoney(m.max)}</td>
                  <td><b>{formatMoney(m.avg)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="data-note">
          {translate(language, 'samplePriceNote')}
        </p>
      </section>
    </div>
  );
}
