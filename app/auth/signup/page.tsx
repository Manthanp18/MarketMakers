import { redirect } from 'next/navigation';

// Signup is disabled - redirect to login
export default function SignupPage() {
  redirect('/auth/login');
}
