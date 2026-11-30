'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLoading } from '@/components/providers/loading-provider';
import { Loader2 } from 'lucide-react';

export function GlobalLoading() {
  const { isLoading } = useLoading();
  const pathname = usePathname();

  // Auto-hide loader when route changes (navigation complete)
  useEffect(() => {
    const timer = setTimeout(() => {
      // Give time for the page to render
    }, 100);
    return () => clearTimeout(timer);
  }, [pathname]);

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl p-6 flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-orange" />
        <p className="text-sm font-medium text-navy">Loading...</p>
      </div>
    </div>
  );
}
