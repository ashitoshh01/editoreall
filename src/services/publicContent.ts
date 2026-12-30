import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { getFirebaseDb, isFirebaseConfigured } from '@/lib/firebase/client';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  DEFAULT_PUBLIC_SETTINGS,
  DEFAULT_REEL_ITEMS,
  DEFAULT_SERVICES,
} from '@/config/defaults';
import { timestampToIso } from '@/utils/format';
import type {
  PortfolioItem,
  PublicWebsiteSettings,
  ReelItem,
  ServiceItem,
} from '@shared/types';

export interface PublicSiteBundle {
  settings: PublicWebsiteSettings;
  portfolio: PortfolioItem[];
  reels: ReelItem[];
  services: ServiceItem[];
  source: 'firestore' | 'defaults';
}

/**
 * Fetches published public content from Firestore with clean fallback to
 * approved preview defaults when the Firestore database is empty or unreachable.
 */
export async function fetchPublicSiteContent(): Promise<PublicSiteBundle> {
  if (!isFirebaseConfigured) {
    return {
      settings: DEFAULT_PUBLIC_SETTINGS,
      portfolio: DEFAULT_PORTFOLIO_ITEMS,
      reels: DEFAULT_REEL_ITEMS,
      services: DEFAULT_SERVICES,
      source: 'defaults',
    };
  }

  try {
    const db = getFirebaseDb();
    const [settingsSnap, portfolioSnap, reelsSnap, servicesSnap] = await Promise.allSettled([
      getDoc(doc(db, 'websiteSettings', 'public')),
      getDocs(
        query(
          collection(db, 'portfolio'),
          where('published', '==', true),
          orderBy('displayOrder', 'asc')
        )
      ),
      getDocs(
        query(
          collection(db, 'popularReels'),
          where('published', '==', true),
          orderBy('displayOrder', 'asc')
        )
      ),
      getDocs(
        query(
          collection(db, 'services'),
          where('published', '==', true),
          orderBy('displayOrder', 'asc')
        )
      ),
    ]);

    const settings: PublicWebsiteSettings =
      settingsSnap.status === 'fulfilled' && settingsSnap.value.exists()
        ? {
            ...DEFAULT_PUBLIC_SETTINGS,
            ...(settingsSnap.value.data() as Partial<PublicWebsiteSettings>),
            updatedAt: timestampToIso(settingsSnap.value.data().updatedAt),
          }
        : DEFAULT_PUBLIC_SETTINGS;

    const portfolio: PortfolioItem[] =
      portfolioSnap.status === 'fulfilled' && !portfolioSnap.value.empty
        ? portfolioSnap.value.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              slug: String(data.slug || d.id),
              description: String(data.description || ''),
              category: String(data.category || ''),
              thumbnailUrl: String(data.thumbnailUrl || ''),
              previewVideoUrl: String(data.previewVideoUrl || ''),
              fullVideoUrl: String(data.fullVideoUrl || ''),
              externalUrl: String(data.externalUrl || ''),
              mediaType: (data.mediaType as PortfolioItem['mediaType']) || 'video',
              featured: Boolean(data.featured),
              published: Boolean(data.published),
              displayOrder: Number(data.displayOrder ?? 0),
              isPreviewAsset: Boolean(data.isPreviewAsset),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
        : DEFAULT_PORTFOLIO_ITEMS;

    const reels: ReelItem[] =
      reelsSnap.status === 'fulfilled' && !reelsSnap.value.empty
        ? reelsSnap.value.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              instagramUrl: String(data.instagramUrl || ''),
              thumbnailUrl: String(data.thumbnailUrl || ''),
              caption: String(data.caption || ''),
              verifiedViews:
                typeof data.verifiedViews === 'number' ? data.verifiedViews : null,
              verifiedLikes:
                typeof data.verifiedLikes === 'number' ? data.verifiedLikes : null,
              popular: Boolean(data.popular),
              published: Boolean(data.published),
              displayOrder: Number(data.displayOrder ?? 0),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          })
        : DEFAULT_REEL_ITEMS;

    const services: ServiceItem[] =
      servicesSnap.status === 'fulfilled' && !servicesSnap.value.empty
        ? servicesSnap.value.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title || ''),
              description: String(data.description || ''),
              mediaUrl: String(data.mediaUrl || ''),
              published: Boolean(data.published),
              displayOrder: Number(data.displayOrder ?? 0),
            };
          })
        : DEFAULT_SERVICES;

    const loadedFromFirestore =
      (settingsSnap.status === 'fulfilled' && settingsSnap.value.exists()) ||
      (portfolioSnap.status === 'fulfilled' && !portfolioSnap.value.empty);

    return {
      settings,
      portfolio,
      reels,
      services,
      source: loadedFromFirestore ? 'firestore' : 'defaults',
    };
  } catch {
    return {
      settings: DEFAULT_PUBLIC_SETTINGS,
      portfolio: DEFAULT_PORTFOLIO_ITEMS,
      reels: DEFAULT_REEL_ITEMS,
      services: DEFAULT_SERVICES,
      source: 'defaults',
    };
  }
}
