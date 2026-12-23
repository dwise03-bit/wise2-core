import type { ReactNode } from 'react';
import { HvacPlatformNav } from '@wise2/hvac-platform';

export default function HvacCaseStudyLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HvacPlatformNav activeId="case-study" />
      {children}
    </>
  );
}