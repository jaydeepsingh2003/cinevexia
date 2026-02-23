
'use client';

import { Header } from './header';
import { useUser } from '@/firebase/auth/auth-client';
import { BottomNav } from './bottom-nav';
import { useIsMobile } from '@/hooks/use-mobile';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { CinevexiaLogo } from '@/components/icons/cinevexia-logo';
import { CinemaCursor } from './cinema-cursor';
import { cn } from '@/lib/utils';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient && !isLoading) {
      const isUnauthenticated = !user;
      const isUnverified = user && !user.emailVerified;
      
      if ((isUnauthenticated || isUnverified) && pathname !== '/login') {
        router.push('/login');
      }
    }
  }, [isClient, isLoading, user, router, pathname]);

  if (!isClient || isLoading || ((!user || !user.emailVerified) && pathname !== '/login')) {
    return (
      <div className="flex flex-col justify-center items-center h-svh bg-transparent gap-6">
        <div className="relative size-12 md:size-16 animate-pulse">
            <CinevexiaLogo />
            <div className="absolute inset-0 blur-2xl bg-primary/20 rounded-full animate-pulse -z-10" />
        </div>
        <p className="text-muted-foreground font-black tracking-[0.4em] uppercase text-[10px] animate-pulse">Establishing Secure Link...</p>
      </div>
    );
  }

  const isLoginPage = pathname === '/login';

  return (
    <div className="min-h-screen flex flex-col bg-transparent selection:bg-primary/30 relative overflow-x-hidden">
      {!isLoginPage && <CinemaCursor />}
      {!isLoginPage && <Header />}
      <main className={cn(
        "flex-1 w-full max-w-[2000px] mx-auto",
        !isLoginPage ? "pt-16 md:pt-18 pb-24 md:pb-12" : "pt-0"
      )}>
        {children}
      </main>
      {!isLoginPage && isMobile && <BottomNav />}
    </div>
  );
}
