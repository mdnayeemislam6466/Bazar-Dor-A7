import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { requireAdmin } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const database = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  _request: Request,
  context: RouteContext
) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { id } = await context.params;

    if (!id || id.length > 128) {
      return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
    }

    const target = await database.query(
      'SELECT id FROM "user" WHERE id = $1 LIMIT 1',
      [id]
    );

    if (target.rowCount === 0) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const admin = await database.query(
      'SELECT 1 FROM admin_users WHERE user_id = $1 LIMIT 1',
      [id]
    );

    if ((admin.rowCount ?? 0) > 0) {
      return NextResponse.json(
        { error: 'Administrator accounts cannot be modified.' },
        { status: 403 }
      );
    }

    await database.query(
      'DELETE FROM user_suspensions WHERE user_id = $1',
      [id]
    );

    return NextResponse.json({
      success: true,
      message: 'User activated successfully.',
    });
  } catch (error) {
    console.error('Activate user error:', error);
    return NextResponse.json(
      { error: 'ব্যবহারকারীকে Activate করা যায়নি।' },
      { status: 500 }
    );
  }
}
