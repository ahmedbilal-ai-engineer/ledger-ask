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
import { EASE, useCountUp } from '../config/motion';
import type { AskReadyResponse } from '../types/api';

interface ResultsViewProps {
  result: AskReadyResponse;
  onOpenSql: () => void;
  onExportCsv: () => void;
}

interface KpiDescriptor {
  label: string;
  textValue?: string;
  numericValue?: number;
  isCurrency?: boolean;
  suffix?: string;
}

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

function formatNumeric(value: number, isCurrency: boolean): string {
  if (isCurrency) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(value);
  }
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
}

function formatCellValue(value: string | number | boolean | null, colName: string): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number') {
    return formatNumeric(value, isCurrencyColumn(colName));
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

  for (let i = firstRow.length - 1; i >= 0; i -= 1) {
    if (typeof firstRow[i] === 'number' && i !== labelIdx) {
      valueIdx = i;
      break;
    }
  }

  if (valueIdx === -1) return null;
  return { labelIdx, valueIdx };
}

function deriveKpis(result: AskReadyResponse): KpiDescriptor[] {
  if (result.rows.length === 0) {
    return [
      { label: 'Records Returned', numericValue: 0, isCurrency: false },
      { label: 'Execution Time', numericValue: result.execution_time_ms, isCurrency: false, suffix: ' ms' },
      { label: 'Tenant Scope', textValue: result.tenant_name },
    ];
  }

  const chartCols = detectChartColumns(result);
  if (!chartCols) {
    const firstCol = result.columns[0] ?? 'Result';
    const firstVal = result.rows[0]?.[0] ?? null;
    return [
      typeof firstVal === 'number'
        ? {
            label: formatHeader(firstCol),
            numericValue: firstVal,
            isCurrency: isCurrencyColumn(firstCol),
          }
        : {
            label: formatHeader(firstCol),
            textValue: formatCellValue(firstVal, firstCol),
          },
      { label: 'Rows Returned', numericValue: result.row_count, isCurrency: false },
      { label: 'Execution Time', numericValue: result.execution_time_ms, isCurrency: false, suffix: ' ms' },
    ];
  }

  const { labelIdx, valueIdx } = chartCols;
  const metricCol = result.columns[valueIdx];
  const labelCol = result.columns[labelIdx];
  const isCurr = isCurrencyColumn(metricCol);
  const values = result.rows.map((r) => Number(r[valueIdx] ?? 0));
  const total = values.reduce((acc, v) => acc + v, 0);
  const topRow = result.rows[0];
  const topNum = Number(topRow[valueIdx] ?? 0);

  return [
    {
      label: `Top ${formatHeader(labelCol)}`,
      textValue: String(topRow[labelIdx] ?? '—'),
    },
    {
      label: `Top ${formatHeader(metricCol)}`,
      numericValue: topNum,
      isCurrency: isCurr,
    },
    {
      label: `Total (${result.row_count} rows)`,
      numericValue: total,
      isCurrency: isCurr,
    },
  ];
}

function KpiCard({ kpi, index }: { kpi: KpiDescriptor; index: number }) {
  const animatedVal = useCountUp(kpi.numericValue ?? null, 700);
  const formatted =
    animatedVal !== null
      ? `${formatNumeric(animatedVal, Boolean(kpi.isCurrency))}${kpi.suffix ?? ''}`
      : kpi.textValue ?? '—';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{
        duration: 0.28,
        delay: index * 0.05,
        ease: EASE,
      }}
      className="ledger-card rounded-lg p-5"
    >
      <div className="micro-label mb-2">{kpi.label}</div>
      <div className="font-mono-num text-2xl font-medium text-ink truncate">
        {formatted}
      </div>
    </motion.div>
  );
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
  const maxChartVal = chartData.length
    ? Math.max(...chartData.map((d) => d.value), 1)
    : 1;

  return (
    <motion.div
      key={`${result.tenant_slug}-${result.title}-${result.sql_query}`}
      initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.28, ease: EASE }}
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
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14, ease: EASE }}
            onClick={onExportCsv}
            className="px-3.5 py-2 rounded-md border ledger-border text-xs font-medium text-ink inline-flex items-center gap-1.5 hover:border-accent transition-colors"
            style={{ backgroundColor: 'var(--brand-surface)' }}
          >
            <Download size={13} strokeWidth={1.5} />
            <span>Export CSV</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.14, ease: EASE }}
            onClick={onOpenSql}
            className="px-3.5 py-2 rounded-md text-xs font-mono-num inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            style={{
              backgroundColor: 'var(--brand-sql-bg)',
              color: 'var(--brand-sql-ink)',
            }}
          >
            <span>Show SQL</span>
            <ChevronRight size={13} strokeWidth={1.5} />
          </motion.button>
        </div>
      </div>

      {/* Step 1: Counting KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpis.map((kpi, idx) => (
          <KpiCard key={`${kpi.label}-${idx}`} kpi={kpi} index={idx} />
        ))}
      </div>

      {/* Step 2 & 3: Recharts Visualization + Smooth Breakdown Bars */}
      {showChart && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12, ease: EASE }}
          className="ledger-card rounded-lg p-6 space-y-6"
        >
          <div className="flex items-center justify-between">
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
                    formatter={(val: number) => [
                      formatCellValue(val, metricColName),
                      formatHeader(metricColName),
                    ]}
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
                    animationDuration={650}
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
                    formatter={(val: number) => [
                      formatCellValue(val, metricColName),
                      formatHeader(metricColName),
                    ]}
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
                    animationDuration={650}
                    animationEasing="ease-out"
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {result.chart_type !== 'line' && chartData.length > 0 && (
            <div className="pt-4 border-t ledger-border space-y-2.5">
              {chartData.slice(0, 5).map((item, idx) => {
                const ratio = Math.max(0.04, Math.min(1, item.value / maxChartVal));
                return (
                  <div key={`${item.name}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink font-medium truncate pr-3">{item.name}</span>
                      <span className="font-mono-num text-muted shrink-0">
                        {formatCellValue(item.value, metricColName)}
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--brand-accent-soft)' }}
                    >
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: ratio }}
                        transition={{
                          duration: 0.55,
                          delay: 0.14 + idx * 0.04,
                          ease: EASE,
                        }}
                        className="h-full w-full origin-left rounded-full"
                        style={{ backgroundColor: 'var(--brand-accent)' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* Step 4: Staggered Data Table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.18, ease: EASE }}
        className="ledger-card rounded-lg overflow-hidden"
      >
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
                    duration: 0.26,
                    delay: 0.2 + Math.min(rowIdx * 0.03, 0.3),
                    ease: EASE,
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
      </motion.div>
    </motion.div>
  );
}
