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
} from 'lucide-react';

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

  return (
    <div className="w-64 border-r bg-card min-h-[calc(100vh-4rem)] p-4">
      {/* Logo */}
      <div className="mb-6 px-3">
        <Link href="/admin">
          <Image
            src="/logo.svg"
            alt="Market Makers"
            width={160}
            height={36}
            className="h-9 w-auto"
            priority
          />
        </Link>
      </div>

      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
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
  );
}
