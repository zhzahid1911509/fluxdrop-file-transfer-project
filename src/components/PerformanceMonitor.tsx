import React, { useState } from 'react';
import { Activity, Lock, Wifi, ChevronDown, ChevronUp } from 'lucide-react';
import type { ConnectionMetrics } from '../types/p2p';
import { formatBytes } from '../security/sanitize';

interface PerformanceMonitorProps {
  metrics: ConnectionMetrics;
  connected: boolean;
}

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({ metrics, connected }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 items-center gap-2 text-left text-xs font-semibold sm:text-sm"
        >
          <Activity className="h-4 w-4 shrink-0 text-sky-500" />
          <span className="truncate">Connection & Security Details</span>
          <span className="text-slate-400 sm:hidden">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium sm:text-xs ${
            connected
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          {connected ? 'P2P Connected' : 'Waiting to Pair'}
        </span>
      </div>

      <div
        className={`mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 sm:gap-3 ${
          expanded ? 'grid' : 'hidden sm:grid'
        }`}
      >
        <div className="min-w-0 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60 sm:p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Transport</p>
          <p className="mt-1 flex items-center gap-1 truncate font-semibold uppercase">
            <Wifi className="h-3.5 w-3.5 shrink-0 text-sky-500" />
            <span className="truncate">{metrics.transport}</span>
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            ICE: {metrics.candidateType ?? 'pending'}
          </p>
        </div>

        <div className="min-w-0 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60 sm:p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Latency / Quality</p>
          <p className="mt-1 truncate font-semibold capitalize">
            {metrics.rttMs !== null ? `${metrics.rttMs} ms` : '--'} ({metrics.quality})
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            Buffer: {formatBytes(metrics.bufferedAmount)}
          </p>
        </div>

        <div className="min-w-0 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60 sm:p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Encryption</p>
          <p className="mt-1 flex items-center gap-1 truncate font-semibold text-emerald-600 dark:text-emerald-400">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">DTLS {metrics.e2eeEnabled ? '+ AES-GCM' : ''}</span>
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            SAS: {metrics.safetyCode ?? 'Pending'}
          </p>
        </div>

        <div className="min-w-0 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-950/60 sm:p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Adaptive Chunk</p>
          <p className="mt-1 truncate font-semibold">{formatBytes(metrics.chunkSizeBytes)}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            JS Heap: {metrics.memoryEstimateMb !== null ? `${metrics.memoryEstimateMb} MB` : 'N/A'}
          </p>
        </div>
      </div>
    </section>
  );
};
