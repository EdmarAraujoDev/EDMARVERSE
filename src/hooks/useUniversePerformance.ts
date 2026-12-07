import { useEffect, useState } from 'react';
import { isWebGLAvailable } from '../lib/webgl';

export interface UniversePerformanceProfile {
  viewport: 'mobile' | 'tablet' | 'desktop';
  isMobile: boolean;
  isTablet: boolean;
  prefersReducedMotion: boolean;
  isPageVisible: boolean;
  webglSupported: boolean;
  dpr: [number, number];
  starCount: number;
  dustCount: number;
  asteroidCount: number;
  orbitScale: number;
}

function getViewportCategory(width: number): 'mobile' | 'tablet' | 'desktop' {
  if (width < 768) return 'mobile';
  if (width < 1180) return 'tablet';
  return 'desktop';
}

export function useUniversePerformance(): UniversePerformanceProfile {
  const [viewport, setViewport] = useState<'mobile' | 'tablet' | 'desktop'>(() =>
    typeof window !== 'undefined' ? getViewportCategory(window.innerWidth) : 'desktop',
  );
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

  return {
    viewport,
    isMobile,
    isTablet,
    prefersReducedMotion,
    isPageVisible,
    webglSupported,
    dpr: isMobile ? [1, 1.4] : isTablet ? [1, 1.75] : [1, 2],
    starCount: isMobile ? 900 : isTablet ? 1600 : 2400,
    dustCount: isMobile ? 120 : isTablet ? 220 : 360,
    asteroidCount: isMobile ? 28 : isTablet ? 48 : 75,
    orbitScale: isMobile ? 0.62 : isTablet ? 0.82 : 1,
  };
}
