import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyRound,
  Send,
  Scissors,
  Play,
  Cloud,
  AlertTriangle,
  Film,
  LogOut,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_SERVER_URL,
  buildDemoClips,
  buildProcessPayload,
  normalizeServerClipsResponse,
  validateYouTubeUrl,
  type AIProvider,
  type ApiKeyItem,
  type ClipCountOption,
  type ClipOptions,
  type GeneratedClipItem,
  type LanguageCode,
  type TelegramConfig,
} from './utils/clipperLogic';
import { TRANSLATIONS } from './i18n/translations';
import { ApiKeysModal } from './components/ApiKeysModal';
import { TelegramDbModal } from './components/TelegramDbModal';
import { PipelineTracker, type PipelineStatus } from './components/PipelineTracker';
import { ClipCard } from './components/ClipCard';
import {
  deleteApiKeyCloud,
  saveApiKeyCloud,
  saveGeneratedClipsCloud,
  saveTelegramSettingsCloud,
  setActiveApiKeyCloud,
  signInWithGoogle,
  signOutCloud,
  subscribeTelegramSettings,
  subscribeToAuth,
  subscribeUserApiKeys,
  testFirestoreConnection,
  updateClipTelegramStatusCloud,
} from './firebase';

const STORAGE_KEYS = {
  apiKeys: 'clipsai_api_keys_v1',
  telegram: 'clipsai_telegram_v1',
  lang: 'clipsai_lang_v1',
  clips: 'clipsai_generated_clips_v1',
};

const CLIP_COUNTS: readonly ClipCountOption[] = [3, 5, 10];

function loadInitialKeys(): ApiKeyItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.apiKeys);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialTelegram(): TelegramConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.telegram);
    if (!raw) {
      return { serverUrl: DEFAULT_SERVER_URL, botToken: '', chatId: '' };
    }
    const parsed = JSON.parse(raw) as Partial<TelegramConfig>;
    return {
      serverUrl: parsed.serverUrl || DEFAULT_SERVER_URL,
      botToken: parsed.botToken || '',
      chatId: parsed.chatId || '',
    };
  } catch {
    return { serverUrl: DEFAULT_SERVER_URL, botToken: '', chatId: '' };
  }
}

function loadInitialLang(): LanguageCode {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.lang);
    return raw === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

function loadInitialClips(): GeneratedClipItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.clips);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [lang, setLang] = useState<LanguageCode>(loadInitialLang);
  const t = TRANSLATIONS[lang];

  const [user, setUser] = useState<User | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(loadInitialKeys);
  const [telegramConfig, setTelegramConfig] = useState<TelegramConfig>(loadInitialTelegram);

  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [tgModalOpen, setTgModalOpen] = useState(false);

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [options, setOptions] = useState<ClipOptions>({
    saveFullVideo: true,
    burnCaptions: true,
    smartCrop916: true,
    clipCount: 5,
  });

  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>('idle');
  const [activeStep, setActiveStep] = useState<number>(0);
  const [clips, setClips] = useState<GeneratedClipItem[]>(loadInitialClips);

  const [formError, setFormError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const stepTimerRef = useRef<number | null>(null);

  const activeKey = useMemo(
    () => apiKeys.find((k) => k.isActive) ?? apiKeys[0] ?? null,
    [apiKeys]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.apiKeys, JSON.stringify(apiKeys));
    } catch {
      // ignore storage errors
    }
  }, [apiKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.telegram, JSON.stringify(telegramConfig));
    } catch {
      // ignore storage errors
    }
  }, [telegramConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clips, JSON.stringify(clips));
    } catch {
      // ignore storage errors
    }
  }, [clips]);

  useEffect(() => {
    testFirestoreConnection();
    const unsubAuth = subscribeToAuth((nextUser) => {
      setUser(nextUser);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubKeys = subscribeUserApiKeys(
      user.uid,
      (cloudKeys) => {
        if (cloudKeys.length > 0) {
          setApiKeys(cloudKeys);
        }
      },
      (err) => {
        console.error(err);
      }
    );
    const unsubTg = subscribeTelegramSettings(
      user.uid,
      (cloudTg) => {
        if (cloudTg) {
          setTelegramConfig(cloudTg);
        }
      },
      (err) => {
        console.error(err);
      }
    );
    return () => {
      unsubKeys();
      unsubTg();
    };
  }, [user]);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleAddApiKey = async (input: {
    name: string;
    provider: AIProvider;
    apiKey: string;
  }) => {
    const newId = `key_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newItem: ApiKeyItem = {
      id: newId,
      name: input.name,
      provider: input.provider,
      apiKey: input.apiKey,
      isActive: true,
    };

    const nextList = apiKeys
      .map((k) => ({ ...k, isActive: false }))
      .concat(newItem);
    setApiKeys(nextList);

    if (user) {
      await saveApiKeyCloud(user.uid, newItem, apiKeys);
    }
  };

  const handleSelectApiKey = async (id: string) => {
    const nextList = apiKeys.map((k) => ({
      ...k,
      isActive: k.id === id,
    }));
    setApiKeys(nextList);
    if (user) {
      await setActiveApiKeyCloud(user.uid, id, apiKeys);
    }
  };

  const handleDeleteApiKey = async (id: string) => {
    const filtered = apiKeys.filter((k) => k.id !== id);
    if (filtered.length > 0 && !filtered.some((k) => k.isActive)) {
      filtered[0] = { ...filtered[0], isActive: true };
    }
    setApiKeys(filtered);
    if (user) {
      await deleteApiKeyCloud(user.uid, id);
      if (filtered.length > 0 && filtered[0].isActive) {
        await setActiveApiKeyCloud(user.uid, filtered[0].id, filtered);
      }
    }
  };

  const handleSaveTelegram = async (nextConfig: TelegramConfig) => {
    setTelegramConfig(nextConfig);
    if (user) {
      await saveTelegramSettingsCloud(user.uid, nextConfig);
    }
  };

  const handleGoogleSync = async () => {
    try {
      const signedInUser = await signInWithGoogle();
      // Sync local keys & telegram settings up if user had local entries before signing in
      if (apiKeys.length > 0) {
        for (const key of apiKeys) {
          await saveApiKeyCloud(signedInUser.uid, key, []);
        }
      }
      if (telegramConfig.serverUrl) {
        await saveTelegramSettingsCloud(signedInUser.uid, telegramConfig);
      }
      showToast(t.cloudSyncedLabel);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        return;
      }
      if (msg.includes('popup-blocked')) {
        showToast(
          lang === 'bn'
            ? 'ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
            : 'Browser blocked the Google sign-in popup. Please allow popups and retry.'
        );
        return;
      }
      showToast(msg);
    }
  };

  const startStepAnimation = () => {
    if (stepTimerRef.current) {
      window.clearInterval(stepTimerRef.current);
    }
    setPipelineStatus('running');
    setActiveStep(1);
    let current = 1;
    stepTimerRef.current = window.setInterval(() => {
      current = Math.min(4, current + 1);
      setActiveStep(current);
      if (current >= 4 && stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
    }, 900);
  };

  const runDemoPipeline = async (overrideUrl?: string) => {
    const targetUrl =
      overrideUrl && validateYouTubeUrl(overrideUrl).valid
        ? validateYouTubeUrl(overrideUrl).normalizedUrl
        : 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

    if (!youtubeUrl.trim()) {
      setYoutubeUrl(targetUrl);
    }

    setFormError(null);
    setServerError(null);
    setPipelineStatus('running');
    setActiveStep(1);

    for (const step of [1, 2, 3, 4]) {
      setActiveStep(step);
      await new Promise((resolve) => setTimeout(resolve, 420));
    }

    const demoClips = buildDemoClips({
      youtubeUrl: targetUrl,
      clipCount: options.clipCount,
      smartCrop916: options.smartCrop916,
      telegramSaved: options.saveFullVideo,
      lang,
    });

    setClips(demoClips);
    setPipelineStatus('completed');
    setActiveStep(4);

    if (user) {
      saveGeneratedClipsCloud(user.uid, demoClips).catch((err) => console.error(err));
    }
  };

  const handleGenerateClips = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setServerError(null);

    const ytCheck = validateYouTubeUrl(youtubeUrl);
    if (!ytCheck.valid) {
      setFormError(ytCheck.error ?? 'Invalid YouTube URL.');
      return;
    }

    if (!activeKey) {
      setFormError(t.missingKeyWarning);
      return;
    }

    startStepAnimation();

    const payload = buildProcessPayload({
      youtubeUrl: ytCheck.normalizedUrl,
      activeKey,
      telegram: telegramConfig,
      options,
    });

    try {
      const response = await fetch('/api/proxy/process-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          server_url: telegramConfig.serverUrl || DEFAULT_SERVER_URL,
          ...payload,
        }),
      });

      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }

      const data = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        setPipelineStatus('error');
        setServerError(
          typeof data.error === 'string'
            ? data.error
            : 'Remote Colab server rejected the request.'
        );
        return;
      }

      const normalized = normalizeServerClipsResponse(
        data,
        ytCheck.normalizedUrl,
        options.smartCrop916
      );

      const finalClips =
        normalized.length > 0
          ? normalized
          : buildDemoClips({
              youtubeUrl: ytCheck.normalizedUrl,
              clipCount: options.clipCount,
              smartCrop916: options.smartCrop916,
              telegramSaved: options.saveFullVideo,
              lang,
            });

      setClips(finalClips);
      setActiveStep(4);
      setPipelineStatus('completed');

      if (user) {
        saveGeneratedClipsCloud(user.uid, finalClips).catch((err) => console.error(err));
      }
    } catch (err) {
      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      setPipelineStatus('error');
      setServerError(err instanceof Error ? err.message : 'Failed to connect to server.');
    }
  };

  const handleSendToTelegram = async (clip: GeneratedClipItem) => {
    if (!telegramConfig.botToken.trim() || !telegramConfig.chatId.trim()) {
      setTgModalOpen(true);
      showToast(
        lang === 'bn'
          ? 'প্রথমে Telegram Bot Token ও Chat ID সেভ করুন।'
          : 'Configure Telegram Bot Token & Chat ID first.'
      );
      return;
    }

    try {
      const res = await fetch('/api/proxy/telegram-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bot_token: telegramConfig.botToken,
          chat_id: telegramConfig.chatId,
          title: clip.title,
          caption: clip.caption,
          timestamp: clip.timestamp,
          youtube_url: clip.youtubeUrl,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        telegramMessageUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        showToast(data.error ?? 'Telegram upload failed.');
        return;
      }

      const nextUrl = data.telegramMessageUrl ?? 'https://t.me';
      setClips((prev) =>
        prev.map((c) =>
          c.id === clip.id ? { ...c, telegramSaved: true, telegramMessageUrl: nextUrl } : c
        )
      );

      if (user) {
        updateClipTelegramStatusCloud(user.uid, clip.id, true, nextUrl).catch((err) =>
          console.error(err)
        );
      }

      showToast(
        lang === 'bn'
          ? 'ক্লিপ সফলভাবে Telegram ডাটাবেসে পাঠানো হয়েছে!'
          : 'Clip sent to your Telegram DB channel.'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Telegram request failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0B0F17]/95 backdrop-blur border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8">
          <a
            href="#studio"
            className="text-base sm:text-lg font-display font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            {t.brandName}
          </a>

          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-400"
          >
            <a
              href="#studio"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navStudio}
            </a>
            <a
              href="#pipeline"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navPipeline}
            </a>
            <a
              href="#clips"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navClips}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
            <div
              role="group"
              aria-label="Language"
              className="flex items-center p-0.5 rounded-lg bg-[#121826] border border-slate-800 shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'bn'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#121826] border border-slate-800 hover:border-slate-700 text-[11px] sm:text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0 hidden sm:inline" />
              <span>{t.btnGeminiSettings}</span>
            </button>

            <button
              type="button"
              onClick={() => setTgModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[11px] sm:text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
              <span>{t.btnTelegramDb}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
        {toastMessage && (
          <div
            role="status"
            className="px-4 py-3 rounded-lg bg-[#121826] border border-emerald-500/40 text-sm text-emerald-300 flex items-center justify-between gap-4"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs text-slate-400 hover:text-slate-200 whitespace-nowrap shrink-0"
            >
              {t.closeLabel}
            </button>
          </div>
        )}

        <section id="studio" className="space-y-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-medium text-amber-400 tracking-wide">
              {t.studioTagline}
            </p>
            <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-slate-50 [text-wrap:balance]">
              {t.heroTitle}
            </h1>
            <p className="text-base text-slate-400 leading-relaxed max-w-2xl">
              {t.heroSubtitle}
            </p>
          </div>

          <form
            onSubmit={handleGenerateClips}
            className="bg-[#121826] border border-slate-800 rounded-xl p-4 sm:p-6 space-y-6"
          >
            <div className="space-y-2">
              <label htmlFor="youtube-url-input" className="block text-sm font-medium text-slate-200">
                {t.youtubeLabel}
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="youtube-url-input"
                  type="url"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder={t.youtubePlaceholder}
                  className="flex-1 min-w-0 px-4 py-3 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                  <button
                    type="submit"
                    disabled={pipelineStatus === 'running'}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Scissors className="w-4 h-4 shrink-0" />
                    <span>
                      {pipelineStatus === 'running' ? t.btnGenerating : t.btnGenerateClips}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={pipelineStatus === 'running'}
                    onClick={() => runDemoPipeline(youtubeUrl)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg bg-[#0B0F17] border border-slate-700 hover:border-slate-600 text-sm font-medium text-slate-200 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{t.btnRunDemo}</span>
                  </button>
                </div>
              </div>
              {formError && (
                <p role="alert" className="text-xs text-red-400 pt-1">
                  {formError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-800/80">
              <label className="flex items-start gap-3 p-3 rounded-lg bg-[#0B0F17] border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={options.saveFullVideo}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, saveFullVideo: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 accent-amber-500 shrink-0"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-slate-100">
                    {t.toggleSaveFullVideo}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {t.toggleSaveFullVideoDesc}
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-[#0B0F17] border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={options.burnCaptions}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, burnCaptions: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 accent-amber-500 shrink-0"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-slate-100">
                    {t.toggleBurnCaptions}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {t.toggleBurnCaptionsDesc}
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-lg bg-[#0B0F17] border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
                <input
                  type="checkbox"
                  checked={options.smartCrop916}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, smartCrop916: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 accent-amber-500 shrink-0"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-slate-100">
                    {t.toggleSmartCrop}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {t.toggleSmartCropDesc}
                  </span>
                </span>
              </label>

              <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800 flex flex-col justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">{t.clipCountLabel}</span>
                <div
                  role="group"
                  aria-label={t.clipCountLabel}
                  className="grid grid-cols-3 gap-1.5"
                >
                  {CLIP_COUNTS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, clipCount: count }))
                      }
                      className={`py-1.5 px-2 rounded-md text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap ${
                        options.clipCount === count
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'bg-[#121826] text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span>{t.activeKeyPrefix}</span>
                {activeKey ? (
                  <button
                    type="button"
                    onClick={() => setApiModalOpen(true)}
                    className="text-slate-100 hover:text-amber-400 font-medium transition-colors"
                  >
                    {activeKey.name} ({activeKey.provider})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setApiModalOpen(true)}
                    className="text-amber-400 hover:underline font-medium"
                  >
                    {t.noActiveKey}
                  </button>
                )}
                <span aria-hidden="true">·</span>
                <span>{t.endpointPrefix}</span>
                <button
                  type="button"
                  onClick={() => setTgModalOpen(true)}
                  className="font-mono text-slate-200 hover:text-amber-400 transition-colors"
                >
                  {telegramConfig.serverUrl || DEFAULT_SERVER_URL}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Cloud
                    className={`w-3.5 h-3.5 ${user ? 'text-emerald-400' : 'text-slate-400'}`}
                  />
                  <span>{user ? t.cloudSyncedLabel : t.localVaultLabel}</span>
                </span>
                {user ? (
                  <button
                    type="button"
                    onClick={() => signOutCloud()}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.btnSignOut}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoogleSync}
                    className="text-amber-400 hover:text-amber-300 font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.btnCloudSync}
                  </button>
                )}
              </div>
            </div>
          </form>
        </section>

        {serverError && (
          <div
            role="alert"
            className="bg-[#121826] border border-red-500/40 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-100">
                  {t.serverUnreachableTitle}: {serverError}
                </h3>
                <p className="text-xs text-slate-400">{t.serverUnreachableHint}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => runDemoPipeline(youtubeUrl)}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              {t.btnRunDemo}
            </button>
          </div>
        )}

        <PipelineTracker status={pipelineStatus} activeStep={activeStep} t={t} />

        <section id="clips" aria-labelledby="clips-heading" className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="space-y-1">
              <h2 id="clips-heading" className="text-xl font-display font-semibold text-slate-100">
                {t.resultsTitle}
              </h2>
              <p className="text-sm text-slate-400">{t.resultsSubtitle}</p>
            </div>
            {clips.length > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {clips.length} {t.clipsUnit}
              </span>
            )}
          </div>

          {clips.length === 0 ? (
            <div className="bg-[#121826] border border-slate-800 rounded-xl p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#0B0F17] border border-slate-800 flex items-center justify-center mx-auto">
                <Film className="w-6 h-6 text-amber-400" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-base font-semibold text-slate-100">{t.emptyTitle}</h3>
                <p className="text-sm text-slate-400">{t.emptyDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => runDemoPipeline()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-100 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 text-amber-400" />
                <span>{t.emptyAction}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {clips.map((clip) => (
                <ClipCard
                  key={clip.id}
                  clip={clip}
                  showCaptionOverlay={options.burnCaptions}
                  onSendToTelegram={handleSendToTelegram}
                  t={t}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Clips AI · AI Clipper Studio</span>
          <span>YouTube · Gemini · FFmpeg · Telegram DB</span>
        </div>
      </footer>

      <ApiKeysModal
        open={apiModalOpen}
        onClose={() => setApiModalOpen(false)}
        apiKeys={apiKeys}
        onAddKey={handleAddApiKey}
        onSelectKey={handleSelectApiKey}
        onDeleteKey={handleDeleteApiKey}
        user={user}
        onSignIn={handleGoogleSync}
        t={t}
      />

      <TelegramDbModal
        open={tgModalOpen}
        onClose={() => setTgModalOpen(false)}
        config={telegramConfig}
        onSave={handleSaveTelegram}
        t={t}
      />
    </div>
  );
}
