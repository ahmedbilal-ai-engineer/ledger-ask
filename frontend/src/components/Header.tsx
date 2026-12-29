import type { BrandTheme } from '../config/brand';
import type { ScreenId } from '../types/api';

interface HeaderProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  theme: BrandTheme;
}

const NAV_ITEMS: { id: ScreenId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'schema', label: 'Schema' },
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
          {theme.logoSvg ? (
            <span
              className="h-8 w-8 shrink-0 inline-flex items-center justify-center [&>svg]:h-8 [&>svg]:w-8"
              dangerouslySetInnerHTML={{ __html: theme.logoSvg }}
            />
          ) : (
            <img
              src={theme.logoUrl || '/logo.png'}
              alt={`${theme.brandName} logo`}
              className="h-8 w-8 object-contain shrink-0"
            />
          )}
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
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
