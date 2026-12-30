import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getFirebaseDb, getFirebaseFunctions, getFirebaseStorage } from '@/lib/firebase/client';
import { timestampToIso } from '@/utils/format';
import type {
  EnquiryNote,
  EnquiryPriority,
  EnquiryRecord,
  EnquiryStatus,
  NotificationQueueEntry,
  PortfolioItem,
  PublicWebsiteSettings,
  ReelItem,
  ServiceItem,
} from '@shared/types';

export interface DashboardCounts {
  total: number;
  newCount: number;
  awaitingResponse: number;
  confirmed: number;
  inProgress: number;
  completed: number;
}

export async function fetchDashboardCounts(): Promise<DashboardCounts> {
  const db = getFirebaseDb();
  const col = collection(db, 'enquiries');

  const [total, newC, reviewing, confirmed, inProgress, completed] = await Promise.all([
    getCountFromServer(col),
    getCountFromServer(query(col, where('status', '==', 'New'))),
    getCountFromServer(query(col, where('status', '==', 'Reviewing'))),
    getCountFromServer(query(col, where('status', '==', 'Confirmed'))),
    getCountFromServer(query(col, where('status', '==', 'In Progress'))),
    getCountFromServer(query(col, where('status', '==', 'Completed'))),
  ]);

  return {
    total: total.data().count,
    newCount: newC.data().count,
    awaitingResponse: newC.data().count + reviewing.data().count,
    confirmed: confirmed.data().count,
    inProgress: inProgress.data().count,
    completed: completed.data().count,
  };
}

function mapEnquiry(d: QueryDocumentSnapshot): EnquiryRecord {
  const data = d.data();
  return {
    id: d.id,
    referenceId: String(data.referenceId || ''),
    fullName: String(data.fullName || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    whatsapp: String(data.whatsapp || ''),
    instagram: String(data.instagram || ''),
    otherContact: String(data.otherContact || ''),
    companyName: String(data.companyName || ''),
    projectTitle: String(data.projectTitle || ''),
    projectTypes: Array.isArray(data.projectTypes) ? data.projectTypes.map(String) : [],
    customProjectType: String(data.customProjectType || ''),
    projectDescription: String(data.projectDescription || ''),
    preferredStyle: String(data.preferredStyle || ''),
    deliverables: String(data.deliverables || ''),
    videoDuration: String(data.videoDuration || ''),
    budget: String(data.budget || ''),
    currency: String(data.currency || 'INR'),
    deadline: String(data.deadline || ''),
    referenceUrls: Array.isArray(data.referenceUrls) ? data.referenceUrls.map(String) : [],
    footageAvailability: String(data.footageAvailability || ''),
    preferredContactMethod: (data.preferredContactMethod as EnquiryRecord['preferredContactMethod']) || '',
    additionalInformation: String(data.additionalInformation || ''),
    privacyAcknowledged: Boolean(data.privacyAcknowledged),
    status: (data.status as EnquiryStatus) || 'New',
    priority: (data.priority as EnquiryPriority) || 'Normal',
    assignedTo: String(data.assignedTo || ''),
    source: String(data.source || 'website'),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    archivedAt: data.archivedAt ? timestampToIso(data.archivedAt) : null,
  };
}

export async function fetchEnquiriesPage(options: {
  pageSize?: number;
  status?: EnquiryStatus | '';
  priority?: EnquiryPriority | '';
  cursor?: QueryDocumentSnapshot | null;
}) {
  const db = getFirebaseDb();
  const constraints = [];
  if (options.status) constraints.push(where('status', '==', options.status));
  if (options.priority) constraints.push(where('priority', '==', options.priority));
  constraints.push(orderBy('createdAt', 'desc'));
  if (options.cursor) constraints.push(startAfter(options.cursor));
  constraints.push(limit(options.pageSize ?? 20));

  const snap = await getDocs(query(collection(db, 'enquiries'), ...constraints));
  return {
    items: snap.docs.map(mapEnquiry),
    lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
    hasMore: snap.docs.length === (options.pageSize ?? 20),
  };
}

export async function fetchEnquiryDetail(id: string): Promise<{
  enquiry: EnquiryRecord | null;
  notes: EnquiryNote[];
}> {
  const db = getFirebaseDb();
  const refDoc = doc(db, 'enquiries', id);
  const [snap, notesSnap] = await Promise.all([
    getDoc(refDoc),
    getDocs(query(collection(refDoc, 'notes'), orderBy('createdAt', 'desc'))),
  ]);

  if (!snap.exists()) {
    return { enquiry: null, notes: [] };
  }

  return {
    enquiry: mapEnquiry(snap as QueryDocumentSnapshot),
    notes: notesSnap.docs.map((n) => {
      const data = n.data();
      return {
        id: n.id,
        body: String(data.body || ''),
        authorUid: String(data.authorUid || ''),
        authorEmail: String(data.authorEmail || ''),
        createdAt: timestampToIso(data.createdAt),
      };
    }),
  };
}

export async function fetchRecentNotifications(): Promise<NotificationQueueEntry[]> {
  const db = getFirebaseDb();
  const snap = await getDocs(
    query(collection(db, 'notificationQueue'), orderBy('createdAt', 'desc'), limit(15))
  );
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      enquiryId: String(data.enquiryId || ''),
      referenceId: String(data.referenceId || ''),
      recipientType: data.recipientType === 'client' ? 'client' : 'admin',
      recipientEmail: String(data.recipientEmail || ''),
      status: (data.status as NotificationQueueEntry['status']) || 'pending',
      attempts: Number(data.attempts ?? 0),
      lastError: String(data.lastError || ''),
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
    };
  });
}

export async function updateEnquiryStatusCall(payload: {
  enquiryId: string;
  status?: EnquiryStatus;
  priority?: EnquiryPriority;
  expectedUpdatedAt?: string;
}) {
  const fn = httpsCallable(getFirebaseFunctions(), 'updateEnquiryStatus');
  return fn(payload);
}

export async function addEnquiryNoteCall(payload: { enquiryId: string; body: string }) {
  const fn = httpsCallable(getFirebaseFunctions(), 'updateEnquiryNotes');
  return fn(payload);
}

export async function archiveEnquiryCall(payload: { enquiryId: string; archived: boolean }) {
  const fn = httpsCallable(getFirebaseFunctions(), 'archiveEnquiry');
  return fn(payload);
}

export async function managePortfolioCall(
  action: 'upsert' | 'delete',
  payload: { item?: Partial<PortfolioItem>; id?: string }
) {
  const fn = httpsCallable(getFirebaseFunctions(), 'managePortfolio');
  return fn({ action, ...payload });
}

export async function manageReelsCall(
  action: 'upsert' | 'delete',
  payload: { item?: Partial<ReelItem>; id?: string }
) {
  const fn = httpsCallable(getFirebaseFunctions(), 'manageReels');
  return fn({ action, ...payload });
}

export async function manageServicesCall(
  action: 'upsert' | 'delete',
  payload: { item?: Partial<ServiceItem>; id?: string }
) {
  const fn = httpsCallable(getFirebaseFunctions(), 'manageServices');
  return fn({ action, ...payload });
}

export async function updateSettingsCall(payload: Partial<PublicWebsiteSettings>) {
  const fn = httpsCallable(getFirebaseFunctions(), 'updateWebsiteSettings');
  return fn(payload);
}

export async function fetchAllAdminCollection<T>(colName: string): Promise<T[]> {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, colName), orderBy('displayOrder', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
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
