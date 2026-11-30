import { getUser } from '@/app/actions/auth';
import { UserMenu } from '@/components/user-menu';
import { AdminSidebar } from '@/components/admin-sidebar';
import { redirect } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();

  console.log('Admin layout - user check:', {
    hasUser: !!user,
    role: user?.role,
    username: user?.username
  });

  if (!user) {
    console.log('Admin layout - no user, redirecting to login');
    redirect('/auth/login');
  }

  if (user.role !== 'admin') {
    console.log('Admin layout - not admin, redirecting to dashboard');
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="sticky top-0 z-50 w-full border-b bg-card shadow-sm">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 md:gap-4">
            <Link href="/admin" className="flex items-center gap-2 md:gap-3">
              <Image
                src="/market-makers-logo-white.png"
                alt="Market Makers"
                width={180}
                height={40}
                className="h-8 md:h-10 w-auto"
                priority
              />
              <div className="flex flex-col">
                <span className="text-base md:text-xl font-display font-bold text-navy leading-tight">
                  Market Makers
                </span>
                <span className="text-xs text-muted-foreground hidden sm:block">Admin Panel</span>
              </div>
            </Link>
          </div>
          <UserMenu user={user} />
        </div>
      </header>
      <div className="flex">
        <AdminSidebar />
        <main className="flex-1 px-4 md:px-6 py-6 md:py-8 w-full overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
