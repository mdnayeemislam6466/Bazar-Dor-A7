'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { useLanguage } from '@/components/LanguageProvider';
import toast from 'react-hot-toast';

function ResetPasswordForm() {
  const { t, language } = useLanguage();
  const router = useRouter();
  const search = useSearchParams();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const token = search.get('token');

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!token) {
      toast.error(
        language === 'bn'
          ? 'Reset Link সঠিক নয় অথবা মেয়াদ শেষ হয়েছে।'
          : 'Invalid or expired reset link.',
      );
      return;
    }

    if (password.length < 8) {
      toast.error(t('passwordMinLength'));
      return;
    }

    if (password !== confirmPassword) {
      toast.error(
        language === 'bn'
          ? 'দুটি পাসওয়ার্ড মিলছে না।'
          : 'Passwords do not match.',
      );
      return;
    }

    setBusy(true);

    try {
      const result = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (result.error) {
        toast.error(result.error.message || t('requestFailed'));
        return;
      }

      toast.success(t('passwordResetSuccess'));
      router.push('/signin');
    } catch {
      toast.error(t('somethingWentWrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-title">
        <h1>{t('resetPassword')}</h1>
        <p>{t('resetPasswordDescription')}</p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <label>
          {t('newPassword')}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <label>
          {language === 'bn' ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'}
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <button className="button full-button" disabled={busy || !token}>
          {busy
            ? t('updating')
            : t('resetPassword')}
        </button>

        {!token && (
          <p className="auth-switch">
            {language === 'bn'
              ? 'নতুন Reset Link পেতে আবার চেষ্টা করুন।'
              : 'Request a new reset link to try again.'}{' '}
            <Link href="/forgot-password">{t('forgotPassword')}</Link>
          </p>
        )}
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="loading">Loading…</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
