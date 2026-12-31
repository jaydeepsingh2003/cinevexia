import type { ReactNode } from 'react';
import { Header } from './header';
import { BottomNav } from './bottom-nav';
import { TvSidebar } from './tv-sidebar';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="cinema-shell min-h-screen flex flex-col relative overflow-x-hidden">
      <Header />
      <TvSidebar />
      <main className="flex-1 w-full max-w-[2200px] mx-auto pt-16 pb-20 lg:pt-0 lg:pb-10 lg:pl-[72px]">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
