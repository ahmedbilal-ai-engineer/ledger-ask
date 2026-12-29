import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { OverviewPage } from './components/OverviewPage';
import { SchemaPage } from './components/SchemaPage';
import { SqlDrawer } from './components/SqlDrawer';
import { WhiteLabelPage } from './components/WhiteLabelPage';
import { WorkspacePage } from './components/WorkspacePage';
import {
  BRAND_THEMES,
  DEFAULT_THEME_SLUG,
  applyBrandTheme,
  resolveInitialThemeSlug,
} from './config/brand';
import { askLedger, fetchSchema } from './services/api';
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
  {
    name: 'tenants',
    description: 'White-label company configuration, branding, and theme tokens.',
    rls_enabled: false,
    columns: [
      { name: 'tenant_id', type: 'UUID', constraint: 'PK' },
      { name: 'slug', type: 'VARCHAR(50)', constraint: 'UNIQUE' },
      { name: 'name', type: 'VARCHAR(100)', constraint: 'NOT NULL' },
      { name: 'logo_url', type: 'TEXT', constraint: 'NULL' },
      { name: 'theme_json', type: 'JSONB', constraint: 'NOT NULL' },
    ],
  },
];

const INITIAL_HISTORY: QueryHistoryEntry[] = [
  {
    id: 'seed-1',
    prompt: 'Who was the best customer last month?',
    clarification: 'Total Revenue',
    note: 'Clarified -> Total Revenue',
    tenantSlug: DEFAULT_THEME_SLUG,
    timestamp: '2m ago',
  },
  {
    id: 'seed-2',
    prompt: 'Total revenue this quarter',
    note: 'Direct query · Category breakdown',
    tenantSlug: DEFAULT_THEME_SLUG,
    timestamp: '18m ago',
  },
  {
    id: 'seed-3',
    prompt: 'How many customers signed up?',
    note: 'Direct query · Monthly trend',
    tenantSlug: DEFAULT_THEME_SLUG,
    timestamp: '1h ago',
  },
  {
    id: 'seed-4',
    prompt: 'Who was the best customer last month?',
    clarification: 'Repeat Visits',
    note: 'Clarified -> Repeat Visits',
    tenantSlug: DEFAULT_THEME_SLUG,
    timestamp: 'Yesterday',
  },
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('overview');
  const [themeSlug, setThemeSlug] = useState<string>(() => resolveInitialThemeSlug());
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [clarification, setClarification] = useState<AskClarificationResponse | null>(null);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [result, setResult] = useState<AskReadyResponse | null>(null);
  const [sqlDrawerOpen, setSqlDrawerOpen] = useState(false);
  const [schemaTables, setSchemaTables] = useState<TableSchema[]>(FALLBACK_SCHEMA);
  const [history, setHistory] = useState<QueryHistoryEntry[]>(INITIAL_HISTORY);
  const [toast, setToast] = useState<string | null>(null);

  const activeTheme = BRAND_THEMES[themeSlug] ?? BRAND_THEMES[DEFAULT_THEME_SLUG];

  useEffect(() => {
    applyBrandTheme(activeTheme);
  }, [activeTheme]);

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

  function handleSelectTheme(slug: string) {
    if (!BRAND_THEMES[slug]) return;
    setThemeSlug(slug);
    const url = new URL(window.location.href);
    url.searchParams.set('theme', slug);
    window.history.replaceState({}, '', url.toString());
    // Clear tenant-specific results when switching tenant so RLS isolation is obvious
    setResult(null);
    setClarification(null);
    setSelectedOption(null);
    showToast(`Switched tenant to ${BRAND_THEMES[slug].brandName}`);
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
    if (clarificationChoice) {
      setSelectedOption(clarificationChoice);
    } else {
      setSelectedOption(null);
    }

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
    link.download = `ledgerask_${safeName}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${link.download}`);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        theme={activeTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-10 md:py-14">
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

        {activeScreen === 'whitelabel' && (
          <WhiteLabelPage
            activeTheme={activeTheme}
            onSelectTheme={handleSelectTheme}
          />
        )}
      </main>

      <SqlDrawer
        open={sqlDrawerOpen}
        result={result}
        onClose={() => setSqlDrawerOpen(false)}
      />

      {toast && (
        <div
          className="fixed bottom-5 right-5 px-4 py-2.5 rounded-md text-xs font-mono-num z-50 border ledger-border"
          style={{
            backgroundColor: 'var(--brand-ink)',
            color: 'var(--brand-canvas)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
