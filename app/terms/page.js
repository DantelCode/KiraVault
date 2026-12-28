import LegalPage from '@/components/ui/LegalPage';
import { terms, termsIntro } from '@/lib/content/terms';

export const metadata = { title: 'Terms & Conditions' };

export default function TermsPage() {
  return <LegalPage title="Terms & Conditions" intro={termsIntro} sections={terms} />;
}
