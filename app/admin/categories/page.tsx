'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus, Search, Edit3, Ban, X, RefreshCw, Tags
} from 'lucide-react';
import toast from 'react-hot-toast';

type Category = {
  slug: string;
  name_bn: string;
  name_en: string;
  emoji: string;
  sort_order: number;
  is_active: boolean;
  product_count: number;
};

const emptyForm = {
  slug: '',
  name_bn: '',
  name_en: '',
  emoji: '🛒',
  sort_order: '0',
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/categories', {
        cache: 'no-store',
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Categories load failed');
      }

      setCategories(data.categories || []);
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
    setEditingSlug(null);
    setForm(emptyForm);
    setModal(true);
  }

  function openEdit(category: Category) {
    setEditingSlug(category.slug);
    setForm({
      slug: category.slug,
      name_bn: category.name_bn,
      name_en: category.name_en,
      emoji: category.emoji || '🛒',
      sort_order: String(category.sort_order),
    });
    setModal(true);
  }

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);

    try {
      const response = await fetch(
        editingSlug
          ? `/api/admin/categories/${encodeURIComponent(editingSlug)}`
          : '/api/admin/categories',
        {
          method: editingSlug ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            sort_order: Number(form.sort_order),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Category save failed');
      }

      toast.success(
        editingSlug
          ? 'Category updated successfully'
          : 'Category added successfully'
      );

      setModal(false);
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function deactivateCategory(category: Category) {
    if (!window.confirm(`Deactivate "${category.name_bn}"?`)) return;

    try {
      const response = await fetch(
        `/api/admin/categories/${encodeURIComponent(category.slug)}`,
        { method: 'DELETE' }
      );
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Could not deactivate category');
      }

      toast.success('Category deactivated');
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
  }

  const filtered = categories.filter((category) => {
    const matchesSearch =
      `${category.name_bn} ${category.name_en} ${category.slug}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesSearch && (showInactive || category.is_active);
  });

  return (
    <div className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">CATALOG MANAGEMENT</span>
          <h2>Categories</h2>
          <p>Manage product categories and their display order.</p>
        </div>
        <button className="admin-primary-button" onClick={openCreate}>
          <Plus size={17} /> Add Category
        </button>
      </div>

      <div className="admin-product-toolbar">
        <label className="admin-product-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories..."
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

        <button
          className="admin-refresh-button"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="admin-products-count">
        Showing {filtered.length} of {categories.length} categories
      </div>

      <div className="admin-products-table-wrap">
        <table className="admin-products-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Slug</th>
              <th>Products</th>
              <th>Sort Order</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="admin-table-empty">
                  Loading categories...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="admin-table-empty">
                  No categories found.
                </td>
              </tr>
            ) : (
              filtered.map((category) => (
                <tr key={category.slug}>
                  <td>
                    <div className="admin-product-name">
                      <span className="admin-product-emoji">
                        {category.emoji || '🛒'}
                      </span>
                      <span>
                        <strong>{category.name_bn}</strong>
                        <small>{category.name_en}</small>
                      </span>
                    </div>
                  </td>
                  <td>{category.slug}</td>
                  <td>{category.product_count}</td>
                  <td>{category.sort_order}</td>
                  <td>
                    <span
                      className={`admin-status ${
                        category.is_active ? 'active' : 'inactive'
                      }`}
                    >
                      {category.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="admin-product-actions">
                      <button
                        title="Edit category"
                        onClick={() => openEdit(category)}
                      >
                        <Edit3 size={16} />
                      </button>
                      {category.is_active && (
                        <button
                          title="Deactivate category"
                          className="danger"
                          onClick={() => deactivateCategory(category)}
                        >
                          <Ban size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <div
          className="admin-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(false);
          }}
        >
          <div className="admin-product-modal">
            <div className="admin-modal-heading">
              <div>
                <h3>{editingSlug ? 'Edit Category' : 'Add New Category'}</h3>
                <p>Enter the category information below.</p>
              </div>
              <button onClick={() => setModal(false)} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveCategory}>
              <div className="admin-form-grid">
                <label>
                  Bengali Name *
                  <input
                    required
                    value={form.name_bn}
                    onChange={(event) =>
                      updateField('name_bn', event.target.value)
                    }
                    placeholder="যেমন: চাল"
                  />
                </label>

                <label>
                  English Name *
                  <input
                    required
                    value={form.name_en}
                    onChange={(event) =>
                      updateField('name_en', event.target.value)
                    }
                    placeholder="e.g. Rice"
                  />
                </label>

                <label className="admin-form-full">
                  Slug *
                  <input
                    required
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    value={form.slug}
                    disabled={Boolean(editingSlug)}
                    onChange={(event) =>
                      updateField('slug', event.target.value)
                    }
                    placeholder="example-category"
                  />
                  {editingSlug && (
                    <small>Existing category slug cannot be changed.</small>
                  )}
                </label>

                <label>
                  Emoji
                  <input
                    value={form.emoji}
                    onChange={(event) =>
                      updateField('emoji', event.target.value)
                    }
                  />
                </label>

                <label>
                  Sort Order *
                  <input
                    required
                    type="number"
                    step="1"
                    value={form.sort_order}
                    onChange={(event) =>
                      updateField('sort_order', event.target.value)
                    }
                  />
                </label>
              </div>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={() => setModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingSlug
                      ? 'Save Changes'
                      : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {!loading && categories.length === 0 && (
        <div className="admin-products-empty">
          <Tags size={30} />
          <p>No categories available.</p>
        </div>
      )}
    </div>
  );
}
