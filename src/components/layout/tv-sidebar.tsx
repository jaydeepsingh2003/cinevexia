'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Layers, ListVideo, Search, Tv } from 'lucide-react';
import { cn } from '@/lib/utils';

const sidebarItems = [
  { href: '/discover', label: 'Search', icon: Search },
  { href: '/', label: 'Home', icon: Home },
  { href: '/tv', label: 'TV Shows', icon: Tv },
  { href: '/my-otts', label: "OTT's", icon: Layers },
  { href: '/playlists', label: 'Playlists', icon: ListVideo },
];

export function TvSidebar() {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Main navigation"
      className="group/sidebar fixed inset-y-0 left-0 z-50 hidden w-[72px] flex-col justify-between overflow-hidden border-r border-white/10 bg-black/90 py-7 backdrop-blur-xl transition-[width,background-color,box-shadow] duration-200 ease-out hover:w-[228px] hover:bg-black/95 hover:shadow-[24px_0_60px_rgba(0,0,0,0.85)] focus-within:w-[228px] focus-within:bg-black/95 focus-within:shadow-[24px_0_60px_rgba(0,0,0,0.85)] lg:flex"
    >
      {/* Top wordmark */}
      <Link
        href="/"
        aria-label="CINEVEXIA Home"
        className="flex items-center px-5 outline-none"
      >
        <span className="inline-flex h-9 w-8 shrink-0 items-center justify-center font-headline text-2xl font-black text-[#e50914] group-hover/sidebar:hidden group-focus-within/sidebar:hidden">
          V
        </span>
        <span className="hidden whitespace-nowrap font-headline text-xl font-black uppercase tracking-[0.1em] text-white group-hover/sidebar:inline group-focus-within/sidebar:inline">
          CINE<span className="text-[#e50914]">V</span>EXIA
        </span>
      </Link>

      {/* Vertically centered nav items with glowing active aura */}
      <nav className="my-auto flex flex-col gap-2">
        {sidebarItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href + '/'));
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex h-12 items-center gap-4 px-6 text-[15px] font-semibold outline-none transition-all duration-150',
                active
                  ? 'text-white'
                  : 'text-neutral-400 hover:text-white focus-visible:text-white',
              )}
            >
              {/* Soft Netflix-red radial glow behind active / focused item */}
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 transition-opacity duration-150',
                  active
                    ? 'opacity-100 bg-[radial-gradient(ellipse_at_left_center,rgba(229,9,20,0.42),rgba(229,9,20,0.12)_55%,transparent_100%)]'
                    : 'opacity-0 group-hover/sidebar:hover:opacity-60 bg-[radial-gradient(ellipse_at_left_center,rgba(255,255,255,0.14),transparent_75%)]',
                )}
              />
              {/* Crisp edge highlight line on the active row */}
              {active && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1.5 right-0 w-[2px] rounded-full bg-[#e50914] shadow-[0_0_12px_rgba(229,9,20,0.95)]"
                />
              )}
              <item.icon
                className={cn(
                  'relative z-10 size-5 shrink-0 transition-transform duration-150',
                  active ? 'scale-110 text-white drop-shadow-[0_0_8px_rgba(229,9,20,0.75)]' : '',
                )}
                aria-hidden="true"
              />
              <span className="relative z-10 whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom spacer for clean vertical balance */}
      <div className="h-9" aria-hidden="true" />
    </aside>
  );
}
