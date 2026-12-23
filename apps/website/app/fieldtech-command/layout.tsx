import type { ReactNode } from 'react';
import { HvacPlatformNav } from '@wise2/hvac-platform';

export default function FieldTechCommandLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HvacPlatformNav activeId="command" />
      {children}
    </>
  );
}