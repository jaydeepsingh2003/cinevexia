'use client';

import HeroSection from '@/components/sections/hero-section';
import ForYouSection from '@/components/sections/for-you-section';
import MoodSection from '@/components/sections/mood-section';
import TrendingSection from '@/components/sections/trending-section';
import FranchiseFocusSection from '@/components/sections/franchise-focus-section';
import HindiMoviesSection from '@/components/sections/hindi-movies-section';
import KannadaMoviesSection from '@/components/sections/kannada-movies-section';
import TamilMoviesSection from '@/components/sections/tamil-movies-section';
import TeluguMoviesSection from '@/components/sections/telugu-movies-section';
import NowPlayingSection from '@/components/sections/now-playing-section';
import TrendingOttsSection from '@/components/sections/trending-otts-section';
import Top10MoviesSection from '@/components/sections/top-10-movies-section';
import Top10ShowsSection from '@/components/sections/top-10-shows-section';
import RegionalTop10Section from '@/components/sections/regional-top-10-section';
import ContinueWatchingSection from '@/components/sections/continue-watching-section';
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
        <LazySection><NowPlayingSection /></LazySection>
        <LazySection><TrendingOttsSection /></LazySection>
        <LazySection><ForYouSection /></LazySection>
        <LazySection><MoodSection /></LazySection>
        <LazySection><FranchiseFocusSection /></LazySection>
        <LazySection><HindiMoviesSection /></LazySection>
        <LazySection><KannadaMoviesSection /></LazySection>
        <LazySection><TamilMoviesSection /></LazySection>
        <LazySection><TeluguMoviesSection /></LazySection>
      </div>
    </div>
  );
}
