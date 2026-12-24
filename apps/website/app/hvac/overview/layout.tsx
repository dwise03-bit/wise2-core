import type { ReactNode } from 'react';
import { HvacPlatformNav } from '@wise2/hvac-platform';

export default function HvacOverviewLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HvacPlatformNav activeId="overview" />
      {children}
    </>
  );
}