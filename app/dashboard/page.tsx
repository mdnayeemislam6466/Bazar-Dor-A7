import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect('/signin?callbackURL=%2Fdashboard');

  const language = await getLanguage();

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <h1>{translate(language, 'dashboard')}</h1>
        <p>{translate(language, 'profileInfo')}</p>
      </div>

      <section className="profile-card dashboard-user-card">
        <div className="profile-avatar">
          {session.user.image ? (
            <img src={session.user.image} alt="Profile" />
          ) : (
            session.user.name?.slice(0, 1) || '👤'
          )}
        </div>

        <div className="profile-user">
          <h2>{session.user.name}</h2>
          <p>{session.user.email}</p>
        </div>
      </section>

      <section className="profile-card dashboard-links">
        <h2>{translate(language, 'myProfile')}</h2>
        <Link className="button full-button" href="/profile">
          👤 {translate(language, 'myProfile')}
        </Link>
        <Link className="button-outline" href="/profile/update">
          ✏️ {translate(language, 'updateInfo')}
        </Link>
        <Link className="back-home" href="/">
          {translate(language, 'returnHome')}
        </Link>
      </section>
    </div>
  );
}
