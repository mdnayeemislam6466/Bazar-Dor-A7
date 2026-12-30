import { Suspense } from 'react';
import AuthForm from '@/components/AuthForm';
import { getLanguage } from '@/lib/language';
import { translate } from '@/lib/i18n';

export default async function SignUpPage() {
  const language = await getLanguage();

  return (
    <Suspense
      fallback={
        <div className="loading">
          {translate(language, 'loading')}…
        </div>
      }
    >
      <AuthForm mode="signup" />
    </Suspense>
  );
}
