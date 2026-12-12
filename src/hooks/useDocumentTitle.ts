import { useEffect } from 'react';
import { useI18n } from '../i18n/context';

export function useDocumentTitle(title?: string): void {
  const { t } = useI18n();
  useEffect(() => {
    document.title = title
      ? `${title} — ${t.meta.siteName}`
      : `${t.meta.siteName} — ${t.meta.signature}`;
  }, [title, t]);
}
