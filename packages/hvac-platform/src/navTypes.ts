import type { HvacPlatformNavId } from './routes';

export type HvacPlatformNavProps = {
  activeId?: HvacPlatformNavId | null;
  /** Kept for API compatibility; layout is unified responsive chrome. */
  variant?: 'full' | 'compact';
  className?: string;
};