import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, X } from 'lucide-react';
import { EASE } from '../config/motion';
import type { AskReadyResponse } from '../types/api';

interface SqlDrawerProps {
  open: boolean;
  result: AskReadyResponse | null;
  onClose: () => void;
}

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
            transition={{ duration: 0.22, ease: EASE }}
            onClick={onClose}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: 'rgba(20, 18, 16, 0.36)' }}
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: EASE }}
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
                Model: {result.model ?? 'gemini-2.5-flash-lite'} &middot; Tokens:{' '}
                {result.total_tokens ?? 0} &middot; Cached: {result.cache_hit ? 'Yes' : 'No'}
              </div>
              <div className="flex items-center justify-between">
                <span
                  className="font-mono-num text-xs"
                  style={{ color: 'var(--brand-sql-kw)' }}
                >
                  {copied ? 'Copied to clipboard' : 'Role: ledgerask_readonly'}
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleCopy}
                  className="px-4 py-2 rounded-md border text-xs font-mono-num inline-flex items-center justify-center min-w-[106px] overflow-hidden hover:bg-white/10 transition-colors"
                  style={{ borderColor: 'rgba(255, 255, 255, 0.2)' }}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {copied ? (
                      <motion.span
                        key="copied"
                        initial={{ y: '40%', opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: '-40%', opacity: 0 }}
                        transition={{ duration: 0.18, ease: EASE }}
                        className="inline-flex items-center gap-2"
                      >
                        <Check size={13} strokeWidth={1.5} />
                        <span>Copied</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={{ y: '40%', opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: '-40%', opacity: 0 }}
                        transition={{ duration: 0.18, ease: EASE }}
                        className="inline-flex items-center gap-2"
                      >
                        <Copy size={13} strokeWidth={1.5} />
                        <span>Copy SQL</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
