'use client';

import SkButton from '@/components/sakuga/SkButton';
import { ArrowUpIcon } from '@/components/icons';
import { useLocale } from '@/context/locale';

export default function BackToTop() {
  const { t } = useLocale();
  return (
    <div className="backtop">
      <SkButton variant="secondary" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
        <span className="backtop__label">
          <ArrowUpIcon size={16} /> {t('common.top')}
        </span>
      </SkButton>
    </div>
  );
}
