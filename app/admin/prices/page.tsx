'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';

type Product = {
  id: number;
  name: string;
  slug: string;
  emoji: string;
  unit: string;
  current_price: number | string;
  category_name_bn: string;
  market_count: number;
};

type Market = {
  id: number;
  product_id: number;
  market_name: string;
  district: string;
  min_price: number | string;
  max_price: number | string;
  avg_price: number | string;
};

export default function AdminPricesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingMarkets, setLoadingMarkets] = useState(false);

  const selectedProduct = products.find(
    (product) => String(product.id) === selectedId
  );

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/products');
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'পণ্য লোড হয়নি।');

      setProducts(data.products || []);

      if (data.products?.length && !selectedId) {
        setSelectedId(String(data.products[0].id));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const loadMarkets = useCallback(async (productId: string) => {
    if (!productId) return;

    try {
      setLoadingMarkets(true);
      const response = await fetch(`/api/admin/products/${productId}/markets`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'বাজার লোড হয়নি।');

      setMarkets(
        (data.markets || []).map((market: Market) => ({
          ...market,
          min_price: Number(market.min_price),
          max_price: Number(market.max_price),
          avg_price: Number(market.avg_price),
        }))
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'সমস্যা হয়েছে।');
      setMarkets([]);
    } finally {
      setLoadingMarkets(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (selectedId) loadMarkets(selectedId);
  }, [selectedId, loadMarkets]);

  const filteredProducts = useMemo(
    () =>
      products.filter((product) =>
        `${product.name} ${product.slug} ${product.category_name_bn || ''}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [products, search]
  );

  function updateMarket(index: number, field: keyof Market, value: string) {
    setMarkets((previous) =>
      previous.map((market, i) => {
        if (i !== index) return market;

        const updated = { ...market, [field]: value };

        if (field === 'min_price' || field === 'max_price') {
          const min = Number(updated.min_price);
          const max = Number(updated.max_price);

          if (Number.isFinite(min) && Number.isFinite(max) && max >= min) {
            updated.avg_price = Number(((min + max) / 2).toFixed(2));
          }
        }

        return updated;
      })
    );
  }

  async function saveMarkets() {
    if (!selectedId) return;

    for (const market of markets) {
      const min = Number(market.min_price);
      const max = Number(market.max_price);
      const avg = Number(market.avg_price);

      if (
        !market.market_name.trim() ||
        !market.district.trim() ||
        !Number.isFinite(min) ||
        !Number.isFinite(max) ||
        !Number.isFinite(avg) ||
        min < 0 ||
        max < min ||
        avg < min ||
        avg > max
      ) {
        toast.error('সব বাজারের Min, Max ও Average দাম সঠিকভাবে দিন।');
        return;
      }
    }

    try {
      setSaving(true);

      const response = await fetch(
        `/api/admin/products/${selectedId}/markets`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ markets }),
        }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'দাম সংরক্ষণ হয়নি।');

      setMarkets(
        (data.markets || []).map((market: Market) => ({
          ...market,
          min_price: Number(market.min_price),
          max_price: Number(market.max_price),
          avg_price: Number(market.avg_price),
        }))
      );

      toast.success('বাজারের দাম সফলভাবে সংরক্ষণ হয়েছে।');
      loadProducts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-prices-page">
      <div className="admin-page-heading">
        <div>
          <h1>বাজার দর ব্যবস্থাপনা</h1>
          <p>পণ্য অনুযায়ী ১২টি বাজারের সর্বনিম্ন, সর্বোচ্চ ও গড় দাম পরিচালনা করুন।</p>
        </div>
        <button
          className="admin-btn admin-btn-secondary"
          onClick={() => {
            loadProducts();
            if (selectedId) loadMarkets(selectedId);
          }}
        >
          ↻ Refresh
        </button>
      </div>

      <div className="admin-price-selector">
        <label htmlFor="price-product-search">পণ্য খুঁজুন</label>
        <input
          id="price-product-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="পণ্যের নাম বা Slug লিখুন..."
        />

        <label htmlFor="price-product-select">পণ্য নির্বাচন করুন</label>
        <select
          id="price-product-select"
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          disabled={loading}
        >
          {loading && <option value="">লোড হচ্ছে...</option>}
          {!loading && filteredProducts.length === 0 && (
            <option value="">কোনো পণ্য পাওয়া যায়নি</option>
          )}
          {filteredProducts.map((product) => (
            <option key={product.id} value={product.id}>
              {product.emoji} {product.name} — ৳
              {Number(product.current_price).toLocaleString('en-US')}
            </option>
          ))}
        </select>
      </div>

      {selectedProduct && (
        <div className="admin-price-product-info">
          <div>
            <span className="admin-price-product-emoji">
              {selectedProduct.emoji}
            </span>
            <div>
              <h2>{selectedProduct.name}</h2>
              <p>{selectedProduct.category_name_bn} · {selectedProduct.slug}</p>
            </div>
          </div>
          <div className="admin-price-current">
            <span>বর্তমান দাম</span>
            <strong>
              ৳{Number(selectedProduct.current_price).toLocaleString('en-US')}
            </strong>
            <small>{selectedProduct.unit}</small>
          </div>
          <div className="admin-price-current">
            <span>বাজার রেকর্ড</span>
            <strong>{markets.length} / 12</strong>
          </div>
        </div>
      )}

      <div className="admin-price-table-heading">
        <div>
          <h2>বাজারভিত্তিক দাম</h2>
          <p>Min ও Max পরিবর্তন করলে Average স্বয়ংক্রিয়ভাবে হিসাব হবে।</p>
        </div>
        <button
          className="admin-btn admin-btn-primary"
          onClick={saveMarkets}
          disabled={saving || loadingMarkets || markets.length === 0}
        >
          {saving ? 'সংরক্ষণ হচ্ছে...' : 'Save All Prices'}
        </button>
      </div>

      {loadingMarkets ? (
        <div className="admin-loading">বাজারের তথ্য লোড হচ্ছে...</div>
      ) : markets.length === 0 ? (
        <div className="admin-empty">
          এই পণ্যের কোনো বাজারের তথ্য পাওয়া যায়নি।
        </div>
      ) : (
        <div className="admin-price-table-wrap">
          <table className="admin-price-table">
            <thead>
              <tr>
                <th>#</th>
                <th>বাজার</th>
                <th>জেলা / বিভাগ</th>
                <th>Min (৳)</th>
                <th>Max (৳)</th>
                <th>Average (৳)</th>
              </tr>
            </thead>
            <tbody>
              {markets.map((market, index) => (
                <tr key={market.id}>
                  <td>{index + 1}</td>
                  <td>{market.market_name}</td>
                  <td>{market.district}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={market.min_price}
                      onChange={(event) =>
                        updateMarket(index, 'min_price', event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={market.max_price}
                      onChange={(event) =>
                        updateMarket(index, 'max_price', event.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={market.avg_price}
                      onChange={(event) =>
                        updateMarket(index, 'avg_price', event.target.value)
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
