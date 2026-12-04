import { useState } from 'react';
import { Download, Send, CheckCircle2, Film } from 'lucide-react';
import type { GeneratedClipItem } from '../utils/clipperLogic';
import type { TranslationDictionary } from '../i18n/translations';

interface ClipCardProps {
  clip: GeneratedClipItem;
  showCaptionOverlay: boolean;
  onSendToTelegram: (clip: GeneratedClipItem) => Promise<void>;
  t: TranslationDictionary;
}

export function ClipCard({
  clip,
  showCaptionOverlay,
  onSendToTelegram,
  t,
}: ClipCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [sendingTg, setSendingTg] = useState(false);

  const handleTelegramClick = async () => {
    setSendingTg(true);
    try {
      await onSendToTelegram(clip);
    } finally {
      setSendingTg(false);
    }
  };

  const hasDirectTelegramLink =
    clip.telegramSaved &&
    clip.telegramMessageUrl &&
    clip.telegramMessageUrl !== 'https://t.me';

  const isRealVideoUrl =
    Boolean(clip.downloadUrl) &&
    !clip.downloadUrl.startsWith('/api/download-sample');

  return (
    <article
      data-testid="clip-card"
      className="bg-[#121826] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
    >
      <div
        className={`relative w-full bg-[#0B0F17] overflow-hidden ${
          clip.format === '9:16' ? 'aspect-[9/16]' : 'aspect-video'
        }`}
      >
        {isRealVideoUrl ? (
          <video
            src={clip.downloadUrl}
            poster={clip.thumbnailUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-cover"
          />
        ) : !imgFailed ? (
          <img
            src={clip.thumbnailUrl}
            alt={clip.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-b from-slate-800 to-slate-950 text-slate-400">
            <Film className="w-8 h-8 text-amber-400" />
            <span className="text-xs text-center">{clip.title}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-100 pointer-events-none">
          <span className="bg-black/70 px-2 py-1 rounded">
            {clip.timestamp}
          </span>
          <span className="bg-black/70 px-2 py-1 rounded text-amber-300">
            {clip.viralScore}/100
          </span>
        </div>

        {showCaptionOverlay && (
          <div
            className={`absolute left-3 right-3 pointer-events-none ${
              isRealVideoUrl ? 'bottom-14' : 'bottom-3'
            }`}
          >
            <p className="text-sm font-semibold text-white leading-snug drop-shadow-sm">
              {clip.caption}
            </p>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-100 leading-snug line-clamp-2">
            {clip.title}
          </h3>
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
            <span>
              {t.viralScoreLabel}: {clip.viralScore}/100
            </span>
            <span aria-hidden="true">·</span>
            <span>{clip.format}</span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <a
            href={clip.downloadUrl}
            download
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{t.downloadMp4}</span>
          </a>

          {hasDirectTelegramLink ? (
            <a
              href={clip.telegramMessageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{t.telegramActionView}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleTelegramClick}
              disabled={sendingTg}
              className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                clip.telegramSaved
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15'
                  : 'border-slate-700 bg-[#0B0F17] text-slate-200 hover:border-slate-600 hover:bg-slate-900'
              }`}
            >
              {clip.telegramSaved ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Send className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span className="truncate">
                {sendingTg
                  ? t.telegramSending
                  : clip.telegramSaved
                  ? t.telegramActionView
                  : t.telegramActionSave}
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
