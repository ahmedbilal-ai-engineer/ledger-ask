import type { BrandTheme } from '../config/brand';
import type { ScreenId } from '../types/api';

interface HeaderProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  theme: BrandTheme;
}

const NAV_ITEMS: { id: ScreenId; label: string; mobileLabel: string }[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Overview' },
  { id: 'workspace', label: 'Workspace', mobileLabel: 'Workspace' },
  { id: 'schema', label: 'Schema', mobileLabel: 'Schema' },
  { id: 'whitelabel', label: 'White-Label', mobileLabel: 'White-Label' },
];

export function Header({ activeScreen, onNavigate, theme }: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b ledger-border"
      style={{ backgroundColor: 'var(--brand-canvas)' }}
    >
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="flex items-center gap-3 text-left focus:outline-none"
        >
          <img
            src="/logo.png"
            alt="LedgerAsk logo"
            className="h-8 w-8 object-contain shrink-0"
          />
          <span className="font-display text-2xl tracking-tight text-ink leading-none">
            {theme.brandName}
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`nav-tab ${activeScreen === item.id ? 'active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('whitelabel')}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-md border ledger-border text-xs font-mono-num text-muted hover:text-ink transition-colors"
            style={{ backgroundColor: 'var(--brand-surface)' }}
          >
            <span
              className="status-dot"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            />
            <span>{theme.label}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('workspace')}
            className="btn-accent px-3.5 py-1.5 rounded-md text-xs font-medium"
          >
            Open Workspace
          </button>
        </div>
      </div>

      <div className="md:hidden border-t ledger-border px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="px-3 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--brand-accent)' : 'transparent',
                color: isActive ? 'var(--brand-accent-ink)' : 'var(--brand-muted)',
              }}
            >
              {item.mobileLabel}
            </button>
          );
        })}
      </div>
    </header>
  );
}
