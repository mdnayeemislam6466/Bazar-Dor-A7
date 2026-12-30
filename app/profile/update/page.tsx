'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { useLanguage } from '@/components/LanguageProvider';
import toast from 'react-hot-toast';

export default function UpdateProfile() {
  const { data: session, isPending } = authClient.useSession();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { language, t } = useLanguage();

  useEffect(() => {
    if (session?.user.name) setName(session.user.name);
  }, [session]);

  useEffect(() => {
    if (!isPending && !session) {
      router.replace('/signin?callbackURL=%2Fprofile%2Fupdate');
    }
  }, [isPending, session, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim()) {
      return toast.error(
        language === 'bn' ? 'নাম লিখুন' : 'Please enter your name',
      );
    }

    setBusy(true);

    try {
      const res = await authClient.updateUser({ name: name.trim() });

      if (res.error) {
        toast.error(
          res.error.message ||
            (language === 'bn' ? 'আপডেট করা যায়নি' : 'Could not update profile'),
        );
      } else {
        toast.success(
          language === 'bn'
            ? 'প্রোফাইল আপডেট হয়েছে'
            : 'Profile updated successfully',
        );
        router.push('/profile');
        router.refresh();
      }
    } catch {
      toast.error(
        language === 'bn' ? 'আপডেট করা যায়নি' : 'Could not update profile',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <h1>{t('updateInfo')}</h1>
        <p>{t('changeAccountName')}</p>
      </div>

      <form className="auth-card update-card" onSubmit={submit}>
        <label>
          {t('name')}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('yourName')}
            required
          />
        </label>

        <button className="button full-button" disabled={busy}>
          {busy ? t('updating') : t('updateInfoButton')}
        </button>

        <Link className="back-home" href="/profile">
          {t('backToProfile')}
        </Link>
      </form>
    </div>
  );
}
