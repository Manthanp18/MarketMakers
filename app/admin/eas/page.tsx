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
import { Plus } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/format';
import Link from 'next/link';

export default async function EAsPage() {
  const supabase = await createClient();

  const { data: eas } = await supabase
    .from('eas')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-navy">Expert Advisors</h1>
          <p className="text-muted-foreground">
            Manage EA products and listings
          </p>
        </div>
        <Link href="/admin/eas/new">
          <Button className="bg-orange hover:bg-orange-600">
            <Plus className="mr-2 h-4 w-4" />
            Add EA
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Expert Advisors</CardTitle>
        </CardHeader>
        <CardContent>
          {eas && eas.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Performance</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eas.map((ea) => (
                  <TableRow key={ea.id}>
                    <TableCell className="font-medium">
                      <div>
                        <div>{ea.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {ea.slug}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {ea.price ? formatCurrency(ea.price) : 'TBD'}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {ea.manual_total_profit && (
                          <div className="text-profit">
                            {formatCurrency(ea.manual_total_profit)}
                          </div>
                        )}
                        {ea.manual_win_rate && (
                          <div className="text-muted-foreground">
                            {ea.manual_win_rate}% win rate
                          </div>
                        )}
                        {!ea.manual_total_profit && !ea.manual_win_rate && (
                          <span className="text-muted-foreground">N/A</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={ea.is_published ? 'default' : 'outline'}
                        className={ea.is_published ? 'bg-profit' : ''}
                      >
                        {ea.is_published ? 'Published' : 'Draft'}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(ea.created_at)}</TableCell>
                    <TableCell>
                      <Link href={`/admin/eas/${ea.id}/edit`}>
                        <Button variant="outline" size="sm">
                          Edit
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                No Expert Advisors yet
              </p>
              <Link href="/admin/eas/new">
                <Button className="bg-orange hover:bg-orange-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Your First EA
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
