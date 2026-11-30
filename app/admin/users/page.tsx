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
import { EditUserDialog } from '@/components/admin/edit-user-dialog';
import { UserActionsMenu } from '@/components/admin/user-actions-menu';
import Link from 'next/link';

export default async function UsersPage() {
  const supabase = await createClient();

  // Use RPC function that bypasses RLS
  const { data: users } = await supabase.rpc('get_all_users');

  // Get current user to prevent self-actions
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">Users</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Manage user accounts and permissions
          </p>
        </div>
        <CreateUserDialog />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl">All Users</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {users && users.length > 0 ? (
            <div className="min-w-[900px]">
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
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <EditUserDialog
                          userId={userData.id}
                          username={userData.username}
                          fullName={userData.full_name}
                          email={userData.email}
                        />
                        <Link href={`/admin/users/${userData.id}/manage`}>
                          <Button variant="outline" size="sm">
                            Manage accounts
                          </Button>
                        </Link>
                        <UserActionsMenu
                          userId={userData.id}
                          username={userData.username}
                          role={userData.role}
                          isActive={userData.is_active}
                          isCurrentUser={userData.id === user?.id}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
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
