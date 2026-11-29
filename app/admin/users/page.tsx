import { createClient } from '@/lib/supabase/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { CreateUserDialog } from '@/components/admin/create-user-dialog';
import { UserActionsMenu } from '@/components/admin/user-actions-menu';
import Link from 'next/link';

export default async function UsersPage() {
  const supabase = await createClient();

  // Use RPC function that bypasses RLS
  const { data: users, error } = await supabase.rpc('get_all_users');

  console.log('Users query result:', { users, error, count: users?.length });

  // Get current user to prevent self-actions
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-navy">Users</h1>
          <p className="text-muted-foreground">
            Manage user accounts and permissions
          </p>
        </div>
        <CreateUserDialog />
      </div>

      {/* Debug info */}
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
        <p className="text-sm">
          <strong>Debug:</strong> Found {users?.length || 0} users
          {error && <span className="text-red-600 ml-2">Error: {error.message}</span>}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          {users && users.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Accounts</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((userData: any) => (
                  <TableRow key={userData.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{userData.full_name || userData.username}</div>
                        <div className="text-sm text-muted-foreground">@{userData.username}</div>
                      </div>
                    </TableCell>
                    <TableCell>{userData.email}</TableCell>
                    <TableCell>
                      <Badge
                        variant={userData.role === 'admin' ? 'default' : 'outline'}
                        className={userData.role === 'admin' ? 'bg-orange' : ''}
                      >
                        {userData.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={userData.is_active ? 'default' : 'outline'}
                        className={userData.is_active ? 'bg-profit' : 'bg-gray-400'}
                      >
                        {userData.is_active ? 'Active' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{userData.account_count || 0}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Link href={`/admin/users/${userData.id}/manage`}>
                        <Button variant="outline" size="sm">
                          Manage accounts
                        </Button>
                      </Link>
                      <Button variant="outline" size="sm">
                        P&L report
                      </Button>
                      <UserActionsMenu
                        userId={userData.id}
                        username={userData.username}
                        role={userData.role}
                        isActive={userData.is_active}
                        isCurrentUser={userData.id === user?.id}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No users found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
