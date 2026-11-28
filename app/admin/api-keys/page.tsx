import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function APIKeysPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-navy">API Keys</h1>
        <p className="text-muted-foreground">
          Manage API keys for MT5 EA authentication
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>API Key Management</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            API key management interface coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
