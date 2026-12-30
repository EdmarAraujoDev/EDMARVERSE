import { useEffect, useMemo, useState } from 'react';
import { isWebGLAvailable } from '../lib/webgl';

const DPR_FIXED_ONE: [number, number] = [1, 1];
const DPR_STANDARD: [number, number] = [1, 1.5];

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

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
  );
}

export function useUniversePerformance(): UniversePerformanceProfile {
  const [viewport, setViewport] = useState<'mobile' | 'tablet' | 'desktop'>(() =>
    typeof window !== 'undefined' ? getViewportCategory(window.innerWidth) : 'desktop',
  );
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(() => detectMobileDevice());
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
      setIsMobileDevice(detectMobileDevice());
      setIsTouchDevice(detectTouchDevice());
    };

    const coarseMedia = window.matchMedia('(pointer: coarse)');
    const onCoarseChange = () => {
      setIsMobileDevice(detectMobileDevice());
      setIsTouchDevice(detectTouchDevice());
    };

    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    const onVisibilityChange = () => {
      setIsPageVisible(document.visibilityState !== 'hidden');
    };

    const onPageShowRestore = () => {
      setIsPageVisible(true);
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pageshow', onPageShowRestore, { passive: true });
    coarseMedia.addEventListener('change', onCoarseChange);
    motionMedia.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pageshow', onPageShowRestore);
      coarseMedia.removeEventListener('change', onCoarseChange);
      motionMedia.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const isMobile = isMobileDevice;
  const isTablet = viewport === 'tablet' && !isMobile;
  const isLightMode = qualityMode === 'light';
  const constrainGpu = isMobile || isLowPower || isLightMode;
  const rawDeviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  // Strict DPR cap: forced 1.0 on Mobile and in Light Performance Mode, <= 1.5 otherwise
  const maxPixelRatio = isMobile || isLightMode ? 1 : Math.min(rawDeviceDpr, 1.5);
  const antialias = !isMobile && !isLowPower && !isLightMode && rawDeviceDpr <= 1.5;

  const dprTuple = useMemo<[number, number]>(() => {
    if (maxPixelRatio <= 1) return DPR_FIXED_ONE;
    if (maxPixelRatio === 1.5) return DPR_STANDARD;
    return [1, maxPixelRatio];
  }, [maxPixelRatio]);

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
    dpr: dprTuple,
    maxPixelRatio,
    antialias,
    starCount: isLightMode ? 240 : isMobile ? 480 : isLowPower ? 720 : isTablet ? 900 : 1150,
    dustCount: 0,
    asteroidCount: isLightMode ? 0 : isMobile ? 20 : isLowPower ? 24 : isTablet ? 32 : 42,
    orbitScale: viewport === 'mobile' ? 0.62 : viewport === 'tablet' ? 0.82 : 1,
    textureScale: constrainGpu ? 'low' : 'standard',
  };
}
