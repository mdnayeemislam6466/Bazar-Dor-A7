'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Edit3, Ban, X, RefreshCw, Package } from 'lucide-react';
import toast from 'react-hot-toast';

type Product = {
  id: number;
  slug: string;
  name: string;
  category_slug: string;
  category_name_bn: string;
  category_name_en: string;
  emoji: string;
  image_url: string | null;
  unit: string;
  current_price: number;
  description: string | null;
  is_active: boolean;
  market_count: number;
};

type Category = {
  slug: string;
  name_bn: string;
  name_en: string;
};

const emptyForm = {
  slug: '',
  name: '',
  category_slug: '',
  emoji: '🛒',
  image_url: '',
  unit: 'প্রতি কেজি',
  current_price: '',
  description: '',
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [productRes, categoryRes] = await Promise.all([
        fetch('/api/admin/products', { cache: 'no-store' }),
        fetch('/api/admin/categories', { cache: 'no-store' }),
      ]);

      const productData = await productRes.json();
      const categoryData = await categoryRes.json();

      if (!productRes.ok || !productData.success) {
        throw new Error(productData.error || 'Products load failed');
      }
      if (!categoryRes.ok || !categoryData.success) {
        throw new Error(categoryData.error || 'Categories load failed');
      }

      setProducts(productData.products);
      setCategories(categoryData.categories);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Data load failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      category_slug: categories[0]?.slug || '',
    });
    setModal(true);
  }

  function openEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      slug: product.slug,
      name: product.name,
      category_slug: product.category_slug,
      emoji: product.emoji || '🛒',
      image_url: product.image_url || '',
      unit: product.unit,
      current_price: String(product.current_price),
      description: product.description || '',
    });
    setModal(true);
  }

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);

    try {
      const response = await fetch(
        editingId ? `/api/admin/products/${editingId}` : '/api/admin/products',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            current_price: Number(form.current_price),
          }),
        }
      );

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Product save failed');
      }

      toast.success(editingId ? 'Product updated successfully' : 'Product added successfully');
      setModal(false);
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function deactivateProduct(product: Product) {
    if (!window.confirm(`Deactivate "${product.name}"?`)) return;

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Could not deactivate product');
      }

      toast.success('Product deactivated');
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
  }

  const filtered = products.filter((product) => {
    const matchesSearch =
      `${product.name} ${product.slug} ${product.category_name_bn} ${product.category_name_en}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesSearch && (showInactive || product.is_active);
  });

  return (
    <div className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">CATALOG MANAGEMENT</span>
          <h2>Products</h2>
          <p>Manage products, descriptions and current prices.</p>
        </div>
        <button className="admin-primary-button" onClick={openCreate}>
          <Plus size={17} /> Add Product
        </button>
      </div>

      <div className="admin-product-toolbar">
        <label className="admin-product-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
          />
        </label>

        <label className="admin-inactive-toggle">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(event) => setShowInactive(event.target.checked)}
          />
          Show inactive
        </label>

        <button className="admin-refresh-button" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="admin-products-count">
        Showing {filtered.length} of {products.length} products
      </div>

      <div className="admin-products-table-wrap">
        <table className="admin-products-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Current Price</th>
              <th>Markets</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="admin-table-empty">Loading products...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="admin-table-empty">No products found.</td></tr>
            ) : filtered.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="admin-product-name">
                    <span className="admin-product-emoji">{product.emoji || '🛒'}</span>
                    <span>
                      <strong>{product.name}</strong>
                      <small>{product.slug}</small>
                    </span>
                  </div>
                </td>
                <td>{product.category_name_bn || product.category_slug}</td>
                <td className="admin-price-cell">
                  ৳{Number(product.current_price).toLocaleString('en-BD')}
                  <small>{product.unit}</small>
                </td>
                <td>{product.market_count}</td>
                <td>
                  <span className={`admin-status ${product.is_active ? 'active' : 'inactive'}`}>
                    {product.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td>
                  <div className="admin-product-actions">
                    <button title="Edit product" onClick={() => openEdit(product)}>
                      <Edit3 size={16} />
                    </button>
                    {product.is_active && (
                      <button
                        title="Deactivate product"
                        className="danger"
                        onClick={() => deactivateProduct(product)}
                      >
                        <Ban size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="admin-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setModal(false);
        }}>
          <div className="admin-product-modal">
            <div className="admin-modal-heading">
              <div>
                <h3>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
                <p>Enter the product information below.</p>
              </div>
              <button onClick={() => setModal(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveProduct}>
              <div className="admin-form-grid">
                <label className="admin-form-full">
                  Product Name *
                  <input required value={form.name} onChange={(e) => updateField('name', e.target.value)} />
                </label>

                <label>
                  Slug *
                  <input
                    required
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    value={form.slug}
                    onChange={(e) => updateField('slug', e.target.value)}
                    placeholder="example-product"
                  />
                </label>

                <label>
                  Category *
                  <select required value={form.category_slug} onChange={(e) => updateField('category_slug', e.target.value)}>
                    <option value="">Select category</option>
                    {categories.filter((category) => category.slug).map((category) => (
                      <option key={category.slug} value={category.slug}>
                        {category.name_bn} / {category.name_en}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Emoji
                  <input value={form.emoji} onChange={(e) => updateField('emoji', e.target.value)} />
                </label>

                <label>
                  Unit *
                  <input required value={form.unit} onChange={(e) => updateField('unit', e.target.value)} />
                </label>

                <label>
                  Current Price (৳) *
                  <input required type="number" min="0" step="0.01" value={form.current_price} onChange={(e) => updateField('current_price', e.target.value)} />
                </label>

                <label>
                  Image URL
                  <input type="url" value={form.image_url} onChange={(e) => updateField('image_url', e.target.value)} placeholder="https://..." />
                </label>

                <label className="admin-form-full">
                  Description
                  <textarea rows={3} value={form.description} onChange={(e) => updateField('description', e.target.value)} />
                </label>
              </div>

              <div className="admin-modal-actions">
                <button type="button" className="admin-secondary-button" onClick={() => setModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="admin-primary-button" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!loading && products.length === 0 && (
        <div className="admin-products-empty">
          <Package size={30} />
          <p>No products available.</p>
        </div>
      )}
    </div>
  );
}
