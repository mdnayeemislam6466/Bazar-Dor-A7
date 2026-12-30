import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';

export default async function ProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect('/signin?callbackURL=%2Fprofile');

  const language = await getLanguage();

  return (
    <div className="profile-page">
      <div className="profile-heading">
        <h1>{translate(language, 'myProfile')}</h1>
        <p>{translate(language, 'profileInfo')}</p>
      </div>

      <section className="profile-card">
        <div className="profile-avatar">
          {session.user.name?.slice(0, 1) || '👤'}
        </div>

        <div className="profile-user">
          <h2>{session.user.name}</h2>
          <p>{session.user.email}</p>
        </div>

        <Link className="button-outline" href="/profile/update">
          {translate(language, 'updateInfo')}
        </Link>
      </section>

      <section className="profile-card profile-info">
        <h2>{translate(language, 'information')}</h2>

        <p>
          <span>{translate(language, 'name')}</span>
          <strong>{session.user.name}</strong>
        </p>

        <p>
          <span>{translate(language, 'email')}</span>
          <strong>{session.user.email}</strong>
        </p>

        <Link className="button full-button" href="/profile/update">
          {translate(language, 'update')}
        </Link>
      </section>
    </div>
  );
}
