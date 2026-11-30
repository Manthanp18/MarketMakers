'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutGrid,
  CreditCard,
  Briefcase,
  Clock,
  Layers,
  TrendingUp,
  FileText,
  Users,
  RefreshCw,
  Wallet,
  Settings,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

interface NavSection {
  title: string;
  items: NavItem[];
}

interface NavItem {
  title: string;
  href: string;
  icon: any;
}

const navSections: NavSection[] = [
  {
    title: 'WORKSPACE',
    items: [
      {
        title: 'Overview',
        href: '/admin',
        icon: LayoutGrid,
      },
      {
        title: 'Trading Accounts',
        href: '/admin/accounts',
        icon: CreditCard,
      },
      {
        title: 'Open Positions',
        href: '/admin/open-positions',
        icon: Briefcase,
      },
      {
        title: 'Trade History',
        href: '/admin/trade-history',
        icon: Clock,
      },
      {
        title: 'Symbol P&L',
        href: '/admin/symbol-pnl',
        icon: Layers,
      },
    ],
  },
  {
    title: 'INSIGHTS',
    items: [
      {
        title: 'Performance',
        href: '/admin/performance',
        icon: TrendingUp,
      },
      {
        title: 'Reports',
        href: '/admin/reports',
        icon: FileText,
      },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      {
        title: 'Users',
        href: '/admin/users',
        icon: Users,
      },
      {
        title: 'Synchronization',
        href: '/admin/synchronization',
        icon: RefreshCw,
      },
      {
        title: 'Payouts',
        href: '/admin/payouts',
        icon: Wallet,
      },
      {
        title: 'Settings',
        href: '/admin/settings',
        icon: Settings,
      },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="lg:hidden fixed bottom-4 right-4 z-50 p-3 bg-orange text-white rounded-full shadow-lg"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
      >
        {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'w-64 border-r bg-card min-h-[calc(100vh-4rem)] p-4 transition-transform duration-300',
          'lg:translate-x-0',
          mobileMenuOpen
            ? 'fixed left-0 top-16 z-40 translate-x-0'
            : 'fixed left-0 top-16 z-40 -translate-x-full lg:relative lg:top-0'
        )}
      >
        <nav className="space-y-6">
          {navSections.map((section, sectionIdx) => (
            <div key={sectionIdx}>
              <h3 className="mb-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {section.title}
              </h3>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  // For exact routes (like /admin), only match exactly
                  // For other routes, match if pathname starts with the route
                  const isActive = item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname === item.href || pathname.startsWith(item.href + '/');

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-orange text-white'
                          : 'text-muted-foreground hover:bg-muted hover:text-navy'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    </>
  );
}
