import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
} from 'lucide-react';
import { ENQUIRY_PRIORITIES, ENQUIRY_STATUSES } from '@shared/schemas';
import type { EnquiryPriority, EnquiryStatus } from '@shared/types';
import {
  addEnquiryNoteCall,
  archiveEnquiryCall,
  fetchEnquiryDetail,
  updateEnquiryStatusCall,
} from '@/services/adminApi';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  formatShortDate,
  safeExternalHref,
} from '@/utils/format';

export function AdminEnquiryDetailPage() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const [noteBody, setNoteBody] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['admin', 'enquiry', id],
    queryFn: () => fetchEnquiryDetail(id),
    enabled: Boolean(id),
  });

  const enquiry = detailQuery.data?.enquiry;
  const notes = detailQuery.data?.notes ?? [];

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'enquiry', id] });
    qc.invalidateQueries({ queryKey: ['admin', 'enquiries'] });
    qc.invalidateQueries({ queryKey: ['admin', 'counts'] });
  };

  const handleStatusChange = async (next: EnquiryStatus) => {
    if (!enquiry) return;
    setSaving(true);
    setFeedback('');
    try {
      await updateEnquiryStatusCall({
        enquiryId: enquiry.id,
        status: next,
        expectedUpdatedAt: enquiry.updatedAt || undefined,
      });
      setFeedback(`Status updated to ${next}.`);
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  };

  const handlePriorityChange = async (next: EnquiryPriority) => {
    if (!enquiry) return;
    setSaving(true);
    setFeedback('');
    try {
      await updateEnquiryStatusCall({
        enquiryId: enquiry.id,
        priority: next,
      });
      setFeedback(`Priority updated to ${next}.`);
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update priority.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiry || !noteBody.trim()) return;
    setSaving(true);
    setFeedback('');
    try {
      await addEnquiryNoteCall({ enquiryId: enquiry.id, body: noteBody.trim() });
      setNoteBody('');
      setFeedback('Internal note saved.');
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to add note.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!enquiry) return;
    const shouldArchive = enquiry.status !== 'Archived';
    setSaving(true);
    setFeedback('');
    try {
      await archiveEnquiryCall({ enquiryId: enquiry.id, archived: shouldArchive });
      setFeedback(shouldArchive ? 'Enquiry archived.' : 'Enquiry restored.');
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update archive state.');
    } finally {
      setSaving(false);
    }
  };

  const copyText = (val: string, label: string) => {
    navigator.clipboard.writeText(val).catch(() => {});
    setFeedback(`Copied ${label}.`);
  };

  if (detailQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-[#454545]">
        <Loader2 className="h-4 w-4 animate-spin text-[#FE2806]" />
        <span>Loading enquiry...</span>
      </div>
    );
  }

  if (!enquiry) {
    return (
      <div className="space-y-4">
        <Link to="/admin/enquiries" className="inline-flex items-center gap-1.5 text-sm font-medium">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to enquiries</span>
        </Link>
        <p className="text-sm text-[#454545]">Enquiry not found.</p>
      </div>
    );
  }

  const waUrl = buildWhatsAppUrl(enquiry.whatsapp || enquiry.phone);
  const igUrl = buildInstagramUrl(enquiry.instagram);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/enquiries"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E6A66] hover:text-[#080808]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All enquiries</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-medium tracking-[-0.03em]">{enquiry.fullName}</h1>
            <span className="font-mono text-xs bg-[#080808] text-white px-2.5 py-1">
              {enquiry.referenceId}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#6E6A66]">
            Received {formatShortDate(enquiry.createdAt)} · Updated{' '}
            {formatShortDate(enquiry.updatedAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={handleArchiveToggle}
          disabled={saving}
          className="inline-flex items-center gap-1.5 border border-[#080808]/25 hover:border-[#080808] px-3.5 py-2 text-xs font-semibold bg-white cursor-pointer"
        >
          <Archive className="h-3.5 w-3.5" />
          <span>{enquiry.status === 'Archived' ? 'Restore' : 'Archive'}</span>
        </button>
      </div>

      {feedback && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{feedback}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#080808]/12 p-6 space-y-4">
            <h2 className="text-base font-semibold">Project brief</h2>
            {enquiry.projectTitle && (
              <p className="text-sm font-medium text-[#080808]">{enquiry.projectTitle}</p>
            )}
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#222]">
              {enquiry.projectDescription}
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#080808]/10 pt-4 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Project types</dt>
                <dd className="mt-1">
                  {[...enquiry.projectTypes, enquiry.customProjectType].filter(Boolean).join(', ') ||
                    '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Budget</dt>
                <dd className="mt-1">
                  {enquiry.budget ? `${enquiry.budget} (${enquiry.currency})` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Duration</dt>
                <dd className="mt-1">{enquiry.videoDuration || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Deadline</dt>
                <dd className="mt-1">{enquiry.deadline || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Deliverables</dt>
                <dd className="mt-1">{enquiry.deliverables || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Style / mood</dt>
                <dd className="mt-1">{enquiry.preferredStyle || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Footage</dt>
                <dd className="mt-1">{enquiry.footageAvailability || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-[#6E6A66]">Company</dt>
                <dd className="mt-1">{enquiry.companyName || '—'}</dd>
              </div>
            </dl>

            {enquiry.referenceUrls.length > 0 && (
              <div className="border-t border-[#080808]/10 pt-4">
                <h3 className="text-xs font-semibold uppercase text-[#6E6A66] mb-2">
                  Reference URLs
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {enquiry.referenceUrls.map((url) => (
                    <li key={url}>
                      <a
                        href={safeExternalHref(url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#080808] underline underline-offset-4 hover:text-[#FE2806] break-all"
                      >
                        <span>{url}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {enquiry.additionalInformation && (
              <div className="border-t border-[#080808]/10 pt-4">
                <h3 className="text-xs font-semibold uppercase text-[#6E6A66] mb-1.5">
                  Additional information
                </h3>
                <p className="whitespace-pre-wrap text-sm text-[#454545]">
                  {enquiry.additionalInformation}
                </p>
              </div>
            )}
          </div>

          {/* Internal notes */}
          <div className="bg-white border border-[#080808]/12 p-6 space-y-4">
            <h2 className="text-base font-semibold">Internal notes (private)</h2>
            <form onSubmit={handleAddNote} className="space-y-3">
              <textarea
                rows={3}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Add pricing notes, call summary, or next steps..."
                className="w-full border border-[#080808]/20 p-3 text-sm focus:border-[#080808] focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving || !noteBody.trim()}
                className="bg-[#080808] hover:bg-[#FE2806] disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Save note
              </button>
            </form>

            <div className="divide-y divide-[#080808]/10 pt-2">
              {notes.length === 0 ? (
                <p className="text-xs text-[#6E6A66]">No internal notes yet.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="py-3 text-sm">
                    <p className="whitespace-pre-wrap text-[#080808]">{n.body}</p>
                    <p className="mt-1 text-[11px] text-[#6E6A66]">
                      {n.authorEmail} · {formatShortDate(n.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right sidebar: Status & Contact */}
        <div className="space-y-6">
          <div className="bg-white border border-[#080808]/12 p-5 space-y-4">
            <h2 className="text-sm font-semibold">Workflow</h2>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#6E6A66] mb-1">
                Status
              </label>
              <select
                value={enquiry.status}
                disabled={saving}
                onChange={(e) => handleStatusChange(e.target.value as EnquiryStatus)}
                className="w-full border border-[#080808]/20 px-3 py-2 text-sm bg-white"
              >
                {ENQUIRY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#6E6A66] mb-1">
                Priority
              </label>
              <select
                value={enquiry.priority}
                disabled={saving}
                onChange={(e) => handlePriorityChange(e.target.value as EnquiryPriority)}
                className="w-full border border-[#080808]/20 px-3 py-2 text-sm bg-white"
              >
                {ENQUIRY_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#080808]/12 p-5 space-y-3 text-sm">
            <h2 className="text-sm font-semibold">Contact details</h2>
            {enquiry.email && (
              <div className="flex items-center justify-between gap-2">
                <a
                  href={`mailto:${enquiry.email}`}
                  className="inline-flex items-center gap-1.5 text-[#080808] hover:text-[#FE2806] truncate"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{enquiry.email}</span>
                </a>
                <button
                  type="button"
                  onClick={() => copyText(enquiry.email, 'email')}
                  aria-label="Copy email"
                  className="p-1 hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {enquiry.whatsapp && (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">{enquiry.whatsapp}</span>
                <button
                  type="button"
                  onClick={() => copyText(enquiry.whatsapp, 'WhatsApp')}
                  aria-label="Copy WhatsApp"
                  className="p-1 hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {enquiry.phone && (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">{enquiry.phone}</span>
                <button
                  type="button"
                  onClick={() => copyText(enquiry.phone, 'phone')}
                  aria-label="Copy phone"
                  className="p-1 hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {enquiry.instagram && (
              <div className="flex items-center justify-between gap-2">
                <span className="truncate">{enquiry.instagram}</span>
                <button
                  type="button"
                  onClick={() => copyText(enquiry.instagram, 'Instagram')}
                  aria-label="Copy Instagram"
                  className="p-1 hover:text-[#FE2806] cursor-pointer bg-transparent border-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            {enquiry.otherContact && <p className="text-xs text-[#454545]">{enquiry.otherContact}</p>}

            <div className="flex flex-col gap-2 pt-3 border-t border-[#080808]/10">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] text-white px-3 py-2 text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Open WhatsApp chat</span>
                </a>
              )}
              {igUrl && (
                <a
                  href={igUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 border border-[#080808] px-3 py-2 text-xs font-semibold hover:bg-[#080808] hover:text-white transition-colors"
                >
                  <span>Open Instagram profile</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
