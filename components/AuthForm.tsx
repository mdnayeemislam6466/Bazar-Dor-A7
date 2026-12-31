'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { useLanguage } from '@/components/LanguageProvider';
import toast from 'react-hot-toast';

export default function AuthForm({ mode }: { mode: 'signin' | 'signup' }) {
  const router = useRouter();
  const search = useSearchParams();
  const { t, language } = useLanguage();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);

  const verificationPending = search.get('verification') === 'pending';
  const signup = mode === 'signup';

  async function submit(e: React.FormEvent) {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error(t('emailPasswordRequired'));
      return;
    }

    if (signup && !name.trim()) {
      toast.error(t('nameRequired'));
      return;
    }

    if (password.length < 8) {
      toast.error(t('passwordMinLength'));
      return;
    }

    setBusy(true);

    try {
      const result = signup
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({
            email,
            password,
            callbackURL: search.get('callbackURL') || '/',
          });

      if (result.error) {
        toast.error(result.error.message || t('requestFailed'));
        return;
      }

      if (signup) {
        toast.success(t('accountCreated'));
        router.push('/signin?verification=pending');
      } else {
        toast.success(t('signinSuccess'));
        router.push(search.get('callbackURL') || '/');
        router.refresh();
      }
    } catch {
      toast.error(t('somethingWentWrong'));
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!email.trim()) {
      toast.error(t('enterEmailFirst'));
      return;
    }

    setSendingVerification(true);

    try {
      const result = await authClient.sendVerificationEmail({
        email: email.trim(),
        callbackURL: '/signin',
      });

      if (result.error) {
        toast.error(result.error.message || t('emailSendFailed'));
        return;
      }

      toast.success(t('emailSent'));
    } catch {
      toast.error(t('emailSendFailed'));
    } finally {
      setSendingVerification(false);
    }
  }

  async function social(provider: 'google' | 'github') {
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: search.get('callbackURL') || '/',
      });

      if (result.error) {
        toast.error(
          result.error.message ||
            (language === 'bn'
              ? 'সোশ্যাল লগইন ব্যর্থ হয়েছে'
              : 'Social login failed'),
        );
      }
    } catch {
      toast.error(
        language === 'bn'
          ? 'সোশ্যাল লগইন ব্যর্থ হয়েছে। OAuth সেটিংস পরীক্ষা করুন।'
          : 'Social login failed. Please check OAuth settings.',
      );
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-title">
        <h1>{signup ? t('createAccount') : t('signin')}</h1>
        <p>{signup ? t('signupDescription') : t('signinDescription')}</p>
      </div>

      <form className="auth-card" onSubmit={submit}>
        {signup && (
          <label>
            {t('name')}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
              autoComplete="name"
            />
          </label>
        )}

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

        {!signup && verificationPending && (
          <div className="verification-notice">
            <p>
              {language === 'bn'
                ? 'আপনার ইমেইল যাচাই করা এখনো বাকি। ইমেইল লিখে নিচের বাটনে ক্লিক করে Verification Link আবার পাঠাতে পারবেন।'
                : 'Your email is not verified yet. Enter your email and click below to resend the verification link.'}
            </p>

            <button
              type="button"
              className="social-button"
              onClick={resendVerification}
              disabled={sendingVerification}
            >
              {sendingVerification
                ? t('sending')
                : t('resendVerification')}
            </button>
          </div>
        )}

        {!signup && (
          <div className="auth-forgot-password">
            <Link href="/forgot-password">{t('forgotPassword')}</Link>
          </div>
        )}

        <label>
          {t('password')}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            autoComplete={signup ? 'new-password' : 'current-password'}
            required
            minLength={8}
          />
        </label>

        <button className="button full-button" disabled={busy}>
          {busy
            ? t('loading')
            : signup
              ? t('createAccount')
              : t('signin')}
        </button>

        <div className="or-divider">
          <span>{t('or')}</span>
        </div>

        <div className="social-row">
          <button
            type="button"
            className="social-button"
            onClick={() => social('google')}
          >
            <b className="google-g">G</b> {t('continueGoogle')}
          </button>

          <button
            type="button"
            className="social-button"
            onClick={() => social('github')}
          >
            ◉ {t('continueGithub')}
          </button>
        </div>

        <p className="auth-switch">
          {signup ? t('haveAccount') : t('noAccount')}{' '}
          <Link href={signup ? '/signin' : '/signup'}>
            {signup ? t('signinHere') : t('signupHere')}
          </Link>
        </p>
      </form>

      <Link className="back-home" href="/">
        ← {t('returnHome')}
      </Link>
    </div>
  );
}
