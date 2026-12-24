import { useEffect, useState } from 'react';

export interface DeviceCapabilities {
  webglSupported: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [caps, setCaps] = useState<DeviceCapabilities>(() => ({
    webglSupported: typeof window !== 'undefined' ? detectWebGL() : true,
    isMobile: typeof window !== 'undefined' ? window.innerWidth < 860 : false,
    prefersReducedMotion:
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false,
  }));

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleResize = () => {
      setCaps((prev) => ({
        ...prev,
        isMobile: window.innerWidth < 860,
      }));
    };
    const handleMotion = (e: MediaQueryListEvent) => {
      setCaps((prev) => ({
        ...prev,
        prefersReducedMotion: e.matches,
      }));
    };

    window.addEventListener('resize', handleResize, { passive: true });
    motionQuery.addEventListener('change', handleMotion);

    return () => {
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener('change', handleMotion);
    };
  }, []);

  return caps;
}
