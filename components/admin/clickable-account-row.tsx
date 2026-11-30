'use client';

import { TableRow } from '@/components/ui/table';
import { useRouter } from 'next/navigation';
import { ReactNode } from 'react';

interface ClickableAccountRowProps {
  accountId: string;
  children: ReactNode;
  isAdmin?: boolean;
}

export function ClickableAccountRow({ accountId, children, isAdmin = false }: ClickableAccountRowProps) {
  const router = useRouter();

  const handleClick = () => {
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
