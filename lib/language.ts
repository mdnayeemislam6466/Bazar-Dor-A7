import { cookies } from 'next/headers';
import type { Language } from '@/lib/i18n';
import { LANGUAGE_COOKIE } from '@/lib/language-constants';

export { LANGUAGE_COOKIE };

export async function getLanguage(): Promise<Language> {
  const cookieStore = await cookies();
  const language = cookieStore.get(LANGUAGE_COOKIE)?.value;

  return language === 'en' ? 'en' : 'bn';
}
