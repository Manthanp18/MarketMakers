import { createClient } from '@/lib/supabase/server';
import { ManageAccountsForm } from '@/components/admin/manage-accounts-form';
import { notFound } from 'next/navigation';

export default async function ManageUserAccountsPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const supabase = await createClient();

  // Get user details
  const { data: user } = await supabase.rpc('get_all_users');
  const userData = user?.find((u: any) => u.id === userId);

  if (!userData) {
    notFound();
  }

  // Get all trading accounts
  const { data: allAccounts } = await supabase.rpc('get_all_trading_accounts');

  // Get user's assigned accounts
  const { data: userAccounts } = await supabase.rpc('get_user_accounts', {
    p_user_id: userId,
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-3xl font-display font-bold text-navy">Manage assigned accounts</h1>
        <p className="text-muted-foreground">
          {userData.full_name || userData.username} · @{userData.username}
        </p>
      </div>

      <ManageAccountsForm
        userId={userId}
        allAccounts={allAccounts || []}
        assignedAccounts={userAccounts || []}
      />
    </div>
  );
}
