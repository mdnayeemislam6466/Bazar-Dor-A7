'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Package,
  PackageCheck,
  Tags,
  Store,
  ShieldCheck,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';

type DashboardStats = {
  total_products: string | number;
  active_products: string | number;
  total_categories: string | number;
  total_market_prices: string | number;
  total_admins: string | number;
};

const cards = [
  {
    key: 'total_products',
    label: 'Total Products',
    icon: Package,
    description: 'All registered products',
  },
  {
    key: 'active_products',
    label: 'Active Products',
    icon: PackageCheck,
    description: 'Currently available products',
  },
  {
    key: 'total_categories',
    label: 'Categories',
    icon: Tags,
    description: 'Active product categories',
  },
  {
    key: 'total_market_prices',
    label: 'Market Price Records',
    icon: Store,
    description: 'Saved market price entries',
  },
  {
    key: 'total_admins',
    label: 'Administrators',
    icon: ShieldCheck,
    description: 'Authorized admin accounts',
  },
] as const;

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/overview', {
        cache: 'no-store',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Dashboard তথ্য লোড করা যায়নি।');
      }

      setStats(data.stats);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="admin-dashboard">
      <div className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">OVERVIEW</span>
          <h2>Dashboard</h2>
          <p>Manage your Bazar Dor platform from one place.</p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'admin-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="admin-error">
          <span>{error}</span>
          <button type="button" onClick={loadDashboard}>
            Try Again
          </button>
        </div>
      )}

      <div className="admin-stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;
          const value = stats ? stats[card.key] : null;

          return (
            <div className="admin-stat-card" key={card.key}>
              <div className="admin-stat-top">
                <span className="admin-stat-icon">
                  <Icon size={21} />
                </span>
                <TrendingUp size={17} className="admin-stat-trend" />
              </div>

              <div className="admin-stat-value">
                {loading && !stats
                  ? '—'
                  : Number(value ?? 0).toLocaleString('en-US')}
              </div>

              <h3>{card.label}</h3>
              <p>{card.description}</p>
            </div>
          );
        })}
      </div>

      <section className="admin-welcome-card">
        <div className="admin-welcome-icon">
          <Package size={25} />
        </div>
        <div>
          <h3>Welcome to Bazar Dor Admin</h3>
          <p>
            Manage products, update market prices, organize categories
            and monitor registered users.
          </p>
        </div>
      </section>
    </div>
  );
}
