import { CheckCircle2, Circle, Loader2, AlertCircle } from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';

export type PipelineStatus = 'idle' | 'running' | 'completed' | 'error';

interface PipelineTrackerProps {
  status: PipelineStatus;
  activeStep: number; // 0 when idle, 1..4 when active/completed
  t: TranslationDictionary;
}

export function PipelineTracker({ status, activeStep, t }: PipelineTrackerProps) {
  const statusLabel =
    status === 'running'
      ? t.pipelineRunning
      : status === 'completed'
      ? t.pipelineDone
      : status === 'error'
      ? t.pipelineError
      : t.pipelineIdle;

  const statusColor =
    status === 'running'
      ? 'text-amber-400'
      : status === 'completed'
      ? 'text-emerald-400'
      : status === 'error'
      ? 'text-red-400'
      : 'text-slate-400';

  const progressPct =
    status === 'completed'
      ? 100
      : status === 'idle'
      ? 0
      : Math.min(95, Math.max(12, activeStep * 24));

  return (
    <section
      id="pipeline"
      aria-labelledby="pipeline-heading"
      data-testid="pipeline-tracker"
      data-status={status}
      className="bg-[#121826] border border-slate-800 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="space-y-1">
          <h2 id="pipeline-heading" className="text-lg font-semibold text-slate-100">
            {t.pipelineTitle}
          </h2>
          <p className="text-sm text-slate-400">{t.pipelineSubtitle}</p>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium">
          <span className={statusColor}>{statusLabel}</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-300">{progressPct}%</span>
        </div>
      </div>

      <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            status === 'error'
              ? 'bg-red-500'
              : status === 'completed'
              ? 'bg-emerald-500'
              : 'bg-amber-500'
          }`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {t.steps.map((stepText, idx) => {
          const stepNum = idx + 1;
          const isDone = status === 'completed' || (status !== 'idle' && activeStep > stepNum);
          const isCurrent = status === 'running' && activeStep === stepNum;
          const isFailed = status === 'error' && activeStep === stepNum;

          return (
            <li
              key={stepNum}
              data-step={stepNum}
              data-state={
                isDone ? 'done' : isCurrent ? 'active' : isFailed ? 'error' : 'pending'
              }
              className={`rounded-lg p-4 border transition-colors ${
                isCurrent
                  ? 'bg-[#182032] border-amber-500/60'
                  : isDone
                  ? 'bg-[#0B0F17] border-emerald-500/40'
                  : isFailed
                  ? 'bg-[#0B0F17] border-red-500/50'
                  : 'bg-[#0B0F17] border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  0{stepNum}
                </span>
                {isDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
                ) : isFailed ? (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                )}
              </div>
              <p
                className={`text-sm leading-snug ${
                  isCurrent || isDone ? 'text-slate-100 font-medium' : 'text-slate-400'
                }`}
              >
                {stepText}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
