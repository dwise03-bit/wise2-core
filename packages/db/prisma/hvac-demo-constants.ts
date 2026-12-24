/** IDs used only when HVAC_SUITE_DEMO_SEED=true — not for production tenants. */
export const HVAC_DEMO_TENANT_SLUG = 'demo-fictional-hvac-suite';

export const HVAC_DEMO_OWNER_USER_ID = 'hvac-suite-demo-owner';
export const HVAC_DEMO_TECH_USER_ID = 'hvac-suite-demo-tech';

export const HVAC_DEMO_PERSONAS = {
  owner: HVAC_DEMO_OWNER_USER_ID,
  tech: HVAC_DEMO_TECH_USER_ID,
} as const;

export type HvacDemoPersona = keyof typeof HVAC_DEMO_PERSONAS;