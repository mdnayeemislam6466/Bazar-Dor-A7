import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';
import { requireAdmin } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const database = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});

export async function GET() {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const result = await database.query(`
      SELECT
        p.id, p.external_id, p.slug, p.name,
        p.category_slug, c.name_bn AS category_name_bn,
        c.name_en AS category_name_en,
        p.emoji, p.image_url, p.unit, p.current_price,
        p.change_percent, p.change_direction,
        p.yesterday_price, p.last_week_price, p.last_month_price,
        p.description, p.is_active, p.created_at, p.updated_at,
        COUNT(mp.id)::int AS market_count
      FROM products p
      LEFT JOIN categories c ON c.slug = p.category_slug
      LEFT JOIN market_prices mp ON mp.product_id = p.id
      GROUP BY p.id, c.name_bn, c.name_en
      ORDER BY p.id DESC
    `);

    return NextResponse.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error('Admin products GET error:', error);
    return NextResponse.json(
      { error: 'পণ্যের তথ্য লোড করা যায়নি।' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAdmin();
  if (!access.authorized) return access.response;

  const client = await database.connect();

  try {
    const body = await request.json();

    const slug = String(body.slug ?? '').trim();
    const name = String(body.name ?? '').trim();
    const category = String(body.category_slug ?? '').trim();
    const emoji = String(body.emoji ?? '🛒').trim();
    const unit = String(body.unit ?? '').trim();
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

    const result = await client.query(
      `INSERT INTO products (
        slug, name, category_slug, emoji, image_url, unit,
        current_price, description, is_active
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true)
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
      ]
    );

    await client.query(
      `INSERT INTO product_price_history (product_id, price, source)
       VALUES ($1,$2,'admin')`,
      [result.rows[0].id, price]
    );

    await client.query('COMMIT');

    return NextResponse.json(
      { success: true, product: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Admin products POST error:', error);

    const message =
      error instanceof Error && 'code' in error && error.code === '23505'
        ? 'এই Slug দিয়ে পণ্য আগে থেকেই আছে।'
        : 'পণ্য যোগ করা যায়নি।';

    return NextResponse.json({ error: message }, { status: 400 });
  } finally {
    client.release();
  }
}
