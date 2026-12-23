import { HVAC_FIELD_TECH_CANONICAL, HVAC_WISESPEC_CANONICAL } from './routes';

export type RedirectRule = {
  source: string;
  destination: string;
  permanent: boolean;
};

/**
 * Next.js `redirects()` entries for HVAC canonical URLs.
 * Nginx on production should mirror these before traffic hits the website.
 */
export function hvacPlatformNextRedirects(): RedirectRule[] {
  return [
    {
      source: '/hvac/wisespec',
      destination: HVAC_WISESPEC_CANONICAL,
      permanent: true,
    },
    {
      source: '/hvac/wisespec/:path*',
      destination: '/hvac/:path*',
      permanent: true,
    },
    {
      source: '/wisespec',
      destination: HVAC_WISESPEC_CANONICAL,
      permanent: true,
    },
    {
      source: '/wisespec/:path*',
      destination: '/hvac/:path*',
      permanent: true,
    },
    {
      source: '/wisespec-stage',
      destination: HVAC_WISESPEC_CANONICAL,
      permanent: false,
    },
    {
      source: '/wisespec-stage/:path*',
      destination: '/hvac/:path*',
      permanent: false,
    },
    {
      source: '/wise-hvac-demo/field-tech',
      destination: HVAC_FIELD_TECH_CANONICAL,
      permanent: true,
    },
    {
      source: '/wise-hvac-demo/field-tech/:path*',
      destination: `${HVAC_FIELD_TECH_CANONICAL}/:path*`,
      permanent: true,
    },
  ];
}

export { HVAC_FIELD_TECH_CANONICAL, HVAC_WISESPEC_CANONICAL };