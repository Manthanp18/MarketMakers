import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Image from 'next/image';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-6 max-w-7xl">
        <div className="flex items-center gap-12">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex flex-col gap-[2px]">
              <div className="flex gap-[2px]">
                <div className="w-2 h-2 bg-navy rounded-[2px]" />
                <div className="w-2 h-2.5 bg-orange rounded-[2px]" />
                <div className="w-2 h-2 bg-navy rounded-[2px]" />
              </div>
              <div className="flex gap-[2px]">
                <div className="w-2 h-2.5 bg-orange rounded-[2px]" />
                <div className="w-2 h-2 bg-navy rounded-[2px]" />
                <div className="w-2 h-2.5 bg-orange rounded-[2px]" />
              </div>
            </div>
            <span className="text-lg font-semibold text-navy">
              Market Makers
            </span>
          </Link>
          <nav className="hidden md:flex gap-8">
            <Link
              href="/#expert-advisors"
              className="text-[15px] text-gray-600 hover:text-navy transition-colors"
            >
              Expert Advisors
            </Link>
            <Link
              href="/#services"
              className="text-[15px] text-gray-600 hover:text-navy transition-colors"
            >
              Services
            </Link>
            <Link
              href="/#contact"
              className="text-[15px] text-gray-600 hover:text-navy transition-colors"
            >
              Contact
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/auth/login">
            <span className="text-[15px] text-gray-600 hover:text-navy cursor-pointer transition-colors">
              Sign In
            </span>
          </Link>
          <Link href="/dashboard">
            <Button className="bg-orange hover:bg-orange-600 text-white px-6">
              Client Portal
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
