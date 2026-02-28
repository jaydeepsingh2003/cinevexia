'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { CinevexiaLogo } from '@/components/icons/cinevexia-logo';

interface StudioIntroProps {
  onComplete: () => void;
}

export function StudioIntro({ onComplete }: StudioIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.to(containerRef.current, {
            opacity: 0,
            duration: 0.5,
            ease: 'power2.inOut',
            onComplete: onComplete
          });
        }
      });

      // Reset
      gsap.set(logoRef.current, { scale: 0.4, opacity: 0 });
      gsap.set(nameRef.current, { opacity: 0, y: 20, letterSpacing: '0.8em' });
      gsap.set(taglineRef.current, { opacity: 0, y: 15 });
      gsap.set(glowRef.current, { scale: 0.3, opacity: 0 });

      // Phase 1: Glowing V Anchor Catalyst
      tl.to(glowRef.current, {
        scale: 1,
        opacity: 0.8,
        duration: 1.2,
        ease: 'power3.out'
      })
      .to(logoRef.current, {
        scale: 1,
        opacity: 1,
        duration: 1,
        ease: 'expo.out'
      }, '-=0.8')
      
      // Phase 2: Catalyst Dissolves into Pure Void
      .to(logoRef.current, {
        scale: 0.8,
        opacity: 0,
        duration: 0.6,
        ease: 'power4.in',
        delay: 1.2
      })
      .to(glowRef.current, {
        scale: 1.5,
        opacity: 0,
        duration: 0.8,
        ease: 'power4.in'
      }, '<')

      // Phase 3: High-Fidelity Identity Manifestation
      .to(nameRef.current, {
        opacity: 1,
        y: 0,
        letterSpacing: '0.15em',
        duration: 1.2,
        ease: 'expo.out'
      })
      .to(taglineRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: 'power3.out'
      }, '-=0.4')
      
      // Cinematic Exit
      .to(containerRef.current, {
        filter: 'blur(60px)',
        scale: 1.05,
        opacity: 0,
        duration: 0.8,
        ease: 'power4.in',
        delay: 1
      });

    }, containerRef);

    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050507] overflow-hidden"
    >
      <div ref={glowRef} className="absolute size-[800px] bg-primary/20 rounded-full blur-[160px] pointer-events-none" />
      
      <div className="relative flex flex-col items-center justify-center z-10 w-full px-4 text-center">
        {/* V Anchor Catalyst */}
        <div ref={logoRef} className="absolute size-32 md:size-48 shrink-0 drop-shadow-[0_0_60px_rgba(229,9,20,0.8)]">
          <CinevexiaLogo />
        </div>

        {/* Brand Revelation */}
        <div className="flex flex-col items-center gap-8">
          <h1 
            ref={nameRef}
            className="font-headline text-5xl md:text-9xl font-black text-white uppercase tracking-tighter select-none drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)]"
          >
            CINE<span className="text-primary">V</span>EXIA
          </h1>
          
          <p 
            ref={taglineRef}
            className="text-[10px] md:text-sm font-black uppercase tracking-[0.8em] text-muted-foreground opacity-60"
          >
            Where Movies Come Alive
          </p>
        </div>
      </div>

      <div className="absolute bottom-16 opacity-10">
        <span className="text-[10px] font-black uppercase tracking-[0.6em] text-white">
          Transmission Protocol // Alpha Ver 2.5
        </span>
      </div>
    </div>
  );
}