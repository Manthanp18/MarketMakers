'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Wallet,
  PackageOpen,
  Key,
  BarChart3,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';

const navItems = [
  {
    title: 'Overview',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    title: 'Users',
    href: '/admin/users',
    icon: Users,
  },
  {
    title: 'MT5 Accounts',
    href: '/admin/accounts',
    icon: Wallet,
  },
  {
    title: 'Expert Advisors',
    href: '/admin/eas',
    icon: PackageOpen,
  },
  {
    title: 'API Keys',
    href: '/admin/api-keys',
    icon: Key,
  },
  {
    title: 'Analytics',
    href: '/admin/analytics',
    icon: BarChart3,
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
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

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
        </nav>
      </div>
    </>
  );
}
