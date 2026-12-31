import 'server-only';

import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { auth } from '@/lib/auth';

const database = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
});

export type AdminSession = {
  user: {
    id: string;
    name: string;
    email: string;
  };
};

export async function requireAdmin(): Promise<
  | { authorized: true; session: AdminSession }
  | { authorized: false; response: NextResponse }
> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'অনুগ্রহ করে প্রথমে Sign In করুন।' },
        { status: 401 }
      ),
    };
  }

  const result = await database.query(
    'SELECT user_id FROM admin_users WHERE user_id = $1 LIMIT 1',
    [session.user.id]
  );

  if (result.rowCount === 0) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'এই পেজ ব্যবহারের অনুমতি আপনার নেই।' },
        { status: 403 }
      ),
    };
  }

  return {
    authorized: true,
    session: session as AdminSession,
  };
}
