import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getFirebaseStorage } from '@/lib/firebase/client';
import type {
  EnquiryNote,
  EnquiryPriority,
  EnquiryRecord,
  EnquiryStatus,
  EnquiryTask,
  NotificationQueueEntry,
  PortfolioItem,
  PublicWebsiteSettings,
  ReelItem,
  ServiceItem,
} from '@shared/types';

export interface DashboardCounts {
  total: number;
  newCount: number;
  inDiscussion: number;
  pendingWork: number;
  completed: number;
  archived: number;
  openTasks: number;
}

export interface DashboardResponse {
  counts: DashboardCounts;
  tierCounts: {
    free: number;
    good: number;
    standard: number;
    low: number;
  };
  pendingClients: EnquiryRecord[];
  recentEnquiries: EnquiryRecord[];
  notifications: NotificationQueueEntry[];
}

export class AdminApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function adminRequest<T>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const response = await fetch('/api/admin', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string; code?: string })
    | null;

  if (!response.ok) {
    throw new AdminApiError(
      data?.error || `Request failed (${response.status}).`,
      response.status,
      data?.code
    );
  }
  return (data ?? {}) as T;
}

export async function fetchDashboardData(): Promise<DashboardResponse> {
  return adminRequest<DashboardResponse>('dashboard');
}

export async function fetchAllEnquiries(): Promise<EnquiryRecord[]> {
  const data = await adminRequest<{ items: EnquiryRecord[] }>('listEnquiries');
  return data.items ?? [];
}

export async function fetchEnquiryDetail(id: string): Promise<{
  enquiry: EnquiryRecord | null;
  notes: EnquiryNote[];
}> {
  try {
    return await adminRequest<{ enquiry: EnquiryRecord | null; notes: EnquiryNote[] }>(
      'getEnquiry',
      { enquiryId: id }
    );
  } catch (err) {
    if (err instanceof AdminApiError && err.status === 404) {
      return { enquiry: null, notes: [] };
    }
    throw err;
  }
}

export async function updateEnquiryStatusCall(payload: {
  enquiryId: string;
  status?: EnquiryStatus;
  priority?: EnquiryPriority;
  assignedTo?: string;
}) {
  return adminRequest<{ success: boolean }>('updateEnquiry', payload);
}

export async function updateEnquiryTasksCall(payload: {
  enquiryId: string;
  tasks: EnquiryTask[];
}) {
  return adminRequest<{ success: boolean }>('updateTasks', payload);
}

export async function addEnquiryNoteCall(payload: { enquiryId: string; body: string }) {
  return adminRequest<{ success: boolean; noteId: string }>('addNote', payload);
}

export async function deleteEnquiryNoteCall(payload: { enquiryId: string; noteId: string }) {
  return adminRequest<{ success: boolean }>('deleteNote', payload);
}

export async function archiveEnquiryCall(payload: { enquiryId: string; archived: boolean }) {
  return adminRequest<{ success: boolean }>('updateEnquiry', {
    enquiryId: payload.enquiryId,
    status: payload.archived ? 'Archived' : 'Reviewing',
  });
}

export async function deleteEnquiryCall(enquiryId: string) {
  return adminRequest<{ success: boolean }>('deleteEnquiry', { enquiryId });
}

export async function managePortfolioCall(
  action: 'upsert' | 'delete',
  payload: { item?: Partial<PortfolioItem>; id?: string }
) {
  return adminRequest<{ success: boolean; id?: string }>(
    action === 'delete' ? 'deletePortfolio' : 'upsertPortfolio',
    payload
  );
}

export async function manageReelsCall(
  action: 'upsert' | 'delete',
  payload: { item?: Partial<ReelItem>; id?: string }
) {
  return adminRequest<{ success: boolean; id?: string }>(
    action === 'delete' ? 'deleteReel' : 'upsertReel',
    payload
  );
}

export async function manageServicesCall(
  action: 'upsert' | 'delete',
  payload: { item?: Partial<ServiceItem>; id?: string }
) {
  return adminRequest<{ success: boolean; id?: string }>(
    action === 'delete' ? 'deleteService' : 'upsertService',
    payload
  );
}

export async function updateSettingsCall(settings: Partial<PublicWebsiteSettings>) {
  return adminRequest<{ success: boolean }>('updateSettings', { settings });
}

export async function fetchAllAdminCollection<T>(
  collectionName: 'portfolio' | 'popularReels' | 'services'
): Promise<T[]> {
  const data = await adminRequest<{ items: T[] }>('listCollection', {
    collection: collectionName,
  });
  return data.items ?? [];
}

export async function uploadPublicMedia(
  folder: 'portfolio' | 'reels' | 'studio',
  file: File
): Promise<string> {
  const safeBase = file.name.toLowerCase().replace(/[^a-z0-9._-]/g, '-').slice(0, 64);
  const fileName = `${Date.now()}-${safeBase}`;
  const storageRef = ref(getFirebaseStorage(), `public/${folder}/${fileName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}
