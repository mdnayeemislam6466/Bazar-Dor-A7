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

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { id } = await context.params;
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!id || id.length > 128 || !name || name.length > 100) {
      return NextResponse.json(
        { error: 'নাম ১ থেকে ১০০ অক্ষরের মধ্যে দিন।' },
        { status: 400 }
      );
    }

    const admin = await database.query(
      'SELECT 1 FROM admin_users WHERE user_id = $1 LIMIT 1',
      [id]
    );

    if ((admin.rowCount ?? 0) > 0) {
      return NextResponse.json(
        { error: 'Administrator accounts cannot be edited.' },
        { status: 403 }
      );
    }

    const result = await database.query(
      'UPDATE "user" SET name = $1, "updatedAt" = NOW() WHERE id = $2 RETURNING id, name, email',
      [name, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: result.rows[0] });
  } catch (error) {
    console.error('Edit user error:', error);
    return NextResponse.json(
      { error: 'ব্যবহারকারীর নাম পরিবর্তন করা যায়নি।' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const client = await database.connect();

  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const confirmEmail =
      typeof body.confirmEmail === 'string' ? body.confirmEmail.trim() : '';

    if (!id || id.length > 128 || !confirmEmail) {
      return NextResponse.json(
        { error: 'User ID এবং Email confirmation প্রয়োজন।' },
        { status: 400 }
      );
    }

    await client.query('BEGIN');

    const target = await client.query(
      'SELECT id, email FROM "user" WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (target.rowCount === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    const user = target.rows[0];

    if (user.email.toLowerCase() !== confirmEmail.toLowerCase()) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'Email confirmation does not match.' },
        { status: 400 }
      );
    }

    const admin = await client.query(
      'SELECT 1 FROM admin_users WHERE user_id = $1 LIMIT 1',
      [id]
    );

    if ((admin.rowCount ?? 0) > 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'Administrator accounts cannot be deleted.' },
        { status: 403 }
      );
    }

    await client.query('DELETE FROM "user" WHERE id = $1', [id]);
    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: 'User and associated accounts deleted successfully.',
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Delete user error:', error);
    return NextResponse.json(
      { error: 'ব্যবহারকারী Delete করা যায়নি।' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
