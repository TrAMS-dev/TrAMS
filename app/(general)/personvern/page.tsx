import type { Metadata } from 'next';
import { Link } from '@chakra-ui/react';
import HeroImage from '@/components/HeroImage';
import PreloadHeroImage from '@/components/PreloadHeroImage';
import { PageContainer } from '@/components/PageContainer';
import { ContentCard } from '@/components/ContentCard';
import { BodyText, RichText } from '@/components/Typography';
import { client } from '@/sanity/lib/client';
import { getPageHero } from '@/sanity/lib/pageHero';
import { PRIVACY_PAGE_QUERY } from '@/sanity/lib/queries';
import { formatNorwegianDate } from '@/sanity/lib/date';

export const metadata: Metadata = {
    title: 'Personvern',
    description: 'Slik behandler Trondheim Akuttmedisinske Studentforening (TrAMS) personopplysningene dine.',
};

const HERO_IMAGE = '/assets/images/gruppebilde.jpg';

export default async function PersonvernPage() {
    const [hero, privacy] = await Promise.all([
        getPageHero('personvern'),
        client.fetch(PRIVACY_PAGE_QUERY).catch((error) => {
            console.error('Error fetching privacy page:', error);
            return null;
        }),
    ]);

    const hasContent = !!privacy?.content?.length;

    return (
        <>
            <PreloadHeroImage imageUrl={HERO_IMAGE} />
            <HeroImage imageUrl={HERO_IMAGE} heading={hero.heading} text={hero.text} />
            <PageContainer narrow>
                <ContentCard>
                    {hasContent ? (
                        <>
                            {privacy.lastUpdated && (
                                <BodyText color="gray.500">
                                    Sist oppdatert {formatNorwegianDate(privacy.lastUpdated)}
                                </BodyText>
                            )}
                            <RichText value={privacy.content} />
                        </>
                    ) : (
                        // Shown until the board has published the policy in Sanity.
                        <BodyText mb={0}>
                            Trondheim Akuttmedisinske Studentforening (TrAMS) er behandlingsansvarlig
                            for personopplysningene vi samler inn på denne nettsiden. Den fullstendige
                            personvernerklæringen kommer snart. Har du spørsmål om personvern, eller
                            vil du se, rette eller slette opplysningene vi har om deg, send en e-post
                            til{' '}
                            <Link href="mailto:web@trams.no" color="var(--color-primary)">
                                web@trams.no
                            </Link>
                            .
                        </BodyText>
                    )}
                </ContentCard>
            </PageContainer>
        </>
    );
}
