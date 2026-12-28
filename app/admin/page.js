import { redirect } from 'next/navigation';
import AdminConsole from '@/components/admin/AdminConsole';
import { requireAdmin } from '@/lib/server/admin';

export const metadata = { title: 'Admin dashboard' };

export default async function AdminPage() {
  const access = await requireAdmin();
  if (access.error?.status === 401) redirect('/signin?next=%2Fadmin');
  if (access.error) {
    const setupRequired = access.error.status === 503;
    return (
      <div className="container container--narrow">
        <section className="card">
          <h1>{setupRequired ? 'Admin setup required' : 'Administrator access required'}</h1>
          <p className="muted">
            {setupRequired
              ? 'Configure Clerk server and publishable keys to enable administration.'
              : 'This account does not have the admin role. Set role to "admin" on the matching user record in MongoDB.'}
          </p>
        </section>
      </div>
    );
  }
  return <AdminConsole />;
}
