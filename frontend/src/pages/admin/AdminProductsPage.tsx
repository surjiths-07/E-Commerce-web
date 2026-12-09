import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { Category, Pagination, Product } from '../../types';
import { formatCurrency } from '../../utils/format';

const TEMPLATE_IMAGE_PRESETS = [
  '/img/single_product_1.png',
  '/img/single_product_2.png',
  '/img/single_product_3.png',
  '/img/tranding_item/tranding_item_1.png',
  '/img/tranding_item/tranding_item_2.png',
  '/img/tranding_item/tranding_item_3.png',
  '/img/product/product_list_1.png',
  '/img/product/product_list_2.png',
];

export const AdminProductsPage: React.FC = () => {
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('10');
  const [imagesText, setImagesText] = useState('/img/single_product_1.png');
  const [featured, setFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get<{ success: boolean; data: Product[]; pagination: Pagination }>(
          `/products?includeInactive=true&limit=15&page=${page}&search=${encodeURIComponent(
            search
          )}`
        ),
        api.get<{ success: boolean; data: Category[] }>('/categories'),
      ]);
      setProducts(prodRes.data.data);
      setPagination(prodRes.data.pagination);
      setCategories(catRes.data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load products'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setCategoryId(categories[0] ? String(categories[0].id) : '');
    setDescription('');
    setPrice('');
    setDiscountPrice('');
    setStockQuantity('15');
    setImagesText('/img/single_product_1.png');
    setFeatured(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditing(product);
    setName(product.name);
    setCategoryId(String(product.category_id));
    setDescription(product.description);
    setPrice(String(product.price));
    setDiscountPrice(product.discount_price !== null ? String(product.discount_price) : '');
    setStockQuantity(String(product.stock_quantity));
    setImagesText(product.images.join('\n'));
    setFeatured(product.featured);
    setIsActive(product.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const images = imagesText
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (images.length === 0) {
      showToast('Please provide at least one image URL.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category_id: Number(categoryId),
        name,
        description,
        price: Number(price),
        discount_price: discountPrice.trim() ? Number(discountPrice) : null,
        stock_quantity: Number(stockQuantity),
        images,
        featured,
        is_active: isActive,
      };

      if (editing) {
        await api.put(`/products/${editing.id}`, payload);
        showToast('Product updated successfully.', 'success');
      } else {
        await api.post('/products', payload);
        showToast('New product created successfully.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to save product'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock_quantity + delta);
    try {
      await api.put(`/products/${product.id}`, { stock_quantity: nextStock });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock_quantity: nextStock } : p))
      );
      showToast(`Updated "${product.name}" stock to ${nextStock}.`, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update stock'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to delete product'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#4B3049] m-0">Products &amp; Inventory</h2>
          <p className="text-sm text-[#795376] m-0 mt-1">
            Manage catalog listings, pricing, featured spotlights, and live stock levels.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B08EAD] hover:bg-[#4B3049] text-white text-sm font-medium border-0 cursor-pointer transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Search bar */}
      <div className="bg-white border border-[#E4D3DF] rounded-2xl p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-[#795376]" />
        <input
          type="text"
          placeholder="Search products by title or category..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="flex-1 border-0 outline-none text-sm text-[#4B3049]"
        />
      </div>

      {/* Products Table */}
      <div className="bg-white border border-[#E4D3DF] rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fbf9ff] border-b border-[#E4D3DF] text-xs uppercase text-[#795376]">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Stock Control</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDF2] text-sm">
                {products.map((prod) => (
                  <tr key={prod.id} className="hover:bg-[#fbf9ff]">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.images[0] || '/img/product/product_list_1.png'}
                          alt={prod.name}
                          className="w-12 h-12 rounded-lg object-cover border border-[#E4D3DF]"
                        />
                        <div>
                          <p className="font-semibold text-[#4B3049] m-0">{prod.name}</p>
                          <p className="text-xs text-[#795376] m-0">
                            ID #{prod.id} {prod.featured ? '· Featured' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#795376]">{prod.category_name}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#4B3049]">
                        {formatCurrency(prod.discount_price ?? prod.price)}
                      </span>
                      {prod.discount_price !== null && (
                        <span className="block text-xs line-through text-[#795376]">
                          {formatCurrency(prod.price)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-2 bg-[#F4EDF2] rounded-full px-2 py-1">
                        <button
                          type="button"
                          onClick={() => handleQuickStock(prod, -1)}
                          className="w-6 h-6 rounded-full bg-white text-[#4B3049] border-0 cursor-pointer font-bold"
                        >
                          -
                        </button>
                        <span
                          className={`min-w-[28px] text-center text-xs font-bold ${
                            prod.stock_quantity <= 5 ? 'text-rose-700' : 'text-[#4B3049]'
                          }`}
                        >
                          {prod.stock_quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(prod, 1)}
                          className="w-6 h-6 rounded-full bg-white text-[#4B3049] border-0 cursor-pointer font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          prod.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {prod.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        className="p-2 rounded-lg bg-[#F4EDF2] text-[#4B3049] hover:bg-[#B08EAD] hover:text-white border-0 cursor-pointer transition"
                        aria-label={`Edit ${prod.name}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(prod)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border-0 cursor-pointer transition"
                        aria-label={`Delete ${prod.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn_3 cursor-pointer disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-[#4B3049]">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="btn_3 cursor-pointer disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Create / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[10050] bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-[#E4D3DF] my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#F4EDF2] mb-5">
              <h3 className="text-xl font-bold text-[#4B3049] m-0">
                {editing ? 'Edit Product' : 'Create Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="bg-transparent border-0 text-[#795376] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                    Price ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                    Sale Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="Optional"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                  Image URLs (one per line) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-xs font-mono"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {TEMPLATE_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setImagesText((prev) =>
                          prev.includes(preset)
                            ? prev
                            : prev.trim()
                            ? `${prev.trim()}\n${preset}`
                            : preset
                        )
                      }
                      className="text-[11px] px-2 py-1 rounded bg-[#F4EDF2] text-[#4B3049] border-0 cursor-pointer hover:bg-[#E4D3DF]"
                    >
                      + {preset.split('/').pop()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm text-[#4B3049] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-[#B08EAD]"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-[#4B3049] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#B08EAD]"
                  />
                  <span>Visible in Storefront</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#F4EDF2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4D3DF] bg-white text-[#4B3049] text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-[#B08EAD] hover:bg-[#4B3049] text-white text-sm font-medium border-0 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Delete "${deleteTarget?.name}"? Historical order records will remain intact, but the product will be removed from the storefront and active carts.`}
        confirmLabel="Delete Product"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
