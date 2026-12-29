import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { QueryHistoryEntry, TableSchema } from '../types/api';

interface SchemaPageProps {
  tables: TableSchema[];
  history: QueryHistoryEntry[];
  onReloadHistory: (entry: QueryHistoryEntry) => void;
}

export function SchemaPage({ tables, history, onReloadHistory }: SchemaPageProps) {
  const [openTables, setOpenTables] = useState<Record<string, boolean>>({
    customers: true,
  });

  function toggleTable(name: string) {
    setOpenTables((prev) => ({ ...prev, [name]: !prev[name] }));
  }

  return (
    <section>
      <div className="mb-8">
        <div className="micro-label mb-1">Database Context</div>
        <h2 className="font-display text-3xl sm:text-4xl text-ink">
          Schema Explorer &amp; History
        </h2>
        <p className="text-sm text-muted mt-1">
          Tables exposed to the Gemini prompt context. All queries run against a read-only role
          with Row-Level Security enabled.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {tables.map((table) => {
            const isOpen = Boolean(openTables[table.name]);
            return (
              <div key={table.name} className="ledger-card rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleTable(table.name)}
                  className="w-full px-5 py-3.5 flex items-center justify-between text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-medium text-ink">
                      {table.name}
                    </span>
                    <span className="text-xs text-muted hidden sm:inline">
                      {table.columns.length} columns
                    </span>
                    {table.rls_enabled && (
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono-num"
                        style={{
                          backgroundColor: 'var(--brand-accent-soft)',
                          color: 'var(--brand-accent)',
                        }}
                      >
                        RLS
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    size={15}
                    strokeWidth={1.5}
                    className={`text-muted transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="border-t ledger-border">
                    <p
                      className="px-5 py-2.5 text-xs text-muted border-b ledger-border"
                      style={{ backgroundColor: 'var(--brand-canvas)' }}
                    >
                      {table.description}
                    </p>
                    <div className="divide-y ledger-border">
                      {table.columns.map((col) => (
                        <div
                          key={col.name}
                          className="px-5 py-2.5 flex items-center justify-between text-xs font-mono-num"
                        >
                          <span className="text-ink">{col.name}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-muted">{col.type}</span>
                            <span className="px-1.5 py-0.5 rounded border ledger-border text-[10px] text-muted">
                              {col.constraint}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-5">
          <div className="ledger-card rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b ledger-border flex items-center justify-between">
              <span className="micro-label">Recent Queries</span>
              <span className="font-mono-num text-[11px] text-muted">Click to reload</span>
            </div>
            <div className="divide-y ledger-border">
              {history.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onReloadHistory(entry)}
                  className="w-full px-5 py-4 text-left transition-colors hover:opacity-85"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-medium text-ink">{entry.prompt}</span>
                    <span className="font-mono-num text-[11px] text-muted shrink-0">
                      {entry.timestamp}
                    </span>
                  </div>
                  <div className="text-xs font-mono-num text-muted">{entry.note}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
