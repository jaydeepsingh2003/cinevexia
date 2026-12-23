'use client';

import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layout/app-layout';
import { PremiumBackground } from '@/components/layout/premium-background';

export function ClientShell({ children }: { children: ReactNode }) {
  return (
    <>
      <PremiumBackground />
      <AppLayout>{children}</AppLayout>
    </>
  );
}
