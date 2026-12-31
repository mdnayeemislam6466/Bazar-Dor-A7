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
        c.slug, c.name_bn, c.name_en, c.emoji,
        c.sort_order, c.is_active,
        COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p
        ON p.category_slug = c.slug AND p.is_active = true
      GROUP BY c.slug
      ORDER BY c.sort_order, c.name_bn
    `);

    return NextResponse.json({
      success: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error('Admin categories GET error:', error);
    return NextResponse.json(
      { error: 'ক্যাটাগরির তথ্য লোড করা যায়নি।' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const body = await request.json();

    const slug = String(body.slug ?? '').trim();
    const nameBn = String(body.name_bn ?? '').trim();
    const nameEn = String(body.name_en ?? '').trim();
    const emoji = String(body.emoji ?? '🛒').trim();
    const sortOrder = Number(body.sort_order ?? 0);

    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      !nameBn ||
      !nameEn ||
      !Number.isInteger(sortOrder)
    ) {
      return NextResponse.json(
        { error: 'ক্যাটাগরির তথ্য সঠিকভাবে পূরণ করুন।' },
        { status: 400 }
      );
    }

    const result = await database.query(
      `INSERT INTO categories (slug, name_bn, name_en, emoji, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [slug, nameBn, nameEn, emoji, sortOrder]
    );

    return NextResponse.json(
      { success: true, category: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error('Admin categories POST error:', error);
    return NextResponse.json(
      { error: 'ক্যাটাগরি যোগ করা যায়নি। Slug আগে থেকে থাকতে পারে।' },
      { status: 400 }
    );
  }
}
