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
  const [photo, setPhoto] = useState<File | null>(null);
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
      const nameResult = await authClient.updateUser({
        name: name.trim(),
      });

      if (nameResult.error) {
        throw new Error(nameResult.error.message || 'Name update failed');
      }

      if (photo) {
        const formData = new FormData();
        formData.append('file', photo);

        const response = await fetch('/api/profile/avatar', {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (!response.ok || !result.imageUrl) {
          throw new Error(result.error || 'Photo upload failed');
        }

        const imageResult = await authClient.updateUser({
          image: result.imageUrl,
        });

        if (imageResult.error) {
          throw new Error(
            imageResult.error.message || 'Could not save profile photo',
          );
        }
      }

      toast.success(
        language === 'bn'
          ? 'প্রোফাইল আপডেট হয়েছে'
          : 'Profile updated successfully',
      );

      router.push('/profile');
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : language === 'bn'
            ? 'আপডেট করা যায়নি'
            : 'Could not update profile',
      );
    } finally {
      setBusy(false);
    }
  }

  if (isPending || !session) {
    return <div className="loading">{t('loading')}</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <h1>{t('updateInfo')}</h1>
        <p>{t('changeAccountName')}</p>
      </div>

      <form className="auth-card update-card" onSubmit={submit}>
        <div className="photo-upload-preview">
          {session.user.image ? (
            <img src={session.user.image} alt="Current profile" />
          ) : (
            <span>{session.user.name?.slice(0, 1) || '👤'}</span>
          )}
        </div>

        <label>
          {t('uploadPhoto')}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPhoto(e.target.files?.[0] || null)}
          />
          <small>{t('photoHelp')}</small>
        </label>

        {photo && (
          <p className="selected-photo">
            {language === 'bn' ? 'নির্বাচিত ফাইল:' : 'Selected file:'} {photo.name}
          </p>
        )}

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
