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

  return {
    viewport,
    isMobile,
    isTablet,
    isLowPower,
    prefersReducedMotion,
    isPageVisible,
    webglSupported,
    dpr: constrainGpu ? [1, 1.15] : isTablet ? [1, 1.25] : [1, 1.35],
    starCount: isMobile ? 650 : isLowPower ? 950 : isTablet ? 1150 : 1550,
    dustCount: isMobile ? 70 : isLowPower ? 100 : isTablet ? 140 : 190,
    asteroidCount: isMobile ? 18 : isLowPower ? 28 : isTablet ? 36 : 48,
    orbitScale: isMobile ? 0.62 : isTablet ? 0.82 : 1,
    textureScale: constrainGpu ? 'low' : 'standard',
  };
}
