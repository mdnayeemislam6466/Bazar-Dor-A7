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
    if (!access.authorized) return access.response;

    const result = await database.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u."emailVerified" AS email_verified,
        u.image,
        u."createdAt" AS created_at,
        EXISTS (
          SELECT 1 FROM admin_users au
          WHERE au.user_id = u.id
        ) AS is_admin,
        (us.user_id IS NOT NULL) AS is_suspended,
        us.created_at AS suspended_at,
        us.reason AS suspension_reason
      FROM "user" u
      LEFT JOIN user_suspensions us ON us.user_id = u.id
      ORDER BY u."createdAt" DESC
      LIMIT 200
    `);

    return NextResponse.json({
      success: true,
      users: result.rows,
      total: result.rowCount,
    });
  } catch (error) {
    console.error('Admin users GET error:', error);
    return NextResponse.json(
      { error: 'ব্যবহারকারীদের তথ্য লোড করা যায়নি।' },
      { status: 500 }
    );
  }
}
