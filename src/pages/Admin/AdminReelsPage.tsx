import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2, Upload } from 'lucide-react';
import type { ReelItem } from '@shared/types';
import {
  fetchAllAdminCollection,
  manageReelsCall,
  uploadPublicMedia,
} from '@/services/adminApi';

const EMPTY_REEL = {
  id: '',
  title: '',
  instagramUrl: '',
  thumbnailUrl: '',
  caption: '',
  verifiedViews: '',
  verifiedLikes: '',
  popular: true,
  published: true,
  displayOrder: 0,
};

export function AdminReelsPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY_REEL);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const reelsQuery = useQuery({
    queryKey: ['admin', 'reels'],
    queryFn: () => fetchAllAdminCollection<ReelItem>('popularReels'),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadPublicMedia('reels', file);
      setForm((prev) => ({ ...prev, thumbnailUrl: url }));
      setMessage('Thumbnail uploaded.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await manageReelsCall('upsert', {
        item: {
          id: form.id || undefined,
          title: form.title,
          instagramUrl: form.instagramUrl,
          thumbnailUrl: form.thumbnailUrl,
          caption: form.caption,
          verifiedViews: form.verifiedViews === '' ? null : Number(form.verifiedViews),
          verifiedLikes: form.verifiedLikes === '' ? null : Number(form.verifiedLikes),
          popular: form.popular,
          published: form.published,
          displayOrder: Number(form.displayOrder) || 0,
        },
      });
      setForm(EMPTY_REEL);
      setMessage('Instagram reel saved.');
      qc.invalidateQueries({ queryKey: ['admin', 'reels'] });
      qc.invalidateQueries({ queryKey: ['public-content'] });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save reel.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this reel entry?')) return;
    await manageReelsCall('delete', { id });
    qc.invalidateQueries({ queryKey: ['admin', 'reels'] });
    qc.invalidateQueries({ queryKey: ['public-content'] });
  };

  const inputClass =
    'w-full border border-[#080808]/20 px-3 py-2 text-sm focus:border-[#080808] focus:outline-none bg-white';

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">CMS</p>
        <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Instagram Reels</h1>
      </div>

      {message && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{message}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#080808]/12 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            placeholder="Reel title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={inputClass}
          />
          <input
            required
            placeholder="https://www.instagram.com/reel/..."
            value={form.instagramUrl}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            className={inputClass}
          />
          <div className="flex gap-2">
            <input
              placeholder="Thumbnail URL"
              value={form.thumbnailUrl}
              onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              className={inputClass}
            />
            <label className="inline-flex items-center gap-1 border border-[#080808]/25 px-3 text-xs font-medium cursor-pointer shrink-0">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
            </label>
          </div>
          <input
            type="number"
            min={0}
            placeholder="Display order"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
            className={inputClass}
          />
          <input
            type="number"
            min={0}
            placeholder="Verified views (leave empty if unverified)"
            value={form.verifiedViews}
            onChange={(e) => setForm({ ...form, verifiedViews: e.target.value })}
            className={inputClass}
          />
          <input
            type="number"
            min={0}
            placeholder="Verified likes (leave empty if unverified)"
            value={form.verifiedLikes}
            onChange={(e) => setForm({ ...form, verifiedLikes: e.target.value })}
            className={inputClass}
          />
        </div>
        <textarea
          rows={2}
          placeholder="Caption"
          value={form.caption}
          onChange={(e) => setForm({ ...form, caption: e.target.value })}
          className={inputClass}
        />
        <div className="flex flex-wrap items-center gap-6 text-sm">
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
            disabled={saving}
            className="ml-auto inline-flex items-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] text-white px-5 py-2.5 text-sm font-medium cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            <span>{form.id ? 'Update reel' : 'Add reel'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#080808]/12 divide-y divide-[#080808]/10">
        {reelsQuery.data?.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <div className="font-medium text-sm truncate">{r.title}</div>
              <div className="text-xs text-[#6E6A66] truncate">{r.instagramUrl}</div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setForm({
                    id: r.id,
                    title: r.title,
                    instagramUrl: r.instagramUrl,
                    thumbnailUrl: r.thumbnailUrl,
                    caption: r.caption,
                    verifiedViews: r.verifiedViews === null ? '' : String(r.verifiedViews),
                    verifiedLikes: r.verifiedLikes === null ? '' : String(r.verifiedLikes),
                    popular: r.popular,
                    published: r.published,
                    displayOrder: r.displayOrder,
                  })
                }
                className="text-xs font-semibold hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(r.id)}
                className="text-[#6E6A66] hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
