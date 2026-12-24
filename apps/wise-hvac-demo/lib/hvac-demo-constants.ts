/** Must match packages/db/prisma/hvac-demo-constants.ts (demo seed only). */
export const HVAC_DEMO_OWNER_USER_ID = 'hvac-suite-demo-owner';
export const HVAC_DEMO_TECH_USER_ID = 'hvac-suite-demo-tech';

export const HVAC_DEMO_PERSONAS = {
  owner: HVAC_DEMO_OWNER_USER_ID,
  tech: HVAC_DEMO_TECH_USER_ID,
} as const;

export type HvacDemoPersona = keyof typeof HVAC_DEMO_PERSONAS;