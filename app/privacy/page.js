import LegalPage from '@/components/ui/LegalPage';
import { privacy, privacyIntro } from '@/lib/content/privacy';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" intro={privacyIntro} sections={privacy} />;
}
