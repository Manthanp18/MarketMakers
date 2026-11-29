import { getUser } from "@/app/actions/auth";
import { UserMenu } from "@/components/user-menu";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="sticky top-0 z-50 w-full border-b bg-card shadow-sm">
        <div className="flex h-16 items-center justify-between px-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <Image
              src="/logo.svg"
              alt="Market Makers Icon"
              width={40}
              height={40}
              className="w-10 h-10"
              priority
            />
            <span className="text-xl font-display font-bold text-navy">
              Market Makers
            </span>
          </Link>
          <UserMenu user={user} />
        </div>
      </header>
      {children}
    </div>
  );
}
