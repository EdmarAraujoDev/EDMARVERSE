import { useEffect, useState } from 'react';
import { isWebGLAvailable } from '../lib/webgl';

export interface UniversePerformanceProfile {
  viewport: 'mobile' | 'tablet' | 'desktop';
  isMobile: boolean;
  isTablet: boolean;
  isLowPower: boolean;
  prefersReducedMotion: boolean;
  isPageVisible: boolean;
  webglSupported: boolean;
  dpr: [number, number];
  maxPixelRatio: number;
  antialias: boolean;
  starCount: number;
  dustCount: number;
  asteroidCount: number;
  orbitScale: number;
  textureScale: 'low' | 'standard';
}

function getViewportCategory(width: number): 'mobile' | 'tablet' | 'desktop' {
  if (width < 768) return 'mobile';
  if (width < 1180) return 'tablet';
  return 'desktop';
}

function detectLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return cores <= 4 || memory <= 4;
}

export function useUniversePerformance(): UniversePerformanceProfile {
  const [viewport, setViewport] = useState<'mobile' | 'tablet' | 'desktop'>(() =>
    typeof window !== 'undefined' ? getViewportCategory(window.innerWidth) : 'desktop',
  );
  const [isLowPower] = useState<boolean>(() => detectLowPowerDevice());
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState !== 'hidden' : true,
  );
  const [webglSupported] = useState<boolean>(() => isWebGLAvailable());

  useEffect(() => {
    const onResize = () => {
      setViewport(getViewportCategory(window.innerWidth));
    };

    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    const onVisibilityChange = () => {
      setIsPageVisible(document.visibilityState !== 'hidden');
    };

    window.addEventListener('resize', onResize, { passive: true });
    motionMedia.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('resize', onResize);
      motionMedia.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const isMobile = viewport === 'mobile';
  const isTablet = viewport === 'tablet';
  const constrainGpu = isMobile || isLowPower;
  const rawDeviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  // Strict DPR cap: 1.0 on mobile, <= 1.5 on desktop; disable AA on mobile or DPR > 1.5
  const maxPixelRatio = isMobile ? 1 : Math.min(rawDeviceDpr, 1.5);
  const antialias = !isMobile && !isLowPower && rawDeviceDpr <= 1.5;

  return {
    viewport,
    isMobile,
    isTablet,
    isLowPower,
    prefersReducedMotion,
    isPageVisible,
    webglSupported,
    dpr: [1, maxPixelRatio],
    maxPixelRatio,
    antialias,
    starCount: isMobile ? 480 : isLowPower ? 720 : isTablet ? 900 : 1150,
    dustCount: 0,
    asteroidCount: isMobile ? 16 : isLowPower ? 24 : isTablet ? 32 : 42,
    orbitScale: isMobile ? 0.62 : isTablet ? 0.82 : 1,
    textureScale: constrainGpu ? 'low' : 'standard',
  };
}
