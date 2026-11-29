import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="container px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <h3 className="text-lg font-display font-semibold text-navy">
              Market Makers
            </h3>
            <p className="text-sm text-muted-foreground">
              Professional algo-trading solutions and MT5 Expert Advisors.
            </p>
          </div>
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-navy">Products</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/#expert-advisors" className="text-muted-foreground hover:text-navy transition-colors">
                  Expert Advisors
                </Link>
              </li>
              <li>
                <Link href="/#services" className="text-muted-foreground hover:text-navy transition-colors">
                  Managed Accounts
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-navy">Support</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/#contact" className="text-muted-foreground hover:text-navy transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-muted-foreground hover:text-navy transition-colors">
                  Client Portal
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-navy">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li className="text-muted-foreground">Terms of Service</li>
              <li className="text-muted-foreground">Privacy Policy</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t">
          <p className="text-sm text-muted-foreground text-center">
            © {new Date().getFullYear()} Market Makers Incorporation. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
