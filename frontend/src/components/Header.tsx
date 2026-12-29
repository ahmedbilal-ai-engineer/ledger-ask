import { useState } from 'react';
import { motion } from 'framer-motion';
import type { BrandTheme } from '../config/brand';
import { EASE } from '../config/motion';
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
  const [hoveredTab, setHoveredTab] = useState<ScreenId | null>(null);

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

        <nav
          className="hidden md:flex items-center gap-3"
          aria-label="Primary Navigation"
          onMouseLeave={() => setHoveredTab(null)}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                onMouseEnter={() => setHoveredTab(item.id)}
                className={`nav-tab rounded-md ${isActive ? 'active' : ''}`}
              >
                {hoveredTab === item.id && (
                  <motion.span
                    layoutId="hoverNavPill"
                    transition={{ duration: 0.2, ease: EASE }}
                    className="absolute inset-0 rounded-md -z-10"
                    style={{ backgroundColor: 'var(--brand-accent-soft)' }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="activeNavTab"
                    transition={{ duration: 0.26, ease: EASE }}
                    className="absolute left-2 right-2 -bottom-[15px] h-[2px]"
                    style={{ backgroundColor: 'var(--brand-accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE }}
            onClick={() => onNavigate('workspace')}
            className="btn-accent px-3.5 py-1.5 rounded-md text-xs font-medium"
          >
            Open Workspace
          </motion.button>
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
              className="relative px-3 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                color: isActive ? 'var(--brand-accent-ink)' : 'var(--brand-muted)',
              }}
            >
              {isActive && (
                <motion.span
                  layoutId="activeMobileNavTab"
                  transition={{ duration: 0.24, ease: EASE }}
                  className="absolute inset-0 rounded -z-10"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
