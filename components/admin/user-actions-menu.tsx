'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { MoreHorizontal, Shield, ShieldOff, UserX, Ban, CheckCircle, Loader2 } from 'lucide-react';
import { toggleUserRole, toggleUserStatus, deleteUser } from '@/app/actions/users';

interface UserActionsMenuProps {
  userId: string;
  username: string;
  role: string;
  isActive: boolean;
  isCurrentUser: boolean;
}

export function UserActionsMenu({
  userId,
  username,
  role,
  isActive,
  isCurrentUser,
}: UserActionsMenuProps) {
  const [loading, setLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  async function handleToggleRole() {
    setLoading(true);
    const result = await toggleUserRole(userId, role);
    if (result.error) {
      alert(result.error);
    }
    setLoading(false);
  }

  async function handleToggleStatus() {
    setLoading(true);
    const result = await toggleUserStatus(userId, isActive);
    if (result.error) {
      alert(result.error);
    }
    setLoading(false);
  }

  async function handleDelete() {
    setLoading(true);
    const result = await deleteUser(userId);
    if (result.error) {
      alert(result.error);
    }
    setShowDeleteDialog(false);
    setLoading(false);
  }

  if (isCurrentUser) {
    return (
      <div className="text-sm text-muted-foreground text-right">
        Current user
      </div>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="inline-flex items-center justify-center rounded-md h-8 w-8 p-0 hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-50 disabled:pointer-events-none"
          disabled={loading}
        >
          <span className="sr-only">Open menu</span>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MoreHorizontal className="h-4 w-4" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleToggleRole}>
            {role === 'admin' ? (
              <>
                <ShieldOff className="mr-2 h-4 w-4" />
                Demote to Client
              </>
            ) : (
              <>
                <Shield className="mr-2 h-4 w-4" />
                Promote to Admin
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleToggleStatus}>
            {isActive ? (
              <>
                <Ban className="mr-2 h-4 w-4" />
                Disable Account
              </>
            ) : (
              <>
                <CheckCircle className="mr-2 h-4 w-4" />
                Enable Account
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setShowDeleteDialog(true)}
            className="text-red-600"
          >
            <UserX className="mr-2 h-4 w-4" />
            Delete User
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete user <strong>{username}</strong>?
              This will permanently delete their account and all associated data
              including MT5 accounts, snapshots, and trades. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700"
            >
              {loading ? 'Deleting...' : 'Delete User'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
