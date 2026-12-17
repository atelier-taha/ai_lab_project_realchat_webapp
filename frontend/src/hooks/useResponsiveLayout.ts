import { useCallback, useEffect, useState } from 'react';

const DESKTOP_BREAKPOINT = 1024;

export function useResponsiveLayout() {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= DESKTOP_BREAKPOINT : true
  );
  const [detailsOpenDesktop, setDetailsOpenDesktop] = useState(true);
  const [detailsOpenMobile, setDetailsOpenMobile] = useState(false);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= DESKTOP_BREAKPOINT;
      setIsDesktop(desktop);
      if (desktop) {
        setSidebarOpenMobile(false);
        setDetailsOpenMobile(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleDetailsPanel = useCallback(() => {
    if (window.innerWidth >= DESKTOP_BREAKPOINT) {
      setDetailsOpenDesktop((prev) => !prev);
    } else {
      setDetailsOpenMobile((prev) => {
        const next = !prev;
        if (next) setSidebarOpenMobile(false);
        return next;
      });
    }
  }, []);

  const openMobileSidebar = useCallback(() => {
    setSidebarOpenMobile(true);
    setDetailsOpenMobile(false);
  }, []);

  const closeMobileDrawers = useCallback(() => {
    setSidebarOpenMobile(false);
    setDetailsOpenMobile(false);
  }, []);

  const mobileBackdropVisible = !isDesktop && (sidebarOpenMobile || detailsOpenMobile);

  return {
    isDesktop,
    detailsOpenDesktop,
    detailsOpenMobile,
    sidebarOpenMobile,
    mobileBackdropVisible,
    toggleDetailsPanel,
    openMobileSidebar,
    closeMobileDrawers,
  };
}
