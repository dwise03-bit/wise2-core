'use client';

import { useEffect } from 'react';
import { webBasePath } from '@/lib/hvac-public';

export function FieldTechSwRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const base = webBasePath();
    void navigator.serviceWorker.register(`${base}/hvac-sw.js`, { scope: `${base}/` }).catch(() => undefined);
  }, []);
  return null;
}