'use client';

import HeroSection from '@/components/sections/hero-section';
import ContinueWatchingSection from '@/components/sections/continue-watching-section';
import TrendingSection from '@/components/sections/trending-section';
import Top10MoviesSection from '@/components/sections/top-10-movies-section';
import RegionalTop10Section from '@/components/sections/regional-top-10-section';
import Top10ShowsSection from '@/components/sections/top-10-shows-section';
import TrendingOttsSection from '@/components/sections/trending-otts-section';
import DynamicHomeRows from '@/components/sections/dynamic-home-rows';
import { LazySection } from '@/components/layout/lazy-section';

export default function DashboardPage() {
  return (
    <div className="cinema-container cinema-home">
      <HeroSection />

      <div className="cinema-rows">
        <ContinueWatchingSection />
        <TrendingSection />
        <Top10MoviesSection />
        <RegionalTop10Section />
        <LazySection><Top10ShowsSection /></LazySection>
        <LazySection><TrendingOttsSection /></LazySection>
        <DynamicHomeRows />
      </div>
    </div>
  );
}
