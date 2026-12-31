import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { requireAdmin } from '@/lib/admin';
import { auth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const database = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const access = await requireAdmin();
    if (!access.authorized) return access.response;

    const { id } = await context.params;

    if (!id || id.length > 128) {
      return NextResponse.json({ error: 'Invalid user ID.' }, { status: 400 });
    }

    const target = await database.query(
      'SELECT email FROM "user" WHERE id = $1 LIMIT 1',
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
        { error: 'Administrator password resets are not available here.' },
        { status: 403 }
      );
    }

    const result = await auth.api.requestPasswordReset({
      body: {
        email: target.rows[0].email,
        redirectTo: `${process.env.BETTER_AUTH_URL || 'http://localhost:3000'}/reset-password`,
      },
    });

    if (!result.status) {
      return NextResponse.json(
        { error: 'Password reset email could not be sent for this account.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Password reset email has been requested.',
    });
  } catch (error) {
    console.error('Admin password reset error:', error);
    return NextResponse.json(
      { error: 'Password reset email পাঠানো যায়নি।' },
      { status: 500 }
    );
  }
}
