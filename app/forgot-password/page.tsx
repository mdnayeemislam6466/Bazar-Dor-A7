'use client';

import Link from 'next/link';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { useLanguage } from '@/components/LanguageProvider';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const { t, language } = useLanguage();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!email.trim()) {
      toast.error(t('enterEmailFirst'));
      return;
    }

    setBusy(true);

    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (result.error) {
        toast.error(result.error.message || t('emailSendFailed'));
        return;
      }

      toast.success(
        language === 'bn'
          ? 'পাসওয়ার্ড পরিবর্তনের লিংক আপনার ইমেইলে পাঠানো হয়েছে।'
          : 'Password reset link sent to your email.',
      );
    } catch {
      toast.error(t('emailSendFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-title">
        <h1>{t('forgotPassword')}</h1>
        <p>
          {language === 'bn'
            ? 'আপনার অ্যাকাউন্টের ইমেইল লিখুন। আমরা পাসওয়ার্ড পরিবর্তনের লিংক পাঠাব।'
            : 'Enter your account email. We will send you a password reset link.'}
        </p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        <label>
          {t('email')}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </label>

        <button className="button full-button" disabled={busy}>
          {busy ? t('sending') : t('sendResetLink')}
        </button>

        <p className="auth-switch">
          <Link href="/signin">{t('signinHere')}</Link>
        </p>
      </form>

      <Link className="back-home" href="/">
        ← {t('returnHome')}
      </Link>
    </div>
  );
}
