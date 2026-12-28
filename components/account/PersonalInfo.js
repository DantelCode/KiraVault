'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Avatar from '@/components/ui/Avatar';
import Modal from '@/components/ui/Modal';
import PageHeader from '@/components/ui/PageHeader';
import SkButton from '@/components/sakuga/SkButton';
import SkInput from '@/components/sakuga/SkInput';
import { useRequireAuth } from '@/context/auth';
import { notifyToast } from '@/lib/notifications';

const profileFields = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name', maxLength: 100 },
  { name: 'username', label: 'Username', type: 'text', autoComplete: 'username', maxLength: 24 },
  { name: 'email', label: 'Contact email', type: 'email', autoComplete: 'email', maxLength: 254 },
];

export default function PersonalInfo() {
  const router = useRouter();
  const { user, ready, profileError, setUser, signOut, deleteUser } = useRequireAuth();
  const [draft, setDraft] = useState({ name: '', username: '', email: '' });
  const [draftUserId, setDraftUserId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!user) return;
    setDraft({ name: user.name || '', username: user.username || '', email: user.email || '' });
    setDraftUserId(user.id);
    setSaveError('');
  }, [user?.id, user?.name, user?.username, user?.email]);

  if (!ready || !user || draftUserId !== user.id) return <div className="container container--narrow" />;

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      await setUser(draft);
      notifyToast('Profile saved to your KiraVault account.');
    } catch (error) {
      setSaveError(error.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteUser();
      notifyToast('Account deleted successfully.');
      await signOut();
      router.push('/');
    } catch (error) {
      setDeleteError(error.message || 'Could not delete your account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container container--narrow profile-page">
      <PageHeader title="Your profile" />

      <section className="profile-hero">
        <div className="profile-hero__identity">
          <Avatar name={user.name} size={56} />
          <div>
            <p className="profile-eyebrow">KIRAVAULT ACCOUNT</p>
            <h1>{user.name || 'Your profile'}</h1>
            <p className="muted">@{user.username || 'username'}</p>
          </div>
        </div>
        <span className="profile-hero__email">
          <span className="profile-status-dot" aria-hidden="true" />
          Signed in securely
        </span>
      </section>

      <form className="card profile-card profile-edit-form" onSubmit={saveProfile}>
        <div className="profile-section-heading">
          <div>
            <p className="profile-eyebrow">PERSONAL DETAILS</p>
            <h2>Manage your information</h2>
          </div>
        </div>
        <p className="muted profile-form-intro">Your credentials are stored securely by KiraVault.</p>

        <div className="profile-fields">
          {profileFields.map((field) => (
            <label className="profile-field" key={field.name}>
              <span>{field.label}</span>
              <SkInput
                label={field.label}
                type={field.type}
                autoComplete={field.autoComplete}
                maxLength={field.maxLength}
                required
                defaultValue={draft[field.name]}
                onValueChange={(value) => setDraft((current) => ({ ...current, [field.name]: value }))}
              />
              {field.name === 'username' && <small>3–24 letters, numbers, or underscores.</small>}
              {field.name === 'email' && <small>Used for contact and order updates; changing this does not change your sign-in email.</small>}
            </label>
          ))}
        </div>

        {(profileError || saveError) && (
          <p className="form-error" role="alert">{saveError || profileError}</p>
        )}
        <div className="profile-form-actions">
          <SkButton type="submit" disabled={saving || Boolean(profileError)}>
            {saving ? 'Saving…' : 'Save changes'}
          </SkButton>
        </div>
      </form>

      <section className="profile-danger">
        <div>
          <p className="profile-eyebrow">SESSION</p>
          <h2>Finished for now?</h2>
        </div>
        <div className="profile-actions">
          <SkButton variant="secondary" onClick={handleSignOut}>Sign out</SkButton>
          <button type="button" className="danger-link" onClick={() => { setDeleteError(''); setConfirmDelete(true); }}>
            Delete account
          </button>
        </div>
      </section>

      <Modal open={confirmDelete} onClose={() => !deleting && setConfirmDelete(false)} title="Delete your account?">
        <p>This removes your KiraVault profile and Clerk sign-in account. Order, payment, and audit records may be retained when required for legal or accounting purposes. This cannot be undone.</p>
        {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
        <div className="row">
          <SkButton onClick={handleDelete} disabled={deleting}>{deleting ? 'Deleting…' : 'Yes, delete it'}</SkButton>
          <SkButton variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>
            Keep my account
          </SkButton>
        </div>
      </Modal>
    </div>
  );
}
