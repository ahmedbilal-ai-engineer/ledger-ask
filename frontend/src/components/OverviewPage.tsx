import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { CornerDownLeft } from 'lucide-react';
import type { BrandTheme } from '../config/brand';
import { EASE } from '../config/motion';

interface OverviewPageProps {
  theme: BrandTheme;
  onJumpToPrompt: (prompt: string) => void;
}

const STARTER_PROMPTS = [
  'Who was the best customer last month?',
  'Total revenue this quarter',
  'How many customers signed up?',
];

const HERO_ITEM = {
  hidden: { opacity: 0, y: 14, filter: 'blur(6px)' },
  show: (index: number) => ({
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.45,
      delay: index * 0.06,
      ease: EASE,
    },
  }),
};

export function OverviewPage({ theme, onJumpToPrompt }: OverviewPageProps) {
  const [heroInput, setHeroInput] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = heroInput.trim() || 'Who was the best customer last month?';
    onJumpToPrompt(query);
  }

  return (
    <section className="space-y-16">
      <div className="max-w-3xl">
        <motion.div
          custom={0}
          initial="hidden"
          animate="show"
          variants={HERO_ITEM}
          className="micro-label mb-5 flex items-center gap-3"
        >
          <span
            className="status-dot"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          />
          <span>{theme.tagline}</span>
        </motion.div>

        <motion.h1
          custom={1}
          initial="hidden"
          animate="show"
          variants={HERO_ITEM}
          className="font-display text-5xl sm:text-6xl md:text-7xl leading-[1.03] tracking-tight text-ink mb-6"
        >
          Ask your data in plain English.
          <br />
          <span className="italic" style={{ color: 'var(--brand-accent)' }}>
            Clarified
          </span>{' '}
          before queried.
        </motion.h1>

        <motion.p
          custom={2}
          initial="hidden"
          animate="show"
          variants={HERO_ITEM}
          className="text-base sm:text-lg text-muted leading-relaxed max-w-xl mb-9"
        >
          Most text-to-SQL tools guess what you mean by &ldquo;best,&rdquo; &ldquo;top,&rdquo; or
          &ldquo;active&rdquo; and return a confident wrong number. {theme.brandName} pauses to ask
          first, then executes a verified, read-only PostgreSQL query.
        </motion.p>

        <motion.form
          custom={3}
          initial="hidden"
          animate="show"
          variants={HERO_ITEM}
          onSubmit={handleSubmit}
          className="ledger-card rounded-lg p-2 flex items-center gap-2 max-w-2xl mb-4"
        >
          <input
            type="text"
            value={heroInput}
            onChange={(e) => setHeroInput(e.target.value)}
            placeholder="Try: Who was the best customer last month?"
            className="flex-1 bg-transparent px-3 py-2.5 text-sm sm:text-base text-ink placeholder:text-muted focus:outline-none"
          />
          <motion.button
            type="submit"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE }}
            className="btn-accent px-4 py-2.5 rounded-md text-sm font-medium inline-flex items-center gap-2 shrink-0"
          >
            <span>Ask</span>
            <CornerDownLeft size={14} strokeWidth={1.5} />
          </motion.button>
        </motion.form>

        <motion.div
          custom={4}
          initial="hidden"
          animate="show"
          variants={HERO_ITEM}
          className="flex flex-wrap items-center gap-2 text-xs"
        >
          <span className="micro-label mr-1">Try:</span>
          {STARTER_PROMPTS.map((prompt) => (
            <motion.button
              key={prompt}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.16, ease: EASE }}
              onClick={() => onJumpToPrompt(prompt)}
              className="px-3 py-1.5 rounded-md border ledger-border text-ink transition-colors hover:border-accent"
              style={{ backgroundColor: 'var(--brand-surface)' }}
            >
              {prompt}
            </motion.button>
          ))}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="pt-10 border-t ledger-border"
      >
        <div className="micro-label mb-6">How the pipeline works</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <motion.div
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.36, delay: 0.04, ease: EASE }}
            className="ledger-card rounded-lg p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono-num text-xs text-muted">01</span>
                <span className="micro-label">Ask</span>
              </div>
              <h3 className="font-display text-2xl text-ink mb-2">Plain-English Intent</h3>
              <p className="text-sm text-muted leading-relaxed">
                Users type natural questions without knowing table names, joins, or SQL syntax.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t ledger-border font-mono-num text-xs text-ink">
              &ldquo;Who was the best customer last month?&rdquo;
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.36, delay: 0.11, ease: EASE }}
            className="ledger-card rounded-lg p-6 flex flex-col justify-between"
            style={{ borderTop: '3px solid var(--brand-clarify)' }}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono-num text-xs text-clarify">02</span>
                <span className="micro-label" style={{ color: 'var(--brand-clarify)' }}>
                  Clarify
                </span>
              </div>
              <h3 className="font-display text-2xl text-ink mb-2">Ambiguity Guardrail</h3>
              <p className="text-sm text-muted leading-relaxed">
                Gemini + Pydantic detect vague metrics and present clean, schema-backed choices
                before querying.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t ledger-border flex flex-wrap gap-1.5">
              <span className="px-2 py-1 rounded text-[11px] font-mono-num border ledger-border">
                Total Revenue
              </span>
              <span className="px-2 py-1 rounded text-[11px] font-mono-num border ledger-border">
                Order Count
              </span>
              <span className="px-2 py-1 rounded text-[11px] font-mono-num border ledger-border">
                Repeat Visits
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.36, delay: 0.18, ease: EASE }}
            className="ledger-card rounded-lg p-6 flex flex-col justify-between"
            style={{ borderTop: '3px solid var(--brand-accent)' }}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono-num text-xs text-accent">03</span>
                <span className="micro-label" style={{ color: 'var(--brand-accent)' }}>
                  Verify &amp; Query
                </span>
              </div>
              <h3 className="font-display text-2xl text-ink mb-2">Read-Only PostgreSQL</h3>
              <p className="text-sm text-muted leading-relaxed">
                Every query is validated as read-only{' '}
                <code className="font-mono-num text-xs">SELECT</code>, isolated via Row-Level
                Security, and inspectable.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t ledger-border flex items-center gap-2 font-mono-num text-xs text-accent">
              <span
                className="status-dot"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              />
              <span>SELECT verified &middot; RLS active</span>
            </div>
          </motion.div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.32, ease: EASE }}
        className="ledger-card rounded-lg px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs"
      >
        <span className="micro-label">Core Stack</span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-num text-ink">
          <span>Python &middot; FastAPI</span>
          <span>PostgreSQL &middot; RLS</span>
          <span>Pydantic Structured Outputs</span>
          <span>Gemini API</span>
          <span>React &middot; Tailwind</span>
        </div>
      </motion.div>
    </section>
  );
}
