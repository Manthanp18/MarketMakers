'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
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
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { MoreVertical, Edit, Users, Trash2, Loader2 } from 'lucide-react';
import { deleteTradingAccount } from '@/app/actions/accounts';
import Link from 'next/link';

interface AccountActionsMenuProps {
  accountId: string;
  accountName: string;
  accountNumber: number;
}

export function AccountActionsMenu({
  accountId,
  accountName,
  accountNumber,
}: AccountActionsMenuProps) {
  const router = useRouter();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);

    const result = await deleteTradingAccount(accountId);

    if (result.error) {
      alert('Error deleting account: ' + result.error);
      setDeleting(false);
      return;
    }

    setShowDeleteDialog(false);
    setDeleting(false);
    router.refresh();
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:pointer-events-none"
          disabled={deleting}
        >
          {deleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MoreVertical className="h-4 w-4" />
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <Link href={`/admin/accounts/${accountId}/manage`}>
            <DropdownMenuItem>
              <Users className="mr-2 h-4 w-4" />
              Manage Access
            </DropdownMenuItem>
          </Link>
          <Link href={`/admin/accounts/${accountId}/edit`}>
            <DropdownMenuItem>
              <Edit className="mr-2 h-4 w-4" />
              Edit Account
            </DropdownMenuItem>
          </Link>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-600"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Account
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Trading Account?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{accountName}</strong> (#{accountNumber})?
              <br />
              <br />
              This will permanently remove the account and all associated data, including:
              <ul className="list-disc list-inside mt-2">
                <li>All account snapshots</li>
                <li>All trade deals</li>
                <li>User access permissions</li>
                <li>API key</li>
              </ul>
              <br />
              <strong className="text-red-600">This action cannot be undone.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {deleting ? 'Deleting...' : 'Delete Account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
