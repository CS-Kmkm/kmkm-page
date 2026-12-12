import { ProfileInfo } from '@/types';
import type { Locale } from '@/lib/i18n/messages';
import ProfileSection from '@/components/ui/ProfileSection';
import SocialLinks from '@/components/ui/SocialLinks';

interface HeroSectionProps {
  profile: ProfileInfo;
  locale?: Locale;
}

export default function HeroSection({ profile, locale = 'ja' }: HeroSectionProps) {
  return (
    <section className="py-4 sm:py-6 lg:py-7">
      {/* The country is the one profile field left out: it repeats what the affiliation already
          says and would cost the compact hero a whole line on a phone. */}
      <ProfileSection
        profile={profile}
        showLocation={false}
        locale={locale}
        className="mb-0 sm:mb-1"
      >
        <SocialLinks
          socialLinks={profile.socialLinks}
          showLabels={true}
          orientation="horizontal"
          locale={locale}
          className="mt-2 sm:mt-3"
        />
      </ProfileSection>
    </section>
  );
}
