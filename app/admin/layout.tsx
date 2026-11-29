import { getUser } from '@/app/actions/auth';
import { UserMenu } from '@/components/user-menu';
import { AdminSidebar } from '@/components/admin-sidebar';
import { redirect } from 'next/navigation';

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
      <header className="sticky top-0 z-50 w-full border-b bg-card">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <h1 className="text-xl font-display font-bold text-navy">
              Market Makers Admin
            </h1>
          </div>
          <UserMenu user={user} />
        </div>
      </header>
      <div className="flex">
        <AdminSidebar />
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
