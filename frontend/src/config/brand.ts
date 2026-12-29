import type { PublicTenantRecord } from '../types/api';

export interface BrandTheme {
  slug: string;
  brandName: string;
  tagline: string;
  logoUrl: string | null;
  logoSvg: string | null;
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

export const DEFAULT_COMPANY_SLUG = 'ledgerask-demo';

const SLUG_ALIASES: Record<string, string> = {
  'ledgerask-demo': 'ledgerask-demo',
  'archival-ledger': 'ledgerask-demo',
  demo: 'ledgerask-demo',
  'northstar-analytics': 'northstar-analytics',
  'swiss-blueprint': 'northstar-analytics',
  northstar: 'northstar-analytics',
  'kestrel-capital': 'kestrel-capital',
  'espresso-brass': 'kestrel-capital',
  kestrel: 'kestrel-capital',
};

const FONT_STACKS: Record<string, string> = {
  'Instrument Serif': "'Instrument Serif', Georgia, serif",
  'Space Grotesk': "'Space Grotesk', -apple-system, sans-serif",
  Newsreader: "'Newsreader', Georgia, serif",
  'IBM Plex Sans': "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  'Plus Jakarta Sans': "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  'IBM Plex Mono': "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace",
  'JetBrains Mono': "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  'Fira Code': "'Fira Code', ui-monospace, SFMono-Regular, monospace",
};

const FONT_GOOGLE_SPECS: Record<string, string> = {
  'Instrument Serif': 'Instrument+Serif:ital@0;1',
  'Space Grotesk': 'Space+Grotesk:wght@400;500;600',
  Newsreader: 'Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400',
  'IBM Plex Sans': 'IBM+Plex+Sans:wght@400;500;600',
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600',
  'IBM Plex Mono': 'IBM+Plex+Mono:wght@400;500;600',
  'JetBrains Mono': 'JetBrains+Mono:wght@400;500;600',
  'Fira Code': 'Fira+Code:wght@400;500;600',
};

function buildGoogleFontsUrl(fonts: string[]): string {
  const uniqueSpecs = Array.from(
    new Set(fonts.map((f) => FONT_GOOGLE_SPECS[f]).filter(Boolean))
  );
  if (!uniqueSpecs.length) {
    return 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap';
  }
  return `https://fonts.googleapis.com/css2?${uniqueSpecs
    .map((spec) => `family=${spec}`)
    .join('&')}&display=swap`;
}

function toFontStack(rawFont: string | undefined, fallback: string): string {
  if (!rawFont) return fallback;
  return FONT_STACKS[rawFont] ?? rawFont;
}

export const INITIAL_FALLBACK_THEME: BrandTheme = {
  slug: DEFAULT_COMPANY_SLUG,
  brandName: 'LedgerAsk Demo',
  tagline: 'Specialty Goods & Archival Print Ledger',
  logoUrl: '/logo.png',
  logoSvg: null,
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
  fontDisplay: FONT_STACKS['Instrument Serif'],
  fontBody: FONT_STACKS['IBM Plex Sans'],
  fontMono: FONT_STACKS['IBM Plex Mono'],
  googleFontsUrl: buildGoogleFontsUrl(['Instrument Serif', 'IBM Plex Sans', 'IBM Plex Mono']),
};

export function resolveCompanySlugFromLocation(): string {
  if (typeof window === 'undefined') return DEFAULT_COMPANY_SLUG;

  // 1. Subdomain resolution (e.g. northstar.ledgerask.com, kestrel.ledgerask.com)
  const hostname = window.location.hostname.toLowerCase();
  if (
    hostname &&
    hostname !== 'localhost' &&
    !hostname.endsWith('.vercel.app') &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(hostname)
  ) {
    const parts = hostname.split('.');
    if (parts.length >= 3) {
      const sub = parts[0];
      if (sub !== 'www' && SLUG_ALIASES[sub]) {
        return SLUG_ALIASES[sub];
      }
    }
  }

  // 2. URL query parameter (?company=<slug>, or legacy ?theme=<slug>)
  const params = new URLSearchParams(window.location.search);
  const rawParam = (params.get('company') || params.get('theme') || '').trim().toLowerCase();
  if (rawParam) {
    return SLUG_ALIASES[rawParam] ?? rawParam;
  }

  return DEFAULT_COMPANY_SLUG;
}

export function buildThemeFromTenant(tenant: PublicTenantRecord): BrandTheme {
  const t = tenant.theme_json ?? {};
  const displayRaw = t.fontDisplay || 'Instrument Serif';
  const bodyRaw = t.fontBody || 'IBM Plex Sans';
  const monoRaw = t.fontMono || 'IBM Plex Mono';

  return {
    slug: tenant.slug,
    brandName: tenant.name || t.brandName || INITIAL_FALLBACK_THEME.brandName,
    tagline:
      tenant.tagline || t.tagline || 'PostgreSQL Analytics · Human-in-the-Loop',
    logoUrl: tenant.logo_url ?? null,
    logoSvg: tenant.logo_svg ?? null,
    canvas: t.canvas || INITIAL_FALLBACK_THEME.canvas,
    surface: t.surface || INITIAL_FALLBACK_THEME.surface,
    border: t.border || INITIAL_FALLBACK_THEME.border,
    ink: t.ink || INITIAL_FALLBACK_THEME.ink,
    muted: t.muted || INITIAL_FALLBACK_THEME.muted,
    accent: t.accent || INITIAL_FALLBACK_THEME.accent,
    accentInk: t.accentInk || INITIAL_FALLBACK_THEME.accentInk,
    accentSoft: t.accentSoft || INITIAL_FALLBACK_THEME.accentSoft,
    clarify: t.clarify || INITIAL_FALLBACK_THEME.clarify,
    clarifySoft: t.clarifySoft || INITIAL_FALLBACK_THEME.clarifySoft,
    sqlBg: t.sqlBg || INITIAL_FALLBACK_THEME.sqlBg,
    sqlInk: t.sqlInk || INITIAL_FALLBACK_THEME.sqlInk,
    sqlMuted: t.sqlMuted || INITIAL_FALLBACK_THEME.sqlMuted,
    sqlKw: t.sqlKw || INITIAL_FALLBACK_THEME.sqlKw,
    sqlStr: t.sqlStr || INITIAL_FALLBACK_THEME.sqlStr,
    fontDisplay: toFontStack(displayRaw, INITIAL_FALLBACK_THEME.fontDisplay),
    fontBody: toFontStack(bodyRaw, INITIAL_FALLBACK_THEME.fontBody),
    fontMono: toFontStack(monoRaw, INITIAL_FALLBACK_THEME.fontMono),
    googleFontsUrl: buildGoogleFontsUrl([displayRaw, bodyRaw, monoRaw]),
  };
}

function ensureGoogleFontsLoaded(theme: BrandTheme): void {
  const linkId = `brand-font-${theme.slug}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = theme.googleFontsUrl;
  document.head.appendChild(link);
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
