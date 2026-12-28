import { redirect } from 'next/navigation';

export const metadata = { title: 'Your profile' };

export default function ManageAccountPage() {
  redirect('/account');
}
