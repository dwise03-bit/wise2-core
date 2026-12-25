import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { HvacPlatformNav } from '@wise2/hvac-platform';
import { FieldTechSwRegister } from '@/components/FieldTechSwRegister';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#020506',
  colorScheme: 'dark',
};

export default function FieldTechLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <FieldTechSwRegister />
      <HvacPlatformNav activeId="field-tech" />
      {children}
    </>
  );
}
