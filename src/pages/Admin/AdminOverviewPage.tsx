import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, CheckCircle2, Clock, Loader2, MessageSquare } from 'lucide-react';
import {
  fetchDashboardData,
  updateEnquiryStatusCall,
} from '@/services/adminApi';
import { formatShortDate } from '@/utils/format';
import { getPriorityVisual } from '@/components/admin/priorityStyles';

export function AdminOverviewPage() {
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const dashQuery = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: fetchDashboardData,
  });

  const handleMarkCompleted = async (id: string, name: string) => {
    setBusyId(id);
    setToast('');
    try {
      await updateEnquiryStatusCall({ enquiryId: id, status: 'Completed' });
      setToast(`${name} moved to Completed Clients.`);
      qc.invalidateQueries({ queryKey: ['admin'] });
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Could not update client status.');
    } finally {
      setBusyId(null);
    }
  };

  const c = dashQuery.data?.counts;
  const totalActive = (c?.newCount ?? 0) + (c?.inDiscussion ?? 0) + (c?.pendingWork ?? 0) + (c?.completed ?? 0);
  const pct = (val: number) => (totalActive > 0 ? `${Math.round((val / totalActive) * 100)}%` : '0%');

  const stats = [
    { label: 'New enquiries', value: c?.newCount ?? '—', to: '/admin/enquiries?stage=new', highlight: true },
    { label: 'In discussion', value: c?.inDiscussion ?? '—', to: '/admin/enquiries?stage=discussion' },
    { label: 'Pending work', value: c?.pendingWork ?? '—', to: '/admin/enquiries?stage=pending' },
    { label: 'Completed clients', value: c?.completed ?? '—', to: '/admin/enquiries?stage=completed' },
    { label: 'Open tasks', value: c?.openTasks ?? '—', to: '/admin/enquiries?stage=pending' },
    { label: 'Total clients', value: c?.total ?? '—', to: '/admin/enquiries?stage=all' },
  ];

  const pendingClients = dashQuery.data?.pendingClients ?? [];
  const recent = dashQuery.data?.recentEnquiries ?? [];
  const notifications = dashQuery.data?.notifications ?? [];
  const tiers = dashQuery.data?.tierCounts ?? { free: 0, good: 0, standard: 0, low: 0 };

  return (
    <div className="space-y-7 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Studio Command Center
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Overview</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/admin/enquiries?stage=completed"
            className="inline-flex items-center gap-1.5 border border-[#080808]/25 bg-white hover:border-[#080808] px-4 py-2.5 text-sm font-medium transition-colors"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>Completed</span>
          </Link>
          <Link
            to="/admin/enquiries"
            className="inline-flex items-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] text-white px-4 py-2.5 text-sm font-medium transition-colors"
          >
            <span>Open Pipeline</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {toast && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm text-[#080808]">
          {toast}
        </div>
      )}

      {dashQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-[#454545]">
          <Loader2 className="h-4 w-4 animate-spin text-[#FE2806]" />
          <span>Loading live client data...</span>
        </div>
      ) : dashQuery.isError ? (
        <div className="border-l-2 border-[#FE2806] bg-white p-4 text-sm text-[#080808]">
          {dashQuery.error instanceof Error ? dashQuery.error.message : 'Unable to load dashboard.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {stats.map((s) => (
              <Link
                key={s.label}
                to={s.to}
                className="group bg-white border border-[#080808]/12 hover:border-[#080808] p-4 transition-colors"
              >
                <div className="text-[11px] uppercase tracking-wider text-[#6E6A66] font-semibold">
                  {s.label}
                </div>
                <div
                  className={`mt-2 text-3xl font-semibold tracking-[-0.03em] tabular-nums ${
                    s.highlight ? 'text-[#FE2806]' : 'text-[#080808]'
                  }`}
                >
                  {s.value}
                </div>
              </Link>
            ))}
          </div>

          {/* Budget & Priority Tier Breakdown */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Link
              to="/admin/enquiries?priority=Urgent"
              className="bg-[#FE2806]/[0.05] border border-[#080808]/12 border-l-4 border-l-[#FE2806] p-4 hover:border-[#FE2806] transition-colors"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#FE2806]">
                Free Budget · Highest
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#080808]">
                {tiers.free}
              </div>
              <div className="mt-0.5 text-[11px] text-[#454545]">Email alert enabled</div>
            </Link>

            <Link
              to="/admin/enquiries?priority=High"
              className="bg-emerald-50/55 border border-[#080808]/12 border-l-4 border-l-emerald-600 p-4 hover:border-emerald-600 transition-colors"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Good Clients (₹5k+ / Custom)
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#080808]">
                {tiers.good}
              </div>
              <div className="mt-0.5 text-[11px] text-[#454545]">Email alert enabled</div>
            </Link>

            <Link
              to="/admin/enquiries?priority=Normal"
              className="bg-amber-50/45 border border-[#080808]/12 border-l-4 border-l-amber-500 p-4 hover:border-amber-500 transition-colors"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                Standard (₹2k–₹5k)
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#080808]">
                {tiers.standard}
              </div>
              <div className="mt-0.5 text-[11px] text-[#454545]">Portal only (no email)</div>
            </Link>

            <Link
              to="/admin/enquiries?priority=Low"
              className="bg-slate-50/70 border border-[#080808]/12 border-l-4 border-l-slate-300 p-4 hover:border-slate-400 transition-colors"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Low Budget (≤ ₹2k)
              </div>
              <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#080808]">
                {tiers.low}
              </div>
              <div className="mt-0.5 text-[11px] text-[#454545]">Portal only (no email)</div>
            </Link>
          </div>

          {/* Pipeline distribution bar */}
          <div className="bg-white border border-[#080808]/12 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold">Client lifecycle distribution</h2>
              <span className="text-xs text-[#6E6A66]">{totalActive} active &amp; completed</span>
            </div>
            <div className="flex h-3 w-full overflow-hidden bg-[#F1ECE6]">
              <div
                style={{ width: pct(c?.newCount ?? 0) }}
                className="bg-[#FE2806]"
                title={`New: ${c?.newCount ?? 0}`}
              />
              <div
                style={{ width: pct(c?.inDiscussion ?? 0) }}
                className="bg-[#D97706]"
                title={`In Discussion: ${c?.inDiscussion ?? 0}`}
              />
              <div
                style={{ width: pct(c?.pendingWork ?? 0) }}
                className="bg-[#080808]"
                title={`Pending Work: ${c?.pendingWork ?? 0}`}
              />
              <div
                style={{ width: pct(c?.completed ?? 0) }}
                className="bg-emerald-600"
                title={`Completed: ${c?.completed ?? 0}`}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#454545]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 bg-[#FE2806]" /> New ({c?.newCount ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 bg-[#D97706]" /> Discussion ({c?.inDiscussion ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 bg-[#080808]" /> Pending Work ({c?.pendingWork ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 bg-emerald-600" /> Completed ({c?.completed ?? 0})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pending work spotlight */}
            <div className="lg:col-span-2 bg-white border border-[#080808]/12">
              <div className="flex items-center justify-between border-b border-[#080808]/10 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#FE2806]" />
                  <h2 className="text-base font-semibold">Pending work queue</h2>
                </div>
                <Link to="/admin/enquiries?stage=pending" className="text-xs font-medium text-[#FE2806]">
                  View all
                </Link>
              </div>
              {pendingClients.length === 0 ? (
                <div className="p-6 text-sm text-[#454545]">
                  No active edits in Pending Work yet. Move a confirmed client into Pending Work from
                  the pipeline to track deliverables here.
                </div>
              ) : (
                <div className="divide-y divide-[#080808]/10">
                  {pendingClients.map((client) => {
                    const doneTasks = client.tasks.filter((t) => t.done).length;
                    const totalTasks = client.tasks.length;
                    const vis = getPriorityVisual(client.priority, client.budgetTier);
                    return (
                      <div
                        key={client.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-[#FDF8F4] transition-colors ${vis.borderLeftClass}`}
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/admin/enquiries/${client.id}`}
                            className="flex flex-wrap items-center gap-2 group"
                          >
                            <span className="font-mono text-xs text-[#6E6A66]">
                              {client.referenceId}
                            </span>
                            <span className="truncate font-semibold text-sm group-hover:text-[#FE2806]">
                              {client.fullName}
                            </span>
                            <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 ${vis.badgeClass}`}>
                              {client.budgetTierLabel || vis.shortLabel}
                            </span>
                            <span className="text-[10px] font-semibold uppercase bg-[#080808] text-white px-1.5 py-0.5">
                              {client.status}
                            </span>
                          </Link>
                          <p className="mt-1 truncate text-xs text-[#454545]">
                            {client.projectTitle || client.projectDescription}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#6E6A66]">
                            <span>
                              Tasks: {totalTasks > 0 ? `${doneTasks}/${totalTasks} done` : 'none yet'}
                            </span>
                            {client.deadline && <span>Due: {client.deadline}</span>}
                            {(client.notesCount ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="h-3 w-3" /> {client.notesCount}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === client.id}
                          onClick={() => handleMarkCompleted(client.id, client.fullName)}
                          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center shrink-0 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{busyId === client.id ? 'Saving...' : 'Mark Completed'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right column: Recent + Email delivery log */}
            <div className="space-y-6">
              <div className="bg-white border border-[#080808]/12">
                <div className="flex items-center justify-between border-b border-[#080808]/10 px-5 py-4">
                  <h2 className="text-base font-semibold">Latest enquiries</h2>
                  <Link to="/admin/enquiries" className="text-xs font-medium text-[#FE2806]">
                    Pipeline
                  </Link>
                </div>
                {recent.length === 0 ? (
                  <div className="p-5 text-sm text-[#454545]">No enquiries stored yet.</div>
                ) : (
                  <div className="divide-y divide-[#080808]/10">
                    {recent.slice(0, 5).map((item) => (
                      <Link
                        key={item.id}
                        to={`/admin/enquiries/${item.id}`}
                        className="block px-5 py-3 hover:bg-[#FDF8F4] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-sm">{item.fullName}</span>
                          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 bg-[#080808]/8 text-[#080808]">
                            {item.status}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#6E6A66]">
                          <span className="font-mono">{item.referenceId}</span>
                          <span>{formatShortDate(item.createdAt)}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#080808]/12">
                <div className="border-b border-[#080808]/10 px-5 py-4">
                  <h2 className="text-base font-semibold">Email alerts</h2>
                </div>
                {notifications.length === 0 ? (
                  <div className="p-5 text-xs text-[#6E6A66]">No email events logged yet.</div>
                ) : (
                  <div className="divide-y divide-[#080808]/10">
                    {notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="px-5 py-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-medium">{n.referenceId}</span>
                          <span
                            className={`uppercase font-semibold tracking-wider ${
                              n.status === 'sent'
                                ? 'text-emerald-700'
                                : n.status === 'failed'
                                  ? 'text-[#FE2806]'
                                  : n.status === 'skipped-low-budget'
                                    ? 'text-slate-500'
                                    : 'text-[#6E6A66]'
                            }`}
                          >
                            {n.status === 'skipped-low-budget' ? 'portal only' : n.status}
                          </span>
                        </div>
                        {n.lastError && (
                          <div className="mt-0.5 truncate text-[11px] text-[#6E6A66]">
                            {n.lastError}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
