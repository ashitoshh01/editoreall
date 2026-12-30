import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import type { ServiceItem } from '@shared/types';
import { fetchAllAdminCollection, manageServicesCall } from '@/services/adminApi';

const EMPTY_SERVICE = {
  id: '',
  title: '',
  description: '',
  mediaUrl: '',
  published: true,
  displayOrder: 0,
};

export function AdminServicesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState(EMPTY_SERVICE);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const servicesQuery = useQuery({
    queryKey: ['admin', 'services'],
    queryFn: () => fetchAllAdminCollection<ServiceItem>('services'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await manageServicesCall('upsert', {
        item: {
          ...form,
          id: form.id || undefined,
          displayOrder: Number(form.displayOrder) || 0,
        },
      });
      setForm(EMPTY_SERVICE);
      setMessage('Service saved.');
      qc.invalidateQueries({ queryKey: ['admin', 'services'] });
      qc.invalidateQueries({ queryKey: ['public-content'] });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this service?')) return;
    await manageServicesCall('delete', { id });
    qc.invalidateQueries({ queryKey: ['admin', 'services'] });
    qc.invalidateQueries({ queryKey: ['public-content'] });
  };

  const inputClass =
    'w-full border border-[#080808]/20 px-3 py-2 text-sm focus:border-[#080808] focus:outline-none bg-white';

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">CMS</p>
        <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Services</h1>
      </div>

      {message && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{message}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#080808]/12 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            required
            placeholder="Service title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={`sm:col-span-2 ${inputClass}`}
          />
          <input
            type="number"
            min={0}
            placeholder="Order"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
            className={inputClass}
          />
        </div>
        <textarea
          required
          rows={2}
          placeholder="Short professional description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className={inputClass}
        />
        <input
          placeholder="Optional example media URL"
          value={form.mediaUrl}
          onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
          className={inputClass}
        />
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-sm">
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
            className="inline-flex items-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] text-white px-5 py-2.5 text-sm font-medium cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            <span>{form.id ? 'Save changes' : 'Add service'}</span>
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#080808]/12 divide-y divide-[#080808]/10">
        {servicesQuery.data?.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <div className="font-medium text-sm">{s.title}</div>
              <div className="text-xs text-[#6E6A66] truncate">{s.description}</div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setForm({
                    id: s.id,
                    title: s.title,
                    description: s.description,
                    mediaUrl: s.mediaUrl,
                    published: s.published,
                    displayOrder: s.displayOrder,
                  })
                }
                className="text-xs font-semibold hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(s.id)}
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
