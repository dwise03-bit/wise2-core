'use client';

import type { AnchorHTMLAttributes, CSSProperties } from 'react';
import Link from 'next/link';
import type { HvacPlatformNavId } from './routes';
import { buildHvacPlatformNav } from './routes';

export type HvacPlatformNavProps = {
  activeId?: HvacPlatformNavId | null;
  /** 'full' for marketing pages; 'compact' for Field Tech / small landscape displays. */
  variant?: 'full' | 'compact';
  className?: string;
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const s = {
  wrap: {
    borderBottom: '1px solid rgba(0, 217, 255, 0.25)',
    background: 'rgba(5, 6, 7, 0.95)',
    color: '#fff',
    backdropFilter: 'blur(12px)',
  } as const,
  inner: {
    margin: '0 auto',
    maxWidth: '80rem',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
    padding: '8px 12px',
  },
  brandRow: {
    display: 'flex',
    minWidth: 0,
    flexDirection: 'column' as const,
    gap: '4px',
  },
  brand: {
    color: '#8edbff',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.22em',
    textTransform: 'uppercase' as const,
    textDecoration: 'none',
  },
  sim: {
    fontSize: '10px',
    fontWeight: 500,
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    color: '#94a3b8',
    lineHeight: 1.35,
  },
  nav: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '4px',
    maxWidth: '100%',
  },
};

function linkStyle(active: boolean, unavailable: boolean): CSSProperties {
  return {
    flexShrink: 0,
    borderRadius: 6,
    border: `1px solid ${active ? '#8edbff' : 'rgba(255,255,255,0.1)'}`,
    background: active ? 'rgba(142,219,255,0.15)' : 'rgba(255,255,255,0.05)',
    padding: '10px 12px',
    minHeight: 44,
    display: 'inline-flex',
    alignItems: 'center',
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    textDecoration: 'none',
    color: unavailable ? '#94a3b8' : active ? '#fff' : '#d4dae2',
    cursor: unavailable ? 'not-allowed' : 'pointer',
    opacity: unavailable ? 0.8 : 1,
    boxSizing: 'border-box',
  };
}

function useDocumentNavigation(href: string): boolean {
  if (!basePath) {
    return false;
  }
  return href.startsWith('/') && !href.startsWith(basePath);
}

function NavAnchor({
  href,
  style,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; style: CSSProperties }) {
  if (useDocumentNavigation(href)) {
    return (
      <a href={href} style={style} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} style={style} {...rest}>
      {children}
    </Link>
  );
}

export function HvacPlatformNav({ activeId, variant = 'full', className = '' }: HvacPlatformNavProps) {
  const items = buildHvacPlatformNav();

  return (
    <header style={s.wrap} className={className} aria-label="WISE² HVAC platform">
      <div style={s.inner}>
        <div style={s.brandRow}>
          <NavAnchor href="/hvac/" style={s.brand}>
            WISE² HVAC
          </NavAnchor>
          <span style={s.sim}>
            {variant === 'full'
              ? 'Simulated readings unless verified live telemetry'
              : 'Simulation'}
          </span>
        </div>
        <nav style={s.nav} aria-label="HVAC platform sections">
          {items.map((item) => {
            const active = activeId === item.id;
            const unavailable = Boolean(item.unavailableReason) && !active;
            const style = linkStyle(active, unavailable);

            if (unavailable) {
              return (
                <span key={item.id} title={item.unavailableReason} style={style} aria-disabled="true">
                  {item.label}
                </span>
              );
            }
            return (
              <NavAnchor
                key={item.id}
                href={item.href}
                style={style}
                aria-current={active ? 'page' : undefined}
                title={item.description}
              >
                {item.label}
              </NavAnchor>
            );
          })}
        </nav>
      </div>
    </header>
  );
}