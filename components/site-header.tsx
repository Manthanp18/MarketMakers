'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6 max-w-7xl">
        <div className="flex items-center gap-6 md:gap-12">
          <Link href="/" className="flex items-center gap-2 md:gap-3">
            <Image
              src="/market-makers-logo-white.png"
              alt="Market Makers"
              width={180}
              height={40}
              className="h-8 md:h-10 w-auto"
              priority
            />
            <span className="text-lg md:text-xl font-display font-bold text-navy">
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

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-4">
          <Link href="/dashboard">
            <Button className="bg-orange hover:bg-orange-600 text-white px-6">
              Client Portal
            </Button>
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 text-gray-600 hover:text-navy"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-white">
          <nav className="container mx-auto px-4 py-4 flex flex-col gap-4">
            <Link
              href="/#expert-advisors"
              className="text-[15px] text-gray-600 hover:text-navy transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Expert Advisors
            </Link>
            <Link
              href="/#services"
              className="text-[15px] text-gray-600 hover:text-navy transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Services
            </Link>
            <Link
              href="/#contact"
              className="text-[15px] text-gray-600 hover:text-navy transition-colors py-2"
              onClick={() => setMobileMenuOpen(false)}
            >
              Contact
            </Link>
            <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
              <Button className="bg-orange hover:bg-orange-600 text-white w-full">
                Client Portal
              </Button>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
