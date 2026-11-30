// This page redirects to /dashboard/accounts
// The accounts page is the main dashboard for clients
import { redirect } from 'next/navigation';

export default function ClientOverviewPage() {
  redirect('/dashboard/accounts');
}
