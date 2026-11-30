import { getDashboardSettings } from '@/app/actions/settings';
import { SettingsForm } from '@/components/admin/settings-form';

export default async function AdminSettingsPage() {
  const settings = await getDashboardSettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-navy">Settings</h1>
        <p className="text-sm md:text-base text-muted-foreground">
          Configure platform settings and preferences
        </p>
      </div>
      <SettingsForm initialSettings={settings} />
    </div>
  );
}
