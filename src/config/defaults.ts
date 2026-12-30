import preview3D from '@/assets/preview/preview-3d-environments.webp';
import previewLyric from '@/assets/preview/preview-lyric-videos.webp';
import previewPapercraft from '@/assets/preview/preview-papercraft-portraits.webp';
import type {
  PortfolioItem,
  PublicWebsiteSettings,
  ReelItem,
  ServiceItem,
} from '@shared/types';

export const DEFAULT_PUBLIC_SETTINGS: PublicWebsiteSettings = {
  brandName: 'editoreall',
  heroLine1: 'A song. A photo. An idea.',
  heroLine2: 'We put it in motion.',
  heroDescription: 'We create 3D music videos, animated lyrics and custom portrait edits.',
  showreelUrl: '',
  showreelPosterUrl: preview3D,
  showreelLabel: 'Studio reel',
  aboutHeading: 'Behind Editoreall.',
  aboutBody: `Hi, I'm Ashitosh Lavhate, the creative mind behind Editoreall.

I work across video editing, 3D animation and motion design to turn ideas into visual experiences. From a single photograph to an entire 3D environment, every project begins with understanding the story behind it.

At Editoreall, we collaborate with artists, creators, brands and businesses to create visuals that fit their individual vision.`,
  aboutImageUrl: '',
  aboutImageAlt: 'Editoreall creative studio workspace',
  instagramHandle: '@editoreall',
  instagramUrl: 'https://www.instagram.com/editoreall/',
  publicEmail: 'lavhateashitosh01@gmail.com',
  footerTagline: 'Multidisciplinary creative studio for video editing, 3D animation and motion design.',
  seoTitle: 'Editoreall | Video Editing, 3D Animation & Motion Design',
  seoDescription:
    'Editoreall is a creative studio specializing in professional video editing, 3D animation, music visuals, motion graphics and custom visual storytelling.',
  canonicalUrl: import.meta.env.VITE_SITE_URL || 'https://editoreall.vercel.app/',
  privacyRetentionNotice:
    'Contact details and project briefs submitted through Editoreall are stored securely in Firebase Cloud Firestore solely to review and respond to your enquiry. You may request deletion of your enquiry at any time by contacting us.',
  updatedAt: '',
};

/**
 * Initial preview portfolio entries matching the approved homepage reference.
 * Marked `isPreviewAsset: true` so they remain clearly separated from
 * verified live portfolio uploads managed via the Admin Dashboard.
 */
export const DEFAULT_PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'preview-3d-environments',
    title: '3D Environments',
    slug: '3d-environments',
    description:
      'Atmospheric 3D worlds, surreal music video backdrops, and custom-lit digital environments built to match your sound and narrative.',
    category: '3D Environments',
    thumbnailUrl: preview3D,
    previewVideoUrl: '',
    fullVideoUrl: '',
    externalUrl: 'https://www.instagram.com/editoreall/',
    mediaType: 'external',
    featured: true,
    published: true,
    displayOrder: 0,
    isPreviewAsset: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'preview-lyric-videos',
    title: 'Lyric Videos',
    slug: 'lyric-videos',
    description:
      'Editorial typography, torn-paper collage textures, and expressive kinetic lyric films crafted for independent artists and record labels.',
    category: 'Lyric Videos',
    thumbnailUrl: previewLyric,
    previewVideoUrl: '',
    fullVideoUrl: '',
    externalUrl: 'https://www.instagram.com/editoreall/',
    mediaType: 'external',
    featured: true,
    published: true,
    displayOrder: 1,
    isPreviewAsset: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'preview-papercraft-portraits',
    title: 'Papercraft Portraits',
    slug: 'papercraft-portraits',
    description:
      'Low-poly folded paper portraits and mixed-media character animations transformed from a single still photograph.',
    category: 'Papercraft Portraits',
    thumbnailUrl: previewPapercraft,
    previewVideoUrl: '',
    fullVideoUrl: '',
    externalUrl: 'https://www.instagram.com/editoreall/',
    mediaType: 'external',
    featured: true,
    published: true,
    displayOrder: 2,
    isPreviewAsset: true,
    createdAt: '',
    updatedAt: '',
  },
];

/**
 * Verified initial Instagram reel references from @editoreall.
 * No engagement statistics are fabricated.
 */
export const DEFAULT_REEL_ITEMS: ReelItem[] = [
  {
    id: 'reel-dhfg1mhneph',
    title: 'Featured Reel — Editoreall',
    instagramUrl: 'https://www.instagram.com/reel/Dhfg1MhNEph/',
    thumbnailUrl: preview3D,
    caption: 'Watch the original reel on Instagram @editoreall.',
    verifiedViews: null,
    verifiedLikes: null,
    popular: true,
    published: true,
    displayOrder: 0,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'reel-dhagygtern',
    title: 'Motion & Visual Study',
    instagramUrl: 'https://www.instagram.com/reel/DhagYGEteRn/',
    thumbnailUrl: previewLyric,
    caption: 'Watch the original reel on Instagram @editoreall.',
    verifiedViews: null,
    verifiedLikes: null,
    popular: true,
    published: true,
    displayOrder: 1,
    createdAt: '',
    updatedAt: '',
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'video-editing',
    title: 'Video Editing',
    description:
      'Narrative pacing, sound design, color grading, and seamless transitions for short-form, long-form, and documentary storytelling.',
    mediaUrl: '',
    published: true,
    displayOrder: 0,
  },
  {
    id: '3d-animation',
    title: '3D Animation',
    description:
      'Expressive 3D character movement, product reveals, and stylized motion sequences crafted for music, social, and brand campaigns.',
    mediaUrl: '',
    published: true,
    displayOrder: 1,
  },
  {
    id: '3d-environments-modelling',
    title: '3D Environments & Modelling',
    description:
      'Custom architectural scenes, surreal landscapes, and bespoke 3D assets built from concept to final render.',
    mediaUrl: '',
    published: true,
    displayOrder: 2,
  },
  {
    id: 'music-videos-visualizers',
    title: 'Music Videos & Visualizers',
    description:
      'Audio-reactive visualizers, full-length music visuals, and looping Canvas artwork tailored to each track’s atmosphere.',
    mediaUrl: '',
    published: true,
    displayOrder: 3,
  },
  {
    id: 'motion-graphics',
    title: 'Motion Graphics',
    description:
      'Clean kinetic typography, title sequences, explainer visuals, and brand identity motion systems.',
    mediaUrl: '',
    published: true,
    displayOrder: 4,
  },
  {
    id: 'lyric-videos',
    title: 'Lyric Videos',
    description:
      'Hand-crafted typographic lyric films blending collage, texture, rhythm, and editorial timing.',
    mediaUrl: '',
    published: true,
    displayOrder: 5,
  },
  {
    id: 'papercraft-mixed-media',
    title: 'Papercraft & Mixed Media',
    description:
      'Tactile papercraft portrait animations, 3D collage art, and layered mixed-media edits built from photos or live footage.',
    mediaUrl: '',
    published: true,
    displayOrder: 6,
  },
  {
    id: 'commercial-brand-films',
    title: 'Commercial & Brand Films',
    description:
      'Promotional launch videos, product films, and campaign edits designed to hold attention across digital channels.',
    mediaUrl: '',
    published: true,
    displayOrder: 7,
  },
  {
    id: 'social-media-content',
    title: 'Social Media Content',
    description:
      'Vertical reels, creator edits, and platform-native visual series engineered for clarity and visual impact.',
    mediaUrl: '',
    published: true,
    displayOrder: 8,
  },
  {
    id: 'custom-creative-projects',
    title: 'Custom Creative Projects',
    description:
      'Experimental ideas, hybrid workflows, and one-off visual briefs that don’t fit neatly into a single category.',
    mediaUrl: '',
    published: true,
    displayOrder: 9,
  },
];

export const PROJECT_TYPE_SUGGESTIONS = [
  'Video Editing',
  '3D Animation',
  '3D Environment',
  'Music Video / Visualizer',
  'Lyric Video',
  'Motion Graphics',
  'Papercraft Portrait',
  'Commercial / Brand Film',
  'Social Media Reels',
  'Custom Project',
  'Not sure yet',
];
