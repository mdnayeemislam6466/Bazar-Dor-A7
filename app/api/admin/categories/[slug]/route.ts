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
  params: Promise<{ slug: string }>;
};

export async function PUT(request: NextRequest, { params }: Context) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { slug } = await params;
    const body = await request.json();

    const nameBn = String(body.name_bn ?? '').trim();
    const nameEn = String(body.name_en ?? '').trim();
    const emoji = String(body.emoji ?? '🛒').trim();
    const sortOrder = Number(body.sort_order ?? 0);

    if (!nameBn || !nameEn || !Number.isInteger(sortOrder)) {
      return NextResponse.json(
        { error: 'ক্যাটাগরির তথ্য সঠিকভাবে পূরণ করুন।' },
        { status: 400 }
      );
    }

    const result = await database.query(
      `UPDATE categories
       SET name_bn = $1, name_en = $2, emoji = $3,
           sort_order = $4, updated_at = NOW()
       WHERE slug = $5
       RETURNING *`,
      [nameBn, nameEn, emoji, sortOrder, slug]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: 'ক্যাটাগরি পাওয়া যায়নি।' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      category: result.rows[0],
    });
  } catch (error) {
    console.error('Admin category PUT error:', error);
    return NextResponse.json(
      { error: 'ক্যাটাগরি আপডেট করা যায়নি।' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { slug } = await params;

    const result = await database.query(
      `UPDATE categories
       SET is_active = false, updated_at = NOW()
       WHERE slug = $1 AND is_active = true
       RETURNING slug`,
      [slug]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: 'সক্রিয় ক্যাটাগরি পাওয়া যায়নি।' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'ক্যাটাগরি নিষ্ক্রিয় করা হয়েছে।',
    });
  } catch (error) {
    console.error('Admin category DELETE error:', error);
    return NextResponse.json(
      { error: 'ক্যাটাগরি নিষ্ক্রিয় করা যায়নি।' },
      { status: 500 }
    );
  }
}
