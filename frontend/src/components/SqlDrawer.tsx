import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, X } from 'lucide-react';
import type { AskReadyResponse } from '../types/api';

interface SqlDrawerProps {
  open: boolean;
  result: AskReadyResponse | null;
  onClose: () => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function SqlDrawer({ open, result, onClose }: SqlDrawerProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.sql_query);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = result.sql_query;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <AnimatePresence>
      {open && result && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: 'rgba(20, 18, 16, 0.36)' }}
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
            aria-label="SQL Inspector Drawer"
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-[520px] flex flex-col border-l"
            style={{
              backgroundColor: 'var(--brand-sql-bg)',
              color: 'var(--brand-sql-ink)',
              borderColor: 'rgba(255, 255, 255, 0.1)',
            }}
          >
            <div
              className="px-6 py-5 border-b flex items-center justify-between"
              style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
            >
              <div>
                <div
                  className="font-mono-num text-[11px] uppercase tracking-widest"
                  style={{ color: 'var(--brand-sql-muted)' }}
                >
                  SQL Inspector
                </div>
                <div className="text-sm font-medium mt-0.5">Executed PostgreSQL Query</div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded hover:bg-white/10 transition-colors"
                aria-label="Close SQL drawer"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>

            <div
              className="px-6 py-3.5 border-b flex items-center justify-between text-xs font-mono-num"
              style={{
                borderColor: 'rgba(255, 255, 255, 0.1)',
                color: 'var(--brand-sql-muted)',
              }}
            >
              <span>Execution: {result.execution_time_ms} ms</span>
              <span>Rows: {result.row_count}</span>
              <span style={{ color: 'var(--brand-sql-kw)' }}>SELECT verified</span>
            </div>

            <div className="flex-1 p-6 overflow-auto">
              <pre className="font-mono-num text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                {result.sql_query}
              </pre>

              <div
                className="mt-6 pt-4 border-t text-xs font-mono-num space-y-1.5"
                style={{
                  borderColor: 'rgba(255, 255, 255, 0.1)',
                  color: 'var(--brand-sql-muted)',
                }}
              >
                <div>-- Transaction-local Row-Level Security applied:</div>
                <div style={{ color: 'var(--brand-sql-kw)' }}>
                  SELECT set_config(&apos;app.tenant_id&apos;, &apos;{result.tenant_id}&apos;, true);
                </div>
              </div>
            </div>

            <div
              className="px-6 py-4 border-t space-y-2.5"
              style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
            >
              <div
                className="font-mono-num text-[11px] truncate"
                style={{ color: 'var(--brand-sql-muted)' }}
              >
                Model: {result.model ?? 'gemini-3.5-flash-lite'} &middot; Tokens:{' '}
                {result.total_tokens ?? 0} &middot; Cached: {result.cache_hit ? 'Yes' : 'No'}
              </div>
              <div className="flex items-center justify-between">
                <span
                  className="font-mono-num text-xs"
                  style={{ color: 'var(--brand-sql-kw)' }}
                >
                  {copied ? 'Copied to clipboard' : `Role: ledgerask_readonly`}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-4 py-2 rounded-md border text-xs font-mono-num inline-flex items-center gap-2 hover:bg-white/10 transition-colors"
                  style={{ borderColor: 'rgba(255, 255, 255, 0.2)' }}
                >
                  {copied ? (
                    <>
                      <Check size={13} strokeWidth={1.5} />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} strokeWidth={1.5} />
                      <span>Copy SQL</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
