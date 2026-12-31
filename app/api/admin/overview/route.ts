import { NextResponse } from 'next/server';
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

    if (!access.authorized) {
      return access.response;
    }

    const result = await database.query(`
      SELECT
        (SELECT COUNT(*) FROM products) AS total_products,
        (SELECT COUNT(*) FROM products WHERE is_active = true) AS active_products,
        (SELECT COUNT(*) FROM categories WHERE is_active = true) AS total_categories,
        (SELECT COUNT(*) FROM market_prices) AS total_market_prices,
        (SELECT COUNT(*) FROM admin_users) AS total_admins
    `);

    return NextResponse.json({
      success: true,
      stats: result.rows[0],
    });
  } catch (error) {
    console.error('Admin overview error:', error);

    return NextResponse.json(
      { error: 'Dashboard তথ্য লোড করা যায়নি।' },
      { status: 500 }
    );
  }
}
