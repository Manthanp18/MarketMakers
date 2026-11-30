'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useLoading } from '@/components/providers/loading-provider';

export function NavigationHandler() {
  const pathname = usePathname();
  const { startLoading, stopLoading } = useLoading();

  useEffect(() => {
    // Stop loading when pathname changes (navigation complete)
    stopLoading();
  }, [pathname, stopLoading]);

  useEffect(() => {
    // Intercept all anchor clicks
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');

      if (anchor && anchor.href) {
        // Check if it's an internal link
        const url = new URL(anchor.href);
        const currentUrl = new URL(window.location.href);

        // Only show loader for internal navigation
        if (url.origin === currentUrl.origin && url.pathname !== currentUrl.pathname) {
          startLoading();
        }
      }
    };

    // Intercept button clicks that might trigger navigation
    const handleButtonClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const button = target.closest('button');

      if (button && !button.type) {
        // Show loader for buttons without explicit type (might navigate)
        startLoading();

        // Auto-hide after 5 seconds if still showing
        setTimeout(() => {
          stopLoading();
        }, 5000);
      }
    };

    // Intercept form submissions
    const handleSubmit = () => {
      startLoading();

      // Auto-hide after 10 seconds if still showing
      setTimeout(() => {
        stopLoading();
      }, 10000);
    };

    document.addEventListener('click', handleClick);
    document.addEventListener('click', handleButtonClick);
    document.addEventListener('submit', handleSubmit);

    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('click', handleButtonClick);
      document.removeEventListener('submit', handleSubmit);
    };
  }, [startLoading, stopLoading]);

  // Listen for browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      startLoading();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [startLoading]);

  return null;
}
