import { NextRequest, NextResponse } from 'next/server';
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

export async function POST(request: NextRequest, context: RouteContext) {
  const client = await database.connect();

  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const reason =
      typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : null;

    if (!id || id.length > 128) {
      return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
    }

    await client.query('BEGIN');

    const target = await client.query(
      'SELECT id FROM "user" WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (target.rowCount === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const admin = await client.query(
      'SELECT 1 FROM admin_users WHERE user_id = $1 LIMIT 1',
      [id]
    );

    if ((admin.rowCount ?? 0) > 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'Administrator accounts cannot be suspended.' },
        { status: 403 }
      );
    }

    await client.query(
      `INSERT INTO user_suspensions (user_id, suspended_by, reason)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id)
       DO UPDATE SET suspended_by = EXCLUDED.suspended_by,
                     reason = EXCLUDED.reason,
                     created_at = now()`,
      [id, access.session.user.id, reason]
    );

    await client.query('DELETE FROM "session" WHERE "userId" = $1', [id]);

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: 'User suspended and existing sessions revoked.',
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Suspend user error:', error);
    return NextResponse.json(
      { error: 'ব্যবহারকারীকে Suspend করা যায়নি।' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
