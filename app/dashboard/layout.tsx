import { getUser } from '@/app/actions/auth';
import { UserMenu } from '@/components/user-menu';
import { redirect } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();

  if (!user) {
    redirect('/auth/login');
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="sticky top-0 z-50 w-full border-b bg-card">
        <div className="container flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href="/dashboard">
              <Image
                src="/logo.svg"
                alt="Market Makers"
                width={180}
                height={40}
                className="h-10 w-auto"
                priority
              />
            </Link>
          </div>
          <UserMenu user={user} />
        </div>
      </header>
      {children}
    </div>
  );
}
