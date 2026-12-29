import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Header } from './components/Header';
import { OverviewPage } from './components/OverviewPage';
import { SchemaPage } from './components/SchemaPage';
import { SqlDrawer } from './components/SqlDrawer';
import { WorkspacePage } from './components/WorkspacePage';
import {
  INITIAL_FALLBACK_THEME,
  applyBrandTheme,
  buildThemeFromTenant,
  resolveCompanySlugFromLocation,
  type BrandTheme,
} from './config/brand';
import { EASE, PAGE_VARIANTS } from './config/motion';
import { askLedger, fetchSchema, fetchTenant } from './services/api';
import type {
  AskClarificationResponse,
  AskReadyResponse,
  QueryHistoryEntry,
  ScreenId,
  TableSchema,
} from './types/api';

const FALLBACK_SCHEMA: TableSchema[] = [
  {
    name: 'customers',
    description: 'Registered customer accounts scoped by tenant_id (RLS enabled).',
    rls_enabled: true,
    columns: [
      { name: 'customer_id', type: 'SERIAL', constraint: 'PK' },
      { name: 'tenant_id', type: 'UUID', constraint: 'FK · RLS' },
      { name: 'full_name', type: 'VARCHAR(100)', constraint: 'NOT NULL' },
      { name: 'email', type: 'VARCHAR(120)', constraint: 'UNIQUE / TENANT' },
      { name: 'signup_date', type: 'DATE', constraint: 'NOT NULL' },
      { name: 'city', type: 'VARCHAR(60)', constraint: 'NULL' },
    ],
  },
  {
    name: 'products',
    description: 'Catalog items and services with unit pricing (RLS enabled).',
    rls_enabled: true,
    columns: [
      { name: 'product_id', type: 'SERIAL', constraint: 'PK' },
      { name: 'tenant_id', type: 'UUID', constraint: 'FK · RLS' },
      { name: 'name', type: 'VARCHAR(100)', constraint: 'NOT NULL' },
      { name: 'category', type: 'VARCHAR(60)', constraint: 'NOT NULL' },
      { name: 'unit_price', type: 'NUMERIC(10,2)', constraint: 'NOT NULL' },
    ],
  },
  {
    name: 'orders',
    description: 'Completed, refunded, and cancelled purchase records (RLS enabled).',
    rls_enabled: true,
    columns: [
      { name: 'order_id', type: 'SERIAL', constraint: 'PK' },
      { name: 'tenant_id', type: 'UUID', constraint: 'FK · RLS' },
      { name: 'customer_id', type: 'INT', constraint: 'FK -> customers' },
      { name: 'product_id', type: 'INT', constraint: 'FK -> products' },
      { name: 'quantity', type: 'INT', constraint: 'CHECK > 0' },
      { name: 'total_amount', type: 'NUMERIC(10,2)', constraint: 'NOT NULL' },
      { name: 'order_date', type: 'TIMESTAMPTZ', constraint: 'NOT NULL' },
      { name: 'status', type: 'VARCHAR(20)', constraint: 'completed | refunded | cancelled' },
    ],
  },
  {
    name: 'visits',
    description: 'Customer repeat visit sessions used for engagement metrics (RLS enabled).',
    rls_enabled: true,
    columns: [
      { name: 'visit_id', type: 'SERIAL', constraint: 'PK' },
      { name: 'tenant_id', type: 'UUID', constraint: 'FK · RLS' },
      { name: 'customer_id', type: 'INT', constraint: 'FK -> customers' },
      { name: 'visited_at', type: 'TIMESTAMPTZ', constraint: 'NOT NULL' },
    ],
  },
];

function createInitialHistory(slug: string): QueryHistoryEntry[] {
  return [
    {
      id: 'seed-1',
      prompt: 'Who was the best customer last month?',
      clarification: 'Total Revenue',
      note: 'Clarified -> Total Revenue',
      tenantSlug: slug,
      timestamp: '2m ago',
    },
    {
      id: 'seed-2',
      prompt: 'Total revenue this quarter',
      note: 'Direct query · Category breakdown',
      tenantSlug: slug,
      timestamp: '18m ago',
    },
    {
      id: 'seed-3',
      prompt: 'How many customers signed up?',
      note: 'Direct query · Monthly trend',
      tenantSlug: slug,
      timestamp: '1h ago',
    },
    {
      id: 'seed-4',
      prompt: 'Who was the best customer last month?',
      clarification: 'Repeat Visits',
      note: 'Clarified -> Repeat Visits',
      tenantSlug: slug,
      timestamp: 'Yesterday',
    },
  ];
}

export default function App() {
  const [companySlug] = useState<string>(() => resolveCompanySlugFromLocation());
  const [activeTheme, setActiveTheme] = useState<BrandTheme>(() => ({
    ...INITIAL_FALLBACK_THEME,
    slug: resolveCompanySlugFromLocation(),
  }));
  const [brandReady, setBrandReady] = useState(false);
  const [activeScreen, setActiveScreen] = useState<ScreenId>('overview');
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [clarification, setClarification] = useState<AskClarificationResponse | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [result, setResult] = useState<AskReadyResponse | null>(null);
  const [sqlDrawerOpen, setSqlDrawerOpen] = useState(false);
  const [schemaTables, setSchemaTables] = useState<TableSchema[]>(FALLBACK_SCHEMA);
  const [history, setHistory] = useState<QueryHistoryEntry[]>(() =>
    createInitialHistory(resolveCompanySlugFromLocation())
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchTenant(companySlug)
      .then((tenant) => {
        if (!active) return;
        const resolved = buildThemeFromTenant(tenant);
        setActiveTheme(resolved);
        applyBrandTheme(resolved);
        setBrandReady(true);
      })
      .catch(() => {
        if (!active) return;
        applyBrandTheme(INITIAL_FALLBACK_THEME);
        setBrandReady(true);
      });
    return () => {
      active = false;
    };
  }, [companySlug]);

  useEffect(() => {
    fetchSchema()
      .then((data) => {
        if (data.tables?.length) {
          setSchemaTables(data.tables);
        }
      })
      .catch(() => {
        // Keep static fallback schema if API is unreachable during local static preview
      });
  }, []);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2400);
  }

  function handleNavigate(screen: ScreenId) {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function runPrompt(prompt: string, clarificationChoice?: string) {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setInputValue(prompt);
    setLoading(true);
    setError(null);
    setSelectedOption(clarificationChoice ?? null);

    try {
      const response = await askLedger({
        question: prompt,
        tenant_slug: activeTheme.slug,
        clarification: clarificationChoice,
      });

      if (response.status === 'needs_clarification') {
        setResult(null);
        setClarification(response);
      } else {
        setClarification(null);
        setResult(response);
        setHistory((prev) => [
          {
            id: `${Date.now()}`,
            prompt,
            clarification: clarificationChoice,
            note: clarificationChoice
              ? `Clarified -> ${clarificationChoice}`
              : `Direct query · ${response.row_count} rows`,
            tenantSlug: activeTheme.slug,
            timestamp: 'Just now',
          },
          ...prev.slice(0, 14),
        ]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to execute query.';
      setError(message);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }

  function handleJumpToPrompt(prompt: string) {
    handleNavigate('workspace');
    void runPrompt(prompt);
  }

  function handleReloadHistory(entry: QueryHistoryEntry) {
    handleNavigate('workspace');
    void runPrompt(entry.prompt, entry.clarification);
  }

  function handleExportCsv() {
    if (!result) return;
    const csvLines = [
      result.columns.join(','),
      ...result.rows.map((row) =>
        row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = result.title.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    link.download = `${activeTheme.slug}_${safeName}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${link.download}`);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="min-h-screen flex flex-col transition-opacity duration-200"
        style={{ opacity: brandReady ? 1 : 0 }}
      >
        <Header
          activeScreen={activeScreen}
          onNavigate={handleNavigate}
          theme={activeTheme}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-10 md:py-14">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScreen}
              variants={PAGE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {activeScreen === 'overview' && (
                <OverviewPage theme={activeTheme} onJumpToPrompt={handleJumpToPrompt} />
              )}

              {activeScreen === 'workspace' && (
                <WorkspacePage
                  theme={activeTheme}
                  inputValue={inputValue}
                  onInputChange={setInputValue}
                  loading={loading}
                  error={error}
                  clarification={clarification}
                  selectedOption={selectedOption}
                  result={result}
                  onRunPrompt={(prompt, choice) => void runPrompt(prompt, choice)}
                  onDismissClarification={() => {
                    setClarification(null);
                    setSelectedOption(null);
                  }}
                  onOpenSql={() => setSqlDrawerOpen(true)}
                  onExportCsv={handleExportCsv}
                />
              )}

              {activeScreen === 'schema' && (
                <SchemaPage
                  tables={schemaTables}
                  history={history}
                  onReloadHistory={handleReloadHistory}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <SqlDrawer
          open={sqlDrawerOpen}
          result={result}
          onClose={() => setSqlDrawerOpen(false)}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2, ease: EASE }}
              className="fixed bottom-5 right-5 px-4 py-2.5 rounded-md text-xs font-mono-num z-50 border ledger-border"
              style={{
                backgroundColor: 'var(--brand-ink)',
                color: 'var(--brand-canvas)',
              }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
