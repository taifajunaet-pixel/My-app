import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Send, Server, X } from 'lucide-react';
import {
  DEFAULT_SERVER_URL,
  validateServerEndpoint,
  type TelegramConfig,
} from '../utils/clipperLogic';
import type { TranslationDictionary } from '../i18n/translations';

interface TelegramDbModalProps {
  open: boolean;
  onClose: () => void;
  config: TelegramConfig;
  onSave: (nextConfig: TelegramConfig) => Promise<void>;
  t: TranslationDictionary;
}

export function TelegramDbModal({
  open,
  onClose,
  config,
  onSave,
  t,
}: TelegramDbModalProps) {
  const [serverUrl, setServerUrl] = useState(config.serverUrl || DEFAULT_SERVER_URL);
  const [botToken, setBotToken] = useState(config.botToken);
  const [chatId, setChatId] = useState(config.chatId);
  const [showToken, setShowToken] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setServerUrl(config.serverUrl || DEFAULT_SERVER_URL);
      setBotToken(config.botToken);
      setChatId(config.chatId);
      setError(null);
      setSavedNotice(false);
    }
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateServerEndpoint(serverUrl);
    if (!check.valid) {
      setError(check.error ?? 'Invalid server URL.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        serverUrl: check.normalizedUrl,
        botToken: botToken.trim(),
        chatId: chatId.trim(),
      });
      setSavedNotice(true);
      setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Telegram DB config.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="telegram-modal-title"
    >
      <div className="w-full max-w-lg bg-[#121826] border border-slate-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800">
          <div className="space-y-1">
            <h2
              id="telegram-modal-title"
              className="text-lg font-semibold text-slate-100 flex items-center gap-2"
            >
              <Send className="w-5 h-5 text-amber-400 shrink-0" />
              <span>{t.tgModalTitle}</span>
            </h2>
            <p className="text-sm text-slate-400">{t.tgModalDesc}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeLabel}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="tg-server-url" className="block text-xs font-medium text-slate-300">
              {t.tgServerUrlLabel}
            </label>
            <div className="relative">
              <Server className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="tg-server-url"
                type="url"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder={t.tgServerUrlPlaceholder}
                required
                className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tg-bot-token" className="block text-xs font-medium text-slate-300">
              {t.tgBotTokenLabel}
            </label>
            <div className="relative">
              <input
                id="tg-bot-token"
                type={showToken ? 'text' : 'password'}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder={t.tgBotTokenPlaceholder}
                autoComplete="off"
                className="w-full pl-3.5 pr-11 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Hide Bot Token' : 'Show Bot Token'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-200"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tg-chat-id" className="block text-xs font-medium text-slate-300">
              {t.tgChatIdLabel}
            </label>
            <input
              id="tg-chat-id"
              type="text"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
              placeholder={t.tgChatIdPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-400">
              {error}
            </p>
          )}
          {savedNotice && (
            <p className="text-xs text-emerald-400">{t.tgSavedToast}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {t.cancelLabel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {t.tgSaveButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
