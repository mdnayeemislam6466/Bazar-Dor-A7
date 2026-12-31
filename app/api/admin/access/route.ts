import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const access = await requireAdmin();

    if (!access.authorized) {
      return access.response;
    }

    return NextResponse.json({ authorized: true });
  } catch (error) {
    console.error('Admin access check error:', error);

    return NextResponse.json(
      { authorized: false },
      { status: 500 }
    );
  }
}
