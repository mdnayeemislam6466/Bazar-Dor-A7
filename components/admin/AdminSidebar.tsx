'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Tags,
  Store,
  Users,
  ArrowLeft,
  ShoppingCart,
} from 'lucide-react';

const navigation = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/prices', label: 'Market Prices', icon: Store },
  { href: '/admin/categories', label: 'Categories', icon: Tags },
  { href: '/admin/users', label: 'Users', icon: Users },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <Link href="/admin" className="admin-brand">
        <span className="admin-brand-icon"><ShoppingCart size={23} /></span>
        <span>
          <strong>Bazar Dor</strong>
          <small>ADMIN PANEL</small>
        </span>
      </Link>

      <div className="admin-nav-label">MAIN MENU</div>

      <nav className="admin-nav">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active =
            href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={`admin-nav-link${active ? ' active' : ''}`}
            >
              <Icon size={19} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="admin-sidebar-bottom">
        <Link href="/" className="admin-back-link">
          <ArrowLeft size={18} />
          <span>Back to Website</span>
        </Link>
        <p>© 2026 Bazar Dor</p>
      </div>
    </aside>
  );
}
