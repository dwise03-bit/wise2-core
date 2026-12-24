/**
 * Nav targets for WiseSpec (Vite). Keep item list aligned with packages/hvac-platform/src/routes.ts
 */

export type HvacPlatformNavId =
  | 'wisespec'
  | 'field-tech'
  | 'overview'
  | 'contractor-os'
  | 'case-study'
  | 'command'
  | 'downloads';

export type HvacNavItem = {
  id: HvacPlatformNavId;
  label: string;
  href: string;
  description: string;
  unavailableReason?: string;
};

export const HVAC_WISESPEC_CANONICAL = '/hvac/';
export const HVAC_FIELD_TECH_CANONICAL = '/hvac/field-tech';

export function isFieldTechWebLive(): boolean {
  return import.meta.env.VITE_HVAC_FIELD_TECH_LIVE === 'true';
}

export function buildHvacPlatformNav(): HvacNavItem[] {
  const fieldTechLive = isFieldTechWebLive();

  return [
    {
      id: 'wisespec',
      label: 'WiseSpec 3D',
      href: HVAC_WISESPEC_CANONICAL,
      description: 'Spatial equipment workbench (simulated readings).',
    },
    {
      id: 'field-tech',
      label: 'Field Tech',
      href: HVAC_FIELD_TECH_CANONICAL,
      description: 'Technician diagnostics and job workflow.',
      ...(fieldTechLive
        ? {}
        : {
            unavailableReason:
              'Web preview is not hosted on this URL yet. See Platform overview or Downloads for the Android app.',
          }),
    },
    {
      id: 'overview',
      label: 'Platform overview',
      href: '/hvac/overview',
      description: 'WISE² HVAC solutions and Revenue OS story.',
    },
    {
      id: 'contractor-os',
      label: 'Contractor OS',
      href: '/contractor',
      description: 'Business side: leads, estimates, scheduling, and invoices.',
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
      description: 'Dispatch mockup with simulated metrics.',
    },
    {
      id: 'downloads',
      label: 'Downloads',
      href: '/fieldtech',
      description: 'WISE² Field Tech Android install portal.',
    },
  ];
}
