import type { LanguageCode } from '../utils/clipperLogic';

export interface TranslationDictionary {
  brandName: string;
  studioTagline: string;
  navStudio: string;
  navPipeline: string;
  navClips: string;
  btnGeminiSettings: string;
  btnTelegramDb: string;
  btnCloudSync: string;
  btnSignOut: string;
  cloudSyncedLabel: string;
  localVaultLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  youtubeLabel: string;
  youtubePlaceholder: string;
  btnGenerateClips: string;
  btnGenerating: string;
  btnRunDemo: string;
  toggleSaveFullVideo: string;
  toggleSaveFullVideoDesc: string;
  toggleBurnCaptions: string;
  toggleBurnCaptionsDesc: string;
  toggleSmartCrop: string;
  toggleSmartCropDesc: string;
  clipCountLabel: string;
  clipsUnit: string;
  activeKeyPrefix: string;
  noActiveKey: string;
  endpointPrefix: string;
  pipelineTitle: string;
  pipelineSubtitle: string;
  pipelineIdle: string;
  pipelineRunning: string;
  pipelineDone: string;
  pipelineError: string;
  steps: [string, string, string, string];
  resultsTitle: string;
  resultsSubtitle: string;
  emptyTitle: string;
  emptyDesc: string;
  emptyAction: string;
  viralScoreLabel: string;
  downloadMp4: string;
  telegramActionSave: string;
  telegramActionView: string;
  telegramSending: string;
  apiModalTitle: string;
  apiModalDesc: string;
  apiNameLabel: string;
  apiNamePlaceholder: string;
  apiProviderLabel: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  apiAddButton: string;
  apiSavedListTitle: string;
  apiEmptyList: string;
  apiActiveBadge: string;
  apiUseButton: string;
  apiDeleteButton: string;
  apiCloudNotice: string;
  tgModalTitle: string;
  tgModalDesc: string;
  tgServerUrlLabel: string;
  tgServerUrlPlaceholder: string;
  tgBotTokenLabel: string;
  tgBotTokenPlaceholder: string;
  tgChatIdLabel: string;
  tgChatIdPlaceholder: string;
  tgSaveButton: string;
  tgSavedToast: string;
  closeLabel: string;
  cancelLabel: string;
  missingKeyWarning: string;
  serverUnreachableTitle: string;
  serverUnreachableHint: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  bn: {
    brandName: 'Clips AI',
    studioTagline: 'AI Clipper Studio',
    navStudio: 'স্টুডিও',
    navPipeline: 'পাইপলাইন',
    navClips: 'ক্লিপস',
    btnGeminiSettings: 'Gemini API সেটিং',
    btnTelegramDb: 'Telegram DB',
    btnCloudSync: 'ক্লাউড সিঙ্ক',
    btnSignOut: 'সাইন আউট',
    cloudSyncedLabel: 'Firestore ক্লাউড সিঙ্কড',
    localVaultLabel: 'লোকাল + ক্লাউড রেডি',
    heroTitle: 'YouTube ভিডিও থেকে মুহূর্তেই 9:16 ভাইরাল ক্লিপ',
    heroSubtitle:
      'দীর্ঘ YouTube ভিডিও ডাউনলোড করে Gemini AI দিয়ে সেরা হুক খুঁজে বের করুন, ভাইরাল ক্যাপশন বসান এবং সরাসরি Telegram ডাটাবেস ও MP4-এ সেভ করুন।',
    youtubeLabel: 'YouTube ভিডিও লিংক',
    youtubePlaceholder: 'https://www.youtube.com/watch?v=... পেস্ট করুন',
    btnGenerateClips: 'ক্লিপ তৈরি করুন',
    btnGenerating: 'প্রসেস হচ্ছে...',
    btnRunDemo: 'ডেমো প্রিভিউ',
    toggleSaveFullVideo: 'টেলিগ্রামে ফুল ভিডিও সেভ করুন',
    toggleSaveFullVideoDesc: 'অটো-ব্যাকআপ Telegram বট চ্যানেলে',
    toggleBurnCaptions: 'ভাইরাল ক্যাপশন এডিট',
    toggleBurnCaptionsDesc: 'হাই-কন্ট্রাস্ট সাবটাইটেল ও হুক টেক্সট',
    toggleSmartCrop: '9:16 স্মার্ট ক্রপ',
    toggleSmartCropDesc: 'Reels ও Shorts ফরম্যাটে অটো-ফ্রেমিং',
    clipCountLabel: 'ক্লিপ সংখ্যা',
    clipsUnit: 'টি ক্লিপ',
    activeKeyPrefix: 'সক্রিয় API কী:',
    noActiveKey: 'কোনো কী সেট করা নেই (সেটিং থেকে যোগ করুন)',
    endpointPrefix: 'সার্ভার:',
    pipelineTitle: 'লাইভ ৪-ধাপের সার্ভার পাইপলাইন',
    pipelineSubtitle: 'YouTube ডাউনলোড থেকে FFmpeg ও Telegram ডেলিভারি পর্যন্ত রিয়েল-টাইম অগ্রগতি',
    pipelineIdle: 'প্রস্তুত',
    pipelineRunning: 'চলমান',
    pipelineDone: 'সম্পন্ন',
    pipelineError: 'ত্রুটি',
    steps: [
      'YouTube থেকে ফুল ভিডিও ডাউনলোড হচ্ছে',
      'ফুল ভিডিও Telegram ডাটাবেসে সেভ হচ্ছে',
      'Gemini AI ভিডিও থেকে সেরা ভাইরাল মোমেন্ট ও ক্যাপশন তৈরি করছে',
      'FFmpeg দিয়ে ক্লিপ কেটে Telegram-এ আপলোড ও MP4 তৈরি হচ্ছে',
    ],
    resultsTitle: 'তৈরি হওয়া 9:16 ভাইরাল ক্লিপস',
    resultsSubtitle: 'সরাসরি MP4 ডাউনলোড করুন অথবা Telegram ডাটাবেসে সংরক্ষণ করুন',
    emptyTitle: 'এখনো কোনো ক্লিপ তৈরি হয়নি',
    emptyDesc:
      'উপরে একটি YouTube লিংক দিয়ে "ক্লিপ তৈরি করুন" চাপুন অথবা সার্ভার ছাড়াই প্রিভিউ দেখতে নমুনা ক্লিপ লোড করুন।',
    emptyAction: 'নমুনা ক্লিপ লোড করুন',
    viralScoreLabel: 'ভাইরাল স্কোর',
    downloadMp4: 'MP4 ডাউনলোড',
    telegramActionSave: 'Telegram-এ দেখুন / সেভ করুন',
    telegramActionView: 'Telegram-এ দেখুন / সেভ করা হয়েছে',
    telegramSending: 'Telegram-এ পাঠানো হচ্ছে...',
    apiModalTitle: 'Gemini API সেটিং',
    apiModalDesc: 'একাধিক AI প্রোভাইডার ও আনলিমিটেড API কী ক্লাউড স্টোরেজে সংরক্ষণ ও সুইচ করুন।',
    apiNameLabel: 'কাস্টম নাম',
    apiNamePlaceholder: 'যেমন: My Gemini 1',
    apiProviderLabel: 'AI প্রোভাইডার',
    apiKeyLabel: 'API কী',
    apiKeyPlaceholder: 'AIza... / sk-... পেস্ট করুন',
    apiAddButton: 'কী যোগ ও সেভ করুন',
    apiSavedListTitle: 'সংরক্ষিত API কী তালিকা',
    apiEmptyList: 'এখনো কোনো API কী যোগ করা হয়নি। নিচে প্রথম কী যোগ করুন।',
    apiActiveBadge: 'সক্রিয়',
    apiUseButton: 'ব্যবহার করুন',
    apiDeleteButton: 'মুছুন',
    apiCloudNotice: 'সকল ডিভাইসে সিঙ্ক করতে Google দিয়ে সাইন ইন করুন।',
    tgModalTitle: 'Telegram DB সেটিং',
    tgModalDesc: 'আপনার Google Colab সার্ভার এন্ডপয়েন্ট ও Telegram বট ডাটাবেস কনফিগার করুন।',
    tgServerUrlLabel: 'Google Server URL (Colab Endpoint)',
    tgServerUrlPlaceholder: 'http://78.154.103.19:9149',
    tgBotTokenLabel: 'Telegram Bot Token',
    tgBotTokenPlaceholder: '123456789:ABCdef... বট টোকেন দিন',
    tgChatIdLabel: 'Telegram Database Channel / Chat ID',
    tgChatIdPlaceholder: 'যেমন: 8808564194 অথবা -100...',
    tgSaveButton: 'কনফিগারেশন সেভ করুন',
    tgSavedToast: 'Telegram DB কনফিগারেশন সেভ হয়েছে।',
    closeLabel: 'বন্ধ করুন',
    cancelLabel: 'বাতিল',
    missingKeyWarning: 'প্রক্রিয়া শুরু করার আগে অন্তত একটি API কী যোগ করুন অথবা ডেমো প্রিভিউ ব্যবহার করুন।',
    serverUnreachableTitle: 'রিমোট Colab সার্ভার পাওয়া যায়নি',
    serverUnreachableHint:
      'আপনি চাইলে নিচের বাটনে ক্লিক করে সম্পূর্ণ ৪-ধাপের ডেমো পাইপলাইন এবং 9:16 ক্লিপ প্রিভিউ দেখতে পারেন।',
  },
  en: {
    brandName: 'Clips AI',
    studioTagline: 'AI Clipper Studio',
    navStudio: 'Studio',
    navPipeline: 'Pipeline',
    navClips: 'Clips',
    btnGeminiSettings: 'Gemini API সেটিং',
    btnTelegramDb: 'Telegram DB',
    btnCloudSync: 'Cloud Sync',
    btnSignOut: 'Sign Out',
    cloudSyncedLabel: 'Firestore Synced',
    localVaultLabel: 'Local + Cloud Ready',
    heroTitle: 'Turn Long YouTube Videos into 9:16 Viral Clips',
    heroSubtitle:
      'Download full YouTube videos, detect high-retention moments with Gemini AI, burn viral captions, and archive directly to your Telegram DB & MP4.',
    youtubeLabel: 'YouTube Video URL',
    youtubePlaceholder: 'Paste https://www.youtube.com/watch?v=... here',
    btnGenerateClips: 'ক্লিপ তৈরি করুন',
    btnGenerating: 'Processing...',
    btnRunDemo: 'Run Demo Preview',
    toggleSaveFullVideo: 'টেলিগ্রামে ফুল ভিডিও সেভ করুন',
    toggleSaveFullVideoDesc: 'Auto-save full video to Telegram bot',
    toggleBurnCaptions: 'ভাইরাল ক্যাপশন এডিট',
    toggleBurnCaptionsDesc: 'Burn high-contrast viral captions',
    toggleSmartCrop: '9:16 স্মার্ট ক্রপ',
    toggleSmartCropDesc: '9:16 Reels / Shorts auto-framing',
    clipCountLabel: 'Clip Count',
    clipsUnit: 'clips',
    activeKeyPrefix: 'Active API Key:',
    noActiveKey: 'No active key configured (open Gemini API সেটিং)',
    endpointPrefix: 'Endpoint:',
    pipelineTitle: 'Live 4-Step Server Pipeline',
    pipelineSubtitle: 'Real-time progress from YouTube ingestion through FFmpeg & Telegram export',
    pipelineIdle: 'Ready',
    pipelineRunning: 'Running',
    pipelineDone: 'Completed',
    pipelineError: 'Error',
    steps: [
      'YouTube থেকে ফুল ভিডিও ডাউনলোড হচ্ছে',
      'ফুল ভিডিও Telegram ডাটাবেসে সেভ হচ্ছে',
      'Gemini AI ভিডিও থেকে সেরা ভাইরাল মোমেন্ট ও ক্যাপশন তৈরি করছে',
      'FFmpeg দিয়ে ক্লিপ কেটে Telegram-এ আপলোড ও MP4 তৈরি হচ্ছে',
    ],
    resultsTitle: 'Generated 9:16 Viral Clips',
    resultsSubtitle: 'Download MP4 directly or inspect and save directly inside Telegram',
    emptyTitle: 'No clips generated yet',
    emptyDesc:
      'Paste a YouTube video URL above and press Generate Clips, or load sample clips to preview the 9:16 studio cards.',
    emptyAction: 'Load Sample Clips',
    viralScoreLabel: 'Viral Score',
    downloadMp4: 'MP4 ডাউনলোড',
    telegramActionSave: 'Telegram-এ দেখুন / সেভ করুন',
    telegramActionView: 'Telegram-এ দেখুন / Saved',
    telegramSending: 'Sending to Telegram...',
    apiModalTitle: 'Gemini API সেটিং',
    apiModalDesc: 'Add unlimited API keys across providers, switch active keys anytime, and persist in cloud storage.',
    apiNameLabel: 'Key Name',
    apiNamePlaceholder: 'e.g., My Gemini 1',
    apiProviderLabel: 'AI Provider',
    apiKeyLabel: 'API Key',
    apiKeyPlaceholder: 'Paste your API key',
    apiAddButton: 'Add & Save Key',
    apiSavedListTitle: 'Saved API Keys',
    apiEmptyList: 'No API keys saved yet. Add your first key above.',
    apiActiveBadge: 'Active',
    apiUseButton: 'Use Key',
    apiDeleteButton: 'Delete',
    apiCloudNotice: 'Sign in with Google to sync your API keys across devices via Cloud Firestore.',
    tgModalTitle: 'Telegram DB Settings',
    tgModalDesc: 'Configure your Google Colab backend server URL and Telegram bot database destination.',
    tgServerUrlLabel: 'Google Server URL (Colab Endpoint)',
    tgServerUrlPlaceholder: 'http://78.154.103.19:9149',
    tgBotTokenLabel: 'Telegram Bot Token',
    tgBotTokenPlaceholder: 'Enter Telegram Bot Token',
    tgChatIdLabel: 'Telegram Database Channel / Chat ID',
    tgChatIdPlaceholder: 'e.g., 8808564194 or -100...',
    tgSaveButton: 'Save Settings',
    tgSavedToast: 'Telegram DB settings saved.',
    closeLabel: 'Close',
    cancelLabel: 'Cancel',
    missingKeyWarning: 'Add and select an API key in Gemini API সেটিং first, or run the demo preview.',
    serverUnreachableTitle: 'Remote Colab endpoint did not respond',
    serverUnreachableHint:
      'Run the interactive 4-step demo pipeline below to preview the full workflow and 9:16 clip cards.',
  },
};
