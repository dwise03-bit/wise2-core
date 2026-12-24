export type HvacPlatformNavId =
  | 'wisespec'
  | 'field-tech'
  | 'overview'
  | 'contractor-os'
  | 'case-study'
  | 'command'
  | 'downloads';

/** WISE² Contractor OS marketing page (multi-trade; office workflow story). */
export const HVAC_CONTRACTOR_OS_PATH = '/contractor';

export type HvacNavItem = {
  id: HvacPlatformNavId;
  label: string;
  href: string;
  description: string;
  /** When set, the item is shown but not promoted as a live destination. */
  unavailableReason?: string;
};

/** Canonical WiseSpec entry (front door). Trailing slash matches static asset base. */
export const HVAC_WISESPEC_CANONICAL = '/hvac/';

/** Marketing / Revenue OS overview (Next.js website). */
export const HVAC_OVERVIEW_PATH = '/hvac/overview';

/** Canonical Field Tech web shell (proxied to wise-hvac-demo when live). */
export const HVAC_FIELD_TECH_CANONICAL = '/hvac/field-tech';

/** Legacy WiseSpec paths that must keep working (redirect to canonical). */
export const HVAC_WISESPEC_LEGACY_PREFIXES = [
  '/hvac/wisespec',
  '/wisespec',
  '/wisespec-stage',
] as const;

export const HVAC_FIELD_TECH_LEGACY_PREFIX = '/wise-hvac-demo';

/**
 * Whether the Field Tech web app is reachable at {@link HVAC_FIELD_TECH_CANONICAL}.
 * Set `NEXT_PUBLIC_HVAC_FIELD_TECH_LIVE=true` on the website after nginx proxies the route.
 */
export function isFieldTechWebLive(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.NEXT_PUBLIC_HVAC_FIELD_TECH_LIVE === 'true') {
    return true;
  }
  // Running the Field Tech Next app locally (port 3024 / wise-hvac-demo basePath).
  return env.NEXT_PUBLIC_BASE_PATH === '/wise-hvac-demo';
}

export function resolveFieldTechHref(
  env: Record<string, string | undefined> = process.env,
): string {
  const base = env.NEXT_PUBLIC_BASE_PATH;
  if (base === '/wise-hvac-demo') {
    return `${base}/field-tech`;
  }
  return HVAC_FIELD_TECH_CANONICAL;
}

export function buildHvacPlatformNav(
  env: Record<string, string | undefined> = process.env,
): HvacNavItem[] {
  const fieldTechLive = isFieldTechWebLive(env);
  const fieldTechHref = resolveFieldTechHref(env);

  return [
    {
      id: 'wisespec',
      label: 'WiseSpec 3D',
      href: HVAC_WISESPEC_CANONICAL,
      description: 'Spatial equipment workbench (simulated readings unless authenticated telemetry is connected).',
    },
    {
      id: 'field-tech',
      label: 'Field Tech',
      href: fieldTechHref,
      description: 'Technician diagnostics and job workflow.',
      ...(fieldTechLive
        ? {}
        : {
            unavailableReason:
              'Web preview is not hosted on this URL yet. Open Platform overview for status, or install the Android app from Downloads.',
          }),
    },
    {
      id: 'overview',
      label: 'Platform overview',
      href: HVAC_OVERVIEW_PATH,
      description: 'WISE² HVAC solutions and Revenue OS story.',
    },
    {
      id: 'contractor-os',
      label: 'Contractor OS',
      href: HVAC_CONTRACTOR_OS_PATH,
      description: 'Business side: leads, estimates, scheduling, and invoices (WISE² Contractor OS).',
    },
    {
      id: 'case-study',
      label: 'Case study',
      href: '/case-studies/hvac',
      description: 'Field diagnostics case study.',
    },
    {
      id: 'command',
      label: 'Command demo',
      href: '/fieldtech-command',
      description: 'Dispatch mockup with simulated metrics (not live operations data).',
    },
    {
      id: 'downloads',
      label: 'Downloads',
      href: '/fieldtech',
      description: 'WISE² Field Tech Android install portal.',
    },
  ];
}

export function navItemForPath(pathname: string): HvacPlatformNavId | null {
  const normalized = pathname.replace(/\/$/, '') || '/';
  if (normalized === '/hvac' || normalized.startsWith('/hvac/wisespec') || normalized.startsWith('/wisespec')) {
    return 'wisespec';
  }
  if (normalized === HVAC_FIELD_TECH_CANONICAL || normalized.startsWith(HVAC_FIELD_TECH_LEGACY_PREFIX)) {
    return 'field-tech';
  }
  if (normalized === HVAC_OVERVIEW_PATH) {
    return 'overview';
  }
  if (normalized === HVAC_CONTRACTOR_OS_PATH) {
    return 'contractor-os';
  }
  if (normalized === '/case-studies/hvac') {
    return 'case-study';
  }
  if (normalized === '/fieldtech-command') {
    return 'command';
  }
  if (normalized === '/fieldtech' || normalized.startsWith('/downloads/fieldtech')) {
    return 'downloads';
  }
  return null;
}