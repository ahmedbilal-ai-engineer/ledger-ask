import { motion } from 'framer-motion';
import { ChevronRight, Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AskReadyResponse } from '../types/api';

interface ResultsViewProps {
  result: AskReadyResponse;
  onOpenSql: () => void;
  onExportCsv: () => void;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

function isCurrencyColumn(colName: string): boolean {
  const lower = colName.toLowerCase();
  return (
    lower.includes('revenue') ||
    lower.includes('spend') ||
    lower.includes('amount') ||
    lower.includes('price') ||
    lower.includes('aov') ||
    lower.includes('sales')
  );
}

function formatHeader(colName: string): string {
  return colName
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatCellValue(value: string | number | boolean | null, colName: string): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number') {
    if (isCurrencyColumn(colName)) {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
      }).format(value);
    }
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
  }
  return String(value);
}

function detectChartColumns(result: AskReadyResponse): {
  labelIdx: number;
  valueIdx: number;
} | null {
  if (result.rows.length < 2 || result.columns.length < 2) return null;
  const firstRow = result.rows[0];
  let labelIdx = 0;
  let valueIdx = -1;

  for (let i = 0; i < firstRow.length; i += 1) {
    if (typeof firstRow[i] === 'string') {
      labelIdx = i;
      break;
    }
  }

  // Prefer the last numeric column (typically the primary metric like total_revenue or order_count)
  for (let i = firstRow.length - 1; i >= 0; i -= 1) {
    if (typeof firstRow[i] === 'number' && i !== labelIdx) {
      valueIdx = i;
      break;
    }
  }

  if (valueIdx === -1) return null;
  return { labelIdx, valueIdx };
}

function deriveKpis(result: AskReadyResponse): { label: string; value: string }[] {
  if (result.rows.length === 0) {
    return [
      { label: 'Records Returned', value: '0' },
      { label: 'Execution Time', value: `${result.execution_time_ms} ms` },
      { label: 'Tenant Scope', value: result.tenant_name },
    ];
  }

  const chartCols = detectChartColumns(result);
  if (!chartCols) {
    const firstCol = result.columns[0] ?? 'Result';
    const firstVal = result.rows[0]?.[0] ?? '—';
    return [
      { label: formatHeader(firstCol), value: formatCellValue(firstVal, firstCol) },
      { label: 'Rows Returned', value: String(result.row_count) },
      { label: 'Execution Time', value: `${result.execution_time_ms} ms` },
    ];
  }

  const { labelIdx, valueIdx } = chartCols;
  const metricCol = result.columns[valueIdx];
  const labelCol = result.columns[labelIdx];
  const values = result.rows.map((r) => Number(r[valueIdx] ?? 0));
  const total = values.reduce((acc, v) => acc + v, 0);
  const topRow = result.rows[0];

  return [
    {
      label: `Top ${formatHeader(labelCol)}`,
      value: String(topRow[labelIdx] ?? '—'),
    },
    {
      label: `Top ${formatHeader(metricCol)}`,
      value: formatCellValue(topRow[valueIdx], metricCol),
    },
    {
      label: `Total (${result.row_count} rows)`,
      value: formatCellValue(total, metricCol),
    },
  ];
}

export function ResultsView({ result, onOpenSql, onExportCsv }: ResultsViewProps) {
  const kpis = deriveKpis(result);
  const chartCols = detectChartColumns(result);
  const showChart =
    chartCols !== null && result.chart_type !== 'table' && result.chart_type !== 'kpi';

  const chartData = chartCols
    ? result.rows.slice(0, 12).map((row) => ({
        name: String(row[chartCols.labelIdx] ?? ''),
        value: Number(row[chartCols.valueIdx] ?? 0),
      }))
    : [];

  const metricColName = chartCols ? result.columns[chartCols.valueIdx] : '';

  return (
    <motion.div
      key={`${result.tenant_slug}-${result.title}-${result.sql_query}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="status-dot"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            />
            <span className="micro-label" style={{ color: 'var(--brand-accent)' }}>
              Read-only SELECT verified &middot; RLS isolated
              {result.mode === 'demo' ? ' · Demo Dataset' : ''}
            </span>
          </div>
          <h3 className="font-display text-3xl text-ink">{result.title}</h3>
          <p className="text-sm text-muted mt-0.5">{result.explanation}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            className="px-3.5 py-2 rounded-md border ledger-border text-xs font-medium text-ink inline-flex items-center gap-1.5 hover:border-accent transition-colors"
            style={{ backgroundColor: 'var(--brand-surface)' }}
          >
            <Download size={13} strokeWidth={1.5} />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenSql}
            className="px-3.5 py-2 rounded-md text-xs font-mono-num inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            style={{
              backgroundColor: 'var(--brand-sql-bg)',
              color: 'var(--brand-sql-ink)',
            }}
          >
            <span>Show SQL</span>
            <ChevronRight size={13} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.28,
              delay: idx * 0.05,
              ease: EASE_EDITORIAL,
            }}
            className="ledger-card rounded-lg p-5"
          >
            <div className="micro-label mb-2">{kpi.label}</div>
            <div className="font-mono-num text-2xl font-medium text-ink truncate">
              {kpi.value}
            </div>
          </motion.div>
        ))}
      </div>

      {showChart && (
        <div className="ledger-card rounded-lg p-6">
          <div className="flex items-center justify-between mb-5">
            <span className="micro-label">{formatHeader(metricColName)}</span>
            <span className="font-mono-num text-xs text-muted">
              {result.row_count} records &middot; {result.execution_time_ms} ms
            </span>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {result.chart_type === 'line' ? (
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid
                    stroke="var(--brand-border)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--brand-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--brand-border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--brand-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(val: number) => [formatCellValue(val, metricColName), formatHeader(metricColName)]}
                    contentStyle={{
                      backgroundColor: 'var(--brand-surface)',
                      border: '1px solid var(--brand-border)',
                      borderRadius: '6px',
                      color: 'var(--brand-ink)',
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="var(--brand-accent)"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: 'var(--brand-accent)' }}
                    activeDot={{ r: 5, fill: 'var(--brand-clarify)' }}
                    isAnimationActive
                    animationDuration={550}
                    animationEasing="ease-out"
                  />
                </LineChart>
              ) : (
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid
                    stroke="var(--brand-border)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--brand-muted)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--brand-border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--brand-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--brand-accent-soft)' }}
                    formatter={(val: number) => [formatCellValue(val, metricColName), formatHeader(metricColName)]}
                    contentStyle={{
                      backgroundColor: 'var(--brand-surface)',
                      border: '1px solid var(--brand-border)',
                      borderRadius: '6px',
                      color: 'var(--brand-ink)',
                      fontSize: '12px',
                      fontFamily: 'var(--font-mono)',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill="var(--brand-accent)"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={64}
                    isAnimationActive
                    animationDuration={550}
                    animationEasing="ease-out"
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="ledger-card rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead
              className="border-b ledger-border"
              style={{ backgroundColor: 'var(--brand-canvas)' }}
            >
              <tr>
                {result.columns.map((col, idx) => (
                  <th
                    key={col}
                    className={`px-5 py-3 micro-label font-normal ${
                      idx === result.columns.length - 1 ? 'text-right' : ''
                    }`}
                  >
                    {formatHeader(col)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y ledger-border text-sm">
              {result.rows.map((row, rowIdx) => (
                <motion.tr
                  key={rowIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: Math.min(rowIdx * 0.03, 0.24),
                    ease: EASE_EDITORIAL,
                  }}
                  className="transition-colors"
                >
                  {row.map((cell, cellIdx) => {
                    const colName = result.columns[cellIdx] ?? '';
                    const isNumeric = typeof cell === 'number';
                    const isLast = cellIdx === row.length - 1;
                    return (
                      <td
                        key={cellIdx}
                        className={`px-5 py-3.5 ${
                          cellIdx === 0 ? 'font-medium text-ink' : 'text-muted'
                        } ${isNumeric ? 'font-mono-num' : ''} ${
                          isLast ? 'text-right text-ink' : ''
                        }`}
                      >
                        {formatCellValue(cell, colName)}
                      </td>
                    );
                  })}
                </motion.tr>
              ))}
              {result.rows.length === 0 && (
                <tr>
                  <td
                    colSpan={Math.max(result.columns.length, 1)}
                    className="px-5 py-8 text-center text-sm text-muted"
                  >
                    No rows matched this query for {result.tenant_name}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
