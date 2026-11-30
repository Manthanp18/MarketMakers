'use client';

import { TableRow } from '@/components/ui/table';
import { useRouter } from 'next/navigation';
import { ReactNode } from 'react';
import { useLoading } from '@/components/providers/loading-provider';

interface ClickableAccountRowProps {
  accountId: string;
  children: ReactNode;
  isAdmin?: boolean;
}

export function ClickableAccountRow({ accountId, children, isAdmin = false }: ClickableAccountRowProps) {
  const router = useRouter();
  const { startLoading } = useLoading();

  const handleClick = () => {
    startLoading();
    const baseUrl = isAdmin ? '/admin' : '/dashboard';
    router.push(`${baseUrl}/accounts/${accountId}`);
  };

  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={handleClick}
    >
      {children}
    </TableRow>
  );
}
