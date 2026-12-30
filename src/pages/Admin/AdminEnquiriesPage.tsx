import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, Loader2, Search } from 'lucide-react';
import { ENQUIRY_PRIORITIES, ENQUIRY_STATUSES } from '@shared/schemas';
import type { EnquiryPriority, EnquiryStatus } from '@shared/types';
import { fetchEnquiriesPage } from '@/services/adminApi';
import { formatShortDate, sanitizeCsvCell } from '@/utils/format';

export function AdminEnquiriesPage() {
  const [status, setStatus] = useState<EnquiryStatus | ''>('');
  const [priority, setPriority] = useState<EnquiryPriority | ''>('');
  const [search, setSearch] = useState('');

  const queryRes = useQuery({
    queryKey: ['admin', 'enquiries', status, priority],
    queryFn: () => fetchEnquiriesPage({ pageSize: 50, status, priority }),
  });

  const filtered = useMemo(() => {
    const items = queryRes.data?.items ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.referenceId.toLowerCase().includes(q) ||
        i.fullName.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.companyName.toLowerCase().includes(q) ||
        i.projectTitle.toLowerCase().includes(q)
    );
  }, [queryRes.data?.items, search]);

  const handleExportCsv = () => {
    const headers = [
      'Reference ID',
      'Date',
      'Status',
      'Priority',
      'Full Name',
      'Email',
      'WhatsApp',
      'Phone',
      'Instagram',
      'Company',
      'Project Types',
      'Budget',
      'Currency',
      'Deadline',
      'Description',
    ];
    const rows = filtered.map((e) =>
      [
        e.referenceId,
        formatShortDate(e.createdAt),
        e.status,
        e.priority,
        e.fullName,
        e.email,
        e.whatsapp,
        e.phone,
        e.instagram,
        e.companyName,
        e.projectTypes.join('; '),
        e.budget,
        e.currency,
        e.deadline,
        e.projectDescription,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );

    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `editoreall-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Inbox
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Enquiries</h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={!filtered.length}
          className="inline-flex items-center gap-2 border border-[#080808] px-4 py-2 text-sm font-medium hover:bg-[#080808] hover:text-white disabled:opacity-40 transition-colors cursor-pointer bg-white"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white border border-[#080808]/12 p-4">
        <div className="sm:col-span-2 relative">
          <Search className="h-4 w-4 text-[#6E6A66] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference ID, client, email, company..."
            className="w-full border border-[#080808]/20 pl-9 pr-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as EnquiryStatus | '')}
          className="border border-[#080808]/20 px-3 py-2 text-sm bg-white"
        >
          <option value="">All statuses</option>
          {ENQUIRY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as EnquiryPriority | '')}
          className="border border-[#080808]/20 px-3 py-2 text-sm bg-white"
        >
          <option value="">All priorities</option>
          {ENQUIRY_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#080808]/12 overflow-x-auto">
        {queryRes.isLoading ? (
          <div className="p-8 flex items-center gap-2 text-sm text-[#454545]">
            <Loader2 className="h-4 w-4 animate-spin text-[#FE2806]" />
            <span>Loading enquiries...</span>
          </div>
        ) : queryRes.isError ? (
          <div className="p-8 text-sm text-[#FE2806]">
            Failed to load enquiries. Check Firestore indexes and admin permissions.
          </div>
        ) : !filtered.length ? (
          <div className="p-8 text-sm text-[#454545]">No enquiries match your current filters.</div>
        ) : (
          <table className="w-full text-left text-sm min-w-[720px]">
            <thead className="border-b border-[#080808]/12 bg-[#FAF6F2] text-xs uppercase tracking-wider text-[#6E6A66]">
              <tr>
                <th className="px-4 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Project</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Priority</th>
                <th className="px-4 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#080808]/10">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[#FDF8F4]">
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      to={`/admin/enquiries/${item.id}`}
                      className="font-semibold text-[#080808] hover:text-[#FE2806]"
                    >
                      {item.referenceId}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/enquiries/${item.id}`} className="font-medium hover:text-[#FE2806]">
                      {item.fullName}
                    </Link>
                    <div className="text-xs text-[#6E6A66]">
                      {item.email || item.whatsapp || item.instagram || item.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate text-[#454545]">
                    {item.projectTitle || item.projectTypes.join(', ') || item.projectDescription}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-block bg-[#080808] text-white text-[11px] px-2 py-0.5">
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-[#454545]">{item.priority}</td>
                  <td className="px-4 py-3 text-xs text-[#6E6A66] whitespace-nowrap">
                    {formatShortDate(item.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
