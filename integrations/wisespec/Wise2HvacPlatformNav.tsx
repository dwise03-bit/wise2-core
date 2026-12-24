import { Fragment, useEffect, useRef, useState, type AnchorHTMLAttributes, type CSSProperties } from 'react';
import {
  buildHvacPlatformNav,
  type HvacNavItem,
  type HvacPlatformNavId,
} from '../lib/hvacPlatformNavData';

/** WiseSpec mount — keep layout in sync with packages/hvac-platform/src/HvacPlatformNavPresentation.tsx */
export type Wise2HvacPlatformNavProps = {
  activeId?: HvacPlatformNavId | null;
};

const wrap: CSSProperties = {
  position: 'relative',
  zIndex: 80,
  flexShrink: 0,
  borderBottom: '1px solid rgba(0, 217, 255, 0.25)',
  background: 'rgba(5, 6, 7, 0.95)',
  color: '#fff',
  backdropFilter: 'blur(12px)',
};

const inner: CSSProperties = {
  margin: '0 auto',
  maxWidth: '80rem',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  padding: '8px 12px',
  width: '100%',
  boxSizing: 'border-box',
};

const topRow: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
  width: '100%',
  minWidth: 0,
};

const brand: CSSProperties = {
  color: '#8edbff',
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.22em',
  textTransform: 'uppercase',
  textDecoration: 'none',
  flexShrink: 0,
};

const simLine: CSSProperties = {
  fontSize: '10px',
  fontWeight: 500,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: '#94a3b8',
  lineHeight: 1.4,
  width: '100%',
  margin: 0,
};

const focusRing = '2px solid #00d9ff';

const menuToggle: CSSProperties = {
  flexShrink: 0,
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.15)',
  background: 'rgba(255,255,255,0.06)',
  minHeight: 44,
  minWidth: 44,
  padding: '8px 14px',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: '#f4f7fa',
  cursor: 'pointer',
};

const navScroll: CSSProperties = {
  display: 'flex',
  flexWrap: 'nowrap',
  gap: '6px',
  width: '100%',
  maxWidth: '100%',
  overflowX: 'auto',
  WebkitOverflowScrolling: 'touch',
  scrollbarWidth: 'thin',
  paddingBottom: '2px',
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
    whiteSpace: 'nowrap',
  };
}

function PlatformLink(props: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { href, style, children, ...rest } = props;
  return (
    <a href={href} style={style} {...rest}>
      {children}
    </a>
  );
}

function NavList({
  items,
  activeId,
  collapsed,
}: {
  items: HvacNavItem[];
  activeId?: HvacPlatformNavId | null;
  collapsed: boolean;
}) {
  return (
    <nav
      style={{
        ...navScroll,
        ...(collapsed
          ? { flexDirection: 'column', flexWrap: 'wrap', overflowX: 'hidden' as const }
          : {}),
      }}
      aria-label="HVAC platform sections"
      data-hvac-nav-scroll={collapsed ? undefined : 'true'}
    >
      {items.map((item) => {
        const active = activeId === item.id;
        const unavailable = Boolean(item.unavailableReason) && !active;
        const style = linkStyle(active, unavailable);

        if (unavailable) {
          return (
            <span
              key={item.id}
              title={item.unavailableReason}
              style={{ ...style, width: collapsed ? '100%' : undefined }}
              aria-disabled="true"
              tabIndex={0}
            >
              {item.label}
            </span>
          );
        }
        return (
          <Fragment key={item.id}>
            <PlatformLink
              href={item.href}
              style={collapsed ? { ...style, width: '100%' } : style}
              aria-current={active ? 'page' : undefined}
              title={item.description}
            >
              {item.label}
            </PlatformLink>
          </Fragment>
        );
      })}
    </nav>
  );
}

export function Wise2HvacPlatformNav({ activeId = 'wisespec' }: Wise2HvacPlatformNavProps) {
  const items = buildHvacPlatformNav();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuToggleRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (mobilePanelRef.current?.contains(target) || menuToggleRef.current?.contains(target)) {
        return;
      }
      setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [mobileOpen]);

  return (
    <header
      style={wrap}
      aria-label="WISE² HVAC platform"
      data-hvac-platform-nav
      onKeyDown={(event) => {
        if (event.key === 'Escape' && mobileOpen) {
          event.preventDefault();
          setMobileOpen(false);
          menuToggleRef.current?.focus();
        }
      }}
    >
      <style>{`
        @media (min-width: 768px) {
          [data-hvac-nav-menu-toggle] { display: none !important; }
          [data-hvac-nav-mobile-panel] { display: none !important; }
        }
        @media (max-width: 767px) {
          [data-hvac-nav-desktop] { display: none !important; }
        }
        [data-hvac-nav-scroll]::-webkit-scrollbar { height: 6px; }
        [data-hvac-platform-nav] a:focus,
        [data-hvac-platform-nav] a:focus-visible,
        [data-hvac-platform-nav] button:focus,
        [data-hvac-platform-nav] button:focus-visible,
        [data-hvac-platform-nav] span[tabindex]:focus,
        [data-hvac-platform-nav] span[tabindex]:focus-visible {
          outline: 2px solid #00d9ff !important;
          outline-offset: 2px;
          box-shadow: none !important;
        }
      `}</style>
      <div style={inner}>
        <div style={{ ...topRow, alignItems: 'flex-start' }}>
          <PlatformLink href="/hvac/" style={brand}>
            WISE² HVAC
          </PlatformLink>
          <button
            ref={menuToggleRef}
            type="button"
            data-hvac-nav-menu-toggle
            aria-expanded={mobileOpen}
            aria-controls="wisespec-hvac-platform-nav-mobile"
            onClick={() => setMobileOpen((open) => !open)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && mobileOpen) {
                event.preventDefault();
                setMobileOpen(false);
              }
            }}
            onFocus={(e) => {
              e.currentTarget.style.outline = focusRing;
              e.currentTarget.style.outlineOffset = '2px';
            }}
            onBlur={(e) => {
              e.currentTarget.style.outline = 'none';
            }}
            style={{ ...menuToggle, marginLeft: 'auto' }}
          >
            Menu
          </button>
        </div>
        {mobileOpen ? (
          <div
            ref={mobilePanelRef}
            id="wisespec-hvac-platform-nav-mobile"
            data-hvac-nav-mobile-panel
            style={{
              width: '100%',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(8,10,14,0.98)',
              padding: 8,
              boxSizing: 'border-box',
            }}
          >
            <NavList items={items} activeId={activeId} collapsed />
          </div>
        ) : null}
        <p style={simLine}>Simulated readings unless verified live telemetry</p>
        <div data-hvac-nav-desktop>
          <NavList items={items} activeId={activeId} collapsed={false} />
        </div>
      </div>
    </header>
  );
}