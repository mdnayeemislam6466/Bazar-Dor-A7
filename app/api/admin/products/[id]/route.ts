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

    const slug = String(body.slug ?? '').trim();
    const name = String(body.name ?? '').trim();
    const category = String(body.category_slug ?? '').trim();
    const unit = String(body.unit ?? '').trim();
    const emoji = String(body.emoji ?? '🛒').trim();
    const price = Number(body.current_price);

    if (
      !slug ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !name ||
      !category ||
      !unit ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return NextResponse.json(
        { error: 'পণ্যের তথ্য সঠিকভাবে পূরণ করুন।' },
        { status: 400 }
      );
    }

    await client.query('BEGIN');

    const previous = await client.query(
      'SELECT current_price FROM products WHERE id = $1 FOR UPDATE',
      [productId]
    );

    if (previous.rowCount === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'পণ্য পাওয়া যায়নি।' }, { status: 404 });
    }

    const result = await client.query(
      `UPDATE products SET
        slug = $1,
        name = $2,
        category_slug = $3,
        emoji = $4,
        image_url = $5,
        unit = $6,
        current_price = $7,
        description = $8,
        updated_at = NOW()
      WHERE id = $9
      RETURNING *`,
      [
        slug,
        name,
        category,
        emoji,
        body.image_url || null,
        unit,
        price,
        body.description || null,
        productId,
      ]
    );

    if (Number(previous.rows[0].current_price) !== price) {
      await client.query(
        `INSERT INTO product_price_history (product_id, price, source)
         VALUES ($1, $2, 'admin')`,
        [productId, price]
      );
    }

    await client.query('COMMIT');

    return NextResponse.json({ success: true, product: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Admin products PUT error:', error);

    const message =
      error instanceof Error && 'code' in error && error.code === '23505'
        ? 'এই Slug দিয়ে অন্য পণ্য আছে।'
        : 'পণ্য আপডেট করা যায়নি।';

    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    client.release();
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  try {
    const { id } = await params;
    const productId = Number(id);

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: 'Invalid product ID.' }, { status: 400 });
    }

    const result = await database.query(
      'UPDATE products SET is_active = false, updated_at = NOW() WHERE id = $1 AND is_active = true RETURNING id',
      [productId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'সক্রিয় পণ্য পাওয়া যায়নি।' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'পণ্যটি নিষ্ক্রিয় করা হয়েছে।',
    });
  } catch (error) {
    console.error('Admin products DELETE error:', error);
    return NextResponse.json(
      { error: 'পণ্য নিষ্ক্রিয় করা যায়নি।' },
      { status: 500 }
    );
  }
}
