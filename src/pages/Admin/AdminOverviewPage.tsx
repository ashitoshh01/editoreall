import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import {
  fetchDashboardCounts,
  fetchEnquiriesPage,
  fetchRecentNotifications,
} from '@/services/adminApi';
import { formatShortDate } from '@/utils/format';

export function AdminOverviewPage() {
  const countsQuery = useQuery({
    queryKey: ['admin', 'counts'],
    queryFn: fetchDashboardCounts,
  });

  const recentQuery = useQuery({
    queryKey: ['admin', 'recent-enquiries'],
    queryFn: () => fetchEnquiriesPage({ pageSize: 6 }),
  });

  const notifQuery = useQuery({
    queryKey: ['admin', 'notifications'],
    queryFn: fetchRecentNotifications,
  });

  const c = countsQuery.data;
  const stats = [
    { label: 'Total enquiries', value: c?.total ?? '—' },
    { label: 'New', value: c?.newCount ?? '—', highlight: true },
    { label: 'Awaiting response', value: c?.awaitingResponse ?? '—' },
    { label: 'Confirmed', value: c?.confirmed ?? '—' },
    { label: 'In progress', value: c?.inProgress ?? '—' },
    { label: 'Completed', value: c?.completed ?? '—' },
  ];

  const unconfiguredCount =
    notifQuery.data?.filter((n) => n.status === 'unconfigured').length ?? 0;

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FE2806]">
            Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-medium tracking-[-0.03em]">Overview</h1>
        </div>
        <Link
          to="/admin/enquiries"
          className="inline-flex items-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] text-white px-4 py-2.5 text-sm font-medium transition-colors"
        >
          <span>Manage enquiries</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {countsQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-[#454545]">
          <Loader2 className="h-4 w-4 animate-spin text-[#FE2806]" />
          <span>Loading live Firestore counts...</span>
        </div>
      ) : countsQuery.isError ? (
        <div className="border-l-2 border-[#FE2806] bg-white p-4 text-sm text-[#080808]">
          Unable to load dashboard metrics. Ensure Firestore rules and composite indexes are deployed.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="bg-white border border-[#080808]/12 p-4">
              <div className="text-xs text-[#6E6A66] font-medium">{s.label}</div>
              <div
                className={`mt-2 text-3xl font-semibold tracking-[-0.03em] tabular-nums ${
                  s.highlight ? 'text-[#FE2806]' : 'text-[#080808]'
                }`}
              >
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {unconfiguredCount > 0 && (
        <div className="border-l-2 border-[#FE2806] bg-white p-4 text-sm">
          <strong>Email notification status:</strong> {unconfiguredCount} recent notification(s)
          were marked <code>unconfigured</code>. Set <code>RESEND_API_KEY</code>,{' '}
          <code>EMAIL_FROM_ADDRESS</code>, and <code>ADMIN_NOTIFICATION_EMAIL</code> in Firebase
          Secret Manager to enable live email delivery.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#080808]/12">
          <div className="flex items-center justify-between border-b border-[#080808]/10 px-5 py-4">
            <h2 className="text-base font-semibold">Recent enquiries</h2>
            <Link to="/admin/enquiries" className="text-xs font-medium text-[#FE2806]">
              View all
            </Link>
          </div>
          {recentQuery.isLoading ? (
            <div className="p-5 text-sm text-[#454545]">Loading...</div>
          ) : !recentQuery.data?.items.length ? (
            <div className="p-5 text-sm text-[#454545]">No enquiries received yet.</div>
          ) : (
            <div className="divide-y divide-[#080808]/10">
              {recentQuery.data.items.map((item) => (
                <Link
                  key={item.id}
                  to={`/admin/enquiries/${item.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#FDF8F4] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#6E6A66]">{item.referenceId}</span>
                      <span className="truncate font-medium text-sm">{item.fullName}</span>
                    </div>
                    <p className="truncate text-xs text-[#454545] mt-0.5">
                      {item.projectTitle || item.projectDescription}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block bg-[#080808] text-white text-[11px] px-2 py-0.5">
                      {item.status}
                    </span>
                    <div className="text-[11px] text-[#6E6A66] mt-1">
                      {formatShortDate(item.createdAt)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#080808]/12">
          <div className="border-b border-[#080808]/10 px-5 py-4">
            <h2 className="text-base font-semibold">Email queue status</h2>
          </div>
          {!notifQuery.data?.length ? (
            <div className="p-5 text-sm text-[#454545]">No notification events yet.</div>
          ) : (
            <div className="divide-y divide-[#080808]/10">
              {notifQuery.data.slice(0, 6).map((n) => (
                <div key={n.id} className="px-5 py-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-medium">{n.referenceId}</span>
                    <span
                      className={`uppercase font-semibold tracking-wider ${
                        n.status === 'sent'
                          ? 'text-emerald-700'
                          : n.status === 'failed'
                            ? 'text-[#FE2806]'
                            : 'text-[#6E6A66]'
                      }`}
                    >
                      {n.status}
                    </span>
                  </div>
                  <div className="text-[#454545] mt-0.5">
                    {n.recipientType} notification · {n.attempts} attempt(s)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
