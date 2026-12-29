import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { AskClarificationResponse } from '../types/api';

interface ClarificationCardProps {
  clarification: AskClarificationResponse;
  selectedOption: string | null;
  loading: boolean;
  onSelectOption: (option: string) => void;
  onDismiss: () => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export function ClarificationCard({
  clarification,
  selectedOption,
  loading,
  onSelectOption,
  onDismiss,
}: ClarificationCardProps) {
  const [customMetric, setCustomMetric] = useState('');

  function handleCustomSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = customMetric.trim();
    if (!trimmed || loading) return;
    onSelectOption(trimmed);
    setCustomMetric('');
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, height: 0 }}
      animate={{ opacity: 1, y: 0, height: 'auto' }}
      exit={{ opacity: 0, y: -8, height: 0 }}
      transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
      className="overflow-hidden mb-6"
    >
      <div className="clarify-panel rounded-lg p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-2">
            <span
              className="status-dot"
              style={{ backgroundColor: 'var(--brand-clarify)' }}
            />
            <span className="micro-label" style={{ color: 'var(--brand-clarify)' }}>
              Clarification Required &middot; Ambiguous Metric
            </span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="text-muted hover:text-ink transition-colors"
            aria-label="Close clarification"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <h3 className="font-display text-2xl sm:text-3xl text-ink mb-2">
          {clarification.question}
        </h3>
        <p className="text-sm text-muted mb-5">
          Your database tracks spend, order frequency, and repeat visits. Choose one metric so the
          generated SQL reflects exactly what you need.
        </p>

        <div className="flex flex-wrap gap-2.5 mb-5">
          {clarification.options.map((option, idx) => (
            <motion.button
              key={option}
              type="button"
              disabled={loading}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: idx * 0.04,
                ease: EASE_EDITORIAL,
              }}
              onClick={() => onSelectOption(option)}
              className={`option-pill px-4 py-2 rounded-md text-sm font-medium disabled:opacity-60 ${
                selectedOption === option ? 'selected' : ''
              }`}
            >
              {option}
            </motion.button>
          ))}
        </div>

        <form
          onSubmit={handleCustomSubmit}
          className="flex items-center gap-2 max-w-sm pt-4 border-t ledger-border"
        >
          <input
            type="text"
            value={customMetric}
            onChange={(e) => setCustomMetric(e.target.value)}
            placeholder="Other metric (e.g., avg order value)..."
            className="flex-1 bg-transparent text-xs text-ink placeholder:text-muted focus:outline-none py-1.5"
          />
          <button
            type="submit"
            disabled={loading || !customMetric.trim()}
            className="px-3 py-1.5 rounded border ledger-border text-xs font-mono-num text-ink hover:border-accent transition-colors disabled:opacity-50"
          >
            Apply
          </button>
        </form>
      </div>
    </motion.div>
  );
}
