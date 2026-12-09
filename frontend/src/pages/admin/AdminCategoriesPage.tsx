import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { Category } from '../../types';

export const AdminCategoriesPage: React.FC = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: Category[] }>('/categories');
      setCategories(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load categories'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug.trim() || undefined,
        description,
      };
      if (editing) {
        await api.put(`/categories/${editing.id}`, payload);
        showToast('Category updated.', 'success');
      } else {
        await api.post('/categories', payload);
        showToast('Category created.', 'success');
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to save category'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/categories/${deleteTarget.id}`);
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err, 'Cannot delete category'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#4B3049] m-0">Category Management</h2>
          <p className="text-sm text-[#795376] m-0 mt-1">
            Organize storefront collections and navigation filters.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B08EAD] hover:bg-[#4B3049] text-white text-sm font-medium border-0 cursor-pointer transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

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
                  <th className="py-3.5 px-4">Name</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Products</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDF2] text-sm">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#fbf9ff]">
                    <td className="py-3.5 px-4 font-semibold text-[#4B3049]">{cat.name}</td>
                    <td className="py-3.5 px-4 text-xs font-mono text-[#795376]">
                      {cat.slug}
                    </td>
                    <td className="py-3.5 px-4 text-[#795376] max-w-md truncate">
                      {cat.description || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#4B3049]">
                      {cat.product_count ?? 0}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="p-2 rounded-lg bg-[#F4EDF2] text-[#4B3049] hover:bg-[#B08EAD] hover:text-white border-0 cursor-pointer"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border-0 cursor-pointer"
                        aria-label={`Delete ${cat.name}`}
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

      {modalOpen && (
        <div className="fixed inset-0 z-[10050] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#E4D3DF]">
            <div className="flex items-center justify-between pb-4 border-b border-[#F4EDF2] mb-5">
              <h3 className="text-lg font-bold text-[#4B3049] m-0">
                {editing ? 'Edit Category' : 'Add Category'}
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
              <div>
                <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                  Category Name *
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
                  Slug (auto-generated if blank)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. home-living"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4B3049] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E4D3DF] text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3">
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
                  className="px-5 py-2 rounded-lg bg-[#B08EAD] hover:bg-[#4B3049] text-white text-sm font-medium border-0 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Delete category "${deleteTarget?.name}"? Categories with assigned products cannot be deleted until reassigned.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
