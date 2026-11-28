import { createClient } from '@/lib/supabase/server';
import { AddAccountForm } from '@/components/admin/add-account-form';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function AddAccountPage() {
  const supabase = await createClient();

  // Get all users for the assignment checkboxes
  const { data: users } = await supabase.rpc('get_all_users');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-display font-bold text-navy">Add trading account</h1>
        <p className="text-muted-foreground">
          Register an existing broker account and optionally grant viewers access.
        </p>
      </div>

      <AddAccountForm users={users || []} />
    </div>
  );
}
