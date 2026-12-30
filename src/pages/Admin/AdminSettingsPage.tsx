import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save, Upload } from 'lucide-react';
import { fetchPublicSiteContent } from '@/services/publicContent';
import { updateSettingsCall, uploadPublicMedia } from '@/services/adminApi';
import { DEFAULT_PUBLIC_SETTINGS } from '@/config/defaults';

export function AdminSettingsPage() {
  const qc = useQueryClient();
  const contentQuery = useQuery({
    queryKey: ['public-content'],
    queryFn: fetchPublicSiteContent,
  });

  const [form, setForm] = useState(DEFAULT_PUBLIC_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (contentQuery.data?.settings) {
      setForm(contentQuery.data.settings);
    }
  }, [contentQuery.data?.settings]);

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'showreelUrl' | 'showreelPosterUrl' | 'aboutImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage('');
    try {
      const url = await uploadPublicMedia('studio', file);
      setForm((prev) => ({ ...prev, [field]: url }));
      setMessage(`Uploaded ${file.name}. Save settings to publish.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await updateSettingsCall(form);
      setMessage('Website settings published.');
      qc.invalidateQueries({ queryKey: ['public-content'] });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full border border-[#080808]/20 px-3 py-2 text-sm focus:border-[#080808] focus:outline-none bg-white';
  const labelClass = 'block text-xs font-semibold uppercase tracking-wider text-[#6E6A66] mb-1';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">CMS</p>
        <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Website Settings</h1>
      </div>

      {message && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{message}</div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-[#080808]/12 p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Hero line 1 (black)</label>
            <input
              value={form.heroLine1}
              onChange={(e) => setForm({ ...form, heroLine1: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Hero line 2 (red-orange)</label>
            <input
              value={form.heroLine2}
              onChange={(e) => setForm({ ...form, heroLine2: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Hero description</label>
          <textarea
            rows={2}
            value={form.heroDescription}
            onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Studio reel video URL</label>
            <div className="flex gap-2">
              <input
                value={form.showreelUrl}
                onChange={(e) => setForm({ ...form, showreelUrl: e.target.value })}
                placeholder="https://..."
                className={inputClass}
              />
              <label className="inline-flex items-center gap-1 border border-[#080808]/25 px-3 text-xs font-medium cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>MP4</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => handleUpload(e, 'showreelUrl')}
                />
              </label>
            </div>
          </div>
          <div>
            <label className={labelClass}>Studio reel label</label>
            <input
              value={form.showreelLabel}
              onChange={(e) => setForm({ ...form, showreelLabel: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div className="border-t border-[#080808]/10 pt-5 space-y-4">
          <div>
            <label className={labelClass}>About section heading</label>
            <input
              value={form.aboutHeading}
              onChange={(e) => setForm({ ...form, aboutHeading: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>About biography</label>
            <textarea
              rows={5}
              value={form.aboutBody}
              onChange={(e) => setForm({ ...form, aboutBody: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Creator / studio photo URL</label>
            <div className="flex gap-2">
              <input
                value={form.aboutImageUrl}
                onChange={(e) => setForm({ ...form, aboutImageUrl: e.target.value })}
                className={inputClass}
              />
              <label className="inline-flex items-center gap-1 border border-[#080808]/25 px-3 text-xs font-medium cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUpload(e, 'aboutImageUrl')}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="border-t border-[#080808]/10 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Instagram URL</label>
            <input
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Public contact email</label>
            <input
              type="email"
              value={form.publicEmail}
              onChange={(e) => setForm({ ...form, publicEmail: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>SEO Title</label>
            <input
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>SEO Description</label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 bg-[#080808] hover:bg-[#FE2806] disabled:opacity-50 text-white px-6 py-3 text-sm font-medium cursor-pointer"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>Publish settings</span>
        </button>
      </form>
    </div>
  );
}
