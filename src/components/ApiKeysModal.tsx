import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Plus, Trash2, Check, Cloud, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  AI_PROVIDERS,
  maskApiKey,
  validateApiKeyInput,
  type AIProvider,
  type ApiKeyItem,
} from '../utils/clipperLogic';
import type { TranslationDictionary } from '../i18n/translations';

interface ApiKeysModalProps {
  open: boolean;
  onClose: () => void;
  apiKeys: ApiKeyItem[];
  onAddKey: (input: { name: string; provider: AIProvider; apiKey: string }) => Promise<void>;
  onSelectKey: (id: string) => Promise<void>;
  onDeleteKey: (id: string) => Promise<void>;
  user: User | null;
  onSignIn: () => Promise<void>;
  t: TranslationDictionary;
}

export function ApiKeysModal({
  open,
  onClose,
  apiKeys,
  onAddKey,
  onSelectKey,
  onDeleteKey,
  user,
  onSignIn,
  t,
}: ApiKeysModalProps) {
  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AIProvider>('Google Gemini');
  const [apiKey, setApiKey] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    const validation = validateApiKeyInput({ name, provider, apiKey });
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid key input.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onAddKey({
        name: name.trim(),
        provider,
        apiKey: apiKey.trim(),
      });
      setName('');
      setApiKey('');
      setShowSecret(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save API key.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#121826] border border-slate-800 rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800">
          <div className="space-y-1">
            <h2 id="api-modal-title" className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
              <span>{t.apiModalTitle}</span>
            </h2>
            <p className="text-sm text-slate-400">{t.apiModalDesc}</p>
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

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#0B0F17] border border-slate-800">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <Cloud className={`w-4 h-4 shrink-0 ${user ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span>
                {user
                  ? `${t.cloudSyncedLabel} (${user.email ?? user.uid})`
                  : t.apiCloudNotice}
              </span>
            </div>
            {!user && (
              <button
                type="button"
                onClick={onSignIn}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-800 text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                {t.btnCloudSync}
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="api-key-name" className="block text-xs font-medium text-slate-300">
                  {t.apiNameLabel}
                </label>
                <input
                  id="api-key-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.apiNamePlaceholder}
                  maxLength={80}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="api-key-provider" className="block text-xs font-medium text-slate-300">
                  {t.apiProviderLabel}
                </label>
                <select
                  id="api-key-provider"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AIProvider)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                >
                  {AI_PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="api-key-secret" className="block text-xs font-medium text-slate-300">
                {t.apiKeyLabel}
              </label>
              <div className="relative">
                <input
                  id="api-key-secret"
                  type={showSecret ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={t.apiKeyPlaceholder}
                  maxLength={512}
                  autoComplete="off"
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((prev) => !prev)}
                  aria-label={showSecret ? 'Hide API key' : 'Show API key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-200"
                >
                  {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-400">
                {error}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{t.apiAddButton}</span>
              </button>
            </div>
          </form>

          <div className="border-t border-slate-800 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200">{t.apiSavedListTitle}</h3>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {apiKeys.length} saved
              </span>
            </div>

            {apiKeys.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">{t.apiEmptyList}</p>
            ) : (
              <ul className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden bg-[#0B0F17]">
                {apiKeys.map((item) => (
                  <li
                    key={item.id}
                    className={`flex items-center justify-between gap-4 px-4 py-3 transition-colors ${
                      item.isActive ? 'bg-amber-500/5' : 'hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                        <span className="truncate">{item.name}</span>
                        {item.isActive && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.apiActiveBadge}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>{item.provider}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{maskApiKey(item.apiKey)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!item.isActive && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              setError(null);
                              await onSelectKey(item.id);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'Failed to switch key.');
                            }
                          }}
                          aria-label={`Select ${item.name}`}
                          className="px-3 py-1.5 rounded-md text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                        >
                          {t.apiUseButton}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            setError(null);
                            await onDeleteKey(item.id);
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Failed to delete key.');
                          }
                        }}
                        aria-label={`Delete ${item.name}`}
                        className="p-2 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
