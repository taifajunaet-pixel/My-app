export type AIProvider = 'Google Gemini' | 'OpenAI' | 'Groq' | 'Claude';

export type LanguageCode = 'bn' | 'en';

export type ClipCountOption = 3 | 5 | 10;

export interface ApiKeyItem {
  id: string;
  name: string;
  provider: AIProvider;
  apiKey: string;
  isActive: boolean;
  createdAt?: string;
}

export interface TelegramConfig {
  serverUrl: string;
  botToken: string;
  chatId: string;
}

export interface ClipOptions {
  saveFullVideo: boolean;
  burnCaptions: boolean;
  smartCrop916: boolean;
  clipCount: ClipCountOption;
}

export interface GeneratedClipItem {
  id: string;
  title: string;
  youtubeUrl: string;
  viralScore: number;
  timestamp: string;
  caption: string;
  thumbnailUrl: string;
  downloadUrl: string;
  telegramMessageUrl: string;
  telegramSaved: boolean;
  format: '9:16' | '16:9';
}

export const AI_PROVIDERS: readonly AIProvider[] = [
  'Google Gemini',
  'OpenAI',
  'Groq',
  'Claude',
];

export const DEFAULT_SERVER_URL = 'http://78.154.103.19:9149';

export const STUDIO_THUMBNAILS: readonly string[] = [
  '/src/assets/images/clip_podcast_studio_1796350440532.jpg',
  '/src/assets/images/clip_coding_desk_1796350441079.jpg',
  '/src/assets/images/clip_stage_keynote_1796350440617.jpg',
  '/src/assets/images/clip_creator_camera_1796350441321.jpg',
];

export interface YouTubeValidationResult {
  valid: boolean;
  videoId: string | null;
  normalizedUrl: string;
  error?: string;
}

export function validateYouTubeUrl(rawUrl: string): YouTubeValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      videoId: null,
      normalizedUrl: '',
      error: 'Please enter a YouTube video URL.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      videoId: null,
      normalizedUrl: trimmed,
      error: 'Invalid URL format. Include https://',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      videoId: null,
      normalizedUrl: trimmed,
      error: 'Only http or https YouTube URLs are supported.',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  let videoId: string | null = null;

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) {
      videoId = seg;
    }
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com'
  ) {
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      videoId = vParam;
    } else {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        videoId = parts[1];
      }
    }
  }

  if (!videoId) {
    return {
      valid: false,
      videoId: null,
      normalizedUrl: trimmed,
      error: 'Enter a valid YouTube watch, shorts, live, or youtu.be link.',
    };
  }

  return {
    valid: true,
    videoId,
    normalizedUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

function isPrivateOrLoopbackIp(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((part) => Number(part));
    if (octets.some((o) => o < 0 || o > 255)) {
      return true;
    }
    const [a, b] = octets;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }

  return false;
}

export interface EndpointValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

export function validateServerEndpoint(rawUrl: string): EndpointValidationResult {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Server URL is required.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'Enter a valid http:// or https:// server URL.',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'Server URL must start with http:// or https://.',
    };
  }

  if (isPrivateOrLoopbackIp(parsed.hostname)) {
    return {
      valid: false,
      normalizedUrl: trimmed,
      error: 'Private, loopback, and link-local server addresses are not allowed.',
    };
  }

  return {
    valid: true,
    normalizedUrl: `${parsed.protocol}//${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`,
  };
}

export function maskApiKey(apiKey: string): string {
  const clean = apiKey.trim();
  if (clean.length <= 8) {
    return `${clean.slice(0, 2)}${'•'.repeat(Math.max(4, clean.length - 2))}`;
  }
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}

export function validateApiKeyInput(input: {
  name: string;
  provider: AIProvider;
  apiKey: string;
}): { valid: boolean; error?: string } {
  const name = input.name.trim();
  const apiKey = input.apiKey.trim();
  if (!name || name.length > 80) {
    return { valid: false, error: 'Key name must be between 1 and 80 characters.' };
  }
  if (!AI_PROVIDERS.includes(input.provider)) {
    return { valid: false, error: 'Unsupported AI provider selected.' };
  }
  if (apiKey.length < 4 || apiKey.length > 512) {
    return { valid: false, error: 'API key must be between 4 and 512 characters.' };
  }
  return { valid: true };
}

export interface ProcessVideoRequestPayload {
  youtube_url: string;
  api_key: string;
  provider: AIProvider;
  telegram_bot_token: string;
  telegram_chat_id: string;
  clip_count: ClipCountOption;
  save_full_video: boolean;
  burn_captions: boolean;
  smart_crop_9_16: boolean;
}

export function buildProcessPayload(params: {
  youtubeUrl: string;
  activeKey: ApiKeyItem;
  telegram: TelegramConfig;
  options: ClipOptions;
}): ProcessVideoRequestPayload {
  return {
    youtube_url: params.youtubeUrl.trim(),
    api_key: params.activeKey.apiKey.trim(),
    provider: params.activeKey.provider,
    telegram_bot_token: params.telegram.botToken.trim(),
    telegram_chat_id: params.telegram.chatId.trim(),
    clip_count: params.options.clipCount,
    save_full_video: params.options.saveFullVideo,
    burn_captions: params.options.burnCaptions,
    smart_crop_9_16: params.options.smartCrop916,
  };
}

export function normalizeServerClipsResponse(
  raw: unknown,
  youtubeUrl: string,
  smartCrop916: boolean
): GeneratedClipItem[] {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const candidates = Array.isArray(record.clips)
    ? record.clips
    : Array.isArray(record.results)
    ? record.results
    : Array.isArray((record.data as Record<string, unknown> | undefined)?.clips)
    ? ((record.data as Record<string, unknown>).clips as unknown[])
    : [];

  return candidates.map((entry, idx) => {
    const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    const scoreRaw = Number(item.viral_score ?? item.viralScore ?? 90);
    const viralScore = Number.isFinite(scoreRaw)
      ? Math.max(0, Math.min(100, Math.round(scoreRaw)))
      : 90;

    const thumbFallback = STUDIO_THUMBNAILS[idx % STUDIO_THUMBNAILS.length];
    const thumbRaw = typeof item.thumbnail_url === 'string'
      ? item.thumbnail_url
      : typeof item.thumbnailUrl === 'string'
      ? item.thumbnailUrl
      : '';

    const downloadRaw = typeof item.download_url === 'string'
      ? item.download_url
      : typeof item.mp4_url === 'string'
      ? item.mp4_url
      : typeof item.downloadUrl === 'string'
      ? item.downloadUrl
      : '';

    const tgLink = typeof item.telegram_url === 'string'
      ? item.telegram_url
      : typeof item.telegramMessageUrl === 'string'
      ? item.telegramMessageUrl
      : '';

    const safeThumb =
      thumbRaw.startsWith('https://') || thumbRaw.startsWith('/src/')
        ? thumbRaw
        : thumbFallback;

    const safeDownload =
      downloadRaw.startsWith('https://') || downloadRaw.startsWith('http://')
        ? downloadRaw
        : `/api/download-sample?clip=${encodeURIComponent(String(idx + 1))}&title=${encodeURIComponent(String(item.title ?? `Clip ${idx + 1}`))}`;

    const captionText = String(
      item.caption ??
        item.viral_caption ??
        'এই একটি ফ্রেমই আপনার পুরো ভিডিওর রিচ ১০ গুণ বাড়িয়ে দিতে পারে!'
    ).slice(0, 500);

    const rawId = item.id
      ? String(item.id).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100)
      : `clip_${Date.now().toString(36)}_${idx + 1}`;

    return {
      id: rawId || `clip_${Date.now().toString(36)}_${idx + 1}`,
      title: String(item.title ?? `Viral Highlight #${idx + 1}`).slice(0, 160),
      youtubeUrl,
      viralScore,
      timestamp: String(item.timestamp ?? item.time_range ?? `0${idx + 1}:12 - 0${idx + 1}:56`).slice(0, 64),
      caption: captionText,
      thumbnailUrl: safeThumb,
      downloadUrl: safeDownload,
      telegramMessageUrl: tgLink.startsWith('https://') ? tgLink : '',
      telegramSaved: Boolean(item.telegram_saved ?? item.telegramSaved ?? tgLink.length > 0),
      format: smartCrop916 ? '9:16' : '16:9',
    };
  });
}

const DEMO_MOMENTS: ReadonlyArray<{
  titleBn: string;
  titleEn: string;
  captionBn: string;
  captionEn: string;
  timestamp: string;
  score: number;
}> = [
  {
    titleBn: 'পডকাস্ট হুক: ৩ সেকেন্ডে দর্শক আটকে রাখার কৌশল',
    titleEn: 'Podcast Hook: Retain Viewers in the First 3 Seconds',
    captionBn: 'প্রথম ৩ সেকেন্ডে প্রশ্ন ছুড়ে দিন—দর্শক স্ক্রল থামাবেই।',
    captionEn: 'Open with a sharp tension question so viewers stop scrolling.',
    timestamp: '01:18 - 02:04',
    score: 97,
  },
  {
    titleBn: 'কোডিং ওয়ার্কফ্লো: অটোমেটেড এডিটিং পাইপলাইন',
    titleEn: 'Creator Workflow: Automated Clipping Architecture',
    captionBn: 'ম্যানুয়াল এডিটিংয়ে ৪ ঘণ্টা নয়, AI পাইপলাইনে কাজ শেষ ৯০ সেকেন্ডে।',
    captionEn: 'Replace four hours of timeline scrubbing with a 90-second pipeline.',
    timestamp: '04:42 - 05:31',
    score: 94,
  },
  {
    titleBn: 'কিনোট মোমেন্ট: শর্টস অ্যালগরিদম ব্রেকডাউন',
    titleEn: 'Keynote Moment: Why Short-Form Watch Time Compounds',
    captionBn: 'রিটেনশন গ্রাফ ৭৮% ছাড়ালেই রিলস নতুন অডিয়েন্সে পুশ হয়।',
    captionEn: 'Once retention crosses 78%, short-form feeds push the clip wider.',
    timestamp: '08:15 - 09:02',
    score: 92,
  },
  {
    titleBn: 'ক্যামেরা সেটআপ: স্টুডিও লাইটিং ও ফ্রেমিং টিপস',
    titleEn: 'Studio Rig: Framing 9:16 Shots Without Losing Context',
    captionBn: 'রিম লাইট আর সাবজেক্ট সেন্টারিং ছাড়া ভার্টিক্যাল ক্রপ জমে না।',
    captionEn: 'Center-weighted framing keeps subjects crisp inside 9:16 reels.',
    timestamp: '11:05 - 11:49',
    score: 89,
  },
  {
    titleBn: 'রিয়েল-টাইম Telegram ডাটাবেস ব্যাকআপ ফ্লো',
    titleEn: 'Zero-Cost Cloud Archive via Telegram Bot Channels',
    captionBn: 'প্রতিটি ফুল ভিডিও ও ফাইনাল ক্লিপ সরাসরি টেলিগ্রাম চ্যানেলে সেভ।',
    captionEn: 'Every master video and exported reel lands safely in Telegram DB.',
    timestamp: '14:22 - 15:08',
    score: 88,
  },
];

export function buildDemoClips(params: {
  youtubeUrl: string;
  clipCount: ClipCountOption;
  smartCrop916: boolean;
  telegramSaved: boolean;
  lang: LanguageCode;
}): GeneratedClipItem[] {
  const runTag = Date.now().toString(36);
  const results: GeneratedClipItem[] = [];
  for (let i = 0; i < params.clipCount; i++) {
    const template = DEMO_MOMENTS[i % DEMO_MOMENTS.length];
    const thumb = STUDIO_THUMBNAILS[i % STUDIO_THUMBNAILS.length];
    const title = params.lang === 'bn' ? `${template.titleBn} (#${i + 1})` : `${template.titleEn} (#${i + 1})`;
    const caption = params.lang === 'bn' ? template.captionBn : template.captionEn;
    const score = Math.max(78, template.score - Math.floor(i / DEMO_MOMENTS.length) * 3);

    results.push({
      id: `demo_${runTag}_${i + 1}`,
      title,
      youtubeUrl: params.youtubeUrl,
      viralScore: score,
      timestamp: template.timestamp,
      caption,
      thumbnailUrl: thumb,
      downloadUrl: `/api/download-sample?clip=${i + 1}&title=${encodeURIComponent(title)}`,
      telegramMessageUrl: params.telegramSaved ? 'https://t.me' : '',
      telegramSaved: params.telegramSaved,
      format: params.smartCrop916 ? '9:16' : '16:9',
    });
  }
  return results;
}
