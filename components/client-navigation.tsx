'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function ClientNavigation() {
  const pathname = usePathname();

  const tabs = [
    { name: 'Trading Accounts', href: '/dashboard/accounts' },
    { name: 'Open Positions', href: '/dashboard/open-positions' },
    { name: 'Trade History', href: '/dashboard/trade-history' },
    { name: 'Symbol P&L', href: '/dashboard/symbol-pnl' },
  ];

  return (
    <div className="border-b border-gray-200 mb-6">
      <div className="overflow-x-auto">
        <nav className="-mb-px flex space-x-4 md:space-x-8" aria-label="Tabs">
          {tabs.map((tab) => {
            const isActive = pathname === tab.href || (pathname === '/dashboard' && tab.href === '/dashboard/accounts');
            return (
              <Link
                key={tab.name}
                href={tab.href}
                className={cn(
                  isActive
                    ? 'border-orange text-orange'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
                  'whitespace-nowrap border-b-2 py-3 md:py-4 px-1 text-sm md:text-base font-medium transition-colors flex-shrink-0'
                )}
              >
                {tab.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
