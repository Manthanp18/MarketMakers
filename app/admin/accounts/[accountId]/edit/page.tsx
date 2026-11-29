import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EditAccountForm } from '@/components/admin/edit-account-form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { redirect } from 'next/navigation';

export default async function EditAccountPage({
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
        <h1 className="text-3xl font-display font-bold text-navy">Edit Trading Account</h1>
        <p className="text-muted-foreground">
          Update account details and configuration
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
        </CardHeader>
        <CardContent>
          <EditAccountForm account={account} />
        </CardContent>
      </Card>
    </div>
  );
}
