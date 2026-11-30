'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Edit } from 'lucide-react';
import { updateUser } from '@/app/actions/users';

interface EditUserDialogProps {
  userId: string;
  username: string;
  fullName: string | null;
  email: string;
}

export function EditUserDialog({ userId, username, fullName, email }: EditUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError('');

    const result = await updateUser(userId, formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      setOpen(false);
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Edit className="h-4 w-4 mr-2" />
        Edit Details
      </Button>
      <DialogContent className="sm:max-w-[425px]">
        <form action={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit User Details</DialogTitle>
            <DialogDescription>
              Update user information. Username cannot be changed.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
            <div className="grid gap-2">
              <label htmlFor="username" className="text-sm font-medium">
                Username
              </label>
              <Input
                id="username"
                name="username"
                value={username}
                disabled
                className="bg-gray-100"
              />
              <p className="text-xs text-muted-foreground">
                Username cannot be changed
              </p>
            </div>
            <div className="grid gap-2">
              <label htmlFor="full_name" className="text-sm font-medium">
                Full Name
              </label>
              <Input
                id="full_name"
                name="full_name"
                placeholder="John Doe"
                defaultValue={fullName || ''}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email (Internal)
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={email}
                disabled
                className="bg-gray-100"
              />
              <p className="text-xs text-muted-foreground">
                Email is auto-generated and cannot be changed
              </p>
            </div>
            <div className="grid gap-2">
              <label htmlFor="new_password" className="text-sm font-medium">
                New Password (Optional)
              </label>
              <Input
                id="new_password"
                name="new_password"
                type="password"
                placeholder="Leave empty to keep current password"
                minLength={8}
              />
              <p className="text-xs text-muted-foreground">
                Minimum 8 characters. Leave empty to keep current password.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              className="bg-orange hover:bg-orange-600"
              loading={loading}
            >
              Update User
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
