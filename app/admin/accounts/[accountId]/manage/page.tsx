import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ManageAccountAccessForm } from '@/components/admin/manage-account-access-form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { redirect } from 'next/navigation';

export default async function ManageAccountAccessPage({
  params,
}: {
  params: Promise<{ accountId: string }>;
}) {
  const { accountId } = await params;
  const supabase = await createClient();

  // Get account details
  const { data: account, error: accountError } = await supabase
    .from('mt5_accounts')
    .select('*')
    .eq('id', accountId)
    .single();

  if (accountError || !account) {
    redirect('/admin/accounts');
  }

  // Get all users
  const { data: allUsers } = await supabase.rpc('get_all_users');

  // Get users who have access to this account
  const { data: accessData } = await supabase
    .from('account_access')
    .select(`
      user_id,
      profiles:user_id (
        id,
        username,
        full_name,
        email,
        role
      )
    `)
    .eq('account_id', accountId);

  const usersWithAccess = accessData?.map((item: any) => item.profiles) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/accounts">
          <Button variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to accounts
          </Button>
        </Link>
      </div>

      <div>
        <h1 className="text-3xl font-display font-bold text-navy">Manage Access</h1>
        <p className="text-muted-foreground">
          Control which users can view and manage this trading account
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Account Name</p>
              <p className="font-medium">{account.account_name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Account Number</p>
              <p className="font-medium">#{account.account_number}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Broker</p>
              <p className="font-medium">{account.broker}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Server</p>
              <p className="font-medium">{account.server}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <ManageAccountAccessForm
        accountId={accountId}
        allUsers={allUsers || []}
        usersWithAccess={usersWithAccess}
      />
    </div>
  );
}
