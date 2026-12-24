'use client';

import type { AnchorHTMLAttributes, CSSProperties } from 'react';
import Link from 'next/link';
import type { HvacPlatformNavProps } from './navTypes';
import { HvacPlatformNavPresentation } from './HvacPlatformNavPresentation';
import { buildHvacPlatformNav } from './routes';

export type { HvacPlatformNavProps } from './navTypes';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

function useDocumentNavigation(href: string): boolean {
  if (!basePath) {
    return false;
  }
  return href.startsWith('/') && !href.startsWith(basePath);
}

function NavLink(props: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { href, style, children, ...rest } = props;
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
    <HvacPlatformNavPresentation
      items={items}
      activeId={activeId}
      variant={variant}
      className={className}
      renderLink={(p) => <NavLink {...p} />}
    />
  );
}