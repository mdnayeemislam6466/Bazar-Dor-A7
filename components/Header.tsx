'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { categories, fallbackProducts } from '@/lib/products';
import { useLanguage } from '@/components/LanguageProvider';
import { getProductName, getProductUnit } from '@/lib/product-translations';
import toast from 'react-hot-toast';

const categoryNames: Record<string, string> = {
  chal: 'Rice',
  dal: 'Lentils',
  tel: 'Oil',
  shobji: 'Vegetables',
  mach: 'Fish',
  mangsho: 'Meat',
  'dim-dudh': 'Eggs & Dairy',
  moshla: 'Spices',
};


function FlagIcon({ country }: { country: 'US' | 'BD' }) {
  if (country === 'BD') {
    return (
      <svg className="language-flag-svg" viewBox="0 0 60 36" role="img" aria-label="Bangladesh flag">
        <rect width="60" height="36" rx="2" fill="#006A4E" />
        <circle cx="27" cy="18" r="10" fill="#F42A41" />
      </svg>
    );
  }

  return (
    <svg className="language-flag-svg" viewBox="0 0 60 36" role="img" aria-label="United States flag">
      <rect width="60" height="36" rx="2" fill="#FFFFFF" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={i * 36 / 13 * 2} width="60" height={36 / 13} fill="#B22234" />
      ))}
      <rect width="25" height="19.4" fill="#3C3B6E" />
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 6 }, (_, col) => (
          <circle
            key={row + '-' + col}
            cx={2.5 + col * 4}
            cy={2.2 + row * 3.7}
            r="0.8"
            fill="#FFFFFF"
          />
        ))
      )}
    </svg>
  );
}

export default function Header() {
  const path = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [menu, setMenu] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [languageMenu, setLanguageMenu] = useState(false);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    let active = true;

    setIsAdmin(false);

    if (!session?.user?.id) {
      return () => {
        active = false;
      };
    }

    fetch('/api/admin/access', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return false;
        const data = await response.json();
        return data.authorized === true;
      })
      .then((authorized) => {
        if (active) setIsAdmin(authorized);
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      });

    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  const ticker = [...fallbackProducts].slice(0, 8);

  const numberFormat = new Intl.NumberFormat(
    language === 'bn' ? 'bn-BD' : 'en-US',
    { maximumFractionDigits: 2 },
  );

  async function signOut() {
    await authClient.signOut();
    toast.success(
      language === 'bn'
        ? 'সাইন আউট সম্পন্ন হয়েছে'
        : 'Signed out successfully',
    );
    setMenu(false);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="site-header">
      <div className="topbar wrap">
        <Link className="brand" href="/">
          <span className="brand-mark">🛒</span>
          <span>
            <b>{language === 'bn' ? 'বাজার দর' : 'Bazar Dor'}</b>
            <small>
              {language === 'bn'
                ? 'শনিবার, ১০ অক্টোবর, ২০২৬'
                : 'Saturday, October 10, 2026'}
            </small>
          </span>
        </Link>

        <div className="auth-actions">
          <div className="language-wrap">
            <button
              type="button"
              className="language-button"
              onClick={() => setLanguageMenu(!languageMenu)}
              aria-label={t('language')}
              aria-expanded={languageMenu}
              title={t('language')}
            >
              <FlagIcon country={language === 'bn' ? 'BD' : 'US'} />
              <span className="language-label">
                {language === 'bn' ? 'বাংলা' : 'English'}
              </span>
              <span className="language-arrow">{languageMenu ? '⌃' : '⌄'}</span>
            </button>

            {languageMenu && (
              <div className="language-dropdown">
                <button
                  type="button"
                  className={language === 'bn' ? 'language-option selected' : 'language-option'}
                  onClick={() => {
                    setLanguage('bn');
                    setLanguageMenu(false);
                  }}
                >
                  <FlagIcon country="BD" /> বাংলা
                  {language === 'bn' && <span className="language-check">✓</span>}
                </button>
                <button
                  type="button"
                  className={language === 'en' ? 'language-option selected' : 'language-option'}
                  onClick={() => {
                    setLanguage('en');
                    setLanguageMenu(false);
                  }}
                >
                  <FlagIcon country="US" /> English
                  {language === 'en' && <span className="language-check">✓</span>}
                </button>
              </div>
            )}
          </div>

          {session?.user ? (
            <div className="user-wrap">
              <button className="user-button" onClick={() => setMenu(!menu)}>
                <span className="avatar">
                  {session.user.image ? (
                    <img src={session.user.image} alt="Profile" />
                  ) : (
                    session.user.name?.slice(0, 1) || '👤'
                  )}
                </span>
                <span>{session.user.name || t('myAccount')}</span>
                <span>⌄</span>
              </button>

              {menu && (
                <div className="user-menu">
                  <b>{session.user.name}</b>
                  <small>{session.user.email}</small>
                  <Link href="/profile" onClick={() => setMenu(false)}>
                    👤 {t('myProfile')}
                  </Link>
                  {isAdmin && (
                    <Link href="/admin" onClick={() => setMenu(false)}>
                      📊 {t('dashboard')}
                    </Link>
                  )}
                  <button className="signout" onClick={signOut}>
                    ↪ {t('signout')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link className="signin-link" href="/signin">
                {t('signin')}
              </Link>
              <Link className="button button-small" href="/signup">
                {t('signup')}
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="category-nav">
        <div className="wrap nav-inner">
          <Link
            className={path === '/' ? 'nav-link active' : 'nav-link'}
            href="/"
          >
            ⌂ {t('home')}
          </Link>

          {categories.map((c) => (
            <Link
              key={c.slug}
              className={
                path === `/category/${c.slug}`
                  ? 'nav-link active'
                  : 'nav-link'
              }
              href={`/category/${c.slug}`}
            >
              {c.emoji}{' '}
              {language === 'bn' ? c.name : categoryNames[c.slug] || c.name}
            </Link>
          ))}
        </div>
      </nav>

      <div
        className="ticker"
        aria-label={
          language === 'bn' ? 'বাজার দর পরিবর্তন' : 'Market price changes'
        }
      >
        <div className="ticker-track">
          {[...ticker, ...ticker].map((p, i) => (
            <span className="ticker-item" key={`${p.id}-${i}`}>
              {p.emoji} {getProductName(p, language)}{' '}
              <b>
                {numberFormat.format(p.price)} {t('taka')}/
                {getProductUnit(p.unit, language).replace(/^per /, '')}
              </b>{' '}
              <strong
                className={
                  p.change > 0 ? 'down' : p.change < 0 ? 'up' : 'flat'
                }
              >
                {p.change > 0 ? '▲' : p.change < 0 ? '▼' : '—'}{' '}
                {numberFormat.format(Math.abs(p.change))}%
              </strong>
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}
