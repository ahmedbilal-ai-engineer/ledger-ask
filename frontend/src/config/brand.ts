export interface BrandTheme {
  slug: string;
  tenantId: string;
  label: string;
  brandName: string;
  domain: string;
  description: string;
  canvas: string;
  surface: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  clarify: string;
  clarifySoft: string;
  sqlBg: string;
  sqlInk: string;
  sqlMuted: string;
  sqlKw: string;
  sqlStr: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  googleFontsUrl: string;
}

export const BRAND_THEMES: Record<string, BrandTheme> = {
  'archival-ledger': {
    slug: 'archival-ledger',
    tenantId: '8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402',
    label: 'Archival Ledger',
    brandName: 'LedgerAsk Demo',
    domain: 'demo.ledgerask.com',
    description:
      'Warm paper, deep forest green, terracotta. Instrument Serif, IBM Plex Sans & IBM Plex Mono.',
    canvas: '#F7F5F0',
    surface: '#FFFFFF',
    border: '#E5E0D8',
    ink: '#1C1917',
    muted: '#6B655D',
    accent: '#1F4E46',
    accentInk: '#FFFFFF',
    accentSoft: 'rgba(31, 78, 70, 0.08)',
    clarify: '#C2593F',
    clarifySoft: 'rgba(194, 89, 63, 0.08)',
    sqlBg: '#181C1A',
    sqlInk: '#E6EBE8',
    sqlMuted: '#8B9A93',
    sqlKw: '#8CC5B6',
    sqlStr: '#E3A387',
    fontDisplay: "'Instrument Serif', Georgia, serif",
    fontBody: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    fontMono: "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap',
  },
  'swiss-blueprint': {
    slug: 'swiss-blueprint',
    tenantId: '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18',
    label: 'Swiss Blueprint',
    brandName: 'Northstar Analytics',
    domain: 'northstar.ledgerask.com',
    description:
      'Cool mist gray, cobalt blue, industrial amber. Space Grotesk, Plus Jakarta Sans & JetBrains Mono.',
    canvas: '#F3F5F7',
    surface: '#FFFFFF',
    border: '#D5DCE2',
    ink: '#111820',
    muted: '#5A6675',
    accent: '#1B4D89',
    accentInk: '#FFFFFF',
    accentSoft: 'rgba(27, 77, 137, 0.08)',
    clarify: '#D97706',
    clarifySoft: 'rgba(217, 119, 6, 0.09)',
    sqlBg: '#0F172A',
    sqlInk: '#E2E8F0',
    sqlMuted: '#94A3B8',
    sqlKw: '#7DD3FC',
    sqlStr: '#FBBF24',
    fontDisplay: "'Space Grotesk', -apple-system, sans-serif",
    fontBody: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    fontMono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600&family=Space+Grotesk:wght@400;500;600&display=swap',
  },
  'espresso-brass': {
    slug: 'espresso-brass',
    tenantId: 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54',
    label: 'Espresso & Brass',
    brandName: 'Kestrel Capital',
    domain: 'kestrel.ledgerask.com',
    description:
      'Matte espresso dark mode, brushed brass, muted sage. Newsreader, IBM Plex Sans & Fira Code.',
    canvas: '#141210',
    surface: '#1E1B18',
    border: '#302B26',
    ink: '#F2ECE4',
    muted: '#9E9488',
    accent: '#C89D66',
    accentInk: '#141210',
    accentSoft: 'rgba(200, 157, 102, 0.14)',
    clarify: '#7B9E89',
    clarifySoft: 'rgba(123, 158, 137, 0.14)',
    sqlBg: '#0E0D0B',
    sqlInk: '#F2ECE4',
    sqlMuted: '#9E9488',
    sqlKw: '#C89D66',
    sqlStr: '#7B9E89',
    fontDisplay: "'Newsreader', Georgia, serif",
    fontBody: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    fontMono: "'Fira Code', ui-monospace, SFMono-Regular, monospace",
    googleFontsUrl:
      'https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap',
  },
};

export const BRAND_THEME_LIST: BrandTheme[] = Object.values(BRAND_THEMES);

export const DEFAULT_THEME_SLUG = 'archival-ledger';

function ensureGoogleFontsLoaded(theme: BrandTheme): void {
  const linkId = `ledgerask-font-${theme.slug}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = theme.googleFontsUrl;
  document.head.appendChild(link);
}

export function resolveInitialThemeSlug(): string {
  if (typeof window === 'undefined') return DEFAULT_THEME_SLUG;
  const params = new URLSearchParams(window.location.search);
  const queryTheme = params.get('theme');
  if (queryTheme && BRAND_THEMES[queryTheme]) {
    return queryTheme;
  }
  return DEFAULT_THEME_SLUG;
}

export function applyBrandTheme(theme: BrandTheme): void {
  if (typeof document === 'undefined') return;

  ensureGoogleFontsLoaded(theme);

  const root = document.documentElement;
  root.style.setProperty('--brand-canvas', theme.canvas);
  root.style.setProperty('--brand-surface', theme.surface);
  root.style.setProperty('--brand-border', theme.border);
  root.style.setProperty('--brand-ink', theme.ink);
  root.style.setProperty('--brand-muted', theme.muted);
  root.style.setProperty('--brand-accent', theme.accent);
  root.style.setProperty('--brand-accent-ink', theme.accentInk);
  root.style.setProperty('--brand-accent-soft', theme.accentSoft);
  root.style.setProperty('--brand-clarify', theme.clarify);
  root.style.setProperty('--brand-clarify-soft', theme.clarifySoft);
  root.style.setProperty('--brand-sql-bg', theme.sqlBg);
  root.style.setProperty('--brand-sql-ink', theme.sqlInk);
  root.style.setProperty('--brand-sql-muted', theme.sqlMuted);
  root.style.setProperty('--brand-sql-kw', theme.sqlKw);
  root.style.setProperty('--brand-sql-str', theme.sqlStr);
  root.style.setProperty('--font-display', theme.fontDisplay);
  root.style.setProperty('--font-body', theme.fontBody);
  root.style.setProperty('--font-mono', theme.fontMono);

  document.title = `${theme.brandName} — Clarified before queried`;
}
