import { BRAND_THEME_LIST, type BrandTheme } from '../config/brand';

interface WhiteLabelPageProps {
  activeTheme: BrandTheme;
  onSelectTheme: (slug: string) => void;
}

export function WhiteLabelPage({ activeTheme, onSelectTheme }: WhiteLabelPageProps) {
  const tokenSwatches: [string, string][] = [
    ['Canvas', activeTheme.canvas],
    ['Surface', activeTheme.surface],
    ['Primary Accent', activeTheme.accent],
    ['Clarify Accent', activeTheme.clarify],
    ['Primary Ink', activeTheme.ink],
    ['SQL Background', activeTheme.sqlBg],
  ];

  return (
    <section>
      <div className="mb-8">
        <div className="micro-label mb-1">Multi-Tenant Architecture</div>
        <h2 className="font-display text-3xl sm:text-4xl text-ink">
          White-Label &amp; Design System
        </h2>
        <p className="text-sm text-muted mt-1 max-w-2xl">
          One codebase, one PostgreSQL database, multiple client brands. Switch presets below to
          update every CSS variable, font family, and active RLS tenant in real time.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        {BRAND_THEME_LIST.map((preset, idx) => {
          const isSelected = preset.slug === activeTheme.slug;
          return (
            <button
              key={preset.slug}
              type="button"
              onClick={() => onSelectTheme(preset.slug)}
              className="ledger-card rounded-lg p-5 text-left transition-all"
              style={{
                borderColor: isSelected ? 'var(--brand-accent)' : 'var(--brand-border)',
                borderWidth: isSelected ? '2px' : '1px',
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="micro-label">Preset 0{idx + 1}</span>
                <div className="flex gap-1.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full border ledger-border"
                    style={{ backgroundColor: preset.canvas }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: preset.accent }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full"
                    style={{ backgroundColor: preset.clarify }}
                  />
                </div>
              </div>
              <div
                className="text-2xl text-ink mb-1"
                style={{ fontFamily: preset.fontDisplay }}
              >
                {preset.label}
              </div>
              <p className="text-xs text-muted leading-relaxed">{preset.description}</p>
            </button>
          );
        })}
      </div>

      <div className="mb-10">
        <div className="micro-label mb-4">
          Single Deployment &middot; 3 Isolated Tenants (PostgreSQL RLS)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {BRAND_THEME_LIST.map((tenant) => {
            const isSelected = tenant.slug === activeTheme.slug;
            return (
              <button
                key={tenant.tenantId}
                type="button"
                onClick={() => onSelectTheme(tenant.slug)}
                className="ledger-card rounded-lg p-5 text-left transition-all"
                style={{
                  borderColor: isSelected ? 'var(--brand-accent)' : 'var(--brand-border)',
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono-num text-[11px] text-muted">{tenant.domain}</span>
                  <span
                    className="status-dot"
                    style={{ backgroundColor: tenant.accent }}
                  />
                </div>
                <div className="text-lg font-medium text-ink mb-1">{tenant.brandName}</div>
                <div className="text-xs text-muted mb-3">Theme: {tenant.label}</div>
                <div className="pt-3 border-t ledger-border font-mono-num text-[11px] text-muted truncate">
                  tenant_id: {tenant.tenantId.slice(0, 8)}...{tenant.tenantId.slice(-4)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ledger-card rounded-lg p-6">
          <div className="micro-label mb-4">Active Color Tokens</div>
          <div className="grid grid-cols-2 gap-3">
            {tokenSwatches.map(([name, value]) => (
              <div
                key={name}
                className="flex items-center gap-3 p-2.5 rounded border ledger-border"
              >
                <span
                  className="w-8 h-8 rounded shrink-0 border ledger-border"
                  style={{ backgroundColor: value }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-ink truncate">{name}</div>
                  <div className="font-mono-num text-[11px] text-muted">{value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="ledger-card rounded-lg p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="micro-label mb-4">Active Typography Specimens</div>
            <div className="space-y-4">
              <div>
                <div className="micro-label mb-1">Display Heading</div>
                <div className="font-display text-3xl text-ink">
                  Clarified before queried.
                </div>
              </div>
              <div className="pt-3 border-t ledger-border">
                <div className="micro-label mb-1">UI &amp; Body Copy</div>
                <div className="font-body text-sm text-ink">
                  Clean, engineered sans-serif for tables, metadata, and structured disambiguation
                  cards.
                </div>
              </div>
              <div className="pt-3 border-t ledger-border">
                <div className="micro-label mb-1">SQL &amp; Tabular Numbers</div>
                <div className="font-mono-num text-sm text-ink">
                  SELECT total_amount FROM orders &mdash; $148,920.50
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
