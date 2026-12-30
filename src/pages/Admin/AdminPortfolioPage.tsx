import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2, Upload } from 'lucide-react';
import type { PortfolioItem } from '@shared/types';
import {
  fetchAllAdminCollection,
  managePortfolioCall,
  uploadPublicMedia,
} from '@/services/adminApi';

const EMPTY_FORM = {
  id: '',
  title: '',
  slug: '',
  description: '',
  category: '',
  thumbnailUrl: '',
  previewVideoUrl: '',
  fullVideoUrl: '',
  externalUrl: '',
  mediaType: 'video' as PortfolioItem['mediaType'],
  featured: true,
  published: true,
  displayOrder: 0,
};

export function AdminPortfolioPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');

  const itemsQuery = useQuery({
    queryKey: ['admin', 'portfolio'],
    queryFn: () => fetchAllAdminCollection<PortfolioItem>('portfolio'),
  });

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'thumbnailUrl' | 'previewVideoUrl' | 'fullVideoUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage('');
    try {
      const url = await uploadPublicMedia('portfolio', file);
      setForm((prev) => ({ ...prev, [field]: url }));
      setMessage(`Uploaded ${file.name}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await managePortfolioCall('upsert', {
        item: {
          ...form,
          id: form.id || undefined,
          slug:
            form.slug ||
            form.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, ''),
          displayOrder: Number(form.displayOrder) || 0,
        },
      });
      setForm(EMPTY_FORM);
      setMessage('Portfolio item saved.');
      qc.invalidateQueries({ queryKey: ['admin', 'portfolio'] });
      qc.invalidateQueries({ queryKey: ['public-content'] });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save portfolio item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this portfolio project?')) return;
    setSaving(true);
    try {
      await managePortfolioCall('delete', { id });
      qc.invalidateQueries({ queryKey: ['admin', 'portfolio'] });
      qc.invalidateQueries({ queryKey: ['public-content'] });
      setMessage('Portfolio item deleted.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to delete item.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full border border-[#080808]/20 px-3 py-2 text-sm focus:border-[#080808] focus:outline-none bg-white';

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">CMS</p>
        <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Portfolio</h1>
      </div>

      {message && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{message}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#080808]/12 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">
            {form.id ? 'Edit project' : 'Add new project'}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_FORM)}
              className="text-xs font-medium text-[#FE2806] cursor-pointer bg-transparent border-0"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            required
            placeholder="Project title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputClass}
          />
          <input
            required
            placeholder="Category (e.g. 3D Environments)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className={inputClass}
          />
          <input
            type="number"
            min={0}
            placeholder="Display order"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
            className={inputClass}
          />
        </div>

        <textarea
          rows={2}
          placeholder="Short description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className={inputClass}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex gap-2">
            <input
              required
              placeholder="Thumbnail URL"
              value={form.thumbnailUrl}
              onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              className={inputClass}
            />
            <label className="inline-flex items-center gap-1 border border-[#080808]/25 px-3 text-xs font-medium cursor-pointer shrink-0 hover:bg-black/5">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => handleUpload(e, 'thumbnailUrl')}
              />
            </label>
          </div>
          <input
            placeholder="External project URL (optional)"
            value={form.externalUrl}
            onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
            className={inputClass}
          />
          <div className="flex gap-2">
            <input
              placeholder="Preview video URL (optional)"
              value={form.previewVideoUrl}
              onChange={(e) => setForm({ ...form, previewVideoUrl: e.target.value })}
              className={inputClass}
            />
            <label className="inline-flex items-center gap-1 border border-[#080808]/25 px-3 text-xs font-medium cursor-pointer shrink-0 hover:bg-black/5">
              <Upload className="h-3.5 w-3.5" />
              <span>MP4</span>
              <input
                type="file"
                accept="video/mp4,video/webm"
                className="hidden"
                onChange={(e) => handleUpload(e, 'previewVideoUrl')}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <input
              placeholder="Full video URL (optional)"
              value={form.fullVideoUrl}
              onChange={(e) => setForm({ ...form, fullVideoUrl: e.target.value })}
              className={inputClass}
            />
            <label className="inline-flex items-center gap-1 border border-[#080808]/25 px-3 text-xs font-medium cursor-pointer shrink-0 hover:bg-black/5">
              <Upload className="h-3.5 w-3.5" />
              <span>MP4</span>
              <input
                type="file"
                accept="video/mp4,video/webm"
                className="hidden"
                onChange={(e) => handleUpload(e, 'fullVideoUrl')}
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="accent-[#FE2806]"
            />
            <span>Featured on homepage</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="accent-[#FE2806]"
            />
            <span>Published</span>
          </label>
          <button
            type="submit"
            disabled={saving || uploading}
            className="ml-auto inline-flex items-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] disabled:opacity-50 text-white px-5 py-2.5 text-sm font-medium cursor-pointer"
          >
            {saving || uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>{form.id ? 'Save changes' : 'Add project'}</span>
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {itemsQuery.data?.map((item) => (
          <div key={item.id} className="bg-white border border-[#080808]/12 flex flex-col">
            <div className="aspect-[4/3] overflow-hidden bg-black/5">
              <img
                src={item.thumbnailUrl}
                alt={item.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-4 flex-1 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm">{item.title}</h3>
                  <p className="text-xs text-[#6E6A66]">
                    {item.category} · Order {item.displayOrder}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 ${
                    item.published ? 'bg-[#080808] text-white' : 'bg-black/10 text-[#454545]'
                  }`}
                >
                  {item.published ? 'Live' : 'Draft'}
                </span>
              </div>
              <div className="mt-auto pt-3 flex items-center justify-between border-t border-[#080808]/10">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      id: item.id,
                      title: item.title,
                      slug: item.slug,
                      description: item.description,
                      category: item.category,
                      thumbnailUrl: item.thumbnailUrl,
                      previewVideoUrl: item.previewVideoUrl,
                      fullVideoUrl: item.fullVideoUrl,
                      externalUrl: item.externalUrl,
                      mediaType: item.mediaType,
                      featured: item.featured,
                      published: item.published,
                      displayOrder: item.displayOrder,
                    })
                  }
                  className="text-xs font-semibold text-[#080808] hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-0"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="text-[#6E6A66] hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
