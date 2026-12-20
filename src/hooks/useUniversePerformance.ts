import { useEffect, useState } from 'react';
import { isWebGLAvailable } from '../lib/webgl';

export type QualityMode = 'high' | 'light';

export interface UniversePerformanceProfile {
  viewport: 'mobile' | 'tablet' | 'desktop';
  isMobile: boolean;
  isTablet: boolean;
  isTouchDevice: boolean;
  isLowPower: boolean;
  qualityMode: QualityMode;
  setQualityMode: (mode: QualityMode) => void;
  toggleQualityMode: () => void;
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

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}

export function useUniversePerformance(): UniversePerformanceProfile {
  const [viewport, setViewport] = useState<'mobile' | 'tablet' | 'desktop'>(() =>
    typeof window !== 'undefined' ? getViewportCategory(window.innerWidth) : 'desktop',
  );
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => detectTouchDevice());
  const [qualityMode, setQualityMode] = useState<QualityMode>('high');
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
      setIsTouchDevice(detectTouchDevice());
    };

    const coarseMedia = window.matchMedia('(pointer: coarse)');
    const onCoarseChange = () => {
      setIsTouchDevice(detectTouchDevice());
    };

    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    const onVisibilityChange = () => {
      setIsPageVisible(document.visibilityState !== 'hidden');
    };

    window.addEventListener('resize', onResize, { passive: true });
    coarseMedia.addEventListener('change', onCoarseChange);
    motionMedia.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('resize', onResize);
      coarseMedia.removeEventListener('change', onCoarseChange);
      motionMedia.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const isMobile = viewport === 'mobile';
  const isTablet = viewport === 'tablet';
  const isLightMode = qualityMode === 'light';
  const constrainGpu = isMobile || isLowPower || isLightMode;
  const rawDeviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  // Strict DPR cap: forced 1.0 in Light Performance Mode, <= 1.5 otherwise
  const maxPixelRatio = isLightMode ? 1 : Math.min(rawDeviceDpr, 1.5);
  const antialias = !isMobile && !isLowPower && !isLightMode && rawDeviceDpr <= 1.5;

  const toggleQualityMode = () => {
    setQualityMode((prev) => (prev === 'high' ? 'light' : 'high'));
  };

  return {
    viewport,
    isMobile,
    isTablet,
    isTouchDevice,
    isLowPower,
    qualityMode,
    setQualityMode,
    toggleQualityMode,
    prefersReducedMotion,
    isPageVisible,
    webglSupported,
    dpr: [1, maxPixelRatio],
    maxPixelRatio,
    antialias,
    starCount: isLightMode ? 240 : isMobile ? 480 : isLowPower ? 720 : isTablet ? 900 : 1150,
    dustCount: 0,
    asteroidCount: isLightMode ? 0 : isMobile ? 16 : isLowPower ? 24 : isTablet ? 32 : 42,
    orbitScale: isMobile ? 0.62 : isTablet ? 0.82 : 1,
    textureScale: constrainGpu ? 'low' : 'standard',
  };
}
