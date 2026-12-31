import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  CheckCircle2,
  Download,
  Kanban,
  List,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  PlayCircle,
  Search,
} from 'lucide-react';
import { ENQUIRY_PRIORITIES } from '@shared/schemas';
import type { EnquiryPriority, EnquiryRecord, EnquiryStatus } from '@shared/types';
import {
  fetchAllEnquiries,
  updateEnquiryStatusCall,
} from '@/services/adminApi';
import {
  buildWhatsAppUrl,
  formatShortDate,
  sanitizeCsvCell,
} from '@/utils/format';
import { getPriorityVisual } from '@/components/admin/priorityStyles';

type StageKey = 'pipeline' | 'new' | 'discussion' | 'pending' | 'completed' | 'archived' | 'all';

const DISCUSSION_SET = new Set<EnquiryStatus>(['Reviewing', 'Contacted', 'Discussing', 'Quoted']);
const PENDING_SET = new Set<EnquiryStatus>(['Confirmed', 'In Progress']);
const ARCHIVED_SET = new Set<EnquiryStatus>(['Declined', 'Spam', 'Archived']);

const PRIORITY_WEIGHT: Record<string, number> = {
  Urgent: 0,
  High: 1,
  Normal: 2,
  Low: 3,
};

function getClientStage(status: EnquiryStatus): Exclude<StageKey, 'pipeline' | 'all'> {
  if (status === 'New') return 'new';
  if (DISCUSSION_SET.has(status)) return 'discussion';
  if (PENDING_SET.has(status)) return 'pending';
  if (status === 'Completed') return 'completed';
  return 'archived';
}

export function AdminEnquiriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qc = useQueryClient();

  const rawStage = (searchParams.get('stage') || 'pipeline') as StageKey;
  const stage: StageKey = [
    'pipeline',
    'new',
    'discussion',
    'pending',
    'completed',
    'archived',
    'all',
  ].includes(rawStage)
    ? rawStage
    : 'pipeline';

  const urlPriority = (searchParams.get('priority') || '') as EnquiryPriority | '';
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [priority, setPriority] = useState<EnquiryPriority | ''>(
    ENQUIRY_PRIORITIES.includes(urlPriority as EnquiryPriority) ? urlPriority : ''
  );
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const queryRes = useQuery({
    queryKey: ['admin', 'enquiries'],
    queryFn: fetchAllEnquiries,
  });

  const allItems = useMemo(() => queryRes.data ?? [], [queryRes.data]);

  const counts = useMemo(() => {
    const map = { new: 0, discussion: 0, pending: 0, completed: 0, archived: 0 };
    for (const item of allItems) {
      map[getClientStage(item.status)] += 1;
    }
    return map;
  }, [allItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allItems.filter((item) => {
      if (priority && item.priority !== priority) return false;
      if (stage === 'pipeline' && ARCHIVED_SET.has(item.status)) return false;
      if (stage === 'new' && item.status !== 'New') return false;
      if (stage === 'discussion' && !DISCUSSION_SET.has(item.status)) return false;
      if (stage === 'pending' && !PENDING_SET.has(item.status)) return false;
      if (stage === 'completed' && item.status !== 'Completed') return false;
      if (stage === 'archived' && !ARCHIVED_SET.has(item.status)) return false;

      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.projectTitle.toLowerCase().includes(q) ||
        item.projectDescription.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'oldest') {
      sorted.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
    } else if (sortBy === 'priority') {
      sorted.sort(
        (a, b) => (PRIORITY_WEIGHT[a.priority] ?? 9) - (PRIORITY_WEIGHT[b.priority] ?? 9)
      );
    } else {
      sorted.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
    return sorted;
  }, [allItems, priority, stage, search, sortBy]);

  const setStage = (next: StageKey) => {
    setSearchParams(next === 'pipeline' ? {} : { stage: next });
  };

  const quickMove = async (item: EnquiryRecord, nextStatus: EnquiryStatus, message: string) => {
    setBusyId(item.id);
    setFeedback('');
    try {
      await updateEnquiryStatusCall({ enquiryId: item.id, status: nextStatus });
      setFeedback(`${item.fullName}: ${message}`);
      qc.invalidateQueries({ queryKey: ['admin'] });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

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
      'Tasks Done',
      'Tasks Total',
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
        e.tasks.filter((t) => t.done).length,
        e.tasks.length,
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
    a.download = `editoreall-clients-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ key: StageKey; label: string; count: number }> = [
    {
      key: 'pipeline',
      label: 'Active Pipeline',
      count: counts.new + counts.discussion + counts.pending + counts.completed,
    },
    { key: 'new', label: 'New', count: counts.new },
    { key: 'discussion', label: 'In Discussion', count: counts.discussion },
    { key: 'pending', label: 'Pending Work', count: counts.pending },
    { key: 'completed', label: 'Completed Clients', count: counts.completed },
    { key: 'archived', label: 'Archived', count: counts.archived },
    { key: 'all', label: 'All', count: allItems.length },
  ];

  const boardColumns: Array<{
    key: 'new' | 'discussion' | 'pending' | 'completed';
    title: string;
    accent: string;
    items: EnquiryRecord[];
  }> = [
    {
      key: 'new',
      title: 'New Enquiries',
      accent: 'border-t-[#FE2806]',
      items: filtered.filter((i) => i.status === 'New'),
    },
    {
      key: 'discussion',
      title: 'In Discussion',
      accent: 'border-t-amber-500',
      items: filtered.filter((i) => DISCUSSION_SET.has(i.status)),
    },
    {
      key: 'pending',
      title: 'Pending Work',
      accent: 'border-t-[#080808]',
      items: filtered.filter((i) => PENDING_SET.has(i.status)),
    },
    {
      key: 'completed',
      title: 'Completed Clients',
      accent: 'border-t-emerald-600',
      items: filtered.filter((i) => i.status === 'Completed'),
    },
  ];

  const renderClientCard = (item: EnquiryRecord) => {
    const waUrl = buildWhatsAppUrl(item.whatsapp || item.phone);
    const doneTasks = item.tasks.filter((t) => t.done).length;
    const totalTasks = item.tasks.length;
    const isBusy = busyId === item.id;
    const vis = getPriorityVisual(item.priority, item.budgetTier);

    return (
      <article
        key={item.id}
        className={`${vis.cardTintClass} ${vis.borderLeftClass} border border-[#080808]/12 p-4 space-y-3 hover:border-[#080808]/40 transition-colors`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/admin/enquiries/${item.id}`}
              className="font-semibold text-sm text-[#080808] hover:text-[#FE2806] block truncate"
            >
              {item.fullName}
            </Link>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[#6E6A66]">
              <span className="font-mono">{item.referenceId}</span>
              <span>·</span>
              <span>{formatShortDate(item.createdAt)}</span>
            </div>
          </div>
          <span
            className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 shrink-0 ${vis.badgeClass}`}
          >
            {item.priority === 'Urgent'
              ? 'Free'
              : item.priority === 'High'
                ? 'Good'
                : item.priority}
          </span>
        </div>

        <p className="text-xs text-[#454545] line-clamp-2 leading-relaxed">
          {item.projectTitle || item.projectDescription}
        </p>

        {/* Budget / Deadline / Tasks / Comments metadata */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6E6A66]">
          <span className="inline-flex items-center gap-1 font-medium text-[#080808]">
            <span className={`h-1.5 w-1.5 rounded-full ${vis.dotClass}`} />
            {item.freeBudget
              ? 'Free Budget'
              : item.budget
                ? `${item.budget} ${item.currency}`
                : 'Custom Budget'}
          </span>
          {item.deadline && <span>Due: {item.deadline}</span>}
          {totalTasks > 0 && (
            <span className="font-medium text-[#080808]">
              Tasks {doneTasks}/{totalTasks}
            </span>
          )}
          {(item.notesCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" /> {item.notesCount}
            </span>
          )}
        </div>

        {item.lastNotePreview && (
          <p className="text-[11px] italic text-[#6E6A66] border-l-2 border-[#080808]/15 pl-2 line-clamp-1">
            &ldquo;{item.lastNotePreview}&rdquo;
          </p>
        )}

        {/* Quick actions */}
        <div className="pt-2.5 border-t border-[#080808]/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open WhatsApp"
                className="p-1.5 text-[#454545] hover:text-emerald-700 hover:bg-black/5"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </a>
            )}
            {item.email && (
              <a
                href={`mailto:${item.email}`}
                title="Send Email"
                className="p-1.5 text-[#454545] hover:text-[#FE2806] hover:bg-black/5"
              >
                <Mail className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {item.status === 'New' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => quickMove(item, 'Reviewing', 'moved to In Discussion.')}
                className="text-[10px] font-semibold border border-[#080808]/25 hover:border-[#080808] px-2 py-1 bg-white cursor-pointer"
              >
                Discuss
              </button>
            )}
            {(item.status === 'New' || DISCUSSION_SET.has(item.status)) && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => quickMove(item, 'In Progress', 'moved to Pending Work.')}
                className="inline-flex items-center gap-1 text-[10px] font-semibold bg-[#080808] hover:bg-[#FE2806] text-white px-2 py-1 cursor-pointer transition-colors"
              >
                <PlayCircle className="h-3 w-3" />
                <span>Start work</span>
              </button>
            )}
            {item.status !== 'Completed' && !ARCHIVED_SET.has(item.status) && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => quickMove(item, 'Completed', 'shifted to Completed Clients!')}
                className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white px-2 py-1 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="h-3 w-3" />
                <span>Done</span>
              </button>
            )}
            {item.status === 'Completed' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => quickMove(item, 'Archived', 'archived.')}
                className="inline-flex items-center gap-1 text-[10px] font-semibold border border-[#080808]/20 hover:border-[#080808] px-2 py-1 bg-white cursor-pointer"
              >
                <Archive className="h-3 w-3" />
                <span>Archive</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Client Workflow
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">
            {stage === 'completed' ? 'Completed Clients' : 'Clients & Pipeline'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#080808]/20 bg-white">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer ${
                viewMode === 'board' ? 'bg-[#080808] text-white' : 'text-[#454545]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold cursor-pointer ${
                viewMode === 'list' ? 'bg-[#080808] text-white' : 'text-[#454545]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!filtered.length}
            className="inline-flex items-center gap-1.5 border border-[#080808] px-3.5 py-2 text-xs font-semibold hover:bg-[#080808] hover:text-white disabled:opacity-40 transition-colors cursor-pointer bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {/* Stage tabs */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 border-b border-[#080808]/12 pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStage(t.key)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              stage === t.key
                ? 'bg-[#080808] text-white'
                : 'bg-white border border-[#080808]/12 text-[#454545] hover:border-[#080808]'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
                stage === t.key ? 'bg-white/20 text-white' : 'bg-black/6 text-[#080808]'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {feedback && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{feedback}</div>
      )}

      {/* Priority / Budget Tier Legend + Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: '' as const, label: 'All Tiers', dot: 'bg-[#080808]' },
          { value: 'Urgent' as const, label: 'Free Budget (Highest)', dot: 'bg-[#FE2806]' },
          { value: 'High' as const, label: 'Good Clients (₹5k+ / Custom)', dot: 'bg-emerald-600' },
          { value: 'Normal' as const, label: 'Standard (₹2k–5k)', dot: 'bg-amber-500' },
          { value: 'Low' as const, label: 'Low Budget (≤ ₹2k)', dot: 'bg-slate-400' },
        ].map((chip) => {
          const active = priority === chip.value;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => setPriority(chip.value)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#080808] text-white border-[#080808]'
                  : 'bg-white text-[#454545] border-[#080808]/15 hover:border-[#080808]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${chip.dot}`} />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search / Filter / Sort bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white border border-[#080808]/12 p-3.5">
        <div className="sm:col-span-2 relative">
          <Search className="h-4 w-4 text-[#6E6A66] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, client, email, project brief..."
            className="w-full border border-[#080808]/20 pl-9 pr-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
          />
        </div>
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
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
          className="border border-[#080808]/20 px-3 py-2 text-sm bg-white"
        >
          <option value="newest">Sort: Newest first</option>
          <option value="oldest">Sort: Oldest first</option>
          <option value="priority">Sort: Highest priority</option>
        </select>
      </div>

      {queryRes.isLoading ? (
        <div className="bg-white border border-[#080808]/12 p-8 flex items-center gap-2 text-sm text-[#454545]">
          <Loader2 className="h-4 w-4 animate-spin text-[#FE2806]" />
          <span>Loading clients from Firestore...</span>
        </div>
      ) : queryRes.isError ? (
        <div className="bg-white border-l-2 border-[#FE2806] p-6 text-sm text-[#080808]">
          {queryRes.error instanceof Error ? queryRes.error.message : 'Unable to load enquiries.'}
        </div>
      ) : viewMode === 'board' && stage === 'pipeline' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {boardColumns.map((col) => (
            <div key={col.key} className={`bg-[#EFEAE4]/60 border border-[#080808]/10 border-t-4 ${col.accent} p-3 space-y-3`}>
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#080808]">
                  {col.title}
                </h2>
                <span className="text-xs font-semibold tabular-nums text-[#6E6A66]">
                  {col.items.length}
                </span>
              </div>
              {col.items.length === 0 ? (
                <div className="border border-dashed border-[#080808]/15 p-4 text-xs text-[#6E6A66] text-center">
                  No clients here
                </div>
              ) : (
                col.items.map(renderClientCard)
              )}
            </div>
          ))}
        </div>
      ) : viewMode === 'board' ? (
        filtered.length === 0 ? (
          <div className="bg-white border border-[#080808]/12 p-8 text-sm text-[#454545]">
            No clients match this view.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(renderClientCard)}
          </div>
        )
      ) : (
        <div className="bg-white border border-[#080808]/12 overflow-x-auto">
          {!filtered.length ? (
            <div className="p-8 text-sm text-[#454545]">No clients match your current filters.</div>
          ) : (
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="border-b border-[#080808]/12 bg-[#FAF6F2] text-xs uppercase tracking-wider text-[#6E6A66]">
                <tr className="border-b border-[#080808]/12 bg-[#FAF6F2] text-xs uppercase tracking-wider text-[#6E6A66]">
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Client</th>
                  <th className="px-4 py-3 font-semibold">Budget / Priority</th>
                  <th className="px-4 py-3 font-semibold">Stage</th>
                  <th className="px-4 py-3 font-semibold">Tasks</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#080808]/10">
                {filtered.map((item) => {
                  const doneTasks = item.tasks.filter((t) => t.done).length;
                  const vis = getPriorityVisual(item.priority, item.budgetTier);
                  return (
                    <tr key={item.id} className={`hover:bg-[#FDF8F4] ${vis.borderLeftClass}`}>
                      <td className="px-4 py-3 font-mono text-xs">
                        <Link
                          to={`/admin/enquiries/${item.id}`}
                          className="font-semibold text-[#080808] hover:text-[#FE2806]"
                        >
                          {item.referenceId}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/admin/enquiries/${item.id}`}
                          className="font-medium hover:text-[#FE2806]"
                        >
                          {item.fullName}
                        </Link>
                        <div className="text-xs text-[#6E6A66]">
                          {item.email || item.whatsapp || item.instagram || item.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-block text-[10px] font-semibold uppercase px-1.5 py-0.5 ${vis.badgeClass}`}>
                          {item.budgetTierLabel || vis.shortLabel}
                        </span>
                        <div className="text-xs text-[#454545] mt-0.5">
                          {item.freeBudget
                            ? 'Free Budget'
                            : item.budget
                              ? `${item.budget} ${item.currency}`
                              : 'Custom'}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block text-[11px] font-medium px-2 py-0.5 ${
                            item.status === 'Completed'
                              ? 'bg-emerald-700 text-white'
                              : item.status === 'New'
                                ? 'bg-[#FE2806] text-white'
                                : 'bg-[#080808] text-white'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#454545]">
                        {item.tasks.length ? `${doneTasks}/${item.tasks.length}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6E6A66] whitespace-nowrap">
                        {formatShortDate(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {item.status !== 'Completed' && !ARCHIVED_SET.has(item.status) && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => quickMove(item, 'Completed', 'marked Completed!')}
                            className="inline-flex items-center gap-1 bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Complete</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
