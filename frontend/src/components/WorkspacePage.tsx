import { type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CornerDownLeft } from 'lucide-react';
import type { BrandTheme } from '../config/brand';
import { EASE } from '../config/motion';
import type { AskClarificationResponse, AskReadyResponse } from '../types/api';
import { ClarificationCard } from './ClarificationCard';
import { ResultsView } from './ResultsView';

interface WorkspacePageProps {
  theme: BrandTheme;
  inputValue: string;
  onInputChange: (val: string) => void;
  loading: boolean;
  error: string | null;
  clarification: AskClarificationResponse | null;
  selectedOption: string | null;
  result: AskReadyResponse | null;
  onRunPrompt: (prompt: string, clarificationChoice?: string) => void;
  onDismissClarification: () => void;
  onOpenSql: () => void;
  onExportCsv: () => void;
}

const STARTER_PROMPTS = [
  'Who was the best customer last month?',
  'Total revenue this quarter',
  'How many customers signed up?',
];

function WorkspaceLoadingSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2, ease: EASE }}
      className="space-y-5 mb-6"
      aria-busy="true"
      aria-label="Running query"
    >
      <div className="ledger-card rounded-lg px-5 py-3.5 flex items-center justify-between text-xs font-mono-num text-muted">
        <span>Validating intent and preparing read-only PostgreSQL query...</span>
        <span style={{ color: 'var(--brand-accent)' }}>RLS active</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="ledger-card rounded-lg p-5 space-y-3 skeleton-pulse">
            <div
              className="h-2.5 w-24 rounded"
              style={{ backgroundColor: 'var(--brand-border)' }}
            />
            <div
              className="h-7 w-36 rounded"
              style={{ backgroundColor: 'var(--brand-border)' }}
            />
          </div>
        ))}
      </div>

      <div className="ledger-card rounded-lg p-6 space-y-4 skeleton-pulse">
        <div className="flex items-center justify-between">
          <div
            className="h-2.5 w-32 rounded"
            style={{ backgroundColor: 'var(--brand-border)' }}
          />
          <div
            className="h-2.5 w-20 rounded"
            style={{ backgroundColor: 'var(--brand-border)' }}
          />
        </div>
        <div className="h-40 flex items-end gap-4 pt-4">
          {[68, 92, 54, 78, 42].map((pct, i) => (
            <div
              key={i}
              className="flex-1 rounded-t"
              style={{
                height: `${pct}%`,
                backgroundColor: 'var(--brand-border)',
              }}
            />
          ))}
        </div>
      </div>

      <div className="ledger-card rounded-lg overflow-hidden skeleton-pulse">
        <div
          className="h-10 border-b ledger-border"
          style={{ backgroundColor: 'var(--brand-canvas)' }}
        />
        <div className="divide-y ledger-border">
          {[0, 1, 2].map((r) => (
            <div key={r} className="px-5 py-3.5 flex items-center justify-between gap-4">
              <div
                className="h-3.5 w-32 rounded"
                style={{ backgroundColor: 'var(--brand-border)' }}
              />
              <div
                className="h-3.5 w-20 rounded"
                style={{ backgroundColor: 'var(--brand-border)' }}
              />
              <div
                className="h-3.5 w-24 rounded"
                style={{ backgroundColor: 'var(--brand-border)' }}
              />
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function WorkspacePage({
  theme,
  inputValue,
  onInputChange,
  loading,
  error,
  clarification,
  selectedOption,
  result,
  onRunPrompt,
  onDismissClarification,
  onOpenSql,
  onExportCsv,
}: WorkspacePageProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || loading) return;
    onRunPrompt(trimmed);
  }

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="micro-label mb-1">Interactive Workspace</div>
          <h2 className="font-display text-3xl sm:text-4xl text-ink">Query your ledger</h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono-num text-muted">
          <span
            className="status-dot"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          />
          <span>Read-only role &middot; Tenant: {theme.brandName}</span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="ledger-card rounded-lg p-2 flex items-center gap-2 mb-3"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="Ask a question in plain English..."
          className="flex-1 bg-transparent px-3 py-2.5 text-sm sm:text-base text-ink placeholder:text-muted focus:outline-none"
        />
        <motion.button
          type="submit"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.14, ease: EASE }}
          disabled={loading || !inputValue.trim()}
          className="btn-accent px-4 py-2.5 rounded-md text-sm font-medium inline-flex items-center gap-2 shrink-0 disabled:opacity-60"
        >
          <span>{loading ? 'Running' : 'Run'}</span>
          <CornerDownLeft size={14} strokeWidth={1.5} />
        </motion.button>
      </form>

      <div className="flex flex-wrap items-center gap-2 mb-8 text-xs">
        <span className="micro-label mr-1">Starters:</span>
        {STARTER_PROMPTS.map((prompt) => (
          <motion.button
            key={prompt}
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14, ease: EASE }}
            disabled={loading}
            onClick={() => onRunPrompt(prompt)}
            className="px-3 py-1.5 rounded-md border ledger-border text-ink transition-colors hover:border-accent disabled:opacity-60"
            style={{ backgroundColor: 'var(--brand-surface)' }}
          >
            {prompt}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {loading && <WorkspaceLoadingSkeleton key="loading-skeleton" />}
      </AnimatePresence>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="rounded-lg px-5 py-4 mb-6 border text-sm"
          style={{
            backgroundColor: 'var(--brand-clarify-soft)',
            borderColor: 'var(--brand-clarify)',
            color: 'var(--brand-ink)',
          }}
        >
          <div className="micro-label mb-1" style={{ color: 'var(--brand-clarify)' }}>
            Query Error
          </div>
          <div>{error}</div>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {clarification && (
          <ClarificationCard
            key={clarification.original_question}
            clarification={clarification}
            selectedOption={selectedOption}
            loading={loading}
            onSelectOption={(option) =>
              onRunPrompt(clarification.original_question, option)
            }
            onDismiss={onDismissClarification}
          />
        )}
      </AnimatePresence>

      {!clarification && !result && !loading && (
        <div className="ledger-card rounded-lg p-12 text-center">
          <div className="micro-label mb-2">Ready to query</div>
          <p className="font-display text-2xl text-ink mb-2">
            Pick a starter question above to test ambiguity detection.
          </p>
          <p className="text-sm text-muted max-w-md mx-auto">
            Try <span className="text-ink font-medium">&ldquo;Who was the best customer last month?&rdquo;</span>{' '}
            to watch the clarification card pause before writing SQL.
          </p>
        </div>
      )}

      {!loading && result && (
        <ResultsView
          result={result}
          onOpenSql={onOpenSql}
          onExportCsv={onExportCsv}
        />
      )}
    </section>
  );
}
