import Link from 'next/link';
import { Box, Flex, Image, Text, Button, Stack, Link as ChakraLink } from '@chakra-ui/react';
import Navbar from '@/components/Navbar';
import {
  Ambulance, BookOpen, Calendar, GraduationCap, Handshake, HeartPulse, Info, Mail, MapPin, Megaphone, Stethoscope, Users,
  type LucideIcon,
} from 'lucide-react';
import { client } from '@/sanity/lib/client';
import { HOME_PAGE_QUERY } from '@/sanity/lib/queries';
import { HOME_BUTTON_DEFAULTS, isValidHomeButtonLink, type HomeButton, type HomeButtonIcon } from '@/sanity/lib/homeButtons';

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TrAMS | Trondheim Akuttmedisinske Studentforening",
  description: "TrAMS er Trondheims ledende tilbyder av førstehjelpskurs for bedrifter. Lær akuttmedisin, HLR og livreddende førstehjelp fra medisinstudenter ved NTNU. Book first aid course in Trondheim today.",
  keywords: ["førstehjelpskurs trondheim", "akuttmedisin", "HLR kurs trondheim", "first aid course trondheim", "førstehjelp bedrift", "TrAMS"],
  openGraph: {
    title: "TrAMS | Førstehjelpskurs Trondheim - Akuttmedisin og HLR",
    description: "TrAMS er Trondheims ledende tilbyder av førstehjelpskurs for bedrifter. Lær akuttmedisin, HLR og livreddende førstehjelp fra medisinstudenter.",
    url: "https://www.trams.no",
    images: [{ url: "/assets/images/gruppebilde_fly.jpg", width: 1200, height: 630, alt: "TrAMS førstehjelpskurs" }],
  },
}

const BUTTON_ICONS: Record<HomeButtonIcon, LucideIcon> = {
  users: Users,
  calendar: Calendar,
  heartPulse: HeartPulse,
  stethoscope: Stethoscope,
  ambulance: Ambulance,
  graduationCap: GraduationCap,
  bookOpen: BookOpen,
  info: Info,
  mail: Mail,
  handshake: Handshake,
  megaphone: Megaphone,
  mapPin: MapPin,
};

type HomePageData = Awaited<ReturnType<typeof fetchHomePage>>;

function fetchHomePage() {
  return client.fetch(HOME_PAGE_QUERY);
}

/** The buttons from Sanity's "Knapper" list, or the standard three while that list is empty. */
function homeButtons(data: HomePageData): (HomeButton & { key: string })[] {
  const fromSanity = (data?.buttons ?? [])
    .map((b) => ({ ...b, title: b.title?.trim() ?? '', link: b.link?.trim() ?? '' }))
    .filter((b) => b.title && isValidHomeButtonLink(b.link));
  if (fromSanity.length > 0) {
    return fromSanity.map((b) => ({
      key: b._key,
      title: b.title,
      subtitle: b.subtitle?.trim() || undefined,
      link: b.link,
      icon: (b.icon ?? undefined) as HomeButtonIcon | undefined,
      highlighted: b.highlighted ?? false,
    }));
  }
  return HOME_BUTTON_DEFAULTS.map((b) => ({ ...b, key: b.link }));
}

const plainButtonStyle = {
  p: { base: 2, sm: 4, lg: 8 },
  bg: 'whiteAlpha.200',
  backdropFilter: 'blur(10px)',
  border: '1px solid',
  borderColor: 'whiteAlpha.300',
  _hover: {
    bg: 'whiteAlpha.300',
    transform: 'translateY(-5px)',
    boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
  },
} as const;

const highlightedButtonStyle = {
  p: { base: 4, lg: 8 },
  bg: 'var(--color-primary)',
  boxShadow: '0 0 20px rgba(229, 62, 62, 0.4)',
  _hover: {
    bg: 'red.600',
    transform: 'scale(1.05)',
    boxShadow: '0 0 30px rgba(229, 62, 62, 0.6)',
  },
} as const;

export default async function Home() {
  const homePageData = await fetchHomePage();
  const videoUrl = homePageData?.videoUrl ?? undefined;
  const buttons = homeButtons(homePageData);
  return (
    <Box as="section" position="relative" minH="100dvh" w="100%" overflow="hidden" bg="gray.900">
      {/* Background Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        src={videoUrl}
        poster="/assets/images/gruppebilde_fly.jpg"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.6)',
          zIndex: 0
        }}
      />

      {/* Fallback Gradient if video fails/loads */}
      <Box
        position="absolute"
        top={0}
        left={0}
        w="100%"
        h="100%"
        bgGradient="linear(to-br, blue.900, purple.900)"
        opacity={0.8}
        zIndex={-1}
      />

      {/* Overlay to ensure text readability */}
      <Box
        position="absolute"
        top={0}
        left={0}
        w="100%"
        h="100%"
        bg="blackAlpha.600"
        zIndex={1}
      />

      {/* Navbar - Transparent Mode */}
      <Box position="relative" zIndex={100}>
        <Navbar transparent />
      </Box>

      {/* Main Content */}
      <Flex
        position="relative"
        zIndex={10}
        minH="calc(100dvh - 80px)"
        align="center"
        justify="center"
        direction="column"
        color="white"
        textAlign="center"
        px={{ base: 2, sm: 4 }}
      >
        <Flex direction="column" justify="space-between" align="center" flex="1" w="full" gap={{ base: 6, lg: "clamp(1.5rem, 5vh, 3rem)" }} pb={{ base: 10, lg: "clamp(2.5rem, 8vh, 6rem)" }}>

            <Flex direction="column" align="center" gap={{ base: 6, lg: "clamp(0.75rem, 3vh, 1.5rem)" }} pt={{ base: 10, lg: "clamp(1rem, 14vh, 10rem)" }}>
            <Image
              src="/assets/Logo_white.png"
              alt="TrAMS"
              maxW={{ base: "80px", sm: "120px", lg: "clamp(140px, 28vh, 240px)" }}
              w="60%"
              h="auto"
              mb={2}
              mt={{ base: 10, lg: 0 }}
              filter="drop-shadow(0 0 20px rgba(0,0,0,0.5))"
            />
            <Text
              fontSize={{ base: "md", sm: "lg", lg: "xl" }}
              maxW="2xl"
              mb={{ base: 2, lg: "clamp(0rem, 3vh, 2rem)" }}
              opacity={0.9}
              textShadow="0 0 10px rgba(0,0,0,0.5)"
              whiteSpace="pre-line"
            >
              {homePageData?.tagline}
            </Text>
            </Flex>

          <Stack
            direction={{ base: 'column', lg: 'row' }}
            gap={{ base: 2, sm: 3, lg: 6 }}
            w="full"
            maxW="100%"
            justify="center"
            align="center"
            // Wrap onto a second row only when the buttons can't fit on one.
            flexWrap={buttons.length > 3 ? { lg: 'wrap' } : undefined}
            px={{ base: 2, sm: 4 }}
            flexShrink={1}
          >

            {buttons.map((button) => {
              const Icon = button.icon ? BUTTON_ICONS[button.icon] : undefined;
              const external = /^https?:\/\//.test(button.link);
              return (
                <Link
                  key={button.key}
                  href={button.link}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  style={{ textDecoration: 'none', width: '280px', flexShrink: 0 }}
                >
                  <Button
                    height="auto"
                    w="100%"
                    borderRadius="xl"
                    transition="all 0.3s ease"
                    {...(button.highlighted ? highlightedButtonStyle : plainButtonStyle)}
                  >
                    <Flex direction="column" align="center" gap={3}>
                      {Icon && <Icon size={32} />}
                      <Text fontSize="xl" fontWeight="bold">{button.title}</Text>
                      {button.subtitle && (
                        <Text fontSize="sm" opacity={button.highlighted ? 0.9 : 0.8} fontWeight="normal">
                          {button.subtitle}
                        </Text>
                      )}
                    </Flex>
                  </Button>
                </Link>
              );
            })}

          </Stack>
        </Flex >
      </Flex >

      <Flex
        position="absolute"
        bottom={4}
        left="50%"
        transform="translateX(-50%)"
        gap={4}
        fontSize="0.7rem"
        zIndex={20}
      >
        <ChakraLink
          href="/personvern"
          color="gray.500"
          textDecoration="none"
          _hover={{ color: 'var(--color-primary)', opacity: 1 }}
          opacity={0.6}
        >
          Personvern
        </ChakraLink>
        <ChakraLink
          href="/admin"
          color="gray.500"
          textDecoration="none"
          _hover={{ color: 'var(--color-primary)', opacity: 1 }}
          opacity={0.2}
        >
          Adminside
        </ChakraLink>
      </Flex>

    </Box>
  );
}
