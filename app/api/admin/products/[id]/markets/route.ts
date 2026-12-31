import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';
import { requireAdmin } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const database = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});

type Context = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, { params }: Context) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { id } = await params;
    const productId = Number(id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }

    const result = await database.query(
      `SELECT id, product_id, market_name, district,
              min_price, max_price, avg_price, updated_at
       FROM market_prices
       WHERE product_id = $1
       ORDER BY district, market_name`,
      [productId]
    );

    return NextResponse.json({ success: true, markets: result.rows });
  } catch (error) {
    console.error('Admin markets GET error:', error);
    return NextResponse.json({ error: 'বাজারের তথ্য লোড করা যায়নি।' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: Context) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const client = await database.connect();

  try {
    const { id } = await params;
    const productId = Number(id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }

    const body = await request.json();

    if (!Array.isArray(body.markets) || body.markets.length > 100) {
      return NextResponse.json({ error: 'বাজারের তালিকা সঠিক নয়।' }, { status: 400 });
    }

    for (const market of body.markets) {
      const min = Number(market.min_price);
      const max = Number(market.max_price);
      const avg = Number(market.avg_price);

      if (
        !String(market.market_name ?? '').trim() ||
        !String(market.district ?? '').trim() ||
        !Number.isFinite(min) ||
        !Number.isFinite(max) ||
        !Number.isFinite(avg) ||
        min < 0 ||
        max < min ||
        avg < min ||
        avg > max
      ) {
        return NextResponse.json(
          { error: 'বাজারের Min, Max ও Average দাম যাচাই করুন।' },
          { status: 400 }
        );
      }
    }

    await client.query('BEGIN');

    const product = await client.query(
      'SELECT id FROM products WHERE id = $1',
      [productId]
    );

    if (product.rowCount === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'পণ্য পাওয়া যায়নি।' }, { status: 404 });
    }

    for (const market of body.markets) {
      await client.query(
        `INSERT INTO market_prices
          (product_id, market_name, district, min_price, max_price, avg_price)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (product_id, market_name, district)
         DO UPDATE SET
           min_price = EXCLUDED.min_price,
           max_price = EXCLUDED.max_price,
           avg_price = EXCLUDED.avg_price,
           updated_at = NOW()`,
        [
          productId,
          String(market.market_name).trim(),
          String(market.district).trim(),
          Number(market.min_price),
          Number(market.max_price),
          Number(market.avg_price),
        ]
      );
    }

    await client.query('COMMIT');

    const result = await database.query(
      `SELECT id, product_id, market_name, district,
              min_price, max_price, avg_price, updated_at
       FROM market_prices
       WHERE product_id = $1
       ORDER BY district, market_name`,
      [productId]
    );

    return NextResponse.json({
      success: true,
      markets: result.rows,
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Admin markets PUT error:', error);
    return NextResponse.json({ error: 'বাজারের দাম আপডেট করা যায়নি।' }, { status: 400 });
  } finally {
    client.release();
  }
}
