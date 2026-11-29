'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { assignAccountToUser, removeAccountAccess } from '@/app/actions/accounts';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

interface User {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: string;
}

interface ManageAccountAccessFormProps {
  accountId: string;
  allUsers: User[];
  usersWithAccess: User[];
}

export function ManageAccountAccessForm({
  accountId,
  allUsers,
  usersWithAccess,
}: ManageAccountAccessFormProps) {
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const availableUsers = allUsers.filter(
    (user) => !usersWithAccess.some((assignedUser) => assignedUser.id === user.id)
  );

  async function handleAssign() {
    if (!selectedUser) return;

    setLoading(true);
    setError('');

    const result = await assignAccountToUser(accountId, selectedUser);

    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    setSelectedUser('');
    setLoading(false);
    router.refresh();
  }

  async function handleRemove(userId: string) {
    setLoading(true);
    setError('');

    const result = await removeAccountAccess(accountId, userId);

    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    setLoading(false);
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Grant Access</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">User</label>
            {availableUsers.length > 0 ? (
              <Select
                value={selectedUser}
                onValueChange={(value) => setSelectedUser(value || '')}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a user to grant access" />
                </SelectTrigger>
                <SelectContent>
                  {availableUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name} (@{user.username})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-muted-foreground">
                All users already have access to this account
              </p>
            )}
          </div>

          <Button
            onClick={handleAssign}
            disabled={!selectedUser || loading}
            className="w-full"
          >
            {loading ? 'Granting access...' : 'Grant access'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Users with Access ({usersWithAccess.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {usersWithAccess.length > 0 ? (
            <div className="space-y-2">
              {usersWithAccess.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg border"
                >
                  <div>
                    <div className="font-medium">{user.full_name}</div>
                    <div className="text-sm text-muted-foreground">
                      @{user.username} · {user.email}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(user.id)}
                    disabled={loading}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              No users have access to this account yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
