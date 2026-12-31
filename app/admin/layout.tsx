import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import AdminSidebar from '@/components/admin/AdminSidebar';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await requireAdmin();

  if (!access.authorized) {
    redirect(
      access.response.status === 401
        ? '/signin?callbackURL=%2Fadmin'
        : '/'
    );
  }

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">BAZAR DOR</span>
            <h1>Administration</h1>
          </div>
          <div className="admin-topbar-user">
            <span className="admin-avatar">
              {access.session.user.name?.slice(0, 1) || 'A'}
            </span>
            <span>
              <strong>{access.session.user.name}</strong>
              <small>Administrator</small>
            </span>
          </div>
        </header>

        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
