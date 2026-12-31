import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { ENQUIRY_PRIORITIES, ENQUIRY_STATUSES } from '@shared/schemas';
import type { EnquiryPriority, EnquiryStatus, EnquiryTask } from '@shared/types';
import {
  addEnquiryNoteCall,
  archiveEnquiryCall,
  deleteEnquiryCall,
  deleteEnquiryNoteCall,
  fetchEnquiryDetail,
  updateEnquiryStatusCall,
  updateEnquiryTasksCall,
} from '@/services/adminApi';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  formatShortDate,
  safeExternalHref,
} from '@/utils/format';
import { getPriorityVisual } from '@/components/admin/priorityStyles';

const QUICK_TASKS = [
  'Confirm brief & assets',
  'Rough cut v1',
  '3D render / motion pass',
  'Color grade & sound mix',
  'Final export & delivery',
];

const LIFECYCLE_STEPS: Array<{ label: string; status: EnquiryStatus; matches: EnquiryStatus[] }> = [
  { label: 'New', status: 'New', matches: ['New'] },
  {
    label: 'Discussion',
    status: 'Discussing',
    matches: ['Reviewing', 'Contacted', 'Discussing', 'Quoted'],
  },
  { label: 'Pending Work', status: 'In Progress', matches: ['Confirmed', 'In Progress'] },
  { label: 'Completed', status: 'Completed', matches: ['Completed'] },
];

export function AdminEnquiryDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [noteBody, setNoteBody] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['admin', 'enquiry', id],
    queryFn: () => fetchEnquiryDetail(id),
    enabled: Boolean(id),
  });

  const enquiry = detailQuery.data?.enquiry;
  const notes = detailQuery.data?.notes ?? [];
  const tasks = enquiry?.tasks ?? [];

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'enquiry', id] });
    qc.invalidateQueries({ queryKey: ['admin'] });
  };

  const handleStatusChange = async (next: EnquiryStatus) => {
    if (!enquiry) return;
    setSaving(true);
    setFeedback('');
    try {
      await updateEnquiryStatusCall({ enquiryId: enquiry.id, status: next });
      setFeedback(
        next === 'Completed'
          ? 'Project marked Completed and shifted to Completed Clients.'
          : `Status updated to ${next}.`
      );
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
      await updateEnquiryStatusCall({ enquiryId: enquiry.id, priority: next });
      setFeedback(`Priority updated to ${next}.`);
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update priority.');
    } finally {
      setSaving(false);
    }
  };

  const saveTasks = async (nextTasks: EnquiryTask[]) => {
    if (!enquiry) return;
    setSaving(true);
    setFeedback('');
    try {
      await updateEnquiryTasksCall({ enquiryId: enquiry.id, tasks: nextTasks });
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update deliverables checklist.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTask = async (title: string) => {
    const clean = title.trim();
    if (!clean) return;
    const nextTask: EnquiryTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      done: false,
      createdAt: new Date().toISOString(),
    };
    setNewTaskTitle('');
    await saveTasks([...tasks, nextTask]);
  };

  const handleToggleTask = async (taskId: string) => {
    const next = tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
    await saveTasks(next);
  };

  const handleDeleteTask = async (taskId: string) => {
    await saveTasks(tasks.filter((t) => t.id !== taskId));
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiry || !noteBody.trim()) return;
    setSaving(true);
    setFeedback('');
    try {
      await addEnquiryNoteCall({ enquiryId: enquiry.id, body: noteBody.trim() });
      setNoteBody('');
      setFeedback('Comment saved.');
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to add comment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!enquiry || !window.confirm('Delete this comment?')) return;
    setSaving(true);
    try {
      await deleteEnquiryNoteCall({ enquiryId: enquiry.id, noteId });
      refresh();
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
      setFeedback(shouldArchive ? 'Client archived.' : 'Client restored.');
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to update archive state.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClient = async () => {
    if (!enquiry) return;
    if (!window.confirm(`Permanently delete ${enquiry.fullName} and all comments?`)) return;
    setSaving(true);
    try {
      await deleteEnquiryCall(enquiry.id);
      qc.invalidateQueries({ queryKey: ['admin'] });
      navigate('/admin/enquiries', { replace: true });
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Delete failed.');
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
        <span>Loading client record...</span>
      </div>
    );
  }

  if (!enquiry) {
    return (
      <div className="space-y-4">
        <Link to="/admin/enquiries" className="inline-flex items-center gap-1.5 text-sm font-medium">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Clients &amp; Pipeline</span>
        </Link>
        <p className="text-sm text-[#454545]">Client enquiry not found.</p>
      </div>
    );
  }

  const waUrl = buildWhatsAppUrl(enquiry.whatsapp || enquiry.phone);
  const igUrl = buildInstagramUrl(enquiry.instagram);
  const doneCount = tasks.filter((t) => t.done).length;
  const taskProgress = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const vis = getPriorityVisual(enquiry.priority, enquiry.budgetTier);

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header & Lifecycle Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/admin/enquiries"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E6A66] hover:text-[#080808]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Pipeline</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-medium tracking-[-0.03em]">{enquiry.fullName}</h1>
            <span className="font-mono text-xs bg-[#080808] text-white px-2.5 py-1">
              {enquiry.referenceId}
            </span>
            <span className={`text-xs font-semibold uppercase px-2.5 py-1 ${vis.badgeClass}`}>
              {enquiry.budgetTierLabel || vis.shortLabel}
            </span>
            {enquiry.status === 'Completed' && (
              <span className="inline-flex items-center gap-1 bg-emerald-700 text-white text-xs font-semibold px-2.5 py-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Completed Client</span>
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#6E6A66]">
            Received {formatShortDate(enquiry.createdAt)} · Updated{' '}
            {formatShortDate(enquiry.updatedAt)}
            {enquiry.completedAt ? ` · Completed ${formatShortDate(enquiry.completedAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enquiry.status !== 'Completed' ? (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleStatusChange('Completed')}
              className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Mark Completed</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleStatusChange('In Progress')}
              className="inline-flex items-center gap-1.5 bg-[#080808] hover:bg-[#FE2806] text-white px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
            >
              <span>Reopen to Pending Work</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleArchiveToggle}
            disabled={saving}
            className="inline-flex items-center gap-1.5 border border-[#080808]/25 hover:border-[#080808] px-3 py-2 text-xs font-semibold bg-white cursor-pointer"
          >
            <Archive className="h-3.5 w-3.5" />
            <span>{enquiry.status === 'Archived' ? 'Restore' : 'Archive'}</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteClient}
            disabled={saving}
            aria-label="Delete client enquiry"
            className="inline-flex items-center gap-1 border border-[#080808]/15 hover:border-[#FE2806] hover:text-[#FE2806] px-2.5 py-2 text-xs font-semibold bg-white cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive 4-step stage stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#080808]/12 bg-white">
        {LIFECYCLE_STEPS.map((step, i) => {
          const active = step.matches.includes(enquiry.status);
          return (
            <button
              key={step.label}
              type="button"
              disabled={saving}
              onClick={() => handleStatusChange(step.status)}
              className={`flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold cursor-pointer transition-colors border-b sm:border-b-0 ${
                i < 3 ? 'sm:border-r border-[#080808]/12' : ''
              } ${
                active
                  ? step.status === 'Completed'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-[#080808] text-white'
                  : 'bg-white text-[#454545] hover:bg-[#FDF8F4]'
              }`}
            >
              <span className="tabular-nums opacity-70">0{i + 1}</span>
              <span>{step.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="border-l-2 border-[#FE2806] bg-white px-4 py-2.5 text-sm">{feedback}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Pending Work Deliverables Checklist */}
          <div className="bg-white border border-[#080808]/12 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Pending work &amp; deliverables</h2>
              {tasks.length > 0 && (
                <span className="text-xs font-semibold tabular-nums text-[#454545]">
                  {doneCount}/{tasks.length} done ({taskProgress}%)
                </span>
              )}
            </div>

            {tasks.length > 0 && (
              <div className="h-1.5 w-full bg-[#EFEAE4]">
                <div
                  style={{ width: `${taskProgress}%` }}
                  className="h-full bg-emerald-600 transition-all duration-300"
                />
              </div>
            )}

            <div className="divide-y divide-[#080808]/10">
              {tasks.length === 0 ? (
                <p className="text-xs text-[#6E6A66] py-1">
                  No deliverables tracked yet. Add tasks below or click a quick preset.
                </p>
              ) : (
                tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer bg-transparent border-0 p-0"
                    >
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center border ${
                          task.done
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'border-[#080808]/30 bg-white'
                        }`}
                      >
                        {task.done && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          task.done ? 'line-through text-[#6E6A66]' : 'text-[#080808]'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      aria-label={`Remove task ${task.title}`}
                      className="text-[#6E6A66] hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddTask(newTaskTitle);
              }}
              className="flex gap-2 pt-2"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add pending deliverable (e.g. Rough cut v1, Color grade)..."
                className="flex-1 border border-[#080808]/20 px-3 py-2 text-sm focus:border-[#080808] focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving || !newTaskTitle.trim()}
                className="inline-flex items-center gap-1 bg-[#080808] hover:bg-[#FE2806] disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_TASKS.filter((qt) => !tasks.some((t) => t.title === qt)).map((qt) => (
                <button
                  key={qt}
                  type="button"
                  disabled={saving}
                  onClick={() => handleAddTask(qt)}
                  className="text-[11px] border border-[#080808]/15 hover:border-[#080808] px-2 py-1 text-[#454545] hover:text-[#080808] bg-[#FAF6F2] cursor-pointer"
                >
                  + {qt}
                </button>
              ))}
            </div>
          </div>

          {/* Full Project Brief */}
          <div className="bg-white border border-[#080808]/12 p-6 space-y-4">
            <h2 className="text-base font-semibold">Project brief</h2>
            {enquiry.projectTitle && (
              <p className="text-sm font-semibold text-[#080808]">{enquiry.projectTitle}</p>
            )}
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#222] bg-[#FDF8F4] border-l-2 border-[#FE2806] p-4">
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

          {/* Comments & Activity Feed */}
          <div className="bg-white border border-[#080808]/12 p-6 space-y-4">
            <h2 className="text-base font-semibold">Comments &amp; internal notes ({notes.length})</h2>
            <form onSubmit={handleAddNote} className="space-y-3">
              <textarea
                rows={3}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write a comment about client feedback, revisions, pricing, or next steps..."
                className="w-full border border-[#080808]/20 p-3 text-sm focus:border-[#080808] focus:outline-none"
              />
              <button
                type="submit"
                disabled={saving || !noteBody.trim()}
                className="bg-[#080808] hover:bg-[#FE2806] disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Post comment
              </button>
            </form>

            <div className="divide-y divide-[#080808]/10 pt-2">
              {notes.length === 0 ? (
                <p className="text-xs text-[#6E6A66]">No comments yet.</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="py-3 text-sm flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="whitespace-pre-wrap text-[#080808] leading-relaxed">{n.body}</p>
                      <p className="mt-1 text-[11px] text-[#6E6A66]">
                        {n.authorEmail} · {formatShortDate(n.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(n.id)}
                      aria-label="Delete comment"
                      className="text-[#6E6A66] hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-1 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Status, Priority & Contact */}
        <div className="space-y-6">
          <div className={`${vis.cardTintClass} ${vis.borderLeftClass} border border-[#080808]/12 p-5 space-y-4`}>
            <h2 className="text-sm font-semibold">Client status &amp; tier</h2>
            <div className="text-xs text-[#454545]">
              <div>
                <span className="font-semibold text-[#080808]">Email policy: </span>
                {vis.emailPolicyText}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#6E6A66] mb-1">
                Detailed status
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
                <span className="truncate">WA: {enquiry.whatsapp}</span>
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
                <span className="truncate">Tel: {enquiry.phone}</span>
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
                <span className="truncate">IG: {enquiry.instagram}</span>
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
